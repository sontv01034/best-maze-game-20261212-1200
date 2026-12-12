// Lantern of the Drowned Archive — game state and play.
// You are the keeper relighting a flooded library, hall by hall: fetch
// brass keys, open tide-doors, chalk your wrong turns, dodge flooded
// tiles and patrolling Wardens, and reach the golden Dawn Gate. Every
// run is timed, stepped and scored, and the archive map fills as you go.

import { ARCHIVE_LEVELS, levelByIndex } from "./archive-levels.js";
import { TILE_WALL, tileKey, generateHall, findPathTiles } from "./maze-generator.js";
import { LanternAudio } from "./lantern-audio.js";
import { SparkParticles } from "./spark-particles.js";
import {
  BOARD_WIDTH, BOARD_HEIGHT, SIDEBAR_BUTTONS,
  mazeGeometry, tileCentre, drawScene,
} from "./archive-renderer.js";

const canvas = document.getElementById("board");
const ctx = canvas.getContext("2d");
const audio = new LanternAudio();

const state = {
  mode: "title",
  levelIndex: 0,
  level: ARCHIVE_LEVELS[0],
  hall: null,
  player: { x: 1.5, y: 1.5 },
  facing: { x: 1, y: 0 },
  walkPhase: 0,
  keysHeld: 0,
  chalkLeft: 0,
  chalkMarks: [],
  trail: [],
  explored: new Set(),
  exploredFloor: 0,
  totalFloor: 1,
  elapsedSeconds: 0,
  penaltySeconds: 0,
  steps: 0,
  score: 0,
  totalScore: 0,
  pickupScore: 0,
  stamina: 1,
  oilSecondsLeft: 0,
  lanternTiles: 4.6,
  message: "",
  messageUntil: 0,
  particles: new SparkParticles(),
  walkQueue: [],
  lastTileKey: "",
  bumpCooldownUntil: 0,
  wardenGraceUntil: 0,
};

const heldKeys = new Set();
let lastFrameAt = performance.now();

function say(text, seconds = 2.6) {
  state.message = text;
  state.messageUntil = performance.now() + seconds * 1000;
}

function startHall(index, keepTotal) {
  state.levelIndex = Math.min(index, ARCHIVE_LEVELS.length - 1);
  state.level = levelByIndex(state.levelIndex);
  state.hall = generateHall(state.level);
  state.player = { x: state.hall.start.x + 0.5, y: state.hall.start.y + 0.5 };
  state.facing = { x: 1, y: 0 };
  state.keysHeld = 0;
  state.chalkLeft = state.level.chalk;
  state.chalkMarks = [];
  state.trail = [{ x: state.hall.start.x, y: state.hall.start.y }];
  state.explored = new Set();
  state.exploredFloor = 0;
  state.totalFloor = 0;
  for (let i = 0; i < state.hall.tiles.length; i++) {
    if (state.hall.tiles[i] !== TILE_WALL) state.totalFloor++;
  }
  state.elapsedSeconds = 0;
  state.penaltySeconds = 0;
  state.steps = 0;
  state.pickupScore = 0;
  state.stamina = 1;
  state.oilSecondsLeft = 0;
  state.lanternTiles = state.level.lanternTiles;
  state.walkQueue = [];
  state.lastTileKey = tileKey(state.hall.start.x, state.hall.start.y);
  state.particles.clear();
  if (!keepTotal) state.totalScore = 0;
  revealAroundPlayer();
  updateScore();
  say(state.level.lesson, 4.2);
}

function revealAroundPlayer() {
  const radius = Math.max(2.1, state.lanternTiles * 0.62);
  const centreX = Math.floor(state.player.x);
  const centreY = Math.floor(state.player.y);
  const reach = Math.ceil(radius);
  for (let y = centreY - reach; y <= centreY + reach; y++) {
    for (let x = centreX - reach; x <= centreX + reach; x++) {
      if (x < 0 || y < 0 || x >= state.hall.cols || y >= state.hall.rows) continue;
      if (Math.hypot(x + 0.5 - state.player.x, y + 0.5 - state.player.y) > radius) continue;
      const key = tileKey(x, y);
      if (!state.explored.has(key)) {
        state.explored.add(key);
        if (state.hall.tiles[y * state.hall.cols + x] !== TILE_WALL) state.exploredFloor++;
      }
    }
  }
}

