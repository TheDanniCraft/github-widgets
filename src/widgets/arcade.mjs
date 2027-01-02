import { frame, notice, number, pickChoice } from '../svg.mjs';
import { boardOf, HEIGHT, placesFor, play } from '../muncher.mjs';
import contributions from './contributions.mjs';

const ROWS = 7;
const STEP = 14;
const opacity = [0.12, 0.35, 0.55, 0.78, 1];

const game = {
  name: 'game',
  label: 'Game',
  choices: [
    { value: 'snake', label: 'Snake' },
    { value: 'muncher', label: 'Dot muncher with ghosts' },
    { value: 'bricks', label: 'Brick breaker' },
  ],
};
const range = {
  name: 'range',
  label: 'Time',
  choices: [
    { value: 'year', label: 'Full year' },
    { value: 'half', label: 'Half a year' },
  ],
};
const speed = {
  name: 'speed',
  label: 'Speed',
  standard: 'normal',
  choices: [
    { value: 'slow', label: 'Slow' },
    { value: 'normal', label: 'Normal' },
    { value: 'fast', label: 'Fast' },
  ],
};
const empty = {
  name: 'empty',
  label: 'Days without contributions',
  choices: [
    { value: 'open', label: 'The ball flies through' },
    { value: 'solid', label: 'Are bricks too' },
  ],
  uselessIf: { game: 'snake|muncher' },
};
const factor = { slow: 1.5, normal: 1, fast: 0.6 };

// Space below the calendar, where the ball of the brick breaker flies.
const FIELD = 84;
const columnsOf = ({ range }) => (range === 'half' ? 26 : 53);
// The dot muncher has its own board, with one dot for every day.
const TILE = 10;
const boardWidth = ({ range }) => (range === 'half' ? 39 : 77);
// One free row all around, where the snake comes from and goes to.
const measure = (options) =>
  options.game === 'muncher'
    ? { width: boardWidth(options) * TILE, height: HEIGHT * TILE }
    : {
        width: (columnsOf(options) + 2) * STEP,
        height: (ROWS + 2) * STEP + (options.game === 'bricks' ? FIELD : 0),
      };

const weekday = ({ date }) => new Date(date).getUTCDay();
const middle = (at) => at * STEP + STEP / 2;
const same = (a, b) => a[0] === b[0] && a[1] === b[1];
const neighborsOf = ([x, y]) => [
  [x + 1, y],
  [x, y + 1],
  [x, y - 1],
  [x - 1, y],
];

// The way over the board, always to the nearest day with contributions that is left, and back to the start.
// Every step goes to a neighbor and never through the last steps, so a snake of that length does not bite itself.
export function findWay(days, columns, length) {
  const [width, height] = [columns + 2, ROWS + 2];
  const key = ([x, y]) => y * width + x;
  const food = new Set(days.filter(({ level }) => level).map(({ x, y }) => key([x, y])));
  const way = [[0, 0]];
  const eaten = [];
  const pathTo = (isWanted) => {
    const start = way.at(-1);
    const body = new Set(way.slice(-length).map(key));
    const from = new Map([[key(start), undefined]]);
    const queue = [start];
    for (const field of queue) {
      if (field !== start && isWanted(field)) {
        const path = [];
        for (let at = field; at !== start; at = from.get(key(at))) path.unshift(at);
        return path;
      }
      for (const next of neighborsOf(field)) {
        const isOutside = next[0] < 0 || next[1] < 0 || next[0] >= width || next[1] >= height;
        if (isOutside || from.has(key(next)) || body.has(key(next))) continue;
        from.set(key(next), field);
        queue.push(next);
      }
    }
    return undefined;
  };
  const follow = (path = []) => {
    for (const field of path) {
      way.push(field);
      if (food.delete(key(field))) eaten.push({ field, step: way.length - 1 });
    }
    return path.length > 0;
  };
  while (food.size && follow(pathTo((field) => food.has(key(field)))));
  follow(pathTo((field) => same(field, [0, 0])));
  return { way, eaten };
}

