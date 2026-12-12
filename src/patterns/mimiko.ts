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

function aimAt(game: Game, [x, y]: Point): number {
  return Math.atan2(game.py - y, game.px - x);
}

function limitDensity(game: Game, base: number, cap: number): number {
  return Math.min(cap, density(game.difficulty, base));
}

function sideOf(wave: number): number { return wave % 2 ? 1 : -1; }

export type MimikoMotion = 'mimikoMirror' | 'mimikoDrop' | 'mimikoSeed' | 'mimikoHand' | 'mimikoSlash'
  | 'mimikoPage' | 'mimikoEcho' | 'mimikoSign' | 'mimikoTide';

const FLOOR = FIELD.h - 7;
const CLOCK_Y = 220;
const DRY_WIDTH = 64;
const HAND_DELAY = 54;
const HAND_PERIOD = HAND_DELAY + 360;
const CUT_DELAY = 46;
const ECHO_DELAY = 68;
const PAGE_DELAY = 45;
const SIGN_PERIOD = 300;

function dryCenter(t: number, y: number): number {
  return CENTER + 96 * Math.sin(TAU * t / 480 + (y - 132) * 0.006);
}

export function inWetInk(game: Game): boolean {
  if (game.phase?.pattern !== 'mimikoWetInk' || game.phaseFrame < 105) return false;
  return Math.abs(game.px - dryCenter(game.phaseFrame - 105, game.py)) > DRY_WIDTH;
}

function mirror(game: Game, t: number, origin: Point): void {
  const beat = period(game, 94);
  const step = t % beat;
  if (step === 0 || step === 14) {
    // 左右の壁の向こうに自機を映し、反射後の着弾点を決める。
    for (const wall of [6, WIDTH - 6]) {
      const aim = Math.atan2(Math.max(80, game.py - origin[1]), 2 * wall - game.px - origin[0]);
      const half = game.difficulty === 'easy' ? 1 : 2;
      for (let i = -half; i <= half; i++) {
        const b = shot(game, origin, aim + i * 0.092, 5.2, BLUE, 'needle');
        if (b) b.motion = 'mimikoMirror';
      }
    }
  }
  if (step === Math.floor(beat * 0.58)) fan(game, origin, aimAt(game, origin), limitDensity(game, 9, 15), 0.16, 2.4, ROSE, 'petal');
}

function drops(game: Game, t: number, origin: Point): void {
  const beat = period(game, 40);
  if (t % beat) return;
  const count = limitDensity(game, 10, 15);
  for (let i = 0; i < count; i++) {
    const angle = DOWN + (i / (count - 1) - 0.5) * 2.9 + 0.23 * Math.sin(t * 0.04);
    const b = shot(game, origin, angle, 2.25, BLUE, 'polka');
    if (b) b.motion = 'mimikoDrop';
  }
}

function blossoms(game: Game, t: number, origin: Point): void {
  const beat = period(game, 105);
  if (t % beat) return;
  for (let i = -1; i <= 1; i++) {
    const b = shot(game, origin, DOWN, 0, GOLD, 'polka');
    if (!b) continue;
    const frames = 52 + i * 12;
    b.motion = 'mimikoSeed';
    b.releaseAt = frames;
    b.vx = (CENTER + i * 128 + 27 * Math.sin(t + i) - origin[0]) / frames;
    b.vy = (182 + 45 * Math.cos(t * 0.03 + i * 2) - origin[1]) / frames;
  }
}

function bookmark(game: Game, t: number, origin: Point): void {
  const beat = period(game, 136);
  if (t % beat === Math.floor(beat / 2)) fan(game, origin, aimAt(game, origin), 5, 0.18, 2.15, ROSE, 'petal');
  if (t % beat) return;
  const wave = t / beat;
  const gap = [365, 266, 338, 244, 320, 392][wave % 6];
  const side = sideOf(wave);
  // 同じ高さに左右両方の切れ目を残す。隣の壁と重なる前に縦へ動ける間隔にする。
  for (let y = 5; y <= FIELD.h; y += 11) {
    if (Math.abs(y - gap) < 53 - 9 * DIFFICULTY[game.difficulty]) continue;
    shot(game, [side > 0 ? 6 : WIDTH - 6, y], side > 0 ? 0 : Math.PI, 3.85, side > 0 ? BLUE : GOLD, 'orb', 36);
  }
  game.audio.play('wind');
}

