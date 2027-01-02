// The dot muncher plays a real game on the server: the player looks ahead and collects all dots, the ghosts hunt.
// The picture then only shows what happened. The same contributions always lead to the same game.

export const HEIGHT = 17;
const [HOUSE, TUNNEL] = [8, 8];
// So many steps the player looks ahead, and so many it goes before it looks again.
const AHEAD = 24;
const TURN = 4;
// So many steps the ghosts are afraid after a large dot, and so many of them they blink because it is over soon.
const AFRAID = 36;
const BLINK = 10;
const LONGEST = 1600;
// The ghosts keep to their corners for a moment, then they hunt, again and again.
const [REST, HUNT] = [28, 110];

// The left half of the passages, the right one is its mirror: [from x, from y, to x, to y].
const passages = {
  77: [
    [1, 1, 36, 1],
    [1, 5, 38, 5],
    [1, 11, 17, 11],
    [24, 11, 38, 11],
    [1, 15, 38, 15],
    [0, 8, 7, 8],
    [13, 8, 27, 8],
    ...[1, 7, 13, 20, 27, 36].map((x) => [x, 1, x, 5]),
    [7, 5, 7, 11],
    [13, 5, 13, 11],
    [20, 5, 20, 8],
    [27, 8, 27, 11],
    [33, 5, 33, 11],
    ...[1, 10, 17, 24, 31].map((x) => [x, 11, x, 15]),
  ],
  39: [
    [1, 1, 17, 1],
    [1, 5, 19, 5],
    [1, 11, 19, 11],
    [1, 15, 19, 15],
    [0, 8, 7, 8],
    ...[1, 7, 12, 17].map((x) => [x, 1, x, 5]),
    [7, 5, 7, 11],
    [14, 5, 14, 11],
    ...[1, 10, 16].map((x) => [x, 11, x, 15]),
  ],
};

const random = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let value = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
  return ((value ^ (value >>> 14)) >>> 0) / 2 ** 32;
};

// Everything about the board of a width. A field is y * width + x, and there is one more: outside, where the
// tunnel on the left leads to the one on the right.
const boards = new Map();
export function boardOf(width) {
  if (!boards.has(width)) boards.set(width, build(width));
  return boards.get(width);
}

function build(width) {
  const middle = (width - 1) / 2;
  const at = (x, y) => y * width + x;
  const outside = HEIGHT * width;
  const isPassage = new Set();
  for (const [fromX, fromY, toX, toY] of passages[width])
    for (let x = fromX; x <= toX; x++)
      for (let y = fromY; y <= toY; y++) isPassage.add(at(x, y)).add(at(width - 1 - x, y));
  const placeOf = (field) => (field === outside ? [-1, TUNNEL] : [field % width, Math.floor(field / width)]);
  // Up, left, down, right: the ghosts prefer them in this order.
  const around = (field) => {
    const [x, y] = placeOf(field);
    return [at(x, y - 1), at(x - 1, y), at(x, y + 1), at(x + 1, y)];
  };
  const open = [];
  for (const field of isPassage) open[field] = around(field).filter((next) => isPassage.has(next));
  const ends = [at(0, TUNNEL), at(width - 1, TUNNEL)];
  // Left of the first column is the end of the row above, which is always a wall.
  open[outside] = ends;
  for (const end of ends) open[end].push(outside);

  // The house in the middle: three places next to each other, and a door that only ghosts can use.
  const exit = at(middle, HOUSE - 3);
  const house = new Set([at(middle, HOUSE - 2)]);
  for (let x = middle - 2; x <= middle + 2; x++)
    for (let y = HOUSE - 1; y <= HOUSE + 1; y++)
      if (y === HOUSE || (x - middle) % 2 === 0) house.add(at(x, y));
  const inHouse = [];
  for (const field of [...house, exit])
    inHouse[field] = around(field).filter((next) => house.has(next) || (next === exit && field !== exit));

  const isNear = (field) => {
    const [x, y] = placeOf(field);
    return Math.hypot((x - middle) / 2, y - HOUSE);
  };
  // Where dots can be. In the tunnel are none.
  const places = [...isPassage]
    .filter((field) => !(placeOf(field)[1] === TUNNEL && Math.abs(placeOf(field)[0] - middle) > middle - 7))
    .sort((a, b) => isNear(a) - isNear(b));
  return { width, middle, at, placeOf, open, outside, inHouse, house, exit, isPassage, places };
}

// As many places as there are days, from left to right. The ones that are not needed are next to the house.
export function placesFor(width, count) {
  const { places, placeOf } = boardOf(width);
  return places
    .slice(Math.max(0, places.length - count))
    .sort((a, b) => placeOf(a)[0] - placeOf(b)[0] || placeOf(a)[1] - placeOf(b)[1]);
}