// A ball that flies until all bricks are gone, or until it is time for a new game.
export function breakBricks(days, { width, height }, isSolid = false) {
  const bricks = new Set(days.filter(({ level }) => level || isSolid).map(({ x, y }) => `${x} ${y}`));
  const brickAt = (x, y) => {
    const name = `${Math.floor(x / STEP)} ${Math.floor(y / STEP)}`;
    return bricks.has(name) && name;
  };
  const ground = height - 14;
  const [radius, most] = [4, (isSolid ? 5200 : 2600) * STEP];
  let [x, y, alongX, alongY] = [width / 2, ground - radius, 0.62, -0.78];
  const points = [{ x, y, at: 0, isPaddle: true }];
  const eaten = [];
  let at = 0;
  for (; bricks.size && at < most; at++) {
    let isTurn = false;
    const hitX = brickAt(x + alongX + Math.sign(alongX) * radius, y);
    const hitY = brickAt(x, y + alongY + Math.sign(alongY) * radius);
    for (const hit of new Set([hitX, hitY].filter(Boolean))) {
      bricks.delete(hit);
      eaten.push({ field: hit.split(' ').map(Number), at });
    }
    if (hitX || x + alongX < radius || x + alongX > width - radius) [alongX, isTurn] = [-alongX, true];
    if (hitY || y + alongY < radius) [alongY, isTurn] = [-alongY, true];
    const isPaddle = y + alongY > ground - radius;
    if (isPaddle) {
      // Every time at another angle, towards where most of the bricks are left.
      const left = [...bricks].map((name) => middle(Number(name.split(' ')[0])));
      const target = left[(points.length * 7919) % left.length] ?? width / 2;
      const angle = Math.atan2(target - x, ground - middle(3));
      const limited = Math.max(-1.05, Math.min(1.05, angle));
      [alongX, alongY, isTurn] = [Math.sin(limited) || 0.1, -Math.cos(limited), true];
    }
    if (isTurn) points.push({ x, y, at, isPaddle });
    x = Math.min(width - radius, Math.max(radius, x + alongX));
    y = Math.max(radius, y + alongY);
  }
  return { points: [...points, { x, y, at }], eaten, length: at, ground };
}

export default {
  id: 'arcade',
  path: 'arcade',
  name: 'Arcade',
  category: 'Activity',
  description:
    'Plays a small game with your contributions: snake, a dot muncher with ghosts or a brick breaker.',
  note: 'It is always up to date, you need no GitHub Action for it. The numbers come from your public GitHub profile. People who turned off animations on their device see one picture of the game without movement.',
  width: 770,
  height: 126,
  size: measure,
  needsGithub: true,
  settings: [game, empty, range, speed],
  options: (params) => ({
    game: pickChoice(params, game),
    empty: pickChoice(params, empty),
    range: pickChoice(params, range),
    speed: pickChoice(params, speed),
  }),
  classes: ['cell', ...opacity.map((_, level) => `level-${level}`), 'player', 'ghost', 'paddle', 'wall'],
  load: contributions.load,
  sample: contributions.sample,
  render: ({ weeks }, { name, text, accent, ...options }) => {
    const size = measure(options);
    if (!weeks) return notice(size, 'GitHub does not know this name', text);
    const columns = columnsOf(options);
    const days = weeks
      .slice(-columns)
      .flatMap((week, index) => week.map((day) => ({ ...day, x: index + 1, y: weekday(day) + 1 })));
    const total = days.reduce((sum, { count }) => sum + count, 0);
    const {
      cells,
      players,
      rules = '',
    } = games[options.game](days, {
      columns,
      size,
      text,
      accent,
      factor: factor[options.speed],
      isSolid: options.empty === 'solid',
    });
    return frame(
      size,
      {
        title: `${number(total)} contributions of @${name} as a game`,
        description: game.choices.find(({ value }) => value === options.game).label,
        text,
      },
      `<style>.still{display:none}${rules}@media (prefers-reduced-motion:reduce){.still{display:inline}.moving{display:none}.cell,.blink,.won{animation:none}.gone{opacity:0}}</style>${cells}${players}`,
    );
  },
};