function wetInk(game: Game, t: number, origin: Point): void {
  const beat = period(game, 24);
  if (t % beat === 0) {
    const wave = t / beat;
    for (let x = 9 + wave * 23 % 46; x < WIDTH; x += 46) {
      shot(game, [x, 2], DOWN + Math.sin(x + wave) * 0.12, 2.1 + 0.65 * Math.cos(x), INK, 'polka');
    }
  }
  if (t % (beat * 3) === 0) fan(game, origin, aimAt(game, origin), 5, 0.16, 3.35, GOLD, 'needle');
}

function clockAngle(game: Game, t: number): number {
  const elapsed = Math.max(0, t % HAND_PERIOD + 1 - HAND_DELAY);
  const ticks = Math.floor(t / HAND_PERIOD) % 2 ? HAND_PERIOD - HAND_DELAY - elapsed : elapsed;
  return -ticks * bulletSpeed(game.difficulty, 0.008);
}

function clock(game: Game, t: number, origin: Point): void {
  const step = t % HAND_PERIOD;
  if (step === 0) {
    const cycle = t / HAND_PERIOD;
    const direction = sideOf(cycle);
    for (let hand = 0; hand < 3; hand++) {
      // 反転ごとに金の針を1本先へ渡す。EASYでも1周期に120度以上回り、3周期で全方位を通る。
      const angle = (hand + cycle) * TAU / 3 + clockAngle(game, t);
      for (let r = 28; r < 306; r += 12) {
        // 12px刻みの弾列で切れ目が重なると、半径を変えずに全ての針をすり抜けられる。
        if (Math.abs(r - (hand === 1 ? 196 : 112)) < 30) continue;
        const b = shot(game, [CENTER + r * Math.cos(angle), CLOCK_Y + r * Math.sin(angle)], 0, 0, hand === 1 ? GOLD : BLUE, 'polka', HAND_DELAY);
        if (b) Object.assign(b, { motion: 'mimikoHand', sway: r, swayPhase: angle, spin: direction * bulletSpeed(game.difficulty, 0.008), fadeAt: HAND_PERIOD + 1 });
      }
    }
  }
  if (step >= HAND_DELAY && (step - HAND_DELAY) % 30 === 0) game.audio.play('inkTick');
  if (step >= HAND_DELAY && (step - HAND_DELAY) % period(game, 115) === 0) {
    fan(game, origin, aimAt(game, origin), 7, 0.22, 1.85, ROSE, 'petal');
  }
}

function crossout(game: Game, t: number, origin: Point): void {
  const beat = period(game, 114);
  const step = t % beat;
  if (step === CUT_DELAY) game.audio.play('slash');
  if (step === 0) {
    game.audio.play('inkSweep');
    const tilt = 0.55 + 0.22 * Math.sin(t * 0.02);
    for (const side of [-1, 1]) {
      for (let i = -54; i <= 54; i++) {
        const x = game.px + i * 10 * Math.cos(tilt), y = game.py + side * i * 10 * Math.sin(tilt);
        if (x < -5 || x > WIDTH + 5 || y < -5 || y > FIELD.h + 5) continue;
        const b = shot(game, [x, y], 0, 0, ROSE, 'orb', CUT_DELAY);
        if (b) Object.assign(b, { motion: 'mimikoSlash', fadeAt: CUT_DELAY + 17, launchSoundPending: false });
      }
    }
  }
  if (step === CUT_DELAY + 8) fan(game, origin, DOWN, limitDensity(game, 15, 23), 0.132, 2.55, GOLD, 'needle');
}

