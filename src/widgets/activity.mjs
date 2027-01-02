import {
  curve,
  curveSetting,
  frame,
  isShown,
  notice,
  number,
  pickChoice,
  short,
  visibility,
} from '../svg.mjs';

const DAY = 24 * 60 * 60_000;

// What GitHub counts. Each one is a search, so nobody's name or text ever gets here.
const metrics = {
  issues: { label: 'Issues', filter: 'is:issue', date: 'created' },
  pulls: { label: 'Pull requests', filter: 'is:pr', date: 'created' },
  merged: { label: 'Merged', filter: 'is:pr is:merged', date: 'merged' },
};

const layout = {
  name: 'layout',
  label: 'Layout',
  choices: [
    { value: 'area', label: 'Filled curve' },
    { value: 'line', label: 'Line' },
    { value: 'bars', label: 'Bars' },
    { value: 'numbers', label: 'Only numbers' },
  ],
};
const show = {
  name: 'show',
  label: 'What to show',
  choices: [
    { value: 'both', label: 'New issues and pull requests' },
    { value: 'all', label: 'With merged pull requests' },
    { value: 'issues', label: 'New issues' },
    { value: 'pulls', label: 'New pull requests' },
    { value: 'merged', label: 'Merged pull requests' },
  ],
};
const shownMetrics = { both: ['issues', 'pulls'], all: ['issues', 'pulls', 'merged'] };
const metricsOf = (show) => shownMetrics[show] || [show];

const range = {
  name: 'range',
  label: 'Time',
  choices: [
    { value: 'quarter', label: 'Last 12 weeks' },
    { value: 'month', label: 'Last 4 weeks' },
    { value: 'year', label: 'Last year' },
  ],
};
const ranges = {
  month: { days: 2, count: 14, label: 'last 4 weeks' },
  quarter: { days: 7, count: 12, label: 'last 12 weeks' },
  year: { days: 28, count: 13, label: 'last year' },
};
const shape = curveSetting({ layout: 'bars|numbers' });
const change = visibility('change', 'Compared to the time before');

const PANEL = 210;
const GAP = 20;
const measure = ({ show, layout }) => {
  const count = metricsOf(show).length;
  return { width: count * PANEL + (count - 1) * GAP, height: layout === 'numbers' ? 66 : 132 };
};

const dayOf = (time) => new Date(time).toISOString().slice(0, 10);

// The parts of the time with their first and last day, oldest first. The very first one is everything before.
export function periods(range, today) {
  const { days, count } = ranges[range];
  const end = Date.parse(today);
  const part = (last, length) => `${dayOf(last - (length - 1) * DAY)}..${dayOf(last)}`;
  return [
    part(end - count * days * DAY, count * days),
    ...Array.from({ length: count }, (_, index) => part(end - (count - 1 - index) * days * DAY, days)),
  ];
}

// The shared token may see more than everybody else, so only public repositories are counted.
function searches(name, { show, range }, today) {
  const scope = name.includes('/') ? `repo:${name}` : `user:${name}`;
  return metricsOf(show).flatMap((metric) =>
    periods(range, today).map((period, index) => ({
      key: `${metric}${index}`,
      query: `${scope} is:public ${metrics[metric].filter} ${metrics[metric].date}:${period}`,
    })),
  );
}

