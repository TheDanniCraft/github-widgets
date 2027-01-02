import { escapeText, frame, notice, pickChoice } from '../svg.mjs';
import { streaks } from './contributions.mjs';

const QUERY = `query ($login: String!, $reviews: String!, $merged: String!) {
  user(login: $login) {
    createdAt
    isGitHubStar
    isCampusExpert
    isBountyHunter
    isDeveloperProgramMember
    followers { totalCount }
    repositoryDiscussionComments(onlyAnswers: true) { totalCount }
    repositories(first: 100, ownerAffiliations: OWNER, privacy: PUBLIC, isFork: false, orderBy: { field: STARGAZERS, direction: DESC }) {
      nodes { stargazerCount primaryLanguage { name } }
    }
    repositoriesContributedTo(privacy: PUBLIC, contributionTypes: [COMMIT, PULL_REQUEST]) { totalCount }
    contributionsCollection { contributionCalendar { weeks { contributionDays { contributionCount } } } }
  }
  reviews: search(type: ISSUE, query: $reviews) { issueCount }
  merged: search(type: ISSUE, query: $merged) { issueCount }
}`;
const YEAR = 365.25 * 24 * 60 * 60_000;

const highest = (value, steps) => steps.filter((step) => value >= step).at(-1);

// 24 by 24, drawn as lines.
const icons = {
  cake: '<path d="M4 20h16v-7q0-2-2-2H6q-2 0-2 2zM4 15.5q2 2 4 0t4 0 4 0 4 0M8 11V8M12 11V8M16 11V8M8 5v.01M12 5v.01M16 5v.01"/>',
  star: '<path d="M12 3.5l2.6 5.4 5.900.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z"/>',
  flame:
    '<path d="M12 21c-4 0-6.5-2.7-6.5-6.2C5.5 10.5 10 9 10.5 3c4.5 2 8 6.5 8 11.5 0 3.8-2.5 6.5-6.5 6.5zM12 21c-1.8 0-2.8-1.3-2.8-3 0-2 1.8-2.8 2.8-4.5 1 1.7 2.8 2.5 2.8 4.5 0 1.7-1 3-2.8 3z"/>',
  hands:
    '<path d="M12 20.5C6 16.5 3 13.5 3 9.5 3 6.5 5.2 4.5 7.8 4.5c1.7 0 3.200.9 4.2 2.5 1-1.6 2.5-2.5 4.2-2.5 2.6 0 4.8 2 4.8 5 0 4-3 7-9 11z"/>',
  merge:
    '<circle cx="6.5" cy="5.5" r="2.3"/><circle cx="6.5" cy="18.5" r="2.3"/><circle cx="17.5" cy="13" r="2.3"/><path d="M6.5 7.8v8.4M6.5 8q.5 5 8.7 5"/>',
  eye: '<path d="M2.5 12q3.5-6.5 9.5-6.5t9.5 6.5q-3.5 6.5-9.5 6.5T2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
  code: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14"/>',
  people:
    '<circle cx="9" cy="8" r="3.3"/><path d="M2.5 19.5q0-5.5 6.5-5.5t6.5 5.5M15.5 4.9a3.3 3.3 0 0 1 0 6.2M17.5 14.3q4 .8 4 5.2"/>',
  speech:
    '<path d="M12 4c5 0 9 3.2 9 7.50s-4 7.5-9 7.5q-1.7 0-3.2-.4L4 21l1-4.2q-2-2.2-2-5.300C3 7.2 7 4 12 4zM8.5 11.5l2.5 2.5 4.5-5"/>',
  rocket:
    '<path d="M9 15l-3-3q3-8 13.5-8.5Q19 14 11 17zM6 12H3.5l2.5-4h2.5M11 17v3l4-2.5V15M5 16q-1.5 1-1.5 4.5Q7 20.5 8 19"/><circle cx="14.5" cy="9" r="1.6"/>',
  shield: '<path d="M12 3l7.5 2.5v6q0 6-7.5 9.5-7.5-3.5-7.5-9.5v-6zM8.5 12l2.5 2.5 4.5-5"/>',
  cap: '<path d="M12 5L1.5 10 12 15l10.5-5zM6 12.5v5q6 3.5 12 0v-5M21 10.8V17"/>',
};

