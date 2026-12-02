import type { Bullet, Game } from '../game';
import { bulletSpeed, DIFFICULTY, density, FIELD } from '../rules';

const GOLD = 2;
const BLUE = 1;
const INK = 0;
const DOWN = Math.PI / 2;

export function emitMimiko(game: Game, pattern: string, t: number): void {
  const [x, y] = game.bossPosition();
  const speed = (base: number) => bulletSpeed(game.difficulty, base);
  const period = (base: number) => Math.round(base / Math.sqrt(DIFFICULTY[game.difficulty]));
  const fan = (cx: number, cy: number, aim: number, count: number, gap: number, baseSpeed: number, color: number, kind: Bullet['kind']) => {
    const velocity = speed(baseSpeed);
    for (let i = 0; i < count; i++) {
      const angle = aim + (i - (count - 1) / 2) * gap;
      game.spawnBullet(cx, cy, Math.cos(angle) * velocity, Math.sin(angle) * velocity, color, kind);
    }
  };

  if (pattern === 'mimikoDraft') {
    const beat = period(82);
    if (t % beat !== 0) return;
    const wave = Math.floor(t / beat);
    // 2本の筆跡を交互に傾け、クランク状に抜けられる幅を残す。
    const angle = DOWN + Math.sin(wave * 0.73) * 0.49;
    for (const side of [-1, 1]) {
      fan(x + side * 22, y, angle + side * 0.47, Math.min(11, density(game.difficulty, 8)), 0.08, 2.42, side > 0 ? GOLD : BLUE, 'petal');
    }
    return;
  }

  if (pattern === 'mimikoBlot') {
    const beat = period(106);
    const step = t % beat;
    if (step !== 0 && step !== Math.round(beat * 0.28)) return;
    const wave = Math.floor(t / beat);
    const count = Math.min(32, density(game.difficulty, 23));
    const offset = wave * 0.19 + (step ? Math.PI / count : 0);
    for (let i = 0; i < count; i++) {
      if (i % 8 === 0) continue;
      const angle = i * 2 * Math.PI / count + offset;
      const velocity = speed(step ? 2.65 : 1.65);
      const drop = game.spawnBullet(x, y, Math.cos(angle) * velocity, Math.sin(angle) * velocity, step ? GOLD : INK, step ? 'petal' : 'orb');
      // 外側の滴だけが広がり、速い金色の弾は隙間を示す目印になる。
      if (drop && !step && i % 4 === 2) drop.split = true;
    }
    return;
  }

  if (pattern === 'mimikoBookmark') {
    const beat = period(82);
    if (t % beat !== 0) return;
    const wave = Math.floor(t / beat);
    const side = wave % 2 ? 1 : -1;
    for (let i = 0; i < 5; i++) {
      const cy = 42 + i * 27;
      fan(side > 0 ? -10 : FIELD.w + 10, cy, Math.atan2(1.7, side * 2.6), 3, 0.14, 3.4, GOLD, 'needle');
    }
    fan(x, y, DOWN, Math.min(15, density(game.difficulty, 11)), 0.115, 1.72, INK, 'orb');
    return;
  }

  if (pattern !== 'mimikoRules' && pattern !== 'mimikoSevenPages') return;
  const finale = pattern === 'mimikoSevenPages';
  const beat = period(finale ? 46 : 60);
  if (t % beat !== 0) return;
  const row = Math.floor(t / beat);
  // 7行で折り返す。左右へ抜ける幅を残し、次の列は一段ずつずらす。
  const column = row % 14;
  const gapX = 192 + ((column <= 7 ? column : 14 - column) - 3.5) * (finale ? 24 : 19);
  const spacing = Math.max(12, 22 - density(game.difficulty, 6));
  for (let bx = 8; bx < FIELD.w; bx += spacing) {
    if (Math.abs(bx - gapX) < (finale ? 39 : 47)) continue;
    game.spawnBullet(bx, -12, 0, speed(finale ? 2.6 : 2.2), row % 7 === 0 ? GOLD : BLUE, 'orb');
  }
  if (finale && row % 3 === 1) {
    // 罫線の通路に狙い弾を重ねず、外側から次の行の抜け方を制限する。
    fan(x, y, DOWN + Math.sign(gapX - 192) * 0.82, 5, 0.105, 3.2, GOLD, 'needle');
  }
}
