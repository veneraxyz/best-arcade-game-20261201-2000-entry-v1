// enemies.js — drone definitions and wave construction for Neon Voidstrike.
// Four drone families, each with one readable movement pattern:
//   weaver  — sine sweep while descending
//   diver   — slow hover, then a fast straight dive at the player
//   orbiter — wide circular drift while descending
//   bulwark — slow heavy tank with lots of HP that shoots back

export const DRONE_STATS = {
  weaver: { hp: 1, radius: 13, baseScore: 100 },
  diver: { hp: 1, radius: 12, baseScore: 150 },
  orbiter: { hp: 2, radius: 13, baseScore: 200 },
  bulwark: { hp: 8, radius: 22, baseScore: 500 },
};

let nextDroneId = 1;

export function createDrone(kind, x, y, wave) {
  const stats = DRONE_STATS[kind];
  const speedScale = 1 + (wave - 1) * 0.12;
  return {
    id: nextDroneId++,
    kind, x, y,
    hp: stats.hp, maxHp: stats.hp,
    radius: stats.radius,
    baseScore: stats.baseScore,
    age: 0,
    phase: Math.random() * Math.PI * 2,
    anchorX: x,
    diveVx: 0, diveVy: 0, diving: false,
    shootTimer: 1.5 + Math.random() * 2,
    speedScale,
    grazed: false,
  };
}

// --- Authored formations: distinct wave identities, not just density ---
// Each formation is a hand-placed shape keyed to a wave number. Procedural
// filler for a formation wave is held far above the arena, so the formation
// gets the stage alone and the player gets breathing room after it.
export const WAVE_NAMES = {
  1: 'FIRST CONTACT', 2: 'SINE SWARM', 3: 'VANGUARD V', 4: 'IRON WALL',
  5: 'CROSSFIRE', 6: 'ORBITAL SCREEN', 7: 'DIVE STORM', 8: 'BULWARK ESCORT',
  9: 'VANGUARD RETURNS', 10: 'THE RING', 11: 'VOID SURGE', 12: 'LAST ESCORT',
};
export function waveIdentity(wave) {
  if (WAVE_NAMES[wave]) return WAVE_NAMES[wave];
  const late = ['VOID SURGE', 'CROSSFIRE RETURNS', 'ORBITAL SCREEN', 'BULWARK ESCORT'];
  return late[(wave - 13) % late.length] || 'VOID SURGE';
}

function buildFormation(wave) {
  const mk = (kind, x, y) => createDrone(kind, x, y, wave);
  if (wave === 3 || wave === 9) {
    // V-formation of Weavers: apex first, wings swept back and up.
    return [mk('weaver', 240, -30), mk('weaver', 185, -75), mk('weaver', 295, -75),
      mk('weaver', 130, -120), mk('weaver', 350, -120), mk('weaver', 75, -165), mk('weaver', 405, -165)];
  }
  if (wave === 5) {
    // Flanking pair of Divers (plus a second pair) converging from both
    // edges — their dive logic aims at the player, so the pairs cross.
    return [mk('diver', 55, -30), mk('diver', 425, -30), mk('diver', 55, -110), mk('diver', 425, -110),
      mk('diver', 130, -190), mk('diver', 350, -190)];
  }
  if (wave === 6 || wave === 10) {
    // Orbiter ring/screen: a circle of Orbiters descending as one screen.
    const ring = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ring.push(mk('orbiter', 240 + Math.cos(a) * 105, -110 + Math.sin(a) * 62));
    }
    ring.push(mk('orbiter', 240, -110));
    return ring;
  }
  if (wave === 8 || wave === 12) {
    // Bulwark escorted by Weavers in a protective diamond around it.
    return [mk('bulwark', 240, -70), mk('weaver', 150, -50), mk('weaver', 330, -50),
      mk('weaver', 195, -130), mk('weaver', 285, -130), mk('weaver', 240, -180)];
  }
  return null;
}

export function buildWave(wave) {
  const drones = [];
  const formation = buildFormation(wave);
  const cols = Math.min(4 + wave, 9);
  const spacing = 420 / cols;
  const pushRow = (kind, rowY, count, offset) => {
    for (let i = 0; i < count; i++) {
      drones.push(createDrone(kind, 40 + offset + i * spacing, rowY - i * 6, wave));
    }
  };
  if (formation) {
    drones.push(...formation);
    // Sparse filler held far back: recovery breathing room after the shape.
    pushRow('weaver', -430, Math.max(3, cols - 3), 20);
    return drones;
  }
  if (wave % 4 === 0) {
    pushRow('bulwark', -40, 1, 190);
    pushRow('weaver', -110, cols, 0);
    pushRow('orbiter', -190, Math.max(3, cols - 2), 30);
  } else if (wave % 3 === 0) {
    pushRow('diver', -40, cols, 10);
    pushRow('weaver', -130, cols, 0);
  } else if (wave % 2 === 0) {
    pushRow('orbiter', -40, Math.max(3, cols - 1), 25);
    pushRow('diver', -120, cols - 1, 20);
  } else {
    pushRow('weaver', -40, cols, 0);
    if (wave >= 3) pushRow('diver', -120, cols - 2, 35);
  }
  return drones;
}

export function updateDrone(d, dt, player, arenaH) {
  d.age += dt;
  const s = d.speedScale;
  if (d.kind === 'weaver') {
    d.y += 55 * s * dt;
    d.x = d.anchorX + Math.sin(d.age * 3 + d.phase) * 46;
  } else if (d.kind === 'diver') {
    if (!d.diving) {
      d.y += 42 * s * dt;
      d.x = d.anchorX + Math.sin(d.age * 2 + d.phase) * 14;
      if (d.y > 130 && d.age > 0.8) {
        d.diving = true;
        const dx = player.x - d.x, dy = player.y - d.y;
        const len = Math.hypot(dx, dy) || 1;
        const speed = 265 * s;
        d.diveVx = (dx / len) * speed;
        d.diveVy = (dy / len) * speed;
      }
    } else {
      d.x += d.diveVx * dt;
      d.y += d.diveVy * dt;
    }
  } else if (d.kind === 'orbiter') {
    d.y += 48 * s * dt;
    d.x = d.anchorX + Math.cos(d.age * 2.2 + d.phase) * 58;
  } else { // bulwark
    d.y += 24 * s * dt;
    d.x = d.anchorX + Math.sin(d.age * 0.8 + d.phase) * 22;
  }
  return d.y < arenaH + 40 && d.x > -50 && d.x < 530;
}
