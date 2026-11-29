// Scenes — preset yards the game can open with, so a screenshot always shows
// the game at its best: a built tower, a collapse in progress, a build in
// progress, or the finished challenge. Chosen with ?scene= in the page URL.

import { buildDemoTower, buildTallTower, spawnBall, spawnCrate, spawnPlank, spawnWreckingBall } from './world.js';
import { spawnConfetti } from './particles.js';

export function applyScene(name, world, input) {
  if (name === 'tower') {
    buildDemoTower(world);
    spawnWreckingBall(world);
    world.wreckBall.x = world.crane.x - 150;
    world.wreckBall.y = world.crane.y + 255;
    return;
  }
  if (name === 'collapse') {
    buildDemoTower(world);
    spawnWreckingBall(world);
    // The ball swings in and smashes the tower about a second after load.
    world.autoWreckAt = 0.9;
    return;
  }
  if (name === 'build') {
    spawnCrate(world, 780, 624, 48);
    spawnCrate(world, 828, 624, 48);
    spawnPlank(world, 804, 592, 0);
    spawnCrate(world, 780, 564, 48);
    spawnCrate(world, 828, 564, 48);
    spawnPlank(world, 804, 532, 0);
    spawnBall(world, 300, 140, 22);
    spawnBall(world, 460, 100, 18);
    input.tool = 'plank';
    input.ghostAngle = -0.28;
    input.mouseX = 804;
    input.mouseY = 470;
    input.mouseIn = true;
    return;
  }
  if (name === 'win') {
    buildTallTower(world);
    world.won = true;
    world.score = 500;
    spawnConfetti(world.particles, 640, 220, 130);
    spawnConfetti(world.particles, 400, 180, 60);
    spawnConfetti(world.particles, 880, 180, 60);
    return;
  }
  // Default: a lively yard with a tower and a wrecking ball ready to go.
  buildDemoTower(world);
  spawnWreckingBall(world);
}
