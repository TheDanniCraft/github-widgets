// Pure helpers for the page. Tested in test/page.test.mjs.
import { defaultRadius, hasCard } from '../style-limits.mjs';

// Shown until somebody enters a name.
export const placeholder = 'octocat';

export const isUsername = (name) => /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(name);

// Every word has to appear in the name, the description or the category.
export function findWidgets(widgets, search, category) {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  return widgets.filter((widget) => {
    const text = `${widget.name} ${widget.description} ${widget.category}`.toLowerCase();
    return (!category || widget.category === category) && words.every((word) => text.includes(word));
  });
}

// Backgrounds of a README on GitHub.
export const modes = { light: '#ffffff', dark: '#0d1117' };

const luminance = (hex) => {
  const full = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, '$&$&') : hex;
  const [r, g, b] = [1, 3, 5]
    .map((index) => parseInt(full.slice(index, index + 2), 16) / 255)
    .map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

export function contrast(first, second) {
  const [dark, light] = [luminance(first), luminance(second)].sort((a, b) => a - b);
  return (light + 0.05) / (dark + 0.05);
}

// Text of most themes is made for one background and nearly disappears on the other.
export const isReadable = (theme, mode) => isReadableOn(theme.text, theme.gradient?.[1] || modes[mode]);

export const isReadableOn = (text, background) => contrast(text, background) >= 3;

export const noStyle = {
  background: '',
  border: '',
  text: '',
  accent: '',
  radius: defaultRadius,
  rotate: 0,
  css: '',
};

// Only what differs from the theme goes into the URL.
export function styleQuery({ background, border, text, accent, radius, rotate, css }) {
  const colors = Object.entries({ background, border, text, accent })
    .filter(([, value]) => value)
    .map(([name, value]) => [name, value.slice(1)]);
  const rules = css.replace(/\s+/g, ' ').trim();
  return {
    ...Object.fromEntries(colors),
    ...(hasCard({ background, border, css }) && radius !== defaultRadius && { radius }),
    ...(rotate && { rotate }),
    ...(rules && { css: rules }),
  };
}

// Settings of a widget for the URL. Empty fields and defaults stay out of it.
export const chosenValues = (settings, values) =>
  Object.fromEntries(
    settings
      .map(({ name, choices }) => [name, values[name]?.trim(), choices?.[0].value])
      .filter(([, value, standard]) => value && value !== standard)
      .map(([name, value]) => [name, value]),
  );

const query = (options) => {
  const text = new URLSearchParams(options).toString();
  return text && `?${text}`;
};

export const previewUrl = (widget, username, options) =>
  `/preview/${widget.id}.svg${query({ username, ...(widget.hasSample && { sample: true }), ...options })}`;

// With a dark theme, GitHub switches the image together with its own light and dark mode.
export function embedCode(widget, username, options, darkTheme, origin) {
  const url = (values) => `${origin}/${widget.path}/${username}${query(values)}`;
  const alt = `${widget.name} of ${username}`;
  if (!darkTheme) return `![${alt}](${url(options)})`;
  // Ampersands separate the query parameters and have to be escaped in HTML.
  const html = (values) => url(values).replaceAll('&', '&amp;');
  return [
    '<picture>',
    `  <source media="(prefers-color-scheme: dark)" srcset="${html({ ...options, theme: darkTheme })}" />`,
    `  <img src="${html(options)}" alt="${alt}" />`,
    '</picture>',
  ].join('\n');
}
