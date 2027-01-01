// Small helpers for drawing widgets.
export const escapeText = (value) =>
  String(value).replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);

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

export function hexagon(x, y, radius) {
  const corners = Array.from({ length: 6 }, (_, index) => {
    const angle = (Math.PI / 3) * index + Math.PI / 6;
    return `${round(x + radius * Math.cos(angle))} ${round(y + radius * Math.sin(angle))}`;
  });
  return `M${corners.join('L')}Z`;
}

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

// The value of a select setting. Anything unknown becomes the first choice.
export const pickChoice = (params, { name, choices }) =>
  choices.find(({ value }) => value === params.get(name))?.value ?? choices[0].value;

// A switch on the page. In the URL it is name=show or name=hide.
export const visibility = (name, label) => ({
  name,
  label,
  type: 'switch',
  choices: [
    { value: 'show', label: 'Show' },
    { value: 'hide', label: 'Hide' },
  ],
});

export const isShown = (params, setting) => pickChoice(params, setting) === 'show';

export const paletteSetting = {
  name: 'palette',
  label: 'Own colors, separated by commas',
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
