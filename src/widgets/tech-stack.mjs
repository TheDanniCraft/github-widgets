import { contrast, letterColor, luminance } from '../colors.mjs';
import { escapeText, fit, frame, isShown, notice, pickChoice, textWidth, visibility } from '../svg.mjs';
import { drawIcon, loadIcon } from './badge.mjs';

const MAX_ITEMS = 40;
const WIDTH = 440;
const GAP = 8;

const items = {
  name: 'items',
  label: 'What do you use?',
  help: 'Names from Simple Icons, separated by commas. Anything else gets its first letter, or your own picture with `Name|https://example.com/logo.svg`.',
  type: 'icons',
  placeholder: 'typescript,react,docker',
  maxLength: 1500,
  isRequired: true,
};
const layout = {
  name: 'layout',
  label: 'Layout',
  choices: [
    { value: 'chips', label: 'Next to each other' },
    { value: 'grid', label: 'Large logos' },
    { value: 'icons', label: 'Only logos' },
  ],
};
const colors = {
  name: 'colors',
  label: 'Colors of the logos',
  choices: [
    { value: 'brand', label: 'Of the brands' },
    { value: 'theme', label: 'Of the theme' },
  ],
};
const boxes = visibility('boxes', 'Boxes behind the logos');

const readItems = (text) =>
  (text || '')
    .slice(0, 1500)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, MAX_ITEMS)
    .map((item) => {
      const [name, ...address] = item.split('|');
      return { name: name.trim().slice(0, 30) || 'Logo', address: address.join('|').trim() };
    });

// Where every logo goes. Chips are as wide as their name and start a new line when the old one is full.
function arrange({ layout, items }, stack) {
  const list = stack || items;
  const places = [];
  if (layout === 'chips') {
    let [x, y] = [0, 0];
    for (const { name } of list) {
      const width = Math.ceil(textWidth(fit(name, 30)) * 12.5 * 0.61) + 50;
      if (x && x + width > WIDTH) [x, y] = [0, y + 36 + GAP];
      places.push({ x, y, width, height: 36 });
      x += width + GAP;
    }
  } else {
    const [width, height, count] = layout === 'grid' ? [104, 88, 4] : [48, 48, 8];
    const gap = layout === 'grid' ? GAP : (WIDTH - 8 * 48) / 7;
    for (let index = 0; index < list.length; index++)
      places.push({
        x: (index % count) * (width + gap),
        y: Math.floor(index / count) * (height + GAP),
        width,
        height,
      });
  }
  const end = (side, length) => Math.ceil(Math.max(0, ...places.map((place) => place[side] + place[length])));
  return { places, width: Math.max(160, end('x', 'width')), height: Math.max(36, end('y', 'height')) };
}

// Many logos are black or white. On a README of the same color they would disappear, so they take the text color.
function visibleColor(color, { text, accent, card = {}, colors }) {
  if (colors === 'theme') return accent;
  const light = luminance(text);
  const grounds = card.background
    ? [card.background]
    : card.gradient
      ? card.gradient
      : light > 0.4
        ? ['#0d1117']
        : light < 0.15
          ? ['#ffffff']
          : ['#0d1117', '#ffffff'];
  return grounds.every((ground) => contrast(color, ground) >= 1.4) ? color : text;
}

function logo({ name, icon }, x, y, size, options) {
  if (icon) return drawIcon(icon, x, y, size, icon.color && visibleColor(icon.color, options));
  return `<g class="icon"><rect x="${x}" y="${y}" width="${size}" height="${size}" rx="${size / 4}" fill="${options.accent}"/><text x="${x + size / 2}" y="${(y + size * 0.69).toFixed(1)}" font-size="${(size * 0.55).toFixed(1)}" font-weight="700" text-anchor="middle" fill="${letterColor(options.accent)}">${escapeText(fit(name.slice(0, 2).slice(0, 1).toUpperCase(), 2))}</text></g>`;
}

const box = ({ x, y, width, height }, { text, boxes }, radius) =>
  boxes
    ? `<rect class="box" x="${x}" y="${y}" width="${width}" height="${height}" rx="${radius}" fill="${text}" opacity=".1"/>`
    : '';
const nameAt = (name, x, y, size, anchor = '') =>
  `<text class="name" x="${x}" y="${y}" font-size="${size}"${anchor}>${escapeText(name)}</text>`;

const draw = {
  chips: (item, place, options) =>
    `${box(place, options, 10)}${logo(item, place.x + 12, place.y + 9, 18, options)}${nameAt(fit(item.name, 30), place.x + 38, place.y + 22.5, 12.5)}`,
  grid: (item, place, options) =>
    `${box(place, options, 14)}${logo(item, place.x + 36, place.y + 16, 32, options)}${nameAt(fit(item.name, 15), place.x + 52, place.y + 71, 11, ' text-anchor="middle"')}`,
  icons: (item, place, options) =>
    `${box(place, options, 12)}${logo(item, place.x + 11, place.y + 11, 26, options)}`,
};

const load = async (items, feeds) => ({
  stack: await Promise.all(
    items.map(async ({ name, address }) => {
      const icon = await loadIcon(address || name, feeds);
      return { name: icon?.name && !address ? icon.name : name, icon };
    }),
  ),
});

export default {
  id: 'tech-stack',
  path: 'tech-stack',
  name: 'Tech stack',
  category: 'Content',
  description: 'Shows what you work with, with the logos of more than 3,000 tools and your own.',
  note: 'The logos come from Simple Icons and belong to their brands. Some brands do not allow their logo there. Then you can enter any name, with the address of a picture if you have one. Pictures are not saved.',
  subject: 'none',
  width: 440,
  height: 80,
  size: (options, { stack } = {}) => arrange(options, stack),
  settings: [items, layout, colors, boxes],
  options: (params) => ({
    items: readItems(params.get('items')),
    layout: pickChoice(params, layout),
    colors: pickChoice(params, colors),
    boxes: isShown(params, boxes),
  }),
  classes: ['item', 'box', 'icon', 'name'],
  load: ({ options, feeds }) => load(options.items, feeds),
  // The logos are part of Widgetbee, so the example has the real ones.
  sample: ({ options }) =>
    options.items.length
      ? undefined
      : load(
          ['typescript', 'react', 'nodedotjs', 'docker', 'postgresql', 'tailwindcss', 'git'].map((name) => ({
            name,
          })),
        ),
  render: ({ stack }, { text, ...options }) => {
    const size = arrange(options, stack);
    if (!stack?.length) return notice({ width: 440, height: 36 }, 'Add what you work with', text);
    return frame(
      size,
      { title: 'Tech stack', description: stack.map(({ name }) => name).join(', '), text },
      stack
        .map(
          (item, index) =>
            `<g class="item"><title>${escapeText(item.name)}</title>${draw[options.layout](item, size.places[index], { ...options, text })}</g>`,
        )
        .join(''),
    );
  },
};
