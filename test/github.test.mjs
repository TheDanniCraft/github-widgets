import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { githubClient } from '../src/github.mjs';
import { createApp } from '../src/server.mjs';
import { sqliteStore } from '../src/stores.mjs';
import contributions, { streaks } from '../src/widgets/contributions.mjs';
import githubStats from '../src/widgets/github-stats.mjs';
import languages from '../src/widgets/languages.mjs';

const answer = (body, ok = true) => ({ ok, status: ok ? 200 : 502, json: async () => body });

function setup(respond, options) {
  const state = { time: 0, calls: [] };
  const github = githubClient('secret', {
    now: () => state.time,
    fetch: async (url, init) => {
      state.calls.push(init);
      return respond(state.calls.length);
    },
    ...options,
  });
  return { state, github };
}

test('asks GitHub once per 30 minutes, also for requests at the same time', async () => {
  const { state, github } = setup((call) => answer({ data: { call } }));
  const ask = () => github('alice', 'query', { login: 'alice' }, ({ call }) => call);
  assert.deepEqual(await Promise.all([ask(), ask(), ask()]), [1, 1, 1]);
  state.time = 29 * 60_000;
  assert.equal(await ask(), 1);
  state.time = 30 * 60_000;
  assert.equal(await ask(), 2);
  assert.equal(state.calls[0].headers.Authorization, 'Bearer secret');
});

test('keeps old numbers while GitHub is down, but not forever', async () => {
  const { state, github } = setup((call) => answer({ data: 'fresh' }, call === 1));
  assert.equal(await github('alice', 'query', {}), 'fresh');
  state.time = 60 * 60_000;
  assert.equal(await github('alice', 'query', {}), 'fresh');
  assert.equal(await github('alice', 'query', {}), 'fresh');
  assert.equal(state.calls.length, 2, 'waits before it asks again');
  state.time = 25 * 60 * 60_000;
  await assert.rejects(github('alice', 'query', {}));
});

test('stays below the limit and tells unknown users from failures', async () => {
  const limited = setup(() => answer({ data: {} }), { requestsPerMinute: 1 });
  await limited.github('alice', 'query', { login: 'a' });
  await assert.rejects(limited.github('alice', 'query', { login: 'b' }));
  limited.state.time = 60_000;
  await limited.github('alice', 'query', { login: 'b' });

  const unknown = setup(() => answer({ data: { user: null }, errors: [{ type: 'NOT_FOUND' }] }));
  assert.deepEqual(await unknown.github('alice', 'query', {}), { user: null });
  const failed = setup(() => answer({ data: { user: null }, errors: [{ type: 'RATE_LIMITED' }] }));
  await assert.rejects(failed.github('alice', 'query', {}));
});

const day = '2026-11-24';
const look = { text: '#111111', accent: '#222222' };
const draw = (widget, data, query = '') =>
  widget.render(data, { ...widget.options(new URLSearchParams(query)), ...look, name: 'alice', day });

