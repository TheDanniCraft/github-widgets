import {
  escapeText,
  frame,
  isShown,
  notice,
  paletteSetting,
  pickChoice,
  readPalette,
  ringPart,
  visibility,
} from '../svg.mjs';

// The shared token only reads public repositories, even if it could see more. Connected accounts choose on
// GitHub which private ones count.
const QUERY = `query ($login: String!, $privacy: RepositoryPrivacy) {
  owner: repositoryOwner(login: $login) {
    __typename
    repositories(
      first: 100
      ownerAffiliations: OWNER
      isFork: false
      privacy: $privacy
      orderBy: { field: PUSHED_AT, direction: DESC }
    ) {
      nodes {
        languages(first: 20, orderBy: { field: SIZE, direction: DESC }) {
          edges { size node { name color } }
        }
      }
    }
  }
}`;

const REPOSITORY_QUERY = `query ($owner: String!, $name: String!) {
  repository(owner: $owner, name: $name) {
    isPrivate
    languages(first: 50, orderBy: { field: SIZE, direction: DESC }) {
      edges { size node { name color } }
    }
  }
}`;

// Only names, colors and sizes of languages are kept, never the names of repositories.
const pickOwner = ({ owner }) =>
  owner
    ? { languages: addUp(owner.repositories.nodes), isOrganization: owner.__typename === 'Organization' }
    : {};

// The token of a connected account may see private repositories. Everyone can see the widget, so they stay out.
const pickRepository = ({ repository }) =>
  repository && !repository.isPrivate ? { languages: addUp([repository]) } : {};

function addUp(repositories) {
  const languages = new Map();
  for (const repository of repositories)
    for (const { size, node } of repository.languages.edges) {
      const language = languages.get(node.name) || { ...node, size: 0 };
      languages.set(node.name, { ...language, size: language.size + size });
    }
  return [...languages.values()].sort((a, b) => b.size - a.size);
}

const layout = {
  name: 'layout',
  label: 'Layout',
  choices: [
    { value: 'bar', label: 'One bar with a legend' },
    { value: 'compact', label: 'Compact, top language first' },
    { value: 'ring', label: 'Ring' },
    { value: 'bars', label: 'Bar per language' },
  ],
};
const count = {
  name: 'count',
  label: 'Languages',
  help: 'How many to show. The rest is listed as Other, and `compact` has room for three.',
  standard: '6',
  // The compact layout has room for three.
  choices: ['1', '2', '3', '4', '5', '6'].map((value) => ({
    value,
    label: value,
    ...(value > 3 && { uselessIf: { layout: 'compact' } }),
  })),
};
const colors = {
  name: 'colors',
  label: 'Language colors',
  // Own colors replace both.
  uselessIf: { palette: '.+' },
  choices: [
    { value: 'theme', label: 'From the theme' },
    { value: 'github', label: 'Like on GitHub' },
  ],
};
const legend = visibility('legend', 'Legend');
const percentages = visibility('percent', 'Percentages', { uselessIf: { legend: 'hide' } });
const hide = {
  name: 'hide',
  label: 'Languages to hide',
  help: 'The percentages then count without them.',
  type: 'text',
  placeholder: 'HTML, CSS',
  maxLength: 200,
};

// With a legend there is always room for one more line, because the rest is listed as Other.
const sizes = {
  bar: ({ count, legend }) => ({ width: 440, height: legend ? 38 + Math.ceil((count + 1) / 2) * 22 : 30 }),
  compact: ({ legend }) => ({ width: 210, height: legend ? 144 : 84 }),
  ring: ({ legend }) => ({ width: legend ? 360 : 132, height: 132 }),
  bars: ({ count, legend }) => ({ width: legend ? 400 : 214, height: (legend ? count + 1 : count) * 23 }),
};

