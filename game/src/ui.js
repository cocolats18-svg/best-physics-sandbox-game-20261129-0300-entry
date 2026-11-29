// UI — the build toolbar and the HUD: tool buttons, action buttons, score,
// parts count, the stability meter and the challenge line. Plain DOM, no assets.

import { buildDemoTower, clearParts, resetWorld, spawnWreckingBall, swingWreckingBall } from './world.js';
import { toggleMute } from './audio.js';

const TOOL_LABELS = {
  ball: 'Ball',
  crate: 'Crate',
  plank: 'Plank',
  wreck: 'Wrecking ball',
  erase: 'Erase',
  grab: 'Grab',
};

export function createUI(world, input) {
  const ui = {
    selectTool,
    togglePause,
    onResetButton,
    onClearButton,
    onDemoButton,
    onWreckButton,
    onGravityButton,
    onMuteButton,
    updateHud,
  };
  const toolbar = document.getElementById('toolbar');
  const scoreEl = document.getElementById('hud-score');
  const partsEl = document.getElementById('hud-parts');
  const stabilityFill = document.getElementById('stability-fill');
  const stabilityText = document.getElementById('stability-text');
  const challengeEl = document.getElementById('hud-challenge');
  const gravityBtn = document.getElementById('btn-gravity');
  const muteBtn = document.getElementById('btn-mute');

  const toolButtons = {};
  for (const tool of Object.keys(TOOL_LABELS)) {
    const btn = document.createElement('button');
    btn.className = 'tool-btn';
    btn.dataset.tool = tool;
    btn.textContent = TOOL_LABELS[tool];
    btn.addEventListener('click', () => selectTool(tool));
    toolbar.appendChild(btn);
    toolButtons[tool] = btn;
  }

  function selectTool(tool) {
    if (tool === 'wreck') {
      onWreckButton();
      return;
    }
    input.tool = tool;
    for (const [name, btn] of Object.entries(toolButtons)) {
      btn.classList.toggle('active', name === tool);
    }
    document.getElementById('tool-hint').textContent = hintFor(tool);
  }

  function hintFor(tool) {
    if (tool === 'ball') return 'Click the yard to drop a bouncy ball.';
    if (tool === 'crate') return 'Click the yard to stack a crate.';
    if (tool === 'plank') return 'Click to place a plank — scroll to rotate it first.';
    if (tool === 'erase') return 'Click a part to remove it.';
    if (tool === 'grab') return 'Drag parts around with the mouse.';
    return '';
  }

  function togglePause() {
    world.paused = !world.paused;
    document.getElementById('btn-pause').textContent = world.paused ? 'Resume' : 'Pause';
  }

  function onResetButton() {
    resetWorld(world);
    document.getElementById('btn-pause').textContent = 'Pause';
    world.paused = false;
  }

  function onClearButton() {
    clearParts(world);
  }

  function onDemoButton() {
    buildDemoTower(world);
  }

  function onWreckButton() {
    if (!world.wreckBall) spawnWreckingBall(world);
    else if (world.wreckHeld) swingWreckingBall(world);
  }

  function onGravityButton() {
    world.gravity = world.gravity === 1500 ? 520 : world.gravity === 520 ? 2600 : 1500;
    gravityBtn.textContent = world.gravity === 520 ? 'Gravity: Moon' : world.gravity === 2600 ? 'Gravity: Heavy' : 'Gravity: Earth';
  }

  function onMuteButton() {
    const muted = toggleMute();
    muteBtn.textContent = muted ? 'Sound: Off' : 'Sound: On';
  }

  document.getElementById('btn-pause').addEventListener('click', togglePause);
  document.getElementById('btn-reset').addEventListener('click', onResetButton);
  document.getElementById('btn-clear').addEventListener('click', onClearButton);
  document.getElementById('btn-demo').addEventListener('click', onDemoButton);
  document.getElementById('btn-wreck').addEventListener('click', onWreckButton);
  gravityBtn.addEventListener('click', onGravityButton);
  muteBtn.addEventListener('click', onMuteButton);

  let lastHud = 0;
  function updateHud(now) {
    if (now - lastHud < 120) return;
    lastHud = now;
    scoreEl.textContent = `Score ${world.score}`;
    const parts = world.bodies.filter((b) => b.userPlaced && !b.removed).length;
    partsEl.textContent = `Parts ${parts}/90`;
    const pct = Math.round(world.stability * 100);
    stabilityFill.style.width = `${pct}%`;
    stabilityFill.style.background = pct > 75 ? '#3fae5a' : pct > 40 ? '#e8a91c' : '#e4572e';
    stabilityText.textContent = `Stability ${pct}%`;
    if (world.won) challengeEl.textContent = 'Challenge complete! Tower held above the star line.';
    else if (world.holdTime > 0) challengeEl.textContent = `Holding… ${world.holdTime.toFixed(1)}s / 5s — keep it steady!`;
    else challengeEl.textContent = 'Challenge: build above the gold star line and hold 5 seconds.';
  }

  selectTool('ball');
  return ui;
}
