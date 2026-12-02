import type { Bullet, Game } from '../game';
import { bulletSpeed, DIFFICULTY, density, FIELD } from '../rules';

type Point = readonly [number, number];
const TAU = Math.PI * 2;
const DOWN = Math.PI / 2;
const INK = 0;
const BLUE = 1;
const GOLD = 2;
const ROSE = 3;
const WIDTH = FIELD.w;
const CENTER = WIDTH / 2;
const WARNING = 32;

function period(game: Game, frames: number): number {
  return Math.round(frames / Math.sqrt(DIFFICULTY[game.difficulty]));
}

function shot(game: Game, [x, y]: Point, angle: number, speed: number, color: number, kind: Bullet['kind'], delay = 0): Bullet | undefined {
  const velocity = bulletSpeed(game.difficulty, speed);
  const bullet = game.spawnBullet(x, y, Math.cos(angle) * velocity, Math.sin(angle) * velocity, color, kind);
  if (bullet) {
    bullet.delay = delay;
    if (kind === 'needle') bullet.rotation = angle - DOWN;
  }
  return bullet;
}

function fan(game: Game, origin: Point, aim: number, count: number, gap: number, speed: number, color: number, kind: Bullet['kind'], delay = 0): void {
  for (let i = 0; i < count; i++) {
    const angle = aim + (i - (count - 1) / 2) * gap;
    shot(game, origin, angle, speed, color, kind, delay);
  }
}

function ring(game: Game, origin: Point, count: number, offset: number, speed: number, color: number, kind: Bullet['kind'], gap?: { angle: number; halfWidth: number }, delay = 0, turn = 0): void {
  for (let i = 0; i < count; i++) {
    const angle = offset + i * TAU / count;
    if (gap && Math.cos(angle - gap.angle) > Math.cos(gap.halfWidth)) continue;
    const bullet = shot(game, origin, angle, speed, color, kind, delay);
    if (bullet && turn !== 0) Object.assign(bullet, { motion: 'mimikoCurve', spin: turn, releaseAt: delay + 110 });
  }
}

function aimAt(game: Game, [x, y]: Point): number {
  return Math.atan2(game.py - y, game.px - x);
}

function limitDensity(game: Game, base: number, cap: number): number {
  return Math.min(cap, density(game.difficulty, base));
}

function orbitPens(t: number, [x, y]: Point): [Point, Point] {
  const angle = t * 0.016;
  const dx = Math.cos(angle) * 71, dy = Math.sin(angle) * 28;
  return [[x + dx, y + dy], [x - dx, y - dy]];
}

function sideOf(wave: number): number { return wave % 2 ? 1 : -1; }

function wetInkOrigins(wave: number): Point[] {
  const shift = 24 * sideOf(wave);
  return [[84 + shift, 92], [192 + shift, 147], [298 + shift, 101]];
}

function crossout(game: Game, t: number, base: number): void {
  const beat = period(game, base);
  const step = t % beat;
  const second = Math.round(beat / 2);
  if (step !== 0 && step !== second) return;
  const wave = Math.floor(t / beat);
  const side = step === second ? -sideOf(wave) : sideOf(wave);
  const center = CENTER + Math.sin((wave + step / beat) * 0.84) * 93 - side * 42;
  for (let x = 8; x < WIDTH; x += 13) {
    if (Math.abs(x - center) < 40) continue;
    shot(game, [x, 39], DOWN + side * 0.26, step ? 2.9 : 2.25, step ? GOLD : BLUE, 'needle', WARNING);
  }
}

function inkSpiral(game: Game, t: number, origin: Point, base: number, radiusGap: number): void {
  const beat = period(game, base);
  if (t % beat) return;
  const wave = Math.floor(t / beat);
  const side = sideOf(Math.floor(wave / 8));
  const offset = wave * 0.18;
  const gap = { angle: DOWN + Math.sin(wave * 0.15) * 0.51, halfWidth: radiusGap };
  ring(game, origin, limitDensity(game, 22, 38), offset, wave % 4 === 0 ? 3.2 : 2.02, wave % 4 === 0 ? GOLD : INK, 'polka', gap, 0, side * 0.005);
}

