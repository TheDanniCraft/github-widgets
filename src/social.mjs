import { readFileSync } from 'node:fs';
import { initWasm, Resvg } from '@resvg/resvg-wasm';
import { escapeText, wrap } from './svg.mjs';

// The pictures that chats and social networks show for a link. They need PNG, so the widget is drawn as SVG
// like everywhere else and then turned into pixels. New widgets get theirs without any extra work.
const card = { x: 72, y: 276, width: 1056, height: 290 };
const PADDING = 36;

const read = (path) => readFileSync(new URL(path, import.meta.url));
const logo = read('logo.svg').toString('base64');

let engine;
const start = () =>
  (engine ??= initWasm(read(import.meta.resolve('@resvg/resvg-wasm/index_bg.wasm'))).then(() => ({
    fontBuffers: ['gabarito', 'figtree', 'mono', 'mono-bold'].map((name) => read(`fonts/${name}.ttf`)),
  })));

// Draws the widget itself into the picture. Nothing moves there, so it looks like for people who turned off animations.
function place(widget) {
  const [, , width, height] = widget
    .match(/viewBox="([^"]*)"/)[1]
    .split(/[\s,]+/)
    .map(Number);
  const scale = Math.min((card.width - 2 * PADDING) / width, (card.height - 2 * PADDING) / height);
  const x = card.x + (card.width - width * scale) / 2;
  const y = card.y + (card.height - height * scale) / 2;
  return widget
    .replace(/font-family="[^"]*monospace"/g, 'font-family="JetBrains Mono"')
    .replace(/@media \(prefers-reduced-motion:\s*reduce\)\s*\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g, '$1')
    .replace(/<svg\b[^>]*>/, (tag) => {
      const rest = tag.slice(0, -1).replace(/\s(?:width|height|x|y)="[^"]*"/g, '');
      return `${rest} x="${x}" y="${y}" width="${width * scale}" height="${height * scale}">`;
    });
}

export async function socialPicture({ name, description, widget }) {
  const font = await start();
  const text = (value, x, y, size, family = 'Figtree', rules = 'font-weight="500"') =>
    `<text x="${x}" y="${y}" font-family="${family}" font-size="${size}" ${rules} fill="#241a02">${escapeText(value)}</text>`;
  // Two lines of about the same length look better than one word on its own.
  const length = description.length > 84 ? Math.min(84, description.length / 2 + 8) : 84;
  const title = 'font-weight="800" letter-spacing="-2"';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#ffc21a"/><image x="72" y="42" width="48" height="46" href="data:image/svg+xml;base64,${logo}"/>${[
    text('Widgetbee', 134, 78, 34, 'Gabarito', 'font-weight="800"'),
    text(name, 70, 172, Math.min(84, 1800 / name.length), 'Gabarito', title),
    ...wrap(description, length, 2).map((line, index) => text(line, 74, 216 + index * 32, 25)),
  ].join(
    '',
  )}<rect x="${card.x}" y="${card.y}" width="${card.width}" height="${card.height}" rx="28" fill="#fff"/>${place(widget)}</svg>`;
  const resvg = new Resvg(svg, { font });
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
