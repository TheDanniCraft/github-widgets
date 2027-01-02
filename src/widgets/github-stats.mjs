import { escapeText, frame, isShown, notice, number, pickChoice, short, visibility } from '../svg.mjs';

// Works for people and organizations. Stars and forks count the 100 repositories with the most stars.
// The shared token only counts public repositories. Connected accounts choose on GitHub which private ones count.
// The app can not see private pull requests and issues.
const QUERY = `query ($login: String!, $privacy: RepositoryPrivacy, $pulls: String!, $issues: String!) {
  owner: repositoryOwner(login: $login) {
    repositories(
      first: 100
      ownerAffiliations: OWNER
      isFork: false
      privacy: $privacy
      orderBy: { field: STARGAZERS, direction: DESC }
    ) {
      totalCount
      nodes { stargazerCount forkCount primaryLanguage { name } }
    }
    ... on User {
      followers { totalCount }
      pullRequests { totalCount }
      issues { totalCount }
      contributionsCollection { totalCommitContributions }
    }
  }
  organizationPulls: search(query: $pulls, type: ISSUE) { issueCount }
  organizationIssues: search(query: $issues, type: ISSUE) { issueCount }
}`;

function pickStats({ owner, organizationPulls, organizationIssues }) {
  if (!owner) return {};
  const repositories = owner.repositories.nodes;
  const sum = (key) => repositories.reduce((total, repository) => total + repository[key], 0);
  const shared = { stars: sum('stargazerCount'), repos: owner.repositories.totalCount };
  if (owner.contributionsCollection)
    return {
      ...shared,
      commits: owner.contributionsCollection.totalCommitContributions,
      pulls: owner.pullRequests.totalCount,
      issues: owner.issues.totalCount,
      followers: owner.followers.totalCount,
    };
  return {
    ...shared,
    isOrganization: true,
    forks: sum('forkCount'),
    pulls: organizationPulls.issueCount,
    issues: organizationIssues.issueCount,
    languages: new Set(repositories.map((repository) => repository.primaryLanguage?.name).filter(Boolean))
      .size,
  };
}

const layout = {
  name: 'layout',
  label: 'Layout',
  choices: [
    { value: 'grid', label: 'Grid' },
    { value: 'list', label: 'List' },
    { value: 'row', label: 'One row' },
  ],
};

// Organizations have no commits and followers of their own, so they show something else there.
const entries = [
  { name: 'stars', label: 'Stars' },
  { name: 'commits', label: 'Commits (1 year)', instead: { name: 'forks', label: 'Forks' } },
  { name: 'pulls', label: 'Pull requests' },
  { name: 'issues', label: 'Issues' },
  { name: 'repos', label: 'Repositories' },
  { name: 'followers', label: 'Followers', instead: { name: 'languages', label: 'Languages' } },
];
const switches = entries.map(({ name, label, instead }) =>
  visibility(name, instead ? `${label}, ${instead.label.toLowerCase()} for organizations` : label, {
    keepsOne: true,
  }),
);

const columns = {
  grid: (count) => (count === 4 ? 2 : Math.min(count, 3)),
  list: () => 1,
  row: (count) => count,
};
const cells = {
  grid: { width: 146, height: 62 },
  list: { width: 260, height: 26 },
  row: { width: 112, height: 62 },
};

function measure({ layout, shown }) {
  const across = columns[layout](shown.length);
  return {
    width: across * cells[layout].width,
    height: Math.ceil(shown.length / across) * cells[layout].height,
  };
}

