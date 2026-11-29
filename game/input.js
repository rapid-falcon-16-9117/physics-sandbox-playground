// input.js — mouse and keyboard wiring: canvas coordinates, toolbar
// buttons, play/pause, wind, tool shortcuts and mute.
import { TOOL_LIST } from './materials.js';

export function canvasPos(canvas, ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((ev.clientX - rect.left) / rect.width) * canvas.width,
    y: ((ev.clientY - rect.top) / rect.height) * canvas.height,
  };
}

export function attachInput(canvas, tools, actions) {
  const pos = (ev) => canvasPos(canvas, ev);

  canvas.addEventListener('pointerdown', (ev) => {
    canvas.setPointerCapture(ev.pointerId);
    const p = pos(ev);
    tools.pointerDown(p.x, p.y);
    actions.onInteract();
  });
  canvas.addEventListener('pointermove', (ev) => {
    const p = pos(ev);
    tools.pointerMove(p.x, p.y);
  });
  canvas.addEventListener('pointerup', (ev) => {
    const p = pos(ev);
    tools.pointerUp(p.x, p.y);
  });
  canvas.addEventListener('pointerleave', () => {
    tools.pointerUp(tools.mouse.x, tools.mouse.y);
  });

  // Toolbar buttons: one per tool, plus Play/Pause and Wind.
  for (const btn of document.querySelectorAll('[data-tool]')) {
    btn.addEventListener('click', () => {
      actions.selectTool(btn.dataset.tool);
      actions.onInteract();
    });
  }
  const playBtn = document.getElementById('play-btn');
  if (playBtn) playBtn.addEventListener('click', () => actions.togglePlay());
  const windBtn = document.getElementById('wind-btn');
  if (windBtn) windBtn.addEventListener('click', () => actions.gust());
  const clearBtn = document.getElementById('clear-btn');
  if (clearBtn) clearBtn.addEventListener('click', () => actions.clearPlayerParts());
  const soundBtn = document.getElementById('sound-btn');
  if (soundBtn) soundBtn.addEventListener('click', () => actions.toggleSound());

  window.addEventListener('keydown', (ev) => {
    if (ev.target && (ev.target.tagName === 'INPUT' || ev.target.tagName === 'TEXTAREA')) return;
    const k = ev.key.toLowerCase();
    if (k === ' ') { ev.preventDefault(); actions.togglePlay(); return; }
    if (k === 't') { actions.setThrust(true); return; }
    if (k === 'w') { actions.gust(); return; }
    if (k === 'm') { actions.toggleSound(); return; }
    const tool = TOOL_LIST.find((t) => t.key.toLowerCase() === k);
    if (tool) actions.selectTool(tool.id);
  });
  window.addEventListener('keyup', (ev) => {
    if (ev.key.toLowerCase() === 't') actions.setThrust(false);
  });
}
