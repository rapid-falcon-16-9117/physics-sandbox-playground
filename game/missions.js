// missions.js — the three goals beyond free play, their checks, the
// score, and the completion banner the player (and the screenshots) see.
import { GAP_LEFT, GAP_RIGHT, GROUND_Y } from './physics.js';

export const MISSIONS = [
  {
    id: 'bridge',
    name: 'Bridge the Gap',
    desc: 'Link the left bank to the right bank with your own beams',
  },
  {
    id: 'rover',
    name: 'Launch the Rover',
    desc: 'Get the rover past the far bank (x over 800)',
  },
  {
    id: 'tower',
    name: 'Tower 300px',
    desc: 'Raise a connected structure 300px above the ground',
  },
];

export class MissionTracker {
  constructor() {
    this.done = { bridge: false, rover: false, tower: false };
    this.partsPlaced = 0;
    this.justCompleted = null;
    this.roverSeenLeft = false;
  }

  get score() {
    const doneCount = Object.values(this.done).filter(Boolean).length;
    return doneCount * 100 + this.partsPlaced * 2;
  }

  get doneCount() {
    return Object.values(this.done).filter(Boolean).length;
  }

  // A bridge exists when unbroken sticks connect a point on the left bank
  // to a point on the right bank.
  checkBridge(world) {
    const adj = new Map();
    const link = (a, b) => {
      if (!adj.has(a.id)) adj.set(a.id, []);
      if (!adj.has(b.id)) adj.set(b.id, []);
      adj.get(a.id).push(b.id);
      adj.get(b.id).push(a.id);
    };
    for (const s of world.sticks) {
      if (!s.broken) link(s.a, s.b);
    }
    const left = world.points.filter((p) => p.x < GAP_LEFT - 20 && p.y > GROUND_Y - 120);
    const right = new Set(world.points.filter((p) => p.x > GAP_RIGHT + 20 && p.y > GROUND_Y - 120).map((p) => p.id));
    if (left.length === 0 || right.size === 0) return false;
    const seen = new Set();
    const queue = left.map((p) => p.id);
    while (queue.length > 0) {
      const id = queue.pop();
      if (right.has(id)) return true;
      if (seen.has(id)) continue;
      seen.add(id);
      for (const n of adj.get(id) ?? []) if (!seen.has(n)) queue.push(n);
    }
    return false;
  }

  checkRover(world) {
    return this.roverSeenLeft && world.points.some((p) => p.rover && p.x > 800);
  }

  // The tallest connected structure: a point with at least one stick,
  // at least 300px above the ground, balloons excluded.
  checkTower(world) {
    let top = GROUND_Y;
    for (const p of world.points) {
      if (p.balloon || p.pinned) continue;
      const linked = world.sticks.some((s) => !s.broken && (s.a === p || s.b === p));
      if (linked && p.y < top) top = p.y;
    }
    return GROUND_Y - top >= 300;
  }

  // Re-check every mission; returns the id of one newly completed, if any.
  update(world) {
    this.justCompleted = null;
    // The rover only counts once it has been seen on the left bank first,
    // so a cart parked on the far bank can never complete the mission.
    if (!this.roverSeenLeft) {
      this.roverSeenLeft = world.points.some((p) => p.rover && p.x < GAP_LEFT);
    }
    const checks = {
      bridge: this.checkBridge(world),
      rover: this.checkRover(world),
      tower: this.checkTower(world),
    };
    for (const m of MISSIONS) {
      if (checks[m.id] && !this.done[m.id]) {
        this.done[m.id] = true;
        this.justCompleted = m.id;
      }
    }
    return this.justCompleted;
  }

  missionName(id) {
    return MISSIONS.find((m) => m.id === id)?.name ?? id;
  }
}
