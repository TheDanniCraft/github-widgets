import { escapeText, fit, frame, isShown, notice, pickChoice, ringPart, visibility } from '../svg.mjs';

const QUERY = `query ($owner: String!, $name: String!) {
  repository(owner: $owner, name: $name) {
    isPrivate
    milestones(first: 20, states: OPEN, orderBy: { field: DUE_DATE, direction: ASC }) {
      nodes {
        title
        dueOn
        issues { totalCount }
        pullRequests { totalCount }
        closedIssues: issues(states: CLOSED) { totalCount }
        closedPulls: pullRequests(states: [CLOSED, MERGED]) { totalCount }
      }
    }
  }
}`;

const pickMilestones = ({ repository }) =>
  repository && !repository.isPrivate
    ? {
        milestones: repository.milestones.nodes
          .map(({ title, dueOn, issues, pullRequests, closedIssues, closedPulls }) => ({
            title,
            due: dueOn?.slice(0, 10),
            done: closedIssues.totalCount + closedPulls.totalCount,
            all: issues.totalCount + pullRequests.totalCount,
          }))
          // What has a date comes first.
          .sort((a, b) => (a.due || '9').localeCompare(b.due || '9')),
      }
    : {};

const layout = {
  name: 'layout',
  label: 'Layout',
  choices: [
    { value: 'bars', label: 'Bars' },
    { value: 'rings', label: 'Rings' },
  ],
};
const count = {
  name: 'count',
  label: 'Milestones',
  help: 'What is due first comes first.',
  standard: '3',
  choices: ['1', '2', '3', '4', '5', '6'].map((value) => ({ value, label: value })),
};
const dates = visibility('dates', 'Dates');

const measure = ({ layout, count }, data) => {
  const shown = Math.max(1, Math.min(count, data?.milestones?.length ?? count));
  return { width: 440, height: layout === 'bars' ? shown * 52 : Math.ceil(shown / 2) * 74 };
};

export default {
  id: 'roadmap',
  path: 'roadmap',
  name: 'Roadmap',
  category: 'Projects',
  description: 'Shows the open milestones of a repository and how much of each is done.',
  note: 'Add milestones on GitHub, under Issues and then Milestones, and put issues or pull requests into them. Every closed one moves the bar. Works for public repositories.',
  subject: 'repository',
  width: 440,
  height: 156,
  size: measure,
  needsGithub: true,
  settings: [layout, count, dates],
  options: (params) => ({
    layout: pickChoice(params, layout),
    count: Number(pickChoice(params, count)),
    dates: isShown(params, dates),
  }),
  classes: ['milestone', 'name', 'date', 'percent', 'track', 'progress'],
  load: ({ name, github }) => {
    const [owner, repository] = name.toLowerCase().split('/');
    return github(QUERY, { owner, name: repository }, pickMilestones);
  },
  sample: ({ day }) => ({
    milestones: [
      ['Faster start', 9, 11, 12],
      ['Dark mode everywhere', 7, 14, 33],
      ['Version 2.0', 6, 29, 88],
      ['Plugins', 2, 18, 140],
      ['Mobile app', 1, 24, 210],
      ['Translations', 0, 9],
    ].map(([title, done, all, days]) => ({
      title,
      done,
      all,
      due: days && new Date(Date.parse(day) + days * 86_400_000).toISOString().slice(0, 10),
    })),
  }),
  render: ({ milestones }, { name, day, text, accent, ...options }) => {
    const size = measure(options, { milestones });
    if (!milestones) return notice(size, 'No public repository with this name', text);
    if (!milestones.length) return notice(size, 'No open milestones yet', text);
    const shown = milestones
      .slice(0, options.count)
      .map((milestone) => ({ ...milestone, share: milestone.all ? milestone.done / milestone.all : 0 }));
    return frame(
      size,
      {
        title: `Roadmap of ${name}`,
        description: shown.map(({ title, share }) => `${title}: ${percent(share)}`).join(', '),
        text,
      },
      shown
        .map((milestone, index) =>
          layouts[options.layout](milestone, index, { ...options, day, text, accent }),
        )
        .join(''),
    );
  },
};

// Nothing is 100% before everything is done.
const percent = (share) => `${Math.floor(share * 100)}%`;

const dateOf = ({ due, done, all }, { dates, day }) => {
  const progress = `${done} of ${all} done`;
  if (!dates || !due) return progress;
  const date = new Date(due).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(due.slice(0, 4) !== day.slice(0, 4) && { year: 'numeric' }),
    timeZone: 'UTC',
  });
  return `${progress}, due ${date}`;
};

const layouts = {
  bars: (milestone, index, options) => {
    const { text, accent } = options;
    return `<g class="milestone" transform="translate(0 ${index * 52})"><text class="name" x="2" y="17" font-size="13" font-weight="700">${escapeText(fit(milestone.title, 27))}</text><text class="date" x="438" y="17" font-size="10.5" text-anchor="end" opacity=".75">${dateOf(milestone, options)}</text><rect class="track" x="2" y="27" width="392" height="9" rx="4.5" fill="${text}" opacity=".14"/>${
      milestone.share
        ? `<rect class="progress" x="2" y="27" width="${Math.max(9, 392 * milestone.share).toFixed(1)}" height="9" rx="4.5" fill="${accent}"/>`
        : ''
    }<text class="percent" x="438" y="36" font-size="11" font-weight="700" text-anchor="end">${percent(milestone.share)}</text></g>`;
  },
  rings: (milestone, index, options) => {
    const { text, accent } = options;
    const [first, ...rest] = dateOf(milestone, options).split(', ');
    return `<g class="milestone" transform="translate(${(index % 2) * 224} ${Math.floor(index / 2) * 74})"><path class="track" d="${ringPart(30, 34, 28, 21, 0, 1)}" fill="${text}" opacity=".14"/>${
      milestone.share
        ? `<path class="progress" d="${ringPart(30, 34, 28, 21, 0, milestone.share)}" fill="${accent}"/>`
        : ''
    }<text class="percent" x="30" y="38" font-size="11" font-weight="700" text-anchor="middle">${percent(milestone.share)}</text><text class="name" x="70" y="${rest.length ? 24 : 31}" font-size="12" font-weight="700">${escapeText(fit(milestone.title, 19))}</text><text class="date" font-size="10.5" opacity=".75"><tspan x="70" y="${rest.length ? 41 : 48}">${first}</tspan>${rest.length ? `<tspan x="70" y="56">${rest.join(', ')}</tspan>` : ''}</text></g>`;
  },
};
