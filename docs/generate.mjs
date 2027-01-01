// Regenerates the theme pictures of the README: node docs/generate.mjs
import { writeFileSync } from 'node:fs';
import { isReadable, modes, neededBackground } from '../src/page/embed.mjs';
import { escapeText } from '../src/svg.mjs';
import { themes } from '../src/themes.mjs';

const all = Object.entries(themes).map(([id, theme]) => ({ id, ...theme }));
const bars = [45, 70, 30, 100, 60];
const columns = 6;
const tile = { width: 148, height: 88 };

// One theme, drawn like in the theme picker of the page.
const swatch = (theme, mode, x, y) => {
  const { id, accent, text, gradient } = theme;
  const fill = gradient ? `url(#${id})` : neededBackground(theme, [mode]) || modes[mode];
  const chart = bars
    .map((value, index) => {
      const height = value * 0.34;
      return `<rect x="${12 + index * 10}" y="${47 - height}" width="6" height="${height}" rx="3" fill="${accent}"/>`;
    })
    .join('');
  const stops = gradient?.slice(1).map((color, index, colors) => {
    const offset = (index / (colors.length - 1)) * 100;
    return `<stop offset="${offset}%" stop-color="${color}"/>`;
  });
  return `<g transform="translate(${x} ${y})">${
    gradient ? `<linearGradient id="${id}" x2="1" y2="1">${stops.join('')}</linearGradient>` : ''
  }<rect x=".5" y=".5" width="131" height="57" rx="10" fill="${fill}" stroke="#241a02" stroke-opacity=".16"/>${chart}<text x="120" y="45" text-anchor="end" font-size="15" fill="${text}">Aa</text><text x="2" y="75" font-size="11" fill="#241a02">${escapeText(id)}</text></g>`;
};

const save = (name, label, groups) => {
  let y = 24;
  const parts = groups.map(({ title, mode, items }) => {
    const heading = `<text x="26" y="${y + 14}" font-size="16" font-weight="700" fill="#241a02">${title}</text>`;
    const tiles = items.map((theme, index) =>
      swatch(
        theme,
        mode,
        24 + (index % columns) * tile.width,
        y + 30 + Math.floor(index / columns) * tile.height,
      ),
    );
    y += 30 + Math.ceil(items.length / columns) * tile.height + 14;
    return heading + tiles.join('');
  });
  const width = columns * tile.width + 32;
  const height = y + 2;
  writeFileSync(
    new URL(name, import.meta.url),
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${label}" font-family="ui-sans-serif,-apple-system,'Segoe UI',Helvetica,Arial,sans-serif"><rect width="${width}" height="${height}" rx="24" fill="#ffc21a"/><rect x="8" y="8" width="${width - 16}" height="${height - 16}" rx="18" fill="#fff"/>${parts.join('')}</svg>\n`,
  );
};

const pick = (...ids) => ids.map((id) => all.find((theme) => theme.id === id));
save('themes.svg', 'Twelve of the themes, half of them for light mode and half for dark mode', [
  {
    title: 'For light mode',
    mode: 'light',
    items: pick('classic', 'catppuccin-latte', 'default', 'shadow_red', 'shadow_green', 'ambient_gradient'),
  },
  {
    title: 'For dark mode',
    mode: 'dark',
    items: pick('dracula', 'nord', 'tokyonight', 'radical', 'gruvbox', 'catppuccin-mocha'),
  },
]);

const light = all.filter((theme) => isReadable(theme, 'light'));
save('themes-all.svg', 'All themes with their IDs', [
  { title: 'For light mode', mode: 'light', items: light },
  { title: 'For dark mode', mode: 'dark', items: all.filter((theme) => !light.includes(theme)) },
]);
