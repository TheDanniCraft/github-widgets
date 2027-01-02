import { readFileSync } from 'node:fs';
import { letterColor } from '../colors.mjs';
import { escapeText, fit, pickChoice } from '../svg.mjs';

// GitHub shows no fonts from other websites, so the letters are part of the picture.
const font = readFileSync(new URL('../fonts/gabarito.ttf', import.meta.url)).toString('base64');

const WIDTH = 860;
const MARGIN = 48;

const title = {
  name: 'title',
  label: 'Title',
  type: 'text',
  placeholder: 'Your name or project',
  maxLength: 40,
  isRequired: true,
};
const line = {
  name: 'line',
  label: 'One sentence below it',
  type: 'text',
  placeholder: 'I build things for the web',
  maxLength: 90,
};
const look = {
  name: 'look',
  label: 'Look',
  choices: [
    { value: 'plain', label: 'Only the text' },
    { value: 'glow', label: 'Soft glow' },
    { value: 'filled', label: 'Full color' },
  ],
};
const align = {
  name: 'align',
  label: 'Alignment',
  choices: [
    { value: 'center', label: 'Centered' },
    { value: 'left', label: 'Left' },
  ],
};

// Letters of this font are about this wide, compared to their height. Capitals need more.
const wide = (text) => [...text].reduce((sum, letter) => sum + (/[A-ZÄÖÜMW@%]/.test(letter) ? 0.7 : 0.54), 0);
const sizeFor = (text, largest) => Math.min(largest, (WIDTH - 2 * MARGIN) / Math.max(1, wide(text)));

const heightOf = ({ line, look }) => (line ? 176 : 124) + (look === 'plain' ? 0 : 64);

export default {
  id: 'header',
  path: 'header',
  name: 'Header',
  category: 'Content',
  description: 'Starts your README with a large title in your theme, and nothing else.',
  subject: 'none',
  width: WIDTH,
  height: 176,
  size: (options) => ({ width: WIDTH, height: heightOf(options) }),
  settings: [title, line, look, align],
  options: (params) => ({
    title: fit((params.get('title') || '').trim(), 40),
    line: fit((params.get('line') || '').trim(), 90),
    look: pickChoice(params, look),
    align: pickChoice(params, align),
  }),
  classes: ['title', 'line', 'ground'],
  load: () => ({}),
  sample: ({ options }) =>
    options.title ? undefined : { title: 'Octocat', line: 'I build things for the web.' },
  render: (data, { title, line, look, align, text, accent }) => {
    const shown = { title: title || data.title || 'Your title', line: line || data.line || '' };
    const height = heightOf({ line, look });
    const isCentered = align === 'center';
    const x = isCentered ? WIDTH / 2 : look === 'plain' ? 4 : MARGIN;
    const anchor = isCentered ? ' text-anchor="middle"' : '';
    const size = sizeFor(shown.title, 92);
    const small = sizeFor(shown.line, 26);
    const middle = height / 2 - (shown.line ? 24 : 0);
    // On the full color, both lines need the color that is easier to read there.
    const ink = look === 'filled' ? letterColor(accent) : text;
    const grounds = {
      glow: `<rect class="ground" width="${WIDTH}" height="${height}" rx="24" fill="url(#glow)"/>`,
      filled: `<rect class="ground" width="${WIDTH}" height="${height}" rx="24" fill="${accent}"/>`,
    };
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${height}" viewBox="0 0 ${WIDTH} ${height}" role="img" aria-labelledby="title"><title id="title">${escapeText([shown.title, shown.line].filter(Boolean).join(': '))}</title><defs><style>@font-face{font-family:Gabarito;font-weight:400 900;src:url(data:font/ttf;base64,${font})}</style><radialGradient id="glow" cx=".5" cy="0" r="1"><stop stop-color="${accent}" stop-opacity=".34"/><stop offset="1" stop-color="${accent}" stop-opacity=".06"/></radialGradient></defs>${grounds[look] || ''}<g font-family="Gabarito, system-ui, sans-serif" fill="${ink}"${anchor}><text class="title" x="${x}" y="${(middle + size * 0.34).toFixed(1)}" font-size="${size.toFixed(1)}" font-weight="800" letter-spacing="${(-size * 0.03).toFixed(2)}">${escapeText(shown.title)}</text>${
      shown.line
        ? `<text class="line" x="${x}" y="${(middle + size * 0.34 + 46).toFixed(1)}" font-size="${small.toFixed(1)}" opacity=".75">${escapeText(shown.line)}</text>`
        : ''
    }</g></svg>`;
  },
};
