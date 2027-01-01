import { themes, resolveTheme, themeOptions } from '../themes.mjs';
import { weekDays } from '../days.mjs';

export default {
  id: 'profile-views',
  path: 'stats',
  name: 'Profile views',
  category: 'Profile',
  description: 'Shows how often your profile was opened over the last seven days, plus the all-time total.',
  note: 'Your count starts when the widget is in your README. It counts how often the image is loaded, so it is an estimate and not the number of different people.',
  width: 210,
  height: 144,
  settings: [
    {
      name: 'theme',
      label: 'Theme',
      choices: 'themes',
    },
  ],
  options: themeOptions,
  // Example numbers for the page, so that nobody starts with an empty chart.
  sample: ({ day }) => ({
    total: 1284,
    today: 41,
    history: weekDays(day).map((date, index) => ({ day: date, count: [12, 19, 8, 27, 34, 22, 41][index] })),
  }),
  // views(key) counts one view on embeds and only reads on previews.
  load: ({ name, views }) => views(name.toLowerCase()),
  render: ({ total, today, history }, { name, day, ...options }) =>
    renderWidget(total, today, { ...options, username: name }, history, day),
};

export function renderWidget(
  total,
  today,
  { theme = 'classic', accent = themes[resolveTheme(theme)].accent, username = '' } = {},
  history = [],
  endDay = new Date().toISOString().slice(0, 10),
) {
  const days = weekDays(endDay);
  const values = days.map((day) => Number(history.find((entry) => entry.day === day)?.count || 0));
  const max = Math.max(1, ...values);
  const ink = themes[resolveTheme(theme)].text;
  const escape = (value) =>
    value.replace(
      /[&<>"']/g,
      (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[char],
    );
  const name = escape(username);
  const header = username
    ? `<text x="105" y="12" font-size="10"${username.length > 28 ? ' textLength="186" lengthAdjust="spacingAndGlyphs"' : ''}>@${name}</text>`
    : '';
  const format = (value) => value.toLocaleString('en-US');
  const bars = values
    .map((count, index) => {
      const x = 24 + index * 24;
      const height = count ? Math.max(2, (count / max) * 76) : 0;
      const y = 112 - height;
      const weekday = new Date(`${days[index]}T00:00:00Z`).toLocaleDateString('en-US', {
        weekday: 'short',
        timeZone: 'UTC',
      });
      return `<g><title>${days[index]}: ${format(count)} requests</title><text x="${x + 6}" y="${y - 4}" font-size="11">${format(count)}</text>${height ? `<rect x="${x}" y="${y}" width="12" height="${height}" rx="6" fill="${accent}" opacity="${index === 0 ? '.8' : '1'}"/>` : ''}<text x="${x + 6}" y="124" font-size="9">${weekday}</text></g>`;
    })
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="210" height="144" viewBox="0 0 210 144" role="img" aria-labelledby="title desc"><title id="title">Profile views: ${format(total)}${username ? ` — @${name}` : ''}</title><desc id="desc">${format(today)} image requests today. Last seven UTC days: ${values.join(', ')}. Counts image requests, not unique visitors.</desc><g font-family="ui-monospace,SFMono-Regular,Consolas,monospace" fill="${ink}" text-anchor="middle">${header}<text x="105" y="24" font-size="9">Page view stats</text>${bars}<text x="105" y="137" font-size="9">+${format(values.reduce((sum, count) => sum + count, 0))} this week, ${format(total)} total</text></g></svg>`;
}
