import {
  escapeText,
  fit,
  frame,
  isShown,
  notice,
  number,
  pickChoice,
  readSize,
  short,
  sizeSettings,
  visibility,
  wrap,
} from '../svg.mjs';

const DAY = 86_400_000;
const PARTS = 26;
// The most lines of a description.
const LINES = 3;

// The commits of the last year in parts of two weeks, all in one request.
function buildQuery(day, withCommits = true) {
  const end = Date.parse(day) + DAY;
  const time = (part) => new Date(end - (PARTS - part) * 14 * DAY).toISOString();
  const parts = Array.from(
    { length: PARTS },
    (_, part) => `p${part}: history(since: "${time(part)}", until: "${time(part + 1)}") { totalCount }`,
  );
  return `query ($owner: String!, $name: String!) {
    repository(owner: $owner, name: $name) {
      name
      owner { login }
      description
      isPrivate
      isArchived
      stargazerCount
      forkCount
      primaryLanguage { name color }
      issues(states: OPEN) { totalCount }
      pullRequests(states: OPEN) { totalCount }
      latestRelease { tagName }
      ${withCommits ? `defaultBranchRef { target { ... on Commit { ${parts.join(' ')} } } }` : ''}
    }
  }`;
}

// The token of a connected account may see private repositories. Everyone can see the widget, so they stay out.
function pickRepository({ repository }) {
  if (!repository || repository.isPrivate) return {};
  return {
    owner: repository.owner.login,
    title: repository.name,
    description: repository.description || '',
    isArchived: repository.isArchived,
    language: repository.primaryLanguage,
    stars: repository.stargazerCount,
    forks: repository.forkCount,
    issues: repository.issues.totalCount,
    pulls: repository.pullRequests.totalCount,
    release: repository.latestRelease?.tagName,
    commits: Array.from(
      { length: PARTS },
      (_, part) => repository.defaultBranchRef?.target?.[`p${part}`]?.totalCount || 0,
    ),
  };
}

const layout = {
  name: 'layout',
  label: 'Layout',
  choices: [
    { value: 'banner', label: 'Banner for the top of your README' },
    { value: 'card', label: 'Card' },
    { value: 'compact', label: 'Compact' },
  ],
};
const owner = visibility('owner', 'Owner');
const description = visibility('description', 'Description', { uselessIf: { layout: 'compact' } });
const release = visibility('release', 'Newest release', { uselessIf: { layout: 'compact' } });
const activity = visibility('activity', 'Commits of the last year');

// The compact layout has room for three facts, so the later ones only count if earlier ones are hidden.
const full = (...names) => ({
  layout: 'compact',
  zeros: 'show',
  ...Object.fromEntries(names.map((name) => [name, 'show'])),
});
const facts = [
  ['language', 'Language'],
  ['stars', 'Stars'],
  ['forks', 'Forks'],
  ['issues', 'Open issues', full('language', 'stars', 'forks')],
  [
    'pulls',
    'Open pull requests',
    [
      full('language', 'stars', 'forks'),
      full('language', 'stars', 'issues'),
      full('language', 'forks', 'issues'),
      full('stars', 'forks', 'issues'),
    ],
  ],
].map(([name, label, uselessIf]) => visibility(name, label, { uselessIf }));
const zeros = visibility('zeros', 'Numbers that are zero', {
  help: 'Hide them for a new project. Each number appears by itself as soon as there is something to count.',
});
const about = {
  name: 'about',
  label: 'Own description',
  help: 'Replaces the one from GitHub, for example because that one is too long.',
  type: 'text',
  placeholder: 'What it does, in one sentence',
  maxLength: 240,
  uselessIf: [{ layout: 'compact' }, { description: 'hide' }],
};

// The parts below the name. How high they are, and how many letters of the description fit into a line.
const places = {
  card: {
    width: 420,
    start: () => 30,
    description: 8,
    line: 17,
    facts: 26,
    activity: 74,
    bars: 46,
    letters: (width) => Math.floor((width - 8) / 6.6),
  },
  banner: {
    width: 720,
    start: ({ owner, release }) => 72 + (owner || release ? 30 : 0),
    description: 12,
    line: 21,
    facts: 34,
    activity: 104,
    bars: 84,
    letters: (width) => Math.floor((width - 18) / 9),
  },
};