export function emitMimiko(game: Game, pattern: string, t: number): void {
  const origin = game.bossPosition();
  switch (pattern) {
    case 'mimikoDraft': {
      const beat = period(game, 70);
      if (t % beat === 0) {
        const tilt = Math.sin(t / beat * 0.73) * 0.48;
        for (const side of [-1, 1]) {
          fan(game, [origin[0] + side * 24, origin[1]], DOWN + tilt + side * 0.47, limitDensity(game, 9, 14), 0.086, 2.7, side > 0 ? GOLD : BLUE, 'petal');
        }
      }
      return;
    }
    case 'mimikoMirror': {
      const beat = period(game, 96);
      const step = t % beat;
      if (step === 0 || step === 15 || step === 30) {
        for (const side of [-2, -1, 0, 1, 2]) {
          const bullet = shot(game, [origin[0] + side * 9, origin[1] + 7], DOWN, 4.2, BLUE, 'needle');
          if (bullet) Object.assign(bullet, { motion: 'mimikoHoming', releaseAt: 55 });
        }
      }
      if (step === Math.round(beat * 0.64) || step === Math.round(beat * 0.82)) {
        for (const side of [-1, 1]) {
          fan(game, [origin[0] + side * 15, origin[1]], DOWN + side * (step > beat * 0.75 ? 0.62 : 0.32), limitDensity(game, 8, 13), 0.095, 3.3, GOLD, 'petal');
        }
      }
      return;
    }
    case 'mimikoDots':
      inkSpiral(game, t, origin, 17, 0.28);
      return;
    case 'mimikoBlot': {
      const beat = period(game, 84);
      const step = t % beat;
      if (step === 0) {
        const wave = Math.floor(t / beat);
        const count = limitDensity(game, 27, 40);
        for (let i = 0; i < count; i++) {
          const angle = TAU * i / count + wave * 0.24;
          const splits = i % 5 === 2;
          const bullet = shot(game, origin, angle, 2.4, INK, splits ? 'polka' : 'orb');
          if (bullet) bullet.split = splits;
        }
      } else if (step === Math.round(beat * 0.28)) {
        ring(game, origin, limitDensity(game, 22, 34), t * 0.013, 3.3, GOLD, 'polka');
      } else if (step === Math.round(beat * 0.66)) {
        fan(game, origin, aimAt(game, origin), limitDensity(game, 13, 21), 0.11, 3.2, ROSE, 'petal');
      }
      return;
    }
    case 'mimikoBookmark': {
      const beat = period(game, 94);
      const step = t % beat;
      if (step !== 0 && step !== Math.round(beat * 0.54)) return;
      const wave = Math.floor(t / beat);
      const side = step === 0 ? sideOf(wave) : -sideOf(wave);
      for (let i = 0; i < 7; i++) {
        if ((i + wave) % 6 === 3) continue;
        fan(game, [side > 0 ? 6 : WIDTH - 6, 42 + i * 37], Math.atan2(1.65, side * 3.3), 3, 0.11, 3.65, step ? BLUE : GOLD, 'needle', WARNING + i * 3);
      }
      if (step === 0) fan(game, origin, DOWN - side * 0.24, limitDensity(game, 17, 24), 0.107, 1.99, INK, 'orb');
      return;
    }
    case 'mimikoWetInk': {
      const beat = period(game, 120);
      if (t % beat !== 0) return;
      const wave = Math.floor(t / beat);
      for (const [index, point] of wetInkOrigins(wave).entries()) {
        const offset = wave * 0.35 + index * 0.37;
        ring(game, point, limitDensity(game, 24, 37), offset, 2.65, index === 1 ? ROSE : INK, 'polka', undefined, 36 + index * 14);
      }
      fan(game, origin, aimAt(game, origin), 5, 0.15, 3.5, GOLD, 'needle');
      return;
    }
    case 'mimikoOrbit': {
      const beat = period(game, 29);
      if (t % beat !== 0) return;
      const wave = Math.floor(t / beat);
      for (const [index, point] of orbitPens(t, origin).entries()) {
        ring(game, point, limitDensity(game, 17, 25), t * 0.02 + index * 0.2, 2.3 + index * 0.34, index ? BLUE : GOLD, 'petal', undefined, 0, index ? -0.014 : 0.014);
      }
      if (wave % 4 === 3) fan(game, origin, aimAt(game, origin), 7, 0.15, 4.4, ROSE, 'needle');
      return;
    }
    case 'mimikoCrossout':
      crossout(game, t, 78);
      return;
    case 'mimikoPageTurn': {
      const beat = period(game, 93);
      const step = t % beat;
      const wave = Math.floor(t / beat);
      const side = sideOf(wave);
      if (step % 10 === 0 && step < beat * 0.68) {
        const row = step / 10;
        const x = side > 0 ? 9 : WIDTH - 9;
        fan(game, [x, 43 + row * 27], Math.atan2(1.6 + row * 0.17, side * 3.1), 7, 0.117, 3, row % 2 ? INK : ROSE, 'petal', 20);
      }
      if (step === 0) {
        const gap = { angle: DOWN + side * 0.24, halfWidth: 0.32 };
        ring(game, origin, limitDensity(game, 26, 38), wave * 0.23, 2.15, GOLD, 'polka', gap);
      }
      return;
    }
    case 'mimikoPostscript': {
      const beat = period(game, 68);
      const step = t % beat;
      if (step === 0) {
        const wave = Math.floor(t / beat);
        const count = limitDensity(game, 20, 27);
        for (let i = 0; i < count; i++) {
          const angle = DOWN + (i - (count - 1) / 2) * 0.1 + sideOf(wave) * 0.24;
          const bullet = shot(game, origin, angle, 2.65, INK, 'orb');
          if (bullet && i % 2 === wave % 2) Object.assign(bullet, { motion: 'mimikoRedirect', releaseAt: 78 + i * 3 });
        }
      }
      if (step === Math.round(beat * 0.6)) {
        fan(game, origin, aimAt(game, origin), 15, 0.13, 3.7, BLUE, 'needle');
      }
      return;
    }
    case 'mimikoColophon': {
      const { act, local } = finaleAt(t);
      if (act === 0) {
        inkSpiral(game, local, origin, 12, 0.29);
      } else if (act === 1) {
        crossout(game, local, 66);
        const beat = period(game, 86);
        if (local % beat === 0) fan(game, origin, aimAt(game, origin), 13, 0.13, 3.45, INK, 'needle');
      } else {
        const beat = period(game, 27);
        if (local % beat === 0) {
          for (const [i, point] of orbitPens(local, origin).entries()) {
            const gap = { angle: DOWN + Math.sin(local * 0.013) * 0.47, halfWidth: 0.35 };
            ring(game, point, limitDensity(game, 22, 33), local * 0.018 + i * 0.37, 2.6, i ? ROSE : GOLD, 'polka', gap, 0, i ? -0.008 : 0.008);
          }
        }
      }
    }
  }
}

