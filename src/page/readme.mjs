// A README as a list of blocks. Pure helpers for the creators. Tested in test/readme.test.mjs.
import { embedCode, neededBackground, subjects } from './embed.mjs';
import { chosenValues } from '../settings.mjs';

export const kinds = {
  profile: { label: 'Profile', subject: 'user' },
  project: { label: 'Project', subject: 'repository' },
  organization: { label: 'Organization', subject: 'user' },
};
const standIns = { user: 'YOUR-NAME', repository: 'OWNER/REPOSITORY' };
// The example repository needs releases and checks, otherwise its badges only show what is missing.
const examples = { user: 'octocat', repository: 'TheDanniCraft/widgetbee' };

export const blockTypes = {
  heading: { label: 'Heading', start: { text: 'About me', level: 2 } },
  text: { label: 'Text', start: { text: '' } },
  links: { label: 'Links', start: { text: '', hint: 'Website · Blog · Contact', center: true } },
  badges: { label: 'Badges', start: { items: [] } },
  picture: { label: 'Picture', start: { hint: 'A screenshot or a drawing' } },
  code: { label: 'Code', start: { text: 'npm install', language: 'sh' } },
  line: { label: 'Line', start: {} },
};

export const readName = ({ kind, name }) => subjects[kinds[kind].subject].read(name || '');
export const hasName = (readme) => {
  const name = readName(readme);
  return Boolean(name) && subjects[kinds[readme.kind].subject].isValid(name);
};

// Templates name nobody. Everybody's own name takes the place of these words. Parts with a hint instead of a
// text are gaps: the page shows the hint, but it never gets into the code.
export const fill = (text, name) =>
  (text || '')
    .replaceAll(standIns.repository, name.includes('/') ? name : standIns.repository)
    .replaceAll('PROJECT-NAME', name.split('/')[1] || 'PROJECT-NAME')
    .replaceAll(standIns.user, name.split('/')[0]);

// The name for the code, or an example for the preview.
const nameFor = (readme, isPreview) => {
  const { subject } = kinds[readme.kind];
  return hasName(readme) ? readName(readme) : (isPreview ? examples : standIns)[subject];
};

// A widget about a repository does not know which one in the README of a person. Then its block says so.
export function widgetName({ subject }, block, name) {
  if (subject === 'none') return '';
  const own = block.name && subjects[subject].read(block.name);
  if (own && subjects[subject].isValid(own)) return own;
  if (subject === 'user') return name.split('/')[0];
  return subject === 'any' || name.includes('/') ? name : '';
}
export const needsName = ({ subject }, readme) => subject === 'repository' && readme.kind !== 'project';

export const optionsFor = (values, mode, { themes: picked }, themes) => {
  const background = neededBackground(themes[picked[mode]], mode);
  return { ...values, theme: picked[mode], ...(background && { background: background.slice(1) }) };
};

export const badgeValues = (badge, block, name) => ({
  content: fill(badge.content, name),
  ...Object.fromEntries(
    [
      ['icon', badge.icon],
      ['label', badge.label],
      ['link', fill(badge.link, name)],
      ['layout', block.layout !== 'split' && block.layout],
      ['size', block.size !== 'medium' && block.size],
    ].filter(([, value]) => value),
  ),
});

// The settings of a widget, with the own name in its texts.
export const widgetValues = ({ settings }, { values = {} }, name) =>
  chosenValues(
    settings,
    Object.fromEntries(Object.entries(values).map(([key, value]) => [key, fill(value, name)])),
  );

const attribute = (text) =>
  text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

// Only pictures from the web, and from the own repository.
export const pictureAddress = (src) => {
  const text = (src || '').trim();
  return /^https:\/\/\S+$/i.test(text) || /^(?![a-z]+:|\/\/)[\w./ -]+$/i.test(text) ? text : '';
};

// One link per line: a name and its address.
export const readLinks = (text) =>
  (text || '').split('\n').flatMap((line) => {
    const [, name, address] = line.trim().match(/^(.*?)[\s:]*((?:https?:\/\/|mailto:)\S+)$/i) || [];
    return address ? [{ name: name || address.replace(/^(?:https?:\/\/|mailto:)/i, ''), address }] : [];
  });

