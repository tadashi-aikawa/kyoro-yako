import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Game } from './game';
import { EXTRA_STAGE, STAGES } from './stages';
import { ULTIMATE_CUTINS, ultimateDuration } from './ultimate-cutin';

beforeEach(() => {
  vi.stubGlobal('window', { addEventListener: () => {} });
  vi.stubGlobal('Image', class { src = ''; complete = true; naturalWidth = 0; });
});
afterEach(() => vi.unstubAllGlobals());

function start(phase: number, difficulty: Game['difficulty'] = 'hard'): Game {
  vi.stubGlobal('location', { search: `?boss=${EXTRA_STAGE}&phase=${phase}&difficulty=${difficulty}&invincible=1` });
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

it('同じショットとボムで中ボスは等倍、本ボスは全10技で3倍のダメージを受ける', () => {
  for (let index = -1; index < 10; index++) {
    const game = start(Math.max(0, index));
    if (index < 0) game.startBoss(true, 0);
    run(game, 180);
    const multiplier = index < 0 ? 1 : 3;
    const [x, y] = game.bossPosition();
    Object.assign(game.shots.acquire()!, { x, y, vx: 0, vy: 0, damage: 10 });
    game.update();
    expect(game.phaseMaxHp - game.phaseHp, game.phase!.name).toBeCloseTo(10 * multiplier);
    game.frame = 189;
    game.bombFrames = 2;
    game.update();
    expect(game.phaseMaxHp - game.phaseHp, game.phase!.name).toBeCloseTo(12.5 * multiplier);
  }
});

it('弾幕中は序盤2技を上端から112px以内に保ち、時計と署名だけが中央に降りる', () => {
  for (const [index, phase] of STAGES[EXTRA_STAGE - 1].phases.entries()) {
    const game = start(index);
    let bottom = 0;
    for (let frame = 105; frame <= 3600; frame++) {
      game.phaseFrame = frame;
      bottom = Math.max(bottom, game.bossPosition()[1]);
    }
    if (phase.pattern === 'mimikoOrbit' || phase.pattern === 'mimikoColophon') {
      expect(bottom, phase.name).toBeGreaterThan(200);
    } else {
      expect(bottom, phase.name).toBeLessThanOrEqual(index < 2 ? 112 : 155);
    }
  }
});

it('ミラー・リコシェから2技目の掛け合いを経て攻撃を再開するまで上方を保つ', () => {
  const game = start(0);
  run(game, 225);
  game.skipPhase();
  expect(game.phaseIntro?.target).toEqual([192, 92]);
  let bottom = 0;
  for (let i = 0; i < 600 && game.phaseFrame < 106; i++) {
    game.update();
    bottom = Math.max(bottom, game.bossPosition()[1]);
  }
  expect(game.phaseFrame).toBe(106);
  expect(bottom).toBeLessThanOrEqual(112);
});

it('ミラー・リコシェは壁を一度だけ使い、自機のいた位置へ跳ね返る', () => {
  const game = start(0);
  run(game, 105);
  const shot = game.bullets.objects.find(b => b.active && b.vx < 0)!;
  const vx = shot.vx;
  expect(shot.motion).toBe('mimikoMirror');
  run(game, 60);
  expect(shot.vx).toBeCloseTo(-vx);
  expect(shot.motion).toBe('normal');
});

it('ドロップは床で一度弾み、色が変わってから落下する', () => {
  const game = start(1);
  run(game, 105);
  const ball = game.bullets.objects.filter(b => b.active).sort((a, b) => b.vy - a.vy)[0];
  const color = ball.color;
  run(game, 90);
  expect(ball.vy).toBeLessThan(0);
  expect(ball.color).not.toBe(color);
  run(game, 215);
  expect(ball.vy).toBeGreaterThan(0);
  expect(ball.active).toBe(false);
});

it.each([0, 1])('序盤の技%dで上端の左右と中央に留まると被弾する', index => {
  for (const x of [9, 96, 192, 288, 375]) {
    const game = start(index);
    game.invincible = false;
    game.invulnFrames = 0;
    game.px = x; game.py = 12;
    for (let i = 0; i < 390 && game.pendingHit < 0; i++) game.update();
    expect(game.pendingHit, `x=${x}`).toBeGreaterThanOrEqual(0);
  }
});

it.each([0, 1, 2, 6, 7])('技%dでは上端を横移動しても予告後の弾列を下へ抜ける必要がある', index => {
  const game = start(index);
  game.py = 40;
  game.px = 80;
  run(game, 180);
  const wall = game.bullets.objects.filter(b => b.active && b.x === 378 && b.delay === 47);
  expect(wall).toHaveLength(17);
  run(game, 47);
  expect(wall.every(b => b.x === 378 && b.delay === 0)).toBe(true);
  // 弾列単独での回避を調べる。予告中は動かず、発射後に上端を左右へ切り返す。
  game.bullets.forEach(b => { if (!wall.includes(b)) b.active = false; });
  game.invincible = false;
  game.invulnFrames = 0;
  for (let f = 0; f < 130 && game.pendingHit < 0; f++) {
    game.keys.clear();
    game.keys.add(f < 32 ? 'ArrowRight' : 'ArrowLeft');
    game.update();
  }
  expect(game.pendingHit).toBeGreaterThanOrEqual(0);

  const low = start(index);
  run(low, 180);
  expect(low.bullets.objects.some(b => b.active && b.x === 6 && b.delay === 47)).toBe(false);
});

it('EASYのドロップで上段の左右の壁際にも弾列が届く', () => {
  for (const x of [9, 375]) {
    const game = start(1, 'easy');
    game.px = x; game.py = 140;
    game.invincible = false;
    game.invulnFrames = 0;
    for (let i = 0; i < 390 && game.pendingHit < 0; i++) game.update();
    expect(game.pendingHit).toBeGreaterThanOrEqual(0);
  }
});

it('インクの種は時間差で三か所に花びらを広げる', () => {
  const game = start(2);
  run(game, 105);
  const seeds = game.bullets.objects.filter(b => b.active);
  expect(seeds).toHaveLength(3);
  run(game, 40);
  expect(seeds.filter(b => b.active)).toHaveLength(2);
  run(game, 25);
  expect(seeds.some(b => b.active)).toBe(false);
  expect(game.bullets.count).toBeGreaterThan(60);
  expect(game.bullets.objects.filter(b => b.active).every(b => b.kind === 'petal')).toBe(true);
});

it('しおりの壁は反対側から次の高さへ来る', () => {
  const game = start(3);
  run(game, 105);
  const first = game.bullets.objects.filter(b => b.active);
  expect(first.every(b => b.delay > 0 && Math.abs(b.y - 365) > 35 && b.vx < 0)).toBe(true);
  run(game, 115);
  const second = game.bullets.objects.filter(b => b.active && b.delay > 0);
  expect(second.length).toBeGreaterThan(25);
  expect(second.every(b => Math.abs(b.y - 266) > 35 && b.vx > 0)).toBe(true);
});

it('濡れたインクの外と技の終了後は自機の通常速度に戻る', () => {
  const game = start(4);
  run(game, 105);
  game.keys.add('ArrowRight');
  game.py = 370; game.px = 72;
  game.update();
  expect(game.playerDx).toBeCloseTo(3.65 * 0.55);
  game.px = 280; game.update();
  expect(game.playerDx).toBeCloseTo(3.65);
  game.keys.add('ShiftLeft');
  game.px = 72; game.update();
  expect(game.playerDx).toBeCloseTo(1.65 * 0.55);
  game.skipPhase(); game.update();
  expect(game.playerDx).toBeCloseTo(1.65);
});

it('時計の針は予告中止まり、みみこが中央へ降りてからも半径を保って回る', () => {
  const game = start(5);
  run(game, 105);
  const b = game.bullets.objects.find(b => b.active && b.motion === 'mimikoHand')!;
  const { x, y } = b;
  run(game, 48);
  expect([b.x, b.y]).toEqual([x, y]);
  run(game, 180);
  expect(game.bossPosition()[1]).toBeGreaterThan(185);
  expect(Math.hypot(b.x - 192, b.y - 220)).toBeCloseTo(Math.hypot(x - 192, y - 220));
  expect(Math.hypot(b.x - x, b.y - y)).toBeGreaterThan(20);
  run(game, 200);
  expect(b.active).toBe(false);
});

it.each(['easy', 'normal', 'hard', 'lunatic'] as const)('%sの時計の針は色ごとに別の半径で抜けられ、共通の切れ目がない', difficulty => {
  const game = start(5, difficulty);
  run(game, 159);
  const hands = game.bullets.objects.filter(b => b.active && b.motion === 'mimikoHand');
  const blocked = (r: number, color: number) => hands.some(b => b.color === color && Math.abs(Math.hypot(b.x - 192, b.y - 220) - r) <= b.radius + 2.5);
  expect(blocked(112, 1)).toBe(false);
  expect(blocked(196, 2)).toBe(false);
  for (let r = 28; r <= 292; r++) expect(blocked(r, 1) || blocked(r, 2), `半径 ${r}`).toBe(true);
  const first = hands[0];
  const angle = Math.atan2(first.y - 220, first.x - 192);
  run(game, 60);
  expect(Math.atan2(first.y - 220, first.x - 192)).toBeLessThan(angle);
});

it.each(['easy', 'normal', 'hard', 'lunatic'] as const)('%sの時計は切れ目の半径でも3周期で全方位を通る', difficulty => {
  const game = start(5, difficulty);
  run(game, 104);
  const targets = [112, 196].flatMap(r => Array.from({ length: 72 }, (_, i) => {
    const angle = i * Math.PI / 36;
    return { x: 192 + r * Math.cos(angle), y: 220 + r * Math.sin(angle) };
  }));
  for (let t = 0; t < 414 * 3 && targets.length; t++) {
    game.update();
    game.bullets.forEach(b => {
      if (b.motion !== 'mimikoHand' || b.delay > 0) return;
      for (let i = targets.length - 1; i >= 0; i--) {
        if ((targets[i].x - b.x) ** 2 + (targets[i].y - b.y) ** 2 <= (2.5 + b.radius) ** 2) targets.splice(i, 1);
      }
    });
  }
  expect(targets).toEqual([]);
});

it('クロスの予告中は無害で、発動フレームに交点に残っていると被弾する', () => {
  const game = start(6);
  game.invincible = false;
  run(game, 150);
  expect(game.pendingHit).toBe(-1);
  game.update();
  expect(game.pendingHit).toBeGreaterThanOrEqual(0);
  const dodge = start(6);
  dodge.invincible = false;
  run(dodge, 105);
  dodge.keys.add('ArrowLeft');
  run(dodge, 46);
  dodge.keys.clear();
  expect(dodge.bullets.objects.some(b => b.active && b.motion === 'mimikoSlash')).toBe(true);
  run(dodge, 16);
  expect(dodge.bullets.objects.some(b => b.active && b.motion === 'mimikoSlash')).toBe(false);
  expect(dodge.hitDuringSpell).toBe(false);
  expect(dodge.pendingHit).toBe(-1);
});

it('ページは下端から上がって減速し、列を間引いて落ちる', () => {
  const game = start(7);
  run(game, 105);
  const page = game.bullets.objects.filter(b => b.active && b.motion === 'mimikoPage');
  expect(page.length).toBeGreaterThan(15);
  expect(page.every(b => b.y > 440 && b.vy < 0 && b.delay > 0)).toBe(true);
  run(game, 211);
  const falling = page.filter(b => b.active);
  expect(falling.length).toBeGreaterThan(3);
  expect(falling.length).toBeLessThan(page.length / 2);
  expect(falling.every(b => b.vy > 0)).toBe(true);
});

it('ゴーストライターは予告時点の自機の足元から放射する', () => {
  const game = start(8);
  const { px, py } = game;
  run(game, 105);
  const echo = game.bullets.objects.filter(b => b.active);
  game.keys.add('ArrowLeft');
  run(game, 67);
  expect(echo.length).toBeGreaterThan(5);
  expect(echo.every(b => b.x === px && b.y === py)).toBe(true);
  game.update();
  expect(echo.every(b => Math.hypot(b.x - px, b.y - py) > 1)).toBe(true);
});

it('終筆はカットイン後に筆跡を残し、落下、収縮する輪、両者の重なりへ進む', () => {
  const game = start(9);
  const spec = ULTIMATE_CUTINS['mimiko-human'];
  run(game, ultimateDuration(spec) - 1);
  expect(game.cutin).toBeGreaterThan(0);
  expect(game.bullets.count).toBe(0);
  run(game, 6);
  const first = game.bullets.objects.find(b => b.active && b.motion === 'mimikoSign')!;
  const y = first.y;
  run(game, 299);
  expect(first.y).toBe(y);
  run(game, 20);
  expect(first.y).toBeGreaterThan(y);
  const ring = game.bullets.objects.find(b => b.active && b.motion === 'mimikoTide')!;
  const radius = Math.hypot(ring.x - 192, ring.y - 220);
  run(game, 40);
  expect(Math.hypot(ring.x - 192, ring.y - 220)).toBeLessThan(radius);
  run(game, 300);
  for (const motion of ['mimikoSign', 'mimikoTide']) expect(game.bullets.objects.some(b => b.active && b.motion === motion)).toBe(true);
});
