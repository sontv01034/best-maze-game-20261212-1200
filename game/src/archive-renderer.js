// Drawing the flooded archive: stone shelf-walls, watery floors, the
// keeper's lantern light, the golden Dawn Gate, a minimap that fills in
// as halls are explored, and every screen (title, help, pause, victory).

import { TILE_WALL, tileKey } from "./maze-generator.js";

export const BOARD_WIDTH = 1280;
export const BOARD_HEIGHT = 800;
export const MAZE_BOX = { x: 22, y: 82, w: 884, h: 656 };
export const SIDEBAR = { x: 926, y: 82, w: 332, h: 656 };

export const SIDEBAR_BUTTONS = [
  { id: "pause", label: "Pause  (P)", x: 942, y: 646, w: 144, h: 38 },
  { id: "help", label: "Help  (H)", x: 1098, y: 646, w: 144, h: 38 },
  { id: "chalk", label: "Chalk  (C)", x: 942, y: 692, w: 144, h: 38 },
  { id: "restart", label: "Restart hall", x: 1098, y: 692, w: 144, h: 38 },
];

const PALETTE = {
  deepWater: "#081a26",
  panel: "#0d2635",
  panelEdge: "#2b4a55",
  parchment: "#f2e3bb",
  softText: "#b9d2c6",
  brass: "#e8b64c",
  dawnGold: "#ffd97a",
  lanternAmber: "#ffb84d",
  keeperCloak: "#1f7a6d",
  wardenViolet: "#8d6fd1",
  floodBlue: "#2e7fb8",
};

export function mazeGeometry(hall) {
  const tile = Math.floor(Math.min(MAZE_BOX.w / hall.cols, MAZE_BOX.h / hall.rows));
  const width = tile * hall.cols;
  const height = tile * hall.rows;
  return {
    tile,
    originX: MAZE_BOX.x + Math.floor((MAZE_BOX.w - width) / 2),
    originY: MAZE_BOX.y + Math.floor((MAZE_BOX.h - height) / 2),
    width,
    height,
  };
}

export function tileCentre(geometry, x, y) {
  return {
    x: geometry.originX + (x + 0.5) * geometry.tile,
    y: geometry.originY + (y + 0.5) * geometry.tile,
  };
}

function tileVariation(x, y) {
  let h = (x * 374761393 + y * 668265263) >>> 0;
  h = Math.imul(h ^ (h >> 13), 1274126177);
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}

function roundedRect(ctx, x, y, w, h, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawBackdrop(ctx, now) {
  const gradient = ctx.createLinearGradient(0, 0, 0, BOARD_HEIGHT);
  gradient.addColorStop(0, "#0a2233");
  gradient.addColorStop(0.55, "#071826");
  gradient.addColorStop(1, "#05121d");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, BOARD_WIDTH, BOARD_HEIGHT);
  ctx.strokeStyle = "rgba(94, 160, 175, 0.10)";
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 26; i++) {
    const y = 30 + i * 31 + Math.sin(now * 0.0004 + i) * 3;
    ctx.beginPath();
    for (let x = 0; x <= BOARD_WIDTH; x += 64) {
      const waveY = y + Math.sin(x * 0.012 + i * 1.7 + now * 0.0006) * 3;
      if (x === 0) ctx.moveTo(x, waveY);
      else ctx.lineTo(x, waveY);
    }
    ctx.stroke();
  }
}