const altOf = (badge, name) => {
  const text = fill(badge.label || badge.alt || badge.content, name);
  return /shields\.io/.test(text) ? 'Badge' : text.replace(/[[\]"<>]/g, '').slice(0, 60);
};

const centered = (content, tag = 'p') => `<${tag} align="center">\n${content}\n</${tag}>`;
const indent = (text) => text.replace(/^/gm, '  ');

const write = {
  heading: ({ text, level = 2, center }, { name }) => {
    const title = fill(text, name).trim();
    if (!title) return '';
    return center
      ? `<h${level} align="center">${attribute(title)}</h${level}>`
      : `${'#'.repeat(level)} ${title}`;
  },
  text: ({ text, center }, { name }) => {
    const content = fill(text, name).trim();
    // With empty lines around it, GitHub still reads the text as Markdown.
    return content && center ? `<div align="center">\n\n${content}\n\n</div>` : content;
  },
  code: ({ text, language }, { name }) => {
    const content = fill(text, name).trim();
    // The fence has to be longer than every fence inside.
    const fence = '`'.repeat(Math.max(3, ...(content.match(/`+/g) || []).map(({ length }) => length + 1)));
    return content && `${fence}${language || ''}\n${content}\n${fence}`;
  },
  links: ({ text, center }, { name }) => {
    const links = readLinks(fill(text, name)).map(
      ({ name, address }) => `<a href="${attribute(address)}">${attribute(name)}</a>`,
    );
    const row = links.join(' · ');
    return row && center ? centered(`  ${row}`) : row;
  },
  line: () => '---',
  picture: ({ src, text, center }) => {
    const address = pictureAddress(src);
    const image = address && `<img src="${attribute(address)}" alt="${attribute(text || '')}" />`;
    return image && center ? centered(`  ${image}`) : image;
  },
  badges: (block, { name, picture, widgets }) => {
    const widget = widgets.find(({ id }) => id === 'badge');
    const lines = (block.items || [])
      .filter(({ content }) => content?.trim())
      .map((badge) =>
        picture(widget, '', badgeValues(badge, block, name), altOf(badge, name), block.center).replace(
          /\n\s*/g,
          '',
        ),
      );
    return lines.length && block.center ? centered(indent(lines.join('\n'))) : lines.join('\n');
  },
  widget: (block, { name, picture, widgets }) => {
    const widget = widgets.find(({ id }) => id === block.widget);
    if (!widget) return '';
    const subject = widgetName(widget, block, name) || (widget.subject === 'none' ? '' : standIns.repository);
    const code = picture(widget, subject, widgetValues(widget, block, name), '', block.center);
    return block.center ? centered(indent(code)) : code;
  },
};

// The finished Markdown.
export function readmeCode(readme, { widgets, themes, origin }) {
  const picture = (widget, name, values, alt, asHtml) =>
    embedCode(
      widget,
      name,
      optionsFor(values, 'light', readme, themes),
      optionsFor(values, 'dark', readme, themes),
      origin,
      { alt, asHtml },
    );
  const name = nameFor(readme);
  return `${readme.blocks
    .map((block) => write[block.type]?.(block, { name, picture, widgets }))
    .filter(Boolean)
    .join('\n\n')}\n`;
}

export const previewName = (readme) => nameFor(readme, true);

// --- Badges

// What most projects show, all of it from Shields.
export const projectBadges = [
  ['Checks', 'github/check-runs/OWNER/REPOSITORY/HEAD', 'actions'],
  ['Version', 'github/v/release/OWNER/REPOSITORY?label=version', 'releases'],
  ['License', 'github/license/OWNER/REPOSITORY', 'blob/HEAD/LICENSE'],
  ['Last commit', 'github/last-commit/OWNER/REPOSITORY', 'commits'],
  ['Stars', 'github/stars/OWNER/REPOSITORY', 'stargazers'],
  ['Downloads', 'github/downloads/OWNER/REPOSITORY/total', 'releases'],
].map(([label, path, page]) => ({
  name: label,
  badge: {
    alt: label,
    content: `https://img.shields.io/${path}`,
    link: `https://github.com/OWNER/REPOSITORY/${page}`,
  },
}));

// Badges of other services that Shields has too.
const others = [
  [
    /^https:\/\/github\.com\/([^/]+\/[^/]+)\/(?:actions\/)?workflows\/([^/]+\.ya?ml)\/badge\.svg/,
    'github/actions/workflow/status/$1/$2',
  ],
  [
    /^https:\/\/(?:www\.)?codefactor\.io\/repository\/github\/([^/]+\/[^/]+)\/badge.*/,
    'codefactor/grade/github/$1',
  ],
  [/^https:\/\/badge\.fury\.io\/js\/(.+?)\.svg.*/, 'npm/v/$1'],
  [/^https:\/\/codecov\.io\/(?:gh|github)\/([^/]+\/[^/]+)\/.*badge\.svg.*/, 'codecov/c/github/$1'],
];
function asShields(address) {
  if (/^https?:\/\/(?:img|raster)\.shields\.io\/./.test(address)) return address;
  const found = others.find(([pattern]) => pattern.test(address));
  return found && address.replace(found[0], `https://img.shields.io/${found[1]}`);
}

const decode = (text) => text.replaceAll('&amp;', '&').replaceAll('&quot;', '"');

// All badges in the code of a README, in Markdown or HTML. Other pictures are only counted.
export function readBadges(text) {
  const pattern =
    /\[!\[([^\]]*)\]\(([^)\s]+)[^)]*\)\]\(([^)\s]+)[^)]*\)|!\[([^\]]*)\]\(([^)\s]+)[^)]*\)|<a\s[^>]*href="([^"]+)"[^>]*>\s*(<img\s[^>]*>)|(<img\s[^>]*>)/gi;
  const value = (tag, name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`, 'i'))?.[1] || '';
  const found = [...text.slice(0, 50_000).matchAll(pattern)].map((match) => {
    const tag = match[7] || match[8];
    return {
      alt: decode(tag ? value(tag, 'alt') : match[1] || match[4] || ''),
      picture: decode(tag ? value(tag, 'src') : match[2] || match[5]),
      link: decode(match[3] || match[6] || ''),
    };
  });
  const badges = found
    .map(({ picture, ...badge }) => ({ ...badge, content: asShields(picture) }))
    .filter(({ content }) => content)
    .map(({ content, link, alt }) => ({ content, ...(link && { link }), ...(alt && { alt }) }));
  return { badges, skipped: found.length - badges.length };
}

// --- Templates

const isText = (value, max) => value === undefined || (typeof value === 'string' && value.length <= max);

// What is wrong with a template, or nothing. It comes from people, so everything in it is checked.
export function findProblem(template, { widgets, themes }) {
  const { title, by, kind, themes: picked, blocks } = template || {};
  if (!title || !isText(title, 40)) return 'It needs a title with up to 40 letters.';
  if (!/^[a-z\d][a-z\d-]{0,38}$/i.test(by || '')) return 'It needs your GitHub username in "by".';
  if (!Object.hasOwn(kinds, kind)) return `"kind" has to be one of: ${Object.keys(kinds).join(', ')}.`;
  if (!['light', 'dark'].every((mode) => Object.hasOwn(themes, picked?.[mode] || '')))
    return '"themes" needs a theme for light and one for dark.';
  if (!Array.isArray(blocks) || !blocks.length || blocks.length > 40) return 'It needs 1 to 40 blocks.';
  for (const [index, block] of blocks.entries()) {
    const place = `Block ${index + 1}`;
    if (block.type === 'widget') {
      const widget = widgets.find(({ id }) => id === block.widget);
      if (!widget) return `${place} has an unknown widget.`;
      const names = widget.settings.map((setting) => setting.name);
      const unknown = Object.keys(block.values || {}).find((name) => !names.includes(name));
      if (unknown) return `${place} has an unknown setting: ${unknown}.`;
      if (!Object.values(block.values || {}).every((value) => isText(value, 1500)))
        return `${place} has a setting that is no text.`;
    } else if (!Object.hasOwn(blockTypes, block.type)) return `${place} has an unknown type.`;
    // Pictures of a template would load for everybody who opens it.
    if (block.src) return `${place} has a picture. Leave it empty and describe it in "hint".`;
    if (!isText(block.hint, 200)) return `${place} has a hint that is too long.`;
    if (!isText(block.text, 5000)) return `${place} has a text that is too long.`;
    if (
      block.type === 'badges' &&
      !(block.items || []).every(({ content, link }) => content && isText(content, 400) && isText(link, 300))
    )
      return `${place} has a badge without text.`;
  }
}

const withoutId = (item) => Object.fromEntries(Object.entries(item).filter(([name]) => name !== 'id'));

// Numbers of the page and own pictures stay out of a template.
const forTemplate = ({ src, items, ...block }) => ({
  ...withoutId(block),
  ...(src && { hint: block.hint || 'A screenshot or a drawing' }),
  ...(items && { items: items.map(withoutId) }),
});

// GitHub opens its editor with the file already filled in. Saving it there starts a pull request.
export function submitUrl(readme, repository) {
  const { kind, themes, blocks } = readme;
  const own = readName(readme);
  // The own name becomes the stand-in again, so that the template works for everybody.
  const text = JSON.stringify(
    {
      title: 'My template',
      by: own.split('/')[0] || 'your-username',
      kind,
      themes,
      blocks: blocks.map(forTemplate),
    },
    null,
    2,
  );
  const general = own.includes('/') ? text.replaceAll(own, standIns.repository) : text;
  return `${repository}/new/master/templates?${new URLSearchParams({ filename: `${kind}-my-template.json`, value: `${general}\n` })}`;
}
