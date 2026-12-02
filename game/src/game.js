// game.js — Neon Voidstrike main loop and rules.
// One rule: shoot the descending drones before they reach the bottom or
// ram you. Risk pays: point-blank kills score +50%, grazing a drone or its
// bolt builds your combo multiplier, and combos multiply every kill.

import { InputState } from './input.js';
import { SoundBank } from './audio.js';
import { ARENA_W, ARENA_H, BREACH_Y, comboColor, drawStarfield, drawBreachRift, drawPlayerShip, drawDrone, drawBullet, drawHud } from './sprites.js';
import { buildWave, updateDrone, waveIdentity } from './enemies.js';
import { ParticleField } from './particles.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const input = new InputState(canvas);
const sound = new SoundBank();
const particles = new ParticleField();

const stars = Array.from({ length: 70 }, () => ({
  x: Math.random() * ARENA_W,
  y: Math.random() * ARENA_H,
  speed: 18 + Math.random() * 55,
  size: Math.random() < 0.8 ? 2 : 3,
  alpha: 0.25 + Math.random() * 0.6,
  color: Math.random() < 0.85 ? '#8f8fd8' : '#00e5ff',
}));

const state = {
  mode: 'title', // title | playing | gameover
  score: 0, lives: 3, wave: 1, combo: 1,
  comboTimer: 0, lastBonus: '', bonusTimer: 0,
  time: 0, waveBanner: 0, waveName: waveIdentity(1), grazeFlash: 0,
};

const player = { x: ARENA_W / 2, y: ARENA_H - 70, radius: 9, grazeRadius: 34, speed: 300, invuln: 0, fireTimer: 0 };
let drones = [];
let playerBullets = [];
let enemyBullets = [];

function resetRun() {
  state.score = 0; state.lives = 3; state.wave = 1;
  state.combo = 1; state.comboTimer = 0; state.lastBonus = '';
  player.x = ARENA_W / 2; player.y = ARENA_H - 70; player.invuln = 1.2;
  playerBullets = []; enemyBullets = [];
  drones = buildWave(1);
  state.waveName = waveIdentity(1);
  state.waveBanner = 1.6;
  state.grazeFlash = 0;
  state.mode = 'playing';
}

function awardKill(d) {
  // Point-blank: a kill in the lower third pays +50%. The popup names the
  // manoeuvre and the bonus together ("150 CLOSE! +50%") so a still frame
  // visibly connects the risky position to the payoff.
  const pointBlank = d.y > ARENA_H - 210;
  let gained = d.baseScore;
  if (pointBlank) gained = Math.round(gained * 1.5);
  const total = gained * state.combo;
  state.score += total;
  if (pointBlank) {
    particles.popup(d.x, d.y, `${total} CLOSE! +50%`, '#ff9f1c', 15);
  } else {
    particles.popup(d.x, d.y, `+${total}`, '#ffe600');
  }
}

function registerGraze(x, y) {
  // One-time credit per drone / per bolt is enforced by the callers
  // (d.grazed / b.grazed), so circling one drone cannot farm combo.
  // The popup appears AT the grazed object, in the combo colour, naming
  // the points and the new multiplier.
  const gained = 25 * state.combo;
  state.score += gained;
  state.combo = Math.min(9, state.combo + 1);
  state.comboTimer = 3;
  state.lastBonus = `GRAZE! COMBO x${state.combo}`;
  state.bonusTimer = 1.1;
  state.grazeFlash = 1;
  particles.popup(x, y - 20, `GRAZE +${gained} x${state.combo}`, comboColor(state.combo), 14);
  sound.playGraze();
}

function loseLife(reason) {
  state.lives -= 1;
  state.combo = 1; state.comboTimer = 0;
  particles.burst(player.x, player.y, '#00e5ff', 26);
  particles.popup(player.x, player.y - 30, reason, '#ff4757');
  sound.playHurt();
  if (state.lives <= 0) {
    state.mode = 'gameover';
    sound.playGameOver();
  } else {
    player.x = ARENA_W / 2; player.y = ARENA_H - 70;
    player.invuln = 2;
    enemyBullets = [];
  }
}