function pageTurn(game: Game, t: number, origin: Point): void {
  const beat = period(game, 158);
  if (t % beat === 0) {
    const side = sideOf(t / beat);
    const gap = CENTER + 96 * Math.sin(t * 0.016);
    game.audio.play('wind');
    for (let x = 6; x < WIDTH; x += 12) {
      if (Math.abs(x - gap) < 46) continue;
      const delay = PAGE_DELAY + Math.floor((side > 0 ? x : WIDTH - x) / 7);
      const b = shot(game, [x, FIELD.h - 4], -DOWN, 4.3, BLUE, 'petal', delay);
      if (b) Object.assign(b, { motion: 'mimikoPage', releaseAt: delay + 60, spin: side });
    }
  }
  if (t % beat === 30) fan(game, origin, aimAt(game, origin), 9, 0.21, 2.65, INK, 'orb');
}

function ghostwriter(game: Game, t: number, origin: Point): void {
  const beat = period(game, 32);
  if (t % beat) return;
  const wave = t / beat;
  if (wave % 6 === 5) {
    fan(game, origin, aimAt(game, origin), limitDensity(game, 11, 17), 0.16, 2.6, GOLD, 'needle');
    return;
  }
  game.audio.play('inkTick');
  const count = limitDensity(game, 9, 13);
  for (let i = 0; i < count; i++) {
    const b = shot(game, [game.px, game.py], wave * 0.39 + i * TAU / count, 1.66, ROSE, 'orb', ECHO_DELAY);
    if (b) {
      b.motion = 'mimikoEcho';
      b.fadeAt = ECHO_DELAY + 148;
      b.gridColumn = i;
    }
  }
}

function autograph(game: Game, t: number, origin: Point): void {
  const stroke = Math.floor(t / SIGN_PERIOD) % 3;
  const step = t % SIGN_PERIOD;
  if (step === 0) game.audio.play('inkSweep');
  if (stroke !== 1 && step % 4 === 0) {
    // 筆跡をその場に残し、ループを閉じた瞬間に一斉にほどく。
    const b = shot(game, origin, 0, 0, step < 150 ? GOLD : ROSE, 'star');
    if (b) Object.assign(b, { motion: 'mimikoSign', releaseAt: SIGN_PERIOD - step + 1, spin: Math.sin(step * TAU / SIGN_PERIOD), launchSoundPending: false });
  }
  if (stroke !== 0 && step % (stroke === 1 ? 75 : 100) === 0) {
    // 四隅の外から入る輪。下側の切れ目を左右に振り、中心で消して反対側へは抜けさせない。
    const count = limitDensity(game, 64, 94);
    const opening = DOWN + Math.sin(t * 0.017) * 0.57;
    const speed = bulletSpeed(game.difficulty, 2.32);
    for (let i = 0; i < count; i++) {
      const angle = TAU * i / count;
      if (Math.cos(angle - opening) > Math.cos(0.25)) continue;
      const b = shot(game, [CENTER + 300 * Math.cos(angle), CLOCK_Y + 300 * Math.sin(angle)], angle + Math.PI, 2.32, BLUE, 'polka');
      if (b) { b.motion = 'mimikoTide'; b.fadeAt = Math.ceil(262 / speed); }
    }
  }
  if (step % period(game, 69) === 0) fan(game, origin, aimAt(game, origin), stroke === 0 ? 11 : 5, 0.19, 2.92, INK, 'needle');
}

// 上端を横移動するだけで本来の弾幕を避け続けられる技では、遠い側から上段だけをしおりで掃く。
const UPPER_SWEEP = new Set(['mimikoMirror', 'mimikoDots', 'mimikoBlot', 'mimikoCrossout', 'mimikoPageTurn']);
const UPPER_SWEEP_BOTTOM = 165;

function sweepTop(game: Game): void {
  const fromLeft = game.px >= CENTER;
  for (let y = 5; y <= UPPER_SWEEP_BOTTOM; y += 10) {
    shot(game, [fromLeft ? 6 : WIDTH - 6, y], fromLeft ? 0 : Math.PI, 3.6, ROSE, 'orb', 48);
  }
  game.audio.play('wind');
}