export default {
  id: 'languages',
  path: 'languages',
  name: 'Languages',
  subject: 'any',
  category: 'Profile',
  description:
    'Shows the languages of a person, an organization or a single repository, as one bar, a ring or a bar for each.',
  note: 'Enter a name for all its own public repositories, without forks, or OWNER/REPOSITORY for a single one. If you connect your profile or organization, the private ones you choose count too. With more than 100 repositories, the most recently updated ones count. The numbers update regularly, not right away.',
  width: 440,
  height: 126,
  size: (options) => sizes[options.layout](options),
  needsGithub: true,
  settings: [layout, count, legend, percentages, colors, paletteSetting, hide],
  options: (params) => ({
    layout: pickChoice(params, layout),
    count: Number(pickChoice(params, count)),
    legend: isShown(params, legend),
    percent: isShown(params, percentages),
    colors: pickChoice(params, colors),
    palette: readPalette(params),
    hide: (params.get('hide') || '')
      .slice(0, hide.maxLength)
      .toLowerCase()
      .split(',')
      .map((name) => name.trim())
      .filter(Boolean),
  }),
  classes: [
    'heading',
    'name',
    'segment',
    ...[1, 2, 3, 4, 5, 6].map((place) => `segment-${place}`),
    'segment-other',
    'track',
    'dot',
    'language',
    'percent',
  ],
  load: ({ name, github }) => {
    const [owner, repository] = name.toLowerCase().split('/');
    return repository
      ? github(REPOSITORY_QUERY, { owner, name: repository }, pickRepository)
      : github(QUERY, { login: owner, privacy: 'PUBLIC' }, pickOwner, { privacy: null });
  },
  sample: () => ({
    languages: [
      { name: 'TypeScript', color: '#3178c6', size: 46 },
      { name: 'Python', color: '#3572A5', size: 21 },
      { name: 'Rust', color: '#dea584', size: 14 },
      { name: 'CSS', color: '#663399', size: 9 },
      { name: 'HTML', color: '#e34c26', size: 6 },
      { name: 'Shell', color: '#89e051', size: 3 },
      { name: 'Lua', color: '#000080', size: 1 },
    ],
  }),
  render: ({ languages, isOrganization }, { name, text, accent, ...options }) => {
    const { layout, count, colors, palette, hide } = options;
    const size = sizes[layout](options);
    const isRepository = name.includes('/');
    if (!languages)
      return notice(
        size,
        isRepository ? 'No public repository with this name' : 'GitHub does not know this name',
        text,
      );
    const visible = languages.filter((language) => !hide.includes(language.name.toLowerCase()));
    const total = visible.reduce((sum, language) => sum + language.size, 0);
    if (!total) return notice(size, 'No public code yet', text);
    const shown = visible
      .slice(0, layout === 'compact' ? Math.min(count, 3) : count)
      .map((language, index) => ({
        name: language.name,
        share: language.size / total,
        percent: Math.round((language.size / total) * 1000) / 10,
        place: index + 1,
        paint: palette.length
          ? `fill="${palette[index % palette.length]}"`
          : colors === 'theme'
            ? `fill="${accent}" opacity="${[1, 0.8, 0.63, 0.49, 0.37, 0.27][index]}"`
            : `fill="${/^#[0-9a-f]{6}$/i.test(language.color) ? language.color : '#8b949e'}"`,
      }));
    // Taken from the rounded numbers, so that the list adds up to 100%.
    const rest = 100 - shown.reduce((sum, language) => sum + language.percent, 0);
    if (options.legend && visible.length > shown.length && rest >= 0.05)
      shown.push({
        name: 'Other',
        share: 1 - shown.reduce((sum, language) => sum + language.share, 0),
        percent: rest,
        place: 'other',
        paint: `fill="${text}" opacity=".3"`,
      });
    return frame(
      size,
      {
        title: `Languages of ${isRepository ? '' : '@'}${name}`,
        description: shown.map((language) => `${language.name} ${percent(language)}`).join(', '),
        text,
      },
      layouts[layout](shown, text, {
        ...options,
        heading: isRepository ? 'Mostly written in' : isOrganization ? 'Mostly we write' : 'Mostly I write',
      }),
    );
  },
};

const percent = (language) => `${language.percent.toFixed(1)}%`;
const segment = ({ place, paint }) => `class="segment segment-${place}" ${paint}`;

