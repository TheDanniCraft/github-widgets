import { escapeText, fit, frame, isShown, notice, number, pickChoice, visibility } from '../svg.mjs';
import { avatar, grid, gridHeight, pattern } from '../people.mjs';

// Only people who sponsor in public. includePrivate also keeps them out for the token of a connected account.
// Actor is a person or an organization. Asking for an Organization needs a token with more rights.
const QUERY = `query ($login: String!) {
  owner: repositoryOwner(login: $login) {
    ... on Sponsorable {
      sponsorshipsAsMaintainer(first: 100, activeOnly: true, includePrivate: false, orderBy: { field: CREATED_AT, direction: ASC }) {
        totalCount
        nodes { sponsorEntity { ... on Actor { login avatarUrl } } }
      }
    }
  }
}`;

// Needs a token with read:user, and the token of a connected account may not read it. So it is a request of its
// own, and without the right only the goal is missing.
const GOAL = `query ($login: String!) {
  owner: repositoryOwner(login: $login) {
    ... on Sponsorable { sponsorsListing { activeGoal { title percentComplete } } }
  }
}`;

const pickSponsors = ({ owner }) =>
  owner
    ? {
        all: owner.sponsorshipsAsMaintainer?.totalCount || 0,
        people: (owner.sponsorshipsAsMaintainer?.nodes || [])
          .filter((sponsorship) => sponsorship?.sponsorEntity)
          .map(({ sponsorEntity: { login, avatarUrl } }) => ({ name: login, avatar: avatarUrl })),
      }
    : {};

const pickGoal = ({ owner }) => {
  const goal = owner?.sponsorsListing?.activeGoal;
  return { goal: goal && { title: goal.title, share: goal.percentComplete / 100 } };
};

const layout = {
  name: 'layout',
  label: 'Layout',
  choices: [
    { value: 'grid', label: 'Pictures' },
    { value: 'list', label: 'With names' },
  ],
};
const count = {
  name: 'count',
  label: 'People',
  help: 'How many to show at most. If there are more, the last place says how many.',
  standard: '16',
  choices: ['8', '16', '24', '32', '40'].map((value) => ({ value, label: value })),
};
const goal = visibility('goal', 'Goal');

function choose({ count }, { people, all }) {
  if (all <= count) return { shown: people, rest: '' };
  const shown = people.slice(0, count - 1);
  return { shown, rest: `+${number(all - shown.length)}` };
}

const measure = (options, data = {}) => {
  const { shown, rest } = data.people ? choose(options, data) : { shown: { length: options.count } };
  const places = Math.max(1, shown.length + (rest ? 1 : 0));
  const withGoal = options.goal && (data.people ? data.goal : true);
  return {
    width: 440,
    height:
      (options.layout === 'grid' ? gridHeight(places) : Math.ceil(places / 3) * 40) + (withGoal ? 48 : 0),
  };
};

export default {
  id: 'sponsors',
  path: 'sponsors',
  name: 'Sponsors',
  category: 'Projects',
  description: 'Thanks the people who sponsor you on GitHub, with their pictures and your current goal.',
  note: 'Shows only people who sponsor you in public. Everyone who wants to stay private does not appear and is not counted. A click leads to your page on GitHub Sponsors.',
  link: 'https://github.com/sponsors/{name}',
  width: 440,
  height: 156,
  size: measure,
  needsGithub: true,
  settings: [layout, count, goal],
  options: (params) => ({
    layout: pickChoice(params, layout),
    count: Number(pickChoice(params, count)),
    goal: isShown(params, goal),
  }),
  classes: ['person', 'picture', 'name', 'more', 'goal', 'track', 'progress'],
  load: async ({ name, github, options }) => {
    const login = name.toLowerCase();
    const [data, { goal }] = await Promise.all([
      github(QUERY, { login }, pickSponsors),
      options.goal ? github(GOAL, { login }, pickGoal).catch(() => ({})) : {},
    ]);
    if (!data.people) return {};
    const { shown } = choose(options, data);
    const people = await github.avatars(shown);
    return { ...data, goal, people: [...people, ...data.people.slice(shown.length)] };
  },
  sample: () => ({
    all: 52,
    goal: { title: 'Work on this every Friday', share: 0.68 },
    people:
      'ines,theo,mia,ravi,zoe,noah,yuki,lena,omar,finn,aya,luca,sara,ben,chloe,ivan,rosa,kai,elif,jonas,priya,hugo,tara,milo,anna,leo,freya,sami,clara,otto,june,erik,maya,paul,vera,tom,lilly,max,ida,emil'
        .split(',')
        .map((name, index) => ({ name, picture: pattern(index + 3) })),
  }),
  render: (data, { name, text, accent, ...options }) => {
    const size = measure(options, data);
    if (!data.people) return notice(size, 'GitHub does not know this name', text);
    const { shown, rest } = choose(options, data);
    const withGoal = options.goal && data.goal;
    if (!shown.length && !withGoal) return notice(size, 'Be the first sponsor', text);
    return frame(
      size,
      { title: `Sponsors of ${name}`, description: shown.map((person) => person.name).join(', '), text },
      `${withGoal ? goalBar(data.goal, text, accent) : ''}<g transform="translate(0 ${withGoal ? 48 : 0})">${
        shown.length
          ? layouts[options.layout](shown, rest, { text, accent })
          : '<text class="name" x="2" y="26" font-size="12">Be the first sponsor</text>'
      }</g>`,
    );
  },
};

const goalBar = ({ title, share }, text, accent) =>
  `<g class="goal"><text x="2" y="14" font-size="12" font-weight="700">${escapeText(fit(title, 52))}</text><text x="438" y="14" font-size="12" text-anchor="end">${Math.floor(share * 100)}%</text><rect class="track" x="2" y="23" width="436" height="8" rx="4" fill="${text}" opacity=".14"/><rect class="progress" x="2" y="23" width="${Math.max(8, 436 * Math.min(1, share)).toFixed(1)}" height="8" rx="4" fill="${accent}"/></g>`;

const layouts = {
  grid,
  list: (shown, rest, { accent }) => {
    const place = (index) => [18 + (index % 3) * 148, 20 + Math.floor(index / 3) * 40];
    const line = (index, content, name) => {
      const [x, y] = place(index);
      return `<g class="person">${content(x, y)}<text class="name" x="${x + 24}" y="${y + 4}" font-size="12">${escapeText(fit(name, 15))}</text></g>`;
    };
    return (
      shown
        .map((person, index) => line(index, (x, y) => avatar(person, index, x, y, 15, accent), person.name))
        .join('') + (rest && `<g class="more">${line(shown.length, () => '', `${rest} more`)}</g>`)
    );
  },
};
