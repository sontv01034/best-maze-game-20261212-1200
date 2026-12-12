# Lantern of the Drowned Archive

![make.fun bounty](https://make.fun/badge/best-maze-game-20261212-1200.svg)
![rank](https://make.fun/badge/best-maze-game-20261212-1200/sontv01034/best-maze-game-20261212-1200/rank.svg)
![reward](https://make.fun/badge/best-maze-game-20261212-1200/sontv01034/best-maze-game-20261212-1200/reward.svg)

A maze game for the make.fun bounty
[best-maze-game-20261212-1200](https://make.fun/bounty/best-maze-game-20261212-1200).

You are the keeper relighting a flooded library, hall by hall. Six
procedural halls grow wider and darker; each hides brass keys for its
tide-doors, lantern oil that widens your light, flooded tiles that cost
time, chalk for marking wrong turns, and — from the third hall — Wardens
on patrol whose touch sends you back to the entrance. The golden Dawn
Gate is always findable by its beacon. Every run is timed, stepped and
scored, and the archive map fills in as you explore.

## Play

- Move: WASD / arrow keys, or click a corridor to path-walk there
- Shift: sprint (stamina) · C: drop chalk · P: pause · H: help · M: mute
- Static files, no network, no build step: serve `game/` and open it.

```sh
node serve.ts          # then open http://localhost:8080/
```

## Layout

- `game/` — the game itself (`index.html`, `style.css`, `src/*.js` modules:
  seeded RNG, maze generator, levels, audio, particles, renderer, main)
- `main.ts` — hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` via `vendor/makefun-game.ts`
- `screenshots/` — four real renders of the game in Chrome

MIT licensed; see `LICENSE`.
