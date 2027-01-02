import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createApp } from '../src/server.mjs';
import { sqliteStore } from '../src/stores.mjs';
import { fit, textWidth, wrap } from '../src/svg.mjs';
import contributors from '../src/widgets/contributors.mjs';
import releases from '../src/widgets/releases.mjs';
import repositoryCard from '../src/widgets/repository-card.mjs';
import { group, scale } from '../src/widgets/star-history.mjs';
import { timeline } from '../src/widgets/typing-text.mjs';

async function start(t, options) {
  const app = createApp(sqliteStore(':memory:'), options);
  app.listen(0, '127.0.0.1');
  await once(app, 'listening');
  t.after(() => new Promise((resolve) => app.close(resolve)));
  return async (path) => {
    const response = await fetch(`http://127.0.0.1:${app.address().port}${path}`);
    return { status: response.status, text: await response.text() };
  };
}

const repository = (values) => ({
  name: 'Hello',
  owner: { login: 'Alice' },
  description: 'Says <hello>',
  stargazerCount: 12,
  forkCount: 3,
  primaryLanguage: { name: 'C', color: '#555555' },
  issues: { totalCount: 1 },
  pullRequests: { totalCount: 2 },
  createdAt: new Date(Date.now() - 40 * 7 * 86_400_000).toISOString(),
  ...values,
});

function fakeGithub(values) {
  const state = { owners: [], paths: [] };
  const github = async (owner, query, variables, pick) => {
    state.owners.push(owner);
    return pick({ repository: values && repository(values) });
  };
  github.read = async (owner, paths, pick) => {
    state.paths.push(...paths);
    return pick(
      paths.map((_, page) =>
        Array.from({ length: page ? 11 : 30 }, (_, index) => ({
          week: Math.floor(Date.now() / 1000) - (page * 30 + index) * 7 * 86_400,
          total: index === 0 ? 5 : 0,
        })),
      ),
    );
  };
  return { state, github };
}

