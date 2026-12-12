import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createBossMotion, updateBossMotion } from './boss-motion';
import { hasBossMovement, patternPosition } from './boss-movement';
import { Game } from './game';
import { BLOOM_ATTACK, bloomBossPosition, LAYOUT_MORPH, LAYOUT_PERIOD, LAYOUT_WARNING } from './patterns/claudine-finale';
import { MID_PHASE, midPhases, PHASE_SECONDS, STAGES } from './stages';

const SPECIAL = new Set(['sweep', 'jinraiClone', 'jinraiDash', 'interview', 'owlDawn']);
beforeEach(() => {
  vi.stubGlobal('location', { search: '' });
  vi.stubGlobal('window', { addEventListener: () => {} });
  vi.stubGlobal('Image', class { src = ''; complete = true; naturalWidth = 0; });
});
afterEach(() => vi.unstubAllGlobals());

function start(stage: number, index: number, mid = false): Game {
  const game = new Game(); game.audio.volume = 0; game.invincible = true;
  game.startStage(stage); game.startBoss(mid, index);
  return game;
}

it('確認済みの2面と専用移動を除く全中ボス・全ボスの技に新しい移動がある', () => {
  for (const [index, stage] of STAGES.entries()) {
    if (index === 1) continue;
    for (const phase of [...midPhases(stage.mid, index + 1), ...stage.phases]) {
      expect(hasBossMovement(phase.pattern), phase.pattern).toBe(!SPECIAL.has(phase.pattern));
    }
  }
});

it('本編は上部、EXTRAは中央を含む範囲で、周期をまたいでも位置が飛ばない', () => {
  for (const phase of [...STAGES.flatMap((stage, index) => midPhases(stage.mid, index + 1)), ...STAGES.flatMap((stage) => stage.phases)]) {
    if (!hasBossMovement(phase.pattern)) continue;
    let previous = patternPosition(phase, 0, [280, 150])!;
    const xs: number[] = [], ys: number[] = [], speeds: number[] = [];
    const seconds = Number.isFinite(phase.duration) ? phase.duration : PHASE_SECONDS[phase.kind];
    for (let frame = 1; frame <= seconds * 60; frame++) {
      const [x, y] = patternPosition(phase, frame, [280, 150])!;
      xs.push(x); ys.push(y); speeds.push(Math.hypot(x - previous[0], y - previous[1]));
      previous = [x, y];
    }
    const extra = phase.pattern.startsWith('mimiko');
    expect(Math.min(...xs), phase.pattern).toBeGreaterThanOrEqual(extra ? 60 : 90);
    expect(Math.max(...xs), phase.pattern).toBeLessThanOrEqual(extra ? 324 : 294);
    expect(Math.min(...ys), phase.pattern).toBeGreaterThanOrEqual(54);
    expect(Math.max(...ys), phase.pattern).toBeLessThanOrEqual(extra ? 265 : phase.pattern === 'final' ? 200 : 172);
    expect(Math.max(...speeds), phase.pattern).toBeLessThan(4);
    // チャッピーは省エネと撃ち込み時間を優先し、静止・小幅移動を使う。
    if (!phase.pattern.startsWith('chappy')) {
      expect(Math.max(...xs) - Math.min(...xs), phase.pattern).toBeGreaterThan(60);
      expect(Math.max(...ys) - Math.min(...ys), phase.pattern).toBeGreaterThan(12);
    }
  }
});

it('移動と停止を各面の中ボスと巡回系の通常攻撃で使い分ける', () => {
  for (const pattern of ['etoile', 'jinraiFan', 'neoEncore', 'neoTripleTap', 'minervaStarFan', 'grid']) {
    const phase = Object.values(MID_PHASE).find((p) => p.pattern === pattern)
      ?? STAGES.flatMap((stage) => stage.phases).find((p) => p.pattern === pattern)!;
    let previous = patternPosition(phase, 105, [192, 132])!;
    let stopped = 0, moved = 0;
    for (let frame = 106; frame < 1500; frame++) {
      const point = patternPosition(phase, frame, [192, 132])!;
      if (point[0] === previous[0] && point[1] === previous[1]) stopped++;
      else moved++;
      previous = point;
    }
    expect(stopped, pattern).toBeGreaterThan(200);
    expect(moved, pattern).toBeGreaterThan(200);
  }
});