// Everything somebody can get, the rarest first. text says why, and nothing means not yet.
const awards = [
  {
    icon: 'star',
    name: 'GitHub Star',
    why: ({ isStar }) => isStar && 'Chosen by GitHub',
  },
  {
    icon: 'cap',
    name: 'Campus Expert',
    why: ({ isExpert }) => isExpert && 'Chosen by GitHub',
  },
  {
    icon: 'shield',
    name: 'Bug hunter',
    why: ({ isHunter }) => isHunter && 'Found a security bug',
  },
  {
    icon: 'cake',
    name: 'Veteran',
    why: ({ years }) => years >= 1 && `${years} ${years === 1 ? 'year' : 'years'} on GitHub`,
  },
  {
    icon: 'rocket',
    name: 'Hit project',
    why: ({ best }) =>
      best >= 50 &&
      `Project with ${highest(best, [50, 100, 500, 1000, 5000, 10_000]).toLocaleString('en-US')}+ stars`,
  },
  {
    icon: 'merge',
    name: 'Merger',
    why: ({ merged }) =>
      merged >= 10 &&
      `${highest(merged, [10, 50, 100, 250, 500, 1000, 5000]).toLocaleString('en-US')}+ merged pull requests`,
  },
  {
    icon: 'flame',
    name: 'On fire',
    why: ({ streak }) => streak >= 7 && `${streak} days in a row`,
  },
  {
    icon: 'eye',
    name: 'Sharp eye',
    why: ({ reviews }) => reviews >= 10 && `${highest(reviews, [10, 50, 100, 250, 500, 1000])}+ reviews`,
  },
  {
    icon: 'hands',
    name: 'Helper',
    why: ({ projects }) => projects >= 3 && `Helped ${projects} projects`,
  },
  {
    icon: 'speech',
    name: 'Solver',
    why: ({ answers }) => answers >= 1 && `${answers} accepted ${answers === 1 ? 'answer' : 'answers'}`,
  },
  {
    icon: 'code',
    name: 'Polyglot',
    why: ({ languages }) => languages >= 4 && `Writes ${languages} languages`,
  },
  {
    icon: 'people',
    name: 'Well known',
    why: ({ followers }) =>
      followers >= 25 &&
      `${highest(followers, [25, 50, 100, 500, 1000, 5000, 10_000]).toLocaleString('en-US')}+ followers`,
  },
];

const layout = {
  name: 'layout',
  label: 'Layout',
  choices: [
    { value: 'names', label: 'With names' },
    { value: 'reasons', label: 'With what they are for' },
    { value: 'icons', label: 'Only the awards' },
  ],
};
const count = {
  name: 'count',
  label: 'Awards',
  help: 'How many to show at most. The rarest come first.',
  standard: '6',
  choices: ['3', '4', '6', '8', '12'].map((value) => ({ value, label: value })),
};

const cells = { names: [80, 86, 6], reasons: [240, 60, 2], icons: [60, 62, 8] };
const measure = ({ layout, count }, data) => {
  const shown = Math.max(1, data?.years === undefined ? count : earned(data, count).length);
  const [width, height, perRow] = cells[layout];
  return {
    // A short message needs its room too.
    width: Math.max(210, Math.min(shown, perRow) * width),
    height: Math.ceil(shown / perRow) * height,
  };
};

export const earned = (data, count) =>
  awards
    .map((award) => ({
      ...award,
      text: award.why(data),
    }))
    .filter(({ text }) => text)
    .slice(0, count);

