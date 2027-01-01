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

const QUERY = `query ($login: String!) {
  user(login: $login) {
    contributionsCollection {
      contributionCalendar {
        weeks { contributionDays { date contributionCount contributionLevel } }
      }
    }
  }
}`;

const levels = ['NONE', 'FIRST_QUARTILE', 'SECOND_QUARTILE', 'THIRD_QUARTILE', 'FOURTH_QUARTILE'];
const opacity = [0.12, 0.35, 0.55, 0.78, 1];

const layout = {
  name: 'layout',
  label: 'Layout',
  choices: [
    { value: 'calendar', label: 'Calendar, full year' },
    { value: 'dots', label: 'Dots, half a year' },
    { value: 'weeks', label: 'Bar per week' },
    { value: 'numbers', label: 'Total and streaks' },
  ],
};

const months = visibility('months', 'Month names', { uselessIf: { layout: 'numbers' } });
const total = visibility('total', 'Total', { uselessIf: { layout: 'numbers' } });

// top and bottom are the rows for the month names and the total. Without them, the widget gets smaller.
const sizes = {
  calendar: { width: 640, height: 128, months: 'top', top: 16, bottom: 26 },
  dots: { width: 440, height: 148, months: 'top', top: 16, bottom: 22 },
  weeks: { width: 440, height: 136, months: 'bottom', top: 40, bottom: 16 },
  numbers: { width: 440, height: 112 },
};

function measure({ layout, months, total }) {
  const { width, height, ...rows } = sizes[layout];
  if (!rows.months) return { width, height, above: 0 };
  const [top, bottom] = rows.months === 'top' ? [months, total] : [total, months];
  const above = top ? 0 : rows.top;
  return { width, height: height - above - (bottom ? 0 : rows.bottom), above };
}

export default {
  id: 'contributions',
  path: 'contributions',
  name: 'Contributions',
  category: 'Activity',
  description: 'Shows your contributions of the last months, as a calendar, dots, bars or numbers.',
  note: 'The numbers come from your public GitHub profile and update regularly, not right away. Private contributions count if you turn them on in your GitHub profile. Streaks look back one year.',
  width: 640,
  height: 128,
  size: measure,
  needsGithub: true,
  settings: [layout, months, total, paletteSetting],
  options: (params) => ({
    layout: pickChoice(params, layout),
    months: isShown(params, months),
    total: isShown(params, total),
    palette: readPalette(params),
  }),
  classes: [
    'month',
    'cell',
    ...levels.map((_, level) => `level-${level}`),
    'bar',
    'total',
    'label',
    'streak',
    'longest',
  ],
  load: ({ name, github }) =>
    github(QUERY, { login: name.toLowerCase() }, ({ user }) => ({
      weeks: user?.contributionsCollection.contributionCalendar.weeks.map(({ contributionDays }) =>
        contributionDays.map((day) => ({
          date: day.date,
          count: day.contributionCount,
          level: Math.max(0, levels.indexOf(day.contributionLevel)),
        })),
      ),
    })),
  sample: ({ day }) => ({ weeks: sampleWeeks(day) }),
  render: ({ weeks }, { name, text, accent, ...options }) => {
    const { layout, palette } = options;
    const size = measure(options);
    if (!weeks) return notice(size, 'GitHub does not know this name', text);
    const shown = layout === 'dots' ? weeks.slice(-26) : weeks;
    const count = sum(shown.flat());
    const period = layout === 'dots' ? 'in the last 26 weeks' : 'in the last year';
    return frame(
      size,
      { title: `${number(count)} contributions of @${name} ${period}`, text },
      `<g transform="translate(0 ${-size.above})">${layouts[layout]({
        weeks: shown,
        period,
        text,
        accent,
        palette,
        months: options.months ? monthNames : () => '',
        caption: options.total ? caption : () => '',
        total: count,
        withTotal: options.total,
      })}</g>`,
    );
  },
};

const sum = (days) => days.reduce((total, { count }) => total + count, 0);
const weekday = ({ date }) => new Date(date).getUTCDay();

// A month gets its name where its first full week starts, if there is room for it.
function monthNames(weeks, x, step, y) {
  const label = ([{ date }]) =>
    new Date(date).toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
  let last = -Infinity;
  return weeks
    .map((week, index) => {
      const isNew = index === 0 || label(weeks[index - 1]) !== label(week);
      const leaves = weeks[index + 1] && label(weeks[index + 1]) !== label(week);
      const left = x + index * step;
      if (!isNew || leaves || left - last < 30 || index > weeks.length - 3) return '';
      last = left;
      return `<text class="month" x="${left.toFixed(1)}" y="${y}" font-size="9">${label(week)}</text>`;
    })
    .join('');
}