it('全ボスの新しい技は直前の終了位置から宣言中に移動する', () => {
  for (let stage = 1; stage <= 5; stage++) {
    const game = start(stage, 0);
    for (let index = 0; index < STAGES[stage - 1].phases.length - 1; index++) {
      game.phaseFrame = 777;
      const from = game.bossPosition();
      game.skipPhase();
      const pattern = game.phase!.pattern;
      if (SPECIAL.has(pattern)) continue;
      expect(game.bossPosition(), pattern).toEqual(from);
      const snapshot = game.bossPosition();
      expect(game.bossPosition()).toEqual(snapshot);
      game.update();
      expect(Math.hypot(game.bossXY[0] - from[0], game.bossXY[1] - from[1]), pattern).toBeLessThan(1);
    }
  }
});

it('迅雷はレーザーが生きている間は止まり、次の発射前だけ位置を替える', () => {
  for (const difficulty of ['easy', 'normal', 'hard', 'lunatic'] as const) {
    const game = start(4, 3); game.difficulty = difficulty;
    let origin: [number, number] = [192, 132];
    let repositioned = false;
    for (let frame = 1; frame <= 1020; frame++) {
      game.update();
      const local = game.phaseFrame - 105;
      if (local < 0) continue;
      if (local % 300 === 0) origin = game.bossPosition();
      if (local % 300 < 260) expect(game.bossPosition()).toEqual(origin);
      if (local % 300 > 260 && game.bossXY[0] !== origin[0]) repositioned = true;
      for (const laser of game.jinraiLasers) {
        expect([laser.x, laser.y]).toEqual(origin);
      }
    }
    expect(repositioned).toBe(true);
  }
});

it('クロディーヌはエリア変形と同じ座標で動き、境目でも飛ばない', () => {
  const game = start(3, 9);
  for (const time of [600, 1200, 1800, 2400, 3000]) {
    game.phaseFrame = 104 + time;
    const before = game.bossPosition();
    game.update();
    expect(Math.hypot(game.bossXY[0] - before[0], game.bossXY[1] - before[1])).toBeLessThan(1);
  }
  game.phaseFrame = 2999;
  const before = game.bossPosition();
  game.update();
  expect(Math.hypot(game.bossXY[0] - before[0], game.bossXY[1] - before[1])).toBeLessThan(1);
  game.phaseFrame = 800;
  const wide = game.bossPosition();
  game.phaseFrame = 1400;
  const tall = game.bossPosition();
  expect(Math.abs(wide[0] - 192)).toBeLessThanOrEqual(32);
  expect(Math.abs(tall[0] - 192)).toBeLessThanOrEqual(32);
  expect(wide[0]).not.toBe(tall[0]);
  expect(wide[1]).toBeGreaterThan(tall[1]);
});

it('クロディーヌは縦長を含むどのエリアでも左右移動のスプライトへ切り替わる', () => {
  for (let step = 0; step < 9; step++) {
    const motion = createBossMotion(), poses = new Set<string>();
    const begin = BLOOM_ATTACK + step * LAYOUT_PERIOD;
    for (let frame = begin; frame < Math.min(5940, begin + LAYOUT_PERIOD); frame++) {
      const [x] = bloomBossPosition(frame);
      const pose = updateBossMotion(motion, 'bloom', frame, x);
      if (frame > begin + LAYOUT_WARNING + LAYOUT_MORPH) poses.add(pose);
    }
    expect(poses.has('left') || poses.has('right'), `layout ${step}`).toBe(true);
  }
});

it('5面エトキチは光線の予告から発射終了まで止まる', () => {
  const game = start(5, 2, true);
  let origin = game.bossPosition();
  for (let frame = 0; frame < 1000; frame++) {
    game.update();
    if (game.galaxyFlash?.age === 1) origin = game.bossPosition();
    if (game.galaxyFlash) expect(game.bossPosition()).toEqual(origin);
  }
});
