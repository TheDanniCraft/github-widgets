// Regenerates the README images with sample data: node docs/generate.mjs
import { writeFileSync } from 'node:fs';
import { renderWidget } from '../src/widgets/profile-views.mjs';
import { weekDays } from '../src/days.mjs';
import { themes } from '../src/themes.mjs';

const end = '2026-11-24';
const history = weekDays(end).map((day, index) => ({ day, count: [12, 19, 8, 27, 34, 22, 41][index] }));
const save = (name, svg) => writeFileSync(new URL(name, import.meta.url), svg);
const mono = 'ui-monospace,SFMono-Regular,Consolas,monospace';

// Nested copy of a widget: placed, scaled and without duplicate IDs.
const nested = (theme, x, y, scale, username = 'your-name') =>
  renderWidget(1284, 41, { theme, username }, history, end)
    .replace(/<title id="title">.*?<\/title><desc id="desc">.*?<\/desc>/, '')
    .replace(
      /<svg [^>]*>/,
      `<svg x="${x}" y="${y}" width="${210 * scale}" height="${144 * scale}" viewBox="0 0 210 144">`,
    );

save(
  'banner-widget.svg',
  renderWidget(1284, 41, { theme: 'catppuccin-latte', username: 'octocat' }, history, end),
);

const luminance = (hex) => {
  const full = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, '$&$&') : hex;
  const [r, g, b] = [1, 3, 5].map((index) => parseInt(full.slice(index, index + 2), 16));
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};
const shown = [
  'classic',
  'dracula',
  'nord',
  'tokyonight',
  'radical',
  'gruvbox',
  'catppuccin-mocha',
  'catppuccin-latte',
];
const cards = shown
  .map((theme, index) => {
    const x = 1 + (index % 4) * 244,
      y = 1 + Math.floor(index / 4) * 224;
    const dark = luminance(themes[theme].text) > 0.45;
    return `<rect x="${x}" y="${y}" width="230" height="208" rx="14" fill="${dark ? '#0d1117' : '#ffffff'}" stroke="${dark ? '#30363d' : '#d1d9e0'}"/>${nested(theme, x + 10, y + 12, 1)}<text x="${x + 115}" y="${y + 188}" text-anchor="middle" font-family="${mono}" font-size="12" fill="${dark ? '#9198a1' : '#59636e'}">${theme}</text>`;
  })
  .join('\n');
save(
  'themes.svg',
  `<svg xmlns="http://www.w3.org/2000/svg" width="964" height="434" viewBox="0 0 964 434" role="img" aria-label="Widget previews with sample data in these themes: ${shown.join(', ')}">\n${cards}\n</svg>`,
);
