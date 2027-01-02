import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contrast, letterColor } from '../src/colors.mjs';
import { findIcon, searchIcons } from '../src/icons.mjs';
import badge, { readBadge } from '../src/widgets/badge.mjs';
import header from '../src/widgets/header.mjs';
import techStack from '../src/widgets/tech-stack.mjs';

const look = { text: '#111111', accent: '#222222', card: { radius: 12 } };
const nothing = Object.assign(async () => ({}), { icon: async () => ({}), json: async () => ({}) });
async function draw(widget, query, feeds = nothing) {
  const options = widget.options(new URLSearchParams(query));
  const data = await widget.load({ options, feeds });
  const svg = widget.render(data, { ...look, ...options });
  const { width, height } = widget.size(options, data);
  assert.ok(svg.includes(`width="${width}" height="${height}" viewBox`));
  assert.doesNotMatch(svg, /NaN|undefined|Infinity/);
  return svg;
}

test('a badge is an own text or any badge from Shields', () => {
  assert.deepEqual(readBadge('docs: online'), { label: 'docs', value: 'online' });
  assert.deepEqual(readBadge('Discord'), { value: 'Discord' });
  assert.equal(readBadge('  '), undefined);
  const source = 'https://img.shields.io/npm/v/react.json?label=version';
  for (const text of [
    'https://img.shields.io/npm/v/react?label=version&style=flat-square&color=red',
    'img.shields.io/npm/v/react.svg?label=version',
    '[![npm](https://img.shields.io/npm/v/react?label=version)](https://npmjs.com)',
    '<img src="https://img.shields.io/npm/v/react?label=version&amp;style=flat">',
  ])
    assert.deepEqual(readBadge(text), { source }, text);
  assert.equal(readBadge('https://img.shields.io/npm/v/react?logo=npm').icon, 'npm');
  // Every other website is only a text and never asked.
  assert.equal(readBadge('https://img.shields.io.evil.test/a').source, undefined);
  assert.equal(readBadge('https://evil.test/a').source, undefined);
});

test('badges show what Shields says, and its color only for problems', async () => {
  const shields = (json) => Object.assign(async () => ({}), { json: async () => ({ isFound: true, json }) });
  const query = 'content=https://img.shields.io/a/b';
  const passing = await draw(
    badge,
    query,
    shields({ label: 'CI', message: 'pass<ing', color: 'brightgreen' }),
  );
  assert.match(passing, />CI<.*>pass&#60;ing</);
  assert.ok(passing.includes('fill="#222222"') && !passing.includes('#44cc11'));
  assert.ok((await draw(badge, query, shields({ message: 'failing', color: 'red' }))).includes('#e05d44'));
  assert.ok(
    (await draw(badge, `${query}&colors=badge`, shields({ message: '1', color: '#066da5' }))).includes(
      '#066da5',
    ),
  );
  const strange = shields({ message: 'x', color: '"><script>' });
  assert.doesNotMatch(await draw(badge, `${query}&colors=badge`, strange), /script/);
  assert.match(await draw(badge, query), /not found/);
  for (const layout of ['split', 'filled', 'outline', 'plain'])
    assert.match(await draw(badge, { content: 'a: b', icon: 'npm', layout }), /class="icon"/);
});

test('logos are found by the names that people use', async () => {
  for (const [name, slug] of [
    ['next.js', 'nextdotjs'],
    ['Node', 'nodedotjs'],
    ['postgres', 'postgresql'],
    ['C++', 'cplusplus'],
    ['React', 'react'],
  ])
    assert.equal((await findIcon(name)).slug, slug);
  assert.equal(await findIcon('no such thing'), undefined);
  assert.equal(await findIcon('constructor'), undefined);
  assert.equal((await searchIcons('next'))[0].slug, 'nextdotjs');
  assert.deepEqual(await searchIcons(' '), []);
});

test('the tech stack has every name, with a logo, an own picture or a letter', async () => {
  const asked = [];
  const feeds = Object.assign(async () => ({}), {
    icon: async (address) => (asked.push(address), { isFound: true, image: 'data:image/png;base64,AAAA' }),
  });
  const items = 'react,Infisical,AWS|https://example.com/aws.svg,<b>|http://10.0.0.1/a.png';
  for (const layout of ['chips', 'grid', 'icons']) {
    const svg = await draw(techStack, { items, layout }, feeds);
    for (const name of ['React', 'Infisical', 'AWS', '&#60;b&#62;']) assert.ok(svg.includes(name), name);
    assert.ok(svg.includes('data:image/png;base64,AAAA'));
  }
  // Addresses in private networks are never asked.
  assert.deepEqual([...new Set(asked)], ['https://example.com/aws.svg']);
  assert.equal(techStack.options(new URLSearchParams({ items: 'a,'.repeat(900) })).items.length, 40);
});

test('the header fits, whatever somebody writes', async () => {
  for (const title of ['A', 'W'.repeat(40), 'Payload Bay', '<svg>'])
    for (const look of ['plain', 'glow', 'filled']) {
      const svg = await draw(header, { title, line: 'x'.repeat(90), look });
      assert.ok(!svg.includes('<svg>'));
    }
});

test('letters are readable on every color', () => {
  for (const color of ['#ffffff', '#000000', '#ffc21a', '#8839ef', '#cba6f7', '#888888'])
    assert.ok(contrast(letterColor(color), color) >= 4, color);
});
