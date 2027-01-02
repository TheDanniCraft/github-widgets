import { escapeText, fit, frame, isShown, notice, pickChoice, short, visibility } from '../svg.mjs';
import { avatar, pattern } from '../people.mjs';

const fields =
  'nameWithOwner description stargazerCount isPrivate pushedAt owner { avatarUrl } primaryLanguage { name color }';
const QUERY = `query ($login: String!) {
  owner: repositoryOwner(login: $login) {
    stars: repositories(first: 10, privacy: PUBLIC, ownerAffiliations: OWNER, isFork: false, orderBy: { field: STARGAZERS, direction: DESC }) { nodes { ${fields} } }
    active: repositories(first: 10, privacy: PUBLIC, ownerAffiliations: OWNER, isFork: false, orderBy: { field: PUSHED_AT, direction: DESC }) { nodes { ${fields} } }
    ... on User {
      helped: repositoriesContributedTo(first: 100, privacy: PUBLIC, includeUserRepositories: false, contributionTypes: [COMMIT, PULL_REQUEST]) { nodes { ${fields} } }
    }
  }
}`;
const MOST = 8;

const pickRepositories = ({ owner }) => {
  if (!owner) return {};
  const pick = (list) =>
    list.nodes
      .filter((repository) => repository && !repository.isPrivate)
      .slice(0, MOST)
      .map(({ nameWithOwner, description, stargazerCount, pushedAt, owner, primaryLanguage }) => ({
        name: nameWithOwner,
        description,
        stars: stargazerCount,
        pushedAt,
        avatar: owner.avatarUrl,
        language: primaryLanguage,
      }));
  // GitHub does not sort these by stars, even when asked to.
  const helped = owner.helped?.nodes.filter(Boolean).sort((a, b) => b.stargazerCount - a.stargazerCount);
  return { stars: pick(owner.stars), active: pick(owner.active), helped: helped && pick({ nodes: helped }) };
};

const source = {
  name: 'source',
  label: 'Which repositories',
  choices: [
    { value: 'stars', label: 'Your own with the most stars' },
    { value: 'active', label: 'Your own with the latest changes' },
    { value: 'helped', label: 'Other projects you helped' },
  ],
};
const layout = {
  name: 'layout',
  label: 'Layout',
  choices: [
    { value: 'list', label: 'With description' },
    { value: 'compact', label: 'Two columns, only names' },
  ],
};
const count = {
  name: 'count',
  label: 'Repositories',
  standard: '4',
  choices: ['2', '4', '6', '8'].map((value) => ({ value, label: value })),
};
// The own repositories would all have the same picture.
const pictures = visibility('pictures', 'Pictures', { uselessIf: { source: 'stars|active' } });

const measure = ({ layout, count }, data) => {
  const shown = Math.max(1, Math.min(count, data?.shown?.length ?? count));
  return { width: 440, height: layout === 'list' ? shown * 54 : Math.ceil(shown / 2) * 46 };
};

export default {
  id: 'repositories',
  path: 'repositories',
  name: 'Repositories',
  category: 'Projects',
  description: 'Lists your best or latest repositories, or the projects of others that you helped.',
  note: 'Only public repositories appear. Projects you helped are those of others where you made commits or opened pull requests, the ones with the most stars first. Organizations only have repositories of their own. The list updates regularly, not right away.',
  width: 440,
  height: 216,
  size: measure,
  needsGithub: true,
  settings: [source, layout, count, pictures],
  options: (params) => ({
    source: pickChoice(params, source),
    layout: pickChoice(params, layout),
    count: Number(pickChoice(params, count)),
    pictures: isShown(params, pictures) && pickChoice(params, source) === 'helped',
  }),
  classes: ['repository', 'picture', 'name', 'description', 'stars', 'language'],
  load: async ({ name, github, options }) => {
    const lists = await github(QUERY, { login: name.toLowerCase() }, pickRepositories);
    const shown = (lists[options.source] || (lists.stars && []))?.slice(0, options.count);
    return { shown: shown && options.pictures ? await github.avatars(shown) : shown };
  },
  sample: ({ name, day, options }) => ({
    shown: examples[options.source]
      .slice(0, options.count)
      .map(([repository, description, stars, language, color], index) => ({
        name: options.source === 'helped' ? repository : `${name.split('/')[0]}/${repository}`,
        description,
        stars,
        pushedAt: new Date(Date.parse(day) - (index + 1) ** 2 * 7 * 60 * 60_000).toISOString(),
        language: { name: language, color },
        picture: pattern(options.source === 'helped' ? index + 2 : 1),
      })),
  }),
  render: ({ shown }, { name, day, text, accent, ...options }) => {
    const size = measure(options, { shown });
    if (!shown) return notice(size, 'GitHub does not know this name', text);
    if (!shown.length) return notice(size, 'No public repositories here yet', text);
    return frame(
      size,
      {
        title: `Repositories of ${name}`,
        description: shown.map((repository) => repository.name).join(', '),
        text,
      },
      shown
        .map((repository, index) =>
          layouts[options.layout](
            {
              ...repository,
              // The own name is clear from the profile.
              title: options.source === 'helped' ? repository.name : repository.name.split('/')[1],
            },
            index,
            { ...options, day, text, accent },
          ),
        )
        .join(''),
    );
  },
};