function drawTopBar(ctx, state) {
  ctx.fillStyle = "rgba(9, 30, 43, 0.92)";
  roundedRect(ctx, 22, 14, 1236, 56, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillStyle = PALETTE.dawnGold;
  ctx.font = "bold 25px Georgia, serif";
  ctx.fillText("Lantern of the Drowned Archive", 42, 43);
  const stats = [
    ["HALL", String(state.levelIndex + 1) + " / 6"],
    ["TIME", formatClock(state.elapsedSeconds)],
    ["STEPS", String(state.steps)],
    ["SCORE", String(Math.max(0, Math.round(state.score)))],
  ];
  let x = 560;
  for (const [label, value] of stats) {
    ctx.fillStyle = "#7fa79b";
    ctx.font = "bold 13px Georgia, serif";
    ctx.fillText(label, x, 30);
    ctx.fillStyle = PALETTE.parchment;
    ctx.font = "bold 26px Georgia, serif";
    ctx.fillText(value, x, 54);
    x += label === "TIME" ? 150 : 132;
  }
  ctx.fillStyle = "#7fa79b";
  ctx.font = "bold 13px Georgia, serif";
  ctx.fillText("BRASS KEYS", 1108, 30);
  for (let i = 0; i < Math.max(1, state.hall.keys.length); i++) {
    drawBrassKeyIcon(ctx, 1124 + i * 38, 54, 13, i < state.keysHeld ? 1 : 0.22);
  }
}

export function formatClock(totalSeconds) {
  const whole = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(whole / 60);
  const seconds = whole % 60;
  return minutes + ":" + String(seconds).padStart(2, "0");
}

export function drawBrassKeyIcon(ctx, cx, cy, size, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = PALETTE.brass;
  ctx.fillStyle = PALETTE.brass;
  ctx.lineWidth = Math.max(2, size * 0.22);
  ctx.beginPath();
  ctx.arc(cx - size * 0.45, cy, size * 0.42, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - size * 0.05, cy);
  ctx.lineTo(cx + size * 0.85, cy);
  ctx.stroke();
  ctx.fillRect(cx + size * 0.45, cy, size * 0.18, size * 0.45);
  ctx.fillRect(cx + size * 0.75, cy, size * 0.18, size * 0.6);
  ctx.restore();
}

function drawFloorTile(ctx, px, py, tile, brightness, variation) {
  const base = 24 + variation * 12;
  const r = Math.round((base + 10) * brightness);
  const g = Math.round((base + 44) * brightness);
  const b = Math.round((base + 52) * brightness);
  ctx.fillStyle = "rgb(" + r + "," + g + "," + b + ")";
  ctx.fillRect(px, py, tile, tile);
  ctx.strokeStyle = "rgba(10, 26, 34, " + (0.35 * brightness + 0.1) + ")";
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, tile - 1, tile - 1);
  if (variation > 0.72) {
    ctx.strokeStyle = "rgba(140, 200, 205, " + 0.16 * brightness + ")";
    ctx.beginPath();
    ctx.arc(px + tile * (0.3 + variation * 0.4), py + tile * 0.62, tile * 0.16, 0.2, Math.PI * 1.25);
    ctx.stroke();
  }
}

function drawWallTile(ctx, px, py, tile, brightness, variation) {
  const lift = 0.55 + brightness * 0.65;
  const r = Math.round((26 + variation * 16) * lift);
  const g = Math.round((62 + variation * 22) * lift);
  const b = Math.round((72 + variation * 24) * lift);
  ctx.fillStyle = "rgb(" + r + "," + g + "," + b + ")";
  ctx.fillRect(px, py, tile, tile);
  // A lit top edge makes every corridor read at a glance.
  ctx.fillStyle = "rgba(168, 220, 205, " + (0.20 + brightness * 0.38) + ")";
  ctx.fillRect(px, py, tile, Math.max(2, tile * 0.13));
  ctx.fillStyle = "rgba(4, 14, 20, " + (0.28 + brightness * 0.2) + ")";
  ctx.fillRect(px, py + tile - Math.max(2, tile * 0.12), tile, Math.max(2, tile * 0.12));
  // Faint book-spines on some shelf-walls: this was a library once.
  if (variation > 0.45 && tile >= 20) {
    const spineColours = ["#7a4a3a", "#3f6d5a", "#715f2e", "#4a5578"];
    for (let i = 0; i < 3; i++) {
      ctx.globalAlpha = 0.25 + brightness * 0.45;
      ctx.fillStyle = spineColours[Math.floor(variation * 97 + i * 3) % spineColours.length];
      const spineW = Math.max(2, tile * 0.13);
      ctx.fillRect(px + tile * 0.16 + i * tile * 0.24, py + tile * 0.3, spineW, tile * 0.48);
    }
    ctx.globalAlpha = 1;
  }
}

