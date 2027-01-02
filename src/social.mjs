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

// What moves is not only hidden but gone, so that pictures with many widgets stay small.
function withoutMotion(widget) {
  // Embedded fonts first: they are long, and the picture brings its own.
  let rest = widget
    .replace(/@font-face\{[^{}]*\}/g, '')
    .replace(/@keyframes [\w-]+\s*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '')
    .replace(/[^{}<>]{1,200}\{animation:[^{}]*infinite\}/g, '')
    .replace(/<animate(?:Motion)?\b[^>]*\/>/g, '');
  for (let start; (start = rest.indexOf('<g class="moving">')) >= 0;) {
    let depth = 0;
    const tags = /<(\/?)g\b[^>]*>/g;
    tags.lastIndex = start;
    for (let tag; (tag = tags.exec(rest));) if (!(depth += tag[1] ? -1 : 1)) break;
    rest = rest.slice(0, start) + rest.slice(tags.lastIndex);
    if (!tags.lastIndex) break;
  }
  return rest;
}

// Draws the widget itself into the picture. Nothing moves there, so it looks like for people who turned off animations.
function place(widget, x, y, scale) {
  const { width, height } = sizeOf(widget);
  return withoutMotion(widget)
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
  // Only these letters are there, and none from the computer.
  const own = content.replace(/font-family="[^"]*monospace"/g, 'font-family="JetBrains Mono"');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" fill="#241a02"><rect width="${width}" height="${height}" fill="#ffc21a"/>${own}</svg>`;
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
const wallCards = (widgets) => {
  // After all widgets, the ones with several layouts come again in their second one.
  const others = widgets.flatMap((widget) => {
    const layout = widget.settings?.find(({ name }) => name === 'layout')?.choices[1]?.value;
    return layout ? { widget, layout } : [];
  });
  return [...widgets.map((widget) => ({ widget })), ...others].map(({ widget, layout }, index) => {
    const { theme, background } = looks[index % looks.length];
    return { widget, background, style: { theme, ...(layout && { layout }) } };
  });
};

// Every widget gets a card. Small and tall widgets stay small, otherwise one of them would fill the picture.
const cardsFor = (widgets, { width, padding }) =>
  widgets.map(({ widget: original, background }, index) => {
    const widget = withOwnIds(original, `w${index}`);
    const size = sizeOf(widget);
    const inner = width - 2 * padding;
    const scale = Math.min(inner / size.width, (inner * 0.62) / size.height);
    const left = padding + (inner - size.width * scale) / 2;
    const height = size.height * scale + 2 * padding;
    return {
      height,
      draw: (x, y) =>
        `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${padding}" fill="${background}"/>${place(widget, x + left, y + padding, scale)}`,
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
    `<g transform="rotate(${-TILT} ${pivotX} ${pivotY})">${wall}</g>${brand}${words(top)}`,
    zoom,
  );
}
const words = (top) =>
  [
    text('Widgets for', 70, top, 82, 'Gabarito', title),
    text('your README', 70, top + 82, 82, 'Gabarito', title),
    text('Free and open source.', 74, top + 142, 25),
  ].join('');

