// Tumbleworks physics engine — an original 2D rigid-body solver written for
// this game. Bodies are circles or oriented boxes. Gravity pulls them down,
// collisions are found with SAT (box-box), closest-point (circle-box) and plain
// distance (circle-circle), then resolved with impulses, Coulomb friction and
// positional correction. Rope constraints hold the wrecking ball to its crane.

export const TAU = Math.PI * 2;

let nextBodyId = 1;

/** Create a body. kind: 'circle' | 'box'. density sets mass from size. */
export function makeBody(options) {
  const b = {
    id: nextBodyId++,
    kind: options.kind,
    x: options.x,
    y: options.y,
    vx: 0,
    vy: 0,
    angle: options.angle || 0,
    va: 0,
    r: options.r || 0,
    hw: options.hw || 0,
    hh: options.hh || 0,
    static: !!options.static,
    material: options.material || 'wood',
    color: options.color || '#c98f4e',
    restitution: options.restitution ?? 0.15,
    friction: options.friction ?? 0.55,
    sleeping: false,
    rest: 0,
    spawnX: options.x,
    spawnY: options.y,
    userPlaced: !!options.userPlaced,
    bornAt: 0,
    removed: false,
  };
  const area = b.kind === 'circle' ? Math.PI * b.r * b.r : 4 * b.hw * b.hh;
  const density = options.density ?? 0.0012;
  const mass = b.static ? 0 : area * density;
  b.invMass = mass > 0 ? 1 / mass : 0;
  let inertia;
  if (b.kind === 'circle') inertia = 0.5 * mass * b.r * b.r;
  else inertia = (mass * (4 * b.hw * b.hw + 4 * b.hh * b.hh)) / 12;
  b.invInertia = inertia > 0 ? 1 / inertia : 0;
  return b;
}

/** The four corners of a box body in world space. */
export function boxCorners(b) {
  const c = Math.cos(b.angle);
  const s = Math.sin(b.angle);
  const ux = c;
  const uy = s;
  const vx = -s;
  const vy = c;
  return [
    { x: b.x + ux * b.hw + vx * b.hh, y: b.y + uy * b.hw + vy * b.hh },
    { x: b.x + ux * b.hw - vx * b.hh, y: b.y + uy * b.hw - vy * b.hh },
    { x: b.x - ux * b.hw - vx * b.hh, y: b.y - uy * b.hw - vy * b.hh },
    { x: b.x - ux * b.hw + vx * b.hh, y: b.y - uy * b.hw + vy * b.hh },
  ];
}

/** Wake a body and clear its rest timer: a woken body must not fall asleep
 * again on the very next step from a stale timer. */
export function wakeBody(b) {
  b.sleeping = false;
  b.rest = 0;
}

function integrate(world, h) {
  const g = world.gravity;
  for (const b of world.bodies) {
    if (b.static || b.sleeping || b.removed) continue;
    b.vy += g * h;
    // Light air drag keeps fast chaos readable and lets towers settle.
    b.vx *= 0.999;
    b.vy *= 0.9995;
    b.va *= 0.985;
    b.x += b.vx * h;
    b.y += b.vy * h;
    b.angle += b.va * h;
    const speedSq = b.vx * b.vx + b.vy * b.vy;
    // A body that has nearly stopped settles quickly: sleeping freezes the
    // tiny solver jitter that would otherwise ratchet a stack apart.
    if (speedSq < 625 && Math.abs(b.va) < 0.6) {
      b.rest += h;
      if (b.rest > 0.35) {
        b.sleeping = true;
        b.vx = 0;
        b.vy = 0;
        b.va = 0;
      }
    } else {
      b.rest = 0;
    }
  }
}

/** A mouse drag is a stiff spring pulling the grabbed body to the pointer. */
function applyDrag(world, h) {
  const d = world.drag;
  if (!d || !d.body || d.body.removed || d.body.static) return;
  const b = d.body;
  wakeBody(b);
  const px = b.x + d.ox;
  const py = b.y + d.oy;
  const k = 34;
  const tx = d.x - px;
  const ty = d.y - py;
  b.vx += (tx * k - b.vx * 6) * h * 8;
  b.vy += (ty * k - b.vy * 6) * h * 8;
  b.va *= 0.9;
}

