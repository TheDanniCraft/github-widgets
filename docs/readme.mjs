// Writes the widget list of the README from the widgets themselves: node docs/readme.mjs
// With --check, it only fails if the README does not match the widgets.
import { readFileSync, writeFileSync } from 'node:fs';
import { escapeText } from '../src/svg.mjs';
import { widgets } from '../src/widgets/index.mjs';

const site = 'https://widgetbee.dev';
const file = new URL('../README.md', import.meta.url);
const [start, end] = ['<!-- widgets:start -->', '<!-- widgets:end -->'];
const MAX_WIDTH = 560;

const names = { user: 'YOUR-USERNAME', repository: 'OWNER/REPOSITORY' };
const examples = { user: 'octocat', repository: 'octocat/hello-world' };

// How people write the address themselves. Widgets without a name have a setting that is needed instead.
const addressOf = ({ path, subject = 'user', settings = [] }) => {
  if (names[subject]) return `/${path}/${names[subject]}`;
  const needed = settings.filter(({ isRequired }) => isRequired);
  return `/${path}${needed.map(({ name }, index) => `${index ? '&' : '?'}${name}=YOUR-${name.toUpperCase()}`).join('')}`;
};

const entry = (widget) => {
  const { id, name, description, subject = 'user', width } = widget;
  const picture = (theme) => {
    const values = new URLSearchParams({
      ...(examples[subject] && { username: examples[subject] }),
      sample: true,
      theme,
    });
    return escapeText(`${site}/preview/${id}.svg?${values}`);
  };
  return `### ${name}

${description} \`${addressOf(widget)}\`

<a href="${site}/widgets/${id}"><picture><source media="(prefers-color-scheme: dark)" srcset="${picture('catppuccin-mocha')}"><img src="${picture('catppuccin-latte')}" alt="Example of ${escapeText(name)}" width="${Math.min(width, MAX_WIDTH)}"></picture></a>
`;
};

const readme = readFileSync(file, 'utf8');
const [before, after] = [readme.indexOf(start), readme.indexOf(end)];
if (before < 0 || after < before) throw new Error(`The README needs ${start} and ${end}`);
const updated = `${readme.slice(0, before + start.length)}\n\n${widgets.map(entry).join('\n')}\n${readme.slice(after)}`;

if (process.argv.includes('--check')) {
  const problems = updated === readme ? [] : ['The widget list is out of date. Run "npm run docs".'];
  // The options are written by hand, so that they can explain more. Nothing may be missing there.
  for (const { name, settings = [] } of widgets) {
    const options = readme.split(`<summary><b>${name}</b></summary>`)[1]?.split('</details>')[0];
    if (!options) problems.push(`"${name}" is missing under Options.`);
    else
      for (const setting of settings)
        if (!options.includes(`\`${setting.name}\``))
          problems.push(`The setting "${setting.name}" of "${name}" is missing under Options.`);
  }
  for (const problem of problems) console.error(`README.md: ${problem}`);
  process.exitCode = problems.length ? 1 : 0;
} else writeFileSync(file, updated);
