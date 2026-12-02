export type BossPose = 'idle' | 'left' | 'right' | 'cast';

export const MOTION_BOSSES = ['etokichi', 'neo', 'obsidia', 'jinrai', 'chappy', 'claudine', 'minerva', 'mimiko-human'] as const;
const MOTION_POSES = ['idle', 'left', 'right', 'cast'] as const;
export const CAST_FRAMES = 24;
// スペルの構えはカットインの消え際と重なるので、通常攻撃より長く見せる
export const SPELL_CAST_FRAMES = 40;
// 一斉射の周期が短い技で構えっぱなしにならないよう、構えの間隔はこれ以上空ける
export const CAST_GAP = 60;
const PATTERN_START = 105;
// 元絵の白が半透明のボスは、待機で交互に出す片方を描き直した元ポーズにする
const REDRAWN_BASES: readonly string[] = ['neo', 'chappy'];
export const MOTION_SPRITES = MOTION_BOSSES.flatMap((id) => [...MOTION_POSES, ...(REDRAWN_BASES.includes(id) ? ['base'] : [])].map((pose) => `${id}-${pose}`));
export const IDLE_STEP = 22;
const MOVE_ENTER = 0.3;
const MOVE_EXIT = 0.18;
// 大きな座標の飛びは瞬間移動扱い。加速する迅雷一閃は描画側で専用のポーズを決める。
const MAX_STEP = 24;

export interface BossMotion { key: string; frame: number; x: number; vx: number; pose: BossPose; }

export function createBossMotion(): BossMotion { return { key: '', frame: -1, x: 0, vx: 0, pose: 'idle' }; }

// 1フレームの移動量は小さく揺れるので、平滑化した速度とヒステリシスで向きを決める。
// 描画は更新と同期しないため、同じフレームの再描画は据え置き、数フレームの飛びは1フレームあたりへ均す
export function updateBossMotion(motion: BossMotion, key: string, frame: number, x: number): BossPose {
  const gap = frame - motion.frame;
  if (motion.key === key && gap === 0) return motion.pose;
  const dx = (x - motion.x) / gap;
  if (motion.key !== key || gap < 0 || gap > 4 || Math.abs(dx) > MAX_STEP) {
    Object.assign(motion, { key, frame, x, vx: 0, pose: 'idle' });
    return motion.pose;
  }
  motion.vx = motion.vx * 0.8 + dx * 0.2;
  motion.frame = frame; motion.x = x;
  const speed = Math.abs(motion.vx);
  if (motion.pose === 'idle' ? speed > MOVE_ENTER : speed > MOVE_EXIT) motion.pose = motion.vx < 0 ? 'left' : 'right';
  else motion.pose = 'idle';
  return motion.pose;
}

// 開始時の構えに加え、実際の発射を受けて構える。移動や専用ポーズの優先順位は描画側が決める。
export function isCasting(kind: string, phaseFrame: number, castFrame = -Infinity): boolean {
  const t = phaseFrame - PATTERN_START;
  if (t < 0) return false;
  if (kind !== 'normal' && t < SPELL_CAST_FRAMES) return true;
  return phaseFrame >= castFrame && phaseFrame - castFrame < CAST_FRAMES;
}

export function hasMotionSprites(id: string): boolean { return (MOTION_BOSSES as readonly string[]).includes(id); }

// 構えは移動より優先する。待機は元絵と待機絵を交互に出し、移動中は向きの絵を出す
export function bossSpriteId(id: string, pose: BossPose, frame: number): string {
  if (!hasMotionSprites(id)) return id;
  if (pose !== 'idle') return `${id}-${pose}`;
  if (Math.floor(frame / IDLE_STEP) % 2) return `${id}-idle`;
  return REDRAWN_BASES.includes(id) ? `${id}-base` : id;
}
