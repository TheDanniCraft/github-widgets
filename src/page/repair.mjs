// Finds the pictures of other services in a README and replaces them. Pure helpers, tested in test/repair.test.mjs.
import { subjects } from './embed.mjs';
import { chosenValues } from '../settings.mjs';

const hex = (value) => (/^#?[0-9a-f]{6}$/i.test(value || '') ? value.replace('#', '') : '');
const nearest = (wanted, list) =>
  String(list.reduce((best, value) => (Math.abs(value - wanted) < Math.abs(best - wanted) ? value : best)));
const list = (text) => (text || '').split(',').filter(Boolean);
const hidden = (hide, names) =>
  Object.fromEntries(
    list(hide)
      .filter((part) => names[part])
      .map((part) => [names[part], 'hide']),
  );

// --- What the address of a picture says. read() returns the widget for it with the name and the settings, or only
// a name when there is no widget like it. Addresses that are no picture belong to the links.

const user = (params) => params.get('username') || params.get('user');

const readmeStats = ({ pathname, params }) => {
  const path = pathname.replace(/\/$/, '');
  if (path === '/api')
    return {
      widget: 'github-stats',
      name: user(params),
      values: {
        ...hidden(params.get('hide'), {
          stars: 'stars',
          commits: 'commits',
          prs: 'pulls',
          issues: 'issues',
          contribs: 'repos',
        }),
        layout: 'list',
      },
    };
  if (path === '/api/top-langs')
    return {
      widget: 'languages',
      name: user(params),
      values: {
        layout:
          { donut: 'ring', 'donut-vertical': 'ring', pie: 'ring', compact: 'bar' }[params.get('layout')] ||
          'bars',
        count:
          params.get('langs_count') && nearest(Number(params.get('langs_count')) || 5, [1, 2, 3, 4, 5, 6]),
        hide: list(params.get('hide')).join(', '),
        colors: 'github',
      },
    };
  if (path === '/api/pin')
    return {
      widget: 'repository-card',
      name: user(params) && `${user(params)}/${params.get('repo')}`,
      values: { layout: 'card' },
    };
  return path.startsWith('/api/') && {};
};

// OSSInsight only has the numbers of accounts and repositories in its addresses.
const insightWidgets = [
  [/^compose-user-dashboard-stats/, () => ({ widget: 'github-stats' })],
  [/time-distribution/, () => ({ widget: 'coding-hours' })],
  [/contributors|participants/, () => ({ widget: 'contributors', values: { layout: 'list', count: '8' } })],
  [/stars-history/, () => ({ widget: 'star-history' })],
  [/stars-top-repos|overview-stars/, () => ({ widget: 'repositories' })],
  [/currently-working-on/, () => ({ widget: 'repositories', values: { source: 'active' } })],
  [
    /active-ranking/,
    (params) =>
      params.get('activity') === 'participants'
        ? { widget: 'contributors', values: { layout: 'list', count: '8' } }
        : { widget: 'repositories', values: { source: 'active' } },
  ],
  [
    /overview-stats|last-28-days|activity-trends|issue-opened|pull-request|activity-efficiency|productivity|pushes-and-commits/,
    (params) => ({
      widget: 'activity',
      values: {
        range: /28_days/.test(params.get('period')) || !params.get('period') ? 'month' : 'year',
        show: { issues: 'issues', 'pull-requests': 'pulls', reviews: 'merged' }[params.get('activity')],
      },
    }),
  ],
];
const insight = ({ pathname, params }) => {
  const [, kind, isPicture] = pathname.match(/^\/widgets\/official\/([^/]+)(\/thumbnail\.\w+)?/) || [];
  if (!isPicture) return undefined;
  const found = insightWidgets.find(([pattern]) => pattern.test(kind));
  const repository = params.get('repo_id');
  const account = params.get('owner_id') || params.get('user_id');
  return {
    ...found?.[1](params),
    lookUp: repository ? `repository/${repository}` : account && `account/${account}`,
  };
};

const views = (pattern) => (url) => {
  const name = pattern(url);
  return name ? { widget: 'profile-views', name } : undefined;
};

// isGone: the service does not answer any more. Checked on 2 January 2027. The others still work, so their
// pictures only change when people want that.
export const services = [
  {
    name: 'GitHub Readme Stats',
    hosts: /^github-readme-stats\.vercel\.app$/,
    isGone: true,
    read: readmeStats,
  },
  { name: 'OSSInsight', hosts: /^(?:next\.|www\.)?ossinsight\.io$/, isGone: true, read: insight },
  {
    name: 'GitHub Profile Trophy',
    hosts: /^github-profile-trophy\.vercel\.app$/,
    isGone: true,
    read: ({ params }) =>
      user(params) && {
        widget: 'trophies',
        name: user(params),
        values: { count: params.get('row') === '1' ? '4' : '8' },
      },
  },
  {
    name: 'GitHub Contributor Stats',
    hosts: /^github-contributor-stats\.vercel\.app$/,
    isGone: true,
    read: ({ params }) =>
      user(params) && {
        widget: 'repositories',
        name: user(params),
        values: { source: 'helped', count: nearest(Number(params.get('limit')) || 4, [2, 4, 6, 8]) },
      },
  },
  {
    name: 'Visit Count',
    hosts: /^visitcount\.itsvg\.in$/,
    isGone: true,
    read: views(({ params }) => params.get('id')),
  },
  {
    name: 'Profile Counter',
    hosts: /^profile-counter\.glitch\.me$/,
    isGone: true,
    read: views(({ pathname }) => pathname.match(/^\/([^/]+)\/count\.svg/)?.[1]),
  },
  {
    name: 'Visitor Badge',
    hosts: /^visitor-badge\.glitch\.me$/,
    isGone: true,
    read: views(({ params }) => params.get('page_id')?.split(/[./]/)[0]),
  },
  {
    name: 'WidgetBite',
    hosts: /^(?:www\.)?widgetbite\.com$/,
    isGone: true,
    read: views(({ pathname }) => pathname.match(/^\/stats\/([^/]+)/)?.[1]),
  },
  {
    name: 'Hits',
    hosts: /^hits\.seeyoufarm\.com$/,
    isGone: true,
    read: ({ pathname, params }) => {
      if (!pathname.startsWith('/api/')) return undefined;
      // The counter of a single repository has no counterpart.
      const [, name] = params.get('url')?.match(/github\.com\/([^/?#]+)\/?$/i) || [];
      return name ? { widget: 'profile-views', name } : {};
    },
  },
  {
    name: 'Streak Stats',
    hosts: /^(?:streak-stats\.demolab\.com|github-readme-streak-stats\.herokuapp\.com)$/,
    read: ({ params }) =>
      user(params) && { widget: 'contributions', name: user(params), values: { layout: 'numbers' } },
  },
  {
    name: 'Activity Graph',
    hosts: /^github-readme-activity-graph\.vercel\.app$/,
    read: ({ params }) =>
      user(params) && { widget: 'contributions', name: user(params), values: { layout: 'weeks' } },
  },
  {
    name: 'Typing SVG',
    hosts: /^readme-typing-svg\.(?:demolab\.com|herokuapp\.com)$/,
    read: ({ params }) =>
      params.get('lines') && {
        widget: 'typing-text',
        values: {
          lines: params.get('lines').split(';').slice(0, 6).join(';'),
          align: params.get('center') === 'true' ? 'center' : '',
          repeat: params.get('repeat') === 'false' ? 'hide' : '',
        },
        text: hex(params.get('color')),
      },
  },
  {
    name: 'Komarev',
    hosts: /^komarev\.com$/,
    read: views(({ pathname, params }) => pathname.startsWith('/ghpvc') && params.get('username')),
  },
  {
    name: 'Star History',
    hosts: /^api\.star-history\.com$/,
    read: ({ params }) => {
      const [name, ...others] = list(params.get('repos'));
      return name && !others.length ? { widget: 'star-history', name } : undefined;
    },
  },
  {
    name: 'contrib.rocks',
    hosts: /^contrib\.rocks$/,
    read: ({ params }) => params.get('repo') && { widget: 'contributors', name: params.get('repo') },
  },
  {
    name: 'Snake from a GitHub Action',
    hosts: /^raw\.githubusercontent\.com$/,
    read: ({ pathname }) => {
      const [, name] = pathname.match(/^\/([^/]+)\/.*(?:snake|pacman|breakout)[^/]*\.(?:svg|gif)$/i) || [];
      const game = /pacman/i.test(pathname) ? 'muncher' : /breakout/i.test(pathname) ? 'bricks' : 'snake';
      return name ? { widget: 'arcade', name, values: { game } } : undefined;
    },
  },
];

const readUrl = (address) => {
  const url = URL.parse(address.replaceAll('&amp;', '&'));
  if (!url) return undefined;
  const service = services.find(({ hosts }) => hosts.test(url.hostname.toLowerCase()));
  if (!service) return undefined;
  const params = url.searchParams;
  const found = service.read({ pathname: url.pathname, params }) || undefined;
  return { service, params, found };
};

const addresses = /https?:\/\/[^\s"'<>)\]]+/g;
// The same picture with another theme is one entry.
const keyOf = ({ service, found }) =>
  JSON.stringify([service.name, found.widget, found.name, found.lookUp, found.values]);

// Every picture of a known service once, in the order of the README.
export function findPictures(text) {
  const pictures = new Map();
  for (const [address] of text.matchAll(addresses)) {
    const read = readUrl(address);
    if (!read?.found) continue;
    const key = keyOf(read);
    // The page shows them on white, so the picture for light mode is the better example.
    const known = pictures.get(key);
    if (known && /dark/i.test(known.address) && !/dark/i.test(address))
      known.address = address.replaceAll('&amp;', '&');
    if (!known)
      pictures.set(key, {
        key,
        service: read.service.name,
        isGone: Boolean(read.service.isGone),
        widget: read.found.widget,
        name: read.found.name,
        lookUp: read.found.lookUp,
        values: read.found.values,
        address: address.replaceAll('&amp;', '&'),
      });
  }
  return [...pictures.values()];
}

// The widget for a picture, with a name that is allowed there. Without one, there is nothing to replace it with.
export function replacementFor({ widget: id, name, lookUp, values }, widgets, names = {}) {
  const widget = widgets.find((widget) => widget.id === id);
  if (!widget) return undefined;
  const known = name || names[lookUp] || '';
  const fitting = widget.subject === 'user' ? known.split('/')[0] : known;
  if (widget.subject !== 'none' && !subjects[widget.subject].isValid(fitting)) return undefined;
  const given = Object.fromEntries(Object.entries(values || {}).filter(([, value]) => value));
  return {
    widget,
    name: widget.subject === 'none' ? '' : fitting,
    values: chosenValues(widget.settings || [], given),
  };
}

// The look stays as close as possible: the same theme and the same own colors. isDark is for pictures without a theme.
export function styleFor(address, themes, isDark = false) {
  const { params, found } = readUrl(address);
  const scheme = { dark: 'catppuccin-mocha', light: 'catppuccin-latte' }[params.get('color_scheme')];
  const wanted = (params.get('theme') || '').replace(/^github-dark$/, 'github_dark');
  if (scheme || found.text !== undefined)
    return { ...(scheme && { theme: scheme }), ...(found.text && { text: found.text }) };
  const fallback = isDark || /-dark\b/.test(address) ? 'github_dark' : 'default';
  const theme = Object.hasOwn(themes, wanted) ? wanted : fallback;
  // Pictures from a GitHub Action have no card.
  if (found.widget === 'arcade') return { theme };
  // The other services always draw a card.
  const background = hex(params.get('bg_color')) || themes[theme].background?.slice(1);
  const isClear = /^[0-9a-f]{6}00$/i.test(params.get('bg_color') || '') || theme === 'transparent';
  return {
    theme,
    ...(background && !isClear && { background }),
    ...(hex(params.get('text_color')) && { text: hex(params.get('text_color')) }),
    ...(hex(params.get('title_color')) && { accent: hex(params.get('title_color')) }),
  };
}

// One theme for everything, readable on light and dark pages.
export const lookOf = (theme, themes) => ({
  theme,
  ...(themes[theme].background && { background: themes[theme].background.slice(1) }),
});

// The README with the chosen pictures replaced. Everything else stays exactly as it is.
// chosen has the keys of the pictures, names what was looked up for numbers.
// theme: one look for all of them instead of their own.
export function repair(text, { chosen, widgets, themes, origin, names, theme }) {
  let owner = '';
  const replaced = (address, isHtml, isDark) => {
    const read = readUrl(address);
    if (!read?.found || !chosen.has(keyOf(read))) return undefined;
    const target = replacementFor(read.found, widgets, names);
    if (!target) return undefined;
    owner ||= target.name;
    const path = [target.widget.path, target.name].filter(Boolean).join('/');
    const query = new URLSearchParams({
      ...target.values,
      ...(theme ? lookOf(theme, themes) : styleFor(address, themes, isDark)),
    }).toString();
    const url = `${origin}/${path}${query && `?${query}`}`;
    return isHtml ? url.replaceAll('&', '&amp;') : url;
  };
  // The old sizes do not fit the new pictures.
  const withPictures = text
    .replace(/<(?:img|source)\b[^>]*>/gi, (tag) => {
      let isChanged = false;
      const isDark = /prefers-color-scheme:\s*dark/i.test(tag);
      const next = tag.replace(addresses, (address) => {
        const url = replaced(address, true, isDark);
        isChanged ||= Boolean(url);
        return url || address;
      });
      return isChanged ? next.replace(/\s(?:width|height)=(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '') : tag;
    })
    .replace(addresses, (address) => replaced(address) || address);
  // Links to a service that is gone lead to GitHub instead, if its pictures were replaced.
  const changed = new Set([...chosen].map((key) => JSON.parse(key)[0]));
  return withPictures.replace(addresses, (address) => {
    const read = readUrl(address);
    return read?.service.isGone && !read.found && owner && changed.has(read.service.name)
      ? `https://github.com/${owner}`
      : address;
  });
}