test('every layout draws its own size', () => {
  for (const widget of [contributions, languages, githubStats])
    for (const { value } of widget.settings[0].choices) {
      for (const extra of [
        '',
        '&months=hide&total=hide&legend=hide',
        '&percent=hide&months=hide&stars=hide&pulls=hide',
      ]) {
        const query = `layout=${value}${extra}`;
        const svg = draw(widget, widget.sample({ day }), query);
        const { width, height } = widget.size(widget.options(new URLSearchParams(query)));
        assert.ok(
          svg.startsWith(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"`),
        );
        assert.doesNotMatch(svg, /NaN|undefined|Infinity/, query);
      }
    }
});

test('contributions count only the shown weeks and keep a streak alive today', () => {
  const weeks = Array.from({ length: 53 }, () => [{ date: '2026-11-22', count: 2, level: 1 }]);
  assert.match(
    draw(contributions, { weeks }, 'layout=dots'),
    /52<\/tspan><tspan class="label"> contributions in the last 26 weeks/,
  );
  assert.match(draw(contributions, { weeks }), />106</);
  assert.equal(draw(contributions, { weeks }, 'layout=weeks').match(/class="bar"/g).length, 53);
  const counts = (...values) => values.map((count) => ({ count }));
  assert.deepEqual(streaks(counts(1, 1, 1, 0, 1, 1, 0)), { current: 2, longest: 3 });
  assert.deepEqual(streaks(counts(1, 0, 0)), { current: 0, longest: 1 });
});

test('stats work for people and organizations', async () => {
  const repositories = {
    totalCount: 3,
    nodes: [
      { stargazerCount: 12_000, forkCount: 7, primaryLanguage: { name: 'Rust' } },
      { stargazerCount: 345, forkCount: 1, primaryLanguage: null },
    ],
  };
  const load = (owner) =>
    githubStats.load({
      name: 'Acme',
      github: async (query, variables, pick) => {
        assert.equal(variables.pulls, 'org:acme is:pr is:public');
        return pick({ owner, organizationPulls: { issueCount: 5 }, organizationIssues: { issueCount: 6 } });
      },
    });
  const person = await load({
    repositories,
    followers: { totalCount: 9 },
    pullRequests: { totalCount: 8 },
    issues: { totalCount: 2 },
    contributionsCollection: { totalCommitContributions: 77 },
  });
  assert.deepEqual(person, { stars: 12_345, repos: 3, commits: 77, pulls: 8, issues: 2, followers: 9 });
  assert.match(draw(githubStats, person), />12\.3K</);
  assert.match(draw(githubStats, person, 'layout=list'), />12,345</);
  assert.doesNotMatch(draw(githubStats, person, 'commits=hide'), /Commits/);

  const organization = draw(githubStats, await load({ repositories }));
  assert.match(organization, /class="entry forks".*class="entry languages"/);
  assert.doesNotMatch(organization, /Commits|Followers|undefined/);
  assert.match(draw(githubStats, await load(null)), /does not know this name/);
  const nothing = entriesHidden.map((name) => `${name}=hide`).join('&');
  assert.match(draw(githubStats, person, nothing), /class="entry stars"/);
});
const entriesHidden = ['stars', 'commits', 'pulls', 'issues', 'repos', 'followers'];

test('languages can be hidden and never reach the SVG unescaped', () => {
  const data = {
    languages: [
      { name: 'HTML', color: '#e34c26', size: 50 },
      { name: '<script>', color: '"><script>', size: 30 },
      { name: 'CSS', color: null, size: 20 },
    ],
  };
  const svg = draw(languages, data, 'hide=html,%20Css');
  assert.doesNotMatch(svg, /HTML|CSS|<script>/);
  assert.match(svg, />100\.0%</);
  assert.match(draw(languages, data), /class="segment segment-1" fill="#222222"/);
  assert.match(draw(languages, data, 'hide=html,css,%3Cscript%3E'), /No public code yet/);
});

test('languages that are not shown are listed as Other', () => {
  const sizes = (...all) => ({ languages: all.map((size, index) => ({ name: `L${index}`, size })) });
  const percents = (svg) =>
    [...svg.matchAll(/class="percent"[^>]*>([\d.]+)%/g)].reduce((sum, [, value]) => sum + Number(value), 0);
  for (const { value } of languages.settings[0].choices)
    for (const count of [1, 2, 3]) {
      const svg = draw(languages, sizes(1, 1, 1, 1, 1, 1, 1), `layout=${value}&count=${count}`);
      assert.match(svg, />Other</, value);
      assert.equal(svg.match(/class="segment /g).length, count + 1);
      assert.equal(percents(svg).toFixed(1), '100.0');
    }
  assert.doesNotMatch(draw(languages, sizes(3, 2), 'count=2'), /other/i);
  assert.doesNotMatch(draw(languages, sizes(3, 2), 'count=1&legend=hide'), /other/i);
});

test('parts can be hidden and own colors replace the others', () => {
  const sample = languages.sample();
  assert.doesNotMatch(draw(languages, sample, 'legend=hide'), /class="(language|percent|dot)/);
  assert.doesNotMatch(draw(languages, sample, 'percent=hide'), /class="percent/);
  assert.match(
    draw(languages, sample, 'palette=ff0000,%2300ff00,nonsense'),
    /segment-1" fill="#ff0000".*segment-2" fill="#00ff00".*segment-3" fill="#ff0000"/,
  );
  const year = contributions.sample({ day });
  const bars = draw(contributions, year, 'layout=weeks&months=hide&total=hide&palette=ff0000,00ff00');
  assert.doesNotMatch(bars, /class="(month|total)/);
  assert.match(bars, /class="bar"[^>]*fill="#ff0000".*class="bar"[^>]*fill="#00ff00"/);
  assert.match(draw(contributions, year, 'palette=ff0000'), /level-4" fill="#ff0000"/);
});

test('widgets with GitHub data need a token and answer for unknown names', async () => {
  const start = async (options) => {
    const app = createApp(sqliteStore(':memory:'), options);
    app.listen(0, '127.0.0.1');
    await once(app, 'listening');
    return { app, url: `http://127.0.0.1:${app.address().port}` };
  };
  const without = await start({});
  const asked = [];
  const github = async (owner, query, variables, pick) => {
    asked.push(variables.login);
    return pick({ owner: null });
  };
  const withToken = await start({ github });
  try {
    assert.equal((await fetch(without.url + '/languages/alice')).status, 404);
    const offered = await (await fetch(without.url + '/api/widgets')).json();
    assert.deepEqual(
      offered.map(({ id }) => id),
      ['profile-views', 'header', 'badge', 'tech-stack', 'blog-posts', 'typing-text'],
    );
    for (const path of ['languages', 'contributions'])
      assert.match(await (await fetch(`${withToken.url}/${path}/Alice`)).text(), /does not know this name/);
    assert.deepEqual(asked, ['alice', 'alice']);
    const card = await fetch(
      `${withToken.url}/preview/languages.svg?username=a&sample=true&layout=compact&border=ffffff`,
    );
    assert.match(await card.text(), /width="250" height="184"/);
    assert.equal(asked.length, 2, 'examples do not ask GitHub');
  } finally {
    for (const { app } of [without, withToken]) await new Promise((resolve) => app.close(resolve));
  }
});

test('REST requests all count, and a page that fails keeps the old result', async () => {
  const state = { time: 0, urls: [], isDown: false };
  const github = githubClient('secret', {
    now: () => state.time,
    requestsPerMinute: 3,
    fetch: async (url) => {
      state.urls.push(url);
      return answer([url.at(-1)], !(state.isDown && url.endsWith('2')));
    },
  });
  const read = () =>
    github.read('alice', ['/a?page=1', '/a?page=2'], (pages) => pages.flat().join(), { freshFor: 1000 });
  assert.equal(await read(), '1,2');
  assert.equal(await read(), '1,2');
  assert.deepEqual(state.urls, ['https://api.github.com/a?page=1', 'https://api.github.com/a?page=2']);
  await assert.rejects(github.read('alice', ['/b', '/c'], (pages) => pages));
  state.time = 60_000;
  state.isDown = true;
  assert.equal(await read(), '1,2');
});

test('languages work for people, organizations and single repositories', async () => {
  const edges = (size) => ({ languages: { edges: [{ size, node: { name: 'C', color: '#555555' } }] } });
  const load = (name, answer) =>
    languages.load({ name, github: async (query, variables, pick) => pick(answer, variables) });
  const render = (name, data) =>
    languages.render(data, {
      ...languages.options(new URLSearchParams('layout=compact')),
      ...look,
      name,
    });
  const person = { __typename: 'User', repositories: { nodes: [edges(1), edges(2)] } };
  const data = await load('Alice', { owner: person });
  assert.deepEqual(data.languages, [{ name: 'C', color: '#555555', size: 3 }]);
  assert.match(render('Alice', data), /Languages of @Alice.*Mostly I write/);
  const organization = { ...person, __typename: 'Organization' };
  assert.match(render('acme', await load('acme', { owner: organization })), /Mostly we write/);
  const project = await load('acme/app', { repository: { isPrivate: false, ...edges(5) } });
  assert.match(render('acme/app', project), /Languages of acme\/app.*Mostly written in/);
  for (const repository of [null, { isPrivate: true, ...edges(5) }])
    assert.match(
      render('acme/app', await load('acme/app', { repository })),
      /No public repository with this name/,
    );
});

test('a list that GitHub does not make for a huge repository is no failure', async () => {
  let body = 'The history or contributor list is too large to list contributors for this repository';
  const github = githubClient('secret', { fetch: async () => new Response(body, { status: 403 }) });
  assert.equal(await github.read('a', ['/a'], ([answer]) => answer), null);
  body = 'API rate limit exceeded';
  await assert.rejects(github.read('a', ['/b'], ([answer]) => answer));
});

test('profile pictures only come from GitHub, without a token, and are kept for a day', async () => {
  const state = { time: 0, calls: [], type: 'image/png' };
  const github = githubClient('secret', {
    now: () => state.time,
    fetch: async (url, init) => {
      state.calls.push([url, init.headers.Authorization]);
      return new Response('picture', { headers: { 'content-type': state.type, 'content-length': '7' } });
    },
  });
  const avatar = 'https://avatars.githubusercontent.com/u/1?v=4';
  const ask = (address) => github.avatars([{ name: 'alice', avatar: address }]);
  const [alice] = await ask(avatar);
  assert.deepEqual(alice, { name: 'alice', picture: 'data:image/png;base64,cGljdHVyZQ==' });
  await ask(avatar);
  assert.deepEqual(state.calls, [[`${avatar}&s=96`, undefined]]);
  for (const address of ['https://example.com/a.png', 'http://127.0.0.1/', undefined])
    assert.equal((await ask(address))[0].picture, undefined);
  assert.equal(state.calls.length, 1, 'other servers are never asked');
  state.time = 24 * 60 * 60_000;
  state.type = 'text/html';
  assert.equal((await ask(avatar))[0].picture, undefined, 'only pictures');
});
