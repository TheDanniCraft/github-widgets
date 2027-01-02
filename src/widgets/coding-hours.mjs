import {
  frame,
  isShown,
  notice,
  number,
  paletteSetting,
  pickChoice,
  readPalette,
  visibility,
} from '../svg.mjs';
import { recentCommits } from '../recent-commits.mjs';

const layout = {
  name: 'layout',
  label: 'Layout',
  choices: [
    { value: 'week', label: 'Every hour of the week' },
    { value: 'hours', label: 'Bar per hour' },
    { value: 'days', label: 'Bar per day' },
  ],
};
const labels = visibility('labels', 'Hours and days');
const summary = visibility('summary', 'Busiest time');

const sizes = {
  week: { width: 440, left: 34, top: 18, height: 122, bottom: 0 },
  hours: { width: 440, left: 0, top: 0, height: 92, bottom: 18 },
  days: { width: 440, left: 0, top: 0, height: 92, bottom: 18 },
};
const measure = ({ layout, labels, summary }) => {
  const { width, left, top, height, bottom } = sizes[layout];
  return {
    width: width - (labels ? 0 : left),
    height: height + (labels ? top + bottom : 0) + (summary ? 26 : 0),
  };
};

const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const longNames = ['Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays', 'Sundays'];
const clock = (hour) => `${hour % 12 || 12} ${hour < 12 ? 'am' : 'pm'}`;

// Commits per hour of the week, from Monday. The date of a commit is in the time zone of its author, so the
// hour in its text is the one on their clock.
export function countHours(commits) {
  const hours = Array(168).fill(0);
  for (const { date } of commits) {
    const [, day, hour] = date?.match(/^(\d{4}-\d\d-\d\d)T(\d\d)/) || [];
    if (day) hours[((new Date(day).getUTCDay() + 6) % 7) * 24 + Number(hour)]++;
  }
  return hours;
}

export default {
  id: 'coding-hours',
  path: 'coding-hours',
  name: 'Coding hours',
  category: 'Activity',
  description:
    'Shows on which days and at what time the commits are made, for a person, a repository or an organization.',
  note: 'Counts public commits of the last year, up to 100 for each of the eight most active repositories, in the time zone of whoever made them. Commits of bots are left out. It updates regularly, not right away.',
  subject: 'any',
  width: 440,
  height: 166,
  size: measure,
  needsGithub: true,
  settings: [layout, labels, summary, paletteSetting],
  options: (params) => ({
    layout: pickChoice(params, layout),
    labels: isShown(params, labels),
    summary: isShown(params, summary),
    palette: readPalette(params),
  }),
  classes: ['label', 'cell', 'bar', 'summary'],
  load: async ({ name, github }) => {
    const commits = await recentCommits(github, name, { own: true });
    return commits ? { hours: countHours(commits) } : {};
  },
  sample: () => ({
    hours: Array.from({ length: 168 }, (_, index) => {
      const hour = index % 24;
      const isWeekend = index >= 120;
      const mood =
        Math.exp(-((hour - 15) ** 2) / 14) * (isWeekend ? 4 : 9) + Math.exp(-((hour - 21) ** 2) / 5) * 6;
      return Math.max(0, Math.round(mood * (0.6 + ((index * 7919) % 83) / 110) - 0.6));
    }),
  }),
  render: ({ hours }, { name, text, accent, ...options }) => {
    const size = measure(options);
    if (!hours) return notice(size, 'GitHub does not know this name', text);
    const total = hours.reduce((sum, count) => sum + count, 0);
    if (!total) return notice(size, 'No public commits in the last year', text);
    const busiest = `Mostly on ${longNames[top(perDay(hours))]} and around ${clock(top(perHour(hours)))}`;
    const { left, top: above, height, bottom } = sizes[options.layout];
    const y = options.labels ? above + height + bottom : height;
    return frame(
      size,
      { title: `Coding hours of ${name}`, description: `${busiest}. ${number(total)} commits.`, text },
      `${layouts[options.layout](hours, {
        ...options,
        accent,
        text,
        left: options.labels ? left : 0,
        top: options.labels ? above : 0,
      })}${options.summary ? `<text class="summary" x="2" y="${y + 20}" font-size="11">${busiest}</text>` : ''}`,
    );
  },
};

const top = (values) => values.indexOf(Math.max(...values));
const perHour = (hours) =>
  Array.from({ length: 24 }, (_, hour) => dayNames.reduce((sum, _, day) => sum + hours[day * 24 + hour], 0));
const perDay = (hours) =>
  dayNames.map((_, day) => hours.slice(day * 24, day * 24 + 24).reduce((sum, count) => sum + count, 0));

const label = (x, y, text, anchor) =>
  `<text class="label" x="${x.toFixed(1)}" y="${y}" font-size="10" opacity=".8"${anchor ? ` text-anchor="${anchor}"` : ''}>${text}</text>`;

const layouts = {
  week: (hours, { left, top, labels, palette, text, accent }) => {
    const max = Math.max(...hours);
    const step = 406 / 24;
    const paint = (count) => {
      const level = Math.ceil((count / max) * 4);
      if (!level) return `fill="${text}" opacity=".1"`;
      if (palette.length) {
        const color = palette[Math.ceil((count / max) * palette.length) - 1];
        return `fill="${color}" opacity="${palette.length > 1 ? 1 : 0.15 + level * 0.2125}"`;
      }
      return `fill="${accent}" opacity="${0.15 + level * 0.2125}"`;
    };
    const names = labels
      ? dayNames.map((name, day) => label(2, top + day * step + 11.5, name)).join('') +
        [0, 6, 12, 18].map((hour) => label(left + hour * step + 1, 10, clock(hour))).join('')
      : '';
    return `${names}<g class="cells">${hours
      .map(
        (count, index) =>
          `<rect class="cell" x="${(left + (index % 24) * step + 1).toFixed(1)}" y="${(top + Math.floor(index / 24) * step + 1).toFixed(1)}" width="14.5" height="14.5" rx="4" ${paint(count)}/>`,
      )
      .join('')}</g>`;
  },
  hours: (hours, options) => bars(perHour(hours), options, (index) => (index % 6 ? '' : clock(index))),
  days: (hours, options) => bars(perDay(hours), options, (index) => dayNames[index], 'middle'),
};

function bars(values, { labels, palette, accent }, nameOf, anchor) {
  const max = Math.max(...values);
  const step = 438 / values.length;
  const width = Math.min(44, step * 0.7);
  return values
    .map((value, index) => {
      const height = Math.max(4, (value / max) * 88);
      const x = 1 + index * step + (step - width) / 2;
      const color = palette[Math.floor((index / values.length) * palette.length)] || accent;
      const name = labels && nameOf(index);
      return `<rect class="bar" x="${x.toFixed(1)}" y="${(90 - height).toFixed(1)}" width="${width.toFixed(1)}" height="${height.toFixed(1)}" rx="${Math.min(5, width / 3).toFixed(1)}" fill="${color}" opacity="${value === max ? 1 : value ? 0.55 : 0.2}"/>${name ? label(anchor ? x + width / 2 : x, 106, name, anchor) : ''}`;
    })
    .join('');
}
