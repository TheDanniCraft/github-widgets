import activity from './activity.mjs';
import arcade from './arcade.mjs';
import awards from './awards.mjs';
import badge from './badge.mjs';
import blogPosts from './blog-posts.mjs';
import codingHours from './coding-hours.mjs';
import contributions from './contributions.mjs';
import contributors from './contributors.mjs';
import githubStats from './github-stats.mjs';
import header from './header.mjs';
import languages from './languages.mjs';
import profileViews from './profile-views.mjs';
import releases from './releases.mjs';
import repositoryCard from './repository-card.mjs';
import repositories from './repositories.mjs';
import roadmap from './roadmap.mjs';
import sponsors from './sponsors.mjs';
import starHistory from './star-history.mjs';
import techStack from './tech-stack.mjs';
import trophies from './trophies.mjs';
import typingText from './typing-text.mjs';
import { styleParameters } from '../style.mjs';
import { themes } from '../themes.mjs';

// Every widget in the collection, in page order. See CONTRIBUTING.md for the format.
export const widgets = [
  profileViews,
  githubStats,
  contributions,
  arcade,
  trophies,
  awards,
  activity,
  codingHours,
  languages,
  repositoryCard,
  repositories,
  starHistory,
  releases,
  roadmap,
  contributors,
  sponsors,
  header,
  badge,
  techStack,
  blogPosts,
  typingText,
];

const themeChoices = Object.entries(themes).map(([value, { name }]) => ({ value, label: name }));

// Every widget has the shared themes. Its own settings come after them.
const themeSetting = { name: 'theme', label: 'Theme', type: 'theme', choices: themeChoices };

// What the page needs to know. Functions and server details stay on the server.
export function describe({
  id,
  path,
  name,
  category,
  description,
  note,
  width,
  height,
  sample,
  inspect,
  classes = [],
  settings = [],
  needsGithub = false,
  drawsCard = false,
  creator,
  link,
  subject = 'user',
}) {
  return {
    id,
    path,
    name,
    category,
    description,
    note,
    width,
    height,
    hasSample: Boolean(sample),
    canInspect: Boolean(inspect),
    needsGithub,
    drawsCard,
    creator,
    link,
    subject,
    classes: ['card', ...classes],
    settings: [themeSetting, ...settings],
  };
}

// Fails at startup instead of serving a half-working widget.
export function validate(list) {
  const reserved = [
    'api',
    'assets',
    'preview',
    'healthz',
    'widgets',
    'webhooks',
    'badges',
    'readme',
    'repair',
  ];
  const seen = new Set();
  for (const widget of list) {
    for (const key of ['id', 'path', 'name', 'category', 'description', 'width', 'height', 'load', 'render'])
      if (!widget[key]) throw new Error(`Widget "${widget.id}" is missing "${key}"`);
    if (!['user', 'repository', 'any', 'none'].includes(widget.subject || 'user'))
      throw new Error(`Widget "${widget.id}" has an unknown subject`);
    for (const { name } of widget.settings || [])
      if ([...styleParameters, 'username', 'sample'].includes(name))
        throw new Error(`Widget "${widget.id}" can not have a setting called "${name}", every widget has it`);
    for (const value of new Set([widget.id, widget.path])) {
      if (!/^[a-z][a-z0-9-]*$/.test(value))
        throw new Error(`Widget "${widget.id}" has an invalid id or path: "${value}"`);
      if (reserved.includes(value) || seen.has(value))
        throw new Error(`Widget id or path "${value}" is already taken`);
      seen.add(value);
    }
  }
  return list;
}
