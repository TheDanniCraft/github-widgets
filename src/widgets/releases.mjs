import {
  escapeText,
  fit,
  frame,
  isShown,
  notice,
  pickChoice,
  readSize,
  sizeSettings,
  visibility,
} from '../svg.mjs';

// Drafts and pre-releases can be in between, so more are asked for than shown.
const QUERY = `query ($owner: String!, $name: String!) {
  repository(owner: $owner, name: $name) {
    isPrivate
    releases(first: 30, orderBy: { field: CREATED_AT, direction: DESC }) {
      nodes { tagName name publishedAt isDraft isPrerelease }
    }
  }
}`;
const MOST = 5;
const WIDTH = 440;

// Many releases are called like their version, or start with it. It is already there, so only the rest counts.
function titleOf({ name, tagName }) {
  const title = (name || '').trim();
  const version = tagName.replace(/^v(?=\d)/i, '');
  for (const start of [tagName, `v${version}`, version])
    if (title.toLowerCase().startsWith(start.toLowerCase())) {
      const rest = title.slice(start.length);
      if (!rest || /^[\s:,–—-]/.test(rest)) return rest.replace(/^[\s:,–—-]+/, '');
    }
  return title;
}

// The token of a connected account may see private repositories. Everyone can see the widget, so they stay out.
function pickReleases({ repository }) {
  if (!repository || repository.isPrivate) return {};
  const published = repository.releases.nodes
    .filter(({ isDraft, publishedAt }) => !isDraft && publishedAt)
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
    .map((release) => ({
      version: release.tagName,
      title: titleOf(release),
      date: release.publishedAt.slice(0, 10),
      isPrerelease: release.isPrerelease,
    }));
  return {
    releases: published.slice(0, MOST),
    stable: published.filter(({ isPrerelease }) => !isPrerelease).slice(0, MOST),
  };
}

const layout = {
  name: 'layout',
  label: 'Layout',
  choices: [
    { value: 'timeline', label: 'Timeline' },
    { value: 'list', label: 'List, one line each' },
  ],
};
const count = {
  name: 'count',
  label: 'Releases',
  help: 'How many to show.',
  standard: '3',
  choices: Array.from({ length: MOST }, (_, index) => ({ value: `${index + 1}`, label: `${index + 1}` })),
};
const titles = visibility('titles', 'Titles');
const dates = visibility('dates', 'Dates');
const prereleases = visibility('prereleases', 'Pre-releases');

const choose = ({ count, prereleases }, { releases = [], stable = [] }) =>
  (prereleases ? releases : stable).slice(0, count);

const hasTitle = (options, release) => options.titles && release.title;
const rowHeight = (options, release) =>
  options.layout === 'list' ? 30 : hasTitle(options, release) ? 54 : 36;

// What is shown, where, and how large it gets. Without any release, there is room for a short message.
function arrange(options, data = {}) {
  const { width = WIDTH, height } = options;
  const arranged = { ...options, width, gap: 0, shown: choose(options, data) };
  // Next to a date, a narrow card has no room for the version.
  if (width < 320) arranged.dates = false;
  const { shown } = arranged;
  const count = () => shown.reduce((sum, release) => sum + rowHeight(arranged, release), 0);
  if (!height) return { ...arranged, height: count() || options.count * 30 };
  // In a fixed height, the releases move together a little, then titles go and then the oldest releases.
  // Space that is left goes between them.
  const isTooHigh = () => count() - shown.length * 5 > height;
  if (isTooHigh() && options.layout === 'timeline') arranged.titles = false;
  while (shown.length > 1 && isTooHigh()) shown.pop();
  arranged.gap = shown.length > 1 ? Math.min(40, (height - count()) / (shown.length - 1)) : 0;
  return { ...arranged, height };
}
const measure = (options, data) => {
  const { width, height } = arrange(options, data);
  return { width, height };
};

const day = (date) =>
  new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });

const dateText = ({ date }, y, options) =>
  options.dates
    ? `<text class="date" x="${options.width - 4}" y="${y}" font-size="11" text-anchor="end" opacity=".75">${day(date)}</text>`
    : '';

// A small word in a frame behind the version.
const mark = (word, x, y, color) => {
  const width = word.length * 6 + 14;
  return `<g class="mark"><rect x="${x.toFixed(1)}" y="${y - 12}" width="${width}" height="17" rx="8.5" fill="${color}" opacity=".18"/><text x="${(x + width / 2).toFixed(1)}" y="${y}" font-size="10" text-anchor="middle" fill="${color}">${word}</text></g>`;
};
const marked = (release, newest, x, y, { text, accent }) =>
  release === newest
    ? mark('Latest', x, y, accent)
    : release.isPrerelease
      ? mark('Pre-release', x, y, text)
      : '';