function updateScore() {
  const base = 1000 + state.levelIndex * 350;
  const exploredBonus = Math.round((state.exploredFloor / Math.max(1, state.totalFloor)) * 220);
  state.score = base - state.elapsedSeconds * 2.2 - state.steps * 1.1 + state.pickupScore + exploredBonus;
}

function isSolidTile(x, y) {
  if (x < 0 || y < 0 || x >= state.hall.cols || y >= state.hall.rows) return true;
  if (state.hall.tiles[y * state.hall.cols + x] === TILE_WALL) return true;
  for (const door of state.hall.doors) {
    if (!door.open && door.x === x && door.y === y) return true;
  }
  return false;
}

function circleHitsWall(px, py, radius) {
  const minX = Math.floor(px - radius);
  const maxX = Math.floor(px + radius);
  const minY = Math.floor(py - radius);
  const maxY = Math.floor(py + radius);
  for (let ty = minY; ty <= maxY; ty++) {
    for (let tx = minX; tx <= maxX; tx++) {
      if (!isSolidTile(tx, ty)) continue;
      const nearestX = Math.max(tx, Math.min(px, tx + 1));
      const nearestY = Math.max(ty, Math.min(py, ty + 1));
      if (Math.hypot(px - nearestX, py - nearestY) < radius) return true;
    }
  }
  return false;
}

function tryMove(dx, dy, dt, speed) {
  const radius = 0.30;
  const nextX = state.player.x + dx * speed * dt;
  const nextY = state.player.y + dy * speed * dt;
  let moved = false;
  if (!circleHitsWall(nextX, state.player.y, radius)) {
    state.player.x = nextX;
    moved = true;
  }
  if (!circleHitsWall(state.player.x, nextY, radius)) {
    state.player.y = nextY;
    moved = true;
  }
  if ((dx !== 0 || dy !== 0) && !moved && performance.now() > state.bumpCooldownUntil) {
    state.bumpCooldownUntil = performance.now() + 350;
    audio.wallBump();
    checkLockedDoorAhead(dx, dy);
  }
  return moved;
}

function checkLockedDoorAhead(dx, dy) {
  const aheadX = Math.floor(state.player.x + dx * 0.75);
  const aheadY = Math.floor(state.player.y + dy * 0.75);
  for (const door of state.hall.doors) {
    if (!door.open && door.x === aheadX && door.y === aheadY) {
      if (state.keysHeld > 0) openDoor(door);
      else {
        audio.lockedDoor();
        say("Locked tide-door — find a brass key first.");
      }
    }
  }
}

function openDoor(door) {
  door.open = true;
  state.keysHeld--;
  state.pickupScore += 120;
  audio.tideDoorOpens();
  const geometry = mazeGeometry(state.hall);
  const centre = tileCentre(geometry, door.x, door.y);
  state.particles.burst(centre.x, centre.y, { count: 26, colours: ["#ffd97a", "#7fd8c7", "#fff3c4"] });
  say("Tide-door opened. The water sighs through.");
  updateScore();
}

function playerTile() {
  return { x: Math.floor(state.player.x), y: Math.floor(state.player.y) };
}

function onEnterTile(tile) {
  state.steps++;
  state.trail.push({ x: tile.x, y: tile.y });
  if (state.trail.length > 400) state.trail.shift();
  const geometry = mazeGeometry(state.hall);
  const centre = tileCentre(geometry, tile.x, tile.y);

  for (const key of state.hall.keys) {
    if (!key.taken && key.x === tile.x && key.y === tile.y) {
      key.taken = true;
      state.keysHeld++;
      state.pickupScore += 150;
      audio.brassKey();
      state.particles.burst(centre.x, centre.y, { count: 22 });
      say("Brass key taken — a tide-door will open now.");
    }
  }
  for (const flask of state.hall.oilFlasks) {
    if (!flask.taken && flask.x === tile.x && flask.y === tile.y) {
      flask.taken = true;
      state.oilSecondsLeft = 18;
      state.pickupScore += 60;
      audio.oilFlask();
      state.particles.burst(centre.x, centre.y, { count: 18, colours: ["#ffb84d", "#ffe1a1"] });
      say("Lantern oil — your light widens for 18s.");
    }
  }
  for (const trap of state.hall.floodTraps) {
    if (trap.x === tile.x && trap.y === tile.y && state.elapsedSeconds - trap.sprungAt > 3) {
      trap.sprungAt = state.elapsedSeconds;
      state.elapsedSeconds += 4;
      state.penaltySeconds += 4;
      audio.floodSplash();
      state.particles.burst(centre.x, centre.y, {
        count: 26, colours: ["#7cc4ea", "#2e7fb8", "#dff2ff"], gravity: 220, speed: 120,
      });
      say("Flooded tile! +4 seconds. Wrong turns cost.");
    }
  }
  // Standing next to a tide-door with a key opens it too.
  for (const door of state.hall.doors) {
    if (door.open) continue;
    if (Math.abs(door.x - tile.x) + Math.abs(door.y - tile.y) === 1 && state.keysHeld > 0) {
      openDoor(door);
    }
  }
  if (tile.x === state.hall.exit.x && tile.y === state.hall.exit.y) {
    finishHall(centre);
  }
  updateScore();
}

