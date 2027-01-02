import { frame, notice, number, pickChoice, short } from '../svg.mjs';

const QUERY = `query ($login: String!, $reviews: String!, $merged: String!) {
  user(login: $login) {
    createdAt
    followers { totalCount }
    issues { totalCount }
    repositories(first: 100, ownerAffiliations: OWNER, privacy: PUBLIC, isFork: false, orderBy: { field: STARGAZERS, direction: DESC }) {
      totalCount
      nodes { stargazerCount }
    }
    repositoriesContributedTo(privacy: PUBLIC, contributionTypes: [COMMIT, PULL_REQUEST]) { totalCount }
  }
  reviews: search(type: ISSUE, query: $reviews) { issueCount }
  merged: search(type: ISSUE, query: $merged) { issueCount }
}`;
const YEAR = 365.25 * 24 * 60 * 60_000;

// What it takes for every rank. The next number is the goal that people see.
const kinds = [
  { name: 'stars', label: 'Stars', levels: [1, 10, 30, 75, 150, 300, 1000, 5000] },
  { name: 'merged', label: 'Pull requests', levels: [1, 10, 25, 50, 100, 250, 500, 1500] },
  { name: 'followers', label: 'Followers', levels: [1, 10, 25, 50, 100, 250, 500, 2000] },
  { name: 'reviews', label: 'Reviews', levels: [1, 5, 15, 30, 60, 100, 250, 1000] },
  { name: 'issues', label: 'Issues', levels: [1, 10, 25, 50, 100, 200, 500, 1000] },
  { name: 'repos', label: 'Repositories', levels: [1, 5, 10, 15, 20, 35, 50, 100] },
  { name: 'projects', label: 'Projects helped', levels: [1, 3, 5, 10, 15, 25, 50, 100] },
  { name: 'years', label: 'Years', levels: [1, 2, 3, 4, 5, 7, 10, 15] },
];
const ranks = ['?', 'C', 'B', 'A', 'AA', 'AAA', 'S', 'SS', 'SSS'];
const metals = { bronze: '#b87333', silver: '#8594a8', gold: '#dd9a12', diamond: '#6f7ff0' };
const metalOf = (level) =>
  level > 7 ? 'diamond' : level > 5 ? 'gold' : level > 2 ? 'silver' : level && 'bronze';

const layout = {
  name: 'layout',
  label: 'Layout',
  choices: [
    { value: 'cups', label: 'Cups' },
    { value: 'goals', label: 'List with the next goals' },
  ],
};
const count = {
  name: 'count',
  label: 'Trophies',
  help: 'The best ones come first.',
  standard: '4',
  choices: ['4', '6', '8'].map((value) => ({ value, label: value })),
};

const measure = ({ layout, count }) =>
  layout === 'goals'
    ? { width: 458, height: count * 34 }
    : { width: count === 6 ? 330 : 440, height: Math.ceil(count / (count === 6 ? 3 : 4)) * 132 - 18 };

export function rank({ levels }, value) {
  const level = levels.filter((needed) => value >= needed).length;
  const [from, next] = [levels[level - 1] || 0, levels[level]];
  return { level, next, progress: next ? (value - from) / (next - from) : 1 };
}