const layouts = {
  timeline: (shown, newest, options) => {
    let top = 0;
    const rows = shown.map((release, index) => {
      const y = top + 20;
      const next = (top += rowHeight(options, release) + options.gap);
      const version = fit(
        release.version,
        Math.min(24, Math.floor((options.width - (options.dates ? 206 : 122)) / 9)),
      );
      const isLast = index === shown.length - 1;
      const dot =
        release === newest
          ? `<circle class="dot" cx="12" cy="${y - 5}" r="7" fill="${options.accent}"/>`
          : `<circle class="dot" cx="12" cy="${y - 5}" r="5" fill="none" stroke="${options.accent}" stroke-width="2.5"/>`;
      return `<g class="release">${
        isLast
          ? ''
          : `<path class="line" d="M12 ${y + 6}V${next + 6}" stroke="${options.accent}" stroke-width="2" opacity=".35"/>`
      }${dot}<text class="version" x="32" y="${y}" font-size="15" font-weight="700">${escapeText(version)}</text>${marked(release, newest, 42 + version.length * 9, y, options)}${dateText(release, y, options)}${
        hasTitle(options, release)
          ? `<text class="title" x="32" y="${y + 19}" font-size="12" opacity=".85">${escapeText(fit(release.title, Math.floor((options.width - 44) / 7.2)))}</text>`
          : ''
      }</g>`;
    });
    return rows.join('');
  },
  list: (shown, newest, options) => {
    // All titles start at the same place.
    const most = options.width < 320 ? 10 : 16;
    const column = Math.max(...shown.map(({ version }) => fit(version, most).length)) * 8.4 + 14;
    const room = Math.floor((options.width - column - (options.dates ? 96 : 8)) / 7.2);
    return shown
      .map((release, index) => {
        const y = index * (30 + options.gap) + 20;
        return `<g class="release"><text class="version" x="4" y="${y}" font-size="14" font-weight="700" fill="${release === newest ? options.accent : options.text}">${escapeText(fit(release.version, most))}</text>${
          hasTitle(options, release)
            ? `<text class="title" x="${column.toFixed(1)}" y="${y}" font-size="12" opacity=".85">${escapeText(fit(release.title, room))}</text>`
            : marked(release, newest, column, y, options)
        }${dateText(release, y, options)}</g>`;
      })
      .join('');
  },
};

export default {
  id: 'releases',
  path: 'releases',
  name: 'Releases',
  category: 'Projects',
  description: 'Shows the newest releases of a repository with version, title and date.',
  note: 'Works for public repositories. Drafts never appear. A title that only repeats the version is left out. New releases appear within half an hour.',
  subject: 'repository',
  width: WIDTH,
  height: 162,
  size: measure,
  needsGithub: true,
  settings: [layout, count, titles, dates, prereleases, ...sizeSettings()],
  options: (params) => ({
    layout: pickChoice(params, layout),
    count: Number(pickChoice(params, count)),
    titles: isShown(params, titles),
    dates: isShown(params, dates),
    prereleases: isShown(params, prereleases),
    ...readSize(params),
  }),
  classes: ['release', 'version', 'title', 'date', 'mark', 'dot', 'line'],
  load: ({ name, github }) => {
    const [owner, repository] = name.toLowerCase().split('/');
    return github(QUERY, { owner, name: repository }, pickReleases);
  },
  sample: ({ day }) => {
    const releases = [
      ['v2.5.0-beta.1', 'Try the new settings page', true],
      ['v2.4.0', 'Faster start'],
      ['v2.3.1', 'Fixes for the dark mode'],
      ['v2.3.0', 'Dark mode'],
      ['v2.2.0', 'Search'],
      ['v2.1.0', 'Keyboard shortcuts'],
    ].map(([version, title, isPrerelease = false], index) => ({
      version,
      title,
      isPrerelease,
      date: new Date(Date.parse(day) - (index * 19 + 4) * 86_400_000).toISOString().slice(0, 10),
    }));
    return {
      releases: releases.slice(0, MOST),
      stable: releases.filter(({ isPrerelease }) => !isPrerelease),
    };
  },
  render: (data, { name, text, accent, ...options }) => {
    const size = measure(options, data);
    if (!data.releases) return notice(size, 'No public repository with this name', text);
    const arranged = arrange(options, data);
    const { shown } = arranged;
    if (!shown.length) return notice(size, 'No releases yet', text);
    return frame(
      size,
      {
        title: `Releases of ${name}`,
        description: shown.map(({ version, title }) => [version, title].filter(Boolean).join(' ')).join(', '),
        text,
      },
      // The newest one that is not only a test.
      layouts[options.layout](shown, data.stable[0], { ...arranged, text, accent }),
    );
  },
};
