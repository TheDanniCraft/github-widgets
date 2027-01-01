import contributions from './contributions.mjs';
import githubStats from './github-stats.mjs';
import languages from './languages.mjs';
import profileViews from './profile-views.mjs';
import { styleParameters } from '../style.mjs';
import { themes } from '../themes.mjs';

// Every widget in the collection, in page order. See CONTRIBUTING.md for the format.
export const widgets = [profileViews, githubStats, contributions, languages];

const themeChoices = Object.entries(themes).map(([value, { name }]) => ({ value, label: name }));

// Every widget has the shared themes. Its own settings come after them.
const themeSetting = { name: 'theme', label: 'Theme', type: 'theme', choices: themeChoices };

// What the page needs to know. Functions and server details stay on the server.
export function describe({
  id,
  path,
  name,
  category,
  description,
  note,
  width,
  height,
  sample,
  classes = [],
  settings = [],
  needsGithub = false,
}) {
  return {
    id,
    path,
    name,
    category,
    description,
    note,
    width,
    height,
    hasSample: Boolean(sample),
    needsGithub,
    classes: ['card', ...classes],
    settings: [themeSetting, ...settings],
  };
}

// Fails at startup instead of serving a half-working widget.
export function validate(list) {
  const reserved = ['api', 'assets', 'preview', 'healthz', 'widgets'];
  const seen = new Set();
  for (const widget of list) {
    for (const key of ['id', 'path', 'name', 'category', 'description', 'width', 'height', 'load', 'render'])
      if (!widget[key]) throw new Error(`Widget "${widget.id}" is missing "${key}"`);
    for (const { name } of widget.settings || [])
      if ([...styleParameters, 'username', 'sample'].includes(name))
        throw new Error(`Widget "${widget.id}" can not have a setting called "${name}", every widget has it`);
    for (const value of new Set([widget.id, widget.path])) {
      if (!/^[a-z][a-z0-9-]*$/.test(value))
        throw new Error(`Widget "${widget.id}" has an invalid id or path: "${value}"`);
      if (reserved.includes(value) || seen.has(value))
        throw new Error(`Widget id or path "${value}" is already taken`);
      seen.add(value);
    }
  }
  return list;
}
