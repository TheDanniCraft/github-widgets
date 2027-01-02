import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createHmac, generateKeyPairSync, verify } from 'node:crypto';
import { githubConnections } from '../src/connections.mjs';
import { githubClient } from '../src/github.mjs';
import { createApp } from '../src/server.mjs';
import { sqliteStore } from '../src/stores.mjs';
import githubStats from '../src/widgets/github-stats.mjs';
import languages from '../src/widgets/languages.mjs';

const MINUTE = 60_000;
const json = (body, status = 200) => ({ ok: status < 300, status, json: async () => body });
const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const pem = privateKey.export({ type: 'pkcs1', format: 'pem' });

// A small GitHub that knows where the app is installed and gives a new token every time.
function setup(options) {
  const state = {
    time: Date.parse('2027-01-02T12:00:00Z'),
    issued: 0,
    isDown: false,
    calls: [],
    accounts: [],
  };
  const install = (id, login, values) =>
    state.accounts.push({
      id,
      account: { login },
      updated_at: new Date(state.time).toISOString(),
      suspended_at: null,
      ...values,
    });
  const fetch = async (address, { headers }) => {
    const { pathname, searchParams } = new URL(address);
    state.calls.push(pathname);
    if (!pathname.startsWith('/app/')) return json({ data: { by: headers.Authorization } });
    if (state.isDown) return json({}, 500);
    const [head, body, signature] = headers.Authorization.replace('Bearer ', '').split('.');
    assert.ok(
      verify('RSA-SHA256', Buffer.from(`${head}.${body}`), publicKey, Buffer.from(signature, 'base64url')),
    );
    const { iss, iat, exp } = JSON.parse(Buffer.from(body, 'base64url'));
    assert.equal(iss, 'app');
    assert.ok(iat < state.time / 1000 && exp > state.time / 1000 && exp - iat <= 600);
    if (pathname === '/app/installations') {
      const start = (searchParams.get('page') - 1) * 100;
      return json(state.accounts.slice(start, start + 100));
    }
    return json({
      token: `token-${++state.issued}`,
      expires_at: new Date(state.time + 60 * MINUTE).toISOString(),
    });
  };
  const now = () => state.time;
  const connections = githubConnections({
    clientId: 'app',
    privateKey: pem,
    slug: 'widgetbee',
    fetch,
    now,
    retryAfter: 0,
    ...options,
  });
  return { state, connections, install, fetch, now };
}

test('profiles and organizations with the app get their own token', async () => {
  const { state, connections, install } = setup();
  for (let id = 1; id <= 100; id++) install(id, `someone-${id}`);
  install(101, 'Acme');
  install(102, 'paused', { suspended_at: '2027-01-01T00:00:00Z' });
  assert.deepEqual(await Promise.all([connections.token('acme'), connections.token('acme')]), [
    'token-1',
    'token-1',
  ]);
  assert.equal(await connections.token('someone-1'), 'token-2');
  assert.equal(await connections.token('paused'), undefined);
  assert.equal(await connections.token('stranger'), undefined);
  assert.equal(
    state.calls.filter((path) => path === '/app/installations').length,
    2,
    'one list of two pages',
  );
  assert.ok(state.calls.includes('/app/installations/101/access_tokens'));
});

test('a token is renewed before it expires and gone after uninstalling', async () => {
  const { state, connections, install } = setup();
  install(1, 'Acme');
  assert.equal(await connections.token('acme'), 'token-1');
  state.time += 54 * MINUTE;
  assert.equal(await connections.token('acme'), 'token-1');
  state.time += 2 * MINUTE;
  assert.equal(await connections.token('acme'), 'token-2');
  state.accounts = [];
  state.time += 5 * MINUTE;
  assert.equal(await connections.token('acme'), undefined);
});

test('without an answer from GitHub, the last list stays and the shared token helps out', async (t) => {
  t.mock.method(console, 'error', () => {});
  const { state, connections, install } = setup();
  install(1, 'Acme');
  assert.equal(await connections.token('acme'), 'token-1');
  state.isDown = true;
  state.time += 10 * MINUTE;
  assert.equal(await connections.token('acme'), 'token-1');
  state.time += 50 * MINUTE;
  assert.equal(await connections.token('acme'), undefined);
  state.isDown = false;
  assert.equal(await connections.token('acme'), 'token-2');
});