// Own colors replace the shades of the accent color, from few to many contributions.
function paint({ level }, { text, accent, palette }) {
  const own = level && palette[Math.min(level, palette.length) - 1];
  return `class="cell level-${level}" fill="${own || (level ? accent : text)}" opacity="${palette.length > 1 && level ? 1 : opacity[level]}"`;
}

export function streaks(days) {
  let longest = 0;
  let current = 0;
  days.forEach(({ count }, index) => {
    // Today is not over yet and does not end a streak.
    if (count) current++;
    else if (index < days.length - 1) current = 0;
    longest = Math.max(longest, current);
  });
  return { current, longest };
}

const layouts = {
  calendar: ({ weeks, total, period, months, caption, ...colors }) =>
    `${months(weeks, 2, 12, 10)}<g class="cells">${weeks
      .map((week, index) =>
        week
          .map(
            (day) =>
              `<rect ${paint(day, colors)} x="${2 + index * 12}" y="${18 + weekday(day) * 12}" width="10" height="10" rx="3"/>`,
          )
          .join(''),
      )
      .join('')}</g>${caption(2, 120, total, period)}`,

  dots: ({ weeks, total, period, months, caption, ...colors }) =>
    `${months(weeks, 4, 16.8, 10)}<g class="cells">${weeks
      .map((week, index) =>
        week
          .map(
            (day) =>
              `<circle ${paint(day, colors)} cx="${(10 + index * 16.8).toFixed(1)}" cy="${24 + weekday(day) * 16}" r="6"/>`,
          )
          .join(''),
      )
      .join('')}</g>${caption(4, 142, total, period)}`,

  weeks: ({ weeks, total, period, months, withTotal, accent, palette }) => {
    const totals = weeks.map(sum);
    const max = Math.max(1, ...totals);
    const step = 433 / weeks.length;
    const heading = `<text x="4" y="28"><tspan class="total" font-size="30" font-weight="700">${number(total)}</tspan><tspan class="label" dx="10" font-size="11">contributions ${period}</tspan></text>`;
    // Own colors change along the year.
    const color = (index) => palette[Math.floor((index / weeks.length) * palette.length)] || accent;
    return `${withTotal ? heading : ''}<g class="bars">${totals
      .map((count, index) => {
        const height = Math.max(6, (count / max) * 74);
        return `<rect class="bar" x="${(4 + index * step).toFixed(2)}" y="${(118 - height).toFixed(2)}" width="6" height="${height.toFixed(2)}" rx="3" fill="${color(index)}" opacity="${count ? 1 : 0.25}"/>`;
      })
      .join('')}</g>${months(weeks, 4, step, 132)}`;
  },

  numbers: ({ weeks, total, period, ...colors }) => {
    const days = weeks.flat();
    const { current, longest } = streaks(days);
    const entry = (x, name, value, label, fill = '') =>
      `<text class="${name}" x="${x}" y="40" font-size="30" font-weight="700"${fill}>${number(value)}</text><text class="label" x="${x}" y="60" font-size="10">${label}</text>`;
    return `<g text-anchor="middle">${entry(74, 'total', total, period)}${entry(220, 'streak', current, 'day streak', ` fill="${colors.accent}"`)}${entry(366, 'longest', longest, 'longest streak')}</g><g class="cells">${days
      .slice(-30)
      .map((day, index) => `<circle ${paint(day, colors)} cx="${17 + index * 14}" cy="90" r="5"/>`)
      .join('')}</g>`;
  },
};

const caption = (x, y, total, period) =>
  `<text x="${x}" y="${y}" font-size="11"><tspan class="total">${number(total)}</tspan><tspan class="label"> contributions ${period}</tspan></text>`;

// A believable year that looks the same on every visit.
function sampleWeeks(today) {
  const end = new Date(today);
  const start = new Date(today);
  start.setUTCDate(end.getUTCDate() - end.getUTCDay() - 52 * 7);
  const weeks = [];
  for (let index = 0, date = start; date <= end; index++) {
    if (index % 7 === 0) weeks.push([]);
    const mood = 1 + Math.sin(index / 23) + Math.sin(index / 7.3) / 2;
    const noise = ((index * 7919) % 101) / 101;
    const count = noise < 0.25 ? 0 : Math.max(0, Math.round(mood * noise * 9));
    weeks
      .at(-1)
      .push({ date: date.toISOString().slice(0, 10), count, level: Math.min(4, Math.ceil(count / 5)) });
    date.setUTCDate(date.getUTCDate() + 1);
  }
  return weeks;
}
