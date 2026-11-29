// World — the sandbox state: what lives in it, what the player can spawn, the
// demo tower, the wrecking ball crane, the tower challenge and the score.
// The physics lives in engine.js; this file decides what the physics acts on.

import { makeBody, wakeBody } from './engine.js';
import { spawnConfetti, spawnDust, spawnSparks } from './particles.js';
import { playPop, playRelease, playThud, playWin } from './audio.js';

export const WORLD_WIDTH = 1280;
export const WORLD_HEIGHT = 720;
export const GROUND_Y = 648;
export const STAR_Y = 196;
export const MAX_PARTS = 90;

const BALL_COLORS = ['#e4572e', '#2e86de', '#f2b705', '#17a398', '#8e44ad'];
const PLANK_COLOR = '#b07a45';
const CRATE_COLOR = '#c98f4e';

export function createWorld(particles) {
  const world = {
    gravity: 1500,
    bodies: [],
    ropes: [],
    drag: null,
    impacts: [],
    particles,
    score: 0,
    partsPlaced: 0,
    smashed: 0,
    stability: 1,
    holdTime: 0,
    won: false,
    paused: false,
    time: 0,
    crane: { x: 250, y: 64 },
    wreckBall: null,
    wreckHeld: false,
    autoWreckAt: null,
  };
  // Static bounds: floor, side walls and a ceiling far above the screen.
  const floor = makeBody({ kind: 'box', x: WORLD_WIDTH / 2, y: GROUND_Y + 40, hw: WORLD_WIDTH / 2 + 80, hh: 40, static: true, material: 'ground', friction: 0.8 });
  const left = makeBody({ kind: 'box', x: -40, y: WORLD_HEIGHT / 2, hw: 40, hh: WORLD_HEIGHT, static: true, material: 'ground', friction: 0.6 });
  const right = makeBody({ kind: 'box', x: WORLD_WIDTH + 40, y: WORLD_HEIGHT / 2, hw: 40, hh: WORLD_HEIGHT, static: true, material: 'ground', friction: 0.6 });
  world.bodies.push(floor, left, right);
  return world;
}

function countParts(world) {
  return world.bodies.filter((b) => b.userPlaced && !b.removed).length;
}

function addPart(world, body) {
  body.userPlaced = true;
  body.bornAt = world.time;
  world.bodies.push(body);
  world.partsPlaced++;
  world.score += 10;
  playPop();
  return body;
}

export function spawnBall(world, x, y, radius) {
  if (countParts(world) >= MAX_PARTS) return null;
  const r = radius || 16 + Math.random() * 10;
  const color = BALL_COLORS[Math.floor(Math.random() * BALL_COLORS.length)];
  return addPart(world, makeBody({
    kind: 'circle', x, y, r, color, material: 'rubber',
    restitution: 0.45, friction: 0.5, density: 0.0011,
  }));
}

export function spawnCrate(world, x, y, size) {
  if (countParts(world) >= MAX_PARTS) return null;
  const half = (size || 44 + Math.random() * 12) / 2;
  return addPart(world, makeBody({
    kind: 'box', x, y, hw: half, hh: half, color: CRATE_COLOR,
    material: 'crate', restitution: 0.08, friction: 0.7, density: 0.0011,
  }));
}

export function spawnPlank(world, x, y, angle, length) {
  if (countParts(world) >= MAX_PARTS) return null;
  const hw = (length || 104) / 2;
  return addPart(world, makeBody({
    kind: 'box', x, y, hw, hh: 8, angle: angle || 0, color: PLANK_COLOR,
    material: 'wood', restitution: 0.1, friction: 0.75, density: 0.0009,
  }));
}

/** The crane's wrecking ball: a heavy steel sphere on a rope from the crane. */
export function spawnWreckingBall(world) {
  removeWreckingBall(world);
  const ball = makeBody({
    kind: 'circle', x: world.crane.x, y: world.crane.y + 300, r: 36,
    color: '#3d4450', material: 'metal', restitution: 0.2, friction: 0.4,
    density: 0.004,
  });
  ball.userPlaced = true;
  world.bodies.push(ball);
  world.ropes.push({ px: world.crane.x, py: world.crane.y, body: ball, len: 300 });
  world.wreckBall = ball;
  world.wreckHeld = true;
  return ball;
}

export function removeWreckingBall(world) {
  if (world.wreckBall) {
    world.wreckBall.removed = true;
    world.wreckBall = null;
  }
  world.ropes = world.ropes.filter((r) => r.body && !r.body.removed);
  world.wreckHeld = false;
}

/** Let the wrecking ball go: cut the rope and let it fly free. The release
 *  adds a strong forward-and-up shove, so the ball arcs into the tower
 *  instead of dropping to the floor in front of it. */
export function releaseWreckingBall(world) {
  if (!world.wreckBall) return;
  world.ropes = [];
  world.wreckHeld = false;
  wakeBody(world.wreckBall);
  world.wreckBall.vx += 420;
  world.wreckBall.vy -= 180;
  playRelease();
}