const star = (x, y, accent) =>
  `<path transform="translate(${x} ${y}) scale(.75)" d="M8 1.5l2 4.2 4.5.6-3.3 3.2.8 4.5-4-2.2-4 2.2.8-4.5L1.5 6.3 6 5.7z" fill="${accent}"/>`;

// How long ago the last change was, in the largest fitting unit.
export function ago(date, today) {
  const days = Math.max(
    0,
    Math.floor((Date.parse(today) + 24 * 60 * 60_000 - Date.parse(date)) / 86_400_000),
  );
  if (days < 1) return 'today';
  const [value, unit] =
    days < 30
      ? [days, 'day']
      : days < 365
        ? [Math.floor(days / 30), 'month']
        : [Math.floor(days / 365), 'year'];
  return `${value} ${unit}${value === 1 ? '' : 's'} ago`;
}

const layouts = {
  list: ({ title, description, stars, pushedAt, language, ...person }, index, options) => {
    const { pictures, source, day, text, accent } = options;
    const y = index * 54;
    const x = pictures ? 50 : 2;
    const fact = source === 'active' ? ago(pushedAt, day) : short(stars);
    const color = /^#[0-9a-f]{6}$/i.test(language?.color || '') ? language.color : text;
    return `<g class="repository" transform="translate(0 ${y})">${pictures ? avatar({ ...person, name: title }, index, 20, 24, 17, accent) : ''}${
      language ? `<circle class="language" cx="${x + 4}" cy="16" r="4" fill="${color}"/>` : ''
    }<text class="name" x="${x + (language ? 15 : 0)}" y="20.5" font-size="13" font-weight="700">${escapeText(fit(title, pictures ? 33 : 38))}</text><text class="description" x="${x}" y="38" font-size="11" opacity=".75">${escapeText(fit(description || 'No description yet', pictures ? 57 : 64))}</text><g class="stars">${source === 'active' ? '' : star(436 - 14 - fact.length * 7.2, 10.5, accent)}<text x="436" y="20.5" font-size="12" text-anchor="end">${fact}</text></g></g>`;
  },
  compact: ({ title, stars, pushedAt, ...person }, index, { pictures, source, day, accent }) => {
    const x = (index % 2) * 224;
    const left = pictures ? 42 : 2;
    return `<g class="repository" transform="translate(${x} ${Math.floor(index / 2) * 46})">${pictures ? avatar({ ...person, name: title }, index, 18, 22, 16, accent) : ''}<text class="name" x="${left}" y="19" font-size="12" font-weight="700">${escapeText(fit(title, pictures ? 23 : 29))}</text><text class="stars" x="${left}" y="35" font-size="10.5" opacity=".75">${source === 'active' ? ago(pushedAt, day) : `${short(stars)} ${stars === 1 ? 'star' : 'stars'}`}</text></g>`;
  },
};

const examples = {
  stars: [
    ['paper-planes', 'Send small files between two browsers', 1284, 'TypeScript', '#3178c6'],
    ['tiny-queue', 'A job queue that fits into one file', 642, 'Go', '#00add8'],
    ['moon-clock', 'Shows the phase of the moon in your terminal', 218, 'Rust', '#dea584'],
    ['dotfiles', 'My setup for a new computer', 47, 'Shell', '#89e051'],
    ['recipes', 'What we cook at home, as plain text', 31, 'Python', '#3572a5'],
    ['garden', 'Notes that grow over time', 18, 'MDX', '#fcb32c'],
    ['synth', 'A small synthesizer for the web', 12, 'JavaScript', '#f1e05a'],
    ['advent', 'Puzzles from December', 5, 'Kotlin', '#a97bff'],
  ],
  helped: [
    ['harbor/compass', 'Maps for people who like to walk', 48_210, 'TypeScript', '#3178c6'],
    ['lanternjs/lantern', 'Light animations for every browser', 21_904, 'JavaScript', '#f1e05a'],
    ['openkettle/kettle', 'Self-hosted newsletters', 8760, 'Ruby', '#701516'],
    ['pebble-db/pebble', 'A database for small devices', 5312, 'Rust', '#dea584'],
    ['quietbits/mute', 'Blocks noisy notifications', 2140, 'Swift', '#f05138'],
    ['oakwood/forms', 'Forms that work without JavaScript', 980, 'PHP', '#4f5d95'],
    ['tinytype/mono', 'A friendly monospace font', 744, 'Python', '#3572a5'],
    ['slowweb/radio', 'Radio for the command line', 402, 'Go', '#00add8'],
  ],
};
examples.active = [3, 0, 5, 1, 6, 2, 4, 7].map((index) => examples.stars[index]);