function solveRopes(world) {
  for (const rope of world.ropes) {
    const b = rope.body;
    if (!b || b.removed) continue;
    const dx = b.x - rope.px;
    const dy = b.y - rope.py;
    const dist = Math.hypot(dx, dy);
    if (dist > rope.len && dist > 0.0001) {
      const nx = dx / dist;
      const ny = dy / dist;
      b.x = rope.px + nx * rope.len;
      b.y = rope.py + ny * rope.len;
      const radial = b.vx * nx + b.vy * ny;
      if (radial > 0) {
        b.vx -= radial * nx;
        b.vy -= radial * ny;
      }
    }
  }
}

function resolveContact(a, b, nx, ny, px, py, pen, world, corrScale = 1, correct = true) {
  const rax = px - a.x;
  const ray = py - a.y;
  const rbx = px - b.x;
  const rby = py - b.y;
  const rvx = b.vx - b.va * rby - (a.vx - a.va * ray);
  const rvy = b.vy + b.va * rbx - (a.vy + a.va * rax);
  const vn = rvx * nx + rvy * ny;
  if (vn > 0) return;
  // Any real hit wakes a sleeper first. A body that stays asleep is treated
  // as immovable for this contact, so it can never collect velocity while
  // flagged asleep and fly off when something finally wakes it.
  if (vn < -30) {
    wakeBody(a);
    wakeBody(b);
  }
  const aIM = a.sleeping ? 0 : a.invMass;
  const bIM = b.sleeping ? 0 : b.invMass;
  const aII = a.sleeping ? 0 : a.invInertia;
  const bII = b.sleeping ? 0 : b.invInertia;
  const crossA = rax * ny - ray * nx;
  const crossB = rbx * ny - rby * nx;
  const kn = aIM + bIM + aII * crossA * crossA + bII * crossB * crossB;
  if (kn <= 0) return;
  // Restitution only for a real hit, so resting stacks do not jitter.
  const e = vn < -140 ? Math.min(a.restitution, b.restitution) : 0;
  const jn = (-(1 + e) * vn) / kn;
  const jx = jn * nx;
  const jy = jn * ny;
  a.vx -= jx * aIM;
  a.vy -= jy * aIM;
  a.va -= aII * (rax * jy - ray * jx);
  b.vx += jx * bIM;
  b.vy += jy * bIM;
  b.va += bII * (rbx * jy - rby * jx);
  // Coulomb friction, clamped by the normal impulse. The relative velocity is
  // recomputed after the normal impulse: friction from the pre-impulse
  // velocity can point the wrong way and ratchet a resting stack sideways.
  const rvx2 = b.vx - b.va * rby - (a.vx - a.va * ray);
  const rvy2 = b.vy + b.va * rbx - (a.vy + a.va * rax);
  const tx = -ny;
  const ty = nx;
  const vt = rvx2 * tx + rvy2 * ty;
  const mu = Math.sqrt(a.friction * b.friction);
  let jt = -vt / kn;
  const maxFriction = mu * jn;
  if (jt > maxFriction) jt = maxFriction;
  if (jt < -maxFriction) jt = -maxFriction;
  const fx = jt * tx;
  const fy = jt * ty;
  a.vx -= fx * aIM;
  a.vy -= fy * aIM;
  a.va -= aII * (rax * fy - ray * fx);
  b.vx += fx * bIM;
  b.vy += fy * bIM;
  b.va += bII * (rbx * fy - rby * fx);
  // Positional correction, split by inverse mass and shared across the
  // manifold's contacts so two contacts do not over-separate the pair. It
  // runs only on the correcting pass: the velocity passes before it must not
  // shove bodies apart, or a stack jitters instead of settling.
  const invSum = aIM + bIM;
  if (correct && invSum > 0) {
    const corr = (Math.max(pen - 0.5, 0) * 0.8 * corrScale) / invSum;
    a.x -= nx * corr * aIM;
    a.y -= ny * corr * aIM;
    b.x += nx * corr * bIM;
    b.y += ny * corr * bIM;
  }
  if (correct && vn < -160) {
    world.impacts.push({ x: px, y: py, speed: -vn });
  }
}