const share = (part) => `${(part * 100).toFixed(2)}%`;
// Where the players are for people who turned off animations, as a part of the whole game.
const STILL = 0.4;

// Lets something disappear at a part of the game. It is back when the game starts again.
const vanish = (id, part, strength, duration) =>
  `@keyframes ${id}{0%,${share(part)}{opacity:${strength}}${share(Math.min(0.98, part + 0.0005))},99%{opacity:0}}.${id}{animation:${id} ${duration}s linear infinite}`;

// The calendar. Every day disappears when it is eaten.
function board(days, eaten, duration, { text, accent, isSolid }) {
  const times = new Map(eaten.map(({ field, part }) => [field.join(' '), part]));
  let rules = '';
  const cells = days
    .map(({ x, y, level }) => {
      const shape = `<rect x="${x * STEP + 1.5}" y="${y * STEP + 1.5}" width="11" height="11" rx="3"`;
      // What stays when a day is gone.
      const ground = isSolid ? '' : `${shape} class="cell level-0" fill="${text}" opacity="${opacity[0]}"/>`;
      if (!level && !isSolid) return ground;
      const part = times.get(`${x} ${y}`);
      const id = `day-${x}-${y}`;
      const isEaten = part !== undefined;
      if (isEaten) rules += vanish(id, part, opacity[level], duration);
      return `${ground}${shape} class="cell level-${level}${isEaten ? ` ${id}` : ''}${part < STILL ? ' gone' : ''}" fill="${level ? accent : text}" opacity="${opacity[level]}"/>`;
    })
    .join('');
  return { cells, rules };
}

const lineOf = (way) => `M${way.map(([x, y]) => `${middle(x)} ${middle(y)}`).join('L')}`;

// The way over the board of the dot muncher. In the tunnel it jumps from one side to the other.
function routeOf(way, { placeOf, outside, width }) {
  const center = (at) => at * TILE + TILE / 2;
  const [startX, startY] = placeOf(way[0]);
  let path = `M${center(startX)} ${center(startY)}`;
  let [run, axis] = [0, 'h'];
  const finish = () => {
    if (run) path += `${axis}${run * TILE}`;
    run = 0;
  };
  for (let index = 1; index < way.length; index++) {
    let [x, y] = placeOf(way[index]);
    let [lastX, lastY] = placeOf(way[index - 1]);
    if (way[index] === outside && lastX > 0) x = width;
    if (way[index - 1] === outside) {
      const isLeft = placeOf(way[index - 2] ?? outside)[0] <= 0;
      lastX = x === 0 ? -1 : width;
      if (isLeft !== (x === 0)) {
        finish();
        path += `M${center(lastX)} ${center(lastY)}`;
      }
    }
    const [nextAxis, along] = x === lastX ? ['v', y - lastY] : ['h', x - lastX];
    if (nextAxis !== axis || Math.sign(run) === -along) finish();
    axis = nextAxis;
    run += along;
  }
  finish();
  return path;
}

