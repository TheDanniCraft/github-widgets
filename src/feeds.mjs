import { lookup as systemLookup } from 'node:dns';
import { request as httpsRequest } from 'node:https';
import { BlockList, isIP } from 'node:net';

// Reads the newest posts of a blog. The address comes from the public URL of a widget, so this only talks to
// public servers over HTTPS and never to the network that Widgetbee itself runs in.
const MINUTE = 60_000;
const MEGABYTE = 1024 * 1024;

const reserved = new BlockList();
for (const [address, prefix] of [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.0.2.0', 24],
  ['192.88.99.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['198.51.100.0', 24],
  ['203.0.113.0', 24],
  ['224.0.0.0', 3],
])
  reserved.addSubnet(address, prefix, 'ipv4');
for (const [address, prefix] of [
  ['2001::', 23],
  ['2001:db8::', 32],
  ['2002::', 16],
  ['3fff::', 20],
])
  reserved.addSubnet(address, prefix, 'ipv6');
const globalIpv6 = new BlockList();
globalIpv6.addSubnet('2000::', 3, 'ipv6');

export function isPublicAddress(address) {
  const version = isIP(address);
  if (version === 4) return !reserved.check(address, 'ipv4');
  return version === 6 && globalIpv6.check(address, 'ipv6') && !reserved.check(address, 'ipv6');
}

// The connection uses exactly the addresses that were checked, so a name can not change in between.
const publicLookup = (lookup) => (host, options, callback) =>
  lookup(host, { ...options, all: true }, (error, addresses) => {
    if (error) return callback(error);
    if (!addresses.length || !addresses.every(({ address }) => isPublicAddress(address)))
      return callback(new Error('Not a public address'));
    if (options.all) return callback(null, addresses);
    callback(null, addresses[0].address, addresses[0].family);
  });

// The address of a blog as people type it, or nothing.
export function readAddress(value) {
  const text = (value || '').trim();
  if (!text || text.length > 300) return;
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(text) ? text : `https://${text}`);
    if (url.protocol === 'http:') url.protocol = 'https:';
    const host = url.hostname;
    if (url.protocol !== 'https:' || url.port || url.username || url.password) return;
    if (isIP(host.replace(/^\[|\]$/g, '')) || !/\.[a-z][a-z\d-]*$/i.test(host)) return;
    url.hash = '';
    return url.href;
  } catch {
    return undefined;
  }
}

// One answer, cut off at the limit. A feed starts with the newest posts, so its beginning is enough.
function download(address, { limit, lookup, request, signal }) {
  return new Promise((resolve, reject) => {
    const call = request(
      address,
      {
        lookup: publicLookup(lookup),
        signal,
        agent: false,
        headers: { 'User-Agent': 'widgetbee', Accept: '*/*', 'Accept-Encoding': 'identity' },
      },
      (response) => {
        const chunks = [];
        let size = 0;
        const finish = (isCut) => {
          resolve({
            status: response.statusCode,
            location: response.headers.location,
            type: response.headers['content-type'] || '',
            body: Buffer.concat(chunks).subarray(0, limit),
            isCut,
          });
          if (isCut) call.destroy();
        };
        response.on('data', (chunk) => {
          chunks.push(chunk);
          size += chunk.length;
          if (size > limit) finish(true);
        });
        response.on('end', () => finish(false));
        response.on('error', reject);
      },
    );
    call.on('error', reject);
    call.end();
  });
}

// --- Reading XML and HTML. Plain searching instead of large patterns, because the text can be anything.

const entities = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', hellip: '…' };
const decode = (text) =>
  text.replace(/&(#x[\da-f]{1,6}|#\d{1,7}|[a-z]{2,8});/gi, (all, name) => {
    if (name[0] !== '#') return entities[name.toLowerCase()] ?? all;
    const code = /^#x/i.test(name) ? parseInt(name.slice(2), 16) : Number(name.slice(1));
    return code <= 0x10ffff ? String.fromCodePoint(code) : '';
  });

// The content between <name> and </name>, starting the search at from.
function element(xml, name) {
  const start = xml.search(new RegExp(`<${name}[\\s>]`, 'i'));
  if (start < 0) return '';
  const open = xml.indexOf('>', start);
  const close = xml.indexOf(`</${name}>`, open);
  return open < 0 || close < 0 || xml[open - 1] === '/' ? '' : xml.slice(open + 1, close);
}

const tags = (text, name) => text.match(new RegExp(`<${name}\\s[^<>]{1,2000}>`, 'gi')) || [];
const attribute = (tag, name) => {
  const match = tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i'));
  return match ? decode(match[1] ?? match[2]) : '';
};

