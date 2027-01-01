import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyStyle, styleOptions } from '../src/style.mjs';
import { themes } from '../src/themes.mjs';

const widget = { width: 210, height: 144 };
const svg =
  '<svg xmlns="http://www.w3.org/2000/svg" width="210" height="144" viewBox="0 0 210 144" role="img"><text>Hi</text></svg>';
const style = (query) => applyStyle(svg, widget, styleOptions(new URLSearchParams(query)));
const viewBox = (query) =>
  style(query)
    .match(/viewBox="([^"]+)"/)[1]
    .split(' ')
    .map(Number);

test('widgets without an own style stay exactly as they are', () => {
  for (const query of [
    '',
    'theme=nord',
    'accent=ff0000&text=00ff00',
    'radius=40',
    'background=red&border=%23fff',
  ])
    assert.equal(style(query), svg, query);
});

test('own colors replace the theme colors', () => {
  const options = styleOptions(new URLSearchParams('theme=nord&text=123456&accent=nope'));
  assert.equal(options.text, '#123456');
  assert.equal(options.accent, themes.nord.accent);
});

test('the card surrounds the widget and grows with the tilt', () => {
  assert.match(style('background=ffcb2e&border=ffffff&radius=20'), /rx="20" fill="#ffcb2e" stroke="#ffffff"/);
  assert.deepEqual(viewBox('background=ffcb2e'), [-20, -20, 250, 184]);
  const [x, y, width, height] = viewBox('background=ffcb2e&rotate=5');
  assert.ok(width > 250 && height > 184);
  // Still centered on the widget.
  assert.deepEqual([x + width / 2, y + height / 2], [105, 72]);
  assert.match(style('rotate=-3'), /rotate\(-3 105 72\)/);
});

test('only a visible card adds space around the widget', () => {
  assert.deepEqual(viewBox('css=.bar{opacity:.5}'), [0, 0, 210, 144]);
  assert.doesNotMatch(style('css=.bar{opacity:.5}'), /<rect/);
  assert.deepEqual(viewBox('css=.card{fill:gold}'), [-20, -20, 250, 184]);
  assert.match(style('css=.card{fill:gold}'), /<rect class="card"/);
});

test('numbers stay within their limits', () => {
  const numbers = (query) => {
    const { radius, rotate } = styleOptions(new URLSearchParams(query));
    return [radius, rotate];
  };
  assert.deepEqual(numbers('radius=999&rotate=-90'), [80, -10]);
  assert.deepEqual(numbers('radius=1e3&rotate=NaN'), [12, 0]);
  assert.deepEqual(numbers('radius=0&rotate=1.5'), [0, 1.5]);
});

test('CSS can not leave its element', () => {
  const css = '</style><script>alert(1)</script>.a>.b{content:"&amp;\u0000"}';
  const result = style(new URLSearchParams({ css }).toString());
  assert.equal(result.match(/<\/style>/g).length, 1);
  assert.ok(!result.includes('<script') && !result.includes('\u0000'));
  assert.match(result, /&lt;script>/);
  assert.match(result, /content:"&amp;amp;"/);
  assert.equal(style(new URLSearchParams({ css: 'a'.repeat(2001) }).toString()), svg);
});

test('a gradient theme brings its own card, and an own background replaces it', () => {
  const gradient = style('theme=ambient_gradient');
  assert.match(gradient, /<stop offset="0" stop-color="#4158d0"\/>.*fill="url\(#card-gradient\)"/);
  assert.deepEqual(viewBox('theme=ambient_gradient'), [-20, -20, 250, 184]);
  const own = style('theme=ambient_gradient&background=123456');
  assert.match(own, /fill="#123456"/);
  assert.doesNotMatch(own, /gradient/i);
});
