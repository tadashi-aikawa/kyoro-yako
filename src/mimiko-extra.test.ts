import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Game } from './game';
import { EXTRA_STAGE, STAGES } from './stages';
import { ULTIMATE_CUTINS, ultimateDuration } from './ultimate-cutin';

beforeEach(() => {
  vi.stubGlobal('window', { addEventListener: () => {} });
  vi.stubGlobal('Image', class { src = ''; complete = true; naturalWidth = 0; });
});
afterEach(() => vi.unstubAllGlobals());

function start(phase: number): Game {
  vi.stubGlobal('location', { search: `?boss=${EXTRA_STAGE}&phase=${phase}&difficulty=hard&invincible=1` });
  const game = new Game(); game.audio.volume = 0;
  return game;
}

function run(game: Game, frames: number): void {
  for (let i = 0; i < frames; i++) game.update();
}

it('EXTRA本ボスは10本の体力と固有のスペルを持つ', () => {
  const { phases } = STAGES[EXTRA_STAGE - 1];
  expect(phases).toHaveLength(10);
  expect(phases.every(phase => phase.spell && phase.hp > 0)).toBe(true);
  expect(new Set(phases.map(phase => phase.pattern)).size).toBe(10);
  const game = start(0);
  expect(game.remainingSpells).toBe(9);
  expect(game.spellBonus).toBe(2_000_000);
});

it('羽根ペン弾は5本並んで発射し、最初だけ自機へ曲がる', () => {
  const game = start(0);
  game.px = 290;
  run(game, 105);
  const volley = game.bullets.objects.filter(bullet => bullet.active);
  expect(volley).toHaveLength(5);
  expect(volley.every(bullet => bullet.motion === 'mimikoHoming' && bullet.vx > 0)).toBe(true);
  run(game, 55);
  expect(volley.every(bullet => bullet.motion === 'normal')).toBe(true);
});

it('みずたま乱舞は異なる方向へ円形の水玉を連射する', () => {
  const game = start(1);
  run(game, 105);
  const ring = game.bullets.objects.filter(bullet => bullet.active);
  expect(ring.length).toBeGreaterThan(20);
  expect(ring.every(bullet => bullet.kind === 'polka' && bullet.radius === 5.5)).toBe(true);
  expect(ring.some(bullet => bullet.vy < 0)).toBe(true);
  expect(ring.some(bullet => bullet.vy > 0)).toBe(true);
  expect(ring.some(bullet => bullet.vx < 0)).toBe(true);
  expect(ring.some(bullet => bullet.vx > 0)).toBe(true);
  run(game, 30);
  expect(game.bullets.count).toBeGreaterThan(ring.length);
});

it('分裂するインク弾は見た目と半径が揃った水玉で予告する', () => {
  const game = start(2);
  run(game, 105);
  const seeds = game.bullets.objects.filter(bullet => bullet.active && bullet.split);
  expect(seeds.length).toBeGreaterThan(0);
  expect(seeds.every(bullet => bullet.kind === 'polka' && bullet.radius === 5.5)).toBe(true);
});

it('追記のインクは予告時点の自機を狙い、その場で待ってから再発射する', () => {
  const game = start(8);
  run(game, 105);
  const bullet = game.bullets.objects.find(bullet => bullet.active && bullet.motion === 'mimikoRedirect')!;
  run(game, bullet.releaseAt - bullet.age - 32);
  expect(bullet.delay).toBeGreaterThan(0);
  expect([bullet.vx, bullet.vy]).toEqual([0, 0]);
  const { x, y, targetX, targetY } = bullet;
  game.px = 350;
  run(game, bullet.delay);
  expect(bullet.motion).toBe('mimikoRedirect');
  expect([bullet.x, bullet.y]).toEqual([x, y]);
  run(game, 1);
  expect(bullet.motion).toBe('normal');
  expect(Math.atan2(bullet.vy, bullet.vx)).toBeCloseTo(Math.atan2(targetY, targetX));
});

it('最終カットインが終わってから水玉、交差弾、回転するペン先の順で攻撃する', () => {
  const game = start(9);
  const spec = ULTIMATE_CUTINS['mimiko-human'];
  expect(game.cutin).toBe(spec.duration);
  run(game, ultimateDuration(spec) - 1);
  expect(game.cutin).toBeGreaterThan(0);
  expect(game.bullets.count).toBe(0);
  run(game, 6);
  expect(game.cutin).toBe(0);
  expect(game.bullets.objects.some(bullet => bullet.active && bullet.kind === 'polka')).toBe(true);
  run(game, 480);
  expect(game.bullets.objects.some(bullet => bullet.active && bullet.kind === 'needle')).toBe(true);
  run(game, 480);
  expect(game.bullets.objects.some(bullet => bullet.active && bullet.motion === 'mimikoCurve')).toBe(true);
});
