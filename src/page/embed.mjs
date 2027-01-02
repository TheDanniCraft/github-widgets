// Pure helpers for the page. Tested in test/page.test.mjs.
import { contrast } from '../colors.mjs';
import { defaultRadius, hasCard } from '../style-limits.mjs';

export { contrast };

// Shown until somebody enters a name.
export const placeholder = 'octocat';

// The field that says whom or what a widget is about. Some widgets need none.
export const subjects = {
  user: {
    label: 'Your GitHub username',
    placeholder,
    standIn: 'YOUR-USERNAME',
    read: (text) => text.trim().replace(/^@/, ''),
    isValid: (name) => isUsername(name),
    invalid: 'GitHub usernames only have letters, numbers and single hyphens.',
    missing: 'Enter your username first, it goes into the code.',
  },
  repository: {
    label: 'Your repository',
    placeholder: 'octocat/Hello-World',
    standIn: 'OWNER/REPOSITORY',
    // People also paste the address of the repository.
    read: (text) =>
      text
        .trim()
        .replace(/^(?:https?:\/\/)?(?:www\.)?github\.com\//i, '')
        .split(/[?#]/)[0]
        .split('/')
        .slice(0, 2)
        .join('/')
        .replace(/\.git$/, ''),
    isValid: (name) => {
      const [owner, repository, ...rest] = name.split('/');
      return !rest.length && isUsername(owner) && /^(?!\.{1,2}$)[\w.-]{1,100}$/.test(repository || '');
    },
    invalid: 'Enter it like on GitHub, for example octocat/Hello-World.',
    missing: 'Enter your repository first, it goes into the code.',
  },
  any: {
    label: 'Username, organization or repository',
    placeholder,
    standIn: 'YOUR-USERNAME',
    read: (text) => subjects.repository.read(text.trim().replace(/^@/, '')),
    isValid: (name) => isUsername(name) || subjects.repository.isValid(name),
    invalid: 'Enter it like on GitHub, for example octocat or octocat/Hello-World.',
    missing: 'Enter a name first, it goes into the code.',
  },
};

// The name stays while people look at other widgets. What they enter where both kinds work counts for its kind too.
export const rememberName = (names, subject, text) => ({
  ...names,
  [subject]: text,
  ...(subject === 'any' && { [subjects.any.read(text).includes('/') ? 'repository' : 'user']: text }),
});
export const rememberedName = (names, subject) =>
  names[subject] ?? (subject === 'any' ? names.user : undefined) ?? '';

export const placeholderFor = ({ subject }) => subjects[subject]?.placeholder || '';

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

// Most themes are made for one background and nearly disappear on the other. Own colors count first.
export function isReadable(theme, mode, { text, accent, background } = {}) {
  const ground = background || theme.gradient?.[1] || modes[mode];
  return contrast(text || theme.text, ground) >= 3 && contrast(accent || theme.accent, ground) >= 1.5;
}

// The background that a theme needs to be readable in this mode. Usually none.
export const neededBackground = (theme, mode, own = {}) =>
  own.background || theme.gradient || isReadable(theme, mode, own) ? '' : theme.background || '';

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
export function styleQuery({ background, border, text, accent, radius, rotate, css }, alwaysCard) {
  const colors = Object.entries({ background, border, text, accent })
    .filter(([, value]) => value)
    .map(([name, value]) => [name, value.slice(1)]);
  const rules = css.replace(/\s+/g, ' ').trim();
  return {
    ...Object.fromEntries(colors),
    ...((alwaysCard || hasCard({ background, border, css })) && radius !== defaultRadius && { radius }),
    ...(rotate && { rotate }),
    ...(rules && { css: rules }),
  };
}

const query = (options) => {
  const text = new URLSearchParams(options).toString();
  return text && `?${text}`;
};

// Some settings, such as the link of a badge, are only for the code.
const forPicture = (widget, options) =>
  Object.fromEntries(
    Object.entries(options).filter(
      ([name]) => !widget.settings?.some((setting) => setting.name === name && setting.staysInCode),
    ),
  );

export const previewUrl = (widget, username, options, isLive = false) =>
  `/preview/${widget.id}.svg${query({ ...(username && { username }), ...(widget.hasSample && !isLive && { sample: true }), ...forPicture(widget, options) })}`;

// Where a click on the picture leads. Without a link, GitHub only opens the picture itself.
function linkOf(widget, name, options) {
  if (widget.link && name) return widget.link.replace('{name}', name);
  if (name.includes('/')) return `https://github.com/${name}`;
  const setting = widget.settings?.find(({ isLink }) => isLink);
  const address = setting && options[setting.name];
  if (!address) return '';
  try {
    const url = new URL(/^(?:https?:\/\/|mailto:)/i.test(address) ? address : `https://${address}`);
    // These characters would end the link in the code.
    return url.href.replace(/[()"'<>]/g, (character) => `%${character.charCodeAt(0).toString(16)}`);
  } catch {
    return '';
  }
}

// With options for dark mode, GitHub switches the image together with its own light and dark mode.
// asHtml is for pictures inside of other HTML, where GitHub reads no Markdown.
export function embedCode(widget, username, options, darkOptions, origin, { alt: ownAlt, asHtml } = {}) {
  const path = [widget.path, username].filter(Boolean).join('/');
  const url = (values) => `${origin}/${path}${query(forPicture(widget, values))}`;
  const alt = ownAlt || (username ? `${widget.name} of ${username}` : widget.name);
  const link = linkOf(widget, username, options);
  const image = `![${alt}](${url(options)})`;
  // The same in both modes needs only one image.
  const isSame = JSON.stringify(options) === JSON.stringify(darkOptions);
  if (isSame && !asHtml) return link ? `[${image}](${link})` : image;
  // Ampersands separate the query parameters and have to be escaped in HTML.
  const html = (values) => url(values).replaceAll('&', '&amp;');
  const picture = [
    '<picture>',
    `  <source media="(prefers-color-scheme: dark)" srcset="${html(darkOptions)}" />`,
    `  <img src="${html(options)}" alt="${alt}" />`,
    '</picture>',
  ];
  return (
    link
      ? [`<a href="${link.replaceAll('&', '&amp;')}">`, ...picture.map((line) => `  ${line}`), '</a>']
      : picture
  ).join('\n');
}
