// particles.js — impact bursts, splashes and screen shake: the feedback
// that makes a break or a landing feel heavy.
export class Particles {
  constructor() {
    this.list = [];
    this.shake = 0;
  }

  burst(x, y, color, n, speed = 3) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.6;
      const v = speed * (0.4 + Math.random() * 0.8);
      this.list.push({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 1,
        life: 26 + Math.random() * 18,
        max: 44,
        color,
        size: 2 + Math.random() * 3,
      });
    }
    if (this.list.length > 400) this.list.splice(0, this.list.length - 400);
  }

  splash(x, y) {
    this.burst(x, y, '#7fc4e8', 14, 2.4);
  }

  addShake(amount) {
    this.shake = Math.min(14, this.shake + amount);
  }

  update() {
    for (const p of this.list) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.22;
      p.life -= 1;
    }
    this.list = this.list.filter((p) => p.life > 0);
    this.shake *= 0.86;
    if (this.shake < 0.2) this.shake = 0;
  }

  draw(ctx) {
    for (const p of this.list) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  // A small random offset the renderer applies while the shake lasts.
  offset() {
    if (this.shake <= 0) return { x: 0, y: 0 };
    return {
      x: (Math.random() - 0.5) * this.shake,
      y: (Math.random() - 0.5) * this.shake,
    };
  }
}
