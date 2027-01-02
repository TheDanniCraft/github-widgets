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

const QUERY = `query ($owner: String!, $name: String!) {
  repository(owner: $owner, name: $name) { isPrivate createdAt stargazerCount }
}`;
const WEEK = 7 * 24 * 60 * 60;
const HOUR = 60 * 60_000;
const WEEKS_PER_PAGE = 30;

const layout = {
  name: 'layout',
  label: 'Layout',
  choices: [
    { value: 'area', label: 'Filled curve' },
    { value: 'line', label: 'Line' },
    { value: 'bars', label: 'New stars as bars' },
  ],
};
const range = {
  name: 'range',
  label: 'Time',
  choices: [
    { value: 'all', label: 'Since the beginning' },
    { value: 'year', label: 'Last year' },
  ],
};
const shape = curveSetting({ layout: 'bars' });
const total = visibility('total', 'Total');
const axes = visibility('axes', 'Scale and dates');

// New stars per week, oldest first. GitHub does not tell who gave them, and nobody has to know.
const pickWeeks = (pages) =>
  pages
    .flat()
    .filter(({ week, total }) => Number.isFinite(week) && Number.isFinite(total))
    .map(({ week, total }) => [week, total])
    .sort(([a], [b]) => a - b);

const LEFT = 44;
const RIGHT = 432;
const measure = ({ total, axes }) => ({ width: 440, height: 128 + (total ? 42 : 0) + (axes ? 20 : 0) });

// Round numbers for the scale, for example 0, 50, 100.
export function scale(max) {
  const rough = Math.max(1, max) / 3;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = Math.max(1, [1, 2, 5, 10].find((factor) => factor * power >= rough) * power);
  const count = Math.max(1, Math.ceil(max / step));
  return Array.from({ length: count + 1 }, (_, index) => index * step);
}

// Many weeks become few points, otherwise the picture of an old repository gets large.
export function group(weeks, max) {
  const size = Math.ceil(weeks.length / max);
  const groups = [];
  // From the end, so that the newest group is complete.
  for (let end = weeks.length; end > 0; end -= size) {
    const part = weeks.slice(Math.max(0, end - size), end);
    groups.unshift([part[0][0], part.reduce((sum, [, count]) => sum + count, 0)]);
  }
  return groups;
}

// Names of years, or of months if the time is short. Only where there is room.
function dates(groups, x, y) {
  const isLong = groups.at(-1)[0] - groups[0][0] > 2 * 365 * 24 * 60 * 60;
  const label = ([week]) =>
    new Date(week * 1000).toLocaleDateString('en-US', {
      timeZone: 'UTC',
      ...(isLong ? { year: 'numeric' } : { month: 'short' }),
    });
  let last = -Infinity;
  return groups
    .map((entry, index) => {
      const left = x(index);
      if ((index > 0 && label(entry) === label(groups[index - 1])) || left - last < 44 || left > RIGHT - 24)
        return '';
      // The first one can be cut off by the next one right behind it.
      if (
        index === 0 &&
        groups.slice(1).some((next, place) => label(next) !== label(entry) && x(place + 1) - left < 44)
      )
        return '';
      last = left;
      return `<text class="date" x="${left.toFixed(1)}" y="${y}" font-size="10" opacity=".8">${label(entry)}</text>`;
    })
    .join('');
}

