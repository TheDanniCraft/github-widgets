import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import {
  findProblem,
  pictureAddress,
  readBadges,
  readLinks,
  readmeCode,
  submitUrl,
} from '../src/page/readme.mjs';
import { themes } from '../src/themes.mjs';
import { describe, widgets as all } from '../src/widgets/index.mjs';

const widgets = all.map(describe);
const picked = { light: 'catppuccin-latte', dark: 'catppuccin-mocha' };
const origin = 'https://widgetbee.dev';
const write = (blocks, rest) =>
  readmeCode(
    { kind: 'project', name: 'octocat/hello', themes: picked, blocks, ...rest },
    { widgets, themes, origin },
  );

const folder = new URL('../templates/', import.meta.url);
const files = readdirSync(folder);
for (const file of files)
  test(`the template ${file} works`, () => {
    assert.match(file, /^(?:profile|project|organization)-[a-z\d-]+\.json$/);
    const template = JSON.parse(readFileSync(new URL(file, folder), 'utf8'));
    assert.equal(findProblem(template, { widgets, themes }), undefined);
    assert.ok(file.startsWith(`${template.kind}-`), 'The file name starts with the kind');
    const name = template.kind === 'project' ? 'octocat/hello' : 'octocat';
    const code = readmeCode({ ...template, name }, { widgets, themes, origin });
    // Everybody gets their own name, and the gaps stay on the page.
    assert.doesNotMatch(code, /YOUR-NAME|OWNER|PROJECT-NAME|undefined/);
    for (const { hint } of template.blocks) if (hint) assert.ok(!code.includes(hint), hint);
  });

test('every kind of README has a template', () => {
  for (const kind of ['profile', 'project', 'organization'])
    assert.ok(files.some((file) => file.startsWith(kind)));
});

test('a README is Markdown that GitHub understands', () => {
  assert.equal(
    write([
      { type: 'heading', text: 'Hello', level: 2 },
      { type: 'text', text: '', hint: 'A gap' },
      { type: 'text', text: 'Some **text**', center: true },
      { type: 'code', text: 'a ``` b', language: 'sh' },
      { type: 'picture', src: 'docs/a.png', text: 'A "picture"' },
      { type: 'links', text: 'Web https://a.test/?b&c\nno address', center: false },
    ]),
    [
      '## Hello',
      '<div align="center">\n\nSome **text**\n\n</div>',
      '````sh\na ``` b\n````',
      '<img src="docs/a.png" alt="A &quot;picture&quot;" />',
      '<a href="https://a.test/?b&amp;c">Web</a>',
    ].join('\n\n') + '\n',
  );
  const code = write([
    {
      type: 'badges',
      center: true,
      items: [{ content: 'docs: online', link: 'https://a.test', label: '<x>' }],
    },
  ]);
  assert.match(
    code,
    /^<p align="center">\n {2}<a href="https:\/\/a.test\/"><picture>.*<\/picture><\/a>\n<\/p>\n$/,
  );
  assert.ok(!code.includes('link='), 'The picture does not need the link');
});

test('links and pictures only lead to the web or the repository', () => {
  assert.deepEqual(readLinks('Web: https://a.test\nMail mailto:me@a.test\njavascript:alert(1)\n'), [
    { name: 'Web', address: 'https://a.test' },
    { name: 'Mail', address: 'mailto:me@a.test' },
  ]);
  assert.equal(pictureAddress('./docs/a b.png'), './docs/a b.png');
  for (const src of ['javascript:alert(1)', 'data:image/png,a', '//a.test/b.png', 'http://a.test/b.png'])
    assert.equal(pictureAddress(src), '', src);
});

test('takes over badges from the code of a README', () => {
  const { badges, skipped } = readBadges(`
    [![CI](https://img.shields.io/a/b?style=flat)](https://github.com/a/b/actions)
    <a href="https://x.test"><img alt="Grade" src="https://www.codefactor.io/repository/github/a/b/badge?style=flat"></a>
    ![Build](https://github.com/a/b/actions/workflows/ci.yml/badge.svg)
    ![Logo](https://a.test/logo.png)`);
  assert.deepEqual(badges, [
    { content: 'https://img.shields.io/a/b?style=flat', link: 'https://github.com/a/b/actions', alt: 'CI' },
    { content: 'https://img.shields.io/codefactor/grade/github/a/b', link: 'https://x.test', alt: 'Grade' },
    { content: 'https://img.shields.io/github/actions/workflow/status/a/b/ci.yml', alt: 'Build' },
  ]);
  assert.equal(skipped, 1);
});

test('a suggested template has no name and no own picture in it', () => {
  const blocks = [
    { id: 1, type: 'text', text: 'About octocat/hello' },
    { id: 2, type: 'picture', src: 'secret.png' },
  ];
  const url = new URL(
    submitUrl({ kind: 'project', name: 'octocat/hello', themes: picked, blocks }, 'https://github.com/a/b'),
  );
  const template = JSON.parse(url.searchParams.get('value'));
  assert.equal(findProblem(template, { widgets, themes }), undefined);
  assert.equal(template.blocks[0].text, 'About OWNER/REPOSITORY');
  assert.ok(!url.href.includes('secret'));
  for (const change of [
    { kind: 'other' },
    { by: 'not a name' },
    { blocks: [{ type: 'widget', widget: 'nope' }] },
    { blocks: [{ type: 'picture', src: 'https://a.test/b.png' }] },
    { blocks: [{ type: 'constructor' }] },
  ])
    assert.ok(findProblem({ ...template, ...change }, { widgets, themes }), JSON.stringify(change));
});
