// Input — mouse and keyboard play: click to place, drag to grab, wheel to
// rotate a plank before placing, number keys to switch tools.

import { spawnBall, spawnCrate, spawnPlank } from './world.js';
import { unlockAudio } from './audio.js';

export const TOOLS = ['ball', 'crate', 'plank', 'wreck', 'erase', 'grab'];

export function createInput(canvas, world, getUI) {
  const input = {
    tool: 'ball',
    ghostAngle: 0,
    mouseX: 640,
    mouseY: 300,
    mouseIn: false,
    dragging: false,
  };

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function bodyAt(x, y) {
    let found = null;
    for (const b of world.bodies) {
      if (b.removed || b.material === 'ground') continue;
      if (b.kind === 'circle') {
        if (Math.hypot(x - b.x, y - b.y) <= b.r + 4) found = b;
      } else {
        const c = Math.cos(-b.angle);
        const s = Math.sin(-b.angle);
        const dx = x - b.x;
        const dy = y - b.y;
        const lx = dx * c - dy * s;
        const ly = dx * s + dy * c;
        if (Math.abs(lx) <= b.hw + 4 && Math.abs(ly) <= b.hh + 4) found = b;
      }
    }
    return found;
  }

  function placeAt(x, y) {
    if (input.tool === 'ball') spawnBall(world, x, y);
    else if (input.tool === 'crate') spawnCrate(world, x, y);
    else if (input.tool === 'plank') spawnPlank(world, x, y, input.ghostAngle);
  }

  canvas.addEventListener('pointerdown', (event) => {
    unlockAudio();
    const p = canvasPoint(event);
    input.mouseX = p.x;
    input.mouseY = p.y;
    if (world.paused) return;
    if (input.tool === 'erase') {
      const b = bodyAt(p.x, p.y);
      if (b) {
        b.removed = true;
        if (b === world.wreckBall) world.wreckBall = null;
      }
      return;
    }
    if (input.tool === 'grab') {
      const b = bodyAt(p.x, p.y);
      if (b && !b.static) {
        world.drag = { body: b, ox: p.x - b.x, oy: p.y - b.y, x: p.x, y: p.y };
        input.dragging = true;
        canvas.setPointerCapture(event.pointerId);
      }
      return;
    }
    if (input.tool === 'wreck') {
      getUI().onWreckButton();
      return;
    }
    placeAt(p.x, p.y);
  });

  canvas.addEventListener('pointermove', (event) => {
    const p = canvasPoint(event);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.mouseIn = true;
    if (world.drag) {
      world.drag.x = p.x;
      world.drag.y = p.y;
    }
  });

  canvas.addEventListener('pointerleave', () => {
    input.mouseIn = false;
  });

  function endDrag() {
    world.drag = null;
    input.dragging = false;
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    if (input.tool === 'plank') {
      input.ghostAngle += event.deltaY > 0 ? Math.PI / 12 : -Math.PI / 12;
    }
  }, { passive: false });

  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    const toolIndex = ['1', '2', '3', '4', '5', '6'].indexOf(key);
    if (toolIndex >= 0) {
      getUI().selectTool(TOOLS[toolIndex]);
      return;
    }
    if (key === ' ') {
      event.preventDefault();
      getUI().togglePause();
    } else if (key === 'r') getUI().onResetButton();
    else if (key === 'c') getUI().onClearButton();
    else if (key === 'd') getUI().onDemoButton();
    else if (key === 'w') getUI().onWreckButton();
    else if (key === 'g') getUI().onGravityButton();
    else if (key === 'm') getUI().onMuteButton();
  });

  return input;
}

/** The ghost preview for the tool under the cursor, or null. */
export function currentGhost(input) {
  if (!input.mouseIn) return null;
  if (input.tool === 'ball') return { kind: 'circle', x: input.mouseX, y: input.mouseY, r: 20, color: '#e4572e', visible: true };
  if (input.tool === 'crate') return { kind: 'box', x: input.mouseX, y: input.mouseY, hw: 24, hh: 24, angle: 0, color: '#c98f4e', visible: true };
  if (input.tool === 'plank') return { kind: 'box', x: input.mouseX, y: input.mouseY, hw: 52, hh: 8, angle: input.ghostAngle, color: '#b07a45', visible: true };
  return null;
}
