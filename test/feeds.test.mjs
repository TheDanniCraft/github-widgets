import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { feedClient, isPublicAddress, listFields, parseFeed, readAddress, readField } from '../src/feeds.mjs';

const ghost = `<?xml version="1.0"?><rss version="2.0"><channel><title><![CDATA[Danni's Blog]]></title>
<image><url>https://blog.example.com/favicon.png</url><title>Logo</title></image>
<item><title><![CDATA[Tips & <b>tricks</b>]]></title><pubDate>Thu, 23 Oct 2025 13:00:31 GMT</pubDate>
<media:content url="https://blog.example.com/content/images/2025/07/a.png" medium="image"/></item>
<item><title>Second &amp; last &#x1f41d;</title><description>&lt;img src=&quot;/b.jpg&quot;&gt;</description></item></channel></rss>`;
const atom = `<feed xmlns="http://www.w3.org/2005/Atom"><title>Notes</title>
<entry><title type="html">One &amp;amp; two</title><updated>2026-02-03T04:05:06Z</updated></entry><entry><title>cut`;

// Answers like the web, without the web.
function web(pages, options) {
  const asked = [];
  const request = (url, { signal }, respond) => {
    const call = new EventEmitter();
    call.destroy = () => {};
    call.end = () =>
      queueMicrotask(() => {
        asked.push(url);
        assert.ok(signal);
        const page = pages[url];
        if (page instanceof Error) return call.emit('error', page);
        const response = new EventEmitter();
        response.statusCode = page ? page.status || 200 : 404;
        response.headers = { 'content-type': page?.type, location: page?.location };
        respond(response);
        response.emit('data', Buffer.from(typeof page === 'string' ? page : page?.body || ''));
        response.emit('end');
      });
    return call;
  };
  return { asked, feeds: feedClient({ request, ...options }) };
}

test('addresses of blogs are public websites over HTTPS', () => {
  assert.equal(readAddress(' blog.example.com '), 'https://blog.example.com/');
  assert.equal(readAddress('http://example.com/a?b=c#d'), 'https://example.com/a?b=c');
  for (const value of [
    null,
    '',
    'localhost',
    'redis:6379',
    'https://example.com:8443',
    'https://me:secret@example.com',
    'file:///etc/passwd',
    'ftp://example.com',
    '127.0.0.1',
    '0x7f.1',
    '2130706433',
    'https://[::1]/',
    'https://[::ffff:10.0.0.1]/',
    `example.com/${'a'.repeat(300)}`,
  ])
    assert.equal(readAddress(value), undefined, value);
});

test('private networks are not public', () => {
  for (const address of ['1.1.1.1', '172.32.0.1', '2606:4700::1111'])
    assert.ok(isPublicAddress(address), address);
  for (const address of [
    '0.0.0.0',
    '10.1.2.3',
    '100.64.0.1',
    '127.0.0.1',
    '169.254.169.254',
    '172.16.0.1',
    '192.168.1.1',
    '224.0.0.1',
    '255.255.255.255',
    '::1',
    '::',
    '::ffff:127.0.0.1',
    '64:ff9b::a00:1',
    'fe80::1',
    'fd00::1',
    '2002:7f00:1::',
    '2001:db8::1',
    'example.com',
  ])
    assert.ok(!isPublicAddress(address), address);
});

test('a name that leads into a private network is never connected', async () => {
  let lookups = 0;
  const feeds = feedClient({
    lookup: (host, options, callback) => {
      lookups++;
      callback(null, [
        { address: '1.1.1.1', family: 4 },
        { address: '127.0.0.1', family: 4 },
      ]);
    },
  });
  assert.deepEqual(await feeds('https://rebind.example.com/'), {});
  assert.equal(lookups, 1);
});

