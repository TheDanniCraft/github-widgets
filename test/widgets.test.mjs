import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createApp } from '../src/server.mjs';
import { sqliteStore } from '../src/stores.mjs';
import { fit, textWidth, wrap } from '../src/svg.mjs';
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
    '/languages/a/b',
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
