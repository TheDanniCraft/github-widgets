import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { createApp } from '../src/server.mjs';
import { sqliteStore, redisStore } from '../src/stores.mjs';

async function launch(path) {
  const app = createApp(sqliteStore(path));
  app.listen(0, '127.0.0.1');
  await once(app, 'listening');
  return {
    app,
    url: `http://127.0.0.1:${app.address().port}`,
    close: () => new Promise((resolve, reject) => app.close((error) => (error ? reject(error) : resolve()))),
  };
}
test('persistent counts, concurrent requests, isolation and read-only previews', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'widgetbee-'));
  let service;
  try {
    service = await launch(join(dir, 'counts.sqlite'));
    const request = (path, init) => fetch(service.url + path, init);
    assert.equal((await request('/preview/profile-views.svg')).status, 400);
    let preview = await request('/preview/profile-views.svg?username=Alice');
    assert.match(await preview.text(), /Profile views: 0/);
    await request('/preview/profile-views.svg?username=Alice');
    let response = await request('/stats/Alice');
    assert.match(await response.text(), /Profile views: 1 —/);
    assert.equal(response.headers.get('content-type'), 'image/svg+xml');
    assert.match(response.headers.get('cache-control'), /no-store/);
    await request('/stats/alice', { method: 'HEAD' });
    await Promise.all(Array.from({ length: 20 }, () => request('/stats/ALICE')));
    response = await request('/stats/alice');
    assert.match(await response.text(), /Profile views: 22 —/);
    response = await request('/stats/bob');
    assert.match(await response.text(), /Profile views: 1 —/);
    assert.equal((await request('/stats/alice', { method: 'POST' })).status, 405);
    assert.equal((await request('/stats/%3Cscript%3E')).status, 404);
    assert.equal((await request('/stats/' + 'a'.repeat(65))).status, 404);
    response = await request(
      '/preview/profile-views.svg?username=Alice&accent=%22%3E%3Cscript%3E&theme=unknown',
    );
    const svg = await response.text();
    assert.doesNotMatch(svg, /<script>/);
    assert.match(svg, /#808080/);
    assert.match(svg, /Profile views: 22/);
    const realStats = await (await request('/api/counters/Alice')).json();
    assert.equal(realStats.total, 22);
    assert.ok(realStats.history.length > 0);
    await service.close();
    service = await launch(join(dir, 'counts.sqlite'));
    response = await fetch(service.url + '/stats/alice');
    assert.match(await response.text(), /Profile views: 23 —/);
  } finally {
    if (service?.app.listening) await service.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test(
  'Redis atomically counts concurrent hits and preserves read-only requests',
  { skip: !process.env.TEST_REDIS_URL },
  async () => {
    const store = await redisStore(process.env.TEST_REDIS_URL);
    await store.writeConnection('test-alice', 'secret');
    assert.equal(await store.readConnection('test-alice'), 'secret');
    await store.writeConnection(':test', 'kept');
    await store.deleteConnections();
    assert.equal(await store.readConnection(':test'), 'kept');
    assert.equal(await store.readConnection('test-alice'), undefined);
    const summary = async (...args) => {
      const { total, today } = await store.hit(...args);
      return { total, today };
    };
    const id = 'test-' + crypto.randomUUID();
    try {
      assert.deepEqual(await summary(id, '2026-11-03', false), { total: 0, today: 0 });
      await Promise.all(Array.from({ length: 40 }, () => store.hit(id, '2026-11-03', true)));
      assert.deepEqual(await summary(id, '2026-11-03', false), { total: 40, today: 40 });
      assert.deepEqual(await summary(id, '2026-11-04', true), { total: 41, today: 1 });
    } finally {
      await store.close();
    }
  },
);

test('storage outages return unavailable instead of a misleading count', async () => {
  const store = {
    hit: async () => {
      throw new Error('offline');
    },
    healthy: async () => {
      throw new Error('offline');
    },
    close: async () => {},
  };
  const app = createApp(store);
  app.listen(0, '127.0.0.1');
  await once(app, 'listening');
  const base = `http://127.0.0.1:${app.address().port}`;
  try {
    assert.equal((await fetch(base + '/stats/alice')).status, 503);
    assert.equal((await fetch(base + '/healthz')).status, 503);
    assert.equal((await fetch(base + '/preview/profile-views.svg?username=Alice')).status, 503);
  } finally {
    await new Promise((resolve) => app.close(resolve));
  }
});

test('new counter limit leaves existing counters working and stores nothing over the limit', async () => {
  const app = createApp(sqliteStore(':memory:'), { newCountersPerMinute: 2 });
  app.listen(0, '127.0.0.1');
  await once(app, 'listening');
  const base = `http://127.0.0.1:${app.address().port}`;
  const total = async (name) => (await (await fetch(`${base}/api/counters/${name}`)).json()).total;
  try {
    for (const name of ['one', 'two', 'three'])
      assert.equal((await fetch(`${base}/stats/${name}`)).status, 200);
    await fetch(base + '/stats/one');
    assert.equal(await total('one'), 2);
    assert.equal(await total('two'), 1);
    assert.equal(await total('three'), 0);
  } finally {
    await new Promise((resolve) => app.close(resolve));
  }
});

test('the built page is served with caching for hashed files only', async () => {
  const page = mkdtempSync(join(tmpdir(), 'widgetbee-page-'));
  mkdirSync(join(page, 'assets'));
  writeFileSync(
    join(page, 'index.html'),
    '<title>Widgetbee</title><meta name="description" content="All widgets" />',
  );
  writeFileSync(join(page, 'logo.svg'), '<svg/>');
  writeFileSync(join(page, 'assets/app-123.js'), 'export {}');
  for (const [directory, status] of [
    [page, 200],
    [join(page, 'missing'), 503],
  ]) {
    const app = createApp(sqliteStore(':memory:'), { page: directory });
    app.listen(0, '127.0.0.1');
    await once(app, 'listening');
    const request = (path) => fetch(`http://127.0.0.1:${app.address().port}${path}`);
    try {
      assert.equal((await request('/')).status, status);
      assert.equal((await request('/stats/alice')).status, 200);
      assert.equal((await request('/widgets/profile-views')).status, status);
      if (status !== 200) continue;
      const widgetPage = await (await request('/widgets/profile-views')).text();
      assert.match(widgetPage, /<title>Profile views for your GitHub README \| Widgetbee<\/title>/);
      assert.match(widgetPage, /content="Shows how often/);
      for (const path of ['/widgets/nope', '/nope', '/a/b/c', '/preview/nope.svg']) {
        const url = `http://127.0.0.1:${app.address().port}${path}`;
        const forPeople = await fetch(url, { headers: { Accept: 'text/html,*/*' } });
        assert.equal(forPeople.status, 404, path);
        assert.match(forPeople.headers.get('content-type'), /text\/html/, path);
        const forOthers = await fetch(url, { headers: { Accept: 'image/*' } });
        assert.equal(forOthers.status, 404, path);
        assert.match(forOthers.headers.get('content-type'), /text\/plain/, path);
      }
      assert.match(await (await request('/')).text(), /<title>Widgetbee<\/title>/);
      assert.match((await request('/')).headers.get('content-type'), /text\/html/);
      assert.equal((await request('/')).headers.get('cache-control'), 'no-cache');
      assert.equal((await request('/logo.svg')).headers.get('content-type'), 'image/svg+xml');
      assert.match((await request('/assets/app-123.js')).headers.get('cache-control'), /immutable/);
      for (const path of ['/assets/nope.js', '/..%2fpackage.json', '/assets'])
        assert.equal((await request(path)).status, 404, path);
    } finally {
      await new Promise((resolve) => app.close(resolve));
    }
  }
  rmSync(page, { recursive: true });
});

test('search engines and link previews get full addresses only when the instance knows its own', async () => {
  const page = mkdtempSync(join(tmpdir(), 'widgetbee-page-'));
  writeFileSync(
    join(page, 'index.html'),
    '<head><title>Widgetbee</title><meta name="description" content="All widgets" /></head>',
  );
  for (const [publicUrl, origin] of [
    ['https://widgets.example.com/', 'https://widgets.example.com'],
    [undefined, undefined],
    ['javascript:alert(1)', undefined],
    ['"><script>', undefined],
  ]) {
    const app = createApp(sqliteStore(':memory:'), { page, publicUrl });
    app.listen(0, '127.0.0.1');
    await once(app, 'listening');
    const request = (path) => fetch(`http://127.0.0.1:${app.address().port}${path}`);
    try {
      const start = await (await request('/?github=connected')).text();
      assert.match(start, /property="og:title" content="Widgetbee"/);
      assert.match(start, /property="og:description" content="All widgets"/);
      const widget = await (await request('/widgets/profile-views')).text();
      assert.match(widget, /property="og:title" content="Profile views for your GitHub README \| Widgetbee"/);
      const sitemap = await request('/sitemap.xml');
      const robots = await request('/robots.txt');
      if (!origin) {
        assert.doesNotMatch(start, /canonical|og:image|og:url|<script/);
        assert.equal(sitemap.status, 404);
        assert.equal(robots.status, 404);
        continue;
      }
      assert.ok(start.includes(`<link rel="canonical" href="${origin}/" />`));
      assert.ok(start.includes(`property="og:image" content="${origin}/social.png"`));
      assert.ok(widget.includes(`<link rel="canonical" href="${origin}/widgets/profile-views" />`));
      const addresses = [...(await sitemap.text()).matchAll(/<loc>([^<]*)/g)].map(([, address]) => address);
      assert.equal(addresses[0], `${origin}/`);
      for (const address of addresses)
        assert.equal((await request(address.slice(origin.length))).status, 200, address);
      assert.ok((await robots.text()).includes(`Sitemap: ${origin}/sitemap.xml`));
    } finally {
      await new Promise((resolve) => app.close(resolve));
    }
  }
  rmSync(page, { recursive: true });
});

test('footer links are only published when configured with valid URLs', async () => {
  for (const [links, expected] of [
    [{}, {}],
    [{ imprint: 'javascript:alert(1)' }, {}],
    [{ imprint: 'https://example.com/imprint' }, { imprint: 'https://example.com/imprint' }],
    [{ status: 'https://status.example.com' }, { status: 'https://status.example.com' }],
  ]) {
    const app = createApp(sqliteStore(':memory:'), { links });
    app.listen(0, '127.0.0.1');
    await once(app, 'listening');
    try {
      const site = await (await fetch(`http://127.0.0.1:${app.address().port}/api/site`)).json();
      assert.deepEqual(site, {
        links: expected,
        hasGithub: false,
        countsPage: false,
        countsWidgets: false,
      });
    } finally {
      await new Promise((resolve) => app.close(resolve));
    }
  }
});

// A second widget, so the tests prove that nothing is tied to profile views.
const greeting = {
  id: 'greeting',
  path: 'hello',
  name: 'Greeting <3',
  category: 'Fun',
  description: 'Says hello.',
  width: 120,
  height: 40,
  settings: [
    {
      name: 'tone',
      label: 'Tone',
      choices: [
        { value: 'nice', label: 'Nice' },
        { value: 'loud', label: 'Loud' },
      ],
    },
  ],
  options: (params) => ({ tone: params.get('tone') === 'loud' ? 'loud' : 'nice' }),
  load: ({ name, views }) => views('hello:' + name.toLowerCase()),
  render: ({ total }, { name, tone }) =>
    `<svg xmlns="http://www.w3.org/2000/svg"><text>${tone} ${name} ${total}</text></svg>`,
};
const profileViews = (await import('../src/widgets/profile-views.mjs')).default;

test('additional widgets get their own embed, preview, settings and counters', async () => {
  const app = createApp(sqliteStore(':memory:'), { widgets: [profileViews, greeting] });
  app.listen(0, '127.0.0.1');
  await once(app, 'listening');
  const base = `http://127.0.0.1:${app.address().port}`;
  const text = async (path) => (await fetch(base + path)).text();
  try {
    assert.match(await text('/hello/Alice?tone=loud'), /loud Alice 1</);
    assert.match(await text('/preview/greeting.svg?username=Alice'), /nice Alice 1</);
    assert.match(await text('/preview/profile-views.svg?username=Alice'), /Profile views: 0/);
    assert.match(await text('/stats/alice'), /Profile views: 1 /);
    assert.match(await text('/hello/alice'), /nice alice 2</);
    for (const path of [
      '/hello',
      '/hello/',
      '/hello/a/b',
      '/hello/%3Cb%3E',
      '/preview/nope.svg?username=a',
      '/preview.svg?username=a',
      '/api/counters/hello:alice',
      '/greeting/alice',
    ])
      assert.equal((await fetch(base + path)).status, 404, path);
    const sample = await text('/preview/profile-views.svg?username=Alice&sample=true');
    assert.match(sample, /@Alice/);
    assert.match(sample, /Profile views: 1,284/);
    // Without example data, the preview falls back to the real numbers.
    assert.match(await text('/preview/greeting.svg?username=Alice&sample=true'), /nice Alice 2</);
    const catalog = JSON.parse(await text('/api/widgets'));
    assert.deepEqual(
      catalog.map(({ id }) => id),
      ['profile-views', 'greeting'],
    );
    assert.ok(catalog[0].settings[0].choices.length > 50);
    assert.deepEqual(
      catalog.map(({ hasSample }) => hasSample),
      [true, false],
    );
    assert.equal(catalog[1].settings[0].type, 'theme');
    assert.equal(catalog[1].settings[1].choices[1].value, 'loud');
    assert.deepEqual(catalog[1].classes, ['card']);
    // The shared style also works for widgets that know nothing about it.
    const styled = await fetch(base + '/preview/greeting.svg?username=Alice&background=ffcb2e');
    assert.match(await styled.text(), /class="card"[^>]+fill="#ffcb2e".*nice Alice 2/);
    assert.match(styled.headers.get('content-security-policy'), /default-src 'none'.*sandbox/);
  } finally {
    await new Promise((resolve) => app.close(resolve));
  }
});

test('broken or conflicting widgets fail at startup', () => {
  const start = (widgets) => {
    const store = sqliteStore(':memory:');
    try {
      createApp(store, { widgets });
    } finally {
      store.close();
    }
  };
  assert.throws(() => start([greeting, { ...greeting, id: 'other' }]), /already taken/);
  assert.throws(() => start([{ ...greeting, path: 'api' }]), /already taken/);
  assert.throws(() => start([{ ...greeting, render: undefined }]), /missing "render"/);
  assert.throws(() => start([{ ...greeting, settings: [{ name: 'css' }] }]), /every widget has it/);
});

test('a new widget gets its page, its place in the sitemap and its own link preview', async () => {
  const page = mkdtempSync(join(tmpdir(), 'widgetbee-'));
  writeFileSync(join(page, 'index.html'), '<head><title>Widgetbee</title></head>');
  let drawn = 0;
  const added = {
    id: 'brand-new',
    path: 'brand-new',
    name: 'Brand <new>',
    category: 'Profile',
    description: 'Was not there before.',
    width: 200,
    height: 40,
    load: async () => ({}),
    sample: () => ({}),
    render: () => {
      drawn++;
      return '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="40" viewBox="0 0 200 40"><text y="24">New</text></svg>';
    },
  };
  const origin = 'https://widgets.example.com';
  const widgets = [added, { ...added, id: 'no-example', path: 'no-example', sample: undefined }];
  const app = createApp(sqliteStore(':memory:'), { page, publicUrl: origin, widgets });
  app.listen(0, '127.0.0.1');
  await once(app, 'listening');
  const request = (path) => fetch(`http://127.0.0.1:${app.address().port}${path}`);
  try {
    assert.ok(
      (await (await request('/sitemap.xml')).text()).includes(`<loc>${origin}/widgets/brand-new</loc>`),
    );
    const html = await (await request('/widgets/brand-new')).text();
    assert.ok(html.includes(`property="og:image" content="${origin}/social/brand-new.png"`));
    const pictures = await Promise.all([1, 2].map(() => request('/social/brand-new.png')));
    for (const picture of pictures) {
      assert.equal(picture.headers.get('content-type'), 'image/png');
      const bytes = Buffer.from(await picture.arrayBuffer());
      assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], [1200, 630]);
    }
    assert.equal(drawn, 1);
    // The pictures with all widgets leave out the ones without an example and are drawn once as well.
    for (const [path, width, height] of [
      ['/banner.png', 2560, 840],
      ['/social.png', 1200, 630],
      ['/showcase.png', 2560],
    ]) {
      const before = drawn;
      for (const picture of await Promise.all([1, 2].map(() => request(path)))) {
        assert.equal(picture.headers.get('content-type'), 'image/png', path);
        const bytes = Buffer.from(await picture.arrayBuffer());
        assert.equal(bytes.readUInt32BE(16), width, path);
        if (height) assert.equal(bytes.readUInt32BE(20), height, path);
      }
      assert.equal(drawn, before + 1, path);
    }
    const moving = await request('/banner.svg');
    assert.equal(moving.headers.get('content-type'), 'image/svg+xml');
    const svg = await moving.text();
    assert.match(svg, /@keyframes wall-0/);
    assert.match(svg, /reverse/, 'columns next to each other move in opposite directions');
    assert.match(svg, /prefers-reduced-motion/);
    const plain = await (await request('/widgets/no-example')).text();
    assert.ok(plain.includes(`property="og:image" content="${origin}/social.png"`));
    for (const path of ['/social/no-example.png', '/social/unknown.png', '/social/brand-new.svg'])
      assert.equal((await request(path)).status, 404, path);
  } finally {
    await new Promise((resolve) => app.close(resolve));
    rmSync(page, { recursive: true });
  }
});