// Repositories without code have no language.
const shownFacts = ({ facts, zeros }, repository) =>
  facts.filter((name) => (name === 'language' ? repository.language : zeros || repository[name]));

// What is shown and how large it gets. Before the repository is known, everything gets its space.
function arrange(options, repository = {}) {
  const facts = repository.title ? shownFacts(options, repository) : options.facts;
  const { activity } = options;
  if (options.layout === 'compact')
    return { ...options, facts, width: activity ? 330 : 250, height: facts.length ? 48 : 28 };
  const place = places[options.layout];
  const width = options.width || place.width;
  const letters = place.letters(width);
  const shown = { ...options, facts, width, letters, extra: 0 };
  const text = options.about || repository.description || '';
  // A short description leaves no gap.
  shown.description = options.description ? wrap(text, letters, LINES).length : 0;
  const count = () =>
    place.start(shown) +
    (shown.description ? place.description + shown.description * place.line : 0) +
    (shown.facts.length ? place.facts : 0) +
    (shown.activity ? place.activity : 0);
  if (!options.height) return { ...shown, height: count() };
  // In a fixed height, the commits get lower first and then the description shorter. The other parts only go
  // if it is still too much.
  const { height } = options;
  const spare = Math.round(place.bars * 0.4);
  const isTooHigh = () => count() - (shown.activity ? spare : 0) > height;
  while (shown.description && isTooHigh()) shown.description--;
  if (isTooHigh()) shown.activity = false;
  if (isTooHigh()) shown.facts = [];
  if (isTooHigh()) shown.owner = shown.release = false;
  // The commits stand at the bottom and take the space that is left.
  return { ...shown, height, extra: height - count() };
}
const measure = (options, repository) => {
  const { width, height } = arrange(options, repository);
  return { width, height };
};

// 16 by 16, drawn as lines.
const icons = {
  repository: '<path d="M13 14.3H4.5Q3 14.3 3 12.8V3.2Q3 1.7 4.5 1.7H13zM3 12.8q0-1.5 1.5-1.5H13M6 4.7h4"/>',
  stars: '<path d="M8 1.5l2 4.2 4.5.6-3.3 3.2.8 4.5-4-2.2-4 2.2.8-4.5L1.5 6.3 6 5.7z"/>',
  forks:
    '<circle cx="4" cy="3" r="1.8"/><circle cx="12" cy="3" r="1.8"/><circle cx="8" cy="13" r="1.8"/><path d="M4 4.8v1.4q0 1.8 1.8 1.8h4.4q1.8 0 1.8-1.8V4.8M8 8v3.2"/>',
  issues: '<circle cx="8" cy="8" r="6.3"/><circle cx="8" cy="8" r=".8"/>',
  pulls:
    '<circle cx="4" cy="3" r="1.8"/><circle cx="4" cy="13" r="1.8"/><circle cx="12" cy="13" r="1.8"/><path d="M4 4.8v6.4M12 11.2V5.5q0-2-2-2H7.5M9.5 1.2L7.2 3.5l2.3 2.3"/>',
};
const icon = (name, x, y, size, color) =>
  `<g class="icon" transform="translate(${x} ${y}) scale(${size / 16})" fill="none" stroke="${color}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</g>`;

// Language, stars and so on in one line. Every part takes the space that its text needs.
function partsOf(repository, { facts, width }, size) {
  const parts = facts.map((name) => {
    const text = name === 'language' ? fit(repository.language.name, 18) : short(repository[name]);
    return { name, text, space: size * 1.5 + text.length * size * 0.6 };
  });
  // In a narrow card, the last ones may not fit.
  while (parts.length && lengthOf(parts, size) > width) parts.pop();
  return parts;
}
const lengthOf = (parts, size) => parts.reduce((sum, { space }) => sum + space + size * 1.3, 4) - size * 1.3;
function line(repository, options, size, top) {
  const { accent } = options;
  const parts = partsOf(repository, options, size);
  const gap = size * 1.3;
  let x = 4;
  return parts
    .map(({ name, text, space }) => {
      const left = x.toFixed(1);
      x += space + gap;
      const mark =
        name === 'language'
          ? `<circle class="dot" cx="${(Number(left) + size * 0.5).toFixed(1)}" cy="${top + size * 0.55}" r="${size * 0.42}" fill="${/^#[\da-f]{3,6}$/i.test(repository.language.color) ? repository.language.color : accent}"/>`
          : icon(name, left, top, size * 1.1, accent);
      return `<g class="fact ${name}">${mark}<text x="${(Number(left) + size * 1.5).toFixed(1)}" y="${top + size * 0.92}" font-size="${size}">${escapeText(text)}</text></g>`;
    })
    .join('');
}

