import { SUGAR_PERIOD, SUGAR_WARNING, yoyoPosition } from './patterns/chappy';
import { courseCenterAt } from './patterns/claudine-course';
import { bloomBossPosition } from './patterns/claudine-finale';
import { rainbowBossPosition } from './patterns/claudine-rainbow';
import { thunderPosition } from './patterns/jinrai-thunder';
import type { Phase } from './stages';

type Point = readonly [number, number];
type Movement = (time: number) => Point;

const CENTER: Point = [192, 0];
const smooth = (t: number): number => t * t * (3 - 2 * t);
export function moveBetween(from: Point, to: Point, progress: number): [number, number] {
  const eased = smooth(Math.max(0, Math.min(1, progress)));
  return [from[0] + (to[0] - from[0]) * eased, from[1] + (to[1] - from[1]) * eased];
}

// 各軌道は中央へ帰って一周する。停止と加減速を含め、繰り返しの境目でも位置を飛ばさない。
function patrol(points: Point[], move: number, hold: number, moveLast = false): Movement {
  const stops = [...points, CENTER];
  return (time) => {
    const segment = Math.floor(time / (move + hold)) % stops.length;
    const from = segment === 0 ? CENTER : stops[segment - 1];
    const local = time % (move + hold);
    return moveBetween(from, stops[segment], (local - (moveLast ? hold : 0)) / move);
  };
}

function curve(width: number, height: number, period: number, shape: 'arc' | 'ellipse' | 'eight'): Movement {
  return (time) => {
    const angle = Math.PI * 2 * (shape === 'arc' ? smooth(time % period / period) : time / period);
    const entrance = smooth(Math.min(1, time / 60));
    const y = shape === 'arc' ? -(Math.sin(angle) ** 2) * height
      : shape === 'ellipse' ? (1 - Math.cos(angle)) * height : Math.sin(angle * 2) * height;
    return [192 + Math.sin(angle) * width * entrance, y * entrance];
  };
}

function pentagram(time: number): Point {
  const points: Point[] = [[192, -34], [240, 28], [114, -11], [270, -11], [144, 28]];
  const segment = Math.floor(time / 120);
  const from = segment === 0 ? CENTER : points[(segment - 1) % 5];
  return moveBetween(from, points[segment % 5], time % 120 / 60);
}

