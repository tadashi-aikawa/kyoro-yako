import type { BgmCue } from './bgm';

export type BossId = 'etokichi' | 'neo' | 'obsidia' | 'jinrai' | 'claudine' | 'chappy' | 'minerva' | 'mimiko-human';
export type PhaseKind = 'normal' | 'spell' | 'midboss' | 'finale';
export interface Phase { name: string; spell: boolean; duration: number; hp: number; pattern: string; kind: PhaseKind; }
export interface Stage { title: string; boss: BossId; mid: BossId; bgm: BgmCue; bossBgm: BgmCue; colors: [string, string, string]; phases: Phase[]; }

export const STORY_STAGE_COUNT = 5;
export const EXTRA_STAGE = STORY_STAGE_COUNT + 1;
export const STAGE_DPS = [32.4, 48.6, 48.6, 64.8, 64.8, 64.8] as const;
export const PHASE_SECONDS = { normal: 14, spell: 25, midboss: 18, finale: 60 } as const;
export const PHASE_LIMIT = { normal: 40, spell: 60, midboss: 45, finale: Infinity } as const;
export function phaseHp(stage: number, kind: PhaseKind): number {
  return Math.round(STAGE_DPS[stage - 1] * PHASE_SECONDS[kind]);
}
function phase(stage: number, name: string, kind: PhaseKind, pattern: string, duration: number = PHASE_LIMIT[kind]): Phase {
  return { name, spell: kind !== 'normal', duration, hp: phaseHp(stage, kind), pattern, kind };
}
export const STAGES: Stage[] = [
  {
    title: '梟楼の門 〜 Owlery Gate', boss: 'neo', mid: 'etokichi', bgm: 'stage-gate', bossBgm: 'boss-neo', colors: ['#111d42', '#253c72', '#e8c974'],
    phases: [
      phase(1, '通常攻撃・はじめの一打', 'normal', 'neoTripleTap'),
      phase(1, 'QWERTY流星群', 'spell', 'keyRain'),
      phase(1, '通常攻撃・ショートカット', 'normal', 'neoSyncopation'),
      phase(1, 'ノーマルモードから逃がさない', 'spell', 'vim'),
      phase(1, '通常攻撃・次の設定', 'normal', 'neoTripleTap'),
      phase(1, 'dotfilesの沼', 'spell', 'dotfiles'),
      phase(1, 'リターン・トゥ・センダー', 'spell', 'enter'),
    ],
  },
  {
    title: '知識の書庫 〜 Vault of Links', boss: 'obsidia', mid: 'obsidia', bgm: 'stage-archive', bossBgm: 'boss-obsidia', colors: ['#101436', '#413273', '#aa8add'],
    phases: [
      phase(2, '通常攻撃・書庫の巡回', 'normal', 'obsidiaShelves'),
      phase(2, '断捨離', 'spell', 'clean'),
      phase(2, '通常攻撃・索引の波', 'normal', 'obsidiaIndex'),
      phase(2, 'グラフビューの天網', 'spell', 'link'),
      phase(2, '通常攻撃・書架の奥', 'normal', 'obsidiaShelves'),
      phase(2, '#タグ・グラビティ', 'spell', 'tags'),
      phase(2, 'インボックス・ゼロ', 'spell', 'sweep'),
    ],
  },
  {
    title: '梟楼の回廊 〜 Gallery of the Owlery', boss: 'claudine', mid: 'chappy', bgm: 'stage-top', bossBgm: 'boss-claudine', colors: ['#3f3541', '#ac7a62', '#f9ddb0'],
    phases: [
      phase(3, '通常攻撃・整列', 'normal', 'claudinePetalArc'),
      phase(3, '余白のサーキット', 'spell', 'trim'),
      phase(3, '通常攻撃・黄金比', 'normal', 'claudineQuietRings'),
      phase(3, 'グリッドシステム', 'spell', 'grid'),
      phase(3, '通常攻撃・配色の準備', 'normal', 'claudineQuietRings'),
      phase(3, '補色の対比', 'spell', 'complement'),
      phase(3, '通常攻撃・最終調整', 'normal', 'claudinePetalArc'),
      phase(3, 'タイポグラフィの雨', 'spell', 'type'),
      phase(3, 'レインボー・ラプソディ', 'spell', 'rainbow'),
      phase(3, 'レスポンシブ・ブルーム', 'finale', 'final', 99),
    ],
  },
  {
    title: '忍び寄る夜桜 〜 Night of the Thunder', boss: 'jinrai', mid: 'jinrai', bgm: 'stage-sakura', bossBgm: 'boss-jinrai', colors: ['#101b40', '#5c325e', '#f3a5bd'],
    phases: [
      phase(4, '通常攻撃・忍び足', 'normal', 'jinraiRapidFan'),
      phase(4, '宵の誘い', 'spell', 'jinraiKiss'),
      phase(4, '通常攻撃・夜風', 'normal', 'jinraiRapidRings'),
      phase(4, '夜桜の簪', 'spell', 'jinraiLaser'),
      phase(4, '通常攻撃・雷待ち', 'normal', 'jinraiRapidFan'),
      phase(4, '雷遁・天雷招来', 'spell', 'jinraiThunder'),
      phase(4, '通常攻撃・影走り', 'normal', 'jinraiRapidRings'),
      phase(4, '夜桜の舞', 'spell', 'jinraiSakura'),
      phase(4, '花影', 'spell', 'jinraiClone'),
      phase(4, '花吹雪', 'spell', 'jinraiPetal'),
      phase(4, '迅雷一閃', 'spell', 'jinraiDash', Infinity),
    ],
  },
  {
    title: '暁の天文台 〜 Observatory at Dawn', boss: 'minerva', mid: 'etokichi', bgm: 'stage-dawn', bossBgm: 'boss-minerva', colors: ['#642e4d', '#b86c67', '#ffe4ab'],
    phases: [
      phase(5, '通常攻撃・仮説の星図', 'normal', 'minervaStarFan'),
      phase(5, 'セブンフォールド・サーベイ', 'spell', 'sevenRings'),
      phase(5, '通常攻撃・再検討', 'normal', 'minervaStarFan'),
      phase(5, 'グラビティ・シフト', 'spell', 'gravityShift'),
      phase(5, '通常攻撃・観測の焦点', 'normal', 'minervaStarRings'),
      phase(5, 'パノプティコン', 'spell', 'owlEye'),
      phase(5, '通常攻撃・引用の星列', 'normal', 'minervaStarFan'),
      phase(5, 'リトラクション', 'spell', 'recall'),
      phase(5, 'アストラル・フライト', 'spell', 'starFlight'),
      phase(5, 'エンドレス・インクワイアリー', 'spell', 'interview'),
      phase(5, 'オウル・オブ・ミネルヴァ', 'finale', 'owlDawn'),
    ],
  },
  {
    title: '余白の書斎 〜 The Margins', boss: 'mimiko-human', mid: 'mimiko-human',
    bgm: 'stage-extra', bossBgm: 'boss-mimiko', colors: ['#18251e', '#48533a', '#ecd187'],
    phases: [
      phase(EXTRA_STAGE, 'ミラー・リコシェ', 'spell', 'mimikoMirror'),
      phase(EXTRA_STAGE, 'バウンシー・ドロップス', 'spell', 'mimikoDots'),
      phase(EXTRA_STAGE, 'インク・ブロッサム', 'spell', 'mimikoBlot'),
      phase(EXTRA_STAGE, 'ブックマーク・スライダー', 'spell', 'mimikoBookmark'),
      phase(EXTRA_STAGE, 'ウェット・インク', 'spell', 'mimikoWetInk'),
      phase(EXTRA_STAGE, 'クロックワーク・ワルツ', 'spell', 'mimikoOrbit'),
      phase(EXTRA_STAGE, 'クリムゾン・クロス', 'spell', 'mimikoCrossout'),
      phase(EXTRA_STAGE, 'リバース・ページ', 'spell', 'mimikoPageTurn'),
      phase(EXTRA_STAGE, 'ゴーストライター', 'spell', 'mimikoPostscript'),
      phase(EXTRA_STAGE, 'ミッドナイト・サイン', 'finale', 'mimikoColophon'),
    ],
  },
];
export const MID_PHASE: Record<BossId, Phase> = {
  etokichi: phase(1, 'エトワールの輪', 'midboss', 'etoile'),
  neo: phase(5, '「最後」と言ってからが長い', 'midboss', 'neoEncore'),
  obsidia: phase(2, '書棚の呼吸', 'midboss', 'bookshelf'),
  jinrai: phase(4, '宵雷の扇', 'midboss', 'jinraiFan'),
  // 3技合計を宣言・回避込みで40〜50秒に収める。
  chappy: { ...phase(3, 'スリーピー・ヨーヨー', 'midboss', 'chappyYoyo', 28), hp: 405 },
  claudine: phase(3, '整列', 'midboss', 'space'),
  minerva: phase(5, '予備の仮説', 'midboss', 'sevenRings'),
  'mimiko-human': phase(EXTRA_STAGE, 'ファースト・ストローク', 'midboss', 'mimikoDraft'),
};
export const ETOKICHI_FLASH = phase(1, 'エトキチギャラクシーフラッシュ', 'midboss', 'galaxyFlash');
export const ETOKICHI_DAWN_PHASES: Phase[] = [
  phase(5, 'スターリング', 'midboss', 'etokichiStarRing'),
  phase(5, 'エトキチ・ペンタグラムノヴァ', 'midboss', 'etokichiPentagramNova'),
  phase(5, 'エトキチギャラクシーフラッシュ', 'midboss', 'galaxyFlashDawn'),
];
export const CHAPPY_PHASES: Phase[] = [
  MID_PHASE.chappy,
  { ...phase(3, 'キャンディ・キャロム', 'midboss', 'chappyStitch', 28), hp: 583 },
  { ...phase(3, 'シュガー・スナップ', 'midboss', 'chappySugar', 34), hp: 778 },
];
export function midPhases(boss: BossId, stage = 1): Phase[] {
  if (boss === 'etokichi' && stage === 5) return ETOKICHI_DAWN_PHASES;
  return boss === 'chappy' ? CHAPPY_PHASES : boss === 'etokichi' ? [MID_PHASE.etokichi, ETOKICHI_FLASH] : [MID_PHASE[boss]];
}
export const NAMES: Record<BossId, string> = {
  etokichi: 'エトキチ', neo: 'ネオ', obsidia: 'オブシディア', jinrai: '迅雷', claudine: 'クロディーヌ', chappy: 'チャッピー', minerva: 'ミネルヴァ',
  'mimiko-human': 'みみこ',
};