function plain(content) {
  const text = content.trim();
  const inner = text.startsWith('<![CDATA[') ? text.slice(9, text.lastIndexOf(']]>')) : decode(text);
  return decode(inner.replace(/<[^<>]*>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

const resolveUrl = (value, base) => {
  try {
    return readAddress(new URL(value, base).href);
  } catch {
    return undefined;
  }
};

function findImage(item, base) {
  for (const name of ['media:content', 'media:thumbnail', 'enclosure'])
    for (const tag of tags(item, name)) {
      const kind = `${attribute(tag, 'medium')} ${attribute(tag, 'type')}`;
      const url = attribute(tag, 'url');
      if (
        url &&
        (name === 'media:thumbnail' || /image/i.test(kind) || /\.(?:png|jpe?g|webp|gif)$/i.test(url))
      )
        return resolveUrl(url, base);
    }
  const [first] = tags(item.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"'), 'img');
  return first && resolveUrl(attribute(first, 'src'), base);
}

// A field of the feed that people name themselves, for example "media:thumbnail" or "enclosure@url".
const FIELD = /^[a-z_][\w:-]{0,40}(?:@[a-z_][\w:-]{0,40})?$/i;
export const readField = (value) => (FIELD.test((value || '').trim()) ? value.trim() : undefined);

function namedField(item, field) {
  if (!field) return '';
  const [name, key] = field.split('@');
  return key ? attribute(tags(item, name)[0] || '', key) : plain(element(item, name));
}

// The address of a picture can be the text, an attribute or a picture inside the text.
function namedImage(item, field, base) {
  if (!field) return;
  const [name, key] = field.split('@');
  const [tag = ''] = tags(item, name);
  const inner = element(item, name);
  const text = plain(inner);
  const found =
    (key && attribute(tag, key)) ||
    attribute(tag, 'url') ||
    attribute(tag, 'href') ||
    (/^(?:https?:\/\/|\/)\S+$/i.test(text) && text);
  return found ? resolveUrl(found, base) : findImage(inner, base);
}

// Atom has the address of a post in an attribute, RSS in the text.
function findLink(item, base) {
  const links = tags(item, 'link').filter((tag) => attribute(tag, 'href'));
  const link = links.find((tag) => /^(?:alternate)?$/i.test(attribute(tag, 'rel')));
  const address = link ? attribute(link, 'href') : plain(element(item, 'link'));
  return address ? resolveUrl(address, base) : undefined;
}

// fields can name where the title, the date and the image are. Everything else is found automatically.
export function parseFeed(xml, base, fields = {}, limit = 5) {
  const name = /<item[\s>]/i.test(xml) ? 'item' : 'entry';
  const [head, ...parts] = xml.split(new RegExp(`<${name}(?=[\\s>])`, 'i'));
  if (!/<(?:rss|feed|rdf:RDF)[\s>]/i.test(head)) return;
  const posts = parts
    .filter((part) => part.includes(`</${name}>`))
    .slice(0, limit)
    .map((part) => {
      const item = part.slice(0, part.indexOf(`</${name}>`));
      const date = [fields.date, 'pubDate', 'published', 'dc:date', 'updated']
        .map((field) => new Date(namedField(item, field) || NaN))
        .find((date) => !Number.isNaN(date.getTime()));
      return {
        title: (namedField(item, fields.title) || plain(element(item, 'title'))).slice(0, 300) || 'Untitled',
        ...(date && { date: date.toISOString().slice(0, 10) }),
        link: findLink(item, base),
        image: namedImage(item, fields.image, base) || findImage(item, base),
      };
    });
  return { title: plain(element(head, 'title')).slice(0, 100), posts };
}

// --- Finding the feed

// Some sites do not name their feed on the page, or do not let programs read the page.
function knownFeed(address) {
  const { hostname, pathname } = new URL(address);
  const [first] = pathname.split('/').filter(Boolean);
  if (/^(?:www\.)?medium\.com$/.test(hostname) && first && first !== 'feed')
    return `https://medium.com/feed/${first}`;
  if (hostname === 'dev.to' && first && first !== 'feed') return `https://dev.to/feed/${first}`;
}

const linkedFeed = (html, base) =>
  tags(html, 'link')
    .filter((tag) => /alternate/i.test(attribute(tag, 'rel')))
    .filter((tag) => /(?:rss|atom)\+xml/i.test(attribute(tag, 'type')))
    .map((tag) => resolveUrl(attribute(tag, 'href'), base))
    .find(Boolean);

// Ghost makes small versions of its pictures. The original can be several megabytes.
const resized = (url, width) =>
  url.replace(/\/content\/images\/(?:size\/[^/]+\/)?(?!icon\/)/, `/content/images/size/w${width}/`);

// The picture that a page shows when people share it.
const sharedImage = (html, base) =>
  tags(html, 'meta')
    .filter((tag) =>
      /^(?:og|twitter):image(?::url)?$/i.test(attribute(tag, 'property') || attribute(tag, 'name')),
    )
    .map((tag) => resolveUrl(attribute(tag, 'content'), base))
    .find(Boolean);

const imageTypes = /^image\/(?:png|jpeg|webp|gif)\b/i;

export function feedClient({
  lookup = systemLookup,
  request = httpsRequest,
  now = Date.now,
  freshFor = 30 * MINUTE,
  usableFor = 24 * 60 * MINUTE,
  requestsPerMinute = 300,
  timeout = 8000,
  maxBytes = 40 * MEGABYTE,
} = {}) {
  const cache = new Map();
  let bytes = 0;
  let windowStart = -Infinity;
  let used = 0;

  async function get(address, limit, signal) {
    let url = address;
    for (let step = 0; step < 4; step++) {
      if (now() - windowStart >= MINUTE) [windowStart, used] = [now(), 0];
      if (used >= requestsPerMinute) throw new Error('Too many feed requests');
      used++;
      const answer = await download(url, { limit, lookup, request, signal });
      if (![301, 302, 303, 307, 308].includes(answer.status)) return { ...answer, url };
      url = answer.location && resolveUrl(answer.location, url);
      if (!url) throw new Error('Not a public address');
    }
    throw new Error('Too many redirects');
  }

  async function readFeed(address, fields, signal) {
    const first = await get(knownFeed(address) || address, 2 * MEGABYTE, signal);
    const text = first.body.toString();
    const feed = first.status === 200 && parseFeed(text, first.url, fields);
    if (feed) return feed;
    const linked = linkedFeed(text, first.url);
    for (const url of linked ? [linked] : ['/rss/', '/feed/'].map((path) => resolveUrl(path, first.url))) {
      const answer = await get(url, 2 * MEGABYTE, signal).catch(() => {});
      const found = answer?.status === 200 && parseFeed(answer.body.toString(), answer.url, fields);
      if (found) return found;
    }
  }

  // GitHub only shows pictures that are part of the SVG.
  async function readImage(url, width, signal) {
    for (const candidate of new Set([resized(url, width), resized(url, 300), url])) {
      const answer = await get(candidate, 400 * 1024, signal).catch(() => {});
      const type = answer?.type.match(imageTypes)?.[0].toLowerCase();
      if (answer?.status === 200 && type && !answer.isCut)
        return `data:${type};base64,${answer.body.toString('base64')}`;
    }
  }

  // Many feeds have no pictures. Then the post itself names one.
  async function findPicture({ image, link }, width, signal) {
    const found = image && (await readImage(image, width, signal));
    if (found || !link) return found;
    const page = await get(link, 400 * 1024, signal).catch(() => {});
    const shared = page?.status === 200 && sharedImage(page.body.toString(), page.url);
    return shared && shared !== image ? readImage(shared, width, signal) : undefined;
  }

  async function load(address, { imageWidth, fields }) {
    const signal = AbortSignal.timeout(timeout);
    const feed = await readFeed(address, fields, signal);
    if (!feed) return {};
    const posts = await Promise.all(
      feed.posts.map(async ({ title, date, ...post }) => ({
        title,
        date,
        image: imageWidth ? await findPicture(post, imageWidth, signal) : undefined,
      })),
    );
    return { title: feed.title, posts };
  }

  function save(key, values) {
    bytes -= cache.get(key)?.size || 0;
    cache.delete(key);
    if (!values) return;
    const size = 200 + key.length + JSON.stringify(values.value || '').length;
    cache.set(key, { ...values, size });
    bytes += size;
    while (bytes > maxBytes && cache.size > 1) save(cache.keys().next().value);
  }

  // The newest posts, or an empty object if there is no feed.
  // imageWidth is the width of the pictures, without it there are none.
  return async function readPosts(address, options = {}) {
    const key = JSON.stringify([address, options.imageWidth, options.fields]);
    const entry = cache.get(key) || {};
    if (entry.pending) return entry.pending;
    if (now() < entry.retryAt) return entry.value;
    const pending = load(address, options).then(
      (value) => {
        // A missing feed may appear soon, for example when somebody corrects a setting of the blog.
        save(key, { value, loadedAt: now(), retryAt: now() + (value.posts ? freshFor : MINUTE) });
        return value;
      },
      () => {
        // Old posts are better than none.
        const value = now() - entry.loadedAt < usableFor ? entry.value : {};
        save(key, { ...entry, pending: undefined, value, retryAt: now() + MINUTE });
        return value;
      },
    );
    save(key, { ...entry, pending });
    return pending;
  };
}