const MOVEMENTS: Record<string, Movement> = {
  // エトキチはゆっくり止まり、ネオは短い位置替えやショートカットを繰り返す。
  etoile: patrol([[242, -12], [142, -12]], 84, 180),
  galaxyFlash: patrol([[126, -20], [258, 12], [192, -16]], 84, 276, true),
  etokichiStarRing: curve(82, 18, 660, 'ellipse'),
  etokichiPentagramNova: pentagram,
  galaxyFlashDawn: patrol([[116, -20], [268, 12], [192, -16]], 84, 216, true),
  neoTripleTap: patrol([[126, 0], [252, 20]], 72, 100),
  neoSyncopation: patrol([[112, 18], [192, -8], [272, 18]], 64, 66),
  keyRain: patrol([[112, -14], [272, -14]], 84, 160),
  vim: patrol([[126, -12], [258, 12]], 84, 180),
  dotfiles: curve(82, 24, 660, 'eight'),
  enter: patrol([[112, -24], [272, -24]], 84, 180),
  neoEncore: patrol([[108, -12], [276, -12], [192, 16]], 96, 160),
  // ヨーヨーは発射後にゆっくり位置を替える。キャロムは中央付近で小さく動く。
  chappyYoyo: () => CENTER,
  chappyStitch: curve(24, 5, 420, 'eight'),
  chappySugar: () => CENTER,
  claudinePetalArc: curve(70, 12, 600, 'arc'),
  claudineQuietRings: curve(58, 12, 600, 'ellipse'),
  type: curve(78, 18, 780, 'arc'),
  grid: patrol([[128, -22], [256, -22], [256, 18], [128, 18]], 72, 132),
  complement: curve(60, 16, 720, 'eight'),
  // 通常弾幕の高速性とは別に、本体の位置替えには停止と減速を残す。
  jinraiRapidFan: patrol([[108, 0], [276, 12]], 84, 46),
  jinraiRapidRings: curve(100, 18, 420, 'arc'),
  jinraiFan: patrol([[128, -16], [256, 6]], 76, 100),
  jinraiKiss: curve(90, 16, 480, 'arc'),
  // レーザーの寿命260フレームは静止し、次の発射までの40フレームだけ位置を替える。
  jinraiLaser: patrol([[148, -12], [236, -12]], 40, 260, true),
  jinraiThunder: (time) => { const [x, y] = thunderPosition(time + 105, 'normal'); return [x, y - 132]; },
  // 強風で左右へ流す花びらは本体を広く振ると画面外へ早く抜ける。中央寄りの弧で弾量を保つ。
  jinraiSakura: curve(52, 8, 780, 'arc'),
  jinraiPetal: curve(54, 22, 840, 'arc'),
  // ミネルヴァは観測点で一拍置く。回廊の発射間移動と祈りは専用処理に任せる。
  minervaStarFan: patrol([[124, 0], [260, 14]], 96, 136),
  minervaStarRings: curve(80, 16, 660, 'eight'),
  sevenRings: curve(70, 10, 840, 'ellipse'),
  gravityShift: patrol([[136, -16], [248, -16]], 84, 150),
  owlEye: curve(64, 12, 720, 'eight'),
  recall: curve(100, 12, 510, 'ellipse'),
  starFlight: patrol([[112, -12], [192, 12], [272, -12]], 108, 120),
  mimikoDraft: curve(107, 28, 330, 'eight'),
  mimikoMirror: patrol([[104, 16], [280, 16]], 104, 56),
  mimikoDots: curve(84, 10, 440, 'ellipse'),
  mimikoBlot: patrol([[96, -30], [192, 14], [288, -30]], 76, 46),
  mimikoBookmark: patrol([[286, -22], [98, 8]], 96, 50),
  mimikoWetInk: curve(96, 22, 480, 'eight'),
  // 時計の中心へ降りてから、短針の内側を回る。
  mimikoOrbit: t => t < 60 ? moveBetween(CENTER, [192, 88], t / 60)
    : [192 + 38 * Math.sin((t - 60) * 0.013), 88 + 20 * Math.sin((t - 60) * 0.026)],
  mimikoCrossout: patrol([[86, 22], [286, -36], [298, 22], [98, -36]], 106, 24),
  mimikoPageTurn: curve(96, 22, 420, 'arc'),
  mimikoPostscript: curve(89, 25, 510, 'arc'),
  // 1筆を5秒で書く。宣言位置から中央へ降りるのは最初だけ。
  mimikoColophon: t => {
    const angle = t * Math.PI / 150;
    return [192 + 112 * Math.sin(angle), 70 * smooth(Math.min(1, t / 70)) + 57 * Math.sin(angle * 2)];
  },
};

export function enterBossX(time: number): number { return MOVEMENTS.enter(time)[0]; }

export function hasBossMovement(pattern: string): boolean { return pattern === 'final' || pattern === 'trim' || pattern === 'rainbow' || Object.hasOwn(MOVEMENTS, pattern); }

export function bossBaseY(phase: Phase): number {
  if (phase.pattern === 'mimikoMirror' || phase.pattern === 'mimikoDots') return 92;
  return phase.spell ? 132 : 77;
}

export function patternPosition(phase: Phase, frame: number, entry: Point, encoreCount = 0, level = 1): [number, number] | undefined {
  if (!hasBossMovement(phase.pattern)) return undefined;
  const baseY = bossBaseY(phase);
  if (phase.pattern === 'final') return bloomBossPosition(frame);
  if (frame < 105 && encoreCount === 0) return moveBetween(entry, [192, baseY], frame / 90);
  // ネオの延長では射撃時計だけが巻き戻る。移動時計は通算し、延長のたびに本体が飛ぶのを防ぐ。
  const time = Math.max(0, frame - 105) + (encoreCount > 0 ? encoreCount * (phase.duration * 60 - 105) : 0);
  // 標準の射撃位置へ届くコースを追い、弾の飛行時間ぶん遅れて射線へ入る。
  if (phase.pattern === 'trim') return [courseCenterAt(time - 28, 375, level), baseY];
  if (phase.pattern === 'rainbow') return rainbowBossPosition(time);
  if (phase.pattern === 'chappyYoyo') return yoyoPosition(time, level);
  if (phase.pattern === 'chappySugar') {
    const step = time % SUGAR_PERIOD[level], snap = SUGAR_WARNING[level] - 1;
    // 一歩前へ出て決め、斉射後に同じ速さで戻る。周期の境目では中央に収まる。
    return [192, baseY + 16 * Math.max(0, Math.min(1, (step - snap + 28) / 28, (snap + 54 - step) / 36))];
  }
  const [x, y] = MOVEMENTS[phase.pattern](time);
  return [x, baseY + y];
}