// The walls are lines around the blocks between the passages, with round corners.
function wallsOf({ isPassage, width, middle }) {
  const isWall = (x, y) => {
    if (y === 8 && (x < 0 || x >= width)) return false;
    if (x < 0 || y < 0 || x >= width || y >= HEIGHT) return true;
    const isHouse = Math.abs(x - middle) <= 4 && Math.abs(y - 8) <= 2;
    return !isHouse && !isPassage.has(y * width + x);
  };
  const isSolid = (x, y) => isWall(x, y) && isWall(x + 1, y) && isWall(x, y + 1) && isWall(x + 1, y + 1);
  // Every edge of a block, always with the block on its right side.
  const edges = new Map();
  const add = (from, to) => edges.set(from.join(' '), { from, to });
  for (let y = -1; y < HEIGHT; y++)
    for (let x = -2; x <= width; x++) {
      if (!isSolid(x, y)) continue;
      if (y >= 0 && !isSolid(x, y - 1)) add([x, y], [x + 1, y]);
      if (!isSolid(x + 1, y)) add([x + 1, y], [x + 1, y + 1]);
      if (y < HEIGHT && !isSolid(x, y + 1)) add([x + 1, y + 1], [x, y + 1]);
      if (!isSolid(x - 1, y)) add([x, y + 1], [x, y]);
    }
  const center = (at) => at * TILE + TILE / 2;
  let path = '';
  while (edges.size) {
    // Lines that come from outside start there, all others go around.
    const ends = new Set([...edges.values()].map(({ to }) => to.join(' ')));
    const start = [...edges.keys()].find((key) => !ends.has(key)) ?? edges.keys().next().value;
    const line = [edges.get(start).from];
    for (let key = start; edges.has(key);) {
      const { to } = edges.get(key);
      edges.delete(key);
      line.push(to);
      key = to.join(' ');
    }
    const isLoop = same(line[0], line.at(-1));
    if (isLoop) line.pop();
    const near = (index) => (isLoop ? line[(index + line.length) % line.length] : line[index]);
    const corners = line.filter((point, index) => {
      const [before, after] = [near(index - 1), near(index + 1)];
      return !before || !after || (before[0] !== after[0] && before[1] !== after[1]);
    });
    const round = TILE * 0.45;
    const towards = ([x, y], [toX, toY]) =>
      `${center(x) + Math.sign(toX - x) * round} ${center(y) + Math.sign(toY - y) * round}`;
    path += corners
      .map((point, index) => {
        const before = corners[index - 1] ?? (isLoop && corners.at(-1));
        const after = corners[index + 1] ?? (isLoop && corners[0]);
        const command = index ? 'L' : 'M';
        if (!before || !after) return `${command}${point.map(center).join(' ')}`;
        return `${command}${towards(point, before)}Q${point.map(center).join(' ')} ${towards(point, after)}`;
      })
      .join('');
    if (isLoop) path += 'Z';
  }
  return path;
}

// The same calendar always leads to the same game, so it is only played once, no matter how often and in which
// colors people look at it. The key has no names in it.
const KEPT = 300;
const played = new Map();
export function once(kind, days, playGame) {
  const key = `${kind} ${days.map(({ x, y, level }) => (y === 1 ? `${x}:` : '') + level).join('')}`;
  const game = played.get(key) ?? playGame();
  // The last ones that somebody looked at stay.
  played.delete(key);
  played.set(key, game);
  if (played.size > KEPT) played.delete(played.keys().next().value);
  return game;
}

