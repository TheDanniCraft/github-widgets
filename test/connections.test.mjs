import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { githubConnections } from '../src/connections.mjs';
import { githubClient } from '../src/github.mjs';
import { createApp } from '../src/server.mjs';
import { sqliteStore } from '../src/stores.mjs';
import languages from '../src/widgets/languages.mjs';

const HOUR = 60 * 60_000;
const json = (body, status = 200) => ({ ok: status < 300, status, json: async () => body });

// A small GitHub: every login gives a new token, and a refresh token works once.
function setup(store = sqliteStore(':memory:'), slug) {
  const state = {
    time: 0,
    issued: 0,
    refreshToken: '',
    revoked: [],
    refuse: false,
    calls: [],
  };
  const fetch = async (url, { headers, body }) => {
    state.calls.push(url);
    if (url.endsWith('/login/oauth/access_token')) {
      const asked = Object.fromEntries(body);
      assert.equal(asked.client_secret, 'app-secret');
      if (state.refuse || (asked.refresh_token && asked.refresh_token !== state.refreshToken))
        return json({ error: 'bad_refresh_token' });
      if (asked.code && !(asked.code === 'good' && asked.code_verifier)) return json({ error: 'bad_code' });
      state.refreshToken = `refresh-${++state.issued}`;
      return json({
        access_token: `token-${state.issued}`,
        expires_in: 28_800,
        refresh_token: state.refreshToken,
      });
    }
    if (url.endsWith('/user')) return json({ login: 'Alice', id: 7 });
    if (url.endsWith('/applications/app/grant')) {
      state.revoked.push(JSON.parse(body).access_token);
      return json(null, 204);
    }
    return json({ data: { by: headers.Authorization } });
  };
  const now = () => state.time;
  const connections = githubConnections({
    clientId: 'app',
    clientSecret: 'app-secret',
    slug,
    store,
    fetch,
    now,
  });
  const connect = async () => connections.connect(await connections.identify('good', 'verifier'));
  return { state, store, connections, connect, fetch, now };
}

test('tokens are stored encrypted and bound to their name', async () => {
  const { store, connections, connect } = setup();
  await connect();
  const saved = await store.readConnection('alice');
  assert.doesNotMatch(saved + Buffer.from(saved, 'base64'), /token|refresh/);
  assert.equal(await connections.token('alice'), 'token-1');
  await store.writeConnection('mallory', saved);
  assert.equal(await connections.token('mallory'), undefined);
  assert.equal(await store.readConnection('mallory'), undefined);
  const other = githubConnections({ clientId: 'app', clientSecret: 'another', store });
  assert.equal(await other.token('alice'), undefined);
});

test('an expired token is renewed once, also for requests at the same time', async () => {
  const { state, connections, connect } = setup();
  await connect();
  state.time = 8 * HOUR;
  assert.deepEqual(await Promise.all([connections.token('alice'), connections.token('alice')]), [
    'token-2',
    'token-2',
  ]);
  assert.equal(await connections.token('alice'), 'token-2');
  state.time = 16 * HOUR;
  state.refuse = true;
  assert.equal(await connections.token('alice'), undefined);
  state.refuse = false;
  assert.equal(await connections.token('alice'), undefined, 'the connection is gone');
});

test('a token that another instance renewed first stays', async () => {
  const first = setup();
  await first.connect();
  first.state.time = 8 * HOUR;
  const store = {
    ...first.store,
    // Reads the old token, then the other instance renews it.
    readConnection: async (login) => {
      const saved = await first.store.readConnection(login);
      store.readConnection = first.store.readConnection;
      await first.connections.token(login);
      return saved;
    },
  };
  const second = githubConnections({
    clientId: 'app',
    clientSecret: 'app-secret',
    store,
    fetch: first.fetch,
    now: first.now,
  });
  assert.equal(await second.token('alice'), 'token-2');
  assert.equal(await first.connections.token('alice'), 'token-2');
});

test('connected people use their own token and get fresh numbers more often', async () => {
  const { state, connections, connect, fetch, now } = setup();
  const github = githubClient('shared', { connections, fetch, now });
  const ask = (owner) => github(owner, 'query', {}, ({ by }) => by);
  assert.equal(await ask('alice'), 'Bearer shared');
  await connect();
  github.refresh('alice');
  assert.equal(await ask('alice'), 'Bearer token-1');
  assert.equal(await ask('bob'), 'Bearer shared');
  const before = state.calls.length;
  state.time = 5 * 60_000;
  await ask('alice');
  await ask('bob');
  assert.equal(state.calls.length, before + 1);
});

test('a token that GitHub no longer accepts is deleted and the shared one helps out', async () => {
  const { store, connections, connect, now } = setup();
  await connect();
  const fetch = async (url, { headers }) =>
    headers.Authorization === 'Bearer shared' ? json({ data: 'shared' }) : json({}, 401);
  assert.equal(await githubClient('shared', { connections, fetch, now })('alice', 'query', {}), 'shared');
  assert.equal(await store.readConnection('alice'), undefined);
});

