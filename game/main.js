// main.js — bootstrap and game loop for Timberyard, the 2D physics
// sandbox. Owns the world, the HUD, the missions and the deterministic
// staged scenes (?shot=cover|bridge|tower|tools) the screenshots use.
import { PhysicsWorld } from './physics.js';
import { makeClouds, drawWorld } from './renderer.js';
import { Particles } from './particles.js';
import { SoundFX } from './audio.js';
import { ToolController } from './tools.js';
import { MissionTracker, MISSIONS } from './missions.js';
import { TOOL_LIST } from './materials.js';
import { attachInput } from './input.js';
import { SCENES } from './scenes.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const bannerEl = document.getElementById('banner');
const bannerSubEl = document.getElementById('banner-sub');
const scoreEl = document.getElementById('score');
const hintEl = document.getElementById('hint');
const missionListEl = document.getElementById('mission-list');
const playBtn = document.getElementById('play-btn');

const fx = new SoundFX();
const particles = new Particles();
const missions = new MissionTracker();

const state = {
  clouds: makeClouds(20261129),
  dragFrom: null,
  mouse: { x: 0, y: 0 },
  playing: true,
  thrust: false,
  staged: false,
};

let world = null;
let tools = null;

function makeWorld() {
  return new PhysicsWorld({
    onBreak: (s) => {
      particles.burst((s.a.x + s.b.x) / 2, (s.a.y + s.b.y) / 2, '#b07a3e', 10, 2.6);
      particles.addShake(3);
      fx.snap();
    },
    onSplash: (p) => {
      particles.splash(p.x, p.y);
      fx.splash();
    },
    onLand: (p, impact) => {
      if (impact > 9) {
        particles.burst(p.x, p.y, '#c9b183', 6, 1.8);
        fx.thud(Math.min(1.5, impact / 12));
      }
    },
  });
}

function renderMissions() {
  missionListEl.innerHTML = '';
  for (const m of MISSIONS) {
    const li = document.createElement('li');
    li.className = missions.done[m.id] ? 'done' : '';
    const mark = document.createElement('span');
    mark.className = 'mark';
    mark.textContent = missions.done[m.id] ? '✓' : '○';
    const text = document.createElement('span');
    text.textContent = `${m.name} — ${m.desc}`;
    li.append(mark, text);
    missionListEl.appendChild(li);
  }
  scoreEl.textContent = `Score ${missions.score} · ${missions.doneCount}/3 missions · ${missions.partsPlaced} parts`;
}

function showBanner(text, sub) {
  bannerEl.textContent = text;
  bannerSubEl.textContent = sub ?? '';
  document.getElementById('banner-wrap').classList.add('show');
}

function hideBanner() {
  document.getElementById('banner-wrap').classList.remove('show');
}

function selectTool(id) {
  tools.setTool(id);
  for (const btn of document.querySelectorAll('[data-tool]')) {
    btn.classList.toggle('active', btn.dataset.tool === id);
  }
  hintEl.textContent = tools.hint;
}

function updatePlayBtn() {
  playBtn.textContent = state.playing ? '⏸ Pause' : '▶ Play';
  playBtn.setAttribute('aria-pressed', String(state.playing));
}

function buildToolbar() {
  const bar = document.getElementById('toolbar');
  for (const t of TOOL_LIST) {
    const btn = document.createElement('button');
    btn.dataset.tool = t.id;
    btn.textContent = `${t.label} (${t.key})`;
    btn.title = t.label;
    bar.appendChild(btn);
  }
}

function startGame(sceneName) {
  world = makeWorld();
  tools = new ToolController(world, fx, () => {
    missions.partsPlaced += 1;
    renderMissions();
  });
  tools.mouse = state.mouse;
  const builder = SCENES[sceneName] ?? SCENES.demo;
  const scene = builder(world);
  missions.update(world);
  renderMissions();
  hideBanner();
  if (scene.banner) showBanner(scene.banner, scene.bannerSub);
  return scene;
}

function stepOnce() {
  if (!state.playing) return;
  world.thrustOn = state.thrust;
  world.step();
  particles.update();
  const done = missions.update(world);
  if (done) {
    fx.complete();
    showBanner('MISSION COMPLETE', missions.missionName(done));
    renderMissions();
  }
}

function frame() {
  if (!state.staged) {
    stepOnce();
    state.dragFrom = tools.dragFrom;
    drawWorld(ctx, world, particles, state);
  }
  requestAnimationFrame(frame);
}

function runStagedScene(name) {
  // Deterministic capture: build the scene, step it a fixed number of
  // times, draw once, then signal the screenshot runner.
  const scene = startGame(name);
  for (let i = 0; i < scene.steps; i++) {
    world.thrustOn = false;
    world.step();
    particles.update();
  }
  particles.shake = 0;
  missions.update(world);
  renderMissions();
  state.dragFrom = null;
  drawWorld(ctx, world, particles, state);
  state.staged = true;
  statusEl.textContent = `Staged scene ${name}: ${missions.score} points, ${missions.doneCount} missions done.`;
  window.__SHOT_READY__ = true;
}

function init() {
  buildToolbar();
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');

  // The world and tools must exist before any toolbar or input wiring
  // touches them.
  if (shot && SCENES[shot]) {
    runStagedScene(shot);
  } else {
    startGame('demo');
    requestAnimationFrame(frame);
  }
  selectTool('wood');
  updatePlayBtn();

  attachInput(canvas, tools, {
    selectTool,
    togglePlay: () => { state.playing = !state.playing; updatePlayBtn(); },
    gust: () => tools.gust(),
    clearPlayerParts: () => {
      startGame('demo');
      statusEl.textContent = 'Cleared — a fresh yard to build in.';
    },
    toggleSound: () => {
      fx.muted = !fx.muted;
      document.getElementById('sound-btn').textContent = fx.muted ? '🔇 Sound off' : '🔊 Sound on';
    },
    setThrust: (on) => { state.thrust = on; },
    onInteract: () => fx.ensure(),
  });
}

init();