function collideCircleCircle(a, b, world, correct) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const rr = a.r + b.r;
  const d2 = dx * dx + dy * dy;
  if (d2 >= rr * rr || d2 === 0) return;
  const d = Math.sqrt(d2);
  resolveContact(a, b, dx / d, dy / d, a.x + (dx / d) * a.r, a.y + (dy / d) * a.r, rr - d, world, 1, correct);
}

function collideCircleBox(circle, box, world, correct) {
  const c = Math.cos(-box.angle);
  const s = Math.sin(-box.angle);
  const dx = circle.x - box.x;
  const dy = circle.y - box.y;
  const lx = dx * c - dy * s;
  const ly = dx * s + dy * c;
  const cx = Math.max(-box.hw, Math.min(box.hw, lx));
  const cy = Math.max(-box.hh, Math.min(box.hh, ly));
  let nx;
  let ny;
  let pen;
  let px;
  let py;
  if (cx === lx && cy === ly) {
    // Circle centre is inside the box: push out along the shallowest axis.
    const ox = box.hw - Math.abs(lx);
    const oy = box.hh - Math.abs(ly);
    if (ox < oy) {
      const sx = lx >= 0 ? 1 : -1;
      nx = Math.cos(box.angle) * sx;
      ny = Math.sin(box.angle) * sx;
      pen = ox + circle.r;
      px = circle.x;
      py = circle.y;
    } else {
      const sy = ly >= 0 ? 1 : -1;
      nx = -Math.sin(box.angle) * sy;
      ny = Math.cos(box.angle) * sy;
      pen = oy + circle.r;
      px = circle.x;
      py = circle.y;
    }
  } else {
    const wx = box.x + cx * Math.cos(box.angle) - cy * Math.sin(box.angle);
    const wy = box.y + cx * Math.sin(box.angle) + cy * Math.cos(box.angle);
    const ex = circle.x - wx;
    const ey = circle.y - wy;
    const dist = Math.hypot(ex, ey);
    if (dist >= circle.r || dist === 0) return;
    nx = ex / dist;
    ny = ey / dist;
    pen = circle.r - dist;
    px = wx;
    py = wy;
  }
  // Normal must point from the box toward the circle.
  if ((circle.x - box.x) * nx + (circle.y - box.y) * ny < 0) {
    nx = -nx;
    ny = -ny;
  }
  resolveContact(box, circle, nx, ny, px, py, pen, world, 1, correct);
}

function projectCorners(corners, ax, ay) {
  let min = Infinity;
  let max = -Infinity;
  for (const p of corners) {
    const d = p.x * ax + p.y * ay;
    if (d < min) min = d;
    if (d > max) max = d;
  }
  return { min, max };
}

/** True when point p lies inside box b (a small slop forgives float error). */
function pointInBox(p, b) {
  const c = Math.cos(-b.angle);
  const s = Math.sin(-b.angle);
  const dx = p.x - b.x;
  const dy = p.y - b.y;
  const lx = dx * c - dy * s;
  const ly = dx * s + dy * c;
  return Math.abs(lx) <= b.hw + 0.5 && Math.abs(ly) <= b.hh + 0.5;
}

