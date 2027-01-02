import { readAddress, readField } from '../feeds.mjs';
import { escapeText, fit, frame, isShown, notice, pickChoice, visibility, wrap } from '../svg.mjs';

const blog = {
  name: 'blog',
  label: 'Address of your blog',
  help: 'The blog itself or its feed.',
  type: 'text',
  placeholder: 'blog.example.com',
  maxLength: 300,
  isRequired: true,
  // The code for the README links the picture to this address.
  isLink: true,
};
const layout = {
  name: 'layout',
  label: 'Layout',
  choices: [
    { value: 'cards', label: 'With pictures' },
    { value: 'list', label: 'List' },
    { value: 'featured', label: 'Newest post, large' },
  ],
};
const count = {
  name: 'count',
  label: 'Posts',
  standard: '3',
  uselessIf: { layout: 'featured' },
  choices: ['1', '2', '3', '4', '5'].map((value) => ({ value, label: value })),
};
const heading = visibility('heading', 'Name of the blog');
const dates = visibility('dates', 'Dates');

// Found automatically. The page offers what inspect finds in the feed.
const fields = [
  ['title', 'Title'],
  ['image', 'Picture', { layout: 'list' }],
  ['date', 'Date', { dates: 'hide' }],
].map(([name, label, uselessIf]) => ({
  name,
  label,
  help: 'The field of the feed, for example `enclosure@url`. Found automatically, and the page lists what your feed has.',
  type: 'found',
  section: 'Choose the fields yourself',
  uselessIf,
}));

const top = ({ heading }) => (heading ? 30 : 0);
const sizes = {
  cards: (options) => ({ width: 420, height: top(options) + options.count * 74 - 6 }),
  list: (options) => ({ width: 420, height: top(options) + options.count * (options.dates ? 40 : 26) }),
  featured: (options) => ({ width: 420, height: top(options) + 262 + (options.dates ? 20 : 0) }),
};

// A new blog with two posts gets no empty space for a third one.
const measure = (options, { posts } = {}) =>
  sizes[options.layout]({ ...options, count: Math.min(options.count, posts?.length || options.count) });

const day = (date) =>
  new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });

// The picture of a post, or its first letter.
function picture({ image, title }, index, x, y, width, height, accent) {
  const box = `x="${x}" y="${y}" width="${width}" height="${height}"`;
  if (image)
    return `<clipPath id="picture-${index}"><rect ${box} rx="8"/></clipPath><image class="picture" ${box} preserveAspectRatio="xMidYMid slice" clip-path="url(#picture-${index})" href="${escapeText(image)}"/>`;
  const size = height * 0.45;
  return `<rect class="picture" ${box} rx="8" fill="${accent}" opacity=".2"/><text x="${x + width / 2}" y="${y + height / 2 + size * 0.35}" font-size="${size.toFixed(1)}" font-weight="700" text-anchor="middle" fill="${accent}">${escapeText(fit(title.slice(0, 2).trim().slice(0, 1).toUpperCase() || '?', 2))}</text>`;
}

const dateLine = ({ date }, x, y, { dates }) =>
  dates && date
    ? `<text class="date" x="${x}" y="${y}" font-size="11" opacity=".75">${day(date)}</text>`
    : '';

const layouts = {
  cards: (posts, options, start) =>
    posts
      .map((post, index) => {
        const y = start + index * 74;
        const lines = wrap(post.title, 35, 2);
        const first = y + (lines.length === 1 ? 30 : 20) + (options.dates ? 0 : 9);
        return `<g class="post">${picture(post, index, 2, y, 120, 68, options.accent)}${lines
          .map(
            (text, place) =>
              `<text class="title" x="136" y="${first + place * 18}" font-size="13.5" font-weight="700">${escapeText(text)}</text>`,
          )
          .join('')}${dateLine(post, 136, first + lines.length * 18 + 2, options)}</g>`;
      })
      .join(''),
  list: (posts, options, start) =>
    posts
      .map((post, index) => {
        const y = start + index * (options.dates ? 40 : 26);
        return `<g class="post"><circle class="dot" cx="8" cy="${y + 12}" r="4" fill="${options.accent}"/><text class="title" x="24" y="${y + 16.5}" font-size="13" font-weight="700">${escapeText(fit(post.title, 50))}</text>${dateLine(post, 24, y + 32, options)}</g>`;
      })
      .join(''),
  featured: ([post], options, start) =>
    `<g class="post">${picture(post, 0, 2, start, 416, 208, options.accent)}${wrap(post.title, 43, 2)
      .map(
        (text, place) =>
          `<text class="title" x="4" y="${start + 232 + place * 21}" font-size="16" font-weight="700">${escapeText(text)}</text>`,
      )
      .join('')}${dateLine(post, 4, start + 232 + wrap(post.title, 43, 2).length * 21, options)}</g>`,
};

