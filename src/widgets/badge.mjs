import { letterColor } from '../colors.mjs';
import { readAddress } from '../feeds.mjs';
import { findIcon } from '../icons.mjs';
import { defaultRadius } from '../style-limits.mjs';
import { escapeText, fit, frame, pickChoice, textWidth } from '../svg.mjs';

const content = {
  name: 'content',
  label: 'Your text or a badge from Shields',
  help: 'For example `docs: online`, or the address of any badge on shields.io. Its text stays up to date.',
  type: 'text',
  placeholder: 'docs: online',
  maxLength: 400,
  isRequired: true,
};
const label = {
  name: 'label',
  label: 'Other name on the left',
  help: 'Replaces the name that comes from Shields.',
  type: 'text',
  placeholder: 'version',
  maxLength: 40,
  section: 'Name and link',
};
const link = {
  name: 'link',
  label: 'Where a click leads',
  type: 'text',
  placeholder: 'https://example.com',
  maxLength: 300,
  isLink: true,
  // Only the code needs it, the picture does not.
  staysInCode: true,
  section: 'Name and link',
};
const icon = {
  name: 'icon',
  label: 'Icon',
  help: 'A name from Simple Icons, such as `npm`, or the address of a small picture.',
  type: 'icon',
  placeholder: 'npm',
  maxLength: 300,
};
const layout = {
  name: 'layout',
  label: 'Look',
  choices: [
    { value: 'split', label: 'Two parts' },
    { value: 'filled', label: 'Filled' },
    { value: 'outline', label: 'Outline' },
    { value: 'plain', label: 'Only text' },
  ],
};
const size = {
  name: 'size',
  label: 'Size',
  standard: 'medium',
  choices: [
    { value: 'small', label: 'Small' },
    { value: 'medium', label: 'Medium' },
    { value: 'large', label: 'Large' },
  ],
};
const colors = {
  name: 'colors',
  // Own text has no color on Shields.
  uselessIf: { content: '(?!.*shields\\.io).*' },
  label: 'Color of the value',
  choices: [
    { value: 'theme', label: 'Theme, but red for problems' },
    { value: 'badge', label: 'Like on Shields' },
  ],
};

const sizes = {
  small: { height: 22, font: 11, padding: 8 },
  medium: { height: 28, font: 12.5, padding: 10 },
  large: { height: 36, font: 15, padding: 13 },
};
// Borders need some room, so the picture is a bit larger than the badge.
const EDGE = 1;
const MAX_LETTERS = 60;