function finishHall(centre) {
  state.mode = "won";
  state.pickupScore += 300;
  updateScore();
  state.totalScore += Math.max(0, Math.round(state.score));
  audio.dawnGateReached();
  state.particles.burst(centre.x, centre.y, {
    count: 110, colours: ["#ffd97a", "#fff3c4", "#ffb84d", "#7fd8c7"], speed: 190, life: 1.5,
  });
}

function updateWardens(dt) {
  for (const sentry of state.hall.sentries) {
    if (sentry.route.length < 2) continue;
    sentry.t += dt * sentry.speed;
    while (sentry.t >= 1) {
      sentry.t -= 1;
      sentry.leg += sentry.direction || 1;
      if (sentry.leg >= sentry.route.length - 1) {
        sentry.leg = sentry.route.length - 1;
        sentry.direction = -1;
      } else if (sentry.leg <= 0) {
        sentry.leg = 0;
        sentry.direction = 1;
      }
    }
    const from = sentry.route[sentry.leg];
    const to = sentry.route[sentry.leg + (sentry.direction || 1)] || from;
    sentry.x = from.x + 0.5 + (to.x - from.x) * sentry.t;
    sentry.y = from.y + 0.5 + (to.y - from.y) * sentry.t;
    const distance = Math.hypot(sentry.x - state.player.x, sentry.y - state.player.y);
    if (distance < 0.55 && performance.now() > state.wardenGraceUntil) {
      state.wardenGraceUntil = performance.now() + 2500;
      state.elapsedSeconds += 8;
      state.penaltySeconds += 8;
      state.player = { x: state.hall.start.x + 0.5, y: state.hall.start.y + 0.5 };
      state.walkQueue = [];
      state.lastTileKey = tileKey(state.hall.start.x, state.hall.start.y);
      audio.wardenTouch();
      say("The Warden caught you! Back to the entrance, +8s.");
      revealAroundPlayer();
      updateScore();
    }
  }
}

function updatePlay(dt) {
  state.elapsedSeconds += dt;
  if (state.oilSecondsLeft > 0) state.oilSecondsLeft = Math.max(0, state.oilSecondsLeft - dt);
  const targetLantern = state.level.lanternTiles + (state.oilSecondsLeft > 0 ? 1.7 : 0);
  state.lanternTiles += (targetLantern - state.lanternTiles) * Math.min(1, dt * 3);

  let dx = 0;
  let dy = 0;
  if (heldKeys.has("left")) dx -= 1;
  if (heldKeys.has("right")) dx += 1;
  if (heldKeys.has("up")) dy -= 1;
  if (heldKeys.has("down")) dy += 1;
  if (dx !== 0 || dy !== 0) {
    state.walkQueue = [];
    const length = Math.hypot(dx, dy);
    dx /= length;
    dy /= length;
  } else if (state.walkQueue.length > 0) {
    const target = state.walkQueue[0];
    const tx = target.x + 0.5 - state.player.x;
    const ty = target.y + 0.5 - state.player.y;
    const distance = Math.hypot(tx, ty);
    if (distance < 0.09) {
      state.walkQueue.shift();
    } else {
      dx = tx / distance;
      dy = ty / distance;
    }
  }

  const wantsSprint = heldKeys.has("sprint") && (dx !== 0 || dy !== 0);
  const sprinting = wantsSprint && state.stamina > 0.02;
  if (sprinting) state.stamina = Math.max(0, state.stamina - dt * 0.34);
  else state.stamina = Math.min(1, state.stamina + dt * 0.20);
  const speed = sprinting ? 6.6 : 4.3;

  if (dx !== 0 || dy !== 0) {
    if (Math.abs(dx) >= Math.abs(dy)) state.facing = { x: Math.sign(dx), y: 0 };
    else state.facing = { x: 0, y: Math.sign(dy) };
    const beforeX = state.player.x;
    const beforeY = state.player.y;
    tryMove(dx, dy, dt, speed);
    const travelled = Math.hypot(state.player.x - beforeX, state.player.y - beforeY);
    if (travelled > 0.001) {
      state.walkPhase += travelled * 9;
      if (Math.floor(state.walkPhase / Math.PI) !== Math.floor((state.walkPhase - travelled * 9) / Math.PI)) {
        audio.footstep(sprinting);
      }
    }
  }

  const tile = playerTile();
  const key = tileKey(tile.x, tile.y);
  if (key !== state.lastTileKey) {
    state.lastTileKey = key;
    onEnterTile(tile);
  }
  revealAroundPlayer();
  updateWardens(dt);
  const geometry = mazeGeometry(state.hall);
  state.particles.lanternEmber(
    geometry.originX + state.player.x * geometry.tile,
    geometry.originY + state.player.y * geometry.tile,
  );
  updateScore();
}