test('reads RSS and Atom', () => {
  assert.deepEqual(parseFeed(ghost, 'https://blog.example.com/rss/'), {
    title: "Danni's Blog",
    posts: [
      {
        title: 'Tips & tricks',
        date: '2025-10-23',
        link: undefined,
        image: 'https://blog.example.com/content/images/2025/07/a.png',
      },
      { title: 'Second & last 🐝', link: undefined, image: 'https://blog.example.com/b.jpg' },
    ],
  });
  const { title, posts } = parseFeed(atom, 'https://example.com/');
  assert.equal(title, 'Notes');
  assert.deepEqual(posts, [{ title: 'One & two', date: '2026-02-03', link: undefined, image: undefined }]);
  assert.equal(parseFeed('<html><item></item></html>', 'https://example.com/'), undefined);
});

test('finds the feed of a blog and puts small pictures into the answer', async () => {
  const small = 'https://blog.example.com/content/images/size/w300/2025/07/a.png';
  const { asked, feeds } = web({
    'https://blog.example.com/':
      '<html><link rel="alternate" type="application/rss+xml" href="/rss/"></html>',
    'https://blog.example.com/rss/': ghost,
    [small]: { type: 'image/png', body: 'png' },
    'https://blog.example.com/b.jpg': { type: 'text/html', body: '<script>' },
  });
  const [first, second] = await Promise.all(
    [1, 2].map(() => feeds('https://blog.example.com/', { imageWidth: 300 })),
  );
  assert.equal(first, second);
  assert.equal(first.posts[0].image, `data:image/png;base64,${Buffer.from('png').toString('base64')}`);
  assert.equal(first.posts[1].image, undefined, 'only pictures become pictures');
  assert.ok(asked.includes(small));
  assert.equal(new Set(asked).size, asked.length);

  const medium = web({ 'https://medium.com/feed/@danni': ghost });
  assert.equal((await medium.feeds('https://medium.com/@danni')).posts.length, 2);
});

test('redirects are checked like the first address', async () => {
  const moved = web({
    'https://old.example.com/': { status: 301, location: 'http://new.example.com/rss' },
    'https://new.example.com/rss': ghost,
  });
  assert.equal((await moved.feeds('https://old.example.com/')).posts.length, 2);
  const inside = web({ 'https://bad.example.com/': { status: 302, location: 'http://169.254.169.254/' } });
  assert.deepEqual(await inside.feeds('https://bad.example.com/'), {});
  assert.deepEqual(inside.asked, ['https://bad.example.com/']);
  const loop = web({ 'https://loop.example.com/': { status: 302, location: '/' } });
  assert.deepEqual(await loop.feeds('https://loop.example.com/'), {});
  assert.equal(loop.asked.length, 4);
});

test('keeps posts for a while, also when the blog is down, and limits the requests', async () => {
  const pages = { 'https://a.example.com/': ghost };
  let time = 0;
  const { asked, feeds } = web(pages, { now: () => time, requestsPerMinute: 1 });
  await feeds('https://a.example.com/');
  assert.deepEqual(await feeds('https://b.example.com/'), {}, 'over the limit');
  time = 29 * 60_000;
  await feeds('https://a.example.com/');
  assert.equal(asked.length, 1);
  pages['https://a.example.com/'] = new Error('down');
  time = 31 * 60_000;
  assert.equal((await feeds('https://a.example.com/')).posts.length, 2);
  time = 26 * 60 * 60_000;
  assert.deepEqual(await feeds('https://a.example.com/'), {});
});

test('takes the picture from the post if the feed has none', async () => {
  const feed = `<rss><channel><title>A</title><item><title>One</title><link>https://a.example.com/one/</link></item></channel></rss>`;
  const { asked, feeds } = web({
    'https://a.example.com/rss': feed,
    'https://a.example.com/one/': '<head><meta content="/cover.jpg?a=1&amp;b=2" property="og:image"></head>',
    'https://a.example.com/cover.jpg?a=1&b=2': { type: 'image/jpeg', body: 'jpg' },
  });
  const { posts } = await feeds('https://a.example.com/rss', { imageWidth: 300 });
  assert.match(posts[0].image, /^data:image\/jpeg;base64,/);
  // A list needs no pictures, so it does not ask for them.
  asked.length = 0;
  await feeds('https://a.example.com/rss', {});
  assert.deepEqual(asked, ['https://a.example.com/rss']);
});