test('the private key also works in one line, and a broken one is not repeated', () => {
  for (const privateKey of [pem.replaceAll('\n', '\\n'), Buffer.from(pem).toString('base64')])
    assert.ok(setup({ privateKey }));
  assert.throws(() => setup({ privateKey: 'my-secret' }), {
    message: 'GITHUB_APP_PRIVATE_KEY is not a valid private key',
  });
});

test('connected accounts use their own token and get fresh numbers more often', async () => {
  const { state, connections, install, fetch, now } = setup();
  const github = githubClient('shared', { connections, fetch, now });
  const ask = (owner) => github(owner, 'query', {}, ({ by }) => by);
  install(1, 'Acme');
  assert.equal(await ask('acme'), 'Bearer token-1');
  assert.equal(await ask('bob'), 'Bearer shared');
  const count = () => state.calls.filter((path) => path === '/graphql').length;
  const before = count();
  state.time += 5 * MINUTE;
  await ask('acme');
  await ask('bob');
  assert.equal(count(), before + 1);
});

test('a token that GitHub no longer accepts is dropped and the shared one helps out', async () => {
  const { connections, install, now } = setup();
  install(1, 'Acme');
  const fetch = async (url, { headers }) =>
    headers.Authorization === 'Bearer shared' ? json({ data: 'shared' }) : json({}, 401);
  assert.equal(await githubClient('shared', { connections, fetch, now })('acme', 'query', {}), 'shared');
  assert.equal(await connections.token('acme'), 'token-2');
});

test('GitHub asks where to connect, and people come back to their widget', async () => {
  const { state, connections, install } = setup();
  const refreshed = [];
  const github = Object.assign(async () => ({}), { refresh: (name) => refreshed.push(name) });
  const app = createApp(sqliteStore(':memory:'), { connections, github });
  app.listen(0, '127.0.0.1');
  await once(app, 'listening');
  const url = `http://127.0.0.1:${app.address().port}`;
  const comeBack = async (query) => {
    const response = await fetch(`${url}/auth/github/installed?${new URLSearchParams(query)}`, {
      redirect: 'manual',
    });
    assert.equal(response.status, 303);
    assert.equal(response.headers.get('set-cookie'), null);
    return response.headers.get('location');
  };
  try {
    const site = await (await fetch(`${url}/api/site`)).json();
    assert.equal(site.connectUrl, 'https://github.com/apps/widgetbee/installations/new');

    await connections.token('acme');
    install(5, 'Acme');
    state.time += 3000;
    const back = { installation_id: '5', setup_action: 'install', state: 'languages' };
    assert.equal(await comeBack(back), '/widgets/languages?github=connected&username=Acme');
    assert.deepEqual(refreshed, ['acme']);
    assert.equal(
      await comeBack({ ...back, state: 'https://example.com' }),
      '/?github=connected&username=Acme',
    );

    state.time += 11 * MINUTE;
    assert.equal(await comeBack(back), '/widgets/languages?github=connected', 'names stay private later');
    assert.equal(await comeBack({ ...back, installation_id: '6' }), '/widgets/languages?github=failed');
    assert.equal(
      await comeBack({ setup_action: 'request', state: 'languages' }),
      '/widgets/languages?github=requested',
    );
    assert.equal(refreshed.length, 2);
  } finally {
    await new Promise((resolve) => app.close(resolve));
  }
});

test('only the own token of an account reads private repositories', async () => {
  const { connections, install, now } = setup();
  const asked = [];
  const fetch = async (url, { headers, body }) => {
    asked.push([headers.Authorization, JSON.parse(body).variables.privacy]);
    return json(
      { data: { owner: { __typename: 'Organization', repositories: { nodes: [] } } } },
      asked.length === 3 ? 500 : 200,
    );
  };
  const github = githubClient('shared', { connections, fetch, now });
  const load = (owner) =>
    languages.load({ name: owner, github: (...request) => github(owner.toLowerCase(), ...request) });
  install(1, 'Acme');
  await load('Bob');
  await load('Acme');
  github.refresh('acme');
  await load('Acme');
  assert.deepEqual(asked, [
    ['Bearer shared', 'PUBLIC'],
    ['Bearer token-1', null],
    ['Bearer token-1', null],
    ['Bearer shared', 'PUBLIC'],
  ]);
});

