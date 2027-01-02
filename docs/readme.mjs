// Writes the widget list and the options of the README from the widgets themselves: node docs/readme.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { format, resolveConfig } from 'prettier';
import { standardOf } from '../src/settings.mjs';
import { escapeText } from '../src/svg.mjs';
import { widgets } from '../src/widgets/index.mjs';

const site = 'https://widgetbee.dev';
const file = new URL('../README.md', import.meta.url);
const MAX_WIDTH = 560;

const names = { user: ['YOUR-USERNAME'], repository: ['OWNER/REPOSITORY'] };
names.any = [...names.user, ...names.repository];
const examples = { user: 'octocat', repository: 'octocat/hello-world', any: 'octocat' };

// How people write the address themselves. Widgets without a name have a setting that is needed instead.
const addressOf = ({ path, subject = 'user', settings = [] }) => {
  if (names[subject]) return names[subject].map((name) => `\`/${path}/${name}\``).join(' or ');
  const needed = settings.filter(({ isRequired }) => isRequired);
  return `\`/${path}${needed.map(({ name }, index) => `${index ? '&' : '?'}${name}=YOUR-${name.toUpperCase()}`).join('')}\``;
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

${description} ${addressOf(widget)}

<a href="${site}/widgets/${id}"><picture><source media="(prefers-color-scheme: dark)" srcset="${picture('catppuccin-mocha')}"><img src="${picture('catppuccin-latte')}" alt="Example of ${escapeText(name)}" width="${Math.min(width, MAX_WIDTH)}"></picture></a>
`;
};

// What people can write behind a setting. The default comes first in the address, so it is marked.
const valuesOf = (setting) => {
  const { name, choices, placeholder } = setting;
  if (choices)
    return choices
      .map(({ value, label }) => {
        const isObvious = label.toLowerCase() === value;
        return `\`${value}\`${isObvious ? '' : ` ${label}`}${value === standardOf(setting) ? ' (default)' : ''}`;
      })
      .join('<br>');
  return placeholder ? `For example \`${name}=${encodeURI(placeholder.replaceAll(', ', ','))}\`` : 'Text';
};

const options = ({ name, note, settings: all = [], classes = [] }) => {
  // What only the page needs is no parameter.
  const settings = all.filter(({ staysInCode }) => !staysInCode);
  return `<details>
<summary><b>${name}</b></summary>

${note ? `${note}\n` : ''}
${
  settings.length
    ? `| Parameter | Sets | Values |
| --- | --- | --- |
${settings
  .map((setting) => {
    const { name, label, help } = setting;
    return `| \`${name}\` | ${label}${help ? `. ${help}` : ''} | ${valuesOf(setting)} |`;
  })
  .join('\n')}`
    : 'No further options.'
}

Classes: ${['card', ...classes].map((name) => `\`.${name}\``).join(', ')}

</details>
`;
};

// Replaces everything between <!-- name:start --> and <!-- name:end -->.
const fill = (text, name, content) => {
  const [start, end] = [`<!-- ${name}:start -->`, `<!-- ${name}:end -->`];
  const [before, after] = [text.indexOf(start), text.indexOf(end)];
  if (before < 0 || after < before) throw new Error(`The README needs ${start} and ${end}`);
  return `${text.slice(0, before + start.length)}\n\n${content}\n${text.slice(after)}`;
};

const readme = readFileSync(file, 'utf8');
const updated = [
  ['widgets', entry],
  ['options', options],
].reduce((text, [name, write]) => fill(text, name, widgets.map(write).join('\n')), readme);
const path = fileURLToPath(file);
writeFileSync(file, await format(updated, { ...(await resolveConfig(path)), filepath: path }));