// The same wall for places that show SVG. Its columns move past, every second one the other way, so all widgets
// appear without a larger picture.
const PACE = 20;
const RESERVE = 130;
function movingWall(widgets, { width, height, top, card, left }) {
  const gap = 12;
  const cards = cardsFor(widgets, { width: card, padding: 16 });
  const columns = Math.ceil((width - left) / (card + gap));
  const needed = height + 2 * RESERVE;
  let rules = '';
  const wall = Array.from({ length: cards.length && columns }, (_, column) => {
    const own = cards.filter((_, index) => index % columns === column % Math.min(columns, cards.length));
    const x = left + column * (card + gap);
    let drawn = '';
    let used = 0;
    // Each column is at least as high as the picture. Then it only needs to be there twice.
    while (used < needed)
      for (const item of own) {
        drawn += item.draw(x, used - RESERVE);
        used += item.height + gap;
      }
    rules += `@keyframes wall-${column}{to{transform:translateY(${-used.toFixed(1)}px)}}.wall-${column}{animation:wall-${column} ${(used / PACE).toFixed(0)}s linear infinite${column % 2 ? ' reverse' : ''}}`;
    return `<g class="wall-${column}"><g id="column-${column}">${drawn}</g><use href="#column-${column}" y="${used.toFixed(1)}"/></g>`;
  }).join('');
  const faces = ['gabarito', 'figtree']
    .map(
      (name) =>
        `@font-face{font-family:${name[0].toUpperCase()}${name.slice(1)};font-weight:400 900;src:url(data:font/ttf;base64,${read(`fonts/${name}.ttf`).toString('base64')})}`,
    )
    .join('');
  const [pivotX, pivotY] = [left + card, height / 2];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="#241a02" role="img" aria-label="Widgetbee: Widgets for your README"><style>${faces}${rules}@media (prefers-reduced-motion:reduce){[class^="wall-"]{animation:none}}</style><rect width="${width}" height="${height}" fill="#ffc21a"/><g transform="rotate(${-TILT} ${pivotX} ${pivotY})">${wall}</g>${brand}${words(top)}</svg>`;
}

// Every widget where people use it: in the README of a profile and in the one of a project. The picture grows with them.
const readmes = [
  {
    file: 'octocat / README.md',
    theme: 'catppuccin-latte',
    colors: { page: '#fff', text: '#1f2328', line: '#d1d9e0' },
    hasPlaceFor: ({ subject = 'user' }) => ['user', 'none'].includes(subject),
  },
  {
    file: 'hello-world / README.md',
    theme: 'catppuccin-mocha',
    colors: { page: '#0d1117', text: '#f0f6fc', line: '#3d444d' },
    hasPlaceFor: ({ subject }) => ['repository', 'any'].includes(subject),
  },
];
const readmeCards = (widgets) =>
  readmes.flatMap(({ hasPlaceFor, theme }, readme) =>
    widgets.filter(hasPlaceFor).map((widget) => ({ widget, readme, style: { theme } })),
  );

function readmePicture(widgets) {
  const [margin, gap, width, padding, top, heading] = [48, 32, 576, 36, 88, 52];
  const inner = width - 2 * padding;
  const pages = readmes.map((readme, index) => {
    const sections = widgets
      .map((widget, number) => ({ ...widget, widget: withOwnIds(widget.widget, `w${number}`) }))
      .filter((widget) => widget.readme === index)
      .map(({ name, widget }) => {
        const size = sizeOf(widget);
        const scale = Math.min(inner / size.width, 1.3);
        return { name, widget, scale, height: size.height * scale + heading };
      });
    return { ...readme, sections, height: sections.reduce((sum, { height }) => sum + height, 0) };
  });
  const SPACE = 26;
  const height = Math.max(...pages.map((page) => top + page.height + page.sections.length * SPACE + 12));
  const content = pages.map(({ file, colors, sections, height: used }, index) => {
    const x = margin + index * (width + gap);
    const left = x + padding;
    const line = (y, from = left, to = left + inner) =>
      `<path d="M${from} ${y}H${to}" stroke="${colors.line}"/>`;
    // Both pages end at the same height, what is left over goes between the sections.
    const space = (height - top - 12 - used) / sections.length;
    let y = margin + top;
    const drawn = sections.map(({ name, widget, scale, height }) => {
      const section = `${text(name, left, y + 20, 22)}${line(y + 32.5)}${place(widget, left, y + heading, scale)}`;
      y += height + space;
      return section;
    });
    return `<g fill="${colors.text}"><rect x="${x}" y="${margin}" width="${width}" height="${height}" rx="24" fill="${colors.page}"/>${text(file, left, margin + 36, 17)}${line(margin + 56.5, x, x + width)}${drawn.join('')}</g>`;
  });
  return draw(2 * (margin + width) + gap, Math.ceil(height) + 2 * margin, content.join(''), 2);
}

const banner = { width: 1280, height: 420, top: 196, card: 214, left: 606 };
export const allPictures = {
  // The top of the README.
  '/banner.svg': { type: 'image/svg+xml', choose: wallCards, draw: (cards) => movingWall(cards, banner) },
  // The same without movement, for example for the GitHub App.
  '/banner.png': { choose: wallCards, draw: (cards) => wallPicture(cards, { ...banner, zoom: 2 }) },
  // Link previews of the page.
  '/social.png': {
    choose: wallCards,
    draw: (cards) =>
      wallPicture(cards, { width: 1200, height: 630, zoom: 1, top: 302, card: 250, left: 622 }),
  },
  '/showcase.png': { choose: readmeCards, draw: readmePicture },
};
