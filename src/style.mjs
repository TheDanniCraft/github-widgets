import { defaultRadius, hasCard, limits } from './style-limits.mjs';
import { themeOptions } from './themes.mjs';

// The look that every widget shares. Widgets get the theme colors, everything else happens here.
export const styleParameters = ['theme', 'accent', 'text', 'background', 'border', 'radius', 'rotate', 'css'];

const PADDING = 16;
// Room for thick borders.
const EDGE = 4;

const color = (value) => (/^[0-9a-f]{6}$/i.test(value || '') ? `#${value}` : '');

function number(value, [min, max]) {
  return /^-?\d{1,3}(\.\d{1,2})?$/.test(value || '')
    ? Math.min(max, Math.max(min, Number(value)))
    : undefined;
}

export function styleOptions(params) {
  const css = params.get('css') || '';
  return {
    ...themeOptions(params),
    background: color(params.get('background')),
    border: color(params.get('border')),
    radius: number(params.get('radius'), limits.radius) ?? defaultRadius,
    rotate: number(params.get('rotate'), limits.rotate) ?? 0,
    css: css.length <= limits.css ? css.trim() : '',
  };
}

// The CSS comes from the public URL. Escaped, it can not leave the style element.
const escapeCss = (css) =>
  css
    .replace(/[^\t\n\r\x20-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;');

// How much smaller the widget has to be, so that it has a fixed size together with its card.
export const cardSpace = (style) => (!style.hasOwnCard && hasCard(style) ? 2 * (PADDING + EDGE) : 0);

// Puts a finished widget on a card. Without own styles, the widget stays exactly as it is.
export function applyStyle(svg, { width, height, isFixed }, style) {
  const { background, border, radius, rotate, css } = style;
  // An own background replaces the gradient of a theme.
  const gradient = !background && style.gradient;
  if (!background && !gradient && !border && !rotate && !css) return svg;
  const withCard = !style.hasOwnCard && hasCard(style);
  const padding = withCard ? PADDING : 0;
  const edge = withCard ? EDGE : 0;
  const card = [width + 2 * padding, height + 2 * padding];
  const angle = (Math.abs(rotate) * Math.PI) / 180;
  const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
  const full = [card[0] * cos + card[1] * sin, card[0] * sin + card[1] * cos].map(
    (size) => (isFixed && !rotate ? size : 2 * Math.ceil(size / 2)) + 2 * edge,
  );
  const [x, y] = [(width - full[0]) / 2, (height - full[1]) / 2];
  const turn = rotate ? ` transform="rotate(${rotate} ${width / 2} ${height / 2})"` : '';
  // Attributes, not CSS, so that every own rule wins.
  const start = [
    css && `<style>${escapeCss(css)}</style>`,
    gradient &&
      `<defs><linearGradient id="card-gradient" x2="1" y2="1">${gradient.map((stop, index) => `<stop offset="${index / (gradient.length - 1)}" stop-color="${stop}"/>`).join('')}</linearGradient></defs>`,
    `<g class="widget"${turn}>`,
    withCard &&
      `<rect class="card" x="${-PADDING}" y="${-PADDING}" width="${card[0]}" height="${card[1]}" rx="${radius}" fill="${background || (gradient ? 'url(#card-gradient)' : 'none')}" stroke="${border || 'none'}" stroke-width="2"/>`,
  ]
    .filter(Boolean)
    .join('');
  return svg
    .replace(/<svg\b[^>]*>/, (tag) => {
      const rest = tag.slice(4, -1).replace(/\s(?:width|height|viewBox)="[^"]*"/g, '');
      return `<svg${rest} width="${full[0]}" height="${full[1]}" viewBox="${x} ${y} ${full[0]} ${full[1]}">${start}`;
    })
    .replace(/<\/svg>\s*$/, '</g></svg>');
}
