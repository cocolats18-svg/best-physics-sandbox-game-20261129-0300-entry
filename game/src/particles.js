// Particles — dust puffs on hard landings, sparks on metal hits and confetti
// when the tower challenge is won. Pure canvas drawing, no assets.

export function makeParticles() {
  return { list: [] };
}

function add(particles, p) {
  if (particles.list.length > 420) particles.list.shift();
  particles.list.push(p);
}

export function spawnDust(particles, x, y, count, strength) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const speed = 20 + Math.random() * 70 * strength;
    add(particles, {
      x,
      y: y - 2,
      vx: Math.cos(a) * speed,
      vy: -Math.abs(Math.sin(a)) * speed * 0.7,
      life: 0,
      maxLife: 0.5 + Math.random() * 0.4,
      size: 3 + Math.random() * 5,
      color: '200,190,170',
      shape: 'dot',
      grav: -60,
    });
  }
}

export function spawnSparks(particles, x, y, count) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const speed = 90 + Math.random() * 160;
    add(particles, {
      x,
      y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      life: 0,
      maxLife: 0.25 + Math.random() * 0.25,
      size: 2 + Math.random() * 2,
      color: '255,214,90',
      shape: 'dot',
      grav: 300,
    });
  }
}

export function spawnConfetti(particles, x, y, count) {
  const colors = ['255,90,90', '90,180,255', '120,220,120', '255,214,90', '200,120,255'];
  for (let i = 0; i < count; i++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.8;
    const speed = 180 + Math.random() * 260;
    add(particles, {
      x: x + (Math.random() - 0.5) * 120,
      y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      life: 0,
      maxLife: 1.4 + Math.random() * 1.2,
      size: 4 + Math.random() * 4,
      color: colors[Math.floor(Math.random() * colors.length)],
      shape: 'rect',
      grav: 420,
      spin: (Math.random() - 0.5) * 12,
      angle: Math.random() * Math.PI,
    });
  }
}

export function updateParticles(particles, dt) {
  for (const p of particles.list) {
    p.life += dt;
    p.vy += p.grav * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.99;
    if (p.spin !== undefined) p.angle += p.spin * dt;
  }
  particles.list = particles.list.filter((p) => p.life < p.maxLife);
}

export function drawParticles(ctx, particles) {
  for (const p of particles.list) {
    const alpha = 1 - p.life / p.maxLife;
    ctx.fillStyle = `rgba(${p.color},${(alpha * 0.9).toFixed(2)})`;
    if (p.shape === 'rect') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle || 0);
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * alpha + 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