const games = {
  snake: (days, { columns, accent, factor, text }) => {
    const length = 8;
    const { way, eaten } = once(`snake ${columns}`, days, () => findWay(days, columns, length));
    const steps = way.length - 1;
    const seconds = steps * 0.085 * factor;
    const duration = seconds.toFixed(1);
    const { cells, rules } = board(
      days,
      eaten.map(({ field, step }) => ({ field, part: (step - 0.5) / steps })),
      duration,
      { text, accent },
    );
    if (!steps) return { cells, players: '' };
    // The snake is made of days too. They get smaller towards its end, and every one is a step behind the last.
    const parts = Array.from({ length }, (_, index) => 13 - index * 0.6).reverse();
    const part = (size, more) =>
      `<rect class="player" x="${(-size / 2).toFixed(2)}" y="${(-size / 2).toFixed(2)}" width="${size.toFixed(1)}" height="${size.toFixed(1)}" rx="3" fill="${text}"${more}`;
    const still = Math.floor(steps * STILL);
    const behind = (index) => length - 1 - index;
    return {
      cells,
      rules,
      players: `<g class="still">${parts
        .map((size, index) =>
          part(
            size,
            ` transform="translate(${way[Math.max(0, still - behind(index))].map(middle).join(' ')})"/>`,
          ),
        )
        .join('')}</g><g class="moving"><path id="way" d="${lineOf(way)}" fill="none"/>${parts
        .map((size, index) => {
          const delay = behind(index) ? (behind(index) / steps - 1) * seconds : 0;
          return part(
            size,
            `><animateMotion dur="${duration}s" begin="${delay.toFixed(3)}s" repeatCount="indefinite"><mpath href="#way"/></animateMotion></rect>`,
          );
        })
        .join('')}</g>`,
    };
  },

  muncher: (days, { columns, accent, factor, size, text }) => {
    const width = boardWidth({ range: columns < 30 ? 'half' : 'year' });
    const map = boardOf(width);
    const { placeOf, middle: center } = map;
    const food = placesFor(width, days.length);
    // The busiest days are the large dots, but not right next to each other.
    const large = new Set();
    for (const { index, count } of days
      .map(({ count }, index) => ({ index, count }))
      .sort((a, b) => b.count - a.count)) {
      const [x, y] = placeOf(food[index]);
      const isFree = [...large].every((other) => {
        const [otherX, otherY] = placeOf(other);
        return Math.hypot(otherX - x, otherY - y) > 9;
      });
      if (count && isFree && large.size < (width > 50 ? 6 : 4)) large.add(food[index]);
    }
    const { player, ghosts, looks, eaten, steps } = once(
      `muncher ${width} ${days.length} ${[...large]}`,
      [],
      () =>
        play({
          width,
          food,
          large,
          seed: [...large].reduce((sum, field) => (sum * 31 + field) % 1_000_003, width),
        }),
    );
    const still = Math.floor(steps * STILL);
    // At the end, everybody stands still for a moment and the walls blink.
    const moving = steps * 0.1 * factor;
    const seconds = moving + 2;
    const duration = `dur="${seconds.toFixed(2)}s" repeatCount="indefinite"`;
    const partOf = (step) => (Math.min(step, steps) / steps) * (moving / seconds);
    const short = (part) => Number(part.toFixed(5));
    const at = (place) => place * TILE + TILE / 2;

    const times = new Map(eaten.map(({ field, step }) => [field, partOf(step - 0.4)]));
    let rules = `@keyframes blink{0%,60%{opacity:1}61%,100%{opacity:.15}}.blink{animation:blink .5s linear infinite}@keyframes won{0%,${share(partOf(steps) + 0.1 / seconds)}{opacity:1}${[1, 2, 3, 4, 5, 6].map((index) => `${share(partOf(steps) + (0.1 + index * 0.25) / seconds)}{opacity:${index % 2 ? 0.25 : 1}}`).join('')}100%{opacity:1}}.won{animation:won ${seconds.toFixed(2)}s linear infinite}`;
    const dots = days
      .map(({ level }, index) => {
        const [x, y] = placeOf(food[index]);
        const isLarge = large.has(food[index]);
        const strength = isLarge ? 1 : level ? 0.9 : 0.35;
        const id = `day-${x}-${y}`;
        const part = times.get(food[index]);
        if (part !== undefined) rules += vanish(id, part, strength, seconds.toFixed(2));
        const dot = `<circle class="cell level-${level}${part === undefined ? '' : ` ${id}`}${part <= partOf(still) ? ' gone' : ''}" cx="${at(x)}" cy="${at(y)}" r="${isLarge ? 4.5 : level ? 1.7 : 1.3}" fill="${text}" opacity="${strength}"/>`;
        return isLarge ? `<g class="blink">${dot}</g>` : dot;
      })
      .join('');

    const [right, bottom] = [size.width - 1.5, size.height - 1.5];
    const frameLines = `M1.5 75V9.5q0-8 8-8H${right - 8}q8 0 8 8V75M1.5 95V${bottom - 8}q0 8 8 8H${right - 8}q8 0 8-8V95`;
    const [left, top] = [at(center - 4), at(6)];
    const door = [at(center) - 15, at(center) + 15];
    const house = [0, 3.5]
      .map(
        (inset) =>
          `M${door[0]} ${top + inset}H${left + inset}V${top + 40 - inset}H${left + 80 - inset}V${top + inset}H${door[1]}`,
      )
      .join('');
    const walls = `<g class="won"><path class="wall" d="${wallsOf(map)}${frameLines}${house}M${door[0]} ${top}v3.5M${door[1]} ${top}v3.5" fill="none" stroke="${accent}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></g><path class="door" d="M${door[0] + 1} ${top + 1.75}H${door[1] - 1}" stroke="#ffb8de" stroke-width="2.5"/>`;

    const move = (way, more = '') =>
      `<animateMotion path="${routeOf(way, map)}" ${duration} calcMode="linear" keyPoints="0;1;1" keyTimes="0;${short(partOf(steps))};1"${more}/>`;
    const mouth = (x, y) => `M-1.5 0L${x} ${-y}A6.8 6.8 0 1 0 ${x} ${y}Z`;
    const [wide, half, closed] = [mouth(4.2, 5.35), mouth(6.1, 3), mouth(6.8, 0.01)];
    const muncher = (move) =>
      `<path class="player" fill="#ffd91a" d="${wide}">${move && `<animate attributeName="d" values="${[wide, half, closed, half, wide].join(';')}" dur=".28s" repeatCount="indefinite"/>${move}`}</path>`;

    // Changes an attribute whenever its value is another one than in the step before.
    const change = (values, tag) => {
      const changes = values
        .slice(0, steps + 1)
        .flatMap((value, step, all) => (step && all[step - 1] === value ? [] : [[value, step]]));
      if (changes.length < 2) return '';
      return `<${tag} calcMode="discrete" values="${changes.map(([value]) => value).join(';')}" keyTimes="${changes.map(([, step]) => short(partOf(step))).join(';')}" ${duration}/>`;
    };
    const body = (wave) =>
      `M-6.8 6.8V-.2a6.8 6.8 0 0 1 13.6 0V6.8${wave ? 'L4.5 4.8 2.3 6.8 0 4.8-2.3 6.8-4.5 4.8Z' : 'L5.2 5 3.4 6.8 1.7 5 0 6.8-1.7 5-3.4 6.8-5.2 5Z'}`;
    // Where somebody is going, for the eyes.
    const gaze = (way, step) => {
      const [[x, y], [toX, toY]] = [placeOf(way[step]), placeOf(way[Math.min(step + 1, way.length - 1)])];
      const along = [Math.sign(toX - x), Math.sign(toY - y)];
      return way[step] === map.outside || way[step + 1] === map.outside ? undefined : along;
    };
    const gazes = (way) => {
      let last = [0, 0];
      return way.map((_, step) =>
        (last = gaze(way, step) ?? last).map((value, axis) => value * [1.1, 1.3][axis]).join(' '),
      );
    };
    const ghost = (color, way, look) => {
      const isMoving = Boolean(look);
      const colors = { normal: color, afraid: '#2b3ff2', blink: '#f4f4ff', eyes: color };
      const only = (...kinds) => look.map((kind) => (kinds.includes(kind) ? '1' : '0'));
      return `<g class="ghost"><path d="${body(true)}" fill="${color}">${
        isMoving
          ? `<animate attributeName="d" calcMode="discrete" values="${body(true)};${body(false)}" dur=".3s" repeatCount="indefinite"/>${change(
              look.map((kind) => colors[kind]),
              'animate attributeName="fill"',
            )}${change(only('normal', 'afraid', 'blink'), 'animate attributeName="opacity"')}`
          : ''
      }</path><g class="eyes"><ellipse cx="-2.7" cy="-1.5" rx="1.9" ry="2.3" fill="#fff" stroke="#2430c8" stroke-width=".4"/><ellipse cx="2.7" cy="-1.5" rx="1.9" ry="2.3" fill="#fff" stroke="#2430c8" stroke-width=".4"/><g><circle cx="-2.7" cy="-1.5" r="1.1" fill="#2430c8"/><circle cx="2.7" cy="-1.5" r="1.1" fill="#2430c8"/>${isMoving ? change(gazes(way), 'animateTransform attributeName="transform" type="translate"') : ''}</g>${isMoving ? change(only('normal', 'eyes'), 'animate attributeName="opacity"') : ''}</g>${
        isMoving && look.includes('afraid')
          ? `<g opacity="0" fill="#ffc9a3"><rect x="-3.4" y="-2.5" width="2" height="2"/><rect x="1.4" y="-2.5" width="2" height="2"/><path d="M-4.6 3.4l1.5-1.4 1.5 1.4L0 2l1.6 1.4L3.1 2l1.5 1.4" fill="none" stroke="#ffc9a3"/>${change(only('afraid', 'blink'), 'animate attributeName="opacity"')}</g>`
          : ''
      }${isMoving ? move(way) : ''}</g>`;
    };
    const colors = ['#fb2c2c', '#ff9fdc', '#2fd6e6', '#ffa63d'];
    const stand = (way, picture) =>
      `<g transform="translate(${placeOf(way[still]).map(at).join(' ')})">${picture}</g>`;
    return {
      cells: walls + dots,
      rules,
      players: `<g class="still">${colors.map((color, index) => stand(ghosts[index], ghost(color))).join('')}${stand(player, muncher(''))}</g><g class="moving">${muncher(move(player, ' rotate="auto"'))}${colors
        .map((color, index) => ghost(color, ghosts[index], looks[index]))
        .join('')}</g>`,
    };
  },

  bricks: (days, { columns, size, accent, text, factor, isSolid }) => {
    const { points, eaten, length, ground } = once(`bricks ${columns} ${isSolid}`, days, () =>
      breakBricks(days, size, isSolid),
    );
    const duration = ((length / (isSolid ? 340 : 210)) * factor).toFixed(1);
    const { cells, rules } = board(
      days,
      eaten.map(({ field, at }) => ({ field, part: at / length })),
      duration,
      { text, accent, isSolid },
    );
    if (!length) return { cells, players: '' };
    const paddle = 58;
    const limit = (x) => Math.min(size.width - paddle / 2, Math.max(paddle / 2, x));
    const hits = points.filter(({ isPaddle }, index) => isPaddle || index === points.length - 1);
    const moves = (name, points, place) =>
      `@keyframes ${name}{${points.map((point) => `${share(point.at / length)}{transform:${place(point)}}`).join('')}}.${name}{animation:${name} ${duration}s linear infinite}`;
    const still = points[Math.floor(points.length * STILL)];
    return {
      cells,
      rules: `${rules}${moves('ball', points, ({ x, y }) => `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`)}${moves('slide', hits, ({ x }) => `translateX(${limit(x).toFixed(1)}px)`)}`,
      players: ['still', 'moving']
        .map((kind) => {
          const at = (name, place) =>
            kind === 'still' ? `transform="translate(${place})"` : `class="${name}"`;
          return `<g class="${kind}"><g ${at('slide', `${limit(still.x).toFixed(1)} 0`)}><rect class="paddle" x="${-paddle / 2}" y="${ground}" width="${paddle}" height="7" rx="3.5" fill="${accent}"/></g><g ${at('ball', `${still.x.toFixed(1)} ${still.y.toFixed(1)}`)}><circle class="player" r="4.5" fill="${text}"/></g></g>`;
        })
        .join(''),
    };
  },
};
