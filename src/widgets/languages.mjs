import {
  escapeText,
  frame,
  hexagon,
  isShown,
  notice,
  paletteSetting,
  pickChoice,
  readPalette,
  ringPart,
  visibility,
} from '../svg.mjs';

// privacy: PUBLIC matters if somebody uses a token that can see more.
const QUERY = `query ($login: String!) {
  user(login: $login) {
    repositories(
      first: 100
      ownerAffiliations: OWNER
      isFork: false
      privacy: PUBLIC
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

const layout = {
  name: 'layout',
  label: 'Layout',
  choices: [
    { value: 'bar', label: 'One bar with a legend' },
    { value: 'compact', label: 'Compact, top language first' },
    { value: 'ring', label: 'Ring' },
    { value: 'bars', label: 'Bar per language' },
    { value: 'honeycomb', label: 'Honeycomb' },
  ],
};
const count = {
  name: 'count',
  label: 'Languages',
  choices: ['6', '5', '4', '3', '2', '1'].map((value) => ({ value, label: value })),
};
const colors = {
  name: 'colors',
  label: 'Language colors',
  choices: [
    { value: 'github', label: 'Like on GitHub' },
    { value: 'accent', label: 'Shades of the accent color' },
  ],
};
const legend = visibility('legend', 'Legend');
const percentages = visibility('percent', 'Percentages');
const hide = {
  name: 'hide',
  label: 'Languages to hide',
  type: 'text',
  placeholder: 'HTML, CSS',
  maxLength: 200,
};

const sizes = {
  bar: ({ count, legend }) => ({ width: 440, height: legend ? 38 + Math.ceil(count / 2) * 22 : 30 }),
  compact: ({ legend }) => ({ width: 210, height: legend ? 144 : 84 }),
  ring: ({ legend }) => ({ width: legend ? 360 : 132, height: 132 }),
  bars: ({ count, legend }) => ({ width: legend ? 400 : 214, height: count * 23 }),
  honeycomb: ({ legend }) => ({ width: legend ? 440 : 218, height: 132 }),
};

export default {
  id: 'languages',
  path: 'languages',
  name: 'Languages',
  category: 'Profile',
  description: 'Shows which languages you write, as a bar, a ring or a honeycomb.',
  note: 'Counts the code in your own public repositories, without forks. With more than 100 repositories, the most recently updated ones count. The numbers are up to 15 minutes old.',
  width: 440,
  height: 104,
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
    'track',
    'dot',
    'language',
    'percent',
  ],
  load: ({ name, github }) =>
    github(QUERY, { login: name.toLowerCase() }, ({ user }) => {
      if (!user) return {};
      const languages = new Map();
      for (const repository of user.repositories.nodes)
        for (const { size, node } of repository.languages.edges) {
          const language = languages.get(node.name) || { ...node, size: 0 };
          languages.set(node.name, { ...language, size: language.size + size });
        }
      return { languages: [...languages.values()].sort((a, b) => b.size - a.size) };
    }),
  sample: () => ({
    languages: [
      { name: 'TypeScript', color: '#3178c6', size: 46 },
      { name: 'Python', color: '#3572A5', size: 21 },
      { name: 'Rust', color: '#dea584', size: 14 },
      { name: 'CSS', color: '#663399', size: 9 },
      { name: 'HTML', color: '#e34c26', size: 6 },
      { name: 'Shell', color: '#89e051', size: 4 },
    ],
  }),
  render: ({ languages }, { name, text, accent, ...options }) => {
    const { layout, count, colors, palette, hide } = options;
    const size = sizes[layout](options);
    if (!languages) return notice(size, 'GitHub does not know this name', text);
    const visible = languages.filter((language) => !hide.includes(language.name.toLowerCase()));
    const total = visible.reduce((sum, language) => sum + language.size, 0);
    if (!total) return notice(size, 'No public code yet', text);
    const shown = visible.slice(0, count).map((language, index) => ({
      name: language.name,
      share: language.size / total,
      place: index + 1,
      paint: palette.length
        ? `fill="${palette[index % palette.length]}"`
        : colors === 'accent'
          ? `fill="${accent}" opacity="${[1, 0.75, 0.55, 0.4, 0.28, 0.18][index]}"`
          : `fill="${/^#[0-9a-f]{6}$/i.test(language.color) ? language.color : '#8b949e'}"`,
    }));
    return frame(
      size,
      {
        title: `Languages of @${name}`,
        description: shown.map((language) => `${language.name} ${percent(language)}`).join(', '),
        text,
      },
      layouts[layout](shown, text, options),
    );
  },
};

const percent = ({ share }) => `${(share * 100).toFixed(1)}%`;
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
          row(language, x, 70 + (index - (shown.length - 1) / 2) * 20, width, options),
        )
        .join('')
    : '';

// One bar for all languages. What is not shown stays empty.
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
    return `<text class="heading" x="10" y="18" font-size="10">Mostly I write</text><text class="name" x="10" y="45" font-size="${size.toFixed(1)}" font-weight="700">${escapeText(name)}</text>${stackedBar(shown, text, { x: 10, y: 60, width: 190, height: 14 })}${
      options.legend
        ? shown
            .slice(0, 3)
            .map((language, index) => row(language, 10, 97 + index * 18, 190, options))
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
    const box = (language, length) =>
      `x="${left}" y="${4 + (language.place - 1) * 23}" width="${length.toFixed(2)}" height="14" rx="7"`;
    const line = (language) => 15 + (language.place - 1) * 23;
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

  honeycomb: (shown, text, options) => {
    const cells = 50;
    // Everybody gets a cell. If that is too many, the biggest language gives some away.
    const counts = shown.map((language) => Math.max(1, Math.round(language.share * cells)));
    counts[0] -= Math.max(0, counts.reduce((sum, value) => sum + value, 0) - cells);
    const owners = counts.flatMap((value, index) => Array(value).fill(shown[index]));
    const paths = Array.from({ length: cells }, (_, index) => {
      const line = index % 5;
      const shape = `d="${hexagon(14 + Math.floor(index / 5) * 20 + (line % 2) * 10, 31 + line * 17.4, 10)}"`;
      return owners[index]
        ? `<path ${segment(owners[index])} ${shape}/>`
        : `<path class="track" fill="${text}" opacity=".12" ${shape}/>`;
    });
    return `<g class="segments">${paths.join('')}</g>${rows(shown, 230, 206, options)}`;
  },
};