test('people can name the fields of unusual feeds', () => {
  const feed = `<rss><channel><title>A</title><item><title>Wrong</title><my:name>Right</my:name>
<cover><![CDATA[https://a.example.com/c.png]]></cover><thumb src="/t.png"/><box><img src="/i.png"></box>
<when>2026-05-06</when></item></channel></rss>`;
  const read = (fields) => parseFeed(feed, 'https://a.example.com/', fields).posts[0];
  const post = read({ title: 'my:name', date: 'when', image: 'cover' });
  assert.equal(post.title, 'Right');
  assert.equal(post.date, '2026-05-06');
  assert.equal(post.image, 'https://a.example.com/c.png');
  assert.equal(read({ image: 'thumb@src' }).image, 'https://a.example.com/t.png');
  assert.equal(read({ image: 'box' }).image, 'https://a.example.com/i.png');
  assert.equal(read({ title: 'missing' }).title, 'Wrong', 'falls back');
  assert.equal(readField(' media:content@url '), 'media:content@url');
  for (const value of [null, '', 'a b', '(a+)+', 'a@', '<x>', 'a'.repeat(60)])
    assert.equal(readField(value), undefined);
});

test('recognizes the blog system and lists the fields with examples', async () => {
  const feed = ghost.replace('<image>', '<generator>Ghost 6.85</generator><image>');
  const small = 'https://blog.example.com/content/images/size/w300/2025/07/a.png';
  const { feeds } = web({
    'https://blog.example.com/rss/': feed,
    [small]: { type: 'image/png', body: 'png' },
  });
  const found = await feeds.inspect('https://blog.example.com/rss/');
  assert.deepEqual([found.engine.name, found.engine.version], ['Ghost', '6.85']);
  assert.equal(found.posts[0].title, 'Tips & tricks');
  assert.deepEqual(found.fields.title, [{ field: 'title', sample: 'Tips & tricks' }]);
  assert.deepEqual(found.fields.date, [{ field: 'pubDate', sample: '2025-10-23' }]);
  assert.deepEqual(
    found.fields.image.map(({ field, sample }) => [field, sample.slice(0, 15)]),
    [['media:content@url', 'data:image/png;']],
  );
  assert.deepEqual(await feeds.inspect('https://nothing.example.com/'), {});
  // Unclosed sections must not slow the server down.
  const start = Date.now();
  listFields(`<rss><item>${'<![CDATA['.repeat(200_000)}</item></rss>`, 'https://example.com/');
  assert.ok(Date.now() - start < 1000);
});

test('small pictures and the text of badges are kept for a while', async () => {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg"/>';
  const { feeds, asked } = web({
    'https://raw.githubusercontent.com/a/b/main/logo.svg': { body: svg, type: 'text/plain' },
    'https://a.test/page': { body: '<html></html>', type: 'text/html' },
    'https://a.test/large.png': { body: 'x'.repeat(200_000), type: 'image/png' },
    'https://a.test/badge.json': { body: '{"message":"1"}', type: 'application/json' },
  });
  const { image } = await feeds.icon('https://github.com/a/b/blob/main/logo.svg');
  assert.equal(image, `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`);
  for (const address of ['https://a.test/page', 'https://a.test/large.png', 'https://a.test/missing'])
    assert.equal((await feeds.icon(address)).image, undefined, address);
  for (let time = 0; time < 2; time++)
    assert.deepEqual((await feeds.json('https://a.test/badge.json')).json, { message: '1' });
  assert.equal(asked.filter((address) => `${address}`.endsWith('badge.json')).length, 1);
});
