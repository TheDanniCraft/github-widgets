import { createHmac, randomBytes } from 'node:crypto';

// Optional statistics with your own Umami. There are two kinds, and both are off by default:
// - Visits of the page, counted by the Umami script in the browser.
// - Which widgets are used and how often, reported by the server. It only knows the name in the address of
//   a widget. Who looks at a README is not known here and not reported.
const ID = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;
const SECRET = ':usage'; // Not a possible GitHub name, so this never collides with a stored connection.
const MAX_AT_ONCE = 20; // If Umami is slow, some views are left out instead of piling up here.

const readOrigin = (text) => {
  const url = URL.parse(text || '');
  return url && /^https?:$/.test(url.protocol) ? url.origin : undefined;
};

export function usageStats({ url, pageId, widgetsId, store, fetch = globalThis.fetch }) {
  const origin = readOrigin(url);
  const countsPage = Boolean(origin && ID.test(pageId || ''));
  const countsWidgets = Boolean(origin && ID.test(widgetsId || ''));
  let running = 0,
    secret;

  // Made once and stored, so that Umami recognizes a name again without knowing it.
  const readSecret = async () => {
    const saved = await store.readConnection(SECRET);
    if (saved) return saved;
    const created = randomBytes(32).toString('base64url');
    await store.writeConnection(SECRET, created);
    return created;
  };

  async function report(widget, { name, options, theme, host }) {
    secret ??= readSecret();
    const key = await secret.catch((error) => {
      secret = undefined;
      throw error;
    });
    // A repository counts for its owner. Widgets without a name count once per content, for example per blog.
    const owner = name ? name.toLowerCase().split('/')[0] : JSON.stringify([widget.id, options]);
    const details = new URLSearchParams({ theme, ...(options.layout && { layout: options.layout }) });
    const response = await fetch(`${origin}/api/send`, {
      method: 'POST',
      // Umami ignores requests from programs that name themselves.
      headers: { 'Content-Type': 'application/json', 'User-Agent': '' },
      body: JSON.stringify({
        type: 'event',
        payload: {
          website: widgetsId,
          hostname: host,
          url: `/${widget.path}?${details}`,
          title: widget.name,
          id: createHmac('sha256', key).update(owner).digest('hex').slice(0, 32),
        },
      }),
      signal: AbortSignal.timeout(5000),
    });
    await response.body?.cancel();
    if (!response.ok) throw new Error(`Umami answered with ${response.status}`);
  }

  return {
    countsPage,
    countsWidgets,
    // The address is left out after the question mark, because it can contain a username.
    script: countsPage
      ? `<script defer src="${origin}/script.js" data-website-id="${pageId}" data-exclude-search="true" data-do-not-track="true"></script>`
      : '',
    // Only GitHub itself counts. It loads the images of a README, so previews and tests are left out.
    // A widget never waits for this and never fails because of it.
    widgetUsed(widget, request, details) {
      if (!countsWidgets || !request.headers['user-agent']?.startsWith('github-camo')) return;
      if (running >= MAX_AT_ONCE) return;
      running += 1;
      report(widget, { ...details, host: request.headers.host })
        .catch(() => console.error('Usage could not be reported'))
        .finally(() => (running -= 1));
    },
  };
}
