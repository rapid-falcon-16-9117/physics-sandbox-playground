// renderer.js — everything the player sees: sky, sun, drifting clouds,
// hills, the two grassy banks, the river gap, and every beam, rope, wheel,
// balloon and thruster the world holds, drawn with material texture.
import { GAP_LEFT, GAP_RIGHT, GROUND_Y, WATER_Y, WORLD_W, WORLD_H } from './physics.js';
import { MATERIALS } from './materials.js';

export function makeClouds(seed) {
  // Deterministic clouds so staged screenshots are repeatable.
  let s = seed >>> 0;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const clouds = [];
  for (let i = 0; i < 7; i++) {
    clouds.push({ x: rnd() * WORLD_W, y: 40 + rnd() * 130, s: 0.6 + rnd() * 0.9, v: 0.12 + rnd() * 0.2 });
  }
  return clouds;
}

export function drawSky(ctx, time, clouds) {
  const sky = ctx.createLinearGradient(0, 0, 0, WORLD_H);
  sky.addColorStop(0, '#7ec3ee');
  sky.addColorStop(0.55, '#a8d8f5');
  sky.addColorStop(0.82, '#d9eefb');
  sky.addColorStop(1, '#eef7e8');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  // Sun with a soft halo.
  ctx.save();
  ctx.fillStyle = 'rgba(255, 236, 160, 0.55)';
  ctx.beginPath(); ctx.arc(1120, 92, 66, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffdf6b';
  ctx.beginPath(); ctx.arc(1120, 92, 42, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Clouds drift slowly with the clock.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  for (const c of clouds) {
    const cx = ((c.x + time * c.v) % (WORLD_W + 240)) - 120;
    ctx.beginPath();
    ctx.ellipse(cx, c.y, 52 * c.s, 20 * c.s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34 * c.s, c.y + 6, 36 * c.s, 15 * c.s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 36 * c.s, c.y + 7, 32 * c.s, 14 * c.s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Distant hills.
  ctx.fillStyle = '#8fbf7f';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.quadraticCurveTo(220, 540, 480, GROUND_Y);
  ctx.quadraticCurveTo(760, 560, 1020, GROUND_Y);
  ctx.quadraticCurveTo(1180, 580, WORLD_W, GROUND_Y);
  ctx.lineTo(WORLD_W, WORLD_H);
  ctx.lineTo(0, WORLD_H);
  ctx.closePath();
  ctx.fill();
}

export function drawGround(ctx, time) {
  // Left bank and right bank: earth with a grassy top.
  for (const [x0, x1] of [[0, GAP_LEFT], [GAP_RIGHT, WORLD_W]]) {
    ctx.fillStyle = '#8a5a30';
    ctx.fillRect(x0, GROUND_Y, x1 - x0, WORLD_H - GROUND_Y);
    ctx.fillStyle = '#6d4423';
    for (let x = x0 + 8; x < x1; x += 46) {
      ctx.fillRect(x, GROUND_Y + 26, 22, 7);
      ctx.fillRect(x + 18, GROUND_Y + 62, 14, 6);
    }
    ctx.fillStyle = '#5da24a';
    ctx.fillRect(x0, GROUND_Y, x1 - x0, 14);
    ctx.fillStyle = '#79c25f';
    ctx.fillRect(x0, GROUND_Y, x1 - x0, 5);
  }
  // The river in the gap, animated ripples.
  const water = ctx.createLinearGradient(0, WATER_Y, 0, WORLD_H);
  water.addColorStop(0, '#5fb2e8');
  water.addColorStop(1, '#2f7fb8');
  ctx.fillStyle = water;
  ctx.fillRect(GAP_LEFT, WATER_Y, GAP_RIGHT - GAP_LEFT, WORLD_H - WATER_Y);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const y = WATER_Y + 14 + i * 26;
    ctx.beginPath();
    for (let x = GAP_LEFT + 6; x < GAP_RIGHT - 6; x += 12) {
      const yy = y + Math.sin(x * 0.08 + time * 0.06 + i * 1.7) * 3;
      if (x === GAP_LEFT + 6) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // Bank edge markers so the gap reads at a glance.
  ctx.fillStyle = '#e8c832';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LEFT BANK', GAP_LEFT - 90, GROUND_Y + 34);
  ctx.fillText('RIGHT BANK', GAP_RIGHT + 100, GROUND_Y + 34);
}

function drawStick(ctx, s) {
  const m = MATERIALS[s.mat] ?? MATERIALS.wood;
  const { a, b } = s;
  ctx.save();
  ctx.lineCap = 'round';
  if (s.mat === 'rope') {
    // Rope sags: a shallow curve between its ends.
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2 + Math.hypot(b.x - a.x, b.y - a.y) * 0.06;
    ctx.strokeStyle = m.edge;
    ctx.lineWidth = m.width;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo(mx, my, b.x, b.y);
    ctx.stroke();
  } else {
    ctx.strokeStyle = m.edge;
    ctx.lineWidth = m.width + 2;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.strokeStyle = m.color;
    ctx.lineWidth = m.width;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    if (s.mat === 'wood') {
      // Wood grain: a thin darker line along the beam.
      ctx.strokeStyle = 'rgba(125, 82, 34, 0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(a.x, a.y - 1.5); ctx.lineTo(b.x, b.y - 1.5); ctx.stroke();
    }
    if (s.mat === 'steel') {
      // Bolt heads at both ends.
      ctx.fillStyle = '#3d4a57';
      for (const p of [a, b]) {
        ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  ctx.restore();
}

function drawPoint(ctx, p, time) {
  if (p.wheel) {
    // Wheel: dark tyre, light hub, spokes that spin with travel.
    ctx.save();
    ctx.fillStyle = '#22222a';
    ctx.beginPath(); ctx.arc(p.x, p.y, 16, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#55555f';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(p.x, p.y, 16, 0, Math.PI * 2); ctx.stroke();
    const spin = p.x * 0.06;
    ctx.strokeStyle = '#c8c8d0';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const a = spin + (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + Math.cos(a) * 13, p.y + Math.sin(a) * 13);
      ctx.stroke();
    }
    ctx.fillStyle = '#e8e8ee';
    ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }
  if (p.balloon) {
    ctx.save();
    const wobble = Math.sin(time * 0.05 + p.x * 0.01) * 2;
    ctx.fillStyle = MATERIALS.balloon.color;
    ctx.beginPath();
    ctx.ellipse(p.x + wobble, p.y, 17, 21, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.ellipse(p.x + wobble - 5, p.y - 7, 5, 8, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = MATERIALS.balloon.edge;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x + wobble, p.y + 21);
    ctx.lineTo(p.x, p.y + 34);
    ctx.stroke();
    ctx.restore();
    return;
  }
  if (p.thruster) {
    ctx.save();
    ctx.fillStyle = '#8a5a1d';
    ctx.fillRect(p.x - 9, p.y - 7, 18, 14);
    ctx.fillStyle = MATERIALS.thruster.color;
    ctx.beginPath();
    ctx.moveTo(p.x + 9, p.y - 6);
    ctx.lineTo(p.x + 18, p.y);
    ctx.lineTo(p.x + 9, p.y + 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }
  if (p.mat === 'weight') {
    ctx.save();
    ctx.fillStyle = '#3a3a44';
    ctx.beginPath(); ctx.arc(p.x, p.y, 11, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#1d1d24';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(p.x, p.y, 11, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#c8c8d0';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('10', p.x, p.y + 0.5);
    ctx.restore();
    return;
  }
  if (p.pinned) {
    // Anchor: a gold pin in the ground or air.
    ctx.save();
    ctx.fillStyle = MATERIALS.anchor.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = MATERIALS.anchor.edge;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(p.x, p.y, 7, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#fff7c0';
    ctx.beginPath(); ctx.arc(p.x - 2, p.y - 2, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }
  // Ordinary joint: a small rivet.
  ctx.save();
  ctx.fillStyle = '#3a2a18';
  ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d8c08a';
  ctx.beginPath(); ctx.arc(p.x - 1, p.y - 1, 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawWorld(ctx, world, particles, state) {
  const off = particles.offset();
  ctx.save();
  ctx.translate(off.x, off.y);
  drawSky(ctx, world.time, state.clouds);
  drawGround(ctx, world.time);
  for (const s of world.sticks) {
    if (!s.broken) drawStick(ctx, s);
  }
  // Thruster flames, drawn under the points so they read as exhaust.
  if (world.thrustOn) {
    for (const p of world.points) {
      if (!p.thruster) continue;
      ctx.save();
      const flick = 14 + Math.sin(world.time * 0.9) * 5;
      const grad = ctx.createLinearGradient(p.x + 18, p.y, p.x + 18 + flick + 16, p.y);
      grad.addColorStop(0, 'rgba(255, 200, 80, 0.95)');
      grad.addColorStop(1, 'rgba(255, 90, 20, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(p.x + 18, p.y - 6);
      ctx.lineTo(p.x + 18 + flick + 16, p.y);
      ctx.lineTo(p.x + 18, p.y + 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }
  for (const p of world.points) drawPoint(ctx, p, world.time);
  particles.draw(ctx);
  // Drag preview: the beam the player is about to place.
  if (state.dragFrom) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(state.dragFrom.x, state.dragFrom.y);
    ctx.lineTo(state.mouse.x, state.mouse.y);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}
