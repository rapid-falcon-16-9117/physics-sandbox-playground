// physics.js — the verlet point-mass engine: points, sticks, gravity,
// ground and water collision, breakable joints. No external libraries.
export const GRAVITY = 0.5;
export const GROUND_Y = 660;
export const GAP_LEFT = 600;
export const GAP_RIGHT = 780;
export const WATER_Y = 668;
export const WORLD_W = 1280;
export const WORLD_H = 800;

export function inGap(x) {
  return x > GAP_LEFT && x < GAP_RIGHT;
}

export class PhysPoint {
  constructor(x, y, opts = {}) {
    this.x = x;
    this.y = y;
    this.px = x;
    this.py = y;
    this.pinned = !!opts.pinned;
    this.mass = opts.mass ?? 1;
    this.mat = opts.mat ?? 'wood';
    this.wheel = !!opts.wheel;
    this.balloon = !!opts.balloon;
    this.thruster = !!opts.thruster;
    this.rover = !!opts.rover;
    this.r = opts.r ?? 5;
    this.splashed = false;
    this.id = -1;
  }
  // Give the point an initial velocity (verlet: previous position offset).
  kick(vx, vy) {
    this.px = this.x - vx;
    this.py = this.y - vy;
  }
}

export class PhysStick {
  constructor(a, b, mat) {
    this.a = a;
    this.b = b;
    this.mat = mat;
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    this.rest = Math.hypot(dx, dy);
    this.broken = false;
    // A stick the scene deliberately weakens so it snaps under load.
    this.weak = false;
  }
}

export class PhysicsWorld {
  constructor(hooks = {}) {
    this.points = [];
    this.sticks = [];
    this.time = 0;
    this.wind = 0;
    this.thrustOn = false;
    this.onBreak = hooks.onBreak ?? null;
    this.onSplash = hooks.onSplash ?? null;
    this.onLand = hooks.onLand ?? null;
  }

  addPoint(p) {
    p.id = this.points.length;
    this.points.push(p);
    return p;
  }

  addStick(a, b, mat) {
    // Never double-link the same pair.
    for (const s of this.sticks) {
      if (!s.broken && ((s.a === a && s.b === b) || (s.a === b && s.b === a))) return s;
    }
    const s = new PhysStick(a, b, mat);
    this.sticks.push(s);
    return s;
  }

  removePoint(p) {
    this.sticks = this.sticks.filter((s) => s.a !== p && s.b !== p);
    this.points = this.points.filter((q) => q !== p);
    this.points.forEach((q, i) => { q.id = i; });
  }

  removeStick(s) {
    this.sticks = this.sticks.filter((q) => q !== s);
  }