function drawDawnGate(ctx, centre, tile, now) {
  const pulse = 0.75 + Math.sin(now * 0.004) * 0.25;
  const glow = ctx.createRadialGradient(centre.x, centre.y, 2, centre.x, centre.y, tile * 2.4);
  glow.addColorStop(0, "rgba(255, 217, 122, " + 0.55 * pulse + ")");
  glow.addColorStop(1, "rgba(255, 184, 77, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(centre.x, centre.y, tile * 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 217, 122, " + 0.5 * pulse + ")";
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2 + now * 0.00035;
    ctx.beginPath();
    ctx.moveTo(centre.x + Math.cos(angle) * tile * 0.62, centre.y + Math.sin(angle) * tile * 0.62);
    ctx.lineTo(centre.x + Math.cos(angle) * tile * (0.85 + pulse * 0.18), centre.y + Math.sin(angle) * tile * (0.85 + pulse * 0.18));
    ctx.stroke();
  }
  const w = tile * 0.78;
  const h = tile * 0.96;
  ctx.fillStyle = "#5c4212";
  roundedRect(ctx, centre.x - w / 2, centre.y - h / 2, w, h, w * 0.42);
  ctx.fill();
  const inner = ctx.createLinearGradient(0, centre.y - h / 2, 0, centre.y + h / 2);
  inner.addColorStop(0, "#fff3c4");
  inner.addColorStop(0.6, "#ffd97a");
  inner.addColorStop(1, "#ff9d45");
  ctx.fillStyle = inner;
  roundedRect(ctx, centre.x - w / 2 + 3, centre.y - h / 2 + 3, w - 6, h - 6, w * 0.38);
  ctx.fill();
  ctx.fillStyle = "#7a5210";
  ctx.beginPath();
  ctx.arc(centre.x, centre.y + h * 0.08, tile * 0.13, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(centre.x - tile * 0.13, centre.y + h * 0.08, tile * 0.26, 2.5);
  ctx.fillStyle = "#fff8dc";
  ctx.font = "bold " + Math.max(11, Math.round(tile * 0.34)) + "px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("EXIT", centre.x, centre.y - h * 0.72);
}

function drawTideDoor(ctx, centre, tile, door) {
  const w = tile * 0.92;
  const h = tile * 0.92;
  ctx.save();
  if (door.open) ctx.globalAlpha = 0.28;
  ctx.fillStyle = door.open ? "#274b4a" : "#6e4f16";
  roundedRect(ctx, centre.x - w / 2, centre.y - h / 2, w, h, 4);
  ctx.fill();
  ctx.strokeStyle = door.open ? "#3f7a6d" : PALETTE.brass;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.strokeStyle = door.open ? "rgba(120,200,180,0.7)" : "#2e2008";
  ctx.lineWidth = Math.max(2, tile * 0.09);
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(centre.x + i * w * 0.28, centre.y - h * 0.38);
    ctx.lineTo(centre.x + i * w * 0.28, centre.y + h * 0.38);
    ctx.stroke();
  }
  if (!door.open) {
    ctx.fillStyle = PALETTE.dawnGold;
    ctx.beginPath();
    ctx.arc(centre.x, centre.y, tile * 0.17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#4a3408";
    ctx.beginPath();
    ctx.arc(centre.x, centre.y - tile * 0.03, tile * 0.055, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(centre.x - tile * 0.028, centre.y, tile * 0.056, tile * 0.11);
  }
  ctx.restore();
}

function drawOilFlask(ctx, centre, tile, now) {
  const bob = Math.sin(now * 0.005 + centre.x) * 1.6;
  const glow = ctx.createRadialGradient(centre.x, centre.y + bob, 1, centre.x, centre.y + bob, tile * 0.8);
  glow.addColorStop(0, "rgba(255, 184, 77, 0.5)");
  glow.addColorStop(1, "rgba(255, 184, 77, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(centre.x, centre.y + bob, tile * 0.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#c96a1e";
  roundedRect(ctx, centre.x - tile * 0.17, centre.y - tile * 0.12 + bob, tile * 0.34, tile * 0.42, tile * 0.12);
  ctx.fill();
  ctx.fillStyle = "#ffe1a1";
  ctx.fillRect(centre.x - tile * 0.17, centre.y + tile * 0.08 + bob, tile * 0.34, tile * 0.1);
  ctx.fillStyle = "#7a4a21";
  ctx.fillRect(centre.x - tile * 0.07, centre.y - tile * 0.26 + bob, tile * 0.14, tile * 0.15);
}

function drawFloodTrap(ctx, px, py, tile, now, sprung) {
  ctx.fillStyle = sprung ? "rgba(70, 160, 220, 0.75)" : "rgba(46, 127, 184, 0.55)";
  roundedRect(ctx, px + 2, py + 2, tile - 4, tile - 4, 5);
  ctx.fill();
  ctx.strokeStyle = "rgba(190, 230, 255, 0.85)";
  ctx.lineWidth = 1.8;
  for (let row = 0; row < 2; row++) {
    ctx.beginPath();
    const baseY = py + tile * (0.36 + row * 0.3);
    for (let x = 0; x <= tile - 8; x += 4) {
      const waveY = baseY + Math.sin((x + now * 0.08) * 0.35 + row * 2) * 1.6;
      if (x === 0) ctx.moveTo(px + 4 + x, waveY);
      else ctx.lineTo(px + 4 + x, waveY);
    }
    ctx.stroke();
  }
}

function drawKeeper(ctx, x, y, tile, facing, walkPhase, now) {
  const bob = Math.abs(Math.sin(walkPhase)) * tile * 0.05;
  const lanternSwing = Math.sin(now * 0.004 + walkPhase * 0.6) * tile * 0.07;
  const lanternX = x + facing.x * tile * 0.34 + lanternSwing;
  const lanternY = y + tile * 0.08 + bob * 0.4;
  ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
  ctx.beginPath();
  ctx.ellipse(x, y + tile * 0.36, tile * 0.3, tile * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cloak.
  ctx.fillStyle = PALETTE.keeperCloak;
  ctx.beginPath();
  ctx.moveTo(x, y - tile * 0.42 - bob);
  ctx.quadraticCurveTo(x + tile * 0.36, y - tile * 0.1, x + tile * 0.3, y + tile * 0.36);
  ctx.quadraticCurveTo(x, y + tile * 0.46, x - tile * 0.3, y + tile * 0.36);
  ctx.quadraticCurveTo(x - tile * 0.36, y - tile * 0.1, x, y - tile * 0.42 - bob);
  ctx.fill();
  ctx.strokeStyle = "#0e4a41";
  ctx.lineWidth = 2;
  ctx.stroke();
  // Hood and face.
  ctx.fillStyle = "#155e52";
  ctx.beginPath();
  ctx.arc(x, y - tile * 0.28 - bob, tile * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f0c8a0";
  ctx.beginPath();
  ctx.arc(x + facing.x * tile * 0.05, y - tile * 0.24 - bob, tile * 0.155, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#20302c";
  ctx.beginPath();
  ctx.arc(x + facing.x * tile * 0.1 - tile * 0.055, y - tile * 0.26 - bob, 1.7, 0, Math.PI * 2);
  ctx.arc(x + facing.x * tile * 0.1 + tile * 0.055, y - tile * 0.26 - bob, 1.7, 0, Math.PI * 2);
  ctx.fill();
  // Arm to the lantern.
  ctx.strokeStyle = "#155e52";
  ctx.lineWidth = Math.max(3, tile * 0.11);
  ctx.beginPath();
  ctx.moveTo(x + facing.x * tile * 0.16, y - tile * 0.02);
  ctx.lineTo(lanternX, lanternY - tile * 0.16);
  ctx.stroke();
  // The lantern itself.
  const flicker = 0.85 + Math.sin(now * 0.017) * 0.15;
  const glow = ctx.createRadialGradient(lanternX, lanternY, 1, lanternX, lanternY, tile * 1.15);
  glow.addColorStop(0, "rgba(255, 207, 125, " + 0.65 * flicker + ")");
  glow.addColorStop(1, "rgba(255, 184, 77, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(lanternX, lanternY, tile * 1.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#3a2c10";
  roundedRect(ctx, lanternX - tile * 0.13, lanternY - tile * 0.17, tile * 0.26, tile * 0.36, 3);
  ctx.fill();
  ctx.fillStyle = "#ffd97a";
  roundedRect(ctx, lanternX - tile * 0.09, lanternY - tile * 0.11, tile * 0.18, tile * 0.24, 2);
  ctx.fill();
  ctx.fillStyle = "#fff3c4";
  ctx.beginPath();
  ctx.arc(lanternX, lanternY, tile * 0.05, 0, Math.PI * 2);
  ctx.fill();
}

function drawWarden(ctx, x, y, tile, now) {
  const sway = Math.sin(now * 0.003 + x * 0.05) * tile * 0.05;
  ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
  ctx.beginPath();
  ctx.ellipse(x, y + tile * 0.4, tile * 0.3, tile * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#2c2444";
  ctx.beginPath();
  ctx.moveTo(x + sway, y - tile * 0.52);
  ctx.quadraticCurveTo(x + tile * 0.34, y, x + tile * 0.26, y + tile * 0.4);
  ctx.quadraticCurveTo(x, y + tile * 0.48, x - tile * 0.26, y + tile * 0.4);
  ctx.quadraticCurveTo(x - tile * 0.34, y, x + sway, y - tile * 0.52);
  ctx.fill();
  ctx.strokeStyle = PALETTE.wardenViolet;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Pale oval mask.
  ctx.fillStyle = "#e8e2f2";
  ctx.beginPath();
  ctx.ellipse(x + sway, y - tile * 0.34, tile * 0.16, tile * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#241b3d";
  ctx.beginPath();
  ctx.arc(x + sway - tile * 0.06, y - tile * 0.37, 2, 0, Math.PI * 2);
  ctx.arc(x + sway + tile * 0.06, y - tile * 0.37, 2, 0, Math.PI * 2);
  ctx.fill();
  // Violet lantern.
  const lx = x - tile * 0.36;
  const ly = y + tile * 0.12;
  const glow = ctx.createRadialGradient(lx, ly, 1, lx, ly, tile * 0.85);
  glow.addColorStop(0, "rgba(141, 111, 209, 0.55)");
  glow.addColorStop(1, "rgba(141, 111, 209, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(lx, ly, tile * 0.85, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#c9b3ff";
  roundedRect(ctx, lx - tile * 0.09, ly - tile * 0.13, tile * 0.18, tile * 0.26, 3);
  ctx.fill();
}

function drawMazeHall(ctx, state, now) {
  const hall = state.hall;
  const geometry = mazeGeometry(hall);
  const { tile } = geometry;
  ctx.fillStyle = "rgba(6, 20, 29, 0.9)";
  roundedRect(ctx, MAZE_BOX.x - 6, MAZE_BOX.y - 6, MAZE_BOX.w + 12, MAZE_BOX.h + 12, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const playerTileX = state.player.x;
  const playerTileY = state.player.y;
  for (let y = 0; y < hall.rows; y++) {
    for (let x = 0; x < hall.cols; x++) {
      const px = geometry.originX + x * tile;
      const py = geometry.originY + y * tile;
      const explored = state.explored.has(tileKey(x, y));
      const distance = Math.hypot(x + 0.5 - playerTileX, y + 0.5 - playerTileY);
      const lanternReach = state.lanternTiles;
      let brightness;
      if (distance <= lanternReach) brightness = 1 - (distance / lanternReach) * 0.35;
      else if (explored) brightness = 0.52;
      else brightness = 0.30;
      const variation = tileVariation(x, y);
      if (hall.tiles[y * hall.cols + x] === TILE_WALL) drawWallTile(ctx, px, py, tile, brightness, variation);
      else drawFloorTile(ctx, px, py, tile, brightness, variation);
    }
  }

  // Faint trail of where the keeper has walked.
  ctx.fillStyle = "rgba(255, 217, 122, 0.35)";
  for (const mark of state.trail) {
    const centre = tileCentre(geometry, mark.x, mark.y);
    ctx.beginPath();
    ctx.arc(centre.x, centre.y, Math.max(1.6, tile * 0.06), 0, Math.PI * 2);
    ctx.fill();
  }
  // Chalk crosses the keeper dropped on purpose.
  ctx.strokeStyle = "rgba(245, 248, 240, 0.92)";
  ctx.lineWidth = Math.max(2, tile * 0.09);
  for (const mark of state.chalkMarks) {
    const centre = tileCentre(geometry, mark.x, mark.y);
    const arm = tile * 0.26;
    ctx.beginPath();
    ctx.moveTo(centre.x - arm, centre.y - arm);
    ctx.lineTo(centre.x + arm, centre.y + arm);
    ctx.moveTo(centre.x + arm, centre.y - arm);
    ctx.lineTo(centre.x - arm, centre.y + arm);
    ctx.stroke();
  }

  for (const trap of hall.floodTraps) {
    const px = geometry.originX + trap.x * tile;
    const py = geometry.originY + trap.y * tile;
    drawFloodTrap(ctx, px, py, tile, now, state.elapsedSeconds - trap.sprungAt < 1.2);
  }
  for (const flask of hall.oilFlasks) {
    if (!flask.taken) drawOilFlask(ctx, tileCentre(geometry, flask.x, flask.y), tile, now);
  }
  for (const key of hall.keys) {
    if (key.taken) continue;
    const centre = tileCentre(geometry, key.x, key.y);
    const glow = ctx.createRadialGradient(centre.x, centre.y, 1, centre.x, centre.y, tile * 0.95);
    glow.addColorStop(0, "rgba(232, 182, 76, 0.5)");
    glow.addColorStop(1, "rgba(232, 182, 76, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(centre.x, centre.y, tile * 0.95, 0, Math.PI * 2);
    ctx.fill();
    drawBrassKeyIcon(ctx, centre.x, centre.y + Math.sin(now * 0.005 + key.x) * 2, tile * 0.42, 1);
  }
  for (const door of hall.doors) {
    drawTideDoor(ctx, tileCentre(geometry, door.x, door.y), tile, door);
  }
  drawDawnGate(ctx, tileCentre(geometry, hall.exit.x, hall.exit.y), tile, now);

  // Entrance marker.
  const startCentre = tileCentre(geometry, hall.start.x, hall.start.y);
  ctx.strokeStyle = "rgba(159, 216, 199, 0.8)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(startCentre.x, startCentre.y, tile * 0.32, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#9fd8c7";
  ctx.font = "bold " + Math.max(10, Math.round(tile * 0.3)) + "px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("IN", startCentre.x, startCentre.y - tile * 0.55);

  for (const sentry of hall.sentries) {
    const pos = tileCentre(geometry, sentry.x - 0.5, sentry.y - 0.5);
    drawWarden(ctx, pos.x, pos.y, tile, now);
  }

  // Lantern light over everything nearby; the far hall stays dim but legible.
  const playerPx = {
    x: geometry.originX + state.player.x * tile,
    y: geometry.originY + state.player.y * tile,
  };
  const light = ctx.createRadialGradient(
    playerPx.x, playerPx.y, tile * 0.4,
    playerPx.x, playerPx.y, tile * state.lanternTiles,
  );
  light.addColorStop(0, "rgba(255, 196, 96, 0.20)");
  light.addColorStop(0.7, "rgba(255, 184, 77, 0.07)");
  light.addColorStop(1, "rgba(255, 184, 77, 0)");
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.arc(playerPx.x, playerPx.y, tile * state.lanternTiles, 0, Math.PI * 2);
  ctx.fill();

  drawKeeper(ctx, playerPx.x, playerPx.y, tile, state.facing, state.walkPhase, now);
  state.particles.draw(ctx);
  return geometry;
}

function drawMinimap(ctx, state) {
  const hall = state.hall;
  const boxX = SIDEBAR.x + 16;
  const boxY = SIDEBAR.y + 56;
  const boxW = SIDEBAR.w - 32;
  const boxH = 156;
  ctx.fillStyle = "#081c29";
  roundedRect(ctx, boxX, boxY, boxW, boxH, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  const cell = Math.min(boxW / hall.cols, boxH / hall.rows);
  const originX = boxX + (boxW - cell * hall.cols) / 2;
  const originY = boxY + (boxH - cell * hall.rows) / 2;
  for (let y = 0; y < hall.rows; y++) {
    for (let x = 0; x < hall.cols; x++) {
      if (!state.explored.has(tileKey(x, y))) continue;
      const wall = hall.tiles[y * hall.cols + x] === TILE_WALL;
      ctx.fillStyle = wall ? "#2e5a63" : "#cdbd8d";
      ctx.fillRect(originX + x * cell, originY + y * cell, Math.ceil(cell), Math.ceil(cell));
    }
  }
  for (const door of hall.doors) {
    if (!state.explored.has(tileKey(door.x, door.y))) continue;
    ctx.fillStyle = door.open ? "#3f7a6d" : PALETTE.brass;
    ctx.fillRect(originX + door.x * cell - 1, originY + door.y * cell - 1, cell + 2, cell + 2);
  }
  for (const key of hall.keys) {
    if (key.taken || !state.explored.has(tileKey(key.x, key.y))) continue;
    ctx.fillStyle = PALETTE.dawnGold;
    ctx.beginPath();
    ctx.arc(originX + (key.x + 0.5) * cell, originY + (key.y + 0.5) * cell, Math.max(2.5, cell * 0.42), 0, Math.PI * 2);
    ctx.fill();
  }
  // The Dawn Gate's beacon always shows: the way out is worth finding.
  const exitX = originX + (hall.exit.x + 0.5) * cell;
  const exitY = originY + (hall.exit.y + 0.5) * cell;
  ctx.fillStyle = "#ffdf8a";
  ctx.strokeStyle = "#8a5f10";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(exitX, exitY, Math.max(4, cell * 0.62), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#5c4212";
  ctx.font = "bold 9px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("EXIT", exitX, exitY - Math.max(9, cell));
  const playerX = originX + state.player.x * cell;
  const playerY = originY + state.player.y * cell;
  ctx.fillStyle = "#35d0ba";
  ctx.strokeStyle = "#06302a";
  ctx.beginPath();
  ctx.arc(playerX, playerY, Math.max(3.5, cell * 0.55), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawSidebar(ctx, state, now) {
  ctx.fillStyle = "rgba(9, 30, 43, 0.92)";
  roundedRect(ctx, SIDEBAR.x, SIDEBAR.y, SIDEBAR.w, SIDEBAR.h, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = PALETTE.dawnGold;
  ctx.font = "bold 19px Georgia, serif";
  ctx.fillText(state.level.name, SIDEBAR.x + 16, SIDEBAR.y + 24);
  ctx.fillStyle = "#7fa79b";
  ctx.font = "bold 13px Georgia, serif";
  ctx.fillText("ARCHIVE MAP — fills as you explore", SIDEBAR.x + 16, SIDEBAR.y + 44);
  drawMinimap(ctx, state);
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  const exploredPercent = Math.round((state.exploredFloor / Math.max(1, state.totalFloor)) * 100);
  ctx.fillStyle = PALETTE.softText;
  ctx.font = "16px Georgia, serif";
  ctx.fillText("Explored " + exploredPercent + "% of this hall", SIDEBAR.x + 16, SIDEBAR.y + 228);

  const rows = [
    ["Time", formatClock(state.elapsedSeconds) + (state.penaltySeconds > 0 ? "  (+" + state.penaltySeconds + "s penalties)" : "")],
    ["Steps", String(state.steps) + "   ·   best route " + state.hall.solution.length],
    ["Score", String(Math.max(0, Math.round(state.score)))],
    ["Keys", state.keysHeld + " held · " + state.hall.doors.filter((d) => d.open).length + "/" + state.hall.doors.length + " doors open"],
    ["Chalk", state.chalkLeft + " marks left  (C)"],
    ["Lantern", state.oilSecondsLeft > 0 ? "bright for " + Math.ceil(state.oilSecondsLeft) + "s" : "steady glow"],
  ];
  let y = SIDEBAR.y + 254;
  for (const [label, value] of rows) {
    ctx.fillStyle = "#7fa79b";
    ctx.font = "bold 13px Georgia, serif";
    ctx.fillText(label.toUpperCase(), SIDEBAR.x + 16, y);
    ctx.fillStyle = PALETTE.parchment;
    ctx.font = "bold 18px Georgia, serif";
    ctx.fillText(value, SIDEBAR.x + 104, y);
    y += 26;
  }

  // Stamina for sprinting.
  ctx.fillStyle = "#7fa79b";
  ctx.font = "bold 13px Georgia, serif";
  ctx.fillText("STAMINA (SHIFT = SPRINT)", SIDEBAR.x + 16, y + 2);
  ctx.fillStyle = "#12303d";
  roundedRect(ctx, SIDEBAR.x + 16, y + 13, SIDEBAR.w - 32, 12, 6);
  ctx.fill();
  ctx.fillStyle = state.stamina > 0.25 ? "#35d0ba" : "#e8734a";
  if (state.stamina > 0.01) {
    roundedRect(ctx, SIDEBAR.x + 16, y + 13, (SIDEBAR.w - 32) * state.stamina, 12, 6);
    ctx.fill();
  }

  // Legend, so a screenshot explains itself.
  const legendY = y + 42;
  ctx.fillStyle = "#7fa79b";
  ctx.font = "bold 13px Georgia, serif";
  ctx.fillText("LEGEND", SIDEBAR.x + 16, legendY);
  const legend = [
    ["gold gate", "Dawn Gate — the way out"],
    ["brass key", "opens one tide-door"],
    ["blue tile", "flooded: +4s penalty"],
    ["amber flask", "lantern oil: wider light"],
    ["violet warden", "touch sends you back +8s"],
  ];
  let ly = legendY + 20;
  for (const [swatch, meaning] of legend) {
    if (swatch === "gold gate") {
      ctx.fillStyle = PALETTE.dawnGold;
      ctx.fillRect(SIDEBAR.x + 16, ly - 7, 16, 14);
    } else if (swatch === "brass key") {
      drawBrassKeyIcon(ctx, SIDEBAR.x + 24, ly, 11, 1);
    } else if (swatch === "blue tile") {
      ctx.fillStyle = PALETTE.floodBlue;
      ctx.fillRect(SIDEBAR.x + 16, ly - 7, 16, 14);
    } else if (swatch === "amber flask") {
      ctx.fillStyle = "#c96a1e";
      roundedRect(ctx, SIDEBAR.x + 20, ly - 8, 9, 16, 3);
      ctx.fill();
    } else {
      ctx.fillStyle = PALETTE.wardenViolet;
      ctx.beginPath();
      ctx.arc(SIDEBAR.x + 24, ly, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.softText;
    ctx.font = "15px Georgia, serif";
    ctx.fillText(meaning, SIDEBAR.x + 44, ly);
    ly += 20;
  }

  for (const button of SIDEBAR_BUTTONS) {
    ctx.fillStyle = "#14384a";
    roundedRect(ctx, button.x, button.y, button.w, button.h, 8);
    ctx.fill();
    ctx.strokeStyle = "#35657a";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = PALETTE.parchment;
    ctx.font = "bold 16px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(button.label, button.x + button.w / 2, button.y + button.h / 2 + 1);
  }
  ctx.textAlign = "left";
}

function drawOverlayPanel(ctx, title, lines, footer) {
  ctx.fillStyle = "rgba(4, 14, 21, 0.72)";
  ctx.fillRect(0, 0, BOARD_WIDTH, BOARD_HEIGHT);
  const panelW = 760;
  const panelH = 150 + lines.length * 34;
  const panelX = (BOARD_WIDTH - panelW) / 2;
  const panelY = (BOARD_HEIGHT - panelH) / 2;
  ctx.fillStyle = "rgba(10, 34, 47, 0.97)";
  roundedRect(ctx, panelX, panelY, panelW, panelH, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = PALETTE.dawnGold;
  ctx.font = "bold 40px Georgia, serif";
  ctx.fillText(title, BOARD_WIDTH / 2, panelY + 52);
  ctx.fillStyle = PALETTE.softText;
  ctx.font = "20px Georgia, serif";
  lines.forEach((line, i) => {
    ctx.fillText(line, BOARD_WIDTH / 2, panelY + 104 + i * 34);
  });
  if (footer) {
    ctx.fillStyle = PALETTE.parchment;
    ctx.font = "bold 21px Georgia, serif";
    ctx.fillText(footer, BOARD_WIDTH / 2, panelY + panelH - 36);
  }
  ctx.textAlign = "left";
}

export function drawScene(ctx, state, now) {
  drawBackdrop(ctx, now);
  drawTopBar(ctx, state);
  const geometry = drawMazeHall(ctx, state, now);
  drawSidebar(ctx, state, now);
  if (state.message && now < state.messageUntil && state.mode === "playing") {
    ctx.font = "bold 17px Georgia, serif";
    const textWidth = ctx.measureText(state.message).width;
    const pillW = Math.min(MAZE_BOX.w - 40, textWidth + 44);
    const pillX = MAZE_BOX.x + (MAZE_BOX.w - pillW) / 2;
    ctx.fillStyle = "rgba(8, 26, 36, 0.92)";
    roundedRect(ctx, pillX, 694, pillW, 38, 19);
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 217, 122, 0.7)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = PALETTE.dawnGold;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(state.message, MAZE_BOX.x + MAZE_BOX.w / 2, 714);
    ctx.textAlign = "left";
  }

  if (state.mode === "title") {
    drawOverlayPanel(ctx, "Lantern of the Drowned Archive", [
      "Six flooded halls. One lantern. The Dawn Gate is the way out.",
      "Find brass keys for the tide-doors, chalk your wrong turns,",
      "mind the flooded tiles and the Wardens on patrol.",
      "Move: WASD / arrows, or click a corridor to walk there.",
      "Shift sprints · C drops chalk · P pauses · H help · M mute.",
      "Every run is timed, stepped and scored. The map fills as you go.",
    ], "Press Enter or click to light the lantern");
  } else if (state.mode === "help") {
    drawOverlayPanel(ctx, "Keeper's Handbook", [
      "WASD / arrows move · click a corridor to path-walk there.",
      "Shift sprints while stamina lasts. C drops a chalk cross.",
      "Brass keys open tide-doors. Lantern oil widens your light.",
      "Flooded blue tiles add +4 seconds. A Warden sends you",
      "back to the entrance and adds +8 seconds.",
      "Score falls with time and steps, and rises with pickups,",
      "exploration and each hall finished. Six halls to dawn.",
    ], "Press H or click to return to the hall");
  } else if (state.mode === "paused") {
    drawOverlayPanel(ctx, "The water holds still", [
      state.level.name,
      "Time " + formatClock(state.elapsedSeconds) + " · Steps " + state.steps + " · Score " + Math.max(0, Math.round(state.score)),
    ], "Press P or click to keep walking");
  } else if (state.mode === "won") {
    const last = state.levelIndex >= 5;
    drawOverlayPanel(ctx, last ? "Dawn, at last" : "The Dawn Gate opens", [
      state.level.name + " — finished in " + formatClock(state.elapsedSeconds),
      "Steps " + state.steps + " (best route " + state.hall.solution.length + ") · Penalties +" + state.penaltySeconds + "s",
      "Explored " + Math.round((state.exploredFloor / Math.max(1, state.totalFloor)) * 100) + "% · Hall score " + Math.max(0, Math.round(state.score)),
      "Total score across halls: " + Math.max(0, Math.round(state.totalScore)),
      last ? "Every hall relit. The archive breathes again." : "Next hall: darker, wider, less forgiving.",
    ], last ? "Press Enter to walk the archive again" : "Press Enter for the next hall");
  }
  return geometry;
}