test('GitHub can tell that an installation changed, others can not', async () => {
  const { state, connections, install } = setup();
  const app = createApp(sqliteStore(':memory:'), { connections, webhookSecret: 'secret' });
  app.listen(0, '127.0.0.1');
  await once(app, 'listening');
  const url = `http://127.0.0.1:${app.address().port}/webhooks/github`;
  const signed = (body, secret = 'secret') =>
    `sha256=${createHmac('sha256', secret).update(body).digest('hex')}`;
  const send = async (body, signature) =>
    (
      await fetch(url, {
        method: 'POST',
        body,
        headers: signature ? { 'X-Hub-Signature-256': signature } : {},
      })
    ).status;
  try {
    assert.equal(await connections.token('acme'), undefined);
    install(1, 'Acme');
    const body = '{"action":"purchased"}';
    assert.equal(await send(body), 401);
    assert.equal(await send(body, signed(body, 'wrong')), 401);
    assert.equal(await send(`${body} `, signed(body)), 401);
    assert.equal(await connections.token('acme'), undefined, 'the list is still fresh');
    assert.equal(await send(body, signed(body)), 204);
    assert.equal(await connections.token('acme'), 'token-1');
    assert.equal(state.calls.filter((path) => path === '/app/installations').length, 2);
    const large = 'x'.repeat(1_000_001);
    assert.equal(await send(large, signed(large)), 413);
    assert.equal((await fetch(url)).status, 404);
  } finally {
    await new Promise((resolve) => app.close(resolve));
  }
});

test('without a secret there is no webhook', async () => {
  const app = createApp(sqliteStore(':memory:'));
  app.listen(0, '127.0.0.1');
  await once(app, 'listening');
  try {
    const url = `http://127.0.0.1:${app.address().port}/webhooks/github`;
    assert.equal((await fetch(url, { method: 'POST', body: '{}' })).status, 405);
  } finally {
    await new Promise((resolve) => app.close(resolve));
  }
});

test('stats count private repositories only with the own token of an account', async () => {
  const { connections, install, now } = setup();
  const asked = [];
  const fetch = async (url, { headers, body }) => {
    const { privacy, pulls } = JSON.parse(body).variables;
    asked.push([headers.Authorization, privacy, pulls]);
    return json({ data: { owner: null } });
  };
  const github = githubClient('shared', { connections, fetch, now });
  const load = (owner) =>
    githubStats.load({ name: owner, github: (...request) => github(owner.toLowerCase(), ...request) });
  install(1, 'Acme');
  await load('Bob');
  await load('Acme');
  assert.deepEqual(asked, [
    ['Bearer shared', 'PUBLIC', 'org:bob is:pr is:public'],
    ['Bearer token-1', null, 'org:acme is:pr is:public'],
  ]);
});

test('without a GitHub App there is nothing to connect', async () => {
  const app = createApp(sqliteStore(':memory:'));
  app.listen(0, '127.0.0.1');
  await once(app, 'listening');
  const url = `http://127.0.0.1:${app.address().port}`;
  try {
    assert.equal((await (await fetch(`${url}/api/site`)).json()).connectUrl, undefined);
    assert.equal((await fetch(`${url}/auth/github/installed?installation_id=1`)).status, 404);
  } finally {
    await new Promise((resolve) => app.close(resolve));
  }
});

test('access tokens from earlier versions are deleted, other secrets stay', async () => {
  const store = sqliteStore(':memory:');
  await store.writeConnection('alice', 'old token');
  await store.writeConnection(':usage', 'secret');
  await store.deleteConnections();
  assert.equal(await store.readConnection('alice'), undefined);
  assert.equal(await store.readConnection(':usage'), 'secret');
  await store.close();
});
