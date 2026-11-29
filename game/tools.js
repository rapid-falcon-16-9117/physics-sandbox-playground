// tools.js — the build toolbar's behaviour: what a click or a drag does
// for each tool, from spanning a beam to grabbing a joint and dragging it.
import { PhysPoint } from './physics.js';
import { MATERIALS, TOOL_LIST } from './materials.js';

const SNAP = 22;

export class ToolController {
  constructor(world, fx, onPlaced) {
    this.world = world;
    this.fx = fx;
    this.onPlaced = onPlaced ?? (() => {});
    this.tool = 'wood';
    this.dragFrom = null;
    this.grabbed = null;
    this.mouse = { x: 0, y: 0 };
  }

  get toolDef() {
    return TOOL_LIST.find((t) => t.id === this.tool) ?? TOOL_LIST[0];
  }

  get hint() {
    const m = MATERIALS[this.tool];
    return m ? m.hint : 'Click and drag to build';
  }

  setTool(id) {
    this.tool = id;
    this.dragFrom = null;
    this.grabbed = null;
  }

  // A point at the cursor, reusing a nearby joint so beams connect.
  pointAt(x, y, mat) {
    const near = this.world.nearestPoint(x, y, SNAP);
    if (near) return near;
    return this.world.addPoint(new PhysPoint(x, y, { mat }));
  }

  pointerDown(x, y) {
    this.fx.ensure();
    const def = this.toolDef;
    if (def.kind === 'beam') {
      this.dragFrom = this.pointAt(x, y, def.id);
      return;
    }
    if (def.kind === 'delete') {
      const p = this.world.nearestPoint(x, y, 20);
      if (p && !p.pinned) {
        this.world.removePoint(p);
        this.fx.snap();
        this.onPlaced();
        return;
      }
      const s = this.world.nearestStick(x, y, 14);
      if (s) {
        this.world.removeStick(s);
        this.fx.snap();
        this.onPlaced();
      }
      return;
    }
    if (def.kind === 'grab') {
      const p = this.world.nearestPoint(x, y, 26);
      if (p && !p.pinned) this.grabbed = p;
      return;
    }
    // Spawn tools place one part at the click.
    this.spawn(def.id, x, y);
  }

  pointerMove(x, y) {
    this.mouse.x = x;
    this.mouse.y = y;
    if (this.grabbed) {
      this.grabbed.x = x;
      this.grabbed.y = y;
      this.grabbed.px = x;
      this.grabbed.py = y;
    }
  }

  pointerUp(x, y) {
    if (this.dragFrom) {
      const to = this.pointAt(x, y, this.tool);
      if (to !== this.dragFrom) {
        this.world.addStick(this.dragFrom, to, this.tool);
        this.fx.place();
        this.onPlaced();
      }
      this.dragFrom = null;
      return;
    }
    this.grabbed = null;
  }

  spawn(kind, x, y) {
    const world = this.world;
    if (kind === 'anchor') {
      world.addPoint(new PhysPoint(x, y, { pinned: true, mat: 'anchor' }));
      this.fx.place();
      this.onPlaced();
      return;
    }
    if (kind === 'wheel') {
      const w = world.addPoint(new PhysPoint(x, y, { wheel: true, mat: 'wheel', mass: 1.4 }));
      const near = world.nearestPoint(x, y - 30, 70);
      if (near && near !== w) world.addStick(near, w, 'steel');
      this.fx.place();
      this.onPlaced();
      return;
    }
    if (kind === 'balloon') {
      const b = world.addPoint(new PhysPoint(x, y, { balloon: true, mat: 'balloon', mass: 0.6 }));
      const near = world.nearestPoint(x, y + 46, 90);
      if (near && near !== b) world.addStick(near, b, 'rope');
      this.fx.pop();
      this.onPlaced();
      return;
    }
    if (kind === 'thruster') {
      const t = world.addPoint(new PhysPoint(x, y, { thruster: true, mat: 'thruster', mass: 1.2 }));
      const near = world.nearestPoint(x, y, 70);
      if (near && near !== t) world.addStick(near, t, 'steel');
      this.fx.place();
      this.onPlaced();
      return;
    }
    if (kind === 'weight') {
      const w = world.addPoint(new PhysPoint(x, y, { mat: 'weight', mass: 3.2 }));
      const near = world.nearestPoint(x, y - 40, 90);
      if (near && near !== w) world.addStick(near, w, 'rope');
      this.fx.thud(1);
      this.onPlaced();
    }
  }

  // A short gust of wind across the whole world.
  gust() {
    this.world.wind = 14;
    this.fx.gust();
    setTimeout(() => { this.world.wind = 0; }, 900);
  }
}