function updatePlaying(dt) {
  // Movement: keyboard arrows/WASD, or the ship steers toward the mouse.
  const ax = input.moveAxisX(), ay = input.moveAxisY();
  if (ax !== 0 || ay !== 0) {
    player.x += ax * player.speed * dt;
    player.y += ay * player.speed * dt;
  } else if (input.mouseX !== null && input.mouseDown === false && document.hasFocus()) {
    // Gentle mouse steering only while not firing, so clicks stay deliberate.
    player.x += (input.mouseX - player.x) * Math.min(1, dt * 10);
    player.y += (input.mouseY - player.y) * Math.min(1, dt * 10);
  }
  if (input.mouseX !== null && input.mouseDown) {
    player.x += (input.mouseX - player.x) * Math.min(1, dt * 14);
    player.y += (input.mouseY - player.y) * Math.min(1, dt * 14);
  }
  player.x = Math.max(20, Math.min(ARENA_W - 20, player.x));
  player.y = Math.max(120, Math.min(ARENA_H - 24, player.y));
  if (player.invuln > 0) player.invuln -= dt;

  // Firing
  player.fireTimer -= dt;
  if (input.wantsFire() && player.fireTimer <= 0) {
    player.fireTimer = 0.13;
    playerBullets.push({ x: player.x, y: player.y - 16, vy: -560, fromPlayer: true });
    sound.playShoot();
  }

  // Bullets
  for (const b of playerBullets) b.y += b.vy * dt;
  playerBullets = playerBullets.filter((b) => b.y > -20);
  for (const b of enemyBullets) { b.x += b.vx * dt; b.y += b.vy * dt; }
  enemyBullets = enemyBullets.filter((b) => b.y < ARENA_H + 20 && b.x > -20 && b.x < ARENA_W + 20);

  // Drones
  const survivors = [];
  for (const d of drones) {
    const alive = updateDrone(d, dt, player, ARENA_H);
    if (!alive) {
      if (d.y >= ARENA_H + 30) { // a drone slipped past the line: it costs a life
        if (state.mode === 'playing') loseLife('DRONE BREACHED!');
      }
      continue;
    }
    // Bulwark return fire
    if (d.kind === 'bulwark') {
      d.shootTimer -= dt;
      if (d.shootTimer <= 0 && d.y > 0 && d.y < 300) {
        d.shootTimer = 1.6;
        const dx = player.x - d.x, dy = player.y - d.y;
        const len = Math.hypot(dx, dy) || 1;
        enemyBullets.push({ x: d.x, y: d.y + 16, vx: (dx / len) * 170, vy: (dy / len) * 170, fromPlayer: false });
      }
    }
    // Graze detection: inside graze ring, outside hull, once per drone
    const distP = Math.hypot(d.x - player.x, d.y - player.y);
    if (!d.grazed && player.invuln <= 0 && distP < player.grazeRadius + d.radius && distP > player.radius + d.radius) {
      d.grazed = true; // one graze credit per drone, ever — no farming
      registerGraze(d.x, d.y);
    }
    // Ram collision — the clear death reason is shown by loseLife's popup
    if (player.invuln <= 0 && distP < player.radius + d.radius - 2) {
      if (state.mode === 'playing') loseLife('RAMMED!');
      continue;
    }
    survivors.push(d);
  }
  drones = survivors;
  if (state.mode !== 'playing') return;

  // Bullet vs drone
  const deadBullets = new Set();
  for (const b of playerBullets) {
    for (const d of drones) {
      if (Math.abs(b.x - d.x) < d.radius + 3 && Math.abs(b.y - d.y) < d.radius + 8) {
        deadBullets.add(b);
        d.hp -= 1;
        if (d.hp <= 0) {
          awardKill(d);
          particles.burst(d.x, d.y, d.kind === 'bulwark' ? '#39ff6a' : '#ff2e88', d.kind === 'bulwark' ? 30 : 14);
          sound.playExplosion();
          d.hp = -999; // mark for removal below
        }
        break;
      }
    }
  }
  playerBullets = playerBullets.filter((b) => !deadBullets.has(b));
  drones = drones.filter((d) => d.hp > -100);

  // Enemy bolts vs player (with graze)
  for (const b of enemyBullets) {
    const dist = Math.hypot(b.x - player.x, b.y - player.y);
    if (!b.grazed && player.invuln <= 0 && dist < player.grazeRadius && dist > player.radius + 6) {
      b.grazed = true; // one graze credit per bolt, ever — no farming
      registerGraze(b.x, b.y);
    }
    if (player.invuln <= 0 && dist < player.radius + 4) {
      b.dead = true;
      loseLife('SHOT DOWN!');
      break;
    }
  }
  enemyBullets = enemyBullets.filter((b) => !b.dead);
  if (state.mode !== 'playing') return;

  // Combo decay
  if (state.comboTimer > 0) { state.comboTimer -= dt; if (state.comboTimer <= 0) state.combo = 1; }
  if (state.bonusTimer > 0) { state.bonusTimer -= dt; if (state.bonusTimer <= 0) state.lastBonus = ''; }
  if (state.waveBanner > 0) state.waveBanner -= dt;
  if (state.grazeFlash > 0) state.grazeFlash = Math.max(0, state.grazeFlash - dt * 2.8);

  // Wave clear
  if (drones.length === 0) {
    state.score += 250 * state.wave;
    state.wave += 1;
    drones = buildWave(state.wave);
    state.waveName = waveIdentity(state.wave);
    state.waveBanner = 1.6;
    sound.playWaveClear();
  }
}