export default {
  id: 'star-history',
  path: 'star-history',
  name: 'Star history',
  category: 'Projects',
  description: 'Shows how the stars of a repository grew over time, as a curve or as bars.',
  note: 'Works for public repositories. GitHub only says how many stars came on a day, not from whom. Stars that people took back do not count. The curve updates a few times a day.',
  subject: 'repository',
  width: 440,
  height: 190,
  size: measure,
  needsGithub: true,
  settings: [layout, shape, range, total, axes],
  options: (params) => ({
    layout: pickChoice(params, layout),
    curve: pickChoice(params, shape),
    range: pickChoice(params, range),
    total: isShown(params, total),
    axes: isShown(params, axes),
  }),
  classes: ['total', 'label', 'area', 'line', 'bar', 'grid', 'scale', 'date'],
  load: async ({ name, github, options }) => {
    const [owner, repository] = name.toLowerCase().split('/');
    const about = await github(QUERY, { owner, name: repository }, ({ repository }) =>
      repository && !repository.isPrivate
        ? { createdAt: repository.createdAt, stars: repository.stargazerCount }
        : {},
    );
    if (!about.createdAt) return {};
    // Without stars there is nothing to ask for.
    if (!about.stars) return { stars: 0, weeks: [] };
    const age = Math.ceil((Date.now() - Date.parse(about.createdAt)) / 1000 / WEEK) + 1;
    const wanted = options.range === 'year' ? Math.min(53, age) : age;
    const pages = Math.min(40, Math.ceil(wanted / WEEKS_PER_PAGE));
    const weeks = await github.read(
      Array.from(
        { length: pages },
        (_, index) =>
          `/repos/${owner}/${repository}/stargazers/history?per_page=${WEEKS_PER_PAGE}&page=${index + 1}`,
      ),
      pickWeeks,
      { freshFor: 6 * HOUR },
    );
    return { stars: about.stars, weeks: weeks.slice(-wanted) };
  },
  sample: ({ day, options }) => {
    const length = options.range === 'year' ? 53 : 160;
    const end = Date.parse(day) / 1000;
    const weeks = Array.from({ length }, (_, index) => [
      end - (length - 1 - index) * WEEK,
      Math.round(3 + index / 12 + (index % 37 === 20 ? 60 : 0) + ((index * 7919) % 11) / 2),
    ]);
    return { stars: weeks.reduce((sum, [, count]) => sum + count, 0), weeks };
  },
  render: ({ stars, weeks }, { name, text, accent, ...options }) => {
    const size = measure(options);
    if (!weeks) return notice(size, 'No public repository with this name', text);
    if (weeks.length < 2 || !stars) return notice(size, 'No stars yet', text);
    const isBars = options.layout === 'bars';
    const isSmooth = !isBars && options.curve === 'smooth';
    // Many points close together look like stairs, however round the line between them is.
    const groups = group(weeks, isBars ? 48 : isSmooth ? 16 : 100);
    let sum = Math.max(0, stars - weeks.reduce((all, [, count]) => all + count, 0));
    const values = groups.map(([, count]) => (isBars ? count : (sum += count)));
    const marks = scale(Math.max(...values));
    const top = options.total ? 52 : 10;
    const bottom = top + 110;
    const left = options.axes ? LEFT : 4;
    const step = (RIGHT - left) / (isBars ? groups.length : groups.length - 1);
    const x = (index) => left + index * step;
    const y = (value) => bottom - (value / marks.at(-1)) * 110;
    const line = curve(
      values.map((value, index) => [x(index), y(value)]),
      isSmooth,
    );
    const chart = isBars
      ? values
          .map(
            (value, index) =>
              `<rect class="bar" x="${(x(index) + step * 0.15).toFixed(1)}" y="${y(value).toFixed(1)}" width="${(step * 0.7).toFixed(1)}" height="${(bottom - y(value)).toFixed(1)}" rx="${Math.min(3, step * 0.3).toFixed(1)}" fill="${accent}"/>`,
          )
          .join('')
      : `${options.layout === 'area' ? `<path class="area" d="${line}L${RIGHT} ${bottom}L${left} ${bottom}Z" fill="${accent}" opacity=".2"/>` : ''}<path class="line" d="${line}" fill="none" stroke="${accent}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
    return frame(
      size,
      { title: `Star history of ${name}`, description: `${number(stars)} stars`, text },
      [
        options.total &&
          `<text x="4" y="28"><tspan class="total" font-size="28" font-weight="700">${number(stars)}</tspan><tspan class="label" dx="10" font-size="11">${stars === 1 ? 'star' : 'stars'}${isBars ? `, new ones${options.range === 'year' ? ' in the last year' : ' over time'}` : ''}</tspan></text>`,
        options.axes &&
          marks
            .map(
              (mark) =>
                `<path class="grid" d="M${left} ${y(mark).toFixed(1)}H${RIGHT}" stroke="${text}" opacity=".15"/><text class="scale" x="${left - 8}" y="${(y(mark) + 3.5).toFixed(1)}" font-size="10" text-anchor="end" opacity=".8">${short(mark)}</text>`,
            )
            .join(''),
        chart,
        options.axes && dates(groups, x, bottom + 20),
      ]
        .filter(Boolean)
        .join(''),
    );
  },
};
