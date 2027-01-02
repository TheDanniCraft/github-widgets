import { createServer } from 'node:http';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { widgets as collection, describe, validate } from './widgets/index.mjs';
import { githubConnections } from './connections.mjs';
import { feedClient } from './feeds.mjs';
import { githubClient } from './github.mjs';
import { searchIcons } from './icons.mjs';
import { sqliteStore, redisStore } from './stores.mjs';
import { readReadme } from './readme-source.mjs';
import { allPictures, socialPicture } from './social.mjs';
import { applyStyle, cardSpace, styleOptions } from './style.mjs';
import { themes } from './themes.mjs';
import { usageStats } from './usage.mjs';
import { receiveWebhook } from './webhook.mjs';

const root = dirname(fileURLToPath(import.meta.url));

// Global limit on new counters. Per-IP limits do not work here: GitHub loads every README image through its own proxy.
function perMinute(limit, now = Date.now) {
  let windowStart = 0,
    used = 0;
  return () => {
    if (now() - windowStart >= 60_000) {
      windowStart = now();
      used = 0;
    }
    return used < limit ? (used++, true) : false;
  };
}

// Optional footer links for public instances.
const validLinks = (links) =>
  Object.fromEntries(Object.entries(links).filter(([, url]) => /^https?:\/\/[^\s"<>]+$/.test(url || '')));

// Who runs a public instance. With a name, an address and an email, the page has an imprint and a privacy policy.
const list = (text) => (text || '').split(';').flatMap((entry) => entry.trim() || []);
const readOperator = ({ name, address, email, phone, vatId, providers } = {}) =>
  name && list(address).length && email
    ? { name, address: list(address), email, phone, vatId, providers: list(providers) }
    : undefined;

const types = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
};

// The built page. Widgets also work without it, for example while developing.
function readPage(directory) {
  if (!existsSync(directory)) return new Map();
  return new Map(
    readdirSync(directory, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile() && types[extname(entry.name)])
      .map((entry) => {
        const file = join(entry.parentPath, entry.name);
        return [
          '/' + relative(directory, file).split(sep).join('/'),
          [types[extname(file)], readFileSync(file)],
        ];
      }),
  );
}

const escape = (text) => text.replace(/[&<>"]/g, (character) => `&#${character.charCodeAt(0)};`);

// Title and description of a page, for search engines and link previews.
const withTitle = (html, title, description) =>
  html
    .replace(/<title>[^<]*/, () => `<title>${escape(title)} | Widgetbee`)
    .replace(/(name="description"\s+content=")[^"]*/, (_, start) => start + escape(description));

// The address people use, for everything that needs a full link. Never taken from a request, because anyone can send any host.
const readPublicUrl = (text) => {
  const url = URL.parse(text || '');
  return url && /^https?:$/.test(url.protocol) ? url.origin : undefined;
};

// Link previews in chats and social networks, and the one address of a page for search engines.
function withPreview(html, path, origin, picture) {
  const title = html.match(/<title>([^<]*)/)?.[1] || 'Widgetbee';
  const description = html.match(/name="description"\s+content="([^"]*)/)?.[1] || '';
  const tags = [
    ['property="og:type"', 'website'],
    ['property="og:site_name"', 'Widgetbee'],
    ['property="og:title"', title],
    ['property="og:description"', description],
    ...(origin
      ? [
          ['property="og:url"', origin + path],
          ['property="og:image"', origin + picture],
          ['property="og:image:width"', '1200'],
          ['property="og:image:height"', '630'],
          ['property="og:image:alt"', title],
          ['name="twitter:card"', 'summary_large_image'],
        ]
      : []),
  ].map(([name, content]) => `<meta ${name} content="${content}" />`);
  if (origin) tags.push(`<link rel="canonical" href="${origin}${path}" />`);
  return html.replace('</head>', () => `${tags.join('')}</head>`);
}

// Pages that put several widgets together.
const creators = {
  '/repair': [
    'Fix broken widgets in your GitHub README',
    'GitHub Readme Stats, OSSInsight, profile trophies or your visitor counter show nothing any more? Paste your README and get it back with widgets that work.',
  ],
  '/readme': [
    'README creator',
    'Build the README of your profile, project or organization from templates, widgets and badges. Free and without an account.',
  ],
  '/badges': [
    'Badge creator for your GitHub README',
    'Put all badges of your project together in one theme, each with its own link, and copy them in one go.',
  ],
};

const legalPages = {
  '/imprint': ['Imprint', 'Who runs this instance of Widgetbee.'],
  '/privacy': ['Privacy', 'Which data Widgetbee needs, why and for how long.'],
};

const NAME = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/;
// What the address of a widget names: a person or organization, a repository, one of both, or nothing at all.
const REPOSITORY = /^[a-zA-Z0-9][a-zA-Z0-9-]{0,38}\/(?!\.{1,2}$)[a-zA-Z0-9._-]{1,100}$/;
const subjects = {
  user: NAME,
  repository: REPOSITORY,
  any: new RegExp(`${NAME.source}|${REPOSITORY.source}`),
  none: /^$/,
};

const exampleNames = { user: 'octocat', repository: 'octocat/hello-world', any: 'octocat', none: '' };

export function createApp(
  store = sqliteStore(resolve(root, '../data/counters.sqlite')),
  {
    newCountersPerMinute = 0,
    links = {},
    github,
    feeds = feedClient(),
    connections,
    webhookSecret,
    operator: operatorData,
    publicUrl,
    usage = usageStats({}),
    fetch = globalThis.fetch,
    widgets: all = collection,
    page = resolve(root, '../dist'),
  } = {},
) {
  const allowNewCounter = perMinute(newCountersPerMinute);
  const mayRead = perMinute(60);
  // Existing counters always count. Over the limit, an unknown name still gets its widget, but nothing is stored.
  const mayCount = async (id, day) =>
    !newCountersPerMinute || (await store.hit(id, day, false)).total > 0 || allowNewCounter();
  validate(all);
  // Without a token, widgets with data from GitHub are not offered at all.
  const widgets = all.filter((widget) => github || !widget.needsGithub);
  const byPath = new Map(widgets.map((widget) => [widget.path, widget]));
  const byId = new Map(widgets.map((widget) => [widget.id, widget]));
  const catalog = JSON.stringify(widgets.map(describe));
  const operator = readOperator(operatorData);
  const site = JSON.stringify({
    links: { ...validLinks(links), ...(operator && { imprint: '/imprint', privacy: '/privacy' }) },
    operator,
    hasGithub: Boolean(github),
    countsPage: usage.countsPage,
    countsWidgets: usage.countsWidgets,
    connectUrl: connections?.url,
  });
  const files = readPage(page);
  const origin = readPublicUrl(publicUrl);
  const sitemap =
    origin &&
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[
      '/',
      ...Object.keys(creators),
      ...widgets.map(({ id }) => `/widgets/${id}`),
    ]
      .map((path) => `  <url><loc>${origin}${path}</loc></url>\n`)
      .join('')}</urlset>\n`;
  if (usage.script && files.has('/index.html')) {
    const [type, html] = files.get('/index.html');
    files.set('/index.html', [type, html.toString().replace('</head>', () => `${usage.script}</head>`)]);
  }
  const today = () => new Date().toISOString().slice(0, 10);
  const renderSvg = async (widget, name, params, { count = false, sample = false, request } = {}) => {
    const day = today();
    // Widgets with their own counters can prefix the key, for example "stars:name". Names never contain a colon.
    const views = async (key) => store.hit(key, day, count && (await mayCount(key, day)));
    const { theme, accent, text, ...look } = styleOptions(params);
    // Small widgets, for example badges, draw their card themselves. The rest stays the same for all.
    const style = widget.drawsCard ? { rotate: look.rotate, css: look.css, hasOwnCard: true } : look;
    const options = widget.options?.(params) || {};
    const fixed = ['width', 'height'].filter((side) => options[side]);
    for (const side of fixed) options[side] -= cardSpace(style);
    // For a repository, its owner is the one who may be connected.
    const owner = name.toLowerCase().split('/')[0];
    const ask = (...request) => github(owner, ...request);
    ask.read = (...request) => github.read(owner, ...request);
    ask.avatars = (people) => github.avatars(people);
    const data =
      (sample && (await widget.sample({ name, day, options }))) ||
      (await widget.load({ name, day, options, views, feeds, github: ask }));
    if (request) usage.widgetUsed(widget, request, { name, options, theme });
    const svg = await widget.render(data, {
      theme,
      accent,
      text,
      card: look,
      ...options,
      name,
      day,
    });
    const size = widget.size?.(options, data) || widget;
    return applyStyle(svg, { ...size, isFixed: fixed.length > 0 }, style);
  };

  // The pictures for link previews and the README show the examples of the widgets, so each one is drawn only once.
  const pictures = new Map();
  const drawOnce = (key, draw) => {
    if (!pictures.has(key))
      pictures.set(
        key,
        draw().catch((error) => {
          pictures.delete(key);
          throw error;
        }),
      );
    return pictures.get(key);
  };
  const exampleOf = (widget, style) =>
    renderSvg(widget, exampleNames[widget.subject || 'user'], new URLSearchParams(style), { sample: true });
  const socialPreview = (widget) =>
    drawOnce(widget.id, async () => {
      const { name, description } = widget;
      return socialPicture({
        name,
        description,
        widget: await exampleOf(widget, { theme: 'catppuccin-latte' }),
      });
    });
  const pictureOfAll = (path) =>
    drawOnce(path, async () => {
      const { choose, draw } = allPictures[path];
      const cards = choose(widgets.filter(({ sample }) => sample)).map(async ({ widget, ...look }) => ({
        ...look,
        name: widget.name,
        widget: await exampleOf(widget, look.style),
      }));
      return draw(await Promise.all(cards));
    });

  // GitHub sends people here after they chose a profile or an organization. The state is the widget they came from.
  async function finishConnecting(res, { searchParams }) {
    const widget = searchParams.get('state');
    const isRequest = searchParams.get('setup_action') === 'request';
    const installed = !isRequest && (await connections.installed(searchParams.get('installation_id')));
    const { login } = installed || {};
    if (login) github?.refresh(login.toLowerCase());
    const values = {
      github: isRequest ? 'requested' : installed ? 'connected' : 'failed',
      ...(login && { username: login }),
    };
    res.writeHead(303, {
      Location: `${byId.has(widget) ? `/widgets/${widget}` : '/'}?${new URLSearchParams(values)}`,
      'Cache-Control': 'no-store',
    });
    res.end();
  }

  const server = createServer(async (req, res) => {
    const send = (status, type, body, cache = 'no-store, max-age=0') => {
      res.writeHead(status, {
        'Content-Type': type,
        'Cache-Control': cache,
        'X-Content-Type-Options': 'nosniff',
        // Widgets can contain CSS from the URL. Opened on their own, they must not load or run anything.
        ...(type === 'image/svg+xml' && {
          'Content-Security-Policy':
            "default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; sandbox",
        }),
      });
      res.end(req.method === 'HEAD' ? undefined : body);
    };
    const sendPage = (path, ...head) => {
      const [type, html] = files.get('/index.html');
      const text = head.length ? withTitle(html.toString(), ...head) : html.toString();
      const widget = byId.get(path.split('/')[2]);
      const picture = widget?.sample ? `/social/${widget.id}.png` : '/social.png';
      return send(200, type, withPreview(text, path, origin, picture), 'no-cache');
    };
    // People get the page, which shows that nothing is here. Everything else gets a short text.
    const notFound = () =>
      files.has('/index.html') && req.headers.accept?.includes('text/html')
        ? send(404, ...files.get('/index.html'), 'no-cache')
        : send(404, 'text/plain', 'Not found');
    try {
      const url = new URL(req.url, 'http://localhost');
      if (webhookSecret && url.pathname === '/webhooks/github' && req.method === 'POST') {
        const status = await receiveWebhook(req, webhookSecret);
        if (status === 204) connections?.outdated();
        // The rest of a message that is too large is not read.
        if (status === 413) res.setHeader('Connection', 'close');
        return send(status, 'text/plain');
      }
      if (!['GET', 'HEAD'].includes(req.method)) {
        res.setHeader('Allow', 'GET, HEAD');
        return send(405, 'text/plain', 'Method not allowed');
      }
      if (url.pathname === '/healthz') {
        await store.healthy();
        return send(200, 'application/json', '{"status":"ok"}');
      }
      if (connections && url.pathname === '/auth/github/installed' && req.method === 'GET')
        return await finishConnecting(res, url);
      if (url.pathname === '/api/themes') return send(200, 'application/json', JSON.stringify(themes));
      if (url.pathname === '/api/site') return send(200, 'application/json', site);
      const [, first, second, ...rest] = url.pathname.split('/');
      const isWidgetPage = first === 'widgets' && second && !rest.length;
      const isCreator = Object.hasOwn(creators, url.pathname);
      if ((url.pathname === '/' || isWidgetPage || isCreator) && !files.has('/index.html'))
        return send(503, 'text/plain', 'The page is not built yet. Run "npm run build" and restart.');
      if (url.pathname === '/' || url.pathname === '/index.html')
        return files.has('/index.html') ? sendPage('/') : notFound();
      if (sitemap && url.pathname === '/sitemap.xml')
        return send(200, 'application/xml; charset=utf-8', sitemap, 'no-cache');
      if (sitemap && url.pathname === '/robots.txt')
        return send(
          200,
          'text/plain; charset=utf-8',
          `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`,
          'no-cache',
        );
      const file = files.get(url.pathname);
      // File names in /assets contain a hash of their content.
      if (file)
        return send(
          200,
          ...file,
          url.pathname.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
        );
      if (url.pathname === '/api/widgets') return send(200, 'application/json', catalog);
      if (operator && legalPages[url.pathname] && files.has('/index.html'))
        return sendPage(url.pathname, ...legalPages[url.pathname]);
      if (isCreator) return sendPage(url.pathname, ...creators[url.pathname]);
      if (isWidgetPage) {
        const widget = byId.get(second);
        if (!widget) return notFound();
        return sendPage(url.pathname, `${widget.name} for your GitHub README`, widget.description);
      }
      if (Object.hasOwn(allPictures, url.pathname))
        return send(
          200,
          allPictures[url.pathname].type || 'image/png',
          await pictureOfAll(url.pathname),
          'public, max-age=3600',
        );
      if (first === 'social' && !rest.length && second?.endsWith('.png')) {
        const widget = byId.get(second.slice(0, -4));
        if (!widget?.sample) return notFound();
        return send(200, 'image/png', await socialPreview(widget), 'public, max-age=3600');
      }
      // Previews never count.
      if (first === 'preview' && !rest.length && second?.endsWith('.svg')) {
        const widget = byId.get(second.slice(0, -4)),
          name = url.searchParams.get('username') || '';
        if (!widget) return notFound();
        if (!subjects[widget.subject || 'user'].test(name))
          return send(400, 'text/plain', 'A valid username is required');
        const sample = url.searchParams.get('sample') === 'true' && Boolean(widget.sample);
        return send(200, 'image/svg+xml', await renderSvg(widget, name, url.searchParams, { sample }));
      }
      // For repairing old READMEs: the README itself, and the names behind the numbers in old addresses.
      if (first === 'api' && second === 'readmes' && subjects.any.test(rest.join('/'))) {
        if (!mayRead()) return send(429, 'text/plain', 'Too many requests');
        const found = (await readReadme(rest.join('/'), fetch)) || { text: '' };
        // The editor on GitHub needs the name of the branch. Without it, the page only shows the code.
        if (github && found.text)
          Object.assign(
            found,
            await github
              .read('', [`/repos/${found.repository}`], ([{ default_branch: branch }]) => ({ branch }))
              .catch(() => ({})),
          );
        return send(200, 'application/json', JSON.stringify(found));
      }
      if (
        github &&
        first === 'api' &&
        second === 'names' &&
        rest.length === 2 &&
        /^\d{1,12}$/.test(rest[1])
      ) {
        const path = { account: `/user/${rest[1]}`, repository: `/repositories/${rest[1]}` }[rest[0]];
        if (!path) return notFound();
        const pick = ([found]) => (found.private ? {} : { name: found.full_name || found.login });
        return send(200, 'application/json', JSON.stringify(await github.read('', [path], pick)));
      }
      if (url.pathname === '/api/icons') {
        const search = (url.searchParams.get('search') || '').slice(0, 60);
        return send(
          200,
          'application/json',
          JSON.stringify(await searchIcons(search)),
          'public, max-age=3600',
        );
      }
      // Widgets can look at what people entered, so that the page can offer fitting choices.
      if (first === 'api' && second === 'inspect' && rest.length === 1) {
        const widget = byId.get(rest[0]);
        if (!widget?.inspect) return notFound();
        const options = widget.options?.(url.searchParams) || {};
        return send(200, 'application/json', JSON.stringify(await widget.inspect({ options, feeds })));
      }
      if (first === 'api' && second === 'counters' && rest.length === 1 && NAME.test(rest[0])) {
        const day = today();
        return send(
          200,
          'application/json',
          JSON.stringify({
            username: rest[0],
            ...(await store.hit(rest[0].toLowerCase(), day, false)),
            asOf: day,
          }),
        );
      }
      const widget = byPath.get(first);
      const name = url.pathname.split('/').slice(2).join('/');
      if (!widget || !subjects[widget.subject || 'user'].test(name)) return notFound();
      return send(
        200,
        'image/svg+xml',
        await renderSvg(widget, name, url.searchParams, { count: req.method === 'GET', request: req }),
      );
    } catch {
      console.error('Widget request failed');
      send(503, 'text/plain', 'Widget service temporarily unavailable');
    }
  });
  server.on('close', () => store.close());
  return server;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 3000);
  const store = process.env.REDIS_URL
    ? await redisStore(process.env.REDIS_URL)
    : sqliteStore(process.env.DB_PATH || resolve(root, '../data/counters.sqlite'));
  const {
    GITHUB_TOKEN: token,
    GITHUB_APP_CLIENT_ID: clientId,
    GITHUB_APP_SLUG: slug,
    GITHUB_APP_PRIVATE_KEY: privateKey,
  } = process.env;
  let connections;
  if (token && clientId && slug && privateKey)
    try {
      connections = githubConnections({ clientId, slug, privateKey });
    } catch (error) {
      // All widgets work without it.
      console.error(`Nobody can connect GitHub: ${error.message}`);
    }
  // Earlier versions kept access tokens of people. They are no longer needed.
  await store.deleteConnections();
  const server = createApp(store, {
    newCountersPerMinute: Number(process.env.NEW_COUNTERS_PER_MINUTE) || 0,
    connections,
    webhookSecret: process.env.GITHUB_WEBHOOK_SECRET,
    github: token ? githubClient(token, { connections }) : undefined,
    operator: {
      name: process.env.OPERATOR_NAME,
      address: process.env.OPERATOR_ADDRESS,
      email: process.env.OPERATOR_EMAIL,
      phone: process.env.OPERATOR_PHONE,
      vatId: process.env.OPERATOR_VAT_ID,
      providers: process.env.OPERATOR_PROVIDERS,
    },
    publicUrl: process.env.PUBLIC_URL,
    usage: usageStats({
      url: process.env.UMAMI_URL,
      pageId: process.env.UMAMI_PAGE_ID,
      widgetsId: process.env.UMAMI_WIDGETS_ID,
      store,
    }),
    links: {
      status: process.env.STATUS_URL,
      imprint: process.env.IMPRINT_URL,
      privacy: process.env.PRIVACY_URL,
    },
  });
  server.listen(port, process.env.HOST || '127.0.0.1', () =>
    console.log(`Widgetbee: http://localhost:${port}`),
  );
  for (const signal of ['SIGTERM', 'SIGINT'])
    process.on(signal, () => {
      server.close(() => process.exit(0));
      setTimeout(() => process.exit(1), 10000).unref();
    });
}
