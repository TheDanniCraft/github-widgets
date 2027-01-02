import assert from 'node:assert/strict';
import test from 'node:test';
import { chosenValues, isLastPart, shownValue, standardOf, usefulSettings } from '../src/settings.mjs';
import { widgets } from '../src/widgets/index.mjs';

const day = '2027-01-01';
const byId = Object.fromEntries(widgets.map((widget) => [widget.id, widget]));
const names = (id, values) => usefulSettings(byId[id].settings, values).map(({ name }) => name);

// These settings only change something with fitting numbers.
const dataFor = { zeros: { forks: 0, pulls: 0 }, pulls: { pulls: 2 } };

async function draw(widget, values, data) {
  const name = widget.subject === 'repository' ? 'octocat/Hello-World' : 'octocat';
  const options = { ...widget.options(new URLSearchParams(values)), text: '#111111', accent: '#ff0000' };
  return widget.render(
    { ...(await widget.sample({ name, day, options })), ...data },
    { ...options, name, day },
  );
}

test('every setting on the page changes the picture, whatever else is chosen', async () => {
  for (const widget of widgets.filter(({ settings }) => settings)) {
    const withChoices = widget.settings.filter(({ choices }) => choices);
    for (const other of withChoices)
      for (const { value } of other.choices) {
        const values = { [other.name]: value };
        for (const setting of usefulSettings(widget.settings, values)) {
          if (!setting.choices || setting.name === other.name) continue;
          const pictures = await Promise.all(
            setting.choices.map((choice) =>
              draw(widget, { ...values, [setting.name]: choice.value }, dataFor[setting.name]),
            ),
          );
          assert.equal(
            new Set(pictures).size,
            pictures.length,
            `${widget.id}: ${setting.name} with ${other.name}=${value}`,
          );
        }
      }
  }
});

test('numbers are in order and every default exists', () => {
  for (const { id, settings = [] } of widgets)
    for (const { name, choices, standard } of settings.filter(({ choices }) => choices)) {
      const values = choices.map(({ value }) => value);
      if (standard) assert.ok(values.includes(standard), `${id}: ${name}`);
      if (values.every((value) => /^\d+$/.test(value)))
        assert.deepEqual(
          values,
          [...values].sort((a, b) => a - b),
          `${id}: ${name}`,
        );
    }
});

test('released defaults stay the same', () => {
  const standard = (id, name) => standardOf(byId[id].settings.find((setting) => setting.name === name));
  assert.equal(standard('blog-posts', 'count'), '3');
  assert.equal(standard('languages', 'count'), '6');
  assert.equal(standard('typing-text', 'size'), 'medium');
  assert.equal(standard('typing-text', 'speed'), 'normal');
  assert.equal(byId.languages.options(new URLSearchParams()).count, 6);
  assert.equal(byId['blog-posts'].options(new URLSearchParams('count=99')).count, 3);
});

test('settings without an effect disappear from the page and the code', () => {
  assert.ok(names('blog-posts', {}).includes('count'));
  assert.ok(!names('blog-posts', { layout: 'featured' }).includes('count'));
  assert.ok(!names('languages', { palette: 'ffcb2e' }).includes('colors'));
  assert.ok(names('typing-text', { lines: 'one; two' }).includes('align'));
  assert.ok(!names('typing-text', { lines: 'one;' }).includes('align'));
  assert.deepEqual(chosenValues(byId['blog-posts'].settings, { layout: 'featured', count: '5' }), {
    layout: 'featured',
  });

  const compact = { layout: 'compact', count: '5' };
  const count = usefulSettings(byId.languages.settings, compact).find(({ name }) => name === 'count');
  assert.equal(shownValue(count, compact), '3');
  assert.deepEqual(chosenValues(byId.languages.settings, compact), { layout: 'compact' });
});

test('the last number of the stats stays on', () => {
  const { settings } = byId['github-stats'];
  const hidden = Object.fromEntries(['commits', 'pulls', 'issues', 'repos'].map((name) => [name, 'hide']));
  const stars = settings.find(({ name }) => name === 'stars');
  assert.ok(!isLastPart(stars, settings, hidden));
  assert.ok(isLastPart(stars, settings, { ...hidden, followers: 'hide' }));
});
