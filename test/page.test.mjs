import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  contrast,
  embedCode,
  findWidgets,
  isReadable,
  neededBackground,
  isUsername,
  noStyle,
  previewUrl,
  styleQuery,
  rememberedName,
  rememberName,
  subjects,
} from '../src/page/embed.mjs';
import { chosenValues } from '../src/settings.mjs';
import { themes } from '../src/themes.mjs';

const widget = { id: 'profile-views', path: 'stats', name: 'Profile views', hasSample: true };
const origin = 'https://widgetbee.dev';

test('usernames follow the rules of GitHub', () => {
  for (const name of ['a', 'octocat', 'The-Danni-Craft', '1a', 'a'.repeat(39)])
    assert.ok(isUsername(name), name);
  for (const name of ['', '-a', 'a-', 'a--b', 'a_b', 'a b', '"><x', 'a'.repeat(40)])
    assert.ok(!isUsername(name), name);
});

test('one theme gives Markdown, two themes give HTML that follows the mode', () => {
  assert.equal(
    embedCode(widget, 'octocat', { theme: 'nord' }, { theme: 'nord' }, origin),
    '![Profile views of octocat](https://widgetbee.dev/stats/octocat?theme=nord)',
  );
  assert.equal(
    embedCode(widget, 'octocat', {}, {}, origin),
    '![Profile views of octocat](https://widgetbee.dev/stats/octocat)',
  );
  const html = embedCode(
    widget,
    'octocat',
    { size: 'big', theme: 'nord' },
    { size: 'big', theme: 'dracula' },
    origin,
  );
  assert.match(html, /dark\)" srcset="[^"]+octocat\?size=big&amp;theme=dracula"/);
  assert.match(html, /<img src="[^"]+octocat\?size=big&amp;theme=nord"/);
});

test('the preview only asks for example numbers when the widget has them', () => {
  assert.match(previewUrl(widget, 'octocat', {}), /sample=true/);
  assert.doesNotMatch(previewUrl({ ...widget, hasSample: false }, 'octocat', {}), /sample/);
  assert.doesNotMatch(previewUrl(widget, 'octocat', {}, true), /sample/);
});

test('themes are sorted by the background they are readable on', () => {
  assert.equal(Math.round(contrast('#fff', '#000000')), 21);
  assert.ok(isReadable(themes['catppuccin-latte'], 'light'));
  assert.ok(!isReadable(themes['catppuccin-latte'], 'dark'));
  assert.ok(isReadable(themes.dracula, 'dark'));
  assert.ok(!isReadable(themes.dracula, 'light'));
  for (const [id, theme] of Object.entries(themes))
    assert.ok(isReadable(theme, 'light') || isReadable(theme, 'dark'), id);
});

test('widgets are found by words and category', () => {
  const widgets = [
    { id: 'a', name: 'Profile views', description: 'Counts visits.', category: 'Profile' },
    { id: 'b', name: 'Streak', description: 'Counts days with commits.', category: 'Activity' },
  ];
  const ids = (search, category) => findWidgets(widgets, search, category).map(({ id }) => id);
  assert.deepEqual(ids(' ', ''), ['a', 'b']);
  assert.deepEqual(ids('COMMITS counts', ''), ['b']);
  assert.deepEqual(ids('counts', 'Profile'), ['a']);
  assert.deepEqual(ids('streak', 'Profile'), []);
});

test('only own styles go into the code', () => {
  assert.deepEqual(styleQuery(noStyle), {});
  assert.deepEqual(styleQuery({ ...noStyle, radius: 40 }), {});
  const own = {
    ...noStyle,
    background: '#ffcb2e',
    radius: 0,
    rotate: -2,
    css: '.card {\n  stroke: #fff;\n}',
  };
  assert.deepEqual(styleQuery(own), {
    background: 'ffcb2e',
    radius: 0,
    rotate: -2,
    css: '.card { stroke: #fff; }',
  });
  // Nothing in the address may end the Markdown image.
  const code = embedCode(
    widget,
    'octocat',
    styleQuery({ ...own, css: 'text { fill: rgb(1 2 3) }' }),
    styleQuery({ ...own, css: 'text { fill: rgb(1 2 3) }' }),
    origin,
  );
  assert.match(code, /^!\[[^\]]+\]\([^\s()]+\)$/);
});