// The names that Shields uses for its colors.
const shieldsColors = {
  brightgreen: '#44cc11',
  green: '#97ca00',
  yellow: '#dfb317',
  yellowgreen: '#a4a61d',
  orange: '#fe7d37',
  red: '#e05d44',
  blue: '#007ec6',
  grey: '#555555',
  gray: '#555555',
  lightgrey: '#9f9f9f',
  lightgray: '#9f9f9f',
  success: '#44cc11',
  important: '#fe7d37',
  critical: '#e05d44',
  informational: '#007ec6',
  inactive: '#9f9f9f',
};
const readColor = (color) =>
  shieldsColors[color] ||
  (/^#?(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(color || '') ? `#${color.replace('#', '')}` : '');

// What only changes the look on Shields. The look comes from the theme here.
const looks = [
  'style',
  'color',
  'labelColor',
  'logo',
  'logoColor',
  'logoSize',
  'logoWidth',
  'link',
  'cacheSeconds',
];

// The address of a badge on Shields, also inside of the code from a README.
export function readBadge(text) {
  const value = (text || '').trim().slice(0, 400);
  const address = value.match(/(?:https?:\/\/)?(?:img|raster)\.shields\.io\/[^\s"'<>]+/i)?.[0];
  if (!address) {
    const colon = value.search(/:(?!\/\/)/);
    if (colon < 1) return value ? { value } : undefined;
    return { label: value.slice(0, colon).trim(), value: value.slice(colon + 1).trim() };
  }
  // In Markdown, the address ends with a bracket.
  const url = new URL(
    readAddress(address.replace(/\)(?=\]|$).*$/, '').replaceAll('&amp;', '&')) || 'https://img.shields.io/',
  );
  url.hostname = 'img.shields.io';
  const icon = url.searchParams.get('logo') || '';
  for (const name of looks) url.searchParams.delete(name);
  url.pathname = `${url.pathname.replace(/\.(?:svg|png|json)$/, '')}.json`;
  return { source: url.href, ...(/^[\w .+#-]{1,40}$/.test(icon) && { icon }) };
}

// A name from Simple Icons or a picture from another website.
export async function loadIcon(text, feeds) {
  if (!text) return;
  const known = !/[/:]/.test(text) && (await findIcon(text));
  if (known) return { name: known.name, path: known.path, color: known.color };
  const address = /[/:]/.test(text) && readAddress(text);
  const { image } = (address && (await feeds.icon(address))) || {};
  return image ? { image } : undefined;
}

// An icon in a square. Logos take the color, pictures stay as they are.
export const drawIcon = ({ path, image }, x, y, size, color) =>
  image
    ? `<image class="icon" x="${x}" y="${y}" width="${size}" height="${size}" href="${escapeText(image)}"/>`
    : `<path class="icon" transform="translate(${x} ${y}) scale(${size / 24})" fill="${color}" d="${path}"/>`;

const isProblem = (color) => ['red', 'critical', '#e05d44'].includes(color);

// Without two colors, the name and the value are closer together.
const GAP = 8;

const measure = ({ size, layout, label: ownLabel }, data = {}) => {
  const { height, font, padding } = sizes[size];
  const name = fit(ownLabel || data.label || '', MAX_LETTERS);
  const value = fit(data.value || '', MAX_LETTERS);
  const iconSize = Math.round(font * 1.2);
  const wide = (text) => textWidth(text) * font * 0.61;
  const iconSpace = data.icon ? iconSize + (name || value ? 6 : 0) : 0;
  const inside = layout === 'split' ? padding : GAP / 2;
  const left = name ? padding + iconSpace + wide(name) + (value ? inside : padding) : 0;
  const right = value || !name ? (name ? inside : padding + iconSpace) + wide(value) + padding : 0;
  return {
    name,
    value,
    left: Math.ceil(left),
    right: Math.ceil(right),
    valueAt: EDGE + Math.ceil(left) + (name ? inside : padding + iconSpace),
    iconSize,
    width: Math.ceil(left) + Math.ceil(right) + 2 * EDGE,
    height: height + 2 * EDGE,
  };
};

const load = async ({ options: { badge, icon }, feeds }) => {
  if (!badge) return { value: 'Add a text' };
  const text = badge.source ? await readShields(badge.source, feeds) : badge;
  return { ...text, icon: await loadIcon(icon || badge.icon, feeds) };
};

async function readShields(source, feeds) {
  const { json } = await feeds.json(source);
  if (typeof json?.message !== 'string')
    return { label: 'badge', value: 'not found', color: 'red', isMissing: true };
  return {
    label: String(json.label || '').slice(0, 200),
    value: json.message.slice(0, 200),
    color: typeof json.color === 'string' ? json.color : '',
  };
}

const noCard = { radius: defaultRadius };

export default {
  id: 'badge',
  path: 'badge',
  name: 'Badge',
  category: 'Repository',
  description: 'Shows a badge in your theme, with your own text or from any badge on Shields.',
  note: 'Widgetbee asks Shields only for the text of a badge, so everything that works there works here too. New values appear after a few minutes. Your own icons are loaded from their address and not saved.',
  subject: 'none',
  drawsCard: true,
  creator: { path: '/badges', label: 'Put several badges together' },
  width: 150,
  height: 30,
  size: measure,
  settings: [content, icon, layout, size, colors, label, link],
  options: (params) => ({
    badge: readBadge(params.get('content')),
    icon: (params.get('icon') || '').trim().slice(0, 300),
    label: (params.get('label') || '').trim().slice(0, 40),
    layout: pickChoice(params, layout),
    size: pickChoice(params, size),
    colors: pickChoice(params, colors),
  }),
  classes: ['label-part', 'value-part', 'label', 'value', 'icon'],
  inspect: async ({ options: { badge }, feeds }) => {
    if (!badge?.source) return {};
    const { label, value, isMissing } = await readShields(badge.source, feeds);
    return isMissing
      ? { isProblem: true, message: 'Shields does not know this badge.' }
      : { message: `Found on Shields: ${[label, value].filter(Boolean).join(': ')}` };
  },
  load,
  sample: ({ options }) => (options.badge ? undefined : { label: 'docs', value: 'online' }),
  render: (data, { text, accent, card = noCard, colors, layout, ...options }) => {
    const { name, value, left, right, valueAt, iconSize, width, height } = measure(
      { ...options, layout },
      data,
    );
    const { font, padding } = sizes[options.size];
    const own = readColor(data.color);
    const color = own && (colors === 'badge' || isProblem(data.color)) ? own : accent;
    const inner = height - 2 * EDGE;
    const radius = Math.min(card.radius, inner / 2);
    const isFilled = layout === 'filled';
    const hasBox = layout === 'split' || isFilled;
    const onColor = letterColor(color);
    const nameColor = isFilled ? onColor : text;
    const valueColor = hasBox ? onColor : color;
    const baseline = EDGE + inner / 2 + font * 0.35;
    const box = `x="${EDGE}" y="${EDGE}" width="${left + right}" height="${inner}" rx="${radius}"`;
    const border = card.border || (layout === 'outline' ? color : 'none');
    const word = (kind, content, x, fill, rest = '') =>
      content
        ? `<text class="${kind}" x="${x}" y="${baseline.toFixed(1)}" font-size="${font}" fill="${fill}"${rest}>${escapeText(content)}</text>`
        : '';
    const iconSpace = data.icon ? iconSize + 6 : 0;
    const start = EDGE + padding;
    const parts = {
      split: `<g clip-path="url(#badge)"><rect class="label-part" x="0" y="0" width="${left + EDGE}" height="${height}" fill="${text}" opacity=".16"/><rect class="value-part" x="${left + EDGE}" y="0" width="${right + EDGE}" height="${height}" fill="${color}"/></g>`,
      filled: `<rect class="value-part" ${box} fill="${color}"/>`,
    };
    const defs = card.gradient
      ? `<linearGradient id="badge-ground" x2="1" y2="1">${card.gradient.map((stop, index) => `<stop offset="${index / (card.gradient.length - 1)}" stop-color="${stop}"/>`).join('')}</linearGradient>`
      : '';
    const ground = card.background || (card.gradient ? 'url(#badge-ground)' : 'none');
    return frame(
      { width, height },
      { title: [name, value].filter(Boolean).join(': ') || 'Badge', text },
      `<defs><clipPath id="badge"><rect ${box}/></clipPath>${defs}</defs><rect class="card" ${box} fill="${ground}"/>${parts[layout] || ''}${
        border === 'none' ? '' : `<rect ${box} fill="none" stroke="${border}" stroke-width="1.5"/>`
      }${data.icon ? drawIcon(data.icon, start, EDGE + (inner - iconSize) / 2, iconSize, name ? nameColor : valueColor) : ''}${word('label', name, start + iconSpace, nameColor)}${word('value', value, valueAt, valueColor, ' font-weight="700"')}`,
    );
  },
};