  nearestPoint(x, y, maxDist) {
    let best = null;
    let bestD = maxDist;
    for (const p of this.points) {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) { bestD = d; best = p; }
    }
    return best;
  }

  nearestStick(x, y, maxDist) {
    let best = null;
    let bestD = maxDist;
    for (const s of this.sticks) {
      if (s.broken) continue;
      const mx = (s.a.x + s.b.x) / 2;
      const my = (s.a.y + s.b.y) / 2;
      const d = Math.hypot(mx - x, my - y);
      if (d < bestD) { bestD = d; best = s; }
    }
    return best;
  }

  step() {
    this.time += 1;
    // 1. Integrate every free point (verlet, damped).
    for (const p of this.points) {
      if (p.pinned) continue;
      let ax = this.wind * 0.02;
      let ay = GRAVITY;
      if (p.balloon) ay -= 0.62; // a balloon lifts more than gravity pulls
      if (p.thruster && this.thrustOn) { ax += 0.55; ay -= 0.9; }
      const vx = (p.x - p.px) * 0.995;
      const vy = (p.y - p.py) * 0.995;
      p.px = p.x;
      p.py = p.y;
      p.x += vx + ax;
      p.y += vy + ay;
    }
    // 2. Satisfy sticks, several passes so structures hold their shape.
    for (let iter = 0; iter < 8; iter++) {
      for (const s of this.sticks) {
        if (s.broken) continue;
        const a = s.a;
        const b = s.b;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 0.0001;
        const strain = (dist - s.rest) / s.rest;
        const limit = s.weak ? 0.05 : breakStrainOf(s.mat);
        if (Math.abs(strain) > limit) {
          s.broken = true;
          if (this.onBreak) this.onBreak(s);
          continue;
        }
        // Rope only pulls, never pushes.
        if (s.mat === 'rope' && dist < s.rest) continue;
        const diff = (dist - s.rest) / dist;
        const wa = a.pinned ? 0 : 1 / a.mass;
        const wb = b.pinned ? 0 : 1 / b.mass;
        const wsum = wa + wb;
        if (wsum === 0) continue;
        const ox = dx * diff * 0.5;
        const oy = dy * diff * 0.5;
        if (!a.pinned) { a.x += ox * (wa / wsum) * 2 * 0.5; a.y += oy * (wa / wsum) * 2 * 0.5; }
        if (!b.pinned) { b.x -= ox * (wb / wsum) * 2 * 0.5; b.y -= oy * (wb / wsum) * 2 * 0.5; }
      }
    }
    // 3. Ground, walls and water.
    for (const p of this.points) {
      if (p.pinned) continue;
      const radius = p.wheel ? 16 : p.r;
      const gap = inGap(p.x);
      if (!gap && p.y + radius > GROUND_Y) {
        const impact = p.y - p.py;
        if (impact > 6 && this.onLand) this.onLand(p, impact);
        p.y = GROUND_Y - radius;
        // Friction: wheels roll, everything else grips.
        const keep = p.wheel ? 0.985 : 0.55;
        p.px = p.x - (p.x - p.px) * keep;
        p.py = p.y;
      }
      if (gap && p.y > WATER_Y) {
        if (!p.splashed && this.onSplash) this.onSplash(p);
        p.splashed = true;
        // Water drags hard and buoys a little.
        p.px = p.x - (p.x - p.px) * 0.7;
        p.py = p.y - (p.y - p.py) * 0.7;
        p.y -= 0.25;
        if (p.y > WATER_Y + 40) p.y = WATER_Y + 40;
      } else if (!gap) {
        p.splashed = false;
      }
      if (p.x < radius) { p.x = radius; p.px = p.x; }
      if (p.x > WORLD_W - radius) { p.x = WORLD_W - radius; p.px = p.x; }
      if (p.y < radius) { p.y = radius; p.py = p.y; }
    }
    // 4. Points rest on sticks they are not part of, so a rover's wheels
    // can drive along a bridge deck instead of falling through it. Sticks
    // one joint away from the point belong to the same vehicle or structure:
    // never collide with them, or the push-out fights the joints and injects
    // energy (a parked rover creeps away on its own).
    for (const p of this.points) {
      if (p.pinned) continue;
      const own = new Set([p.id]);
      for (const s of this.sticks) {
        if (s.broken) continue;
        if (s.a === p) own.add(s.b.id);
        if (s.b === p) own.add(s.a.id);
      }
      for (const s of this.sticks) {
        if (s.broken || own.has(s.a.id) || own.has(s.b.id)) continue;
        const dx = s.b.x - s.a.x;
        const dy = s.b.y - s.a.y;
        const len2 = dx * dx + dy * dy;
        if (len2 < 0.001) continue;
        let t = ((p.x - s.a.x) * dx + (p.y - s.a.y) * dy) / len2;
        t = Math.max(0, Math.min(1, t));
        const cx = s.a.x + dx * t;
        const cy = s.a.y + dy * t;
        const ox = p.x - cx;
        const oy = p.y - cy;
        const dist = Math.hypot(ox, oy) || 0.0001;
        const minDist = (p.wheel ? 16 : p.r) + 3;
        if (dist < minDist) {
          const push = (minDist - dist) / dist;
          p.x += ox * push;
          p.y += oy * push;
        }
      }
    }
  }
}

export function breakStrainOf(mat) {
  switch (mat) {
    case 'steel': return 0.7;
    case 'rope': return 0.45;
    case 'wood': return 0.28;
    default: return 0.3;
  }
}
