// Render — draws the yard: sky, hills, the gold star line, the crane, every
// body with its material look, the ghost preview and the banners. Canvas only.

import { boxCorners } from './engine.js';
import { GROUND_Y, STAR_Y, WORLD_HEIGHT, WORLD_WIDTH } from './world.js';
import { drawParticles } from './particles.js';

function drawSky(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, WORLD_HEIGHT);
  sky.addColorStop(0, '#7ec3ee');
  sky.addColorStop(0.55, '#cfe9f7');
  sky.addColorStop(1, '#f7e8c8');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  // Sun with a soft halo.
  ctx.fillStyle = 'rgba(255,236,160,0.55)';
  ctx.beginPath();
  ctx.arc(1080, 96, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffdf6b';
  ctx.beginPath();
  ctx.arc(1080, 96, 42, 0, Math.PI * 2);
  ctx.fill();
  // Drifting clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 340 + time * 12) % (WORLD_WIDTH + 260)) - 130;
    const cy = 70 + i * 42;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 62, 20, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44, cy + 6, 44, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 46, cy + 7, 38, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Far hills.
  ctx.fillStyle = '#a8d18d';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.quadraticCurveTo(220, 540, 480, GROUND_Y);
  ctx.quadraticCurveTo(760, 560, 1020, GROUND_Y);
  ctx.quadraticCurveTo(1160, 590, WORLD_WIDTH, GROUND_Y);
  ctx.closePath();
  ctx.fill();
}

function drawGround(ctx) {
  ctx.fillStyle = '#7a9e5a';
  ctx.fillRect(0, GROUND_Y, WORLD_WIDTH, WORLD_HEIGHT - GROUND_Y);
  ctx.fillStyle = '#8fb06a';
  ctx.fillRect(0, GROUND_Y, WORLD_WIDTH, 10);
  // Grass tufts.
  ctx.strokeStyle = '#5d8146';
  ctx.lineWidth = 2;
  for (let x = 20; x < WORLD_WIDTH; x += 46) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y + 2);
    ctx.lineTo(x - 4, GROUND_Y - 8);
    ctx.moveTo(x + 8, GROUND_Y + 2);
    ctx.lineTo(x + 12, GROUND_Y - 7);
    ctx.stroke();
  }
  // Faint yard grid, so placement reads precisely.
  ctx.strokeStyle = 'rgba(255,255,255,0.10)';
  ctx.lineWidth = 1;
  for (let x = 80; x < WORLD_WIDTH; x += 80) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y);
    ctx.lineTo(x, WORLD_HEIGHT);
    ctx.stroke();
  }
}

function drawStarLine(ctx, time) {
  ctx.save();
  ctx.strokeStyle = '#e8a91c';
  ctx.lineWidth = 3;
  ctx.setLineDash([14, 10]);
  ctx.lineDashOffset = -time * 24;
  ctx.beginPath();
  ctx.moveTo(0, STAR_Y);
  ctx.lineTo(WORLD_WIDTH, STAR_Y);
  ctx.stroke();
  ctx.setLineDash([]);
  // The star itself, gently pulsing.
  const pulse = 1 + Math.sin(time * 3) * 0.08;
  ctx.translate(640, STAR_Y);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#ffcf3d';
  ctx.strokeStyle = '#b97f0e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 26 : 11;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#7a5a08';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('STAR LINE — build above it and hold 5s', 180, STAR_Y - 12);
}

