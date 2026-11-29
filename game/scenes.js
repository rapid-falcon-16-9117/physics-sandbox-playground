// scenes.js — preset builders: the interactive opening scene and the four
// deterministic staged scenes the screenshots are taken from. Every scene
// is built from the same parts the player uses, nothing is faked.
import { PhysPoint, GROUND_Y } from './physics.js';

// A chain of beams between two points, split into `n` segments.
function beamRun(world, x0, y0, x1, y1, n, mat) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    pts.push(world.addPoint(new PhysPoint(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, { mat })));
  }
  for (let i = 0; i < n; i++) world.addStick(pts[i], pts[i + 1], mat);
  return pts;
}

// A truss tower of stacked triangles. Base points are pinned to the ground.
// `weakLevel` marks one level's diagonals as fragile so it gives way;
// `breakLevels` pre-breaks those levels outright, so the tower is already
// failing when the scene starts. `matAt(i)` picks the material per level.
function buildTower(world, x, baseY, levels, mat, opts = {}) {
  const W = 56;
  const H = 42;
  const lean = opts.lean ?? 0;
  const matAt = opts.matAt ?? (() => mat);
  const broken = new Set(opts.breakLevels ?? []);
  let prevL = null;
  let prevR = null;
  let topL = null;
  let topR = null;
  for (let i = 0; i < levels; i++) {
    const m = matAt(i);
    const y = baseY - i * H;
    const off = lean * i;
    const L = world.addPoint(new PhysPoint(x - W / 2 + off, y, { mat: m }));
    const R = world.addPoint(new PhysPoint(x + W / 2 + off, y, { mat: m }));
    if (i === 0) { L.pinned = true; R.pinned = true; }
    world.addStick(L, R, m);
    if (prevL) {
      world.addStick(prevL, L, m);
      world.addStick(prevR, R, m);
      const d = world.addStick(prevL, R, m);
      const d2 = world.addStick(prevR, L, m);
      if (opts.weakLevel === i) { d.weak = true; d2.weak = true; }
      if (broken.has(i)) { d.broken = true; d2.broken = true; }
    }
    prevL = L;
    prevR = R;
    topL = L;
    topR = R;
  }
  return { topY: baseY - (levels - 1) * H, topX: x + lean * (levels - 1), topL, topR };
}

// A two-wheeled rover with a chassis, a cabin and a rear thruster.
// `wheelY` is the height the wheels rest at; the rover is tagged rover:true.
function buildRover(world, x, wheelY) {
  const c1 = world.addPoint(new PhysPoint(x - 26, wheelY - 18, { mat: 'steel' }));
  const c2 = world.addPoint(new PhysPoint(x + 26, wheelY - 18, { mat: 'steel' }));
  const w1 = world.addPoint(new PhysPoint(x - 20, wheelY, { wheel: true, rover: true, mass: 1.4 }));
  const w2 = world.addPoint(new PhysPoint(x + 20, wheelY, { wheel: true, rover: true, mass: 1.4 }));
  const cab = world.addPoint(new PhysPoint(x, wheelY - 34, { mat: 'wood' }));
  const thr = world.addPoint(new PhysPoint(x - 40, wheelY - 24, { thruster: true, mass: 1.2 }));
  world.addStick(c1, c2, 'steel');
  world.addStick(c1, w1, 'steel');
  world.addStick(c2, w2, 'steel');
  world.addStick(c1, w2, 'steel');
  world.addStick(c2, w1, 'steel');
  world.addStick(c1, cab, 'wood');
  world.addStick(c2, cab, 'wood');
  world.addStick(c1, thr, 'steel');
  return { c1, c2, w1, w2, cab, thr };
}

function kickRover(rover, vx, vy) {
  for (const p of [rover.c1, rover.c2, rover.w1, rover.w2, rover.cab, rover.thr]) {
    p.kick(vx, vy);
  }
}