function finaleAt(t: number): { act: number; local: number } {
  const actFrames = 480;
  return { act: Math.floor(t / actFrames) % 3, local: t % actFrames };
}

export function updateMimikoBullet(game: Game, bullet: Bullet): void {
  const { motion, age, releaseAt, vx, vy } = bullet;
  if (motion === 'mimikoRedirect') {
    if (age === releaseAt - WARNING) {
      bullet.vx = 0; bullet.vy = 0; bullet.color = GOLD;
      const angle = aimAt(game, [bullet.x, bullet.y]);
      bullet.targetX = Math.cos(angle); bullet.targetY = Math.sin(angle);
      bullet.delay = WARNING;
    } else if (age >= releaseAt) {
      const speed = bulletSpeed(game.difficulty, 4);
      bullet.vx = bullet.targetX * speed; bullet.vy = bullet.targetY * speed;
      bullet.motion = 'normal';
      bullet.launchSoundPending = true;
    }
  } else if (motion === 'mimikoHoming' || motion === 'mimikoCurve') {
    if (bullet.delay > 0) return;
    if (age >= releaseAt) { bullet.motion = 'normal'; return; }
    let angle = bullet.spin;
    if (motion === 'mimikoHoming') {
      const difference = aimAt(game, [bullet.x, bullet.y]) - Math.atan2(vy, vx);
      angle = Math.max(-0.011, Math.min(0.011, Math.atan2(Math.sin(difference), Math.cos(difference))));
    }
    const cos = Math.cos(angle), sin = Math.sin(angle);
    bullet.vx = vx * cos - vy * sin; bullet.vy = vx * sin + vy * cos;
    if (bullet.kind === 'needle') bullet.rotation = Math.atan2(bullet.vy, bullet.vx) - DOWN;
  }
}

