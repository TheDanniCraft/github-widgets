import { readFileSync } from 'node:fs';
import { initWasm, Resvg } from '@resvg/resvg-wasm';
import { escapeText, wrap } from './svg.mjs';

// The pictures that chats and social networks show for a link. They need PNG, so the widget is drawn as SVG
// like everywhere else and then turned into pixels. New widgets get theirs without any extra work.
const card = { x: 72, y: 276, width: 1056, height: 290 };
const PADDING = 36;
const TILT = 8;

const read = (path) => readFileSync(new URL(path, import.meta.url));
const logo = read('logo.svg').toString('base64');

let engine;
const start = () =>
  (engine ??= initWasm(read(import.meta.resolve('@resvg/resvg-wasm/index_bg.wasm'))).then(() => ({
    fontBuffers: ['gabarito', 'figtree', 'mono', 'mono-bold'].map((name) => read(`fonts/${name}.ttf`)),
  })));

const sizeOf = (widget) => {
  const [, , width, height] = widget
    .match(/viewBox="([^"]*)"/)[1]
    .split(/[\s,]+/)
    .map(Number);
  return { width, height };
};

// Several widgets in one picture must not share the names of their gradients and masks.
const withOwnIds = (widget, prefix) =>
  widget.replace(/(\sid="|url\(#|href="#)(?=[^"\s)])/g, (start) => `${start}${prefix}-`);

// Draws the widget itself into the picture. Nothing moves there, so it looks like for people who turned off animations.
function place(widget, x, y, scale) {
  const { width, height } = sizeOf(widget);
  return widget
    .replace(/font-family="[^"]*monospace"/g, 'font-family="JetBrains Mono"')
    .replace(/@media \(prefers-reduced-motion:\s*reduce\)\s*\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g, '$1')
    .replace(/<svg\b[^>]*>/, (tag) => {
      const rest = tag.slice(0, -1).replace(/\s(?:width|height|x|y)="[^"]*"/g, '');
      return `${rest} x="${x}" y="${y}" width="${width * scale}" height="${height * scale}">`;
    });
}

const text = (value, x, y, size, family = 'Figtree', rules = 'font-weight="500"') =>
  `<text x="${x}" y="${y}" font-family="${family}" font-size="${size}" ${rules}>${escapeText(value)}</text>`;
const title = 'font-weight="800" letter-spacing="-2"';
const brand = `<image x="72" y="42" width="48" height="46" href="data:image/svg+xml;base64,${logo}"/>${text('Widgetbee', 134, 78, 34, 'Gabarito', 'font-weight="800"')}`;

async function draw(width, height, content, zoom = 1) {
  const font = await start();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" fill="#241a02"><rect width="${width}" height="${height}" fill="#ffc21a"/>${content}</svg>`;
  const resvg = new Resvg(svg, { font, fitTo: { mode: 'zoom', value: zoom } });
  try {
    const picture = resvg.render();
    try {
      return Buffer.from(picture.asPng());
    } finally {
      picture.free();
    }
  } finally {
    resvg.free();
  }
}

export function socialPicture({ name, description, widget }) {
  // Two lines of about the same length look better than one word on its own.
  const length = description.length > 84 ? Math.min(84, description.length / 2 + 8) : 84;
  const { width, height } = sizeOf(widget);
  const scale = Math.min((card.width - 2 * PADDING) / width, (card.height - 2 * PADDING) / height);
  const x = card.x + (card.width - width * scale) / 2;
  const y = card.y + (card.height - height * scale) / 2;
  return draw(
    1200,
    630,
    `${brand}${[
      text(name, 70, 172, Math.min(84, 1800 / name.length), 'Gabarito', title),
      ...wrap(description, length, 2).map((line, index) => text(line, 74, 216 + index * 32, 25)),
    ].join(
      '',
    )}<rect x="${card.x}" y="${card.y}" width="${card.width}" height="${card.height}" rx="28" fill="#fff"/>${place(widget, x, y, scale)}`,
  );
}

// The pictures with all widgets. A new widget is in them without any extra work, and every card has its own theme.
const looks = [
  { theme: 'catppuccin-latte', background: '#fff' },
  { theme: 'tokyonight', background: '#0d1117' },
  { theme: 'vue', background: '#fff' },
  { theme: 'gruvbox', background: '#0d1117' },
  { theme: 'shadow_red', background: '#fff' },
  { theme: 'catppuccin-mocha', background: '#0d1117' },
];
export const lookOf = (index) => looks[index % looks.length];

// Every widget gets a card. Small and tall widgets stay small, otherwise one of them would fill the picture.
const cardsFor = (widgets, { width, padding, heading = 0 }) =>
  widgets.map(({ name, widget: original }, index) => {
    const widget = withOwnIds(original, `w${index}`);
    const size = sizeOf(widget);
    const inner = width - 2 * padding;
    const scale = Math.min(inner / size.width, (inner * 0.62) / size.height);
    const left = padding + (inner - size.width * scale) / 2;
    const { background } = lookOf(index);
    return {
      height: size.height * scale + 2 * padding + heading,
      draw: (x, y, extra = 0) => {
        const label = `<g fill="${background === '#fff' ? '#241a02' : '#fff'}">${text(name, x + padding, y + padding + 16, 21)}</g>`;
        const height = size.height * scale + 2 * padding + heading + extra;
        return `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${padding}" fill="${background}"/>${heading ? label : ''}${place(widget, x + left, y + padding + heading + extra / 2, scale)}`;
      },
    };
  });

// Widgets on a tilted wall next to the name. It has no visible end: the cards go on over every edge and start again when
// all were there. They keep their size, so more widgets only mean fewer repetitions.
function wallPicture(widgets, { width, height, zoom, top, card, left }) {
  const gap = 12;
  const cards = cardsFor(widgets, { width: card, padding: 16 });
  const columns = Math.ceil((width - left) / (card + gap));
  const angle = (TILT * Math.PI) / 180;
  const [pivotX, pivotY] = [left + card, height / 2];
  // Where the column meets the upper or lower edge of the picture, with some reserve for its slanted corners.
  const edgeAt = (x, side) =>
    pivotY + (side * (height / 2 + card * 0.07) + (x - pivotX) * Math.sin(angle)) / Math.cos(angle);
  let next = 0;
  let wall = '';
  for (let column = 0; cards.length && column < columns; column++) {
    const x = left + column * (card + gap);
    // The first card is cut off, and in every column at another place.
    let y = edgeAt(x + card / 2, -1) - [64, 24, 44][column % 3];
    for (const end = edgeAt(x + card / 2, 1); y < end; next++) {
      const item = cards[next % cards.length];
      wall += item.draw(x, y);
      y += item.height + gap;
    }
  }
  return draw(
    width,
    height,
    `<g transform="rotate(${-TILT} ${pivotX} ${pivotY})">${wall}</g>${brand}${[
      text('Widgets for', 70, top, 82, 'Gabarito', title),
      text('your README', 70, top + 82, 82, 'Gabarito', title),
      text('Free and open source.', 74, top + 142, 25),
    ].join('')}`,
    zoom,
  );
}

// Every widget in full, in columns that end at the same height. The picture grows with the collection.
function overviewPicture(widgets) {
  const [columns, width, gap, margin] = [3, 384, 24, 40];
  const lists = Array.from({ length: columns }, () => ({ cards: [], height: -gap }));
  // With the tallest cards first, all columns get about the same height.
  const cards = cardsFor(
    widgets.filter(({ isRepeated }) => !isRepeated),
    { width, padding: 24, heading: 38 },
  ).sort((a, b) => b.height - a.height);
  for (const item of cards) {
    const column = lists.reduce((shortest, list) => (list.height < shortest.height ? list : shortest));
    column.cards.push(item);
    column.height += item.height + gap;
  }
  const height = Math.max(0, ...lists.map((list) => list.height));
  const content = lists.map((list, column) => {
    // What is left over goes into the cards.
    const extra = (height - list.height) / list.cards.length;
    let y = margin;
    return list.cards.map((item) => {
      const drawn = item.draw(margin + column * (width + gap), y, extra);
      y += item.height + extra + gap;
      return drawn;
    });
  });
  return draw(1280, Math.ceil(height) + 2 * margin, content.flat().join(''), 2);
}

export const allPictures = {
  // The top of the README and of the GitHub App.
  '/banner.png': (widgets) =>
    wallPicture(widgets, { width: 1280, height: 420, zoom: 2, top: 196, card: 214, left: 606 }),
  // Link previews of the page.
  '/social.png': (widgets) =>
    wallPicture(widgets, { width: 1200, height: 630, zoom: 1, top: 302, card: 250, left: 622 }),
  '/showcase.png': overviewPicture,
};