function drawCrane(ctx, world) {
  const c = world.crane;
  ctx.save();
  ctx.strokeStyle = '#5b6470';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  // Mast and jib.
  ctx.beginPath();
  ctx.moveTo(c.x - 90, 0);
  ctx.lineTo(c.x - 90, GROUND_Y);
  ctx.moveTo(c.x - 90, 14);
  ctx.lineTo(c.x + 150, 14);
  ctx.moveTo(c.x - 90, 14);
  ctx.lineTo(c.x - 40, 64);
  ctx.stroke();
  ctx.fillStyle = '#e4572e';
  ctx.fillRect(c.x - 108, 4, 36, 26);
  ctx.fillStyle = '#3d4450';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CRANE', c.x - 108, 48);
  // The rope, if a ball hangs from it.
  if (world.wreckBall && world.wreckHeld) {
    const b = world.wreckBall;
    ctx.strokeStyle = '#2c313a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(c.x, c.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBody(ctx, b) {
  ctx.save();
  ctx.translate(b.x, b.y);
  if (b.kind === 'circle') {
    if (b.material === 'metal') {
      const grad = ctx.createRadialGradient(-b.r * 0.35, -b.r * 0.4, b.r * 0.1, 0, 0, b.r);
      grad.addColorStop(0, '#8b95a5');
      grad.addColorStop(0.6, '#4a5260');
      grad.addColorStop(1, '#2c313a');
      ctx.fillStyle = grad;
    } else {
      const grad = ctx.createRadialGradient(-b.r * 0.35, -b.r * 0.4, b.r * 0.1, 0, 0, b.r);
      grad.addColorStop(0, 'rgba(255,255,255,0.55)');
      grad.addColorStop(0.25, b.color);
      grad.addColorStop(1, shade(b.color, -28));
      ctx.fillStyle = grad;
    }
    ctx.beginPath();
    ctx.arc(0, 0, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2;
    ctx.stroke();
    // A spoke so rotation reads.
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(b.angle) * b.r * 0.8, Math.sin(b.angle) * b.r * 0.8);
    ctx.stroke();
    if (b.material === 'metal') {
      ctx.fillStyle = '#f2f2f2';
      ctx.font = `bold ${Math.round(b.r * 0.7)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('500', 0, 1);
    }
  } else {
    ctx.rotate(b.angle);
    ctx.fillStyle = b.color;
    ctx.fillRect(-b.hw, -b.hh, b.hw * 2, b.hh * 2);
    ctx.strokeStyle = 'rgba(0,0,0,0.28)';
    ctx.lineWidth = 2;
    ctx.strokeRect(-b.hw, -b.hh, b.hw * 2, b.hh * 2);
    if (b.material === 'wood') {
      ctx.strokeStyle = 'rgba(90,55,20,0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-b.hw + 6, -2);
      ctx.lineTo(b.hw - 6, -2);
      ctx.moveTo(-b.hw + 6, 3);
      ctx.lineTo(b.hw - 6, 3);
      ctx.stroke();
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath();
      ctx.arc(-b.hw + 8, 0, 2.5, 0, Math.PI * 2);
      ctx.arc(b.hw - 8, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (b.material === 'crate') {
      ctx.strokeStyle = 'rgba(90,55,20,0.5)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-b.hw, -b.hh);
      ctx.lineTo(b.hw, b.hh);
      ctx.moveTo(b.hw, -b.hh);
      ctx.lineTo(-b.hw, b.hh);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,0.2)';
      ctx.lineWidth = 2;
      ctx.strokeRect(-b.hw + 5, -b.hh + 5, b.hw * 2 - 10, b.hh * 2 - 10);
    }
  }
  ctx.restore();
}

/** Darken a #rrggbb colour by percent. */
function shade(hex, percent) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + percent));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + percent));
  const bl = Math.max(0, Math.min(255, (n & 0xff) + percent));
  return `rgb(${r},${g},${bl})`;
}

function drawGhost(ctx, ghost) {
  if (!ghost || !ghost.visible) return;
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.translate(ghost.x, ghost.y);
  if (ghost.kind === 'circle') {
    ctx.fillStyle = ghost.color;
    ctx.beginPath();
    ctx.arc(0, 0, ghost.r, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.rotate(ghost.angle);
    ctx.fillStyle = ghost.color;
    ctx.fillRect(-ghost.hw, -ghost.hh, ghost.hw * 2, ghost.hh * 2);
  }
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 5]);
  ctx.translate(ghost.x, ghost.y);
  if (ghost.kind === 'circle') {
    ctx.beginPath();
    ctx.arc(0, 0, ghost.r + 3, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.rotate(ghost.angle);
    ctx.strokeRect(-ghost.hw - 3, -ghost.hh - 3, ghost.hw * 2 + 6, ghost.hh * 2 + 6);
  }
  ctx.restore();
}

function drawBanner(ctx, world) {
  if (world.won) {
    ctx.save();
    // A dark panel keeps the banner readable over the tower behind it.
    ctx.fillStyle = 'rgba(20,30,45,0.55)';
    ctx.beginPath();
    ctx.roundRect(340, 268, 600, 108, 16);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.fillStyle = '#ffcf3d';
    ctx.fillText('TOWER HELD!', 640, 322);
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillStyle = '#fff8e0';
    ctx.fillText('Your tower stood above the star line — +500', 640, 356);
    ctx.restore();
  } else if (world.paused) {
    ctx.save();
    ctx.fillStyle = 'rgba(20,30,45,0.45)';
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 40px system-ui, sans-serif';
    ctx.fillText('PAUSED', 640, 360);
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('Press Space to resume', 640, 396);
    ctx.restore();
  }
}

export function render(ctx, world, ghost) {
  drawSky(ctx, world.time);
  drawGround(ctx);
  drawStarLine(ctx, world.time);
  drawCrane(ctx, world);
  for (const b of world.bodies) {
    if (b.removed || b.material === 'ground') continue;
    drawBody(ctx, b);
  }
  drawParticles(ctx, world.particles);
  drawGhost(ctx, ghost);
  drawBanner(ctx, world);
  // Keep boxCorners referenced by the module graph for the outline.
  void boxCorners;
}