/** Swing the held ball back and release it toward the tower. */
export function swingWreckingBall(world) {
  if (!world.wreckBall || !world.wreckHeld) return;
  const ball = world.wreckBall;
  ball.x = world.crane.x - 190;
  ball.y = world.crane.y + 235;
  ball.vx = 0;
  ball.vy = 0;
  wakeBody(ball);
  // The rope pulls it through the arc; release at the bottom of the swing.
  setTimeout(() => releaseWreckingBall(world), 700);
}

/** A starter tower: crates and planks stacked in the middle-right of the yard.
 *  Each layer is placed on the one below with a hair of clearance, so the tower
 *  starts at rest instead of exploding out of an overlap. */
export function buildDemoTower(world) {
  const baseX = 820;
  let top = GROUND_Y;
  const cratePair = (size) => {
    spawnCrate(world, baseX - 40, top - size / 2 - 0.25, size);
    spawnCrate(world, baseX + 40, top - size / 2 - 0.25, size);
    top -= size + 0.5;
  };
  const plankLayer = () => {
    spawnPlank(world, baseX, top - 8 - 0.25, 0, 128);
    top -= 16.5;
  };
  cratePair(48);
  plankLayer();
  cratePair(48);
  plankLayer();
  cratePair(48);
  plankLayer();
  spawnCrate(world, baseX, top - 20 - 0.25, 40);
  spawnBall(world, 240, 120, 22);
  spawnBall(world, 420, 90, 18);
}

/** A taller tower that already reaches the star line, for the win scene.
 *  Built as a stepped pyramid — three crates wide at the base, narrowing to
 *  a straight single-crate column — so it stands on its own instead of
 *  leaning the way a tall two-wide column does. */
export function buildTallTower(world) {
  const baseX = 820;
  let top = GROUND_Y;
  const layer = (xs, plankLen) => {
    for (const x of xs) spawnCrate(world, baseX + x, top - 24 - 0.25, 48);
    top -= 48.5;
    if (plankLen) {
      spawnPlank(world, baseX, top - 8 - 0.25, 0, plankLen);
      top -= 16.5;
    }
  };
  layer([-52, 0, 52], 168);
  layer([-26, 26], 112);
  layer([-26, 26], 112);
  layer([-26, 26], 112);
  layer([0], 0);
  layer([0], 0);
  layer([0], 0);
  layer([0], 0);
  spawnCrate(world, baseX, top - 20 - 0.25, 40);
  spawnBall(world, 240, 120, 22);
}

export function clearParts(world) {
  for (const b of world.bodies) {
    if (b.userPlaced) b.removed = true;
  }
  removeWreckingBall(world);
  world.score = 0;
  world.partsPlaced = 0;
  world.smashed = 0;
  world.holdTime = 0;
  world.won = false;
}

export function resetWorld(world) {
  clearParts(world);
  world.time = 0;
}

function towerTopY(world) {
  let top = GROUND_Y;
  for (const b of world.bodies) {
    if (!b.userPlaced || b.removed) continue;
    const y = b.kind === 'circle' ? b.y - b.r : b.y - Math.max(b.hw, b.hh);
    if (y < top) top = y;
  }
  return top;
}

function measureStability(world) {
  const parts = world.bodies.filter((b) => b.userPlaced && !b.removed);
  if (parts.length === 0) return 1;
  // A part is steady when it is (nearly) at rest now, wherever it ended up:
  // a ball that rolled to the floor and stopped is stable, not a collapse.
  let steady = 0;
  for (const b of parts) {
    const speed = Math.hypot(b.vx, b.vy);
    if (speed < 25 && Math.abs(b.va) < 0.6) steady++;
  }
  return steady / parts.length;
}

function handleImpacts(world) {
  for (const hit of world.impacts) {
    const strength = Math.min(1, hit.speed / 700);
    if (hit.speed > 260) {
      spawnDust(world.particles, hit.x, hit.y, Math.floor(3 + strength * 8), strength);
      playThud(strength);
    }
    if (hit.speed > 520) {
      spawnSparks(world.particles, hit.x, hit.y, 4);
      world.smashed++;
      world.score += 2;
    }
  }
}

export function updateWorld(world, dt) {
  world.time += dt;
  if (world.autoWreckAt !== null && world.time >= world.autoWreckAt) {
    world.autoWreckAt = null;
    swingWreckingBall(world);
  }
  handleImpacts(world);
  world.stability = measureStability(world);
  // The challenge: reach the gold star line and hold the tower for 5 seconds.
  const parts = countParts(world);
  if (!world.won && parts >= 4 && towerTopY(world) < STAR_Y && world.stability > 0.75) {
    world.holdTime += dt;
    if (world.holdTime >= 5) {
      world.won = true;
      world.score += 500;
      spawnConfetti(world.particles, 640, 220, 130);
      playWin();
    }
  } else if (!world.won) {
    world.holdTime = Math.max(0, world.holdTime - dt * 2);
  }
}
