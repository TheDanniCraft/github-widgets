import { test } from 'node:test';
import assert from 'node:assert/strict';
import { recentCommits } from '../src/recent-commits.mjs';
import { curve } from '../src/svg.mjs';
import { compare, periods } from '../src/widgets/activity.mjs';
import { boardOf, placesFor, play } from '../src/muncher.mjs';
import arcade, { breakBricks, findWay, once } from '../src/widgets/arcade.mjs';
import awards, { earned } from '../src/widgets/awards.mjs';
import { countHours } from '../src/widgets/coding-hours.mjs';
import { rank } from '../src/widgets/trophies.mjs';

const ROWS = 7;
// Four weeks with something on every third day.
const days = Array.from({ length: 28 }, (_, index) => ({
  x: Math.floor(index / ROWS) + 1,
  y: (index % ROWS) + 1,
  count: index % 3 ? 0 : index + 1,
  level: index % 3 ? 0 : 2,
}));
const busy = days.filter(({ level }) => level).length;
const isNext = ([x, y], [toX, toY]) => Math.abs(x - toX) + Math.abs(y - toY) === 1;

test('the games find their way through all contributions', () => {
  const { way, eaten } = findWay(days, 4, 4);
  assert.equal(eaten.length, busy);
  assert.ok(
    way.every((field, index) => !index || isNext(way[index - 1], field)),
    'one field at a time',
  );
  // The ball gets a new game after a while, so it may miss a few. No brick breaks twice.
  const broken = breakBricks(days, { width: 84, height: 182 }).eaten.map(({ field }) => field.join(' '));
  assert.ok(broken.length > busy / 2);
  assert.equal(new Set(broken).size, broken.length);
  assert.equal(findWay([], 4, 4).eaten.length, 0);
});

test('trophies rise through the ranks and show the next one', () => {
  const kind = { levels: [1, 10, 30] };
  assert.deepEqual(rank(kind, 0), { level: 0, next: 1, progress: 0 });
  assert.deepEqual(rank(kind, 20), { level: 2, next: 30, progress: 0.5 });
  assert.deepEqual(rank(kind, 500), { level: 3, next: undefined, progress: 1 });
});

test('only shows awards that somebody earned', () => {
  const nothing = {
    years: 0,
    best: 0,
    merged: 0,
    streak: 0,
    reviews: 0,
    projects: 0,
    answers: 0,
    languages: 0,
    followers: 0,
  };
  assert.deepEqual(earned(nothing, 12), []);
  const texts = earned({ ...nothing, years: 1, merged: 535, answers: 1 }, 12).map(({ text }) => text);
  assert.deepEqual(texts, ['1 year on GitHub', '500+ merged pull requests', '1 accepted answer']);
  const look = { name: 'octocat', text: '#111111', accent: '#222222', layout: 'names', count: 6 };
  assert.match(awards.render(nothing, look), /The first award comes soon/);
  assert.match(awards.render({}, look), /does not know this person/);
});

test('compares periods of the same length', () => {
  const [before, ...now] = periods('month', '2027-01-02');
  assert.equal(now.at(-1).split('..')[1], '2027-01-02');
  assert.ok(before.split('..')[1] < now[0].split('..')[0]);
  assert.deepEqual(
    [compare(5, 5), compare(3, 0), compare(5, 10), compare(15, 10)],
    ['same', 'new', '↓ 50%', '↑ 50%'],
  );
});

test('counts commits in the time zone of their author', () => {
  // A Saturday evening there, already Sunday in UTC.
  const hours = countHours([{ date: '2027-01-02T23:30:00-05:00' }, { date: undefined }]);
  assert.equal(hours[5 * 24 + 23], 1);
  assert.equal(
    hours.reduce((sum, count) => sum + count),
    1,
  );
});

test('tells unknown names from ones without commits', async () => {
  const answers = (owner) => async (query, variables, pick) => pick({ owner });
  assert.equal(await recentCommits(answers(null), 'nobody'), undefined);
  assert.deepEqual(await recentCommits(answers({ id: '1', repositories: { nodes: [] } }), 'new'), []);
});

