import {
  escapeText,
  fit,
  frame,
  isShown,
  notice,
  number,
  pickChoice,
  short,
  visibility,
  wrap,
} from '../svg.mjs';

const QUERY = `query ($owner: String!, $name: String!) {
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
  }
}`;

// The token of a connected person may see private repositories. Everyone can see the widget, so they stay out.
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
  };
}

const layout = {
  name: 'layout',
  label: 'Layout',
  choices: [
    { value: 'card', label: 'Card' },
    { value: 'compact', label: 'Compact' },
    { value: 'banner', label: 'Banner for the top of a README' },
  ],
};
const owner = visibility('owner', 'Owner');
const description = visibility('description', 'Description');
const facts = [
  ['language', 'Language'],
  ['stars', 'Stars'],
  ['forks', 'Forks'],
  ['issues', 'Open issues'],
  ['pulls', 'Open pull requests'],
].map(([name, label]) => visibility(name, label));

const sizes = {
  card: ({ description, facts }) => ({
    width: 400,
    height: 28 + (description ? 42 : 0) + (facts.length ? 26 : 0),
  }),
  compact: ({ facts }) => ({ width: 260, height: facts.length ? 48 : 26 }),
  banner: ({ owner, description, facts }) => ({
    width: 640,
    height: 76 + (owner ? 24 : 0) + (description ? 52 : 0) + (facts.length ? 44 : 0),
  }),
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
function line(repository, { facts, accent, width }, size, top, isCentered) {
  const parts = facts
    .filter((name) => name !== 'language' || repository.language)
    .map((name) => {
      const text = name === 'language' ? fit(repository.language.name, 18) : short(repository[name]);
      return { name, text, space: size * 1.5 + text.length * size * 0.6 };
    });
  const gap = size * 1.3;
  const total = parts.reduce((sum, { space }) => sum + space, 0) + gap * Math.max(0, parts.length - 1);
  let x = isCentered ? (width - total) / 2 : 4;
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

const layouts = {
  card: (repository, options) => {
    const archived = repository.isArchived ? ' (archived)' : '';
    const lines = options.description ? wrap(repository.description, 58, 2) : [];
    return `${icon('repository', 4, 4, 16, options.accent)}<text x="28" y="17" font-size="15" font-weight="700">${title(repository, options, 40 - archived.length)}<tspan class="archived" font-weight="400" opacity=".75">${archived}</tspan></text>${lines
      .map(
        (text, index) =>
          `<text class="description" x="4" y="${43 + index * 17}" font-size="11" opacity=".85">${escapeText(text)}</text>`,
      )
      .join('')}${line(repository, options, 12, options.description ? 76 : 34)}`;
  },
  compact: (repository, options) =>
    `${icon('repository', 4, 4, 14, options.accent)}<text x="25" y="16" font-size="13" font-weight="700">${title(repository, options, 29)}</text>${line(repository, { ...options, facts: options.facts.slice(0, 3) }, 11, 29)}`,
  banner: (repository, options) => {
    const size = Math.min(44, Math.floor(600 / (repository.title.length * 0.6)));
    const top = options.owner ? 24 : 0;
    const lines = options.description ? wrap(repository.description, 74, 2) : [];
    return `<g text-anchor="middle">${options.owner ? `<text class="owner" x="320" y="24" font-size="15" opacity=".75">${escapeText(repository.owner)}</text>` : ''}<text class="name" x="320" y="${top + 48}" font-size="${Math.max(16, size)}" font-weight="700">${escapeText(fit(repository.title, 62))}</text>${lines
      .map(
        (text, index) =>
          `<text class="description" x="320" y="${top + 84 + index * 20}" font-size="13.5" opacity=".85">${escapeText(text)}</text>`,
      )
      .join('')}</g>${line(repository, options, 15, top + (options.description ? 128 : 76), true)}`;
  },
};

export default {
  id: 'repository-card',
  path: 'repo',
  name: 'Repository card',
  category: 'Projects',
  description: 'Shows one of your repositories with its description, language, stars and more.',
  note: 'Works for public repositories. The description and the numbers come from GitHub and update regularly, not right away.',
  subject: 'repository',
  width: 400,
  height: 96,
  size: (options) => sizes[options.layout](options),
  needsGithub: true,
  settings: [layout, owner, description, ...facts],
  options: (params) => ({
    layout: pickChoice(params, layout),
    owner: isShown(params, owner),
    description: isShown(params, description),
    facts: facts.filter((fact) => isShown(params, fact)).map(({ name }) => name),
  }),
  classes: [
    'name',
    'owner',
    'archived',
    'description',
    'icon',
    'dot',
    'fact',
    ...facts.map(({ name }) => name),
  ],
  load: ({ name, github }) => {
    const [owner, repository] = name.toLowerCase().split('/');
    return github(QUERY, { owner, name: repository }, pickRepository);
  },
  sample: ({ name }) => ({
    owner: name.split('/')[0],
    title: name.split('/')[1],
    description: 'A short description of your project. It comes from the top of your repository on GitHub.',
    language: { name: 'TypeScript', color: '#3178c6' },
    stars: 1284,
    forks: 96,
    issues: 12,
    pulls: 3,
  }),
  render: (repository, { text, accent, ...options }) => {
    const size = sizes[options.layout](options);
    if (!repository.title) return notice(size, 'No public repository with this name', text);
    return frame(
      size,
      {
        title: `${repository.owner}/${repository.title}`,
        description: `${repository.description} Stars: ${number(repository.stars)}, forks: ${number(repository.forks)}`,
        text,
      },
      layouts[options.layout](repository, { ...options, accent, width: size.width }),
    );
  },
};
