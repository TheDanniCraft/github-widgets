import { standardOf } from './settings.mjs';

// Small helpers for drawing widgets.
export const escapeText = (value) =>
  String(value).replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);

// Everything that is not allowed in XML, for example control characters from a foreign text.
const forbidden = /[^\t\n\r\x20-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu;
const graphemes = new Intl.Segmenter('en');
const isWide =
  /[\u1100-\u115F\u2E80-\uA4CF\uAC00-\uD7A3\uF900-\uFAFF\uFE30-\uFE6F\uFF00-\uFF60]|\p{Emoji_Presentation}|\uFE0F/u;

// The letters of a text with the space they take. Emojis and Chinese characters are as wide as two letters.
export const letters = (value) =>
  Array.from(graphemes.segment(String(value).replace(forbidden, '')), ({ segment }) => ({
    letter: segment,
    width: isWide.test(segment) ? 2 : 1,
  }));
export const textWidth = (value) => letters(value).reduce((sum, { width }) => sum + width, 0);

// Cuts a text that is too long for its place. Every letter of the monospace font is 0.6 times its size wide.
export function fit(value, max) {
  if (textWidth(value) <= max)
    return letters(value)
      .map(({ letter }) => letter)
      .join('');
  let result = '';
  let used = 1;
  for (const { letter, width } of letters(value)) {
    if ((used += width) > max) break;
    result += letter;
  }
  return `${result.trimEnd()}…`;
}

// Breaks a text into lines. What does not fit into the last line is cut off.
export function wrap(value, max, count) {
  const words = String(value).split(/\s+/).filter(Boolean);
  const lines = [];
  while (words.length && lines.length < count) {
    if (lines.length === count - 1) {
      lines.push(fit(words.join(' '), max));
      break;
    }
    let line = words.shift();
    while (words.length && textWidth(`${line} ${words[0]}`) <= max) line += ` ${words.shift()}`;
    lines.push(fit(line, max));
  }
  return lines;
}

// Long numbers get short, for example 534K.
export const short = (value) =>
  value < 10_000
    ? number(value)
    : value.toLocaleString('en-US', { notation: 'compact', maximumFractionDigits: 1 });

export const number = (value) => value.toLocaleString('en-US');

export function frame({ width, height }, { title, description = '', text }, content) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title desc"><title id="title">${escapeText(title)}</title><desc id="desc">${escapeText(description)}</desc><g font-family="ui-monospace,SFMono-Regular,Consolas,monospace" fill="${text}">${content}</g></svg>`;
}

// Shown instead of the widget, for example for a name that does not exist.
export const notice = (size, message, text) =>
  frame(
    size,
    { title: message, text },
    `<text class="label" x="${size.width / 2}" y="${size.height / 2}" font-size="11" text-anchor="middle">${escapeText(message)}</text>`,
  );

const round = (value) => Number(value.toFixed(2));

// A part of a ring. start and share are fractions of the full circle.
export function ringPart(x, y, outer, inner, start, share) {
  const point = (radius, at) => {
    const angle = 2 * Math.PI * at - Math.PI / 2;
    return `${round(x + radius * Math.cos(angle))} ${round(y + radius * Math.sin(angle))}`;
  };
  // An arc can not end where it starts.
  const end = start + Math.min(share, 0.9999);
  const large = end - start > 0.5 ? 1 : 0;
  return `M${point(outer, start)}A${outer} ${outer} 0 ${large} 1 ${point(outer, end)}L${point(inner, end)}A${inner} ${inner} 0 ${large} 0 ${point(inner, start)}Z`;
}

// The value of a select setting. Anything unknown becomes the default.
export const pickChoice = (params, setting) =>
  setting.choices.find(({ value }) => value === params.get(setting.name))?.value ?? standardOf(setting);

// A switch on the page. In the URL it is name=show or name=hide.
// Curves with corners at the values, or rounded ones that go through the same values.
export const curveSetting = (uselessIf) => ({
  name: 'curve',
  label: 'Curve',
  choices: [
    { value: 'straight', label: 'Straight lines' },
    { value: 'smooth', label: 'Smooth' },
  ],
  uselessIf,
});

// points: [[x, y], …] from left to right. Smooth ones never go above or below the values next to them.
export function curve(points, isSmooth) {
  const at = ([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`;
  if (!isSmooth || points.length < 3) return `M${points.map(at).join('L')}`;
  const slopes = points.slice(1).map(([x, y], index) => (y - points[index][1]) / (x - points[index][0]));
  const tangents = points.map((_, index) => {
    const [before, after] = [slopes[index - 1] ?? slopes[index], slopes[index] ?? slopes[index - 1]];
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  });
  return points.slice(1).reduce(
    (path, [x, y], index) => {
      const [lastX, lastY] = points[index];
      const third = (x - lastX) / 3;
      return `${path}C${at([lastX + third, lastY + tangents[index] * third])} ${at([x - third, y - tangents[index + 1] * third])} ${at([x, y])}`;
    },
    `M${at(points[0])}`,
  );
}

export const visibility = (name, label, rules) => ({
  name,
  label,
  type: 'switch',
  choices: [
    { value: 'show', label: 'Show' },
    { value: 'hide', label: 'Hide' },
  ],
  ...rules,
});

export const isShown = (params, setting) => pickChoice(params, setting) === 'show';

// A fixed size, so that several widgets next to each other are equally large. It is the size of the whole
// picture. The server takes off the space for the card before the widget is drawn.
const sizeLimits = { width: [250, 1000], height: [120, 600] };
export const sizeSettings = (uselessIf) =>
  [
    ['width', 'Width', '460'],
    ['height', 'Height', '212'],
  ].map(([name, label, placeholder]) => ({
    name,
    label,
    help: `From ${sizeLimits[name].join(' to ')} pixels. Without it, the content decides.`,
    type: 'text',
    placeholder,
    maxLength: 4,
    section: 'Fixed size',
    uselessIf,
  }));
export const readSize = (params) =>
  Object.fromEntries(
    Object.entries(sizeLimits).flatMap(([name, [min, max]]) => {
      const value = params.get(name)?.trim();
      return /^\d{1,4}$/.test(value) ? [[name, Math.min(max, Math.max(min, Number(value)))]] : [];
    }),
  );

export const paletteSetting = {
  name: 'palette',
  label: 'Own colors, separated by commas',
  help: 'Up to twelve hex colors without `#`. They replace the shades of the accent color.',
  type: 'text',
  placeholder: 'ffcb2e, 74ddd0, ff93c4',
  maxLength: 100,
};

// Up to twelve hex colors. Anything else is left out.
export const readPalette = (params) =>
  (params.get('palette') || '')
    .split(',')
    .map((color) => color.trim().replace(/^#/, ''))
    .filter((color) => /^[0-9a-f]{6}$/i.test(color))
    .slice(0, 12)
    .map((color) => `#${color}`);