export default {
  id: 'awards',
  path: 'awards',
  name: 'Awards',
  category: 'Profile',
  description:
    'Small awards for your time on GitHub, a hit project, a long streak and more. You only see what you earned.',
  note: 'There are twelve awards, all from public activity. GitHub Star, Campus Expert and Bug hunter come from GitHub itself. They update regularly, not right away.',
  width: 480,
  height: 86,
  size: measure,
  needsGithub: true,
  settings: [layout, count],
  options: (params) => ({ layout: pickChoice(params, layout), count: Number(pickChoice(params, count)) }),
  classes: ['award', 'medal', 'icon', 'name', 'reason'],
  load: ({ name, github }) => {
    const login = name.toLowerCase();
    const variables = {
      login,
      reviews: `is:pr is:public reviewed-by:${login} -author:${login}`,
      merged: `is:pr is:public is:merged author:${login}`,
    };
    return github(QUERY, variables, ({ user, reviews, merged }) => {
      if (!user) return {};
      const repositories = user.repositories.nodes;
      const days = user.contributionsCollection.contributionCalendar.weeks.flatMap(({ contributionDays }) =>
        contributionDays.map(({ contributionCount }) => ({ count: contributionCount })),
      );
      return {
        years: Math.floor((Date.now() - Date.parse(user.createdAt)) / YEAR),
        isStar: user.isGitHubStar,
        isExpert: user.isCampusExpert,
        isHunter: user.isBountyHunter,
        best: repositories[0]?.stargazerCount || 0,
        languages: new Set(repositories.map(({ primaryLanguage }) => primaryLanguage?.name).filter(Boolean))
          .size,
        projects: user.repositoriesContributedTo.totalCount,
        followers: user.followers.totalCount,
        answers: user.repositoryDiscussionComments.totalCount,
        streak: streaks(days).longest,
        reviews: reviews.issueCount,
        merged: merged.issueCount,
      };
    });
  },
  sample: () => ({
    years: 11,
    isStar: true,
    isExpert: true,
    isHunter: true,
    best: 1284,
    merged: 342,
    streak: 48,
    reviews: 118,
    projects: 18,
    answers: 24,
    languages: 7,
    followers: 573,
  }),
  render: (data, { name, text, accent, ...options }) => {
    const size = measure(options, data);
    if (data.years === undefined) return notice(size, 'GitHub does not know this person', text);
    const shown = earned(data, options.count);
    if (!shown.length) return notice(size, 'The first award comes soon', text);
    const [width, height, perRow] = cells[options.layout];
    return frame(
      size,
      {
        title: `Awards of @${name}`,
        description: shown.map((award) => `${award.name}: ${award.text}`).join(', '),
        text,
      },
      `${shown
        .map(
          (award, index) =>
            `<g class="award" transform="translate(${(index % perRow) * width} ${Math.floor(index / perRow) * height})"><title>${escapeText(`${award.name}: ${award.text}`)}</title>${layouts[options.layout](award, accent)}</g>`,
        )
        .join('')}`,
    );
  },
};

// A medal with twelve soft waves around it.
const WAVES = 12;
const edge = Array.from({ length: WAVES * 2 }, (_, index) => {
  const angle = (Math.PI * index) / WAVES;
  const radius = index % 2 ? 27.5 : 23.5;
  return [radius * Math.sin(angle), -radius * Math.cos(angle)];
});
const between = (a, b) => a.map((value, index) => ((value + b[index]) / 2).toFixed(1)).join(' ');
const shape = `M${between(edge.at(-1), edge[0])}${edge.map((point, index) => `Q${point.map((value) => value.toFixed(1)).join(' ')} ${between(point, edge[(index + 1) % edge.length])}`).join('')}Z`;

// The color comes from the theme, so that they fit to the other widgets.
const medal = ({ icon }, accent, x, y) =>
  `<g class="medal" transform="translate(${x} ${y})"><path d="${shape}" fill="${accent}" fill-opacity=".14"/><g class="icon" transform="translate(-12 -12)" fill="none" stroke="${accent}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[icon]}</g></g>`;

const layouts = {
  icons: (award, accent) => medal(award, accent, 30, 31),
  names: (award, accent) =>
    `${medal(award, accent, 40, 31)}<text class="name" x="40" y="76" font-size="9.5" text-anchor="middle">${award.name}</text>`,
  reasons: (award, accent) =>
    `${medal(award, accent, 30, 30)}<text class="name" x="68" y="27" font-size="12.5" font-weight="700">${award.name}</text><text class="reason" x="68" y="43" font-size="10" opacity=".75">${award.text}</text>`,
};