const title = (repository, options, max) => {
  const before = options.owner ? `${fit(repository.owner, Math.floor(max / 2))}/` : '';
  return `<tspan class="owner" font-weight="400" opacity=".75">${escapeText(before)}</tspan><tspan class="name">${escapeText(fit(repository.title, max - before.length))}</tspan>`;
};

// The year as a skyline. Newer commits stand out more.
function skyline(commits, { accent }, x, bottom, width, height) {
  const max = Math.max(1, ...commits);
  const step = width / commits.length;
  return `<g class="activity">${commits
    .map((count, index) => {
      const size = count ? Math.max(4, (count / max) * height) : 2;
      const opacity = count ? 0.35 + (0.65 * index) / (commits.length - 1) : 0.25;
      return `<rect class="bar" x="${(x + index * step + step * 0.12).toFixed(1)}" y="${(bottom - size).toFixed(1)}" width="${(step * 0.76).toFixed(1)}" height="${size.toFixed(1)}" rx="${Math.min(3, step * 0.2, size / 2).toFixed(1)}" fill="${accent}" opacity="${opacity.toFixed(2)}"/>`;
    })
    .join('')}</g>`;
}

const commitText = ({ commits }) => {
  const count = commits.reduce((sum, part) => sum + part, 0);
  return `${number(count)} ${count === 1 ? 'commit' : 'commits'} in the last year`;
};

// The version stands on the right, in a frame.
const tagWidth = (text, size) => text.length * size * 0.6 + size * 1.4;
const tag = (text, right, top, size, accent) => {
  const width = tagWidth(text, size);
  return `<g class="release"><rect x="${(right - width).toFixed(1)}" y="${top}" width="${width.toFixed(1)}" height="${size * 1.8}" rx="${size * 0.9}" fill="${accent}" opacity=".18"/><text x="${(right - width / 2).toFixed(1)}" y="${top + size * 1.25}" font-size="${size}" font-weight="700" text-anchor="middle" fill="${accent}">${escapeText(text)}</text></g>`;
};

const paragraph = (lines, x, top, size, gap) =>
  lines
    .map(
      (text, index) =>
        `<text class="description" x="${x}" y="${top + index * gap}" font-size="${size}" opacity=".85">${escapeText(text)}</text>`,
    )
    .join('');

const layouts = {
  card: (repository, options) => {
    const { width, height, extra, letters } = options;
    const version = options.release && repository.release ? fit(repository.release, 14) : '';
    const archived = repository.isArchived ? ' (archived)' : '';
    const room = width - 30 - (version ? tagWidth(version, 11) + 10 : 0);
    const facts = 36 + (options.description ? 8 + options.description * 17 : 0);
    return [
      icon('repository', 4, 4, 16, options.accent),
      `<text x="28" y="17" font-size="15" font-weight="700">${title(repository, options, Math.floor(room / 9) - archived.length)}<tspan class="archived" font-weight="400" opacity=".75">${archived}</tspan></text>`,
      version && tag(version, width - 2, 2, 11, options.accent),
      options.description &&
        paragraph(wrap(repository.description, letters, options.description), 4, 44, 11, 17),
      line(repository, options, 12, facts),
      options.activity &&
        `<text class="commits" x="4" y="${height - 58 - extra}" font-size="10" opacity=".75">${commitText(repository)}</text>${skyline(repository.commits, options, 2, height - 2, width - 4, places.card.bars + extra)}`,
    ]
      .filter(Boolean)
      .join('');
  },
  compact: (repository, { height, ...options }) =>
    `${icon('repository', 4, 4, 14, options.accent)}<text x="25" y="16" font-size="13" font-weight="700">${title(repository, options, 27)}</text>${line(repository, { ...options, facts: options.facts.slice(0, 3) }, 11, 29)}${options.activity ? skyline(repository.commits, options, 248, height - 4, 78, height - 10) : ''}`,
  banner: (repository, options) => {
    const { width, height, extra, letters } = options;
    const version = options.release && repository.release ? fit(repository.release, 20) : '';
    const name = fit(repository.title, 44);
    const size = Math.min(60, Math.floor((width - 20) / (name.length * 0.6)));
    const top = options.owner || options.release ? 30 : 0;
    const facts = top + 72 + (options.description ? 12 + options.description * 21 : 0);
    const hasRoom =
      lengthOf(partsOf(repository, options, 15), 15) + commitText(repository).length * 7.2 < width - 16;
    return [
      options.owner &&
        `<text class="owner" x="6" y="22" font-size="17" opacity=".75">${escapeText(repository.owner)}</text>`,
      version && tag(version, width - 4, 4, 14, options.accent),
      `<text class="name" x="3" y="${top + 50}" font-size="${size}" font-weight="700">${escapeText(name)}</text>`,
      options.description &&
        paragraph(wrap(repository.description, letters, options.description), 6, top + 84, 15, 21),
      `<g transform="translate(2 0)">${line(repository, options, 15, facts)}</g>`,
      options.activity &&
        `${skyline(repository.commits, options, 2, height - 2, width - 4, places.banner.bars + extra)}${hasRoom ? `<text class="commits" x="${width - 4}" y="${facts + 14}" font-size="12" text-anchor="end" opacity=".75">${commitText(repository)}</text>` : ''}`,
    ]
      .filter(Boolean)
      .join('');
  },
};