// Long names are squeezed instead of running into the number.
const label = (language, x, y, room, anchor = '') => {
  const squeeze =
    language.name.length * 7.3 > room ? ` textLength="${room}" lengthAdjust="spacingAndGlyphs"` : '';
  return `<text class="language" x="${x}" y="${y}" font-size="12"${squeeze}${anchor}>${escapeText(language.name)}</text>`;
};

const row = (language, x, y, width, options) =>
  `<circle class="dot segment-${language.place}" cx="${x + 5}" cy="${y - 4}" r="5" ${language.paint}/>${label(language, x + 18, y, width - (options.percent ? 70 : 18))}${options.percent ? share(language, x + width, y) : ''}`;

const share = (language, x, y) =>
  `<text class="percent" x="${x}" y="${y}" font-size="12" text-anchor="end" opacity=".75">${percent(language)}</text>`;

const rows = (shown, x, width, options) =>
  options.legend
    ? shown
        .map((language, index) =>
          row(
            language,
            x,
            70 + (index - (shown.length - 1) / 2) * (shown.length > 6 ? 18 : 20),
            width,
            options,
          ),
        )
        .join('')
    : '';

// One bar for all languages. Without a legend, what is not shown stays empty.
function stackedBar(shown, text, { x, y, width, height }) {
  let left = x;
  const parts = shown.map((language) => {
    const part = `<rect ${segment(language)} x="${left.toFixed(2)}" y="${y}" width="${(language.share * width).toFixed(2)}" height="${height}"/>`;
    left += language.share * width;
    return part;
  });
  const box = `x="${x}" y="${y}" width="${width}" height="${height}"`;
  return `<clipPath id="bar"><rect ${box} rx="${height / 2}"/></clipPath><g clip-path="url(#bar)"><rect class="track" ${box} fill="${text}" opacity=".12"/><g class="segments">${parts.join('')}</g></g>`;
}

const layouts = {
  bar: (shown, text, options) =>
    stackedBar(shown, text, { x: 4, y: 8, width: 432, height: 14 }) +
    (options.legend
      ? shown
          .map((language, index) =>
            row(language, 4 + (index % 2) * 226, 48 + Math.floor(index / 2) * 22, 206, options),
          )
          .join('')
      : ''),

  compact: (shown, text, options) => {
    const [{ name }] = shown;
    const size = Math.min(26, 190 / (name.length * 0.61));
    return `<text class="heading" x="10" y="18" font-size="10">${options.heading}</text><text class="name" x="10" y="45" font-size="${size.toFixed(1)}" font-weight="700">${escapeText(name)}</text>${stackedBar(shown, text, { x: 10, y: 60, width: 190, height: 14 })}${
      options.legend
        ? shown
            .map((language, index) =>
              row(language, 10, shown.length > 3 ? 93 + index * 15 : 97 + index * 18, 190, options),
            )
            .join('')
        : ''
    }`;
  },

  ring: (shown, text, options) => {
    let start = 0;
    const parts = shown.map((language) => {
      const part = `<path ${segment(language)} d="${ringPart(66, 66, 56, 36, start, language.share)}"/>`;
      start += language.share;
      return part;
    });
    return `<path class="track" d="${ringPart(66, 66, 56, 36, 0, 1)}" fill="${text}" opacity=".12"/><g class="segments">${parts.join('')}</g>${rows(shown, 146, 206, options)}`;
  },

  bars: (shown, text, options) => {
    const left = options.legend ? 134 : 4;
    const width = options.legend && !options.percent ? 262 : 206;
    const top = (language) => shown.indexOf(language) * 23;
    const box = (language, length) =>
      `x="${left}" y="${4 + top(language)}" width="${length.toFixed(2)}" height="14" rx="7"`;
    const line = (language) => 15 + top(language);
    return `${shown
      .map(
        (language) =>
          `<rect class="track" ${box(language, width)} fill="${text}" opacity=".12"/>${options.legend ? label(language, 122, line(language), 118, ' text-anchor="end"') : ''}${options.legend && options.percent ? share(language, 396, line(language)) : ''}`,
      )
      .join('')}<g class="segments">${shown
      .map(
        (language) => `<rect ${segment(language)} ${box(language, Math.max(14, language.share * width))}/>`,
      )
      .join('')}</g>`;
  },
};