function distances(ways, goals) {
  const far = [];
  const queue = [...goals];
  for (const field of queue) far[field] = 0;
  for (const field of queue)
    for (const next of ways[field])
      if (far[next] === undefined) {
        far[next] = far[field] + 1;
        queue.push(next);
      }
  return far;
}

// food: the fields with a dot, large: the ones with a large dot. Everybody goes one field in every step.
// If the ghosts win, there is another try, like everybody would do it.
export function play(game) {
  let best;
  for (let attempt = 0; attempt < 12 && !best?.isWon; attempt++) {
    const result = playOnce({ ...game, seed: game.seed + attempt });
    if (!best || result.isWon || result.eaten.length > best.eaten.length) best = result;
  }
  return best;
}

function playOnce({ width, food, large, seed }) {
  const board = boardOf(width);
  const { open, inHouse, exit, middle, at, placeOf } = board;
  const next = random(seed);
  const home = at(middle, HOUSE);
  const toExit = distances(reversed(inHouse), [exit]);
  // Eyes go through the door from outside.
  const withDoor = [...open];
  for (const field of board.house) withDoor[field] = inHouse[field];
  withDoor[exit] = [...open[exit], at(middle, HOUSE - 2)];
  const toHome = distances(withDoor, [home]);
  const corners = [
    [width - 3, -2],
    [2, -2],
    [width - 1, HEIGHT],
    [0, HEIGHT],
  ];

  const dots = new Set(food);
  let player = { field: at(middle, HEIGHT - 2), last: undefined };
  // The first one is already outside, the others leave the house one after the other.
  let ghosts = [
    { field: exit, state: 'out' },
    { field: at(middle, HOUSE), state: 'wait' },
    { field: at(middle - 2, HOUSE), state: 'wait' },
    { field: at(middle + 2, HOUSE), state: 'wait' },
  ].map((ghost) => ({ last: undefined, afraid: 0, ...ghost }));
  const leaveAt = [0, 0, Math.min(30, food.length / 8), Math.min(80, food.length / 4)];
  const ways = { player: [player.field], ghosts: ghosts.map(({ field }) => [field]) };
  const looks = ghosts.map(() => ['normal']);
  const eaten = [];
  let step = 0;
  let lastMeal = 0;
  let mustTurn = false;

  const isRest = (step) => step % (REST + HUNT) < REST;
  // What each ghost would like to reach. Everybody has their own idea of how to hunt.
  const wishes = (shouldRest) => {
    if (shouldRest) return corners;
    const [x, y] = placeOf(player.field);
    const [lastX, lastY] = placeOf(player.last ?? player.field);
    const [alongX, alongY] = [Math.sign(x - lastX), Math.sign(y - lastY)];
    const [firstX, firstY] = placeOf(ghosts[0].field);
    const [fourthX, fourthY] = placeOf(ghosts[3].field);
    return [
      // Right behind the player.
      [x, y],
      // Where the player will be soon.
      [x + 4 * alongX, y + 4 * alongY],
      // On the other side of the player than the first ghost.
      [2 * (x + 2 * alongX) - firstX, 2 * (y + 2 * alongY) - firstY],
      // Comes close, and then gets cold feet.
      Math.hypot(fourthX - x, fourthY - y) > 8 ? [x, y] : corners[3],
    ];
  };

  const goOn = (ghost, who, wish, mayTurn) => {
    const { field, last, state } = ghost;
    const afraid = Math.max(0, ghost.afraid - 1);
    const nearest = (ways, far) => ways.reduce((best, next) => (far[next] < far[best] ? next : best));
    if (state === 'eyes') {
      const to = nearest(withDoor[field], toHome);
      return { field: to, last: field, afraid: 0, state: to === home ? 'leave' : 'eyes' };
    }
    if (state === 'wait' && eaten.length < leaveAt[who]) {
      // Up and down until it is their turn.
      const [x] = placeOf(field);
      const ways = inHouse[field].filter(
        (to) => placeOf(to)[0] === x && board.house.has(to) && toExit[to] !== 1,
      );
      return { field: ways.find((to) => to !== last) ?? ways[0], last: field, afraid, state };
    }
    if (state !== 'out') {
      const to = nearest(inHouse[field], toExit);
      return { field: to, last: field, afraid, state: to === exit ? 'out' : 'leave' };
    }
    // They never turn around, except when everybody changes their mind.
    const ways = mayTurn ? open[field] : open[field].filter((to) => to !== last);
    let to;
    if (ghost.afraid) to = ways[Math.floor(next() * ways.length)];
    else {
      const far = (field) => {
        const [x, y] = placeOf(field);
        return (x - wish[0]) ** 2 + (y - wish[1]) ** 2;
      };
      to = ways.reduce((best, field) => (far(field) < far(best) ? field : best));
    }
    return { field: to, last: field, afraid, state };
  };
  const foresee = (goals, mayTurn) => {
    const steps = [ghosts];
    for (let index = 1; index <= AHEAD; index++)
      steps.push(steps[index - 1].map((ghost, who) => goOn(ghost, who, goals[who], mayTurn && index === 1)));
    return steps;
  };

  const isDeadly = (ghost) => !ghost.afraid && ghost.state !== 'eyes';
  // Nobody may even touch: not on the same field, and not on one that the other is just leaving.
  const isSafe = (steps, index, from, to) =>
    steps[index].every((ghost, who) => {
      const before = steps[index - 1][who];
      if (!isDeadly(ghost) && !isDeadly(before)) return true;
      return ghost.field !== to && ghost.field !== from && before.field !== to;
    });

  // The shortest way to something to eat that does not end in a trap.
  const think = (steps) => {
    const layers = [new Map([[player.field, undefined]])];
    for (let index = 1; index <= AHEAD; index++) {
      const layer = new Map();
      for (const from of layers[index - 1].keys())
        for (const to of open[from])
          if (!layer.has(to) && isSafe(steps, index, from, to)) layer.set(to, from);
      if (!layer.size) return undefined;
      layers.push(layer);
    }
    const alive = [];
    alive[AHEAD] = new Set(layers[AHEAD].keys());
    for (let index = AHEAD - 1; index >= 0; index--)
      alive[index] = new Set(
        [...layers[index].keys()].filter((from) =>
          open[from].some((to) => alive[index + 1].has(to) && isSafe(steps, index + 1, from, to)),
        ),
      );
    const trace = (index, field) => {
      const way = [];
      for (; index > 0; index--) {
        way.unshift(field);
        field = layers[index].get(field);
      }
      return way;
    };
    const isPrey = (index, field) =>
      steps[index].some((ghost) => ghost.afraid > 1 && ghost.state === 'out' && ghost.field === field);
    for (let index = 1; index <= AHEAD; index++)
      for (const field of layers[index].keys())
        if (alive[index].has(field) && (dots.has(field) || (index < 12 && isPrey(index, field))))
          return trace(index, field);
    const far = distances(open, dots);
    return trace(
      AHEAD,
      [...alive[AHEAD]].reduce((best, field) => (far[field] < far[best] ? field : best)),
    );
  };

  while (dots.size && step < LONGEST) {
    let steps;
    let way;
    const shouldRest = isRest(step) || step - lastMeal > 60;
    // If there is no way out, the ghosts let the player go for a moment.
    for (const [rest, mayTurn] of [
      [shouldRest, mustTurn],
      [shouldRest, !mustTurn],
      [!shouldRest, false],
      [!shouldRest, true],
    ]) {
      steps = foresee(wishes(rest), mayTurn);
      way = think(steps);
      if (way) break;
    }
    if (!way) break;
    mustTurn = false;
    for (let index = 1; index <= Math.min(TURN, way.length); index++) {
      step++;
      const from = player.field;
      player = { field: way[index - 1], last: from };
      const before = ghosts;
      ghosts = steps[index].map((ghost) => ({ ...ghost }));
      ways.player.push(player.field);
      let isNews = false;
      ghosts.forEach((ghost, who) => {
        ways.ghosts[who].push(ghost.field);
        const isMet =
          ghost.field === player.field || (ghost.field === from && before[who].field === player.field);
        if (ghost.afraid && ghost.state === 'out' && isMet) {
          Object.assign(ghost, { afraid: 0, state: 'eyes' });
          isNews = true;
        }
      });
      if (dots.delete(player.field)) {
        eaten.push({ field: player.field, step });
        lastMeal = step;
        if (large.has(player.field)) {
          for (const ghost of ghosts) if (ghost.state !== 'eyes') ghost.afraid = AFRAID;
          mustTurn = true;
          isNews = true;
        }
      }
      ghosts.forEach(({ afraid, state }, who) => {
        const isBlinking = afraid <= BLINK && afraid % 4 > 1;
        looks[who].push(state === 'eyes' ? 'eyes' : !afraid ? 'normal' : isBlinking ? 'blink' : 'afraid');
      });
      if (isRest(step) !== isRest(step - 1)) {
        mustTurn = true;
        isNews = true;
      }
      if (isNews || !dots.size) break;
    }
  }
  return { ...ways, looks, eaten, steps: step, isWon: !dots.size };
}

function reversed(ways) {
  const back = [];
  ways.forEach((fields, from) => fields.forEach((to) => (back[to] ??= []).push(from)));
  ways.forEach((_, field) => (back[field] ??= []));
  return back;
}