// A rigid deck-truss bridge across the river gap: a wooden deck on top,
// a steel truss hanging below it (clear of anything driving over the
// deck), verticals and diagonals between them, anchored to pinned points
// on both banks. Completes the Bridge the Gap mission.
function buildBridge(world) {
  const deckY = 625;
  const botY = 655;
  const xs = [560, 597, 634, 671, 708, 745, 782, 820];
  const deck = xs.map((x) => world.addPoint(new PhysPoint(x, deckY, { mat: 'wood' })));
  const bot = xs.map((x) => world.addPoint(new PhysPoint(x, botY, { mat: 'steel' })));
  for (let i = 0; i < xs.length - 1; i++) {
    world.addStick(deck[i], deck[i + 1], 'wood');
    world.addStick(bot[i], bot[i + 1], 'steel');
    world.addStick(deck[i], bot[i], 'steel');
    world.addStick(deck[i], bot[i + 1], 'steel');
    // Cross-brace every other bay so the truss cannot shear.
    if (i % 2 === 0) world.addStick(bot[i], deck[i + 1], 'steel');
  }
  world.addStick(deck[xs.length - 1], bot[xs.length - 1], 'steel');
  const aL = world.addPoint(new PhysPoint(560, GROUND_Y, { pinned: true, mat: 'anchor' }));
  const aR = world.addPoint(new PhysPoint(820, GROUND_Y, { pinned: true, mat: 'anchor' }));
  world.addStick(aL, deck[0], 'steel');
  world.addStick(aL, bot[0], 'steel');
  world.addStick(aR, deck[xs.length - 1], 'steel');
  world.addStick(aR, bot[xs.length - 1], 'steel');
  // Two piers on the riverbed carry the mid-span, so the deck stays level.
  for (const [footX, d1, d2] of [[653, 2, 3], [727, 4, 5]]) {
    const foot = world.addPoint(new PhysPoint(footX, 795, { pinned: true, mat: 'anchor' }));
    world.addStick(foot, bot[d1], 'steel');
    world.addStick(foot, bot[d2], 'steel');
  }
  return { deck, bot, aL, aR };
}

// The scene the player first meets: a bridge missing its last bay, a
// parked rover and the foot of a tower, ready to be finished.
export function buildDemo(world) {
  const { deck, bot } = buildBridge(world);
  // Unfinished: the last bay is missing, inviting the player to span it.
  world.removePoint(deck[deck.length - 1]);
  world.removePoint(bot[bot.length - 1]);
  buildRover(world, 420, GROUND_Y - 16);
  buildTower(world, 180, GROUND_Y, 3, 'wood');
  const b = world.addPoint(new PhysPoint(300, 420, { balloon: true, mass: 0.6 }));
  const anchor = world.addPoint(new PhysPoint(300, 520, { pinned: true, mat: 'anchor' }));
  world.addStick(anchor, b, 'rope');
  return { steps: 0, banner: null, bannerSub: null };
}

// Cover: a wood tower mid-collapse on the left bank, a rover launched off
// a ramp and airborne over the gap, the finished bridge below, and the
// Bridge the Gap mission already complete.
export function buildCover(world) {
  const { deck } = buildBridge(world);
  const tower = buildTower(world, 500, GROUND_Y, 7, 'wood', {
    lean: 3,
    breakLevels: [2, 3],
  });
  tower.topL.kick(1.6, 0);
  tower.topR.kick(1.6, 0);
  // Launch ramp rising off the bridge deck.
  const r1 = world.addPoint(new PhysPoint(622, 588, { mat: 'steel' }));
  const r2 = world.addPoint(new PhysPoint(648, 552, { mat: 'steel' }));
  world.addStick(deck[1], r1, 'steel');
  world.addStick(r1, r2, 'steel');
  world.addStick(deck[2], r1, 'steel');
  const rover = buildRover(world, 630, 510);
  kickRover(rover, 3.5, -5);
  return {
    steps: 28,
    banner: 'MISSION COMPLETE',
    bannerSub: 'Bridge the Gap — the rover is airborne!',
  };
}