test('repository widgets take an owner and a repository', async (t) => {
  const { state, github } = fakeGithub({});
  const get = await start(t, { github });
  const card = await get('/repo/Alice/Hello');
  assert.match(card.text, /Says &#60;hello&#62;/);
  assert.match(card.text, /class="fact stars"/);
  assert.doesNotMatch((await get('/repo/Alice/Hello?stars=hide')).text, /class="fact stars"/);
  assert.deepEqual(new Set(state.owners), new Set(['alice']));
  const history = await get('/star-history/Alice/Hello');
  assert.match(history.text, />12</);
  assert.equal(state.paths.length, 2);
  assert.match(state.paths[1], /^\/repos\/alice\/hello\/stargazers\/history\?per_page=30&page=2$/);
  for (const path of [
    '/repo/Alice',
    '/repo/Alice/',
    '/repo/Alice/a/b',
    '/repo/Alice/%3Cb%3E',
    '/languages/a/b/c',
    '/contributions/a/b',
    '/releases/a',
  ])
    assert.equal((await get(path)).status, 404, path);
  assert.equal((await get('/preview/repository-card.svg?username=alice')).status, 400);
  assert.equal((await get('/preview/repository-card.svg?username=alice/..')).status, 400);
});

test('private repositories look like unknown ones, even if the token can see them', async (t) => {
  for (const values of [{ isPrivate: true }, undefined]) {
    const { state, github } = fakeGithub(values);
    const get = await start(t, { github });
    for (const path of ['/repo/alice/hello', '/star-history/alice/hello']) {
      const { text } = await get(path);
      assert.match(text, /No public repository with this name/);
      assert.doesNotMatch(text, /Says/);
    }
    assert.equal(state.paths.length, 0);
  }
});

test('widgets without a name only answer at their own path', async (t) => {
  const asked = [];
  const feeds = async (address, { imageWidth, fields }) => {
    asked.push([address, imageWidth, fields]);
    return { title: 'Blog <3', posts: [{ title: 'First "post"', date: '2026-01-02' }] };
  };
  feeds.inspect = async () => ({
    engine: { name: 'Ghost', version: '6.85' },
    posts: [{ title: 'First' }],
    fields: { title: [{ field: 'title', sample: 'First' }], image: [], date: [] },
  });
  const get = await start(t, { feeds });
  const inspection = JSON.parse((await get('/api/inspect/blog-posts?blog=blog.example.com')).text);
  assert.match(inspection.message, /^Ghost 6\.85 detected/);
  assert.deepEqual(inspection.choices.title[1], { value: 'title', label: 'title', sample: 'First' });
  assert.ok(JSON.parse((await get('/api/inspect/blog-posts?blog=10.0.0.1')).text).isProblem);
  for (const path of ['/api/inspect/typing-text', '/api/inspect/nope', '/api/inspect'])
    assert.equal((await get(path)).status, 404, path);
  assert.match((await get('/typing?lines=Hello%20<b>;Bye')).text, /Hello &#60;b&#62;/);
  assert.match((await get('/typing')).text, /Add your text/);
  assert.equal((await get('/typing/alice')).status, 404);
  const posts = await get('/blog-posts?blog=blog.example.com&layout=list&image=cover@src&title=(a');
  assert.match(posts.text, /Blog &#60;3/);
  assert.match(posts.text, /Jan 2, 2026/);
  assert.match(posts.text, /height="70"/, 'as high as the one post needs');
  // The preview shows real posts as soon as there is an address.
  assert.match((await get('/preview/blog-posts.svg?sample=true&blog=blog.example.com')).text, /First/);
  assert.match((await get('/preview/blog-posts.svg?sample=true')).text, /My blog/);
  assert.match((await get('/blog-posts?blog=127.0.0.1')).text, /Add the address/);
  assert.deepEqual(asked, [
    ['https://blog.example.com/', undefined, { image: 'cover@src' }],
    ['https://blog.example.com/', 300, {}],
  ]);
});

test('texts are cut and wrapped by the space they take', () => {
  assert.equal(textWidth('ab🐝漢'), 6);
  assert.equal(fit('Hello world', 11), 'Hello world');
  assert.equal(fit('Hello world', 7), 'Hello…');
  assert.equal(fit('a\u0000b\uD800c', 9), 'abc');
  assert.deepEqual(wrap('one two three four', 7, 2), ['one two', 'three…']);
  assert.deepEqual(wrap('', 7, 2), []);
});

test('the scale has round steps and groups keep every star', () => {
  assert.deepEqual(scale(19), [0, 10, 20]);
  assert.deepEqual(scale(1), [0, 1]);
  assert.deepEqual(scale(144_000), [0, 50_000, 100_000, 150_000]);
  const weeks = Array.from({ length: 205 }, (_, index) => [index, 1]);
  const groups = group(weeks, 100);
  assert.ok(groups.length <= 100);
  assert.equal(
    groups.reduce((sum, [, count]) => sum + count, 0),
    205,
  );
  assert.equal(groups.at(-1)[1], 3);
});

test('typing goes forward in time and stops with the last line if it does not repeat', () => {
  const lines = [{ widths: [1, 1] }, { widths: [1] }];
  for (const isRepeated of [true, false]) {
    const { steps, duration } = timeline(lines, 0.1, isRepeated);
    for (let index = 1; index < steps.length; index++) assert.ok(steps[index].time > steps[index - 1].time);
    assert.ok(steps.at(-1).time < duration);
    assert.equal(steps.at(-1).typed, isRepeated ? 0 : 1);
  }
});

const look = { text: '#111111', accent: '#222222', name: 'alice/hello', day: '2027-01-02' };
function draw(widget, data, query = '') {
  const options = widget.options(new URLSearchParams(query));
  const svg = widget.render(data, { ...options, ...look });
  const { width, height } = widget.size(options, data);
  assert.ok(svg.includes(`width="${width}" height="${height}" viewBox`));
  assert.doesNotMatch(svg, /NaN|undefined|Infinity/);
  return svg;
}

test('the repository card can leave out zeros and show another description', () => {
  const data = { ...repositoryCard.sample(look), forks: 0, pulls: 0 };
  assert.match(draw(repositoryCard, data), /class="fact forks"/);
  for (const layout of ['banner', 'card', 'compact']) {
    const svg = draw(repositoryCard, data, `zeros=hide&layout=${layout}`);
    assert.doesNotMatch(svg, /class="fact (forks|pulls)"/);
    assert.match(svg, /class="fact issues"/, layout);
  }
  const empty = { ...data, language: null, stars: 0, issues: 0 };
  assert.doesNotMatch(draw(repositoryCard, empty, 'zeros=hide'), /class="fact/);
  const long = { ...data, description: 'word '.repeat(80) };
  for (const layout of ['banner', 'card'])
    assert.equal(draw(repositoryCard, long, `layout=${layout}`).match(/class="description"/g).length, 3);
  const own = draw(repositoryCard, long, 'about=Short%20%3Cb%3E%00');
  assert.match(own, />Short &#60;b&#62;</);
  assert.doesNotMatch(own, /word/);
});

test('cards next to each other can have the same size', async (t) => {
  const request = await start(t, { github: fakeGithub().github });
  const sizeOf = (svg) =>
    svg
      .match(/width="(\d+)" height="(\d+)"/)
      .slice(1)
      .map(Number);
  const preview = async (id, query) =>
    (await request(`/preview/${id}.svg?username=alice/hello&sample=true&${query}`)).text;
  for (const look of ['', '&border=888888', '&theme=ambient_gradient', '&theme=dracula&background=101010'])
    for (const [width, height] of [
      [460, 212],
      [461, 213],
      [250, 120],
      [1000, 600],
    ])
      for (const [id, query] of [
        ['repository-card', 'layout=card'],
        ['repository-card', `layout=banner&about=${'word+'.repeat(40)}`],
        ['releases', 'count=5'],
        ['releases', 'count=1&layout=list'],
      ]) {
        const svg = await preview(id, `${query}&width=${width}&height=${height}${look}`);
        assert.deepEqual(sizeOf(svg), [width, height], `${id} ${query}${look}`);
        assert.doesNotMatch(svg, /NaN|undefined|(?:width|height|rx)="-/, `${id} ${query}${look}`);
      }
  // Anything else than a number is ignored, and numbers stay within their limits.
  const normal = await preview('releases', '');
  for (const value of ['abc', '-5', '1e3', '99999', '%22%3E', ''])
    assert.equal(await preview('releases', `width=${value}&height=${value}`), normal, value);
  assert.deepEqual(sizeOf(await preview('releases', 'width=9000&height=1')), [1000, 120]);
  // The compact layout keeps its size.
  const compact = await preview('repository-card', 'layout=compact');
  assert.equal(await preview('repository-card', 'layout=compact&width=460&height=212'), compact);
  // All five releases stay, a long description is cut.
  const five = await preview('releases', 'count=5&width=460&height=212&theme=ambient_gradient');
  assert.equal(five.match(/class="version"/g).length, 5);
  const long = await preview(
    'repository-card',
    `layout=card&width=460&height=212&about=${'word+'.repeat(48)}`,
  );
  assert.match(long, /…<\/text>/);
});

test('releases leave out drafts, repeated versions and private repositories', async () => {
  const release = (tagName, name, publishedAt, values) => ({
    tagName,
    name,
    publishedAt,
    isDraft: false,
    isPrerelease: false,
    ...values,
  });
  const nodes = [
    release('v1.0.0', 'v1.0.0', '2026-12-01T10:00:00Z'),
    release('v2.0.0-beta', 'Try it', '2027-01-01T10:00:00Z', { isPrerelease: true }),
    release('v1.1.0', '1.1.0: <Fast>', '2026-12-20T10:00:00Z'),
    release('v3', 'Secret', null, { isDraft: true }),
    release('v1', '100 things', '2026-11-01T10:00:00Z'),
  ];
  const load = (values) =>
    releases.load({
      name: 'Alice/Hello',
      github: async (query, variables, pick) =>
        pick({ repository: values && { releases: { nodes }, ...values } }),
    });
  const data = await load({ isPrivate: false });
  assert.deepEqual(
    data.releases.map(({ version, title }) => [version, title]),
    [
      ['v2.0.0-beta', 'Try it'],
      ['v1.1.0', '<Fast>'],
      ['v1.0.0', ''],
      ['v1', '100 things'],
    ],
  );
  for (const layout of ['timeline', 'list']) {
    const svg = draw(releases, data, `layout=${layout}&count=5`);
    assert.match(svg, /&#60;Fast&#62;/);
    assert.match(svg, /Dec 20, 2026/);
    assert.doesNotMatch(svg, /Secret|<Fast>/);
    assert.doesNotMatch(draw(releases, data, `layout=${layout}&prereleases=hide`), /beta/);
  }
  assert.match(draw(releases, data, 'titles=hide'), /v1\.1\.0<\/text><g class="mark">.*Latest/);
  assert.match(draw(releases, { releases: [], stable: [] }), /No releases yet/);
  for (const values of [undefined, { isPrivate: true }])
    assert.match(draw(releases, await load(values)), /No public repository with this name/);
});

test('contributors show who is there, without bots, and say how many are missing', async (t) => {
  const people = Array.from({ length: 20 }, (_, index) => ({
    login: index === 1 ? 'helper[bot]' : `person-${index}`,
    type: index === 1 ? 'Bot' : 'User',
    contributions: 20 - index,
    avatar_url: `https://avatars.githubusercontent.com/u/${index}`,
  }));
  const state = { pictures: 0, isPrivate: false, reads: 0 };
  const github = async (owner, query, variables, pick) =>
    pick({ repository: { isPrivate: state.isPrivate } });
  github.read = async (owner, paths, pick) => {
    state.reads += 1;
    return pick([people]);
  };
  github.avatars = async (shown) => {
    state.pictures = shown.length;
    return shown.map((person, index) => ({
      ...person,
      picture: index ? 'data:image/png;base64,AA' : undefined,
    }));
  };
  const get = await start(t, { github });
  const grid = (await get('/contributors/alice/hello')).text;
  assert.equal(grid.match(/class="person"/g).length, 15);
  assert.equal(grid.match(/<image /g).length, 14, 'without a picture there is a letter');
  assert.match(grid, />\+4</);
  assert.doesNotMatch(grid, /helper/);
  assert.equal(state.pictures, 15, 'only asks for the pictures it shows');
  const list = (await get('/contributors/alice/hello?layout=list&bots=show&count=24')).text;
  assert.match(list, /helper\[bot\]/);
  assert.match(list, />1 commit</);
  assert.doesNotMatch(list, /class="more"/);
  state.isPrivate = true;
  state.reads = 0;
  assert.match((await get('/contributors/alice/hello')).text, /No public repository with this name/);
  assert.equal(state.reads, 0);
  const sample = contributors.sample();
  assert.match(draw(contributors, { people: [], isCut: false }), /No contributors yet/);
  assert.match(draw(contributors, { ...sample, isCut: true }), />\d+\+</);
});
