import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contrast, embedCode, findWidgets, isReadable, isUsername, previewUrl } from '../src/page/embed.mjs';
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
    embedCode(widget, 'octocat', { theme: 'nord' }, false, origin),
    '![Profile views of octocat](https://widgetbee.dev/stats/octocat?theme=nord)',
  );
  assert.equal(
    embedCode(widget, 'octocat', {}, false, origin),
    '![Profile views of octocat](https://widgetbee.dev/stats/octocat)',
  );
  const html = embedCode(widget, 'octocat', { size: 'big', theme: 'nord' }, 'dracula', origin);
  assert.match(html, /dark\)" srcset="[^"]+octocat\?size=big&amp;theme=dracula"/);
  assert.match(html, /<img src="[^"]+octocat\?size=big&amp;theme=nord"/);
});

test('the preview only asks for example numbers when the widget has them', () => {
  assert.match(previewUrl(widget, 'octocat', {}), /sample=true/);
  assert.doesNotMatch(previewUrl({ ...widget, hasSample: false }, 'octocat', {}), /sample/);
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