export default {
  id: 'trophies',
  path: 'trophies',
  name: 'Trophies',
  category: 'Profile',
  description: 'Shows what you reached on GitHub as trophies, ranked from C to SSS.',
  note: 'Counts public activity. Stars come from your 100 repositories with the most stars. The ranks go from C over B, A, AA, AAA, S and SS to SSS. The bar shows how far it is to the next one. The numbers update regularly, not right away.',
  width: 440,
  height: 114,
  size: measure,
  needsGithub: true,
  settings: [layout, count],
  options: (params) => ({ layout: pickChoice(params, layout), count: Number(pickChoice(params, count)) }),
  classes: ['trophy', 'cup', 'base', 'rank', 'value', 'label', 'goal', 'track', 'progress'],
  load: ({ name, github }) => {
    const login = name.toLowerCase();
    const variables = {
      login,
      reviews: `is:pr is:public reviewed-by:${login} -author:${login}`,
      merged: `is:pr is:public is:merged author:${login}`,
    };
    return github(QUERY, variables, ({ user, reviews, merged }) =>
      user
        ? {
            stars: user.repositories.nodes.reduce((sum, { stargazerCount }) => sum + stargazerCount, 0),
            merged: merged.issueCount,
            followers: user.followers.totalCount,
            reviews: reviews.issueCount,
            issues: user.issues.totalCount,
            repos: user.repositories.totalCount,
            projects: user.repositoriesContributedTo.totalCount,
            years: Math.floor((Date.now() - Date.parse(user.createdAt)) / YEAR),
          }
        : {},
    );
  },
  sample: () => ({
    stars: 1284,
    merged: 342,
    followers: 573,
    reviews: 1180,
    issues: 128,
    repos: 46,
    projects: 18,
    years: 8,
  }),
  render: (values, { name, text, accent, ...options }) => {
    const size = measure(options);
    if (values.stars === undefined) return notice(size, 'GitHub does not know this person', text);
    const shown = kinds
      .map((kind) => ({ ...kind, value: values[kind.name], ...rank(kind, values[kind.name]) }))
      .sort((a, b) => b.level - a.level || b.progress - a.progress)
      .slice(0, options.count);
    return frame(
      size,
      {
        title: `Trophies of @${name}`,
        description: shown
          .map(({ label, value, level }) => `${ranks[level]} for ${number(value)} ${label}`)
          .join(', '),
        text,
      },
      shown.map((trophy, index) => layouts[options.layout](trophy, index, size, { text, accent })).join(''),
    );
  },
};

// A flat cup, 54 by 49, drawn like the awards: a line with a light tint. From S on it has a star. Without a rank it is
// only a shadow in the text color.
const star = 'M0 9.5l2.1 4.3 4.7.7-3.4 3.3.8 4.7L0 20.3l-4.2 2.2.8-4.7-3.4-3.3 4.7-.7z';
const cup = (level, text) => {
  const color = metals[metalOf(level)] || text;
  return `<g class="cup" fill="none" stroke="${color}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"${level ? '' : ' opacity=".3"'}><path d="M-17 7h-8q0 13 9 16M17 7h8q0 13-9 16M0 34v7"/><path d="M-17 2h34v11q0 21-17 21t-17-21zM-10 47q0-6 6-6h8q6 0 6 6z" fill="${color}" fill-opacity=".16"/>${level > 5 ? `<path d="${star}" fill="${color}" stroke="none"/>` : ''}</g>`;
};

const bar = (x, y, width, progress, text, accent) =>
  `<rect class="track" x="${x}" y="${y}" width="${width}" height="4" rx="2" fill="${text}" opacity=".14"/><rect class="progress" x="${x}" y="${y}" width="${Math.max(4, width * progress).toFixed(1)}" height="4" rx="2" fill="${accent}"/>`;
const goal = ({ next, level }) => (next ? `${ranks[level + 1]} at ${short(next)}` : 'highest rank');

const layouts = {
  cups: (trophy, index, { width }, { text, accent }) => {
    const perRow = Math.round(width / 110);
    return `<g class="trophy ${trophy.name}" transform="translate(${(index % perRow) * 110 + 55} ${Math.floor(index / perRow) * 132})" text-anchor="middle">${cup(trophy.level, text)}<rect class="base" x="-21" y="48" width="42" height="20" rx="4" fill="${text}" fill-opacity=".12"/><text class="rank" y="62.5" font-size="13" font-weight="700">${ranks[trophy.level]}</text><text class="label" y="86" font-size="11">${trophy.label}</text><text class="value" y="101" font-size="10" opacity=".65">${number(trophy.value)}</text>${bar(-30, 109, 60, trophy.progress, text, accent)}</g>`;
  },
  goals: (trophy, index, size, { text, accent }) =>
    `<g class="trophy ${trophy.name}" transform="translate(0 ${index * 34})"><g transform="translate(14 5) scale(.48)">${cup(trophy.level, text)}</g><text class="rank" x="34" y="21" font-size="12" font-weight="700">${ranks[trophy.level]}</text><text class="label" x="68" y="21" font-size="12">${trophy.label}</text><text class="value" x="216" y="21" font-size="13" font-weight="700" text-anchor="end">${number(trophy.value)}</text>${bar(232, 14, 110, trophy.progress, text, accent)}<text class="goal" x="456" y="21" font-size="10" text-anchor="end" opacity=".75">${goal(trophy)}</text></g>`,
};