export function drawMimikoAttack(c: CanvasRenderingContext2D, game: Game): void {
  const pattern = game.phase?.pattern;
  const t = game.phaseFrame - 105;
  if (game.boss !== 'mimiko-human' || t < 0) return;
  c.save();
  const medallion = ([x, y]: Point, radius: number, color: string, alpha: number) => {
    c.globalAlpha = alpha;
    c.strokeStyle = color; c.lineWidth = 1;
    c.beginPath(); c.arc(x, y, radius, 0, TAU); c.stroke();
    c.beginPath(); c.arc(x, y, radius * 0.69, 0, TAU); c.stroke();
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const angle = i * TAU / 8 + t * 0.009;
      const dx = Math.cos(angle) * radius, dy = Math.sin(angle) * radius;
      c.moveTo(x + dx * 1.06, y + dy * 1.06); c.lineTo(x + dx * 1.23, y + dy * 1.23);
    }
    c.stroke();
  };
  const origin = game.bossPosition();
  if (pattern === 'mimikoWetInk') {
    const beat = period(game, 120);
    const age = t % beat;
    for (const [i, point] of wetInkOrigins(Math.floor(t / beat)).entries()) {
      const release = 36 + i * 14;
      if (age < release + 10) medallion(point, 10 + Math.min(age, release) * 0.3, '#ffd3a1', 0.34 + Math.sin(age / release * Math.PI) * 0.23);
    }
  } else if (pattern === 'mimikoOrbit' || pattern === 'mimikoColophon' && finaleAt(t).act === 2) {
    const time = pattern === 'mimikoColophon' ? finaleAt(t).local : t;
    const pens = orbitPens(time, origin);
    c.strokeStyle = '#e4bf7045'; c.lineWidth = 1;
    c.beginPath(); c.ellipse(origin[0], origin[1], 71, 28, 0, 0, TAU); c.stroke();
    for (const [index, point] of pens.entries()) {
      medallion(point, 12, index === 0 ? '#ffda87' : '#b5edff', 0.72);
    }
  }
  if (pattern === 'mimikoPostscript') {
    for (const bullet of game.bullets.objects) {
      if (!bullet.active || bullet.motion !== 'mimikoRedirect' || bullet.delay <= 0) continue;
      c.globalAlpha = (1 - bullet.delay / WARNING) * 0.6;
      c.strokeStyle = '#ffe0a1'; c.setLineDash([3, 4]); c.lineWidth = 1;
      c.beginPath(); c.moveTo(bullet.x, bullet.y); c.lineTo(bullet.x + bullet.targetX * 38, bullet.y + bullet.targetY * 38); c.stroke();
    }
  }
  if (pattern === 'mimikoColophon') {
    const { act, local } = finaleAt(t);
    const pulse = Math.max(0, 1 - local / 55);
    c.globalAlpha = 0.4 + pulse * 0.5;
    c.strokeStyle = ['#b783e5', '#92d8ef', '#ffe49a'][act]; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(7, 63); c.lineTo(7, FIELD.h - 25); c.moveTo(WIDTH - 7, 63); c.lineTo(WIDTH - 7, FIELD.h - 25); c.stroke();
    if (pulse > 0) medallion(origin, 22 + local * 2.6, c.strokeStyle, pulse * 0.72);
  }
  c.restore();
}