export default {
  id: 'blog-posts',
  path: 'blog-posts',
  name: 'Blog posts',
  category: 'Content',
  description: 'Shows the newest posts of your blog, with their pictures.',
  note: 'Enter the address of your blog, Widgetbee recognizes the blog system and finds titles and pictures itself. This works with Ghost, WordPress, Medium, DEV and every other blog with an RSS or Atom feed. New posts appear within an hour.',
  subject: 'none',
  width: 420,
  height: 246,
  size: measure,
  settings: [blog, layout, count, heading, dates, ...fields],
  options: (params) => ({
    blog: readAddress(params.get('blog')),
    layout: pickChoice(params, layout),
    count: Number(pickChoice(params, count)),
    heading: isShown(params, heading),
    dates: isShown(params, dates),
    fields: Object.fromEntries(
      fields.map(({ name }) => [name, readField(params.get(name))]).filter(([, field]) => field),
    ),
  }),
  classes: ['heading', 'post', 'picture', 'title', 'date', 'dot'],
  inspect: async ({ options: { blog }, feeds }) => {
    if (!blog) return { isProblem: true, message: 'This is not the address of a public website.' };
    const { posts, engine, fields: found } = await feeds.inspect(blog);
    if (!posts) return { isProblem: true, message: 'There is no feed at this address.' };
    const system = engine && [engine.name, engine.version].filter(Boolean).join(' ');
    return {
      message: `${system ? `${system} detected` : 'Feed found'}. Title, picture and date are set up for you.`,
      choices: Object.fromEntries(
        fields.map(({ name }) => [
          name,
          [
            { value: '', label: 'Automatic', sample: posts[0][name] },
            ...found[name].map(({ field, sample }) => ({ value: field, label: field, sample })),
          ],
        ]),
      ),
    };
  },
  load: async ({ options: { blog, layout, fields }, feeds }) =>
    blog ? feeds(blog, { fields, imageWidth: { cards: 300, featured: 600 }[layout] }) : { isMissing: true },
  // With an address, the preview shows the real posts, so people see right away if it works.
  sample: ({ options, day }) =>
    options.blog
      ? undefined
      : {
          title: 'My blog',
          posts: [
            'How I built my first widget',
            'Ten things I learned about open source',
            'Why my README has a bee',
            'A small guide to better commits',
            'Hello world',
          ].map((title, index) => ({
            title,
            date: new Date(Date.parse(day) - (index * 17 + 3) * 86_400_000).toISOString().slice(0, 10),
          })),
        },
  render: ({ title, posts, isMissing }, { text, accent, blog, ...options }) => {
    const size = measure(options, { posts });
    if (isMissing) return notice(size, 'Add the address of your blog', text);
    if (!posts) return notice(size, 'This blog has no feed that Widgetbee can read', text);
    if (!posts.length) return notice(size, 'No posts yet', text);
    const shown = posts.slice(0, options.layout === 'featured' ? 1 : options.count);
    const name = title || (blog ? new URL(blog).hostname : '');
    return frame(
      size,
      { title: `Posts of ${name}`, description: shown.map((post) => post.title).join(', '), text },
      `${options.heading ? `<text class="heading" x="4" y="16" font-size="14" font-weight="700" fill="${accent}">${escapeText(fit(name, 48))}</text>` : ''}${layouts[options.layout](shown, { ...options, accent }, top(options))}`,
    );
  },
};