export function emitMimiko(game: Game, pattern: string, t: number): void {
  const origin = game.bossPosition();
  if (t % 210 === 75 && game.py <= UPPER_SWEEP_BOTTOM && UPPER_SWEEP.has(pattern)) sweepTop(game);
  switch (pattern) {
    case 'mimikoDraft': {
      const beat = period(game, 9);
      if (t % beat === 0) {
        const tilt = 0.76 * Math.sin(t * 0.048);
        fan(game, origin, DOWN + tilt, 3, 0.13, 3.1, tilt > 0 ? GOLD : BLUE, 'petal');
      }
      if (t % (beat * 10) === 0) fan(game, origin, aimAt(game, origin), 7, 0.17, 2.4, INK, 'orb');
      return;
    }
    case 'mimikoMirror': mirror(game, t, origin); break;
    case 'mimikoDots': drops(game, t, origin); break;
    case 'mimikoBlot': blossoms(game, t, origin); break;
    case 'mimikoBookmark': bookmark(game, t, origin); break;
    case 'mimikoWetInk': wetInk(game, t, origin); break;
    case 'mimikoOrbit': clock(game, t, origin); break;
    case 'mimikoCrossout': crossout(game, t, origin); break;
    case 'mimikoPageTurn': pageTurn(game, t, origin); break;
    case 'mimikoPostscript': ghostwriter(game, t, origin); break;
    case 'mimikoColophon': autograph(game, t, origin); break;
  }
}

export function updateMimikoBullet(game: Game, b: Bullet): void {
  if (b.delay > 0) return;
  switch (b.motion) {
    case 'mimikoMirror':
      if (b.x + b.vx < 6 || b.x + b.vx > WIDTH - 6) {
        b.vx *= -1;
        b.rotation = Math.atan2(b.vy, b.vx) - DOWN;
        b.color = GOLD;
        b.motion = 'normal';
        game.audio.play('inkTick');
        game.spark(b.x, b.y, '#a1efff', 4);
      }
      break;
    case 'mimikoDrop':
      b.vy += 0.046;
      if (b.color === BLUE && b.y + b.vy >= FLOOR) {
        b.vy = -Math.abs(b.vy) * 0.76;
        b.color = GOLD;
        game.audio.play('inkDrop');
        game.spark(b.x, FLOOR, '#ffde88', 5);
      }
      break;
    case 'mimikoSeed':
      if (b.age === b.releaseAt) {
        const count = limitDensity(game, 22, 32);
        game.audio.play('split');
        for (let i = 0; i < count; i++) {
          const angle = i * TAU / count;
          const speed = 2.25 + 0.85 * Math.cos(angle * 5);
          shot(game, [b.x, b.y], angle + b.age, speed, i % 2 ? ROSE : INK, 'petal');
        }
        b.active = false;
      }
      break;
    case 'mimikoHand': {
      const angle = b.swayPhase + (b.age - HAND_DELAY) * b.spin;
      b.x = CENTER + b.sway * Math.cos(angle);
      b.y = CLOCK_Y + b.sway * Math.sin(angle);
      break;
    }
    case 'mimikoPage':
      if (b.age >= b.releaseAt) {
        b.vy = Math.min(3.6, b.vy + 0.092);
        if (b.vy >= 0 && b.color === BLUE) {
          b.color = GOLD;
          // 戻りは列を間引いて、次の下からの波と交差しても通れるようにする。
          if (Math.floor(b.x / 12) % 3 !== 0) b.active = false;
          b.vx = b.spin * 0.57;
          game.audio.play('turn');
        }
      }
      break;
    case 'mimikoSign':
      if (b.age >= b.releaseAt) {
        b.vx = b.spin * 0.95;
        b.vy = Math.min(4.1, b.vy + bulletSpeed(game.difficulty, 0.039));
      }
      break;
  }
}

function drawInk(c: CanvasRenderingContext2D, game: Game, t: number): void {
  for (const side of [-1, 1]) {
    c.beginPath();
    c.moveTo(CENTER + side * CENTER, 0);
    for (let y = 0; y <= FIELD.h; y += 4) c.lineTo(dryCenter(t, y) + side * DRY_WIDTH, y);
    c.lineTo(CENTER + side * CENTER, FIELD.h);
    c.fillStyle = '#32125f8c';
    c.fill();
    c.strokeStyle = '#e2b4ffb0';
    c.stroke();
    for (let y = t % 32; y < FIELD.h; y += 32) {
      const x = dryCenter(t, y) + side * (DRY_WIDTH + 5);
      c.fillStyle = '#d8a0ff78';
      c.fillRect(x, y, side * 8, 1);
    }
  }
  if (inWetInk(game)) {
    c.strokeStyle = '#d7a3ff';
    c.beginPath(); c.arc(game.px, game.py, 20, t * 0.05, t * 0.05 + Math.PI * 1.6); c.stroke();
  }
}

