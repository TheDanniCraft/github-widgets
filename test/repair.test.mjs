import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { findPictures, repair, replacementFor } from '../src/page/repair.mjs';
import { readReadme } from '../src/readme-source.mjs';
import { createApp } from '../src/server.mjs';
import { sqliteStore } from '../src/stores.mjs';
import { themes } from '../src/themes.mjs';
import { describe, widgets } from '../src/widgets/index.mjs';

const all = widgets.map(describe);
const origin = 'https://widgets.test';
const repairAll = (text, names, theme) =>
  repair(text, {
    chosen: new Set(findPictures(text).map(({ key }) => key)),
    widgets: all,
    themes,
    origin,
    names,
    theme,
  });

test('replaces the pictures of every known service', () => {
  const stats = 'https://github-readme-stats.vercel.app/api';
  for (const [address, expected, names] of [
    [`${stats}?username=octocat&hide=issues`, '/github-stats/octocat'],
    [`${stats}/top-langs/?username=octocat&layout=donut`, '/languages/octocat'],
    [`${stats}/pin/?username=octocat&repo=hello`, '/repo/octocat/hello'],
    ['https://github-profile-trophy.vercel.app/?username=octocat', '/trophies/octocat'],
    ['https://github-contributor-stats.vercel.app/api?username=octocat', '/repositories/octocat'],
    ['https://visitcount.itsvg.in/api?id=octocat&icon=0', '/stats/octocat'],
    ['https://profile-counter.glitch.me/octocat/count.svg', '/stats/octocat'],
    ['https://visitor-badge.glitch.me/badge?page_id=octocat.octocat', '/stats/octocat'],
    ['https://widgetbite.com/stats/octocat', '/stats/octocat'],
    [
      'https://hits.seeyoufarm.com/api/count/incr/badge.svg?url=https%3A%2F%2Fgithub.com%2Foctocat',
      '/stats/octocat',
    ],
    ['https://streak-stats.demolab.com/?user=octocat', '/contributions/octocat'],
    ['https://github-readme-activity-graph.vercel.app/graph?username=octocat', '/contributions/octocat'],
    ['https://readme-typing-svg.demolab.com?lines=Hi;there', '/typing?'],
    ['https://komarev.com/ghpvc/?username=octocat', '/stats/octocat'],
    ['https://api.star-history.com/svg?repos=octocat/hello', '/star-history/octocat/hello'],
    ['https://contrib.rocks/image?repo=octocat/hello', '/contributors/octocat/hello'],
    ['https://raw.githubusercontent.com/octocat/octocat/output/github-snake.svg', '/arcade/octocat'],
    [
      'https://next.ossinsight.io/widgets/official/analyze-repo-stars-history/thumbnail.png?repo_id=7',
      '/star-history/octocat/hello',
      { 'repository/7': 'octocat/hello' },
    ],
  ]) {
    const fixed = repairAll(`![](${address})`, names);
    assert.ok(fixed.startsWith(`![](${origin}${expected}`), `${address} became ${fixed}`);
    assert.ok(fixed.endsWith(')'));
  }
});

test('keeps the look and everything around the pictures', () => {
  const text = [
    '# Hi & welcome',
    '<a href="https://ossinsight.io/analyze/octocat"><picture>',
    '<source media="(prefers-color-scheme: dark)" srcset="https://next.ossinsight.io/widgets/official/compose-user-dashboard-stats/thumbnail.png?user_id=5&amp;color_scheme=dark" width="500">',
    '<img src="https://next.ossinsight.io/widgets/official/compose-user-dashboard-stats/thumbnail.png?user_id=5&amp;color_scheme=light" alt="Mine" width="500" height=auto>',
    '</picture></a>',
    '![](https://github-readme-stats.vercel.app/api?username=octocat&theme=dracula&title_color=ff0000)',
    '<img src="https://example.com/mine.png" width="20">',
  ].join('\n');
  assert.equal(findPictures(text).length, 2, 'light and dark are one picture');
  const fixed = repairAll(text, { 'account/5': 'octocat' });
  assert.match(fixed, /^# Hi & welcome\n<a href="https:\/\/github\.com\/octocat">/);
  assert.match(fixed, /scheme: dark\)" srcset="[^"]+\/github-stats\/octocat\?[^"]*theme=catppuccin-mocha">/);
  assert.match(fixed, /<img src="[^"]+theme=catppuccin-latte" alt="Mine">/);
  assert.match(fixed, /theme=dracula&background=\w{6}&accent=ff0000\)/);
  assert.ok(fixed.includes('<img src="https://example.com/mine.png" width="20">'));
  assert.ok(!fixed.includes('ossinsight'));
  const same = repairAll(text, { 'account/5': 'octocat' }, 'nord');
  assert.equal(same.match(/theme=nord&(?:amp;)?background=/g).length, 3, 'one style for everything');
});

test('changes nothing that was not chosen or has no widget', () => {
  const text = '![](https://komarev.com/ghpvc/?username=octocat) https://github-readme-stats.vercel.app/';
  assert.equal(repair(text, { chosen: new Set(), widgets: all, themes, origin }), text);
  // An unknown number, a name that is none, and a kind of picture without a widget.
  for (const address of [
    'https://next.ossinsight.io/widgets/official/compose-user-dashboard-stats/thumbnail.png?user_id=5',
    'https://github-readme-stats.vercel.app/api?username=%22%3E%3Cscript%3E',
    'https://github-readme-stats.vercel.app/api/wakatime?username=octocat',
  ]) {
    const [picture] = findPictures(address);
    assert.equal(replacementFor(picture, all), undefined, address);
    assert.equal(repairAll(address), address);
  }
});

test('reads public READMEs and looks up names, never private ones', async () => {
  const asked = [];
  const fetch = async (url) => {
    asked.push(url);
    return url.includes('/.github/HEAD/profile/README.md')
      ? new Response('# Hello')
      : new Response('', { status: 404 });
  };
  const found = {
    text: '# Hello',
    repository: 'octo-org/.github',
    path: 'profile/README.md',
  };
  assert.deepEqual(await readReadme('octo-org', fetch), found);
  assert.ok(asked.every((url) => url.startsWith('https://raw.githubusercontent.com/octo-org/')));
  assert.equal(await readReadme('octocat/hello', fetch), undefined);
  await assert.rejects(readReadme('a/b', async () => new Response('x'.repeat(500_001))));

  const github = Object.assign(async () => ({}), {
    read: async (owner, [path], pick) =>
      pick([
        path === '/user/5'
          ? { login: 'octocat' }
          : path === '/repos/octo-org/.github'
            ? { default_branch: 'main' }
            : { full_name: 'octocat/secret', private: true },
      ]),
  });
  const app = createApp(sqliteStore(':memory:'), { github, fetch });
  app.listen(0, '127.0.0.1');
  await once(app, 'listening');
  try {
    const url = `http://127.0.0.1:${app.address().port}`;
    const json = async (path) => (await globalThis.fetch(url + path)).json();
    assert.deepEqual(await json('/api/readmes/octo-org'), { ...found, branch: 'main' });
    assert.deepEqual(await json('/api/readmes/nobody/here'), { text: '' });
    assert.deepEqual(await json('/api/names/account/5'), { name: 'octocat' });
    assert.deepEqual(await json('/api/names/repository/6'), {});
    for (const path of [
      '/api/readmes/a/b/c',
      '/api/readmes/..%2F..',
      '/api/names/other/5',
      '/api/names/account/x',
    ])
      assert.equal((await globalThis.fetch(url + path)).status, 404, path);
  } finally {
    await new Promise((resolve) => app.close(resolve));
  }
});