test('only changed settings of a widget end up in the code', () => {
  const settings = [{ name: 'layout', choices: [{ value: 'bar' }, { value: 'ring' }] }, { name: 'hide' }];
  assert.deepEqual(chosenValues(settings, {}), {});
  assert.deepEqual(chosenValues(settings, { layout: 'bar', hide: ' ' }), {});
  assert.deepEqual(chosenValues(settings, { layout: 'ring', hide: ' HTML ' }), {
    layout: 'ring',
    hide: 'HTML',
  });
});

test('repositories can be pasted as an address and are linked in the code', () => {
  const { read, isValid } = subjects.repository;
  for (const text of [
    'octocat/Hello-World',
    ' https://github.com/octocat/Hello-World ',
    'github.com/octocat/Hello-World/tree/main?tab=readme',
    'https://github.com/octocat/Hello-World.git',
  ])
    assert.equal(read(text), 'octocat/Hello-World');
  for (const name of ['', 'octocat', 'octocat/', '/x', 'a/b c', 'a/..', 'a_b/c', 'a/<b>'])
    assert.ok(!isValid(name), name);
  const card = { path: 'repo', name: 'Repository card', subject: 'repository' };
  assert.equal(
    embedCode(card, 'octocat/Hello-World', {}, {}, origin),
    '[![Repository card of octocat/Hello-World](https://widgetbee.dev/repo/octocat/Hello-World)](https://github.com/octocat/Hello-World)',
  );
  assert.match(
    embedCode(card, 'a/b', {}, { theme: 'dracula' }, origin),
    /^<a href="https:\/\/github\.com\/a\/b">[^]+<\/a>$/,
  );
});

test('some widgets take a name or a repository and remember both', () => {
  const { read, isValid } = subjects.any;
  for (const [text, name] of [
    [' @octocat', 'octocat'],
    ['https://github.com/octocat', 'octocat'],
    ['github.com/octocat/Hello-World.git', 'octocat/Hello-World'],
  ]) {
    assert.equal(read(text), name);
    assert.ok(isValid(name));
  }
  for (const name of ['', 'a/', 'a/b/c', 'a b']) assert.ok(!isValid(name), name);
  assert.equal(rememberedName({ user: 'alice' }, 'any'), 'alice');
  assert.equal(rememberedName({ user: 'alice' }, 'repository'), '');
  const names = rememberName({ user: 'alice' }, 'any', 'alice/hello');
  assert.deepEqual(names, { user: 'alice', any: 'alice/hello', repository: 'alice/hello' });
  const languages = { path: 'languages', name: 'Languages', subject: 'any' };
  assert.match(embedCode(languages, 'a/b', {}, {}, origin), /\]\(https:\/\/github\.com\/a\/b\)$/);
  assert.match(embedCode(languages, 'a', {}, {}, origin), /^!/);
});

test('widgets without a name link to the address in their settings', () => {
  const blog = {
    path: 'blog-posts',
    name: 'Blog posts',
    subject: 'none',
    settings: [{ name: 'blog', isLink: true }],
  };
  assert.equal(
    embedCode(blog, '', { blog: 'example.com/a)b' }, { blog: 'example.com/a)b' }, origin),
    '[![Blog posts](https://widgetbee.dev/blog-posts?blog=example.com%2Fa%29b)](https://example.com/a%29b)',
  );
  assert.equal(embedCode(blog, '', {}, {}, origin), '![Blog posts](https://widgetbee.dev/blog-posts)');
  // No scripts behind the picture.
  assert.ok(
    !embedCode(blog, '', { blog: 'javascript:alert(1)' }, { blog: 'javascript:alert(1)' }, origin).includes(
      '(javascript:',
    ),
  );
});

test('every theme is readable in light and dark mode, with its own background where needed', () => {
  for (const [id, theme] of Object.entries(themes))
    for (const mode of ['light', 'dark']) {
      const background = neededBackground(theme, mode);
      if (background) assert.match(background, /^#[\da-f]{6}$/, id);
      assert.ok(isReadable(theme, mode, { background }), `${id} in ${mode} mode`);
    }
  assert.equal(neededBackground(themes.classic, 'dark'), '');
  assert.equal(neededBackground(themes.swift, 'light'), '');
  assert.equal(neededBackground(themes.swift, 'dark'), '#f7f7f7');
  assert.equal(neededBackground(themes.swift, 'dark', { background: '#ffffff' }), '');
  assert.equal(neededBackground(themes.swift, 'dark', { text: '#ffffff', accent: '#ffffff' }), '');
});