function drawCentered(lines) {
  ctx.textAlign = 'center';
  let y = 210;
  for (const [text, font, color] of lines) {
    ctx.font = font; ctx.fillStyle = color;
    ctx.fillText(text, ARENA_W / 2, y);
    y += parseInt(font.match(/(\d+)px/)[1], 10) + 14;
  }
}

function render() {
  drawStarfield(ctx, stars, state.time);
  if (state.mode === 'title') {
    drawPlayerShip(ctx, { x: ARENA_W / 2, y: 380, grazeRadius: 34 }, false);
    drawCentered([
      ['NEON VOIDSTRIKE', 'bold 34px monospace', '#00e5ff'],
      ['Shoot the descending drones.', '16px monospace', '#ffffff'],
      ['Do not let one cross the bottom line.', '16px monospace', '#ffffff'],
      ['Point-blank kills pay +50%. Graze to build COMBO.', '14px monospace', '#ffe600'],
      ['Move: WASD / Arrows / Mouse   Fire: SPACE / Click', '14px monospace', '#8f8fd8'],
      ['PRESS SPACE OR CLICK TO LAUNCH', 'bold 18px monospace', '#ff2e88'],
    ]);
    return;
  }
  // Void rift breach line: proximity of the nearest drone drives its pulse.
  let nearestGap = Infinity;
  for (const d of drones) nearestGap = Math.min(nearestGap, BREACH_Y - d.y);
  const riftProximity = drones.length === 0 ? 0 : Math.max(0, Math.min(1, 1 - nearestGap / 260));
  drawBreachRift(ctx, riftProximity, state.time);
  for (const d of drones) drawDrone(ctx, d);
  for (const b of playerBullets) drawBullet(ctx, b);
  for (const b of enemyBullets) drawBullet(ctx, b);
  if (state.mode === 'playing') {
    const blink = player.invuln > 0 && Math.floor(state.time * 12) % 2 === 0;
    drawPlayerShip(ctx, player, blink, state.grazeFlash);
  }
  particles.draw(ctx);
  drawHud(ctx, state);
  if (state.waveBanner > 0 && state.mode === 'playing') {
    const fade = Math.min(1, state.waveBanner / 0.4);
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.textAlign = 'center';
    ctx.font = 'bold 28px monospace'; ctx.fillStyle = '#ffe600';
    ctx.fillText(`WAVE ${state.wave} — ${state.waveName}`, ARENA_W / 2, 270);
    ctx.font = '13px monospace'; ctx.fillStyle = '#8f8fd8';
    ctx.fillText('nothing crosses the void rift', ARENA_W / 2, 292);
    ctx.restore();
  }
  if (state.mode === 'gameover') {
    ctx.fillStyle = 'rgba(4,4,16,0.78)';
    ctx.fillRect(0, 0, ARENA_W, ARENA_H);
    drawCentered([
      ['GAME OVER', 'bold 38px monospace', '#ff2e88'],
      [`FINAL SCORE ${state.score}`, 'bold 22px monospace', '#ffffff'],
      [`WAVE REACHED ${state.wave}`, '18px monospace', '#ffe600'],
      ['PRESS R / SPACE OR CLICK TO RETRY', 'bold 16px monospace', '#00e5ff'],
    ]);
    drawHud(ctx, state);
  }
}

let lastTs = 0;
function frame(ts) {
  const dt = Math.min(0.033, lastTs ? (ts - lastTs) / 1000 : 0.016);
  lastTs = ts;
  state.time += dt;
  if (state.mode === 'title' || state.mode === 'gameover') {
    if (input.anyStartPress()) { sound.ensureContext(); resetRun(); }
  } else {
    updatePlaying(dt);
  }
  particles.update(dt);
  render();
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Test/debug hook: lets automated screenshot drivers play honestly via input.
window.__voidstrike = { state, player, resetRun, get drones() { return drones; } };