// A finished bridge with the rover crossing its middle, wheels on the deck.
export function buildBridgeScene(world) {
  buildBridge(world);
  const rover = buildRover(world, 660, 625 - 16);
  kickRover(rover, 0.9, 0);
  // A second cart waiting on the left bank.
  buildRover(world, 430, GROUND_Y - 16);
  return {
    steps: 45,
    banner: 'MISSION COMPLETE',
    bannerSub: 'Bridge the Gap — rover crossing the river',
  };
}

// A nine-level tower — steel base, wood top — leaning in the wind with a
// balloon tethered to its crown and loose planks tumbling below.
export function buildTowerScene(world) {
  const top = buildTower(world, 420, GROUND_Y, 9, 'wood', {
    lean: 1.5,
    matAt: (i) => (i < 3 ? 'steel' : 'wood'),
  });
  // A balloon tethered to the crown: it floats at its rope's length.
  const bal = world.addPoint(new PhysPoint(top.topX, top.topY - 62, { balloon: true, mass: 0.6 }));
  world.addStick(top.topL, bal, 'rope');
  // Two loose planks tumbling off the middle (fixed kicks, deterministic).
  for (const [x, y, vx] of [[360, 480, -0.9], [490, 520, 1.1]]) {
    const p = world.addPoint(new PhysPoint(x, y, { mat: 'wood' }));
    p.kick(vx, -1);
  }
  // A small rover parked on the right bank, looking up.
  buildRover(world, 900, GROUND_Y - 16);
  return {
    steps: 70,
    banner: 'MISSION COMPLETE',
    bannerSub: 'Tower 300px — 378px tall and still standing',
  };
}

// A builder's yard: an A-frame hut, a rope-hung weight, a tethered
// balloon, a wheelbarrow and a thruster cart — every tool on show.
export function buildToolsScene(world) {
  // A-frame hut.
  const aL = world.addPoint(new PhysPoint(180, GROUND_Y, { pinned: true, mat: 'anchor' }));
  const aR = world.addPoint(new PhysPoint(340, GROUND_Y, { pinned: true, mat: 'anchor' }));
  const peak = world.addPoint(new PhysPoint(260, 520, { mat: 'wood' }));
  world.addStick(aL, peak, 'wood');
  world.addStick(aR, peak, 'wood');
  const mid = world.addPoint(new PhysPoint(260, 590, { mat: 'wood' }));
  world.addStick(aL, mid, 'wood');
  world.addStick(aR, mid, 'wood');
  // Rope-hung weight swinging from the peak.
  const w = world.addPoint(new PhysPoint(300, 600, { mat: 'weight', mass: 3.2 }));
  world.addStick(peak, w, 'rope');
  w.kick(1.2, 0);
  // Wheelbarrow: two wheels and a beam bed, parked on the left bank.
  const w1 = world.addPoint(new PhysPoint(410, GROUND_Y - 16, { wheel: true, mass: 1.4 }));
  const w2 = world.addPoint(new PhysPoint(460, GROUND_Y - 16, { wheel: true, mass: 1.4 }));
  const bed = world.addPoint(new PhysPoint(435, GROUND_Y - 40, { mat: 'wood' }));
  world.addStick(w1, bed, 'steel');
  world.addStick(w2, bed, 'steel');
  world.addStick(w1, w2, 'steel');
  // Tethered balloon.
  const bal = world.addPoint(new PhysPoint(540, 430, { balloon: true, mass: 0.6 }));
  const tether = world.addPoint(new PhysPoint(540, 560, { pinned: true, mat: 'anchor' }));
  world.addStick(tether, bal, 'rope');
  // Thruster cart on the right bank.
  const rover = buildRover(world, 950, GROUND_Y - 16);
  kickRover(rover, 0.6, 0);
  // A small steel pylon.
  buildTower(world, 1120, GROUND_Y, 3, 'steel');
  return { steps: 40, banner: null, bannerSub: null };
}

export const SCENES = {
  cover: buildCover,
  bridge: buildBridgeScene,
  tower: buildTowerScene,
  tools: buildToolsScene,
  demo: buildDemo,
};
