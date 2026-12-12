// Procedural halls: a carved maze with a few loops braided in, a Dawn Gate
// at the far end, tide-doors on the true route and brass keys hidden in
// branches you can reach before each door. Every hall is provably solvable:
// the solution path is found by breadth-first search before anything is
// placed, and each key is placed inside the region reachable without
// crossing its own door.

import { makeSeededRng } from "./seeded-rng.js";

export const TILE_WALL = 1;
export const TILE_FLOOR = 0;

export function tileKey(x, y) {
  return x + "," + y;
}

const STEP_DIRS = [
  { x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 },
];

export function carveMazeTiles(cols, rows, rng, braidChance) {
  const tiles = new Uint8Array(cols * rows).fill(TILE_WALL);
  const at = (x, y) => y * cols + x;
  const stack = [{ x: 1, y: 1 }];
  tiles[at(1, 1)] = TILE_FLOOR;
  while (stack.length > 0) {
    const cell = stack[stack.length - 1];
    const options = [];
    for (const dir of STEP_DIRS) {
      const nx = cell.x + dir.x * 2;
      const ny = cell.y + dir.y * 2;
      if (nx > 0 && ny > 0 && nx < cols - 1 && ny < rows - 1 && tiles[at(nx, ny)] === TILE_WALL) {
        options.push({ nx, ny, wx: cell.x + dir.x, wy: cell.y + dir.y });
      }
    }
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const chosen = rng.pick(options);
    tiles[at(chosen.wx, chosen.wy)] = TILE_FLOOR;
    tiles[at(chosen.nx, chosen.ny)] = TILE_FLOOR;
    stack.push({ x: chosen.nx, y: chosen.ny });
  }
  // Braiding knocks out a few interior walls so the hall has loops:
  // a wrong turn can circle back instead of always ending in a dead end.
  for (let y = 1; y < rows - 1; y++) {
    for (let x = 1; x < cols - 1; x++) {
      if (tiles[at(x, y)] !== TILE_WALL) continue;
      const horizontal = tiles[at(x - 1, y)] === TILE_FLOOR && tiles[at(x + 1, y)] === TILE_FLOOR;
      const vertical = tiles[at(x, y - 1)] === TILE_FLOOR && tiles[at(x, y + 1)] === TILE_FLOOR;
      if ((horizontal || vertical) && rng.chance(braidChance)) {
        tiles[at(x, y)] = TILE_FLOOR;
      }
    }
  }
  return tiles;
}

export function breadthFirstDistances(tiles, cols, rows, start, blocked) {
  const dist = new Map();
  const queue = [start];
  dist.set(tileKey(start.x, start.y), 0);
  for (let head = 0; head < queue.length; head++) {
    const cell = queue[head];
    const d = dist.get(tileKey(cell.x, cell.y));
    for (const dir of STEP_DIRS) {
      const nx = cell.x + dir.x;
      const ny = cell.y + dir.y;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      if (tiles[ny * cols + nx] === TILE_WALL) continue;
      const key = tileKey(nx, ny);
      if (dist.has(key) || (blocked && blocked.has(key))) continue;
      dist.set(key, d + 1);
      queue.push({ x: nx, y: ny });
    }
  }
  return dist;
}

export function findPathTiles(tiles, cols, rows, start, goal, blocked) {
  const cameFrom = new Map();
  const queue = [start];
  cameFrom.set(tileKey(start.x, start.y), null);
  for (let head = 0; head < queue.length; head++) {
    const cell = queue[head];
    if (cell.x === goal.x && cell.y === goal.y) break;
    for (const dir of STEP_DIRS) {
      const nx = cell.x + dir.x;
      const ny = cell.y + dir.y;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      if (tiles[ny * cols + nx] === TILE_WALL) continue;
      const key = tileKey(nx, ny);
      if (cameFrom.has(key) || (blocked && blocked.has(key))) continue;
      cameFrom.set(key, cell);
      queue.push({ x: nx, y: ny });
    }
  }
  if (!cameFrom.has(tileKey(goal.x, goal.y))) return null;
  const path = [];
  let cursor = goal;
  while (cursor) {
    path.push(cursor);
    cursor = cameFrom.get(tileKey(cursor.x, cursor.y));
  }
  return path.reverse();
}

function floorNeighbours(tiles, cols, rows, x, y) {
  let count = 0;
  for (const dir of STEP_DIRS) {
    const nx = x + dir.x;
    const ny = y + dir.y;
    if (nx >= 0 && ny >= 0 && nx < cols && ny < rows && tiles[ny * cols + nx] === TILE_FLOOR) count++;
  }
  return count;
}