export default {
  id: 'activity',
  path: 'activity',
  name: 'Activity',
  category: 'Activity',
  description:
    'Shows how many issues and pull requests came in lately, compared to the time before. For a repository, a person or a whole organization.',
  note: 'Enter OWNER/REPOSITORY for a single repository, or a name for all public repositories of a person or an organization. The numbers update regularly, not right away.',
  subject: 'any',
  width: 440,
  height: 132,
  size: measure,
  needsGithub: true,
  settings: [layout, shape, show, range, change],
  options: (params) => ({
    layout: pickChoice(params, layout),
    curve: pickChoice(params, shape),
    show: pickChoice(params, show),
    range: pickChoice(params, range),
    change: isShown(params, change),
  }),
  classes: ['label', 'value', 'change', 'area', 'line', 'bar'],
  load: async ({ name, github, options }) => {
    const [owner, repository] = name.toLowerCase().split('/');
    const asked = searches(name.toLowerCase(), options, dayOf(Date.now()));
    const query = `query ($owner: String!${repository ? ', $name: String!' : ''}, ${asked.map(({ key }) => `$${key}: String!`).join(', ')}) {
      known: ${repository ? 'repository(owner: $owner, name: $name) { isPrivate }' : 'repositoryOwner(login: $owner) { login }'}
      ${asked.map(({ key }) => `${key}: search(type: ISSUE, first: 1, query: $${key}) { issueCount }`).join('\n')}
    }`;
    const variables = {
      owner,
      ...(repository && { name: repository }),
      ...Object.fromEntries(asked.map(({ key, query }) => [key, query])),
    };
    return github(query, variables, ({ known, ...counts }) => {
      if (!known || known.isPrivate) return {};
      return {
        series: metricsOf(options.show).map((metric) => {
          const [before, ...values] = periods(options.range, dayOf(0)).map(
            (_, index) => counts[`${metric}${index}`].issueCount,
          );
          return { metric, before, values };
        }),
      };
    });
  },
  sample: ({ options }) => ({
    series: metricsOf(options.show).map((metric) => {
      const seed = Object.keys(metrics).indexOf(metric) + 1;
      const values = Array.from({ length: ranges[options.range].count }, (_, index) =>
        Math.round(6 + 4 * Math.sin(index / 1.7 + seed * 2) + ((index * 7919 * seed) % 7) / 1.5 + index / 2),
      );
      const total = values.reduce((sum, value) => sum + value, 0);
      return { metric, before: Math.round(total / (1.1 + seed / 10)), values };
    }),
  }),
  render: ({ series }, { name, text, accent, ...options }) => {
    const size = measure(options);
    if (!series) return notice(size, 'GitHub does not know this name', text);
    const { label } = ranges[options.range];
    return frame(
      size,
      {
        title: `Activity of ${name} in the ${label}`,
        description: series
          .map(({ metric, values }) => `${metrics[metric].label}: ${number(sum(values))}`)
          .join(', '),
        text,
      },
      series
        .map(
          (entry, index) =>
            `<g transform="translate(${index * (PANEL + GAP)} 0)">${panel(entry, { ...options, label, accent })}</g>`,
        )
        .join(''),
    );
  },
};

const sum = (values) => values.reduce((total, value) => total + value, 0);

export function compare(total, before) {
  if (total === before) return 'same';
  if (!before) return 'new';
  const percent = Math.round((total / before - 1) * 100);
  if (percent > 999) return '↑ over 999%';
  return `${percent < 0 ? '↓' : '↑'} ${Math.abs(percent)}%`;
}

function panel({ metric, before, values }, { layout, curve: shape, change, label, accent }) {
  const total = sum(values);
  const heading = [
    `<text class="label" x="2" y="14" font-size="12" font-weight="700">${metrics[metric].label}</text>`,
    `<text x="2" y="46"><tspan class="value" font-size="28" font-weight="700">${short(total)}</tspan>${
      change
        ? `<tspan class="change" dx="10" font-size="11" fill="${accent}">${compare(total, before)}</tspan>`
        : ''
    }</text>`,
  ].join('');
  if (layout === 'numbers')
    return `${heading}<text class="label" x="2" y="62" font-size="10" opacity=".75">${label}</text>`;
  const top = 62;
  const bottom = 112;
  const max = Math.max(1, ...values);
  const y = (value) => bottom - (value / max) * (bottom - top);
  const caption = `<text class="label" x="2" y="129" font-size="10" opacity=".75">${label}</text>`;
  if (layout === 'bars') {
    const step = (PANEL - 4) / values.length;
    return `${heading}${values
      .map((value, index) => {
        const height = Math.max(3, bottom - y(value));
        return `<rect class="bar" x="${(2 + index * step).toFixed(1)}" y="${(bottom - height).toFixed(1)}" width="${(step * 0.7).toFixed(1)}" height="${height.toFixed(1)}" rx="2.5" fill="${accent}" opacity="${value ? 1 : 0.25}"/>`;
      })
      .join('')}${caption}`;
  }
  const step = (PANEL - 6) / (values.length - 1);
  const line = curve(
    values.map((value, index) => [3 + index * step, y(value)]),
    shape === 'smooth',
  );
  const area =
    layout === 'area'
      ? `<path class="area" d="${line}L${PANEL - 3} ${bottom}L3 ${bottom}Z" fill="${accent}" opacity=".18"/>`
      : '';
  return `${heading}${area}<path class="line" d="${line}" fill="none" stroke="${accent}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>${caption}`;
}