export default {
  id: 'repository-card',
  path: 'repo',
  name: 'Repository card',
  category: 'Projects',
  description: 'Shows a repository with its commits of the last year, newest release, stars and more.',
  note: 'Works for public repositories. The description and the numbers come from GitHub and update regularly, not right away.',
  subject: 'repository',
  width: 720,
  height: 294,
  size: measure,
  needsGithub: true,
  settings: [
    layout,
    activity,
    release,
    owner,
    description,
    about,
    ...facts,
    zeros,
    ...sizeSettings({ layout: 'compact' }),
  ],
  options: (params) => ({
    layout: pickChoice(params, layout),
    activity: isShown(params, activity),
    release: isShown(params, release),
    owner: isShown(params, owner),
    description: isShown(params, description),
    // Without characters that are not allowed in the picture.
    about: fit((params.get('about') || '').slice(0, about.maxLength).trim(), Infinity),
    zeros: isShown(params, zeros),
    facts: facts.filter((fact) => isShown(params, fact)).map(({ name }) => name),
    ...(pickChoice(params, layout) !== 'compact' && readSize(params)),
  }),
  classes: [
    'name',
    'owner',
    'archived',
    'description',
    'release',
    'activity',
    'bar',
    'commits',
    'icon',
    'dot',
    'fact',
    ...facts.map(({ name }) => name),
  ],
  load: ({ name, day, github }) => {
    const [owner, repository] = name.toLowerCase().split('/');
    const ask = (withCommits) =>
      github(buildQuery(day, withCommits), { owner, name: repository }, pickRepository);
    // Counting the commits of a huge repository can take GitHub too long.
    return ask(true).catch(() => ask(false));
  },
  sample: ({ name }) => ({
    owner: name.split('/')[0],
    title: name.split('/')[1],
    description: 'A short description of your project. It comes from the top of your repository on GitHub.',
    language: { name: 'TypeScript', color: '#3178c6' },
    stars: 1284,
    forks: 96,
    issues: 12,
    pulls: 0,
    release: 'v2.4.0',
    commits: [3, 6, 4, 9, 14, 8, 5, 2, 0, 3, 7, 12, 18, 11, 9, 6, 8, 15, 22, 17, 12, 9, 14, 19, 26, 21],
  }),
  render: (found, { text, accent, ...options }) => {
    const size = measure(options, found);
    const repository = { ...found, ...(options.about && { description: options.about }) };
    if (!repository.title) return notice(size, 'No public repository with this name', text);
    return frame(
      size,
      {
        title: `${repository.owner}/${repository.title}`,
        description: `${repository.description} Stars: ${number(repository.stars)}, forks: ${number(repository.forks)}`,
        text,
      },
      layouts[options.layout](repository, { ...arrange(options, repository), accent }),
    );
  },
};