function dropChalk() {
  if (state.mode !== "playing") return;
  const tile = playerTile();
  if (state.chalkMarks.some((m) => m.x === tile.x && m.y === tile.y)) {
    say("Already chalked here.");
    return;
  }
  if (state.chalkLeft <= 0) {
    say("No chalk left in this hall.");
    return;
  }
  state.chalkLeft--;
  state.chalkMarks.push({ x: tile.x, y: tile.y });
  audio.chalkMark();
  say("Chalk cross dropped. Wrong turns stay marked.");
}

function beginOrAdvance() {
  audio.ensureStarted();
  if (state.mode === "title") {
    startHall(0, false);
    state.mode = "playing";
  } else if (state.mode === "won") {
    if (state.levelIndex >= ARCHIVE_LEVELS.length - 1) startHall(0, false);
    else startHall(state.levelIndex + 1, true);
    state.mode = "playing";
  } else if (state.mode === "help") {
    state.mode = "playing";
  } else if (state.mode === "paused") {
    state.mode = "playing";
  }
}

const KEY_DIRECTIONS = {
  arrowleft: "left", a: "left",
  arrowright: "right", d: "right",
  arrowup: "up", w: "up",
  arrowdown: "down", s: "down",
  shift: "sprint",
};

window.addEventListener("keydown", (event) => {
  const name = event.key.toLowerCase();
  if (["arrowleft", "arrowright", "arrowup", "arrowdown", " "].includes(name)) event.preventDefault();
  audio.ensureStarted();
  if (KEY_DIRECTIONS[name]) heldKeys.add(KEY_DIRECTIONS[name]);
  if (name === "enter" || name === " ") beginOrAdvance();
  else if (name === "p" || name === "escape") {
    if (state.mode === "playing") state.mode = "paused";
    else if (state.mode === "paused") state.mode = "playing";
  } else if (name === "h") {
    if (state.mode === "playing") state.mode = "help";
    else if (state.mode === "help") state.mode = "playing";
  } else if (name === "c") dropChalk();
  else if (name === "r" && (state.mode === "playing" || state.mode === "paused")) {
    startHall(state.levelIndex, true);
    state.mode = "playing";
  } else if (name === "m") {
    say(audio.toggleMuted() ? "Sound muted." : "Sound on.");
  }
});

window.addEventListener("keyup", (event) => {
  const name = event.key.toLowerCase();
  if (KEY_DIRECTIONS[name]) heldKeys.delete(KEY_DIRECTIONS[name]);
});

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * BOARD_WIDTH,
    y: ((event.clientY - rect.top) / rect.height) * BOARD_HEIGHT,
  };
}

