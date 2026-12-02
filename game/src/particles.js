// particles.js — explosion bursts and floating score popups.

export class ParticleField {
  constructor() {
    this.bits = [];
    this.popups = [];
  }

  burst(x, y, color, count) {
    for (let i = 0; i < (count || 14); i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 40 + Math.random() * 170;
      this.bits.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        color,
        size: 2 + Math.random() * 3,
      });
    }
  }

  popup(x, y, text, color, size) {
    this.popups.push({ x, y, text, color: color || '#ffe600', life: size ? 1.15 : 0.9, size: size || 13 });
  }

  update(dt) {
    for (const b of this.bits) {
      b.x += b.vx * dt; b.y += b.vy * dt;
      b.vx *= 0.96; b.vy *= 0.96; b.life -= dt;
    }
    this.bits = this.bits.filter((b) => b.life > 0);
    for (const p of this.popups) { p.y -= 42 * dt; p.life -= dt; }
    this.popups = this.popups.filter((p) => p.life > 0);
  }

  draw(ctx) {
    for (const b of this.bits) {
      ctx.globalAlpha = Math.max(0, b.life / b.maxLife);
      ctx.fillStyle = b.color;
      ctx.fillRect(b.x - b.size / 2, b.y - b.size / 2, b.size, b.size);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    for (const p of this.popups) {
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
      ctx.font = `bold ${p.size || 13}px monospace`;
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
    }
    ctx.globalAlpha = 1;
  }
}
