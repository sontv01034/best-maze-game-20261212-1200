// The six flooded halls of the archive. Each hall is wider than the last
// and adds one new pressure, so getting lost costs more every time.

export const ARCHIVE_LEVELS = [
  {
    name: "Hall 1 · The Shallow Stacks",
    cols: 17, rows: 13, seed: "shallow-stacks-11",
    doors: 1, oilFlasks: 2, floodTraps: 2, sentries: 0, chalk: 6,
    braid: 0.10, lanternTiles: 4.6,
    lesson: "Find the brass key, open the tide-door, reach the Dawn Gate.",
  },
  {
    name: "Hall 2 · Ink and Brine",
    cols: 21, rows: 15, seed: "ink-and-brine-23",
    doors: 1, oilFlasks: 3, floodTraps: 5, sentries: 0, chalk: 7,
    braid: 0.08, lanternTiles: 4.2,
    lesson: "Flooded tiles cost +4 seconds. Chalk (C) marks a wrong turn.",
  },
  {
    name: "Hall 3 · The Warden's Round",
    cols: 25, rows: 17, seed: "wardens-round-37",
    doors: 2, oilFlasks: 3, floodTraps: 7, sentries: 1, chalk: 8,
    braid: 0.07, lanternTiles: 3.9,
    lesson: "A Warden patrols. Its touch sends you back, +8 seconds.",
  },
  {
    name: "Hall 4 · Sunken Catalogues",
    cols: 29, rows: 19, seed: "sunken-catalogues-41",
    doors: 2, oilFlasks: 4, floodTraps: 10, sentries: 1, chalk: 9,
    braid: 0.06, lanternTiles: 3.6,
    lesson: "Lantern oil widens your light. Sprint (Shift) drains stamina.",
  },
  {
    name: "Hall 5 · The Deep Reading Room",
    cols: 33, rows: 21, seed: "deep-reading-room-53",
    doors: 3, oilFlasks: 4, floodTraps: 13, sentries: 2, chalk: 10,
    braid: 0.05, lanternTiles: 3.3,
    lesson: "Three tide-doors, two Wardens, and very little light.",
  },
  {
    name: "Hall 6 · Dawn Under Water",
    cols: 37, rows: 23, seed: "dawn-under-water-67",
    doors: 3, oilFlasks: 5, floodTraps: 16, sentries: 2, chalk: 12,
    braid: 0.04, lanternTiles: 3.0,
    lesson: "The last hall. Carry the light all the way to dawn.",
  },
];

export function levelByIndex(index) {
  return ARCHIVE_LEVELS[Math.min(index, ARCHIVE_LEVELS.length - 1)];
}