function drawClock(c: CanvasRenderingContext2D, game: Game, t: number): void {
  c.translate(CENTER, CLOCK_Y);
  c.strokeStyle = '#f2ce8870';
  c.beginPath();
  for (let i = 0; i < 60; i++) {
    c.moveTo(0, 171); c.lineTo(0, i % 5 ? 175 : 183);
    c.rotate(TAU / 60);
  }
  c.stroke();
  c.beginPath(); c.arc(0, 0, 171, 0, TAU); c.stroke();
  c.rotate(clockAngle(game, t));
  for (let i = 0; i < 4; i++) {
    c.rotate(TAU / 4);
    c.beginPath(); c.arc(0, 0, 68, 0, 1.3); c.stroke();
  }
}

export function drawMimikoAttack(c: CanvasRenderingContext2D, game: Game): void {
  const pattern = game.phase?.pattern;
  const t = game.phaseFrame - 105;
  if (game.boss !== 'mimiko-human' || t < 0) return;
  c.save();
  c.lineWidth = 1;
  if (pattern === 'mimikoWetInk') drawInk(c, game, t);
  if (pattern === 'mimikoOrbit') drawClock(c, game, t);
  if (pattern === 'mimikoMirror' || pattern === 'mimikoDots') {
    c.fillStyle = '#a5eaff99';
    if (pattern === 'mimikoMirror') {
      for (const x of [5, WIDTH - 7]) c.fillRect(x, 75, 2, FIELD.h - 75);
    } else c.fillRect(0, FLOOR, WIDTH, 2);
  }
  if (pattern === 'mimikoColophon') {
    const phase = t % SIGN_PERIOD;
    const progress = phase / SIGN_PERIOD;
    c.strokeStyle = '#ffe093b0'; c.lineWidth = 2;
    c.beginPath(); c.arc(...game.bossPosition(), 31, -DOWN, TAU * progress - DOWN); c.stroke();
  }
  if (pattern !== 'mimikoOrbit') game.bullets.forEach(b => {
    if (b.motion === 'mimikoEcho' && b.delay > 0 && b.gridColumn === 0) {
      const radius = 8 + 22 * b.delay / ECHO_DELAY;
      c.strokeStyle = '#ffa7d7'; c.lineWidth = 1.5;
      c.beginPath(); c.arc(b.x, b.y, radius, 0, TAU); c.stroke();
      c.beginPath(); c.arc(b.x, b.y, 6, 0, TAU); c.stroke();
    } else if (b.motion === 'mimikoSeed') {
      c.strokeStyle = '#ffdf8ccc';
      c.beginPath(); c.arc(b.x, b.y, 7 + 20 * (1 - b.age / b.releaseAt), 0, TAU); c.stroke();
    } else if (b.motion === 'mimikoSlash') {
      c.fillStyle = b.delay ? '#ff65964d' : '#ffd6edcc';
      const width = b.delay ? 3 + 6 * (1 - b.delay / CUT_DELAY) : 11;
      c.fillRect(b.x - width / 2, b.y - width / 2, width, width);
    } else if (b.motion === 'mimikoPage' && b.delay > 0) {
      c.fillStyle = '#8deaff9c';
      c.fillRect(b.x - 1, b.y, 2, -Math.max(2, 30 - b.delay * 0.55));
    } else if (b.motion === 'mimikoTide' && b.age < 47 && b.y >= FIELD.h) {
      const x = CENTER + (b.x - CENTER) * (FIELD.h - CLOCK_Y) / (b.y - CLOCK_Y);
      c.fillStyle = '#98edff9e'; c.fillRect(x - 3, FIELD.h - 4, 6, 3);
    }
  });
  c.restore();
}
