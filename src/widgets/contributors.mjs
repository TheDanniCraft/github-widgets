import { escapeText, fit, frame, isShown, notice, number, pickChoice, visibility } from '../svg.mjs';

const QUERY = `query ($owner: String!, $name: String!) {
  repository(owner: $owner, name: $name) { isPrivate }
}`;
const HOUR = 60 * 60_000;
const PER_PAGE = 100;
const WIDTH = 440;
const PER_ROW = 8;

// People with the most commits come first. GitHub lists them that way.
const pickPeople = ([people]) => ({
  // GitHub has no list for huge repositories.
  isHuge: !people,
  people: (people || [])
    .filter(({ login }) => login)
    .map(({ login, type, contributions, avatar_url: avatar }) => ({
      name: login,
      commits: contributions,
      isBot: type === 'Bot' || login.endsWith('[bot]'),
      avatar,
    })),
  // There are more than GitHub lists at once.
  isCut: people?.length === PER_PAGE,
});

const layout = {
  name: 'layout',
  label: 'Layout',
  choices: [
    { value: 'grid', label: 'Pictures' },
    { value: 'list', label: 'With names and commits' },
  ],
};
const count = {
  name: 'count',
  label: 'People',
  help: 'How many to show at most. If there are more, the last place says how many.',
  standard: '16',
  choices: ['8', '16', '24', '32', '40'].map((value) => ({ value, label: value })),
};
const bots = { ...visibility('bots', 'Bots'), standard: 'hide' };

// The last place says how many people are missing, so it takes the place of one of them.
function choose({ count, bots }, { people, isCut }) {
  const all = people.filter(({ isBot }) => bots || !isBot);
  if (all.length <= count && !isCut) return { shown: all, rest: '' };
  const shown = all.slice(0, count - 1);
  const missing = all.length - shown.length;
  return { shown, rest: missing ? (isCut ? `${missing}+` : `+${missing}`) : '' };
}

const measure = (options, data = {}) => {
  const { shown, rest } = data.people ? choose(options, data) : { shown: { length: options.count } };
  const places = Math.max(1, shown.length + (rest ? 1 : 0));
  return {
    width: WIDTH,
    height: options.layout === 'grid' ? Math.ceil(places / PER_ROW) * 56 - 4 : Math.ceil(places / 2) * 48,
  };
};

// The picture of a person, or the first letter of the name.
function avatar({ name, picture }, index, x, y, radius, accent) {
  const circle = `cx="${x}" cy="${y}" r="${radius}"`;
  if (!picture)
    return `<circle class="picture" ${circle} fill="${accent}" opacity=".2"/><text x="${x}" y="${(y + radius * 0.32).toFixed(1)}" font-size="${(radius * 0.9).toFixed(1)}" font-weight="700" text-anchor="middle" fill="${accent}">${escapeText(name.slice(0, 1).toUpperCase())}</text>`;
  return `<clipPath id="person-${index}"><circle ${circle}/></clipPath><image class="picture" x="${x - radius}" y="${y - radius}" width="${radius * 2}" height="${radius * 2}" clip-path="url(#person-${index})" href="${escapeText(picture)}"/>`;
}

const more = (rest, x, y, radius, text) =>
  `<g class="more"><circle cx="${x}" cy="${y}" r="${radius}" fill="${text}" opacity=".12"/><text x="${x}" y="${y + 4}" font-size="12" font-weight="700" text-anchor="middle">${rest}</text></g>`;

const layouts = {
  grid: (shown, rest, { text, accent }) => {
    const place = (index) => [24 + (index % PER_ROW) * 56, 26 + Math.floor(index / PER_ROW) * 56];
    return (
      shown
        .map(
          (person, index) =>
            `<g class="person"><title>${escapeText(person.name)}</title>${avatar(person, index, ...place(index), 23, accent)}</g>`,
        )
        .join('') + (rest && more(rest, ...place(shown.length), 23, text))
    );
  },
  list: (shown, rest, { text, accent }) => {
    const place = (index) => [22 + (index % 2) * 224, 24 + Math.floor(index / 2) * 48];
    return (
      shown
        .map((person, index) => {
          const [x, y] = place(index);
          return `<g class="person">${avatar(person, index, x, y, 18, accent)}<text class="name" x="${x + 28}" y="${y - 2}" font-size="13" font-weight="700">${escapeText(fit(person.name, 21))}</text><text class="commits" x="${x + 28}" y="${y + 14}" font-size="11" opacity=".75">${number(person.commits)} ${person.commits === 1 ? 'commit' : 'commits'}</text></g>`;
        })
        .join('') + (rest && more(rest, ...place(shown.length), 18, text))
    );
  },
};

