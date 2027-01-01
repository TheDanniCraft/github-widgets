import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { widgets as collection, describe, validate } from './widgets/index.mjs';
import { sqliteStore, redisStore } from './stores.mjs';
import { themes } from './themes.mjs';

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
function legalLinks({ imprint, privacy }) {
  const link = (url, label) =>
    /^https?:\/\/[^\s"<>]+$/.test(url || '') ? `<a href="${url}">${label}</a>` : '';
  const links = [link(imprint, 'Imprint'), link(privacy, 'Privacy')].filter(Boolean);
  return links.length ? `<span class="legal-links">${links.join(' ')}</span>` : '';
}

const escape = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char],
  );

function galleryTile({ id, name, category, description, caption = '', icon = '', keywords = '' }) {
  return `<button class="widget-tile" type="button" data-widget="${id}" data-search="${escape(`${name} ${category} ${keywords} svg`.toLowerCase())}" aria-haspopup="dialog" aria-controls="widget-dialog">
          <div class="tile-art" aria-hidden="true"><span class="art-cross cross-one">+</span><span class="art-cross cross-two">+</span><span class="outline-icon">${icon}</span><span class="art-caption">${escape(caption)}</span></div>
          <div class="tile-content"><div class="tile-meta"><span>${escape(category.toUpperCase())}</span><span>SVG</span></div><div class="tile-title"><h3>${escape(name)}</h3><span class="tile-arrow" aria-hidden="true">↗</span></div><p>${escape(description)}</p><span class="tile-action">Make it yours <span aria-hidden="true">→</span></span></div>
        </button>`;
}

const NAME = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/;

export function createApp(
  store = sqliteStore(resolve(root, '../data/counters.sqlite')),
  { newCountersPerMinute = 0, legal = {}, widgets = collection } = {},
) {
  const allowNewCounter = perMinute(newCountersPerMinute);
  // Existing counters always count. Over the limit, an unknown name still gets its widget, but nothing is stored.
  const mayCount = async (id, day) =>
    !newCountersPerMinute || (await store.hit(id, day, false)).total > 0 || allowNewCounter();
  validate(widgets);
  const byPath = new Map(widgets.map((widget) => [widget.path, widget]));
  const byId = new Map(widgets.map((widget) => [widget.id, widget]));
  const catalog = JSON.stringify(widgets.map(describe));
  const page = readFileSync(resolve(root, 'public/index.html'), 'utf8')
    .replace('<!-- widget-tiles -->', () => widgets.map(galleryTile).join('\n        '))
    .replace('<!-- widget-count -->', () => `${widgets.length} widget${widgets.length === 1 ? '' : 's'}`)
    .replace('<!-- widget-number -->', () => String(widgets.length))
    .replace('<!-- legal-links -->', () => legalLinks(legal));
  const today = () => new Date().toISOString().slice(0, 10);
  const renderSvg = async (widget, name, params, count) => {
    const day = today();
    // Widgets with their own counters can prefix the key, for example "stars:name". Names never contain a colon.
    const views = async (key) => store.hit(key, day, count && (await mayCount(key, day)));
    const data = await widget.load({ name, day, views });
    return widget.render(data, { ...(widget.options?.(params) || {}), name, day });
  };
  const assets = new Map([
    ['/app.css', ['text/css; charset=utf-8', readFileSync(resolve(root, 'public/app.css'))]],
    ...['logo', 'icon'].map((name) => [
      `/${name}.svg`,
      ['image/svg+xml', readFileSync(resolve(root, `public/${name}.svg`))],
    ]),
    ['/app.js', ['text/javascript; charset=utf-8', readFileSync(resolve(root, 'public/app.js'))]],
  ]);
  const server = createServer(async (req, res) => {
    const send = (status, type, body) => {
      res.writeHead(status, {
        'Content-Type': type,
        'Cache-Control': 'no-store, max-age=0',
        'X-Content-Type-Options': 'nosniff',
      });
      res.end(req.method === 'HEAD' ? undefined : body);
    };
    try {
      const url = new URL(req.url, 'http://localhost');
      if (!['GET', 'HEAD'].includes(req.method)) {
        res.setHeader('Allow', 'GET, HEAD');
        return send(405, 'text/plain', 'Method not allowed');
      }
      if (url.pathname === '/healthz') {
        await store.healthy();
        return send(200, 'application/json', '{"status":"ok"}');
      }
      if (url.pathname === '/api/themes') return send(200, 'application/json', JSON.stringify(themes));
      if (assets.has(url.pathname)) {
        const [type, body] = assets.get(url.pathname);
        return send(200, type, body);
      }
      if (url.pathname === '/') return send(200, 'text/html; charset=utf-8', page);
      if (url.pathname === '/api/widgets') return send(200, 'application/json', catalog);
      const [, first, second, ...rest] = url.pathname.split('/');
      // Previews never count.
      if (first === 'preview' && !rest.length && second?.endsWith('.svg')) {
        const widget = byId.get(second.slice(0, -4)),
          name = url.searchParams.get('username') || '';
        if (!widget) return send(404, 'text/plain', 'Not found');
        if (!NAME.test(name)) return send(400, 'text/plain', 'A valid username is required');
        return send(200, 'image/svg+xml', await renderSvg(widget, name, url.searchParams, false));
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
      if (!widget || rest.length || !NAME.test(second || '')) return send(404, 'text/plain', 'Not found');
      return send(
        200,
        'image/svg+xml',
        await renderSvg(widget, second, url.searchParams, req.method === 'GET'),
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
  const server = createApp(store, {
    newCountersPerMinute: Number(process.env.NEW_COUNTERS_PER_MINUTE) || 0,
    legal: { imprint: process.env.IMPRINT_URL, privacy: process.env.PRIVACY_URL },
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