test('connects and disconnects only through the button and the same browser', async () => {
  const { state, store, connections } = setup();
  const github = Object.assign(async () => ({}), { refresh() {} });
  const app = createApp(store, { connections, github });
  app.listen(0, '127.0.0.1');
  await once(app, 'listening');
  const url = `http://127.0.0.1:${app.address().port}`;
  const button = (action, site = 'same-origin') =>
    fetch(`${url}/auth/github?action=${action}&widget=languages`, {
      method: 'POST',
      headers: { 'Sec-Fetch-Site': site },
      redirect: 'manual',
    });
  const comeBack = async (start, query = {}) => {
    const cookie = start.headers.get('set-cookie').split(';')[0];
    const state = new URL(start.headers.get('location')).searchParams.get('state');
    const response = await fetch(
      `${url}/auth/github/callback?${new URLSearchParams({ code: 'good', state, ...query })}`,
      { headers: { Cookie: cookie }, redirect: 'manual' },
    );
    assert.match(response.headers.get('set-cookie'), /Max-Age=0/);
    return response.headers.get('location');
  };
  try {
    assert.equal((await button('disconnect', 'cross-site')).status, 403);
    assert.equal((await (await fetch(`${url}/api/site`)).json()).canConnect, true);

    const start = await button('connect');
    assert.equal(start.status, 303);
    assert.match(start.headers.get('set-cookie'), /HttpOnly; SameSite=Lax/);
    const target = new URL(start.headers.get('location'));
    assert.equal(target.origin + target.pathname, 'https://github.com/login/oauth/authorize');
    assert.equal(target.searchParams.get('code_challenge_method'), 'S256');

    assert.equal(await comeBack(start, { state: 'foreign' }), '/widgets/languages?github=failed');
    assert.equal(await comeBack(start, { code: 'bad' }), '/widgets/languages?github=failed');
    assert.equal(await store.readConnection('alice'), undefined);

    assert.equal(await comeBack(start), '/widgets/languages?github=connected&username=Alice');
    assert.ok(await store.readConnection('alice'));

    assert.equal(
      await comeBack(await button('disconnect')),
      '/widgets/languages?github=disconnected&username=Alice',
    );
    assert.equal(await store.readConnection('alice'), undefined);
    assert.deepEqual(state.revoked, ['token-2']);
  } finally {
    await new Promise((resolve) => app.close(resolve));
  }
});

test('connecting is one step, and private repositories are an extra one', async () => {
  const { state, store, connections } = setup(undefined, 'widgetbee');
  const refreshed = [];
  const app = createApp(store, {
    connections,
    github: Object.assign(async () => ({}), { refresh: (name) => refreshed.push(name) }),
  });
  app.listen(0, '127.0.0.1');
  await once(app, 'listening');
  const url = `http://127.0.0.1:${app.address().port}`;
  const go = async (path, { from, ...options } = {}) => {
    const response = await fetch(url + path, {
      ...options,
      headers: { 'Sec-Fetch-Site': 'same-origin', Cookie: from?.cookie || '' },
      redirect: 'manual',
    });
    return {
      to: response.headers.get('location'),
      cookie: response.headers.get('set-cookie').split(';')[0],
    };
  };
  const callback = (from) =>
    go(`/auth/github/callback?code=good&state=${new URL(from.to).searchParams.get('state')}`, { from });
  const connected = '/widgets/languages?github=connected&username=Alice';
  try {
    const back = await callback(await go('/auth/github?widget=languages', { method: 'POST' }));
    assert.equal(back.to, connected, 'straight back to the page');
    assert.ok(await store.readConnection('alice'));
    assert.doesNotMatch(back.cookie, /alice/i);

    const choose = await go('/auth/github/repositories', { from: back });
    assert.equal(choose.to, 'https://github.com/apps/widgetbee/installations/new/permissions?target_id=7');
    const requests = state.calls.length;
    assert.equal((await go('/auth/github/installed?installation_id=1', { from: choose })).to, connected);
    assert.equal(state.calls.length, requests, 'no second login');
    assert.deepEqual(refreshed, ['alice', 'alice']);

    const forged = { cookie: 'widgetbee-login=..choose.languages.Ym9i' };
    assert.equal((await go('/auth/github/installed', { from: forged })).to, '/');
    assert.equal((await go('/auth/github/repositories')).to, '/');
    assert.equal(refreshed.length, 2);
    assert.equal((await go('/auth/github/installed')).to, '/', 'installed without our page');
  } finally {
    await new Promise((resolve) => app.close(resolve));
  }
});

test('only the own token of a person reads private repositories', async () => {
  const { connections, connect, now } = setup();
  const asked = [];
  const fetch = async (url, { headers, body }) => {
    asked.push([headers.Authorization, JSON.parse(body).variables.privacy]);
    return json(
      { data: { user: { repositories: { nodes: [] } } } },
      headers.Authorization.includes('token') && asked.length > 2 ? 500 : 200,
    );
  };
  const github = githubClient('shared', { connections, fetch, now });
  const load = () => languages.load({ name: 'Alice', github: (...request) => github('alice', ...request) });
  await load();
  await connect();
  github.refresh('alice');
  await load();
  github.refresh('alice');
  await load();
  assert.deepEqual(asked, [
    ['Bearer shared', 'PUBLIC'],
    ['Bearer token-1', null],
    ['Bearer token-1', null],
    ['Bearer shared', 'PUBLIC'],
  ]);
});

test('without a GitHub App there is nothing to connect', async () => {
  const app = createApp(sqliteStore(':memory:'));
  app.listen(0, '127.0.0.1');
  await once(app, 'listening');
  const url = `http://127.0.0.1:${app.address().port}`;
  try {
    assert.equal((await (await fetch(`${url}/api/site`)).json()).canConnect, false);
    assert.equal((await fetch(`${url}/auth/github`, { method: 'POST' })).status, 405);
    assert.equal((await fetch(`${url}/auth/github/callback?code=good`)).status, 404);
  } finally {
    await new Promise((resolve) => app.close(resolve));
  }
});