// Example pictures with a pattern, like GitHub has them for people without a picture.
function pattern(index) {
  const color = ['#8839ef', '#1e66f5', '#179299', '#df8e1d', '#e64553', '#40a02b', '#ea76cb'][index % 7];
  const cells = Array.from({ length: 15 }, (_, cell) => {
    if (((index + 3) * (cell + 7) * 2654435761) % 4294967296 < 2_000_000_000) return '';
    const [column, row] = [cell % 3, Math.floor(cell / 3)];
    return `M${column + 1} ${row + 1}h1v1h-1zM${5 - column} ${row + 1}h1v1h-1z`;
  });
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 7 7" shape-rendering="crispEdges"><path fill="#eceef1" d="M0 0h7v7H0z"/><path fill="${color}" d="${cells.join('')}"/></svg>`)}`;
}

export default {
  id: 'contributors',
  path: 'contributors',
  name: 'Contributors',
  category: 'Projects',
  description: 'Shows the people who contributed to a repository, with their profile pictures.',
  note: 'Works for public repositories. Who has the most commits comes first, and only people with a GitHub account appear. GitHub updates its list every few hours.',
  subject: 'repository',
  width: WIDTH,
  height: 108,
  size: measure,
  needsGithub: true,
  settings: [layout, count, bots],
  options: (params) => ({
    layout: pickChoice(params, layout),
    count: Number(pickChoice(params, count)),
    bots: isShown(params, bots),
  }),
  classes: ['person', 'picture', 'name', 'commits', 'more'],
  load: async ({ name, github, options }) => {
    const [owner, repository] = name.toLowerCase().split('/');
    // The token of a connected account may see private repositories. Everyone can see the widget, so they stay out.
    const isPublic = await github(QUERY, { owner, name: repository }, ({ repository }) =>
      Boolean(repository && !repository.isPrivate),
    );
    if (!isPublic) return {};
    const data = await github.read(
      [`/repos/${owner}/${repository}/contributors?per_page=${PER_PAGE}`],
      pickPeople,
      { freshFor: 6 * HOUR },
    );
    // Only the pictures that are shown.
    const { shown } = choose(options, data);
    const pictures = new Map((await github.avatars(shown)).map(({ name, picture }) => [name, picture]));
    return {
      ...data,
      people: data.people.map((person) => ({ ...person, picture: pictures.get(person.name) })),
    };
  },
  sample: () => ({
    people: [
      'mia,noah,build[bot],lena,emil,yuki,omar,zoe,ravi,ines,theo,nora,finn,aya,luca,sara,ben,chloe,ivan,rosa',
      'kai,elif,jonas,priya,hugo,tara,milo,anna,leo,freya,sami,clara,otto,june,erik,maya,paul,vera,tom,lilly,max,ida',
    ]
      .join()
      .split(',')
      .map((name, index) => ({
        name,
        commits: Math.ceil(420 / (index + 1)),
        isBot: name.endsWith('[bot]'),
        picture: pattern(index),
      })),
    isCut: false,
  }),
  render: (data, { name, text, accent, ...options }) => {
    const size = measure(options, data);
    if (!data.people) return notice(size, 'No public repository with this name', text);
    const { shown, rest } = choose(options, data);
    if (!shown.length)
      return notice(
        size,
        data.isHuge ? 'Too many contributors, GitHub does not list them' : 'No contributors yet',
        text,
      );
    return frame(
      size,
      {
        title: `Contributors of ${name}`,
        description: `${shown.map((person) => person.name).join(', ')}${rest && ` and ${rest.replace('+', '')} more`}`,
        text,
      },
      layouts[options.layout](shown, rest, { text, accent }),
    );
  },
};
