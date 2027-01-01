import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createApp } from '../src/server.mjs';
import { sqliteStore } from '../src/stores.mjs';
import { usageStats } from '../src/usage.mjs';

const pageId = '11111111-2222-4333-8444-555555555555';
const widgetsId = '66666666-7777-4888-9999-000000000000';
const camo = { 'User-Agent': 'github-camo (1234)' };

async function open(options, work) {
  const app = createApp(options.store, options);
  app.listen(0, '127.0.0.1');
  await once(app, 'listening');
  try {
    await work(`http://127.0.0.1:${app.address().port}`);
  } finally {
    await new Promise((resolve) => app.close(resolve));
  }
}

test('widgets on GitHub are reported without their name', async () => {
  const store = sqliteStore(':memory:');
  const sent = [];
  let isBroken = true;
  const fakeFetch = async (url, { body }) => {
    sent.push({ url, ...JSON.parse(body).payload });
    return new Response('', { status: isBroken ? 500 : 200 });
  };
  const usage = usageStats({ url: 'https://umami.example/', widgetsId, store, fetch: fakeFetch });
  await open({ store, usage }, async (url) => {
    const load = (path, headers = camo) => fetch(url + path, { headers }).then((answer) => answer.text());
    const settle = () => new Promise((resolve) => setTimeout(resolve, 20));
    await load('/stats/octocat', {});
    await load('/preview/profile-views.svg?username=octocat');
    await settle();
    assert.equal(sent.length, 0);

    assert.match(await load('/stats/octocat'), /<svg/, 'a broken Umami does not break the widget');
    await settle();
    isBroken = false;
    await load('/stats/Octocat?theme=dracula&css=secret');
    await load('/stats/hubot');
    await load('/typing?lines=Hi&layout=anything');
    await settle();
    assert.equal(sent.length, 4);
    assert.equal(sent[1].url, '/stats?theme=dracula');
    assert.equal(sent[1].website, widgetsId);
    assert.equal(sent[0].id, sent[1].id);
    assert.equal(new Set(sent.map(({ id }) => id)).size, 3);
    assert.doesNotMatch(JSON.stringify(sent), /octocat|hubot|secret|"Hi"/i);
  });
});

test('the page gets the Umami script only with a valid address and ID', () => {
  assert.match(usageStats({ url: 'https://umami.example', pageId }).script, /exclude-search="true"/);
  for (const options of [
    {},
    { pageId },
    { url: 'https://umami.example', pageId: '"><script>' },
    { url: 'javascript:alert(1)', pageId },
  ])
    assert.equal(usageStats(options).script, '');
});

test('imprint and privacy exist only when the operator is known', async () => {
  const page = mkdtempSync(join(tmpdir(), 'widgetbee-'));
  writeFileSync(join(page, 'index.html'), '<html><head><title>Widgetbee</title></head></html>');
  const html = { headers: { Accept: 'text/html' } };
  const operator = { name: 'Ada', address: 'Street 1; 12345 Town', email: 'ada@example.com' };
  const usage = usageStats({ url: 'https://umami.example', pageId });
  await open({ store: sqliteStore(':memory:'), page, operator, usage }, async (url) => {
    const answer = await fetch(`${url}/privacy`, html);
    assert.equal(answer.status, 200);
    const text = await answer.text();
    assert.match(text, /<title>Privacy \| Widgetbee/);
    assert.match(text, new RegExp(pageId));
    const site = await (await fetch(`${url}/api/site`)).json();
    assert.deepEqual(site.operator.address, ['Street 1', '12345 Town']);
    assert.deepEqual(site.links, { imprint: '/imprint', privacy: '/privacy' });
  });
  await open({ store: sqliteStore(':memory:'), page, operator: { name: 'Ada' } }, async (url) => {
    assert.equal((await fetch(`${url}/imprint`, html)).status, 404);
    assert.equal((await (await fetch(`${url}/api/site`)).json()).operator, undefined);
  });
  rmSync(page, { recursive: true });
});