test('the dot muncher eats every dot and never runs into a ghost', () => {
  for (const [width, days, seed] of [
    [77, 371, 1],
    [77, 365, 2],
    [39, 182, 3],
    [39, 176, 4],
  ]) {
    const { open, inHouse, outside } = boardOf(width);
    const fields = Object.keys(open).map(Number);
    assert.ok(
      fields.every((field) => open[field].length > 1),
      'no dead ends',
    );
    const food = placesFor(width, days);
    assert.equal(new Set(food).size, days, 'a place for every day');
    const game = play({ width, food, large: new Set([food[5], food[90], food[150]]), seed });
    assert.ok(game.isWon);
    assert.deepEqual(new Set(game.eaten.map(({ field }) => field)), new Set(food));
    assert.ok(
      game.player.every((field, step) => !step || open[game.player[step - 1]].includes(field)),
      'the player goes on in every step, not through walls and not into the house',
    );
    game.ghosts.forEach((way, who) => {
      assert.ok(way.every((field, step) => !step || field !== way[step - 1]));
      assert.ok(way.every((field) => field === outside || open[field] || inHouse[field]));
      way.forEach((field, step) => {
        if (!step || game.looks[who][step] !== 'normal' || game.looks[who][step - 1] !== 'normal') return;
        assert.notEqual(field, game.player[step]);
        assert.notEqual(field, game.player[step - 1]);
        assert.notEqual(way[step - 1], game.player[step]);
      });
    });
  }
});

test('days without contributions can be bricks too', () => {
  const days = Array.from({ length: 28 }, (_, index) => ({
    x: (index % 4) + 1,
    y: Math.floor(index / 4) + 1,
    level: index % 2,
  }));
  const size = { width: 84, height: 210 };
  assert.ok(breakBricks(days, size).eaten.length <= 14);
  assert.ok(breakBricks(days, size, true).eaten.length > 14);
});

test('smooth curves go through every value and not above or below', () => {
  const points = [
    [0, 50],
    [10, 50],
    [20, 0],
    [30, 50],
    [40, 50],
  ];
  assert.equal(curve(points, false), 'M0.0 50.0L10.0 50.0L20.0 0.0L30.0 50.0L40.0 50.0');
  const path = curve(points, true);
  for (const [x, y] of points) assert.ok(path.includes(`${x.toFixed(1)} ${y.toFixed(1)}`));
  const heights = path.match(/-?[\d.]+ -?[\d.]+/g).map((pair) => Number(pair.split(' ')[1]));
  assert.ok(heights.every((y) => y >= 0 && y <= 50));
});

test('plays a game only once for the same days', () => {
  let count = 0;
  const day = (level) => [{ x: 1, y: 1, level }];
  const playGame = () => ({ number: ++count });
  assert.equal(once('test', day(1), playGame), once('test', day(1), playGame));
  assert.equal(count, 1);
  once('test', day(2), playGame);
  once('other', day(1), playGame);
  assert.equal(count, 3);
});

test('the still picture of a game shows what is already eaten', () => {
  const weeks = Array.from({ length: 53 }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => ({
      date: new Date(Date.UTC(2026, 0, 4 + week * 7 + day)).toISOString().slice(0, 10),
      count: (week + day) % 3,
      level: (week + day) % 3,
    })),
  );
  for (const game of ['snake', 'muncher', 'bricks']) {
    const options = {
      name: 'x',
      text: '#111111',
      accent: '#222222',
      game,
      empty: 'open',
      range: 'year',
      speed: 'normal',
    };
    const svg = arcade.render({ weeks }, options);
    const gone = svg.match(/ gone"/g)?.length ?? 0;
    assert.ok(gone > 20 && gone < svg.match(/class="cell/g).length / 2 + 100, `${game}: ${gone}`);
  }
});
