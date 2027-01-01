import profileViews from './profile-views.mjs';
import { themes } from '../themes.mjs';

// Every widget in the collection, in page order. See CONTRIBUTING.md for the format.
export const widgets = [profileViews];

const themeChoices = Object.entries(themes).map(([value, { name }]) => ({ value, label: name }));

// Reusable setting: every widget can offer the shared themes.
export const withChoices = (setting) =>
  setting.choices === 'themes' ? { ...setting, type: 'theme', choices: themeChoices } : setting;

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
  settings = [],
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
    settings: settings.map(withChoices),
  };
}

// Fails at startup instead of serving a half-working widget.
export function validate(list) {
  const reserved = ['api', 'assets', 'preview', 'healthz', 'widgets'];
  const seen = new Set();
  for (const widget of list) {
    for (const key of ['id', 'path', 'name', 'category', 'description', 'width', 'height', 'load', 'render'])
      if (!widget[key]) throw new Error(`Widget "${widget.id}" is missing "${key}"`);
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
