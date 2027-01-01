import { themes, resolveTheme, themeOptions } from '../themes.mjs';
import { weekDays } from '../days.mjs';

export default {
  id: 'profile-views',
  path: 'stats',
  name: 'Profile views',
  category: 'Profile',
  description: 'A quiet, seven-day view of the visits to your profile. Small enough to fit right in.',
  caption: 'A little hello, counted.',
  icon: '<svg viewBox="0 0 48 32" fill="none"><path d="M3 16S11 3 24 3s21 13 21 13-8 13-21 13S3 16 3 16Z"/><circle cx="24" cy="16" r="7"/></svg>',
  keywords: 'views counter visits stats',
  intro: 'A small chart. Your colors. A little window into who’s stopping by.',
  note: 'Counts begin when the embedded image is requested. GitHub caches images, so these totals are an estimate of visits, not unique visitors. Previews never increase the count.',
  width: 210,
  height: 144,
  settings: [
    {
      name: 'theme',
      label: 'Theme',
      help: 'Shared palettes for a profile that feels consistent.',
      choices: 'themes',
    },
  ],
  options: themeOptions,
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