function collideBoxBox(a, b, world, correct) {
  const ca = boxCorners(a);
  const cb = boxCorners(b);
  const axes = [
    { x: Math.cos(a.angle), y: Math.sin(a.angle) },
    { x: -Math.sin(a.angle), y: Math.cos(a.angle) },
    { x: Math.cos(b.angle), y: Math.sin(b.angle) },
    { x: -Math.sin(b.angle), y: Math.cos(b.angle) },
  ];
  let bestPen = Infinity;
  let bestAxis = null;
  for (const axis of axes) {
    const pa = projectCorners(ca, axis.x, axis.y);
    const pb = projectCorners(cb, axis.x, axis.y);
    const overlap = Math.min(pa.max, pb.max) - Math.max(pa.min, pb.min);
    if (overlap <= 0) return;
    if (overlap < bestPen) {
      bestPen = overlap;
      bestAxis = axis;
    }
  }
  let nx = bestAxis.x;
  let ny = bestAxis.y;
  if ((b.x - a.x) * nx + (b.y - a.y) * ny < 0) {
    nx = -nx;
    ny = -ny;
  }
  // A stack stands on two contact points, not one: a single corner contact
  // torques a resting box off its perch. Gather every vertex of each box that
  // lies inside the other, deepest first, and resolve up to two of them. The
  // depth of a vertex is how far it crossed the other box's near face along
  // the normal — measured to the near support point, never the far one.
  let supAplus = ca[0];
  let highA = -Infinity;
  for (const p of ca) {
    const d = p.x * nx + p.y * ny;
    if (d > highA) {
      highA = d;
      supAplus = p;
    }
  }
  let supBminus = cb[0];
  let lowB = Infinity;
  for (const p of cb) {
    const d = p.x * nx + p.y * ny;
    if (d < lowB) {
      lowB = d;
      supBminus = p;
    }
  }
  const contacts = [];
  for (const p of ca) {
    if (pointInBox(p, b)) {
      const depth = (p.x - supBminus.x) * nx + (p.y - supBminus.y) * ny;
      if (depth > 0) contacts.push({ x: p.x, y: p.y, depth });
    }
  }
  for (const p of cb) {
    if (pointInBox(p, a)) {
      const depth = (supAplus.x - p.x) * nx + (supAplus.y - p.y) * ny;
      if (depth > 0) contacts.push({ x: p.x, y: p.y, depth });
    }
  }
  if (contacts.length === 0) {
    contacts.push({ x: (supAplus.x + supBminus.x) / 2, y: (supAplus.y + supBminus.y) / 2, depth: bestPen });
  }
  contacts.sort((p, q) => q.depth - p.depth);
  // Manifold reduction: keep the deepest contact, then the one farthest from
  // it along the tangent, so the support base is as wide as possible. Taking
  // the two deepest can put both contacts on one side and tip the box.
  let use = [contacts[0]];
  if (contacts.length > 1) {
    const tx = -ny;
    const ty = nx;
    let best = null;
    let bestDist = -1;
    for (let i = 1; i < contacts.length; i++) {
      const d = Math.abs((contacts[i].x - contacts[0].x) * tx + (contacts[i].y - contacts[0].y) * ty);
      if (d > bestDist) {
        bestDist = d;
        best = contacts[i];
      }
    }
    if (best) use.push(best);
  }
  const share = 1 / use.length;
  for (const c of use) resolveContact(a, b, nx, ny, c.x, c.y, c.depth, world, share, correct);
}

function collidePair(a, b, world, correct) {
  if (a.removed || b.removed) return;
  if (a.static && b.static) return;
  if (a.sleeping && b.sleeping) return;
  // Cheap broad phase: skip pairs whose bounding circles cannot touch.
  const ra = a.kind === 'circle' ? a.r : Math.hypot(a.hw, a.hh);
  const rb = b.kind === 'circle' ? b.r : Math.hypot(b.hw, b.hh);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  if (dx * dx + dy * dy > (ra + rb) * (ra + rb)) return;
  if (a.kind === 'circle' && b.kind === 'circle') collideCircleCircle(a, b, world, correct);
  else if (a.kind === 'circle') collideCircleBox(a, b, world, correct);
  else if (b.kind === 'circle') collideCircleBox(b, a, world, correct);
  else collideBoxBox(a, b, world, correct);
}

function collideWorld(world, correct) {
  const list = world.bodies;
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      collidePair(list[i], list[j], world, correct);
    }
  }
}

/** Advance the world by dt seconds (clamped by the caller). */
export function stepWorld(world, dt) {
  world.impacts.length = 0;
  const sub = 4;
  const h = dt / sub;
  for (let i = 0; i < sub; i++) {
    integrate(world, h);
    applyDrag(world, h);
    for (let k = 0; k < 3; k++) solveRopes(world);
    // Velocity iterations: one pass leaves most of an impulse in the rotation
    // of a long plank, so a stack's weight never reaches the floor. Six
    // velocity-only passes let the impulses converge through a tall stack,
    // then one correcting pass settles positions and records hard impacts.
    for (let k = 0; k < 6; k++) collideWorld(world, false);
    collideWorld(world, true);
  }
  // Drop removed bodies so the list stays short.
  if (world.bodies.some((b) => b.removed)) {
    world.bodies = world.bodies.filter((b) => !b.removed);
  }
}
