// Main — boots Tumbleworks: creates the world, wires input and UI, runs the
// fixed-step loop and draws every frame. The game is fully offline and needs
// no network request.

import { createWorld, updateWorld } from './world.js';
import { stepWorld } from './engine.js';
import { render } from './render.js';
import { createInput, currentGhost } from './input.js';
import { createUI } from './ui.js';
import { applyScene } from './scenes.js';
import { makeParticles, updateParticles } from './particles.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const particles = makeParticles();
const world = createWorld(particles);
let ui = null;
const input = createInput(canvas, world, () => ui);
ui = createUI(world, input);
// A debug handle for headless playtests; the game never reads it.
window.__tumbleworks = world;

const params = new URLSearchParams(window.location.search);
applyScene(params.get('scene') || 'play', world, input);
if (params.get('scene') === 'build') ui.selectTool('plank');

let last = performance.now();
let accumulator = 0;
const FIXED_DT = 1 / 60;

function frame(now) {
  // Fixed-step simulation: the tower that stands in a 1/60 test stands the
  // same way in the browser, whatever the display's frame rate.
  accumulator += Math.min((now - last) / 1000, 0.1);
  last = now;
  let steps = 0;
  while (accumulator >= FIXED_DT && steps < 3) {
    if (!world.paused) {
      stepWorld(world, FIXED_DT);
      updateWorld(world, FIXED_DT);
      updateParticles(particles, FIXED_DT);
    }
    accumulator -= FIXED_DT;
    steps++;
  }
  if (steps === 3) accumulator = 0;
  render(ctx, world, currentGhost(input));
  ui.updateHud(now);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