// 16 by 16, drawn as lines.
const icons = {
  stars: '<path d="M8 1.5l2 4.2 4.5.6-3.3 3.2.8 4.5-4-2.2-4 2.2.8-4.5L1.5 6.3 6 5.7z"/>',
  commits: '<circle cx="8" cy="8" r="3"/><path d="M1 8h4M11 8h4"/>',
  forks:
    '<circle cx="4" cy="3" r="1.8"/><circle cx="12" cy="3" r="1.8"/><circle cx="8" cy="13" r="1.8"/><path d="M4 4.8v1.4q0 1.8 1.8 1.8h4.4q1.8 0 1.8-1.8V4.8M8 8v3.2"/>',
  pulls:
    '<circle cx="4" cy="3" r="1.8"/><circle cx="4" cy="13" r="1.8"/><circle cx="12" cy="13" r="1.8"/><path d="M4 4.8v6.4M12 11.2V5.5q0-2-2-2H7.5M9.5 1.2L7.2 3.5l2.3 2.3"/>',
  issues: '<circle cx="8" cy="8" r="6.3"/><circle cx="8" cy="8" r=".8"/>',
  repos: '<path d="M13 14.3H4.5Q3 14.3 3 12.8V3.2Q3 1.7 4.5 1.7H13zM3 12.8q0-1.5 1.5-1.5H13M6 4.7h4"/>',
  followers:
    '<circle cx="6" cy="5" r="2.8"/><path d="M1 14q0-4.3 5-4.3t5 4.3M11 2.5a2.7 2.7 0 0 1 0 5M12.5 9.9q2.5.8 2.5 4.1"/>',
  languages: '<path d="M5 4L1 8l4 4M11 4l4 4-4 4M9.3 2.5L6.7 13.5"/>',
};
const icon = ({ name }, x, y, accent) =>
  `<g class="icon" transform="translate(${x} ${y})" fill="none" stroke="${accent}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</g>`;

const block = (entry, x, y, accent) =>
  `<g class="entry ${entry.name}">${icon(entry, x + 4, y + 11, accent)}<text class="value" x="${x + 28}" y="${y + 28}" font-size="24" font-weight="700">${short(entry.value)}</text><text class="label" x="${x + 4}" y="${y + 47}" font-size="10.5" opacity=".8">${escapeText(entry.label)}</text></g>`;
const line = (entry, x, y, accent) =>
  `<g class="entry ${entry.name}">${icon(entry, x + 4, y + 5, accent)}<text class="label" x="${x + 30}" y="${y + 17.5}" font-size="12">${escapeText(entry.label)}</text><text class="value" x="${x + 256}" y="${y + 17.5}" font-size="13" font-weight="700" text-anchor="end">${number(entry.value)}</text></g>`;

export default {
  id: 'github-stats',
  path: 'github-stats',
  name: 'GitHub stats',
  category: 'Activity',
  description: 'Shows stars, commits, pull requests and more, for people and organizations.',
  note: 'Counts public repositories, without forks. If you connect your profile or organization, the private ones you choose count too, with their stars and commits. Pull requests and issues are always the public ones. Stars and forks come from the 100 repositories with the most stars, commits from the last year. For organizations, pull requests and issues are those in their repositories. The numbers update regularly, not right away.',
  width: 438,
  height: 124,
  size: measure,
  needsGithub: true,
  settings: [layout, ...switches],
  options: (params) => {
    const shown = entries.filter((entry, index) => isShown(params, switches[index]));
    return { layout: pickChoice(params, layout), shown: shown.length ? shown : entries.slice(0, 1) };
  },
  classes: ['entry', ...Object.keys(icons), 'icon', 'value', 'label'],
  load: ({ name, github }) => {
    const login = name.toLowerCase();
    const variables = {
      login,
      privacy: 'PUBLIC',
      pulls: `org:${login} is:pr is:public`,
      issues: `org:${login} is:issue is:public`,
    };
    return github(QUERY, variables, pickStats, { privacy: null });
  },
  sample: () => ({ stars: 1284, commits: 967, pulls: 342, issues: 128, repos: 46, followers: 573 }),
  render: (stats, { name, text, accent, layout, shown }) => {
    const size = measure({ layout, shown });
    if (stats.stars === undefined) return notice(size, 'GitHub does not know this name', text);
    const list = shown
      .map((entry) => (stats.isOrganization && entry.instead) || entry)
      .map((entry) => ({ ...entry, value: stats[entry.name] }));
    const across = columns[layout](list.length);
    const draw = layout === 'list' ? line : block;
    const { width, height } = cells[layout];
    return frame(
      size,
      {
        title: `GitHub stats of @${name}`,
        description: list.map(({ label, value }) => `${label}: ${number(value)}`).join(', '),
        text,
      },
      list
        .map((entry, index) =>
          draw(entry, (index % across) * width, Math.floor(index / across) * height, accent),
        )
        .join(''),
    );
  },
};
