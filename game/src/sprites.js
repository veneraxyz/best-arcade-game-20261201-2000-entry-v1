// sprites.js — all drawing for Neon Voidstrike using canvas primitives.
// Bold high-contrast shapes: the player is a bright cyan dart, each drone
// family has its own silhouette and colour so the nearest threat is obvious.

export const ARENA_W = 480;
export const ARENA_H = 640;
export const BREACH_Y = ARENA_H - 10;

// Combo colours: the graze payoff escalates through this palette as the
// multiplier climbs, so a popup's colour alone reads as "higher combo".
export const COMBO_COLORS = ['#00e5ff', '#00e5ff', '#7dff6a', '#ffe600', '#ffe600', '#ff9f1c', '#ff9f1c', '#ff2e88', '#ff2e88', '#ffffff'];
export function comboColor(combo) { return COMBO_COLORS[Math.max(0, Math.min(COMBO_COLORS.length - 1, combo))] || '#00e5ff'; }

// The breach line as a glowing "void rift": a torn magenta/red band at the
// bottom of the arena. proximity is 0 (nearest drone far) .. 1 (at the line);
// the rift pulses brighter, redder and thicker as a drone closes in, so the
// core rule — nothing crosses this line — reads in a single still image.
export function drawBreachRift(ctx, proximity, t) {
  const p = Math.max(0, Math.min(1, proximity || 0));
  const pulse = 0.5 + 0.5 * Math.sin(t * (3 + p * 9));
  const glow = 0.35 + p * 0.5 + pulse * (0.15 + p * 0.25);
  const y = BREACH_Y;
  ctx.save();
  const grad = ctx.createLinearGradient(0, y - 10, 0, ARENA_H);
  grad.addColorStop(0, 'rgba(255,46,136,0)');
  grad.addColorStop(0.55, `rgba(255,${Math.round(60 - p * 40)},${Math.round(120 - p * 90)},${0.35 * glow})`);
  grad.addColorStop(1, `rgba(255,30,40,${0.75 * glow})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, y - 10, ARENA_W, ARENA_H - y + 10);
  ctx.strokeStyle = `rgba(255,${Math.round(90 - p * 70)},60,${0.55 + glow * 0.45})`;
  ctx.lineWidth = 2 + p * 3 + pulse * (1 + p * 2);
  ctx.shadowColor = p > 0.45 ? '#ff1e28' : '#ff2e88';
  ctx.shadowBlur = 8 + p * 18;
  ctx.beginPath();
  for (let x = 0; x <= ARENA_W; x += 16) {
    const yy = y + Math.sin(x * 0.05 + t * 4) * (1.5 + p * 2);
    if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
  }
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.font = 'bold 9px monospace'; ctx.textAlign = 'center';
  ctx.fillStyle = `rgba(255,120,120,${0.5 + p * 0.5})`;
  ctx.fillText('— VOID RIFT · NOTHING CROSSES —', ARENA_W / 2, y - 13);
  ctx.restore();
}

export function drawStarfield(ctx, stars, t) {
  ctx.fillStyle = '#070714';
  ctx.fillRect(0, 0, ARENA_W, ARENA_H);
  for (const s of stars) {
    const y = (s.y + t * s.speed) % ARENA_H;
    ctx.globalAlpha = s.alpha;
    ctx.fillStyle = s.color;
    ctx.fillRect(s.x, y, s.size, s.size);
  }
  ctx.globalAlpha = 1;
  // Arena frame
  ctx.strokeStyle = '#2b2b5e';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, ARENA_W - 2, ARENA_H - 2);
}

export function drawPlayerShip(ctx, p, invulnBlink, grazeFlash) {
  if (invulnBlink) return;
  ctx.save();
  ctx.translate(p.x, p.y);
  // Engine flame
  const flame = 8 + Math.random() * 6;
  ctx.fillStyle = '#ff9f1c';
  ctx.beginPath();
  ctx.moveTo(-5, 12); ctx.lineTo(0, 12 + flame); ctx.lineTo(5, 12); ctx.closePath();
  ctx.fill();
  // Wings
  ctx.fillStyle = '#00e5ff';
  ctx.beginPath();
  ctx.moveTo(0, -16); ctx.lineTo(7, 4); ctx.lineTo(18, 12); ctx.lineTo(7, 12);
  ctx.lineTo(4, 6); ctx.lineTo(-4, 6); ctx.lineTo(-7, 12); ctx.lineTo(-18, 12);
  ctx.lineTo(-7, 4); ctx.closePath();
  ctx.fill();
  // Cockpit core
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(0, -2, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Graze ring: shows the exact danger radius around the ship. Right after
  // a graze registers it flashes/pulses — thicker, brighter, expanding.
  const flash = Math.max(0, Math.min(1, grazeFlash || 0));
  ctx.strokeStyle = flash > 0 ? `rgba(255,230,0,${0.45 + flash * 0.55})` : 'rgba(0,229,255,0.35)';
  ctx.lineWidth = 1 + flash * 3;
  if (flash > 0) { ctx.shadowColor = '#ffe600'; ctx.shadowBlur = 12 * flash; }
  ctx.beginPath(); ctx.arc(p.x, p.y, p.grazeRadius + flash * 7, 0, Math.PI * 2); ctx.stroke();
  ctx.shadowBlur = 0;
}

export function drawDrone(ctx, d) {
  ctx.save();
  ctx.translate(d.x, d.y);
  if (d.kind === 'weaver') {
    ctx.fillStyle = '#ff2e88';
    ctx.beginPath();
    ctx.moveTo(0, 12); ctx.lineTo(13, -4); ctx.lineTo(6, -12); ctx.lineTo(-6, -12); ctx.lineTo(-13, -4);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe600'; ctx.fillRect(-2, -6, 4, 8);
  } else if (d.kind === 'diver') {
    ctx.fillStyle = '#ff6b00';
    ctx.beginPath();
    ctx.moveTo(0, 16); ctx.lineTo(9, -10); ctx.lineTo(-9, -10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.fillRect(-2, -2, 4, 4);
  } else if (d.kind === 'orbiter') {
    ctx.fillStyle = '#b967ff';
    ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#070714'; ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffe600'; ctx.beginPath(); ctx.arc(0, 0, 3, 0, Math.PI * 2); ctx.fill();
  } else { // bulwark — big slow tank, flashes white when nearly dead
    ctx.fillStyle = d.hp <= 2 ? '#ffffff' : '#39ff6a';
    ctx.fillRect(-20, -14, 40, 28);
    ctx.fillStyle = '#0b3d1e'; ctx.fillRect(-14, -8, 28, 16);
    ctx.fillStyle = '#ff2e88'; ctx.fillRect(-3, -3, 6, 6);
    ctx.fillStyle = '#39ff6a';
    const ratio = Math.max(0, d.hp / d.maxHp);
    ctx.fillRect(-20, -20, 40 * ratio, 4);
  }
  ctx.restore();
}

export function drawBullet(ctx, b) {
  ctx.fillStyle = b.fromPlayer ? '#aefcff' : '#ff4757';
  ctx.fillRect(b.x - 2, b.y - 7, 4, 14);
}

export function drawHud(ctx, state) {
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`SCORE ${state.score}`, 12, 10);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe600';
  ctx.fillText(`WAVE ${state.wave}`, ARENA_W / 2, 10);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ff2e88';
  ctx.fillText(`LIVES ${state.lives}`, ARENA_W - 12, 10);
  if (state.combo > 1) {
    ctx.textAlign = 'left';
    ctx.fillStyle = comboColor(state.combo);
    ctx.font = 'bold 14px monospace';
    ctx.fillText(`COMBO x${state.combo}`, 12, 36);
  }
  if (state.lastBonus) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe600';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(state.lastBonus, ARENA_W / 2, 36);
  }
}