export function generateHall(level) {
  const rng = makeSeededRng(level.seed);
  const { cols, rows } = level;
  const tiles = carveMazeTiles(cols, rows, rng, level.braid);
  const start = { x: 1, y: 1 };
  const fromStart = breadthFirstDistances(tiles, cols, rows, start, null);
  // The Dawn Gate stands on the floor tile farthest from the entrance.
  let exit = { x: cols - 2, y: rows - 2 };
  let bestDist = -1;
  for (const [key, d] of fromStart) {
    if (d > bestDist) {
      bestDist = d;
      const [x, y] = key.split(",").map(Number);
      exit = { x, y };
    }
  }
  const solution = findPathTiles(tiles, cols, rows, start, exit, null);
  const onSolution = new Set(solution.map((c) => tileKey(c.x, c.y)));
  const reserved = new Set([tileKey(start.x, start.y), tileKey(exit.x, exit.y)]);

  // Tide-doors sit on the true route, spread along it.
  const doors = [];
  for (let i = 0; i < level.doors; i++) {
    const fraction = (i + 1) / (level.doors + 1);
    let index = Math.floor(solution.length * fraction);
    while (index < solution.length - 2 && reserved.has(tileKey(solution[index].x, solution[index].y))) index++;
    const cell = solution[Math.min(index, solution.length - 2)];
    doors.push({ x: cell.x, y: cell.y, open: false, id: i });
    reserved.add(tileKey(cell.x, cell.y));
  }

  // Each brass key hides in a branch reachable before its door, preferring
  // dead ends off the true route, so fetching it is a real detour.
  const keys = [];
  doors.forEach((door, i) => {
    const blocked = new Set(doors.slice(i).map((d) => tileKey(d.x, d.y)));
    const reachable = breadthFirstDistances(tiles, cols, rows, start, blocked);
    const candidates = [];
    for (const [key, d] of reachable) {
      if (reserved.has(key) || d < 6) continue;
      const [x, y] = key.split(",").map(Number);
      const deadEnd = floorNeighbours(tiles, cols, rows, x, y) === 1;
      const score = d + (deadEnd ? 40 : 0) + (onSolution.has(key) ? -25 : 12) + rng.nextFloat() * 8;
      candidates.push({ x, y, score });
    }
    candidates.sort((a, b) => b.score - a.score);
    const chosen = candidates[0] || { x: 1, y: 3 };
    keys.push({ x: chosen.x, y: chosen.y, taken: false, id: i });
    reserved.add(tileKey(chosen.x, chosen.y));
  });

  const freeFloor = [];
  for (let y = 1; y < rows - 1; y++) {
    for (let x = 1; x < cols - 1; x++) {
      if (tiles[y * cols + x] !== TILE_FLOOR) continue;
      const key = tileKey(x, y);
      if (reserved.has(key)) continue;
      if ((fromStart.get(key) || 0) < 5) continue;
      freeFloor.push({ x, y, deadEnd: floorNeighbours(tiles, cols, rows, x, y) === 1, onSolution: onSolution.has(key) });
    }
  }
  const shuffled = rng.shuffle(freeFloor);
  const oilFlasks = [];
  for (const cell of shuffled) {
    if (oilFlasks.length >= level.oilFlasks) break;
    if (!cell.deadEnd && oilFlasks.length < level.oilFlasks - 1) continue;
    oilFlasks.push({ x: cell.x, y: cell.y, taken: false });
    reserved.add(tileKey(cell.x, cell.y));
  }
  const floodTraps = [];
  for (const cell of shuffled) {
    if (floodTraps.length >= level.floodTraps) break;
    if (reserved.has(tileKey(cell.x, cell.y)) || cell.deadEnd) continue;
    floodTraps.push({ x: cell.x, y: cell.y, sprungAt: -99 });
    reserved.add(tileKey(cell.x, cell.y));
  }

  // Wardens patrol between two far-apart floor tiles along a real path.
  const sentries = [];
  for (let i = 0; i < level.sentries; i++) {
    const pool = shuffled.filter((c) => (fromStart.get(tileKey(c.x, c.y)) || 0) > solution.length * 0.35);
    const a = pool[(i * 7) % Math.max(1, pool.length)] || exit;
    const fromA = breadthFirstDistances(tiles, cols, rows, a, null);
    let b = a;
    let far = -1;
    for (const [key, d] of fromA) {
      if (d > far && d < solution.length * 0.8) {
        far = d;
        const [x, y] = key.split(",").map(Number);
        b = { x, y };
      }
    }
    const route = findPathTiles(tiles, cols, rows, a, b, null) || [a];
    sentries.push({ route, leg: 0, t: rng.nextFloat(), speed: 1.55 + i * 0.25, x: a.x, y: a.y });
  }

  return { tiles, cols, rows, start, exit, solution, doors, keys, oilFlasks, floodTraps, sentries };
}