canvas.addEventListener("pointerdown", (event) => {
  audio.ensureStarted();
  const point = canvasPoint(event);
  for (const button of SIDEBAR_BUTTONS) {
    if (point.x >= button.x && point.x <= button.x + button.w &&
        point.y >= button.y && point.y <= button.y + button.h) {
      if (button.id === "pause" && state.mode === "playing") state.mode = "paused";
      else if (button.id === "pause" && state.mode === "paused") state.mode = "playing";
      else if (button.id === "help" && state.mode === "playing") state.mode = "help";
      else if (button.id === "help" && state.mode === "help") state.mode = "playing";
      else if (button.id === "chalk") dropChalk();
      else if (button.id === "restart") {
        startHall(state.levelIndex, true);
        state.mode = "playing";
      }
      return;
    }
  }
  if (state.mode !== "playing") {
    beginOrAdvance();
    return;
  }
  // Click a corridor: path-walk there (through doors you can open).
  const geometry = mazeGeometry(state.hall);
  const tileX = Math.floor((point.x - geometry.originX) / geometry.tile);
  const tileY = Math.floor((point.y - geometry.originY) / geometry.tile);
  if (tileX < 0 || tileY < 0 || tileX >= state.hall.cols || tileY >= state.hall.rows) return;
  if (state.hall.tiles[tileY * state.hall.cols + tileX] === TILE_WALL) return;
  const blocked = new Set(
    state.hall.doors.filter((d) => !d.open).map((d) => tileKey(d.x, d.y)),
  );
  if (state.keysHeld > 0) blocked.clear();
  const path = findPathTiles(state.hall.tiles, state.hall.cols, state.hall.rows,
    playerTile(), { x: tileX, y: tileY }, blocked);
  if (path && path.length > 1) {
    state.walkQueue = path.slice(1);
    say("Walking there — any key takes back control.", 1.6);
  } else {
    say("No open route there yet. A key may help.");
  }
});

// Deterministic showcase states for screenshots, reached with ?shot=name.
// They use the same halls and rules, staged part-way through a real run.
function stageShowcase(name) {
  if (name === "title") {
    startHall(2, false);
    stageMidRun(0.42);
    state.mode = "title";
    return;
  }
  if (name === "cover") {
    startHall(2, false);
    stageMidRun(0.55);
    state.mode = "playing";
    say("Brass key taken — a tide-door will open now.", 30);
    return;
  }
  if (name === "deep") {
    startHall(4, false);
    stageMidRun(0.48);
    state.mode = "playing";
    say("The Warden patrols. Its touch sends you back, +8s.", 30);
    return;
  }
  if (name === "win") {
    startHall(1, false);
    stageMidRun(0.96);
    state.player = { x: state.hall.exit.x + 0.5, y: state.hall.exit.y + 0.5 };
    revealAroundPlayer();
    const geometry = mazeGeometry(state.hall);
    finishHall(tileCentre(geometry, state.hall.exit.x, state.hall.exit.y));
  }
}

function stageMidRun(fraction) {
  const solution = state.hall.solution;
  const upto = Math.max(4, Math.floor(solution.length * fraction));
  for (let i = 0; i <= upto; i++) {
    const cell = solution[i];
    state.player = { x: cell.x + 0.5, y: cell.y + 0.5 };
    revealAroundPlayer();
    state.trail.push({ x: cell.x, y: cell.y });
  }
  const here = solution[upto];
  const next = solution[Math.min(upto + 1, solution.length - 1)];
  state.facing = { x: Math.sign(next.x - here.x) || 1, y: Math.sign(next.y - here.y) };
  state.steps = upto + 14;
  state.elapsedSeconds = 47 + upto;
  state.penaltySeconds = 4;
  state.keysHeld = 1;
  if (state.hall.keys[0]) state.hall.keys[0].taken = true;
  if (state.hall.doors[0] && fraction > 0.4) state.hall.doors[0].open = true;
  state.pickupScore = 270;
  state.chalkLeft = Math.max(0, state.level.chalk - 2);
  const chalkCell = solution[Math.floor(upto * 0.45)];
  const chalkCell2 = solution[Math.floor(upto * 0.75)];
  state.chalkMarks = [{ x: chalkCell.x, y: chalkCell.y }, { x: chalkCell2.x, y: chalkCell2.y }];
  state.oilSecondsLeft = 11;
  state.lanternTiles = state.level.lanternTiles + 1.7;
  state.lastTileKey = tileKey(here.x, here.y);
  updateScore();
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastFrameAt) / 1000);
  lastFrameAt = now;
  if (state.mode === "playing") updatePlay(dt);
  state.particles.update(dt);
  drawScene(ctx, state, now);
  requestAnimationFrame(frame);
}

startHall(0, false);
state.mode = "title";
const shotName = new URLSearchParams(window.location.search).get("shot");
if (shotName) stageShowcase(shotName);

// A small read-only handle so automated checks can verify a run headlessly.
window.__drownedArchive = {
  snapshot() {
    return {
      mode: state.mode,
      levelIndex: state.levelIndex,
      steps: state.steps,
      score: Math.round(state.score),
      exploredFloor: state.exploredFloor,
      totalFloor: state.totalFloor,
      solutionLength: state.hall.solution.length,
      doors: state.hall.doors.length,
      keys: state.hall.keys.length,
    };
  },
};

requestAnimationFrame(frame);
