import { bossSpriteId, createBossMotion, isCasting, updateBossMotion } from './boss-motion';
import { drawChappyBullet } from './chappy-render';
import { drawBloomBackdrop, drawBloomBullet } from './claudine-render';
import { CREDITS_STAFF, CREDITS_STAFF_FRAMES, creditsFade, creditsScene } from './ending';
import { ENEMY_ROOMS, enemyPose } from './enemy-design';
import type { Bullet, Clone, Enemy, Game, Item } from './game';
import { BATTLE_COMMENT_FADE_FRAMES, BATTLE_COMMENT_REVEAL_FRAMES, PLAYER_NAMES, PLAYERS, SAKURA_GUST, SAKURA_PERIOD, SAKURA_SWIRL, SAKURA_WARNING } from './game';
import { drawIssen } from './jinrai-issen-render';
import { drawMinervaAura } from './minerva-aura-render';
import { notebookBomb, notebookBookmark, notebookFeather, notebookOwl, notebookPage, notebookStar } from './notebook-icons';
import { sugarCasting } from './patterns/chappy';
import { claudineScene, complementBoundary } from './patterns/claudine';
import { drawCourse } from './patterns/claudine-course';
import { BLOOM_CUTIN, bloomPose } from './patterns/claudine-finale';
import { drawRainbowBackdrop, drawRainbowBullets } from './patterns/claudine-rainbow';
import { GRID_COLUMNS, GRID_DIRECTIONS, GRID_NAMES, GRID_PERIOD, gridLayoutAt, gridPoint, gridRows, gridVelocity, RAIN_FONTS, RAIN_GLYPHS, WEATHER_NAMES, WEATHER_PERIOD, weatherAt } from './patterns/claudine-weather-grid';
import { HOP_SHOWN, jinraiCloneScene } from './patterns/jinrai-clone';
import { DASH_CHARGE, DASH_CUTIN, DASH_TRAIL_LIFE, issenScene } from './patterns/jinrai-issen';
import { KISS_CHARGE, KISS_FADE, KISS_ORIGIN, KISS_POSE_END, kissEdgeWarning, kissStep } from './patterns/jinrai-kiss';
import { THUNDER_FADE, THUNDER_HOLD, thunderGround, thunderPath, thunderScene } from './patterns/jinrai-thunder';
import { drawMimikoAttack } from './patterns/mimiko';
import { dawnPrayerStep, eyeX, PRAYER_CHARGE, PRAYER_FIRE, recallReturnWarning } from './patterns/minerva';
import { STAR_FLIGHT_TIME, STAR_TRAIL_WARNING } from './patterns/minerva-flight';
import { gravityScene } from './patterns/minerva-inquiry';
import { REPRISES, repriseFinalPause, repriseLocal, reprisePrepare, repriseSummonStart } from './patterns/minerva-reprise';
import { INTERVIEW_RING_WIDTH, type InterviewRing } from './patterns/minerva-ring';
import { minervaSoloSprite, summonOwl } from './patterns/minerva-summon';
import { bogs, enterScene, KEY_ROWS, keyPosition, VIM_PREPARE } from './patterns/neo';
import { encoreBogTime } from './patterns/neo-encore';
import { SWEEP_CHARGE, SWEEP_MOVE, SWEEP_PERIOD, SWEEP_SHOTS, sweepStep, sweepTarget, tags } from './patterns/obsidia';
import { GRAPH_FADE, GRAPH_LINE_WIDTH, graphEdgeState, graphNodeState } from './patterns/obsidia-graph';
import { FIELD, MAX_BOMBS, MAX_POWER } from './rules';
import { drawScenery } from './stage-scenery';
import { EXTRA_STAGE, NAMES, STAGES, STORY_STAGE_COUNT } from './stages';
import { EXTRA_RECORD, GAME_TITLE, INVITATION, RECORDS } from './story';
import { wrapBattleComment, wrapDialogue } from './text-layout';
import { drawUltimateCutin, ultimateCutin } from './ultimate-cutin';

const PALETTE = ['#a674ff', '#6ddaf5', '#fbd768', '#ff9dbe'];

export class Renderer {
  private readonly sprites = new Map<string, HTMLCanvasElement>();
  private readonly bossMotion = createBossMotion();
  private titleLayer?: HTMLCanvasElement;
  private sceneryLayer?: HTMLCanvasElement;
  private pixelRatio = 1;
  constructor(private readonly ctx: CanvasRenderingContext2D) {
    this.setPixelRatio(1);
  }

  setPixelRatio(pixelRatio: number): void {
    this.pixelRatio = pixelRatio;
    this.titleLayer = undefined;
    this.sceneryLayer = undefined;
    this.sprites.clear();
    for (const kind of ['orb', 'polka', 'needle', 'petal', 'star', 'heart', 'glyph', 'keycap']) for (let color = 0; color < (kind === 'petal' ? 6 : 4); color++) for (let variant = 0; variant < (kind === 'star' ? 16 : kind === 'glyph' ? 1 + RAIN_GLYPHS.length * RAIN_FONTS.length : 1); variant++) {
      const canvas = document.createElement('canvas'); canvas.width = Math.ceil(28 * pixelRatio); canvas.height = Math.ceil(28 * pixelRatio);
      const c = canvas.getContext('2d')!;
      c.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      c.imageSmoothingQuality = 'high';
      c.translate(14, 14);
      if (kind === 'star') c.rotate(variant * Math.PI / 8);
      const tint = color === 4 ? '#f6bfd5' : color === 5 ? '#d969a1' : PALETTE[color];
      c.shadowColor = tint; c.shadowBlur = 7;
      c.fillStyle = tint; c.strokeStyle = '#fff'; c.lineWidth = 1;
      if (kind === 'orb') { c.beginPath(); c.arc(0, 0, 4, 0, Math.PI * 2); c.fill(); c.stroke(); }
      if (kind === 'polka') {
        c.fillStyle = '#fff1cc'; c.strokeStyle = tint; c.lineWidth = 1.4;
        c.beginPath(); c.arc(0, 0, 5.5, 0, Math.PI * 2); c.fill(); c.stroke();
        c.shadowBlur = 0; c.fillStyle = '#242427';
        for (const [x, y, r] of [[-1.6, -1.6, 1.5], [2, 0.2, 1.25], [-0.8, 2.35, 1.1]]) {
          c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
        }
      }
      if (kind === 'needle') { c.beginPath(); c.ellipse(0, 0, 2.5, 7, 0, 0, Math.PI * 2); c.fill(); c.stroke(); }
      if (kind === 'petal') { c.rotate(Math.PI / 4); c.beginPath(); c.ellipse(0, 0, 4, 7, 0, 0, Math.PI * 2); c.fill(); }
      if (kind === 'star') { c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; const r = i % 2 ? 3 : 8; if (i === 0) c.moveTo(Math.cos(a) * r, Math.sin(a) * r); else c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); c.stroke(); }
      if (kind === 'heart') {
        c.beginPath(); c.moveTo(0, 6);
        c.bezierCurveTo(-11, -1, -6, -9, 0, -4);
        c.bezierCurveTo(6, -9, 11, -1, 0, 6);
        c.closePath(); c.fill(); c.stroke();
      }
      if (kind === 'glyph') {
        c.font = variant === 0 ? 'bold 13px serif' : RAIN_FONTS[(variant - 1) % RAIN_FONTS.length];
        c.textAlign = 'center'; c.textBaseline = 'middle';
        if (variant > 0) c.shadowBlur = 3;
        c.fillText(variant === 0 ? ['A', 'あ', '¶', '梟'][color] : RAIN_GLYPHS[Math.floor((variant - 1) / RAIN_FONTS.length)], 0, 0);
      }
      if (kind === 'keycap') { c.beginPath(); c.roundRect(-7, -6, 14, 12, 2); c.fill(); c.stroke(); c.fillStyle = '#261d42'; c.font = 'bold 8px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(['Z', 'X', '⌘', '↵'][color], 0, 0); }
      this.sprites.set(`${kind}-${color}-${variant}`, canvas);
    }
  }

  draw(game: Game): void {
    const c = this.ctx;
    c.fillStyle = '#080817'; c.fillRect(0, 0, 640, 480);
    if (game.media?.loading) {
      if (!game.media.failed && game.whiteAlpha > 0 && game.media.elapsedMs < 150) this.fade(game.whiteAlpha, '#fff');
      else this.drawMediaLoading(game);
      return;
    }
    if (game.scene === 'movie' || (game.scene === 'transition' && (game.transition === 'lastboss-out' || game.transition === 'jinrai-gift-out' || game.transition === 'minerva-finale-out'))) {
      c.fillStyle = '#000'; c.fillRect(0, 0, 640, 480);
      const video = game.movies.current;
      if (video && video.readyState >= 2) c.drawImage(video, 0, 60, 640, 360);
      this.fade(game.whiteAlpha, '#fff');
      return;
    }
    if (game.scene === 'title' || game.scene === 'difficulty' || game.scene === 'player' || game.scene === 'practice' || game.scene === 'option' || game.scene === 'help' || game.scene === 'notebook') {
      this.drawMenu(game);
      return;
    }
    if (game.scene === 'ending' || game.scene === 'credits') { this.drawEnding(game); return; }
    this.drawField(game);
    this.drawPanel(game);
    if (game.vimMovementActive) this.vimMovementHint(game);
    const ultimate = ultimateCutin(game.boss, game.phase?.pattern);
    if (ultimate && game.cutin > 0) drawUltimateCutin(c, game.images[`${game.boss}-ultimate`], game.cutin, ultimate, game.ultimateFrame);
    if (game.scene === 'letter' || (game.scene === 'pause' && game.resumeScene === 'letter')) this.drawLetter();
    if (game.scene === 'dialogue') this.drawDialogue(game);
    if (game.scene === 'pause') this.fade(game.whiteAlpha, '#fff');
    if (game.scene === 'clear' || game.scene === 'pause' || game.scene === 'gameover') this.drawOverlay(game);
    if (import.meta.env.DEV) { this.text(`FPS ${game.fps.toFixed(0)}`, 37, 456, 9, '#ccd4ee'); }
    if (game.scene !== 'pause') this.fade(game.whiteAlpha, '#fff');
  }

  private fade(alpha: number, color: string): void {
    if (alpha <= 0) return;
    const c = this.ctx;
    c.save(); c.globalAlpha = alpha; c.fillStyle = color; c.fillRect(0, 0, 640, 480); c.restore();
  }

  private drawMediaLoading(game: Game): void {
    const media = game.media!;
    const state = media.state!;
    const c = this.ctx;
    c.save();
    c.fillStyle = '#10162b'; c.fillRect(0, 0, 640, 480);
    if (media.failed) {
      c.strokeStyle = '#4a5266'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(84, 98); c.lineTo(556, 98); c.moveTo(84, 405); c.lineTo(556, 405); c.stroke();
      this.text('読み込みできませんでした', 320, 134, 25, '#f0dfb1', 'center');
      const failures = state.failures.slice(0, 3);
      failures.forEach((label, index) => { this.uiText(label, 320, 179 + index * 21, 12, '#c0c6d2', 'center'); });
      const labels = { retry: '読み込み直す', skip: '失敗した音声・映像を省略して続ける', title: 'タイトルへ戻る' };
      const entries = media.failureChoices.map(choice => labels[choice]);
      entries.forEach((label, index) => {
        const selected = index === media.menu;
        this.uiText(`${selected ? '▶  ' : '    '}${label}`, 320, 268 + index * 32, 14, selected ? '#ffe3a2' : '#9da5b9', 'center');
      });
      if (media.failureChoices.includes('title')) this.uiText('タイトルへ戻ると、このプレイの途中から再開できません', 320, 375, 11, '#9da5b9', 'center');
    } else {
      // 戦闘時計は待機中に止まるため、準備開始からの実時間で羽ばたかせる。
      const elapsed = media.elapsedMs;
      const pose = [0, 1, 2, 1][Math.floor(elapsed / 160) % 4];
      const owl = game.images[`minerva-owl-${pose}-sprite`];
      if (owl?.complete && owl.naturalWidth > 0) c.drawImage(owl, 276, 166 + Math.sin(elapsed / 420) * 3, 88, 88);
      c.fillStyle = '#252e44'; c.fillRect(196, 280, 248, 4);
      c.fillStyle = '#dec38b'; c.fillRect(196, 280, 248 * (state.total ? state.complete / state.total : 0), 4);
      this.uiText('Loading...', 320, 314, 14, '#dec38b', 'center');
    }
    if (media.failed) this.uiText('↑↓ 選択　Z 決定', 320, 432, 11, '#9da5b9', 'center');
    c.restore();
  }

  private text(value: string, x: number, y: number, size = 14, color = '#fff', align: CanvasTextAlign = 'left', shadowBlur = 4): void {
    const c = this.ctx;
    c.font = `${size}px "Hiragino Mincho ProN", "Yu Mincho", serif`;
    c.textAlign = align; c.textBaseline = 'middle';
    c.shadowColor = '#080714'; c.shadowBlur = shadowBlur;
    c.fillStyle = color; c.fillText(value, x, y);
    c.shadowBlur = 0;
  }

  private uiText(value: string, x: number, y: number, size = 12, color = '#e8e2d4', align: CanvasTextAlign = 'left', maxWidth?: number): void {
    const c = this.ctx;
    c.font = `${size}px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif`;
    if (maxWidth && c.measureText(value).width > maxWidth) {
      c.font = `${size * maxWidth / c.measureText(value).width}px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif`;
    }
    c.textAlign = align; c.textBaseline = 'middle'; c.fillStyle = color; c.fillText(value, x, y);
  }

  private card(x: number, y: number, w: number, h: number, fill: string, border: string): void {
    const c = this.ctx; c.fillStyle = fill; c.strokeStyle = border; c.lineWidth = 1;
    c.beginPath(); c.roundRect(x, y, w, h, 9); c.fill(); c.stroke();
  }

  private drawTitle(game: Game): void {
    const c = this.ctx;
    // 絵と題字は毎フレーム描くとフレームレートが半分に落ちるので、一度だけ描いて使い回す。
    if (!this.titleLayer) this.titleLayer = this.renderTitleLayer(game.images.title);
    if (this.titleLayer) c.drawImage(this.titleLayer, 0, 0, 640, 480);
    this.stars(game.frame, 640, 480, 0.16);

    const entries = ['はじめる', '練習', '音の設定', '遊び方', '冒険ノート'];
    entries.forEach((label, i) => {
      const y = 262 + i * 34; const selected = i === game.menu;
      if (selected) {
        const glow = c.createLinearGradient(44, 0, 250, 0);
        glow.addColorStop(0, 'rgba(234,211,154,0)'); glow.addColorStop(0.15, 'rgba(234,211,154,0.18)'); glow.addColorStop(1, 'rgba(234,211,154,0)');
        c.fillStyle = glow; c.fillRect(44, y - 13, 206, 26);
        const pulse = 0.75 + Math.sin(game.frame * 0.08) * 0.25;
        c.fillStyle = `rgba(246,232,198,${pulse})`;
        c.beginPath(); c.moveTo(56, y - 4); c.lineTo(60, y); c.lineTo(56, y + 4); c.lineTo(52, y); c.closePath(); c.fill();
      }
      this.text(label, 72, y, 17, selected ? '#f6e8c6' : 'rgba(196,198,218,0.62)');
    });
  }

  private renderTitleLayer(art: HTMLImageElement): HTMLCanvasElement | undefined {
    if (!art.complete || !art.naturalWidth) return undefined;
    const layer = document.createElement('canvas');
    layer.width = Math.ceil(640 * this.pixelRatio); layer.height = Math.ceil(480 * this.pixelRatio);
    const c = layer.getContext('2d')!;
    c.setTransform(layer.width / 640, 0, 0, layer.height / 480, 0, 0);
    c.imageSmoothingQuality = 'high';
    const scale = Math.max(640 / art.naturalWidth, 480 / art.naturalHeight);
    const w = art.naturalWidth * scale; const h = art.naturalHeight * scale;
    c.drawImage(art, (640 - w) / 2, (480 - h) / 2, w, h);
    // 題字とメニューの下だけ夜を深くする。
    const veil = c.createLinearGradient(0, 0, 380, 0);
    veil.addColorStop(0, 'rgba(5,8,22,0.82)'); veil.addColorStop(0.55, 'rgba(5,8,22,0.45)'); veil.addColorStop(1, 'rgba(5,8,22,0)');
    c.fillStyle = veil; c.fillRect(0, 0, 380, 480);

    c.font = '52px "Hiragino Mincho ProN", "Yu Mincho", serif';
    c.letterSpacing = '8px';
    c.textAlign = 'left'; c.textBaseline = 'middle';
    const gold = c.createLinearGradient(0, 86, 0, 138);
    gold.addColorStop(0, '#fff6dc'); gold.addColorStop(0.55, '#ead39a'); gold.addColorStop(1, '#b8945a');
    c.shadowColor = 'rgba(240,210,140,0.45)'; c.shadowBlur = 18;
    c.fillStyle = gold; c.fillText(GAME_TITLE, 50, 112);
    c.shadowBlur = 0;
    const rule = c.createLinearGradient(52, 0, 270, 0);
    rule.addColorStop(0, 'rgba(234,211,154,0.7)'); rule.addColorStop(1, 'rgba(234,211,154,0)');
    c.fillStyle = rule; c.fillRect(52, 150, 218, 1);
    return layer;
  }

  private image(game: Game, id: string, x: number, y: number, w: number, h: number, alpha = 1): void {
    const image = game.images[id];
    if (!image?.complete || !image.naturalWidth) return;
    const scale = Math.min(w / image.naturalWidth, h / image.naturalHeight);
    const drawW = image.naturalWidth * scale;
    const drawH = image.naturalHeight * scale;
    const c = this.ctx; c.save(); c.globalAlpha = alpha;
    c.drawImage(image, x + (w - drawW) / 2, y + h - drawH, drawW, drawH);
    c.restore();
  }

  private drawMenu(game: Game): void {
    const c = this.ctx;
    if (game.scene === 'title') {
      c.fillStyle = '#11192e'; c.fillRect(0, 0, 640, 480);
      this.drawTitle(game);
      return;
    }
    const background = c.createLinearGradient(0, 0, 640, 480);
    background.addColorStop(0, '#101535'); background.addColorStop(0.55, '#292244'); background.addColorStop(1, '#533b57');
    c.fillStyle = background; c.fillRect(0, 0, 640, 480);
    this.stars(game.frame, 640, 480, 0.45);
    for (let i = 0; i < 6; i++) {
      c.strokeStyle = `rgba(225,206,255,${0.045 + i * 0.012})`;
      c.beginPath(); c.arc(320, 440, 80 + i * 38 + Math.sin(game.frame * 0.01) * 4, 0, Math.PI * 2); c.stroke();
    }
    if (game.scene === 'notebook') { this.drawNotebook(game); return; }
    if (game.scene === 'difficulty') { this.text('難易度を選択', 320, 86, 30, '#fff2d6', 'center'); this.menuEntries(['Easy', 'Normal', 'Hard', 'Lunatic'], game.menu, 158); }
    if (game.scene === 'player') {
      this.text('自機を選択', 320, 65, 30, '#fff2d6', 'center');
      for (let i = 0; i < PLAYERS.length; i++) {
        const x = 320 + (i - (PLAYERS.length - 1) / 2) * 166 - 58;
        c.fillStyle = i === game.menu ? '#c3a5ff55' : '#aaaacc22'; c.fillRect(x - 7, 128, 130, 202);
        this.image(game, `${PLAYERS[i]}-face`, x, 135, 116, 116, i === game.menu ? 1 : 0.58);
        this.text(PLAYER_NAMES[PLAYERS[i]], x + 57, 286, 18, i === game.menu ? '#fff5d8' : '#aba6bd', 'center');
      }
      this.text('追尾する羽 / 書いて残す七重の頁', 320, 381, 14, '#e7daf8', 'center');
    }
    if (game.scene === 'practice') { this.text('Practice', 320, 80, 30, '#fff2d6', 'center'); this.menuEntries(STAGES.slice(0, game.unlockedStages).map((s, i) => `Stage ${i + 1}  ${s.title}`), game.menu, 160, 18); }
    if (game.scene === 'option') {
      this.text('Option', 320, 98, 30, '#fff2d6', 'center');
      this.text(`${game.menu === 0 ? '◆ ' : '   '}効果音   ◀  ${game.optionVolume}%  ▶`, 320, 212, 20, game.menu === 0 ? '#fff' : '#aaa9c1', 'center');
      this.text(`${game.menu === 1 ? '◆ ' : '   '}BGM      ◀  ${game.optionBgmVolume}%  ▶`, 320, 266, 20, game.menu === 1 ? '#fff' : '#aaa9c1', 'center');
    }
    if (game.scene === 'help') {
      this.text('操作説明', 320, 66, 30, '#fff2d6', 'center');
      ['矢印キー  移動', 'Shift  低速移動・当たり判定表示', 'Z  ショット / 決定 / 会話送り', 'X  ボム / 戻る', 'Esc  ポーズ', 'Ctrl  会話早送り', '上部へ移動するとアイテムを自動回収'].forEach((line, i) => { this.text(line, 320, 145 + i * 36, 17, '#eee9f4', 'center'); });
    }
    this.text('Z 決定   X 戻る', 320, 448, 11, '#aaa4c7', 'center');
  }

  private menuEntries(entries: string[], selected: number, y: number, size = 22): void {
    entries.forEach((entry, i) => {
      if (selected === i) this.text('◆', 211, y + i * 42, 13, '#f4d696');
      this.text(entry, 320, y + i * 42, size, selected === i ? '#fff4d8' : '#aaa9c1', 'center');
    });
  }

  private drawNotebook(game: Game): void {
    this.text('みみこの冒険ノート', 320, 55, 28, '#f4e5c3', 'center');
    this.uiText(`集めた記録 ${game.collectedRecords.length} / 5 頁`, 320, 91, 12, '#b9cfc1', 'center');
    RECORDS.forEach((record, i) => {
      const selected = game.menu === i;
      const found = game.collectedRecords.includes(i + 1);
      const y = 135 + i * 53;
      this.card(29, y, 147, 42, selected ? '#dacfb0' : '#172337', selected ? '#dacfb0' : '#44504c');
      this.uiText(`${i + 1}階  ${['門', '書庫', '回廊', '夜桜', '天文台'][i]}`, 41, y + 14, 12, selected ? '#24332f' : '#e2decc');
      this.uiText(found ? record.title : 'まだ書かれていない頁', 41, y + 31, 9, selected ? '#526257' : '#899ca5', 'left', 123);
    });
    this.card(190, 135, 420, 254, '#ded6be', '#e8dcba');
    const record = RECORDS[game.menu];
    const found = game.collectedRecords.includes(game.menu + 1);
    this.uiText(found ? record.title : `${game.menu + 1}階：まだ見ぬ記録`, 211, 166, 18, '#354b42', 'left', 378);
    const c = this.ctx;
    c.strokeStyle = '#8caa9855';
    for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(212, 231 + i * 31); c.lineTo(587, 231 + i * 31); c.stroke(); }
    const lines = found ? record.lines : ['この階をクリアすると、記録が残ります。', '頁の続きは、あなたの手で確かめて。'];
    lines.forEach((line, i) => { this.uiText(line, 212, 219 + i * 31, 14, '#35453f', 'left', 375); });
    this.uiText('書いて残さないと、なかったことになるの。', 212, 365, 11, '#6b7668');
    this.uiText('↑ ↓ 頁を選択   Z / X タイトルへ', 320, 445, 11, '#c3caba', 'center');
  }

  private enemy(game: Game, enemy: Enemy): void {
    const image = game.images[`enemy-${ENEMY_ROOMS[game.stage - 1]}`];
    if (!image?.complete || !image.naturalWidth) { this.owl(enemy, game.frame); return; }
    const pose = enemyPose(enemy, game.stage, game.px, game.py);
    const cell = image.naturalWidth / 3;
    const c = this.ctx;
    c.save(); c.translate(enemy.x, enemy.y + Math.sin(enemy.age * 0.08) * 1.5);
    c.rotate(pose === 2 ? Math.sin(enemy.hitFrames * 0.9) * 0.1 : Math.sin(enemy.age * 0.035) * 0.035);
    const size = enemy.kind === 'ring' ? 47 : 39;
    if (pose === 1) {
      const glow = c.createRadialGradient(0, 0, 2, 0, 0, size * 0.6);
      glow.addColorStop(0, '#f9df9b45'); glow.addColorStop(1, '#f9df9b00');
      c.fillStyle = glow; c.fillRect(-size, -size, size * 2, size * 2);
    }
    c.drawImage(image, pose * cell, 0, cell, image.naturalHeight, -size / 2, -size / 2, size, size);
    c.restore();
  }

  private stars(frame: number, width: number, height: number, alpha: number): void {
    const c = this.ctx;
    c.fillStyle = `rgba(244,233,255,${alpha})`;
    for (let i = 0; i < 75; i++) {
      const x = (i * 191 + i * i * 17) % width;
      const y = (i * 127 + Math.floor(frame * (i % 3 + 1) * 0.35)) % height;
      c.fillRect(x, y, i % 8 === 0 ? 2 : 1, i % 8 === 0 ? 2 : 1);
    }
  }

  private drawField(game: Game): void {
    const c = this.ctx;
    const stage = STAGES[game.stage - 1];
    c.save(); c.translate(FIELD.x, FIELD.y);
    c.beginPath(); c.rect(0, 0, FIELD.w, FIELD.h); c.clip();
    drawScenery(c, game);
    const beforeTalk = game.scene === 'dialogue' && (game.afterDialogue === 'boss' || game.afterDialogue === 'mid');
    if (game.boss && !game.phase && (game.postBoss || game.scene === 'arrival' || beforeTalk || game.scene === 'gift' || (game.scene === 'pause' && (game.resumeScene === 'arrival' || game.resumeScene === 'gift')))) {
      const [x, y] = game.bossXY;
      const departing = game.scene === 'departure' || (game.scene === 'pause' && game.resumeScene === 'departure');
      const alpha = departing ? Math.max(0, 1 - game.departureFrame / 60) : 1;
      if (departing) { c.shadowColor = '#fff0bc'; c.shadowBlur = 24; }
      const sprite = this.minervaDefeatFade(game) ? minervaSoloSprite('idle', 0, game.phaseFrame) : game.boss;
      this.fieldCharacter(game, this.readySprite(game, sprite), x, y, 64, 0, alpha);
      c.shadowBlur = 0;
    }
    if (game.phase?.spell && !game.phaseIntro) {
      c.fillStyle = '#06031977'; c.fillRect(0, 0, FIELD.w, FIELD.h);
      this.magic(192, 80, game.frame, stage.colors[2], 130, 0.25);
    }
    if (!game.phaseIntro) { drawBloomBackdrop(c, game); drawCourse(c, game); drawRainbowBackdrop(c, game); drawMinervaAura(c, game); this.minervaEcho(game); }
    // 技の背景へ通常の床を重ね、内部でglobalAlphaを変える描画もまとめてフェードする。
    if (!game.phaseIntro && game.phaseBackgroundAlpha < 1) {
      if (!this.sceneryLayer) {
        this.sceneryLayer = document.createElement('canvas');
        this.sceneryLayer.width = Math.ceil(FIELD.w * this.pixelRatio);
        this.sceneryLayer.height = Math.ceil(FIELD.h * this.pixelRatio);
      }
      const scenery = this.sceneryLayer.getContext('2d')!;
      scenery.setTransform(this.pixelRatio, 0, 0, this.pixelRatio, 0, 0);
      drawScenery(scenery, game);
      c.save(); c.globalAlpha = 1 - game.phaseBackgroundAlpha;
      c.drawImage(this.sceneryLayer, 0, 0, FIELD.w, FIELD.h); c.restore();
    }
    if (game.phaseIntro && game.boss) {
      const [x, y] = game.bossXY;
      this.fieldCharacter(game, this.readySprite(game, bossSpriteId(game.boss, 'idle', game.frame)), x, y + Math.sin(game.frame * 0.045) * 2, 64, 0);
    } else if (game.phase && game.boss) {
      const thunder = thunderScene(game);
      const attack = game.attackContext();
      const clones = attack.phase?.pattern === 'jinraiClone' && (attack === game || attack.phaseFrame >= 105) ? jinraiCloneScene(attack.phaseFrame, attack.phase.duration) : undefined;
      const [x, y] = game.bossXY;
      const dash = issenScene(game);
      const seal = !!dash?.charging;
      const bossOpacity = dash?.opacity ?? 1;
      if (dash?.charging) this.jinraiCharge(x, y, dash.progress * DASH_CHARGE);
      const prayer = game.phase.pattern === 'owlDawn' ? dawnPrayerStep(game.phaseFrame, game.minervaReprise) : -1;
      const praying = prayer >= 0 && prayer < PRAYER_CHARGE;
      const channeling = prayer >= 0 && prayer < PRAYER_CHARGE + PRAYER_FIRE;
      // 再演は元技の時計と難易度を使い、溜めを本体の祈りへ合わせる。
      const sweepLevel = ['easy', 'normal', 'hard', 'lunatic'].indexOf(attack.difficulty);
      const sweep = attack.phase?.pattern === 'sweep' ? sweepStep(attack.phaseFrame, sweepLevel) : -1;
      const sweepCharging = sweep >= SWEEP_MOVE && sweep < SWEEP_MOVE + SWEEP_CHARGE[sweepLevel];
      if (sweepCharging) {
        const progress = (sweep - SWEEP_MOVE) / SWEEP_CHARGE[sweepLevel];
        const aura = c.createRadialGradient(x, y, 5, x, y, 75);
        aura.addColorStop(0, '#e6c4ff88'); aura.addColorStop(1, '#b976ff00');
        c.fillStyle = aura; c.beginPath(); c.arc(x, y, 75, 0, Math.PI * 2); c.fill();
        for (let i = 0; i < 3; i++) this.magic(x, y, game.frame * (i % 2 ? -1 : 1), '#e9d2ff', 68 - progress * 35 + i * 9, 0.25 + progress * 0.3);
      }
      if (channeling) {
        c.save();
        const progress = praying ? prayer / PRAYER_CHARGE : 1;
        const intensity = praying ? 0.6 + progress * 0.4 : 0.85;
        c.globalAlpha = intensity;
        const aura = c.createRadialGradient(x, y, 12, x, y, 108);
        aura.addColorStop(0, '#fffad9d0'); aura.addColorStop(0.35, '#fff5bd88');
        aura.addColorStop(0.7, '#fff0a838'); aura.addColorStop(1, '#fff5bd00');
        c.fillStyle = aura; c.beginPath(); c.arc(x, y, 108, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#fff5bd'; c.shadowColor = '#ffdb72'; c.shadowBlur = 14;
        c.lineWidth = praying ? 3 + progress * 3 : 2;
        for (let i = 0; i < 2; i++) {
          const radius = 48 + i * 20 - progress * 9;
          c.globalAlpha = intensity * (praying ? 0.4 : 0.2);
          c.beginPath(); c.ellipse(x, y + 8, radius, radius * 0.6, i * Math.PI / 2 + game.frame * 0.012, 0, Math.PI * 2); c.stroke();
        }
        c.shadowBlur = 0; c.globalAlpha = intensity;
        for (let i = 0; i < 3; i++) this.magic(x, y, game.frame * (i % 2 ? -0.7 : 0.7), '#fff4bd', 44 + (game.frame * 0.3 + i * 18) % 54, intensity * 0.35);
        c.fillStyle = '#fffce3';
        for (let i = 0; i < 12; i++) {
          const angle = i * Math.PI / 6 + game.frame * 0.009;
          const radius = 58 + Math.sin(game.frame * 0.035 + i) * 8;
          c.beginPath(); c.arc(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, 1.6, 0, Math.PI * 2); c.fill();
        }
        c.restore();
      }
      if (!seal && !clones) this.magic(x, y, game.frame, stage.colors[2], 38, 0.7 * bossOpacity);
      if (clones) {
        const scene = clones;
        const performingNinpo = scene.charging || scene.splitting;
        const casting = !!game.galaxyFlash || isCasting(game.phase.kind, game.phaseFrame, game.bossCastFrame);
        // 跳ぶ分身は元の場所に煙を残し、跳び先へ向けて残像を並べる。
        for (const trail of scene.trails) {
          if (trail.age < 24) this.ninjaSmoke(trail.fromX, trail.fromY, trail.age);
          const trailPose = trail.toX < trail.fromX ? 'left' : 'right';
          const sprite = this.readySprite(game, game.boss === 'minerva' ? minervaSoloSprite(trailPose, game.frame) : bossSpriteId(game.boss, trailPose, game.frame));
          for (let i = 1; i <= 3; i++) {
            if (trail.age < i * 2) continue;
            const p = i / 4;
            const fade = (1 - trail.age / HOP_SHOWN) * (0.2 + p * 0.25);
            this.fieldCharacter(game, sprite, trail.fromX + (trail.toX - trail.fromX) * p, trail.fromY + (trail.toY - trail.fromY) * p, 64, 0, fade);
          }
        }
        for (const [index, body] of scene.bodies.entries()) {
          if (body.opacity <= 0) continue;
          c.save(); c.globalAlpha = body.opacity;
          if (scene.charging && game.boss === 'minerva') {
            const radius = 60 - scene.chargeProgress * 25;
            c.shadowColor = '#e8c7ff'; c.shadowBlur = 10 + scene.chargeProgress * 18;
            this.magic(body.x, body.y, -game.frame * 0.6, '#e8c7ff', radius, 0.5);
            this.magic(body.x, body.y, game.frame, '#fff4bd', 30 + scene.chargeProgress * 10, 0.6);
          }
          const breathing = scene.charging ? 1 + Math.sin(game.frame * 0.09) * 0.025 : 1;
          const clonePose = casting && scene.firing[index] ? 'cast' : 'idle';
          const cloneSprite = game.boss === 'minerva' ? minervaSoloSprite(performingNinpo ? 'prayer' : clonePose, game.frame + index * 7) : performingNinpo ? 'jinrai-seal' : this.readySprite(game, bossSpriteId(game.boss, clonePose, game.frame + index * 7));
          this.fieldCharacter(game, this.readySprite(game, cloneSprite), body.x, body.y + (performingNinpo ? 0 : Math.sin(game.frame * 0.045) * 2), 64 * breathing, 0, body.opacity);
          if (!performingNinpo || game.boss === 'minerva') this.magic(body.x, body.y, game.frame, '#ffdc84', 25, 0.4 * body.opacity);
          c.restore();
        }
      } else {
        const bloom = bloomPose(game);
        const kiss = game.phase.pattern === 'jinraiKiss' ? kissStep(game.phaseFrame - 105, game.difficulty) : -1;
        const kissing = kiss >= 0 && kiss < KISS_POSE_END;
        const tilt = bloom ? bloom.tilt : channeling || seal || thunder?.charging || sweepCharging || kissing ? 0 : dash?.moving ? -dash.direction * 0.18 : Math.cos(game.phaseFrame * 0.012) * 0.045;
        const motionPose = updateBossMotion(this.bossMotion, `${game.boss}:${game.phase.name}`, game.frame, x);
        const pose = dash?.moving || dash?.hopping ? dash.direction > 0 ? 'right' : 'left' : motionPose;
        const solo = game.boss === 'minerva' && game.phase.pattern === 'owlDawn';
        const finalPause = solo && repriseFinalPause(game.minervaReprise);
        const summoning = solo && game.minervaReprise && !game.minervaReprise.prayer && repriseLocal(game.phaseFrame, game.minervaReprise) < reprisePrepare(game.minervaReprise);
        const casting = !finalPause && (!!summoning || !!game.galaxyFlash || sugarCasting(game) || isCasting(game.phase.kind, game.phaseFrame, game.bossCastFrame));
        const spriteId = bloom ? bloom.sprite : kissing ? 'jinrai-kiss' : bossSpriteId(game.boss, casting && !dash?.moving ? 'cast' : pose, game.frame);
        const bossSprite = this.readySprite(game, spriteId);
        c.save();
        const bossSize = bloom ? bloom.size : 64;
        const soloSprite = minervaSoloSprite(finalPause ? 'idle' : channeling || sweepCharging ? 'prayer' : casting ? 'cast' : pose, game.frame, game.phaseFrame);
        if (game.phase.pattern === 'jinraiDash') this.jinraiDashTrail(game);
        this.fieldCharacter(game, solo ? this.readySprite(game, soloSprite) : channeling ? 'minerva-prayer' : seal || thunder?.charging ? 'jinrai-seal' : sweepCharging ? 'obsidia-sweep' : bossSprite, x, y + (finalPause || dash || channeling || seal || thunder?.charging || sweepCharging || kissing || bloom ? 0 : Math.sin(game.frame * 0.045) * 2), bossSize, finalPause ? 0 : tilt, bossOpacity);
        if (bloom && bloom.closed > 0) {
          // 閉眼差分は目の部分だけ重ね、元絵の身体と手・髪の輪郭は動かさない。
          c.save(); c.beginPath();
          c.ellipse(x - 7, y - 21, 4.5, 2.5, -0.16, 0, Math.PI * 2);
          c.ellipse(x + 3, y - 23, 4.7, 2.5, -0.16, 0, Math.PI * 2);
          c.clip();
          this.fieldCharacter(game, this.readySprite(game, 'claudine-bloom-closed'), x, y - 1.5, bossSize, 0, bloom.closed);
          c.restore();
        }
        if (dash && (dash.moving || dash.charging && dash.progress > 0.5)) {
          this.jinraiLightningAura(x, y, tilt, game.frame, bossOpacity, dash.moving ? dash.direction : 0);
        }
        c.restore();
      }
    }
    if (game.phase && game.boss) {
      c.fillStyle = '#140c27aa'; c.fillRect(15, 6, 350, 13);
      c.fillStyle = '#e4aeea'; c.fillRect(17, 8, 346 * Math.max(0, game.phaseHp / game.phaseMaxHp), 9);
      this.text(NAMES[game.boss], 18, 29, 12, '#f9ebff');
      this.text('★'.repeat(game.remainingSpells), 330, 29, 12, '#ffe1a7', 'right');
      this.text(Number.isFinite(game.phase.duration) ? `${Math.ceil((game.phase.duration * 60 - game.phaseFrame) / 60)}` : '∞', 367, 29, 14, '#fff', 'right');
    }
    if (!game.phaseIntro) this.repriseCutin(game);
    game.enemies.forEach((enemy) => { this.enemy(game, enemy); });
    game.clones.forEach((clone) => { this.clone(clone, game.frame); });
    game.items.forEach((item) => { this.item(game, item); });
    const attack = game.attackContext();
    if (!game.phaseIntro) {
      this.jinraiSpellTelegraphs(attack);
      if (game.phase?.pattern !== 'owlDawn' || !repriseFinalPause(game.minervaReprise)) this.stageTelegraphs(attack);
      this.galaxyFlash(game);
      this.minervaTelegraphs(game);
      this.minervaSummon(game);
      this.obsidiaGraph(game);
      drawMimikoAttack(c, game);
    }
    drawRainbowBullets(c, game);
    game.bullets.forEach((b) => {
      if (b.motion === 'mimikoEcho' && b.delay > 0) return;
      if (b.motion !== 'rainbowVeil' && !drawBloomBullet(c, game, b)) this.bullet(b);
    });
    for (const ring of game.interviewRings) this.interviewRing(ring);
    game.shots.forEach((shot) => {
      c.save(); c.translate(shot.x, shot.y); c.rotate(Math.atan2(shot.vx, -shot.vy));
      c.fillStyle = game.awakened ? '#ffe7a1' : '#a9f7ff'; c.shadowColor = c.fillStyle; c.shadowBlur = 6;
      c.fillRect(-shot.radius, -6, shot.radius * 2, 12); c.restore();
    });
    game.particles.forEach((p) => { c.globalAlpha = 1 - p.age / p.life; c.fillStyle = p.color; c.fillRect(p.x, p.y, p.size, p.size); c.globalAlpha = 1; });
    this.player(game);
    const thunder = thunderScene(game);
    if (thunder) {
      this.focusMarker(game);
      c.fillStyle = `rgba(2,4,16,${thunder.darkness})`; c.fillRect(0, 0, FIELD.w, FIELD.h);
      if (thunder.flash > 0) { c.fillStyle = `rgba(241,245,255,${thunder.flash})`; c.fillRect(0, 0, FIELD.w, FIELD.h); }
    }
    this.jinraiThunderbolts(game);
    if (game.bombFrames > 0) this.bombEffect(game);
    if (game.cutin > 0 && game.boss && !ultimateCutin(game.boss, game.phase?.pattern)) this.cutin(game);
    if ((game.phaseIntro || game.minervaReprise?.finale?.stage === 'speech') && game.battleComment && game.battleCommentFrames > 0 && (game.scene === 'stage' || (game.scene === 'pause' && game.resumeScene === 'stage'))) this.battleComment(game);
    if (game.phase?.spell && !game.phaseIntro && game.cutin <= 20 && !(game.phase.pattern === 'jinraiDash' && game.phaseFrame < DASH_CUTIN) && !(game.phase.pattern === 'final' && game.phaseFrame < BLOOM_CUTIN)) {
      c.save();
      // 頭上を召喚の舞台に使う終符では、技名を読ませた後に帯を退ける。
      if (game.phase.pattern === 'owlDawn') c.globalAlpha = Math.max(0, Math.min(1, (150 - game.phaseFrame) / 45));
      const progress = Math.min(1, game.phaseFrame / 60);
      const eased = 1 - (1 - progress) ** 3;
      const y = 43 + (260 - 43) * (1 - eased);
      const failed = game.hitDuringSpell || game.bombUsed || game.pendingHit >= 0;
      // しおりや時計の針が上端まで通るので、EXTRAは攻撃開始時に帯を畳む。
      if (game.boss === 'claudine' && game.phase.pattern === 'final' || game.boss === 'mimiko-human' && game.phaseFrame >= 105) {
        this.text(game.phase.name, 18, 39, 10, '#fff2dd');
        this.text(failed ? 'Failed' : `BONUS  ${game.spellBonus.toLocaleString()}`, 373, 39, 9, failed ? '#ff9da8' : '#ffe0aa', 'right');
      } else {
        c.fillStyle = '#160e30e8'; c.fillRect(84, y, 300, 44);
        c.strokeStyle = '#d5ace680'; c.strokeRect(84.5, y + 0.5, 299, 43);
        this.text(game.phase.name, 373, y + 15, 13, '#fff2dd', 'right');
        this.text(failed ? 'Failed' : `BONUS  ${game.spellBonus.toLocaleString()}`, 373, y + 34, 11, failed ? '#ff9da8' : '#ffe0aa', 'right');
      }
      c.restore();
    }
    if (game.messageFrames > 0) {
      c.globalAlpha = Math.min(1, game.messageFrames / 30);
      this.text(game.message, 192, 205, game.message.length > 28 ? 15 : 21, '#fff5cd', 'center');
      c.globalAlpha = 1;
    }
    if (game.flash > 0) { c.fillStyle = `rgba(255,255,255,${game.flash / 50})`; c.fillRect(0, 0, FIELD.w, FIELD.h); }
    if (!thunder) this.focusMarker(game);
    if (game.stageIntroFrame < 180) this.stageIntro(game);
    c.restore();
    c.strokeStyle = '#b5a8d4'; c.lineWidth = 2; c.strokeRect(FIELD.x, FIELD.y, FIELD.w, FIELD.h);
  }

  private obsidiaGraph(game: Game): void {
    if (game.graphNodes.length === 0) return;
    const c = this.ctx;
    c.save(); c.lineCap = 'round';
    for (const edge of game.graphEdges) {
      const state = graphEdgeState(edge);
      const fade = Math.max(0, Math.min(1, (edge.from.fadeAt + GRAPH_FADE - edge.from.age) / GRAPH_FADE, (edge.to.fadeAt + GRAPH_FADE - edge.to.age) / GRAPH_FADE));
      c.globalAlpha = state === 'fading' ? fade * 0.25 : state === 'warning' ? 0.7 : 0.9;
      c.strokeStyle = state === 'active' ? '#b6b4ef' : state === 'warning' ? '#f1d3a1' : '#8982b0';
      c.lineWidth = state === 'active' ? GRAPH_LINE_WIDTH : 1;
      c.setLineDash(state === 'active' ? [] : [3, 5]);
      c.beginPath(); c.moveTo(edge.from.x, edge.from.y); c.lineTo(edge.to.x, edge.to.y); c.stroke();
      if (state === 'warning') {
        const progress = Math.min(1, edge.to.age / edge.to.warning);
        c.globalAlpha = 0.9; c.fillStyle = '#fff0cf';
        c.beginPath(); c.arc(edge.from.x + (edge.to.x - edge.from.x) * progress, edge.from.y + (edge.to.y - edge.from.y) * progress, 2, 0, Math.PI * 2); c.fill();
      }
    }
    c.setLineDash([]);
    for (const node of game.graphNodes) {
      const state = graphNodeState(node);
      const fade = Math.max(0, Math.min(1, (node.fadeAt + GRAPH_FADE - node.age) / GRAPH_FADE));
      c.globalAlpha = state === 'fading' ? fade * 0.3 : state === 'warning' ? 0.8 : 1;
      const color = ['#c3b1fa', '#a8d6ef', '#d4caee'][node.color];
      c.fillStyle = state === 'active' ? color : '#17152d';
      c.strokeStyle = state === 'warning' ? '#f1d3a1' : color; c.lineWidth = 1;
      c.beginPath(); c.arc(node.x, node.y, node.radius, 0, Math.PI * 2); c.fill(); c.stroke();
      if (state === 'warning') {
        c.beginPath(); c.arc(node.x, node.y, node.radius + 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, node.age / node.warning)); c.stroke();
      }
      if (node.label && state !== 'fading') this.text(node.label, node.x + node.radius + 6, node.y + 3, 9, state === 'warning' ? '#e3cba4' : '#c4bedc');
    }
    c.restore();
  }

  private galaxyFlash(game: Game): void {
    const beam = game.galaxyFlash;
    if (!beam) return;
    const c = this.ctx;
    const charging = beam.age <= beam.warning;
    const progress = Math.min(1, beam.age / beam.warning);
    const half = beam.width / 2;
    c.save(); c.translate(beam.x, beam.y); c.rotate(beam.angle);
    if (charging) {
      c.fillStyle = '#a98bff16'; c.fillRect(0, -half, 580, beam.width);
      c.strokeStyle = '#bda7ff'; c.globalAlpha = 0.45 + progress * 0.45; c.lineWidth = 1;
      for (const side of [-1, 1]) { c.beginPath(); c.moveTo(0, side * half); c.lineTo(580, side * half); c.stroke(); }
      c.setLineDash([6, 9]); c.beginPath(); c.moveTo(0, 0); c.lineTo(580, 0); c.stroke(); c.setLineDash([]);
    } else {
      c.globalAlpha = 0.9 + Math.sin((beam.age - beam.warning) * 0.3) * 0.1;
      c.shadowColor = '#9b65ff'; c.shadowBlur = 18;
      c.fillStyle = '#250c48'; c.fillRect(0, -half, 580, beam.width);
      c.fillStyle = '#9160ef'; c.fillRect(0, -half, 580, beam.width);
      c.shadowBlur = 0;
      c.fillStyle = '#66d9f2'; c.fillRect(0, -half * 0.64, 580, beam.width * 0.64);
      c.fillStyle = '#fcf5ff'; c.fillRect(0, -half * 0.18, 580, beam.width * 0.18);
      for (let i = 0; i < 24; i++) {
        const sx = (i * 71 + beam.age * 8) % 580;
        const sy = Math.sin(i * 3.1 + beam.age * 0.12) * half * 0.8;
        c.fillStyle = i % 2 ? '#fff0fa' : '#f79cd9'; c.fillRect(sx, sy, 9 + i % 3 * 4, 1.5);
      }
    }
    c.globalAlpha = 0.9; c.strokeStyle = '#84e7ff'; c.lineWidth = 2;
    c.beginPath(); c.ellipse(0, 0, 18, 30 + progress * 10, game.frame * 0.025, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = '#e5a3ff'; c.beginPath(); c.ellipse(0, 0, 24, 43, -game.frame * 0.018, 0, Math.PI * 2); c.stroke();
    c.fillStyle = '#fff5ff'; c.shadowColor = '#a77cff'; c.shadowBlur = 16;
    c.beginPath(); c.arc(0, 0, charging ? 4 + progress * 9 : 15, 0, Math.PI * 2); c.fill();
    if (charging) for (let i = 0; i < 15; i++) {
      const a = i * Math.PI * 2 / 15 + beam.age * 0.04;
      const r = 80 * (1 - progress) + 17 + i % 3 * 4;
      c.fillRect(Math.cos(a) * r, Math.sin(a) * r * 0.7, 2, 2);
    }
    c.restore();
  }

  private magic(x: number, y: number, frame: number, color: string, radius: number, alpha: number): void {
    const c = this.ctx; c.save(); c.translate(x, y); c.rotate(frame * 0.006); c.globalAlpha = alpha; c.strokeStyle = color; c.lineWidth = 1.5;
    for (const r of [radius, radius * 0.7, radius * 0.45]) { c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.stroke(); }
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; c.beginPath(); c.moveTo(Math.cos(a) * radius * 0.4, Math.sin(a) * radius * 0.4); c.lineTo(Math.cos(a + Math.PI / 3) * radius, Math.sin(a + Math.PI / 3) * radius); c.stroke(); }
    c.restore();
  }

  private jinraiSpellTelegraphs(game: Game): void {
    const pattern = game.phase?.pattern;
    if (!pattern?.startsWith('jinrai') || game.phase?.kind === 'normal') return;
    const c = this.ctx;
    const t = game.phaseFrame - 105;
    if (pattern === 'jinraiSakura' && t >= SAKURA_PERIOD) {
      const level = ['easy', 'normal', 'hard', 'lunatic'].indexOf(game.difficulty);
      const windFrame = (t - SAKURA_PERIOD) % SAKURA_PERIOD;
      const warning = SAKURA_WARNING[level];
      const direction = game.jinraiWindDirection;
      if (windFrame < warning) {
        const progress = windFrame / warning;
        c.save(); c.strokeStyle = '#ffe5f080'; c.lineWidth = 1.5;
        for (let i = 0; i < 7; i++) {
          const head = direction > 0 ? -75 + progress * (FIELD.w + 150) + i * 11 : FIELD.w + 75 - progress * (FIELD.w + 150) - i * 11;
          const y = 55 + i * 53;
          c.beginPath(); c.moveTo(head - direction * 75, y + Math.sin(i * 2.4) * 5);
          c.lineTo(head, y); c.stroke();
        }
        c.restore();
      } else if (windFrame < warning + SAKURA_GUST) {
        c.save(); c.strokeStyle = '#ffe8f144'; c.lineWidth = 1;
        for (let i = 0; i < 6; i++) {
          const x = (windFrame * 7 + i * 83) % (FIELD.w + 100) - 50;
          const y = 44 + i * 70;
          c.beginPath(); c.moveTo(x - direction * 55, y); c.lineTo(x, y - 4); c.stroke();
        }
        c.restore();
      } else if (windFrame < warning + SAKURA_GUST + SAKURA_SWIRL) {
        c.save(); c.strokeStyle = '#ffc6dd88'; c.lineWidth = 1;
        const x = direction > 0 ? FIELD.w - 44 : 44;
        for (let i = 0; i < 3; i++) {
          c.beginPath(); c.arc(x, 140 + i * 105, 16 + i * 3, windFrame * 0.15, windFrame * 0.15 + Math.PI * 1.4); c.stroke();
        }
        c.restore();
      }
    }
    if (pattern === 'jinraiKiss' && t >= 0) {
      const step = kissStep(t, game.difficulty);
      if (step < KISS_CHARGE) {
        const [x, y] = game.bossXY;
        const sprite = this.sprites.get('heart-3-0');
        const size = 14 + step / KISS_CHARGE * 14;
        c.save(); c.globalAlpha = 0.35 + step / KISS_CHARGE * 0.65;
        if (sprite) c.drawImage(sprite, x + KISS_ORIGIN[0] - size / 2, y + KISS_ORIGIN[1] - size / 2, size, size);
        c.restore();
      }
    }
    if (pattern === 'jinraiDash') drawIssen(c, game);
    for (const laser of game.jinraiLasers) {
      const warning = laser.age <= laser.warning;
      c.strokeStyle = warning ? '#ffd9f4aa' : '#ff87cbe8';
      c.lineWidth = warning ? 1.5 : 13;
      c.shadowColor = '#ff83cc'; c.shadowBlur = warning ? 0 : 13;
      c.beginPath(); c.moveTo(laser.x, laser.y); c.lineTo(laser.x + Math.cos(laser.angle) * 520, laser.y + Math.sin(laser.angle) * 520); c.stroke();
      c.shadowBlur = 0;
      if (!warning) { c.strokeStyle = '#fff0f8'; c.lineWidth = 2; c.stroke(); }
    }
  }

  private jinraiThunderbolts(game: Game): void {
    const c = this.ctx;
    for (const bolt of game.jinraiBolts) {
      const path = thunderPath(bolt), head = path[path.length - 1];
      const fade = Math.max(0, bolt.age - thunderGround(bolt) - THUNDER_HOLD) / THUNDER_FADE;
      c.save(); c.globalAlpha = 1 - fade; c.lineJoin = 'miter'; c.lineCap = 'butt';
      c.strokeStyle = '#ffe600'; c.shadowColor = '#ffdf00'; c.shadowBlur = 14; c.lineWidth = bolt.width;
      c.beginPath(); path.forEach(([x, y], i) => { if (i === 0) c.moveTo(x, y); else c.lineTo(x, y); }); c.stroke();
      c.shadowBlur = 0; c.strokeStyle = '#fff8b0'; c.lineWidth = 2; c.stroke();
      c.beginPath(); c.moveTo(head[0] - 3, head[1] - 7); c.lineTo(head[0], head[1]); c.lineTo(head[0] + 2, head[1] - 4); c.stroke(); c.restore();
    }
  }

  private ninjaSmoke(x: number, y: number, age: number): void {
    const c = this.ctx;
    c.save(); c.globalAlpha = (1 - age / 24) * 0.7;
    for (let i = 0; i < 9; i++) {
      const angle = i * Math.PI * 2 / 9;
      const radius = 5 + age * 1.7;
      const sx = x + Math.cos(angle) * radius;
      const sy = y - 15 + Math.sin(angle) * radius * 0.7 - age * 0.6;
      const smoke = c.createRadialGradient(sx, sy, 0, sx, sy, 12 + age * 0.4);
      smoke.addColorStop(0, '#f0dbff'); smoke.addColorStop(0.5, '#aea0c4aa'); smoke.addColorStop(1, '#7a689800');
      c.fillStyle = smoke; c.beginPath(); c.arc(sx, sy, 12 + age * 0.4, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  }

  private jinraiCharge(x: number, y: number, frame: number): void {
    const c = this.ctx;
    const progress = frame / DASH_CHARGE;
    c.save();
    const glow = c.createRadialGradient(x, y - 13, 2, x, y - 13, 44);
    glow.addColorStop(0, `rgba(255, 239, 183, ${0.08 + progress * 0.32})`);
    glow.addColorStop(1, '#ffe9ae00');
    c.fillStyle = glow; c.fillRect(x - 44, y - 57, 88, 88);
    c.fillStyle = '#fff0c2';
    for (let i = 0; i < 14; i++) {
      const travel = (frame + i * 13) % 60 / 60;
      const radius = (1 - travel) * (64 - progress * 18) + 6;
      const angle = i * 2.4 + frame * 0.007;
      c.globalAlpha = travel * (0.35 + progress * 0.65);
      c.beginPath(); c.arc(x + Math.cos(angle) * radius, y - 13 + Math.sin(angle) * radius, 0.8 + progress * 0.7, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  }

  private jinraiDashTrail(game: Game): void {
    const c = this.ctx;
    const trails = game.jinraiIssen?.trails ?? [];
    c.save(); c.lineJoin = 'round';
    // 実際に通った位置を0.7秒残す。到着した後も残像で軌道を追えるようにする。
    for (const trail of trails) {
      const fade = 1 - (game.phaseFrame - trail.frame) / DASH_TRAIL_LIFE;
      const sprite = this.readySprite(game, bossSpriteId('jinrai', trail.direction > 0 ? 'right' : 'left', game.frame));
      this.fieldCharacter(game, sprite, trail.x, trail.y, 64, -trail.direction * 0.18, fade * 0.58);
    }
    // 電撃は残像の上へ重ね、密になった区間でもビリビリを見せる。
    for (let i = 1; i < trails.length; i++) {
      const from = trails[i - 1], to = trails[i];
      const fade = 1 - (game.phaseFrame - from.frame) / DASH_TRAIL_LIFE;
      const dx = to.x - from.x, dy = to.y - from.y, distance = Math.hypot(dx, dy) || 1;
      c.globalAlpha = fade * 0.65;
      c.strokeStyle = '#ffdf56'; c.lineWidth = 1.8; c.shadowColor = '#ffcc24'; c.shadowBlur = 5;
      c.beginPath(); c.moveTo(from.x, from.y - 13);
      for (let j = 1; j <= 6; j++) {
        const bend = j === 6 ? 0 : Math.sin(Math.floor(game.phaseFrame / 3) * 1.7 + i * 4 + j * 2.9) * Math.min(7, distance * 0.3);
        c.lineTo(from.x + dx * j / 6 - dy / distance * bend, from.y - 13 + dy * j / 6 + dx / distance * bend);
      }
      c.stroke();
    }
    c.restore();
  }

  private jinraiSealAura(frame: number, alpha: number): void {
    const c = this.ctx;
    c.save(); c.globalAlpha = alpha;
    const glow = c.createRadialGradient(0, -15, 8, 0, -15, 66);
    glow.addColorStop(0, '#fff4b85c'); glow.addColorStop(0.6, '#ffcf3290'); glow.addColorStop(1, '#ffa90000');
    c.fillStyle = glow; c.fillRect(-66, -81, 132, 132);
    // 印を結ぶ全ポーズで、上へ立ち上がる同じ金色のオーラを使う。
    for (let layer = 0; layer < 2; layer++) {
      c.beginPath();
      for (let i = 0; i <= 64; i++) {
        const angle = i / 64 * Math.PI * 2;
        const flame = Math.sin(angle * 9 - frame * 0.13 + layer * 2) * 3 + Math.sin(angle * 17 + frame * 0.09) * 2;
        const x = Math.cos(angle) * (34 + layer * 7 + flame);
        const y = -15 + Math.sin(angle) * (46 + layer * 8 + flame * 1.8);
        if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
      }
      c.closePath();
      c.fillStyle = layer ? '#ffcc0024' : '#ffe55c30'; c.fill();
      c.strokeStyle = layer ? '#ffce4670' : '#fff2a9b0'; c.lineWidth = layer ? 1 : 1.5;
      c.shadowColor = '#ffd227'; c.shadowBlur = 8; c.stroke();
    }
    c.restore();
  }

  private jinraiLightningAura(x: number, y: number, tilt: number, frame: number, alpha: number, direction = 0): void {
    if (alpha <= 0) return;
    const c = this.ctx;
    // キャラの外周で放電し、忍法による消失にも追従する。弾や予告線より先に描く。
    c.save(); c.translate(x, y); c.rotate(tilt); c.globalAlpha = alpha;
    c.lineJoin = 'miter'; c.lineCap = 'round';
    const tick = Math.floor(frame / 3);
    const centerY = -13;
    if (direction) {
      // 横断中は電撃を後方へ引き、雷をまとった突進の軌跡を残す。
      c.beginPath();
      for (let i = 0; i < 5; i++) {
        const y0 = centerY + (i - 2) * 14;
        c.moveTo(direction * 24, y0);
        for (let j = 1; j <= 6; j++) c.lineTo(direction * (24 - j * 15), y0 + Math.sin(tick * 1.7 + i * 5 + j * 2.8) * (4 + j));
      }
      c.shadowColor = '#ffcc00'; c.shadowBlur = 10;
      c.strokeStyle = '#ffd62f'; c.lineWidth = 3; c.stroke();
      c.shadowBlur = 0; c.strokeStyle = '#fff6a0'; c.lineWidth = 1.2; c.stroke();
    }
    c.beginPath();
    for (let i = 0; i < 9; i++) {
      const seed = tick * 1.73 + i * 7.91;
      const angle = i * Math.PI * 2 / 9 + Math.sin(seed * 0.31) * 0.25;
      const span = 0.4 + (Math.sin(seed * 2.3) + 1) * 0.15;
      for (let j = 0; j < 6; j++) {
        const a = angle + (j / 5 - 0.5) * span;
        const jag = Math.sin(seed + j * 2.7) * 5 + (j % 2 ? 3 : -3);
        const px = Math.cos(a) * (40 + jag * 1.25);
        const py = centerY + Math.sin(a) * (49 + jag * 1.25);
        if (j === 0) c.moveTo(px, py); else c.lineTo(px, py);
        if (j === 3) {
          c.lineTo(px + Math.cos(a - 0.5) * 9, py + Math.sin(a - 0.5) * 9);
          c.moveTo(px, py);
        }
      }
    }
    c.shadowColor = '#ffcc00'; c.shadowBlur = 10;
    c.strokeStyle = '#ffd62f'; c.lineWidth = 3.4; c.stroke();
    c.shadowBlur = 0;
    c.strokeStyle = '#fff6a0'; c.lineWidth = 1.3; c.stroke();
    c.restore();
  }

  private owl(enemy: Pick<Enemy, 'x' | 'y' | 'color'>, frame: number, angle = 0): void {
    const c = this.ctx; c.save(); c.translate(enemy.x, enemy.y); c.rotate(angle);
    c.fillStyle = ['#9ab1ec', '#e0a6d5', '#e6ca95'][enemy.color];
    c.beginPath(); c.ellipse(0, 0, 12, 14, 0, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.moveTo(-9, -8); c.lineTo(-12, -17); c.lineTo(-3, -12); c.moveTo(9, -8); c.lineTo(12, -17); c.lineTo(3, -12); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(-4, -3, 4, 0, Math.PI * 2); c.arc(4, -3, 4, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#222037'; c.beginPath(); c.arc(-3, -3, 1.7, 0, Math.PI * 2); c.arc(3, -3, 1.7, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#f6b95d'; c.beginPath(); c.moveTo(0, 0); c.lineTo(-3, 4); c.lineTo(3, 4); c.fill();
    c.strokeStyle = '#d7ddff'; c.lineWidth = 3;
    const wing = Math.floor(frame / 10) % 2 ? 6 : -3;
    c.beginPath(); c.moveTo(-10, 2); c.lineTo(-18, wing); c.moveTo(10, 2); c.lineTo(18, wing); c.stroke(); c.restore();
  }

  private clone(clone: Clone, frame: number): void {
    const c = this.ctx; c.save(); c.translate(clone.x, clone.y); c.rotate(frame * 0.045);
    c.fillStyle = '#fff2bb'; c.shadowColor = '#f5db8a'; c.shadowBlur = 11;
    c.beginPath(); c.moveTo(0, -8); c.lineTo(7, 0); c.lineTo(0, 8); c.lineTo(-7, 0); c.closePath(); c.fill();
    c.restore();
  }

  private interviewRing(ring: InterviewRing): void {
    const c = this.ctx;
    c.save(); c.lineCap = 'round';
    c.beginPath(); c.arc(ring.x, ring.y, ring.radius, ring.gap + ring.opening / 2, ring.gap + Math.PI * 2 - ring.opening / 2);
    // 大きい輪にshadowBlurをかけず、太さと透明度の違う3本の線で光を描く。
    const alpha = ring.delay > 0 ? 0.36 : 1;
    c.strokeStyle = PALETTE[ring.color]; c.lineWidth = INTERVIEW_RING_WIDTH + 6; c.globalAlpha = alpha * 0.18; c.stroke();
    c.lineWidth = INTERVIEW_RING_WIDTH; c.globalAlpha = alpha; c.stroke();
    c.strokeStyle = '#fff5ec'; c.lineWidth = 1.5; c.globalAlpha = alpha * 0.9; c.stroke();
    c.restore();
  }

  private bullet(b: Bullet): void {
    if (drawChappyBullet(this.ctx, b)) return;
    if (b.kind === 'kunai') {
      const c = this.ctx;
      c.save(); c.translate(b.x, b.y); c.rotate(Math.atan2(b.vy, b.vx));
      c.globalAlpha = b.delay > 0 ? 0.4 : 1;
      c.beginPath(); c.moveTo(9, 0); c.lineTo(0, -3.5); c.lineTo(-4, 0); c.lineTo(0, 3.5); c.closePath();
      c.fillStyle = '#ffe8a1'; c.fill(); c.strokeStyle = '#c28d24'; c.lineWidth = 1; c.stroke();
      c.beginPath(); c.moveTo(9, 0); c.lineTo(-7, 0); c.strokeStyle = '#fffde2'; c.stroke();
      c.beginPath(); c.arc(-9, 0, 2, 0, Math.PI * 2); c.strokeStyle = '#ffd05a'; c.stroke();
      c.restore(); return;
    }
    if (b.motion === 'jinraiSpark') {
      const c = this.ctx;
      c.save(); c.translate(b.x, b.y); c.rotate(Math.atan2(b.vy, b.vx));
      // 淡い尾は残光。明るい芯を既存の弾の判定位置に置く。
      const length = Math.min(70, b.age * Math.hypot(b.vx, b.vy));
      const trail = c.createLinearGradient(-Math.max(1, length), 0, 0, 0);
      trail.addColorStop(0, '#ffd43b00'); trail.addColorStop(0.7, '#ffe16270'); trail.addColorStop(1, '#ffe162aa');
      c.strokeStyle = trail; c.lineWidth = 1.3;
      c.beginPath(); c.moveTo(-length, 0);
      for (let i = 1; i <= 7; i++) c.lineTo(-length * (1 - i / 7), i === 7 ? 0 : Math.sin(Math.floor(b.age / 3) * 2 + i * 4) * 4);
      c.stroke();
      c.globalAlpha = 1; c.shadowColor = '#ffcc29'; c.shadowBlur = 6;
      c.beginPath(); c.moveTo(-7, 0); c.lineTo(-3, -3); c.lineTo(0, 2); c.lineTo(3, -2); c.lineTo(7, 0);
      c.strokeStyle = '#ffcf28'; c.lineWidth = 3; c.stroke();
      c.shadowBlur = 0; c.strokeStyle = '#fff7c0'; c.lineWidth = 1; c.stroke();
      c.fillStyle = '#fffce1'; c.beginPath(); c.arc(0, 0, b.radius * 0.7, 0, Math.PI * 2); c.fill();
      c.restore(); return;
    }
    if (b.motion === 'starOwl') {
      const c = this.ctx;
      c.save();
      // 実体のある終符のフクロウとは、淡い体と外周の光輪で区別する。
      c.globalAlpha = Math.min(0.75, (STAR_FLIGHT_TIME - b.age + 1) / 18);
      this.magic(b.x, b.y, b.age, b.color === 2 ? '#fff0b2' : '#c7e3ff', 22, 0.6);
      this.owl(b, b.age * 1.5, b.rotation);
      c.restore(); return;
    }
    if (b.motion === 'starTrail') { this.starTrail(b); return; }
    if (b.kind === 'keycap' && b.keyLabel) {
      const c = this.ctx;
      c.save(); c.globalAlpha = b.delay > 0 ? 0.55 + Math.sin(b.age * 0.13) * 0.2 : 1;
      c.shadowColor = PALETTE[b.color]; c.shadowBlur = b.delay > 0 ? 5 : 3;
      c.fillStyle = PALETTE[b.color]; c.strokeStyle = '#fff5db'; c.lineWidth = 1;
      c.beginPath(); c.roundRect(b.x - 9, b.y - 8, 18, 16, 2); c.fill(); c.stroke();
      c.shadowBlur = 0; this.text(b.keyLabel, b.x, b.y + 3, b.keyLabel.length > 1 ? 8 : 10, '#221d39', 'center');
      c.restore(); return;
    }
    const edge = kissEdgeWarning(b);
    if (edge) {
      // 画面外で向き直るハートを見失わないよう、縁に輪郭だけのハートを出す。
      const c = this.ctx;
      c.save(); c.translate(edge[0], edge[1]);
      c.globalAlpha = 0.65 + Math.sin(b.age * 0.18) * 0.2;
      c.strokeStyle = '#ffb9d2'; c.lineWidth = 1.4;
      c.beginPath(); c.moveTo(0, 4);
      c.bezierCurveTo(-7, -1, -4, -6, 0, -3); c.bezierCurveTo(4, -6, 7, -1, 0, 4);
      c.closePath(); c.stroke();
      c.rotate(Math.atan2(FIELD.h / 2 - edge[1], FIELD.w / 2 - edge[0]));
      c.beginPath(); c.moveTo(10, -3); c.lineTo(13, 0); c.lineTo(10, 3); c.stroke();
      c.restore();
      return;
    }
    if (b.motion === 'bookshelf') {
      const c = this.ctx;
      const left = b.targetX > 0 ? 0 : b.x;
      const width = b.targetX > 0 ? Math.max(0, b.x) : Math.max(0, FIELD.w - b.x);
      c.save(); c.globalAlpha = b.delay > 0 ? 0.45 : 0.95;
      c.fillStyle = '#9d8acb'; c.strokeStyle = '#eee1ff';
      c.fillRect(left, b.y - 9, width, 18);
      c.strokeRect(left, b.y - 9, width, 18);
      c.fillStyle = '#eee1ff'; c.fillRect(b.x - 4, b.y - 12, 5, 24); c.restore();
      return;
    }
    if (b.motion === 'vanish' && b.age > b.fadeAt - 20 && b.age % 8 < 4) return;
    const heartFade = b.motion === 'jinraiHeart' ? Math.max(0, (b.age - b.fadeAt + KISS_FADE) / KISS_FADE) : 0;
    if (heartFade > 0 && b.age % 10 < 4) return;
    const variant = b.motion === 'typographyRain' ? 1 + b.gridColumn * RAIN_FONTS.length + b.gridRow
      : b.kind === 'star' ? Math.floor(((b.age * 0.045) % (Math.PI * 2)) / (Math.PI * 2) * 16) : 0;
    const sprite = this.sprites.get(`${b.kind}-${b.color}-${variant}`);
    if (sprite) {
      const c = this.ctx;
      if (b.delay > 0) c.globalAlpha = 0.36;
      if (heartFade > 0) c.globalAlpha = 1 - heartFade;
      if (b.motion === 'typographyRain') {
        const size = b.radius / 3;
        c.save(); c.translate(b.x, b.y); c.rotate(b.rotation);
        c.drawImage(sprite, -14 * size, -14 * size, 28 * size, 28 * size); c.restore();
      } else if (b.motion === 'jinraiSakura' || b.kind === 'needle' && b.rotation !== 0) {
        c.save(); c.translate(b.x, b.y); c.rotate(b.rotation);
        c.drawImage(sprite, -14, -14, 28, 28); c.restore();
      } else c.drawImage(sprite, b.x - 14, b.y - 14, 28, 28);
      if (b.delay > 0 || heartFade > 0) c.globalAlpha = 1;
      if (b.motion === 'vanish') this.text('×', b.x, b.y + 1, 13, '#fff2b8', 'center');
    }
  }

  private starTrail(b: Bullet): void {
    const c = this.ctx;
    const color = b.color === 2 ? '#ffe0a0' : '#b6d6ff';
    c.save();
    if (b.delay > 0) {
      if (b.sway < 0) { c.restore(); return; }
      const progress = 1 - b.delay / STAR_TRAIL_WARNING;
      c.strokeStyle = color; c.lineCap = 'round';
      c.beginPath(); c.moveTo(b.targetX, b.targetY); c.lineTo(b.x, b.y);
      c.globalAlpha = 0.12 + progress * 0.12; c.lineWidth = 6; c.stroke();
      c.globalAlpha = 0.45 + progress * 0.35; c.lineWidth = 1.4; c.stroke();
      c.fillStyle = '#fff4d9'; c.beginPath(); c.arc(b.x, b.y, 2.1, 0, Math.PI * 2); c.fill();
    } else {
      c.translate(b.x, b.y); c.rotate(Math.atan2(b.vy, b.vx) + Math.PI / 2);
      c.fillStyle = color; c.beginPath(); c.moveTo(0, -7);
      c.quadraticCurveTo(5, -1, 1, 5); c.lineTo(0, 7); c.lineTo(-1, 4);
      c.quadraticCurveTo(-4, 0, 0, -7); c.fill();
      c.strokeStyle = '#fffaf0'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, -4); c.lineTo(0, 6); c.stroke();
    }
    c.restore();
  }

  private stageTelegraphs(game: Game): void {
    const pattern = game.phase?.pattern === 'neoEncore' ? [undefined, 'keyRain', 'vim', 'dotfiles'][game.encoreCount] : claudineScene(game);
    if (!pattern) return;
    const c = this.ctx;
    const t = game.phaseFrame - 105;
    const sceneTime = t;
    c.save();
    if (pattern === 'keyRain') {
      c.strokeStyle = '#bbaad566'; c.lineWidth = 1;
      for (const [row, keys] of KEY_ROWS.entries()) for (const [col, label] of [...keys].entries()) {
        const [x, y] = keyPosition(row, col);
        c.strokeRect(x - 12, y - 9, 24, 18); this.text(label, x, y + 3, 9, '#bcafd4', 'center');
      }
      if (game.keyboardWord && game.bullets.objects.some((b) => b.active && b.motion === 'keyDrop')) {
        c.font = 'bold 15px ui-monospace, monospace'; c.textAlign = 'center';
        c.fillStyle = '#fff0b7'; c.fillText(game.keyboardWord, 192, 190);
      }
    }
    const level = ['easy', 'normal', 'hard', 'lunatic'].indexOf(game.difficulty);
    if (sugarCasting(game) && game.bullets.count > 0) {
      const [x, y] = game.bossPosition();
      c.strokeStyle = '#fff1d5'; c.lineWidth = 1.5;
      for (let i = 0; i < 3; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 3;
        c.beginPath(); c.moveTo(x + 24 + Math.cos(a) * 7, y - 15 + Math.sin(a) * 7);
        c.lineTo(x + 24 + Math.cos(a) * 12, y - 15 + Math.sin(a) * 12); c.stroke();
      }
    }
    if (pattern === 'vim' && game.vimMovementActive && t >= 0 && t < VIM_PREPARE[level]) {
      this.text('移動は H J K L', 192, 218, 23, '#fff0b7', 'center');
      this.text('H ←    J ↓    K ↑    L →', 192, 248, 16, '#fff4dd', 'center');
      this.text('矢印キーは使えない！', 192, 274, 12, '#e1caed', 'center');
    }
    if (pattern === 'dotfiles' && t >= -[120, 95, 75, 60][level]) {
      const bogTime = game.phase?.pattern === 'neoEncore' ? encoreBogTime(game) : t;
      for (const [x, y, r] of bogs(bogTime)) {
        c.fillStyle = '#8955bb33'; c.strokeStyle = bogTime < 0 || Math.floor(bogTime / 16) % 2 ? '#be8affaa' : '#be8aff44';
        c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); c.stroke();
      }
    }
    if (pattern === 'enter' && t >= 0) {
      const { step, release, y } = enterScene(t, level);
      if (step < release && step > release - 48) this.text('↵', 365, y - 16, 22, '#fff0a0', 'center');
    }
    if (pattern === 'bookshelf') game.bullets.forEach((b) => {
      if (b.motion !== 'bookshelf' || b.delay <= 0) return;
      c.strokeStyle = '#d5aafa99'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(b.targetX > 0 ? 0 : FIELD.w, b.y); c.lineTo(b.targetX > 0 ? 154 : 230, b.y); c.stroke();
    });
    if (pattern === 'grid') {
      c.strokeStyle = '#f5dbac77'; c.lineWidth = 1;
      const layout = gridLayoutAt(sceneTime, level);
      this.text(`${GRID_NAMES[layout]} ${GRID_DIRECTIONS[layout]}`, 12, 52, 11, '#fff0c6');
      const local = Math.max(0, sceneTime) % GRID_PERIOD[level];
      if (local < [90, 70, 55, 42][level]) for (let row = 0; row < gridRows(level); row++) for (let col = 0; col < GRID_COLUMNS[layout]; col++) {
        const [x, y] = gridPoint(layout, row, col, level, Math.floor(Math.max(0, sceneTime) / GRID_PERIOD[level]));
        c.strokeRect(x - 12, y - 10, 24, 20);
      }
      game.bullets.forEach((b) => {
        if (b.motion !== 'layoutGrid' || b.releaseAt - b.age > 24) return;
        const [vx, vy] = gridVelocity(layout, level);
        const angle = Math.atan2(vy, vx);
        c.strokeStyle = '#fff2caaa';
        c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(b.x + Math.cos(angle) * 24, b.y + Math.sin(angle) * 24); c.stroke();
      });
    }
    if (pattern === 'type') {
      const weather = weatherAt(sceneTime);
      const period = WEATHER_PERIOD;
      const local = Math.max(0, sceneTime) % period;
      const next = (weather + 1) % WEATHER_NAMES.length;
      const direction = Math.floor(Math.max(0, sceneTime) / (period * 3)) % 2 ? -1 : 1;
      const wind = direction > 0 ? '↘' : '↙';
      const currentName = weather === 2 ? `${WEATHER_NAMES[weather]} ${wind}` : WEATHER_NAMES[weather];
      const nextName = next === 2 ? `${WEATHER_NAMES[next]} ${wind}` : WEATHER_NAMES[next];
      const forecast = local >= period - 45;
      this.text(forecast ? `${currentName} → ${nextName}` : currentName, 12, 52, forecast ? 10 : 11, '#fff0c6');
      if (weather === 2) {
        c.strokeStyle = '#ffe4bf55'; c.lineWidth = 1;
        for (let i = 0; i < 7; i++) {
          const x = (game.frame * direction * 2 + i * 67 + 10000) % 450 - 30;
          c.beginPath(); c.moveTo(x, 70 + i * 44); c.lineTo(x + direction * 65, 98 + i * 44); c.stroke();
        }
      }
    }
    if (pattern === 'complement') {
      const local = t;
      const boundary = complementBoundary(local);
      c.fillStyle = '#378beb29'; c.fillRect(0, 0, boundary, FIELD.h);
      c.fillStyle = '#ff9a3a29'; c.fillRect(boundary, 0, FIELD.w - boundary, FIELD.h);
      c.strokeStyle = '#fff1ca99'; c.setLineDash([7, 7]); c.beginPath(); c.moveTo(boundary, 0); c.lineTo(boundary, FIELD.h); c.stroke(); c.setLineDash([]);
    }
    if (pattern === 'tags' && t >= -[100, 80, 65, 50][level]) {
      tags(t).forEach(([x, y], i) => { this.magic(x, y, game.frame, ['#b286f5', '#75d7ff', '#ffe08e'][i], 29, 0.5); });
    }
    if (pattern === 'sweep' && t >= 0) {
      const step = sweepStep(game.phaseFrame, level);
      const [x, y] = game.bossXY;
      if (step < SWEEP_MOVE) {
        const [tx, ty] = sweepTarget(Math.floor(t / SWEEP_PERIOD[level]));
        this.magic(tx, ty, game.frame, '#c79aff', 34, 0.3);
      } else if (step < SWEEP_MOVE + SWEEP_CHARGE[level]) {
        const progress = (step - SWEEP_MOVE) / SWEEP_CHARGE[level];
        c.fillStyle = '#ead5ff'; c.globalAlpha = 0.45 + progress * 0.4;
        for (let i = 0; i < 16; i++) {
          const angle = i * Math.PI / 8 + game.frame * 0.018;
          const radius = 90 - (progress * 90 + i * 11) % 75;
          c.beginPath(); c.arc(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, 1.8, 0, Math.PI * 2); c.fill();
        }
      }
      for (const shot of SWEEP_SHOTS) {
        const flash = step - SWEEP_MOVE - SWEEP_CHARGE[level] - shot;
        if (flash < 0 || flash >= 24) continue;
        const strength = 1 - flash / 24;
        c.globalAlpha = strength * 0.09;
        c.fillStyle = '#eacaff'; c.fillRect(0, 0, FIELD.w, FIELD.h);
        c.globalAlpha = strength * 0.6; c.strokeStyle = '#f8eaff'; c.lineWidth = 2;
        c.beginPath(); c.arc(x, y, 18 + flash * 9, 0, Math.PI * 2); c.stroke();
        for (let i = 0; i < 16; i++) {
          const angle = i * Math.PI / 8 + shot * 0.015;
          const inner = 24 + flash * 5; const outer = inner + 28 * strength;
          c.beginPath(); c.moveTo(x + Math.cos(angle) * inner, y + Math.sin(angle) * inner);
          c.lineTo(x + Math.cos(angle) * outer, y + Math.sin(angle) * outer); c.stroke();
        }
      }
    }
    c.restore();
  }

  private minervaEcho(game: Game): void {
    if (game.phase?.pattern !== 'owlDawn' || !game.minervaReprise) return;
    if (repriseFinalPause(game.minervaReprise)) return;
    const local = repriseLocal(game.phaseFrame, game.minervaReprise);
    if (dawnPrayerStep(game.phaseFrame, game.minervaReprise) >= 0) return;
    const summonStart = repriseSummonStart(game.minervaReprise);
    const emergence = Math.max(0, Math.min(1, (local - summonStart - 6) / 48));
    const opacity = Math.min(1, emergence * 3.5) * (0.58 + Math.sin(game.frame * 0.035) * 0.04);
    if (!opacity) return;
    const source = REPRISES[game.minervaReprise.index];
    const sprite = this.readySprite(game, bossSpriteId(source.boss, 'cast', game.frame));
    const [x, y] = game.bossXY;
    const side = game.minervaReprise.index % 2 ? -1 : 1;
    const ghostX = Math.max(60, Math.min(324, x + side * 34));
    // 霊は最初から大きな姿で上方に現れ、ふっと降りて肩の背後へ定着する。
    // 小さな姿を拡大すると、降臨よりもフクロウから飛び出す印象になる。
    // 定着後の顔が技名帯に重ならない、従来の配置を保つ。
    const ghostY = Math.max(154, y + 12) + Math.sin(game.frame * 0.04) * 4;
    const descent = 1 - (1 - emergence) ** 3;
    const c = this.ctx;
    // 降り始めの頭もHPと名前の帯へは入れず、帯の下から姿を見せる。
    c.save(); c.beginPath(); c.rect(0, 36, FIELD.w, FIELD.h - 36); c.clip();
    this.fieldCharacter(game, sprite, ghostX, ghostY - 74 * (1 - descent), 112, side * 0.045, opacity);
    c.restore();
  }

  private minervaSummon(game: Game): void {
    if (game.boss !== 'minerva' || (game.phase?.pattern !== 'owlDawn' && !this.minervaDefeatFade(game))) return;
    // 離陸中はrelease、以後はbaseが未読込なら、別体を重ねない。
    const baseId = minervaSoloSprite('idle', 0, game.phaseFrame);
    const base = game.images[`${baseId}-sprite`];
    if (!base?.complete || !base.naturalWidth) return;
    const reprise = game.minervaReprise;
    const [x, y] = game.bossXY, c = this.ctx;
    const owl = summonOwl(game.phaseFrame, x, y);
    const local = reprise ? repriseLocal(game.phaseFrame, reprise) : 0;
    const summonStart = reprise ? repriseSummonStart(reprise) : 0;
    const summoning = reprise && !reprise.prayer && !repriseFinalPause(reprise) && local >= summonStart && local < reprisePrepare(reprise);
    c.save();
    if (game.phaseFrame >= 105) {
      // 手元と使い魔を常につなぎ、離陸後も霊を呼ぶ媒体だと分かるようにする。
      // 細く淡い帯にして、弾やHP表示の視認性を保つ。
      const handX = x - 16 + owl.progress * 7, handY = y - 15 + owl.progress * 7;
      const breath = 0.8 + Math.sin(game.frame * 0.045) * 0.2;
      const glow = c.createLinearGradient(handX, handY, owl.x, owl.y);
      glow.addColorStop(0, '#fff3c9'); glow.addColorStop(0.5, '#d4c5ff'); glow.addColorStop(1, '#fff8dc');
      c.strokeStyle = glow; c.shadowColor = '#e7d7ff'; c.shadowBlur = 10;
      const bend = Math.sin(game.frame * 0.025) * 8;
      // 顔を横切ると頭から伸びる帯に見えるので、手元から髪の外側を回す。
      const cx1 = handX - 26 + bend, cy1 = handY - 14;
      const cx2 = owl.x - 28 + bend, cy2 = owl.y + 20;
      for (const [width, opacity] of [[15, 0.07], [7, 0.16], [1.5, 0.55]]) {
        c.lineWidth = width; c.globalAlpha = opacity * breath;
        c.beginPath(); c.moveTo(handX, handY);
        c.bezierCurveTo(cx1, cy1, cx2, cy2, owl.x, owl.y); c.stroke();
      }
      c.fillStyle = '#fff5d6'; c.shadowBlur = 6;
      for (let i = 0; i < 7; i++) {
        const p = (game.frame * 0.008 + i / 7) % 1;
        c.globalAlpha = Math.sin(p * Math.PI) * 0.65;
        const q = 1 - p;
        const px = q ** 3 * handX + 3 * q ** 2 * p * cx1 + 3 * q * p ** 2 * cx2 + p ** 3 * owl.x;
        const py = q ** 3 * handY + 3 * q ** 2 * p * cy1 + 3 * q * p ** 2 * cy2 + p ** 3 * owl.y;
        c.beginPath(); c.arc(px, py, 0.8 + Math.sin(p * Math.PI) * 0.6, 0, Math.PI * 2); c.fill();
      }
      c.shadowBlur = 0; c.globalAlpha = 1;
    }
    if (summoning) {
      const progress = (local - summonStart) / 60;
      const strength = Math.sin(progress * Math.PI);
      this.magic(owl.x, owl.y, game.phaseFrame * 1.4, '#ffe4ad', 17 + progress * 18, strength * 0.65);
      // 羽ばたくフクロウから霊の肩へ、光が降りる。
      c.strokeStyle = '#ffe7b5'; c.lineWidth = 1;
      for (let i = 0; i < 9; i++) {
        const drop = (progress * 1.6 + i / 9) % 1;
        c.globalAlpha = strength * (1 - drop) * 0.65;
        const px = owl.x + Math.sin(i * 2.4 + progress * 3) * drop * 35;
        const py = owl.y + drop * 100;
        c.beginPath(); c.moveTo(px, py); c.lineTo(px, py + 7); c.stroke();
      }
    }
    c.globalAlpha = 1;
    this.image(game, `${owl.sprite}-sprite`, owl.x - 18, owl.y - 18, 36, 36);
    c.restore();
  }

  private minervaDefeatFade(game: Game): boolean {
    // 白で場面が切り替わるまでは召喚を保ち、ムービー後の対峙は通常の姿へ戻す。
    return game.boss === 'minerva' && game.postBoss && game.scene === 'transition' && !!game.transition?.startsWith('boss-defeat-');
  }

  private minervaTelegraphs(game: Game): void {
    if (game.boss !== 'minerva' || game.midboss || !game.phase?.spell) return;
    const pattern = game.phase.pattern;
    const t = game.phaseFrame - 105;
    const c = this.ctx;
    c.save();
    if (pattern === 'sevenRings') {
      game.bullets.forEach((b) => {
        if (b.motion !== 'minervaRing') return;
        if (b.delay <= 0 && b.releaseAt - b.age <= 30) {
          c.strokeStyle = '#fff1b8bb'; c.lineWidth = 1;
          const angle = Math.atan2(b.y - 220, b.x - 192);
          const level = ['easy', 'normal', 'hard', 'lunatic'].indexOf(game.difficulty);
          const vx = Math.cos(angle) * 0.55, vy = Math.sin(angle) * 0.55 + [1.25, 1.65, 1.95, 2.25][level];
          const length = 28 / Math.hypot(vx, vy);
          c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(b.x + vx * length, b.y + vy * length); c.stroke();
          return;
        }
        if (b.delay <= 0) return;
        c.strokeStyle = '#ffe2a488'; c.lineWidth = 1;
        c.beginPath(); c.moveTo(b.x, b.y);
        c.lineTo(b.x + b.vx * 24, b.y + b.vy * 24); c.stroke();
      });
    }
    if (pattern === 'gravityShift') {
      const gravity = gravityScene(game.phaseFrame, game.difficulty);
      if (gravity.visible) {
        const symbol = gravity.dx > 0 ? '→' : gravity.dx < 0 ? '←' : gravity.dy > 0 ? '↓' : '↑';
        c.fillStyle = '#100b20d9'; c.fillRect(14, 43, 64, 44);
        this.text(`${gravity.active ? '重力' : '予告'} ${symbol}`, 46, 65, 13, '#ffe3a3', 'center');
        c.strokeStyle = gravity.active ? '#f9d58a88' : '#f9d58a44'; c.lineWidth = 1.5;
        for (let row = 0; row < 4; row++) for (let column = 0; column < 4; column++) {
          c.save(); c.translate(48 + column * 96 + gravity.dx * (game.frame % 30) * 0.3,
            210 + row * 60 + gravity.dy * (game.frame % 30) * 0.3); c.rotate(Math.atan2(gravity.dy, gravity.dx));
          c.beginPath(); c.moveTo(-11, 0); c.lineTo(11, 0); c.lineTo(5, -4); c.moveTo(11, 0); c.lineTo(5, 4); c.stroke(); c.restore();
        }
      }
    }
    if (pattern === 'owlEye' && t >= 0) {
      const x = eyeX(t);
      c.fillStyle = '#ffe7a022'; c.fillRect(x - 30, 36, 60, FIELD.h - 36);
      c.strokeStyle = '#fff1baaa'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(x, 36); c.lineTo(x, FIELD.h); c.stroke();
      c.fillStyle = '#fbe9b9'; c.beginPath(); c.ellipse(x, 29, 28, 13, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#382039'; c.beginPath(); c.arc(x, 29, 8, 0, Math.PI * 2); c.fill();
    }
    if (pattern === 'recall') {
      const source = game.bullets.objects.find(b => b.active && b.motion === 'recall');
      if (source) {
        const [x, y] = game.bossXY;
        this.magic(x, y, game.frame, '#ffe3b4', 16, 0.5);
      }
    }
    if (pattern === 'recall') game.bullets.forEach((b) => {
      if (b.motion !== 'recall') return;
      if (b.delay > 0) {
        c.strokeStyle = '#ffe4b866'; c.lineWidth = 1;
        c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(b.x + b.vx * 18, b.y + b.vy * 18); c.stroke(); return;
      }
      if (!recallReturnWarning(b)) return;
      const outside = b.x < 0 || b.x > FIELD.w || b.y < 0 || b.y > FIELD.h;
      if (b.age >= b.releaseAt && !outside) return;
      c.strokeStyle = '#fff0bf88'; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(b.targetX, b.targetY); c.stroke();
      const x = Math.max(10, Math.min(FIELD.w - 10, b.x)), y = Math.max(10, Math.min(FIELD.h - 10, b.y));
      const angle = Math.atan2(b.targetY - b.y, b.targetX - b.x);
      c.save(); c.translate(x, y); c.rotate(angle);
      c.beginPath(); c.moveTo(-6, -4); c.lineTo(0, 0); c.lineTo(-6, 4); c.stroke(); c.restore();
    });
    if (pattern === 'interview' && t >= 0) {
      const [x, y] = game.bossXY;
      c.strokeStyle = '#ffe2bd88'; c.lineWidth = 2; c.setLineDash([6, 7]);
      c.beginPath(); c.arc(x, y, 45, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
    }
    c.restore();
  }

  private item(game: Game, item: Item): void {
    const image = game.images[`${game.player}-sprite`];
    const owlReady = image.complete && image.naturalWidth > 0;
    const size = item.kind === 'large' || item.kind === 'radiant' ? 48 : 32;
    // 代用絵も保存し、読み込みに失敗してもキャンバスを毎フレーム作らない。
    const key = item.kind === 'life' ? `item-life-${game.player}-${owlReady ? 'ready' : 'fallback'}` : `item-${item.kind}`;
    let sprite = this.sprites.get(key);
    if (!sprite) {
      sprite = document.createElement('canvas');
      sprite.width = sprite.height = Math.ceil(size * this.pixelRatio);
      const c = sprite.getContext('2d')!;
      c.setTransform(sprite.width / size, 0, 0, sprite.height / size, 0, 0); c.translate(size / 2, size / 2);
      // 羽根としおりは正立・暗い縁にし、敵弾の発光・白縁と分ける。
      if (item.kind === 'small' || item.kind === 'large') {
        c.rotate(-Math.atan2(19, 33));
        notebookFeather(c, 0, -2, item.kind === 'large' ? 0.8 : 0.5, 1, true);
      } else if (item.kind === 'radiant') {
        c.rotate(-Math.atan2(19, 33));
        for (const x of [-9, 9, 0]) notebookFeather(c, x, x === 0 ? -4 : 0, 0.63, 1, true, true);
      } else if (item.kind === 'bomb') {
        const aura = c.createRadialGradient(0, 0, 7, 0, 0, 13);
        aura.addColorStop(0, 'rgba(113,218,157,0.48)'); aura.addColorStop(0.5, 'rgba(113,218,157,0.3)'); aura.addColorStop(1, 'rgba(113,218,157,0)');
        c.fillStyle = aura; c.beginPath(); c.arc(0, 0, 13, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#244b3d'; c.strokeStyle = '#92d7ab'; c.lineWidth = 0.8;
        c.beginPath(); c.arc(0, 0, 10.5, 0, Math.PI * 2); c.fill(); c.stroke();
        c.fillStyle = '#14212a'; c.beginPath(); c.arc(0, 0, 8.5, 0, Math.PI * 2); c.fill();
        notebookBomb(c, 0, 0, 7);
      } else if (item.kind === 'point') {
        notebookBookmark(c, 0, 0, 9, 14, '#81d7f4'); c.strokeStyle = '#162838'; c.lineWidth = 1.5; c.stroke();
      } else {
        c.fillStyle = '#14212a'; c.strokeStyle = '#ff92df'; c.lineWidth = 1.4;
        c.beginPath(); c.arc(0, 0, 10, 0, Math.PI * 2); c.fill(); c.stroke();
        notebookOwl(c, image, 0, 0, 17);
      }
      this.sprites.set(key, sprite);
    }
    this.ctx.drawImage(sprite, item.x - size / 2, item.y - size / 2, size, size);
    if (item.kind === 'radiant') {
      const c = this.ctx;
      for (let i = 0; i < 3; i++) {
        const angle = game.frame * 0.035 + i * Math.PI * 2 / 3;
        notebookStar(c, item.x + Math.cos(angle) * 19, item.y + Math.sin(angle) * 19, 2.5 + Math.sin(game.frame * 0.12 + i), '#fff0c0');
      }
    }
  }

  private player(game: Game): void {
    const c = this.ctx;
    if (game.invulnFrames > 0 && Math.floor(game.frame / 4) % 2) return;
    this.fieldCharacter(game, game.player, game.px, game.py + Math.sin(game.frame * 0.06) * 1.5, 40, game.playerDx * 0.024);
    const options = Math.floor(game.power);
    for (let i = 0; i < options; i++) {
      const a = game.frame * 0.04 + i * Math.PI * 2 / options;
      const x = game.px + Math.cos(a) * 21; const y = game.py + Math.sin(a) * 14;
      c.fillStyle = game.awakened ? '#fff1bf' : '#d9eeff'; c.shadowColor = game.awakened ? '#ffd36f' : '#9de8ff'; c.shadowBlur = game.awakened ? 14 : 8;
      if (game.awakened) notebookStar(c, x, y, 6, '#fff1bf');
      else { c.beginPath(); c.arc(x, y, 3.4, 0, Math.PI * 2); c.fill(); }
      c.shadowBlur = 0;
    }
  }

  // 動きの絵が読み込めていなければ、ボスの元絵へ戻す
  private readySprite(game: Game, id: string): string {
    const sprite = game.images[`${id}-sprite`];
    if (sprite?.complete && sprite.naturalWidth > 0) return id;
    // 離陸用が読めないときは、フクロウを伴う元絵と対にして戻す。
    if (id === 'minerva-solo-release') return game.boss ?? id;
    if (id.startsWith('minerva-solo-')) {
      const base = game.images['minerva-solo-base-sprite'];
      if (base?.complete && base.naturalWidth > 0) return 'minerva-solo-base';
    }
    return game.boss ?? id;
  }

  private fieldCharacter(game: Game, id: string, x: number, y: number, height: number, tilt: number, alpha = 1): void {
    const c = this.ctx;
    c.save(); c.translate(x, y); c.rotate(tilt);
    if (id === 'jinrai-seal' && game.phase?.pattern !== 'jinraiClone') {
      c.save(); c.scale(height / 64, height / 64); this.jinraiSealAura(game.frame, alpha); c.restore();
    }
    const sprite = game.images[`${id}-sprite`];
    if (sprite?.complete && sprite.naturalWidth > 0) {
      this.image(game, `${id}-sprite`, -height / 2, -height * 0.7, height, height, alpha);
    } else {
      this.image(game, `${id}-stand`, -height / 2, -height * 0.7, height, height, alpha);
    }
    c.restore();
  }

  private vimMovementHint(game: Game): void {
    const c = this.ctx;
    // フィールド外周の余白まで使い、端でも自機との上下左右を保つ。
    const x = FIELD.x + game.px, y = FIELD.y + game.py;
    c.save();
    c.font = 'bold 12px ui-monospace, monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 3; c.lineJoin = 'round'; c.strokeStyle = '#080817';
    for (const [key, label, dx, dy] of [
      ['K', 'K ↑', 0, -40], ['J', 'J ↓', 0, 28], ['H', 'H ←', -34, 0], ['L', 'L →', 34, 0],
    ] as const) {
      c.fillStyle = game.keys.has(`Key${key}`) ? '#fff4b7' : '#e8dfca';
      const labelX = Math.max(12, Math.min(FIELD.x + FIELD.w + 14, x + dx));
      const labelY = Math.max(9, Math.min(471, y + dy));
      c.strokeText(label, labelX, labelY); c.fillText(label, labelX, labelY);
    }
    c.restore();
  }

  private focusMarker(game: Game): void {
    if (!game.keys.has('ShiftLeft') && !game.keys.has('ShiftRight')) return;
    const c = this.ctx;
    c.save(); c.translate(game.px, game.py);
    c.rotate(game.frame * 0.012);
    c.lineWidth = 1.2;
    c.strokeStyle = '#f4eaf099';
    for (let i = 0; i < 4; i++) {
      const start = i * Math.PI / 2 + 0.12;
      c.beginPath(); c.arc(0, 0, 15, start, start + Math.PI / 3); c.stroke();
    }
    c.restore();
    c.save(); c.translate(game.px, game.py);
    c.shadowColor = '#ff274f'; c.shadowBlur = 5;
    c.fillStyle = '#c8284a'; c.beginPath(); c.arc(0, 0, 4.2, 0, Math.PI * 2); c.fill();
    c.shadowBlur = 0;
    c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 2.6, 0, Math.PI * 2); c.fill();
    c.restore();
  }

  private bombEffect(game: Game): void {
    const c = this.ctx; c.save(); c.globalAlpha = 0.6;
    c.strokeStyle = '#a3e8ff'; c.lineWidth = 2;
    for (let i = 0; i < 7; i++) { c.beginPath(); c.arc(game.px, game.py, ((150 - game.bombFrames) * 2 + i * 25) % 290, 0, Math.PI * 2); c.stroke(); }
    c.restore();
  }

  private stageIntro(game: Game): void {
    const c = this.ctx;
    const age = game.stageIntroFrame;
    const curtain = 60 * Math.max(0, 1 - age / 45);
    c.save();
    c.fillStyle = '#03040b';
    c.fillRect(0, 0, FIELD.w, curtain);
    c.fillRect(0, FIELD.h - curtain, FIELD.w, curtain);
    const [japanese, english] = STAGES[game.stage - 1].title.split('〜').map((part) => part.trim());
    const fade = Math.min(1, (180 - age) / 30);
    const lines = [game.stage === EXTRA_STAGE ? 'E X T R A' : `S T A G E   ${game.stage}`, japanese, english];
    const wash = c.createLinearGradient(0, 0, FIELD.w, 0);
    wash.addColorStop(0, '#080b1800'); wash.addColorStop(0.3, '#080b18bb'); wash.addColorStop(0.7, '#080b18bb'); wash.addColorStop(1, '#080b1800');
    c.globalAlpha = Math.min(1, age / 30) * fade;
    c.fillStyle = wash; c.fillRect(0, 150, FIELD.w, 128);
    lines.forEach((line, index) => {
      c.globalAlpha = Math.max(0, Math.min(1, (age - index * 30) / 30)) * fade;
      this.text(line, FIELD.w / 2, [173, 213, 253][index], [12, 29, 12][index], index === 1 ? '#fff5db' : STAGES[game.stage - 1].colors[2], 'center');
    });
    c.restore();
  }

  private repriseCutin(game: Game): void {
    const reprise = game.minervaReprise;
    if (game.phase?.pattern !== 'owlDawn' || !reprise || reprise.prayer || repriseFinalPause(reprise)) return;
    // 初回は離陸後、以後は召喚開始と同時に表示する。弾と予告は帯より手前に描く。
    const age = repriseLocal(game.phaseFrame, reprise) - repriseSummonStart(reprise);
    if (age < 0 || age >= 84) return;
    const source = REPRISES[reprise.index];
    const accent = STAGES.find(stage => stage.boss === source.boss)!.colors[2];
    const alpha = Math.min(1, age / 8, (84 - age) / 24);
    const enter = 1 - (1 - Math.min(1, age / 12)) ** 3;
    const c = this.ctx;
    c.save(); c.globalAlpha = alpha;
    c.translate((1 - enter) * -24, 0);
    c.fillStyle = '#080c20e8'; c.fillRect(12, 214, 360, 68);
    c.strokeStyle = `${accent}80`; c.lineWidth = 0.7;
    c.beginPath(); c.moveTo(12, 214.5); c.lineTo(372, 214.5); c.moveTo(12, 281.5); c.lineTo(372, 281.5); c.stroke();
    this.image(game, `${source.boss}-face`, 18, 220, 56, 56, alpha);
    this.uiText(NAMES[source.boss], 86, 234, 12, accent);
    this.uiText(source.phase.name, 86, 258, 17, '#fff5e7', 'left', 274);
    c.restore();
  }

  private cutin(game: Game): void {
    const c = this.ctx;
    const age = 100 - game.cutin;
    const enter = 1 - (1 - Math.min(1, age / 18)) ** 4;
    const leave = Math.max(0, (age - 72) / 28);
    const alpha = Math.min(1, age / 6, game.cutin / 20) * game.phaseBackgroundAlpha;
    const accent = STAGES[game.stage - 1].colors[2];
    c.save(); c.globalAlpha = alpha;
    c.beginPath(); c.rect(0, 32, FIELD.w, FIELD.h - 32); c.clip();
    c.fillStyle = '#050714aa'; c.fillRect(0, 32, FIELD.w, FIELD.h - 32);
    // 短い突入、読める静止、退場。攻撃開始の105フレーム前に消える。
    c.translate((1 - enter) * 330 - leave * 400, 0);
    const band = c.createLinearGradient(0, 80, FIELD.w, 360);
    band.addColorStop(0, '#070b20'); band.addColorStop(0.55, `${accent}cc`); band.addColorStop(1, '#10152a');
    c.fillStyle = band;
    c.beginPath(); c.moveTo(-80, 133); c.lineTo(440, 48); c.lineTo(460, 344); c.lineTo(-80, 421); c.closePath(); c.fill();
    c.strokeStyle = accent; c.lineWidth = 3;
    c.beginPath(); c.moveTo(-80, 133); c.lineTo(440, 48); c.moveTo(-80, 421); c.lineTo(460, 344); c.stroke();
    for (let i = 0; i < 13; i++) {
      const y = 105 + i * 21;
      const offset = (age * (8 + i % 4 * 3) + i * 63) % 520 - 100;
      c.strokeStyle = i % 3 ? `${accent}88` : '#ffffffcc'; c.lineWidth = i % 4 === 0 ? 2 : 0.7;
      c.beginPath(); c.moveTo(offset, y); c.lineTo(offset + 80 + i % 3 * 40, y - 17); c.stroke();
    }
    this.magic(250, 216, age * 4, accent, 100 + age * 0.3, 0.65 * alpha);
    c.save(); c.translate((1 - enter) * 140, 0);
    if (game.boss === 'etokichi') this.image(game, 'etokichi-stand', 65, 65, 315, 315, alpha);
    else this.image(game, `${game.boss}-stand`, 46, 45, 360, 420, alpha);
    c.restore();
    c.fillStyle = '#070b20dd'; c.fillRect(0, 297, FIELD.w, 88);
    c.fillStyle = accent; c.fillRect(0, 297, 5, 88);
    this.text('必殺技 / 発動', 17, 313, 10, accent);
    c.shadowColor = '#040616'; c.shadowBlur = 8;
    this.text(NAMES[game.boss!], 17, 339, 32, '#fff5db');
    c.shadowBlur = 0;
    const name = game.phase?.name ?? '';
    const size = Math.min(18, 342 / Math.max(1, name.length));
    this.text(name, 17, 369, size, '#fff');
    if (age < 24) {
      c.globalAlpha = alpha * (1 - age / 24);
      c.strokeStyle = '#fff7dc'; c.lineWidth = 6 * (1 - age / 24);
      c.beginPath(); c.arc(250, 210, 30 + age * 15, 0, Math.PI * 2); c.stroke();
    }
    c.restore();
  }

  private drawPanel(game: Game): void {
    const c = this.ctx;
    c.save();
    const rule = (y: number, alpha = 0.25) => {
      c.strokeStyle = `rgba(184,197,180,${alpha})`; c.lineWidth = 0.6;
      c.beginPath(); c.moveTo(448, y); c.lineTo(608, y); c.stroke();
    };
    const wash = c.createLinearGradient(426, 16, 626, 464);
    wash.addColorStop(0, '#20383a'); wash.addColorStop(0.6, '#142329'); wash.addColorStop(1, '#1c2b30');
    c.fillStyle = '#0b141d'; c.fillRect(426, 16, 199, 448);
    c.fillStyle = wash; c.fillRect(430, 19, 192, 441);
    c.strokeStyle = '#526c66'; c.lineWidth = 1; c.strokeRect(430.5, 19.5, 191, 440);
    c.strokeStyle = '#314b4b'; c.beginPath(); c.moveTo(441, 23); c.lineTo(441, 456); c.stroke();
    for (let y = 45; y < 458; y += 33) {
      c.fillStyle = '#09171e'; c.beginPath(); c.ellipse(434, y, 2, 3.5, 0, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#a4ac91'; c.lineWidth = 1.6; c.beginPath(); c.ellipse(431, y - 1, 5, 2.8, -0.16, Math.PI * 0.2, Math.PI * 1.85); c.stroke();
    }
    for (let y = 138; y <= 374; y += 19) rule(y, 0.07);
    notebookBookmark(c, 598, 34, 12, 30, '#9b697a');
    this.uiText('owlery', 448, 38, 10, '#a1b6ad');
    this.text('みみこの冒険ノート', 448, 59, 13, '#f0dfbb');
    if (game.stage === EXTRA_STAGE) {
      this.uiText('EXTRA', 528, 93, 12, '#ecd187', 'center');
    }
    for (let i = 0; game.stage !== EXTRA_STAGE && i < STORY_STAGE_COUNT; i++) {
      const x = 456 + i * 34; const current = i === game.stage - 1;
      if (i < STORY_STAGE_COUNT - 1) {
        c.strokeStyle = i < game.stage - 1 ? '#9ca891' : '#3b5159'; c.lineWidth = 0.6;
        c.beginPath(); c.moveTo(x + 8, 87); c.lineTo(x + 26, 87); c.stroke();
      }
      notebookStar(c, x, 87, current ? 8 : 5, current ? '#f1dda9' : i < game.stage - 1 ? '#a1bda8' : '#536579');
    }
    const room = STAGES[game.stage - 1].title.split(' 〜 ')[0];
    const finaleBonus = game.phase?.pattern === 'owlDawn' && game.phaseFrame >= 150;
    this.uiText(room, 528, finaleBonus ? 104 : 111, 10, '#a1b6ad', 'center');
    if (finaleBonus) {
      const failed = game.hitDuringSpell || game.bombUsed || game.pendingHit >= 0;
      this.uiText(failed ? 'Failed' : `BONUS  ${game.spellBonus.toLocaleString()}`, 528, 119, 9, failed ? '#ff9da8' : '#ffe0aa', 'center');
    }
    rule(126, 0.3);
    this.uiText('今回のスコア', 448, 143, 9, '#a1b6ad');
    this.uiText(game.score.toLocaleString(), 608, 166, 22, '#f0e1bf', 'right', 160);
    this.uiText('最高記録', 448, 191, 9, '#a1b6ad');
    this.uiText(game.highScore.toLocaleString(), 608, 191, 10, '#bdccc5', 'right', 106);
    rule(206, 0.3);
    this.uiText('残り回数', 448, 221, 10, '#dfc4d4');
    const lives = Math.max(0, game.lives + 1);
    if (!lives) this.uiText('0', 456, 242, 15, '#a0afaa');
    // 7→8→9回のエクステンドでも絵の数が減らないよう、最初から7個で打ち止める。
    for (let i = 0; i < Math.min(7, lives); i++) notebookOwl(c, game.images[`${game.player}-sprite`], 457.5 + i * 20, 240.5, 19);
    if (lives > 7) this.uiText(`+${lives - 7}`, 608, 241, 11, '#e8ccda', 'right', 17);
    this.uiText('ボム', 448, 269, 10, '#bfdcbf');
    for (let i = 0; i < MAX_BOMBS; i++) notebookBomb(c, 456 + i * 20, 289, 7, i < game.bombs);
    this.uiText('ショット強度', 448, 322, 10, '#c2d0c8');
    this.uiText(game.awakened ? '最高形態' : game.power >= MAX_POWER ? 'MAX' : `${game.power.toFixed(2)} / ${MAX_POWER}`, 608, 322, 10, '#efdfb9', 'right');
    for (let i = 0; i < MAX_POWER; i++) {
      c.save();
      if (game.awakened) { c.shadowColor = '#ffd36f'; c.shadowBlur = 10 + Math.sin(game.frame * 0.09 + i) * 4; }
      notebookFeather(c, 462 + i * 32, 350, 0.66, Math.max(0, Math.min(1, game.power - i)), false, game.awakened);
      if (game.awakened) notebookStar(c, 470 + i * 32, 338, 2.5 + Math.sin(game.frame * 0.09 + i), '#fff4d1');
      c.restore();
    }
    rule(382, 0.3);
    if (game.vimMovementActive) {
      this.text('HJKLで移動', 448, 400, 13, '#f0dfbb');
      this.uiText('矢印キー無効', 608, 400, 9, '#d9b9c9', 'right');
      for (const [i, key] of ['H', 'J', 'K', 'L'].entries()) {
        const x = 462 + i * 44;
        const held = game.keys.has(`Key${key}`);
        this.uiText(key, x, 425, 18, held ? '#fff4b7' : '#f0dfbb', 'center');
        this.uiText(['←', '↓', '↑', '→'][i], x, 447, 17, held ? '#fff4b7' : '#bdccc5', 'center');
      }
    } else {
      this.image(game, `${game.player}-face`, 444, 390, 52, 52);
      this.text('集めた記録', 504, 401, 11, '#d9c5a0');
      for (let i = 0; i < RECORDS.length; i++) notebookPage(c, 512 + i * 21, 424, i < game.collectedRecords.length);
      this.uiText(`${game.collectedRecords.length} / ${RECORDS.length}`, 608, 448, 9, '#a1b6ad', 'right');
    }
    c.restore();
  }

  private battleComment(game: Game): void {
    const c = this.ctx, [bx, by] = game.bossXY;
    const age = game.battleCommentDuration - game.battleCommentFrames;
    const reveal = Math.min(1, age / BATTLE_COMMENT_REVEAL_FRAMES), fade = Math.min(1, game.battleCommentFrames / BATTLE_COMMENT_FADE_FRAMES);
    const ease = reveal * reveal * (3 - 2 * reveal);
    c.save(); c.globalAlpha = Math.min(ease, fade * fade * (3 - 2 * fade));
    c.font = '12px "Hiragino Kaku Gothic ProN", sans-serif';
    const maxWidth = game.battleComment!.text.includes('\n') ? 208 : 172;
    const rows = wrapBattleComment(game.battleComment!.text, maxWidth - 16, text => c.measureText(text).width);
    const width = Math.max(124, Math.min(maxWidth, Math.ceil(Math.max(...rows.map(text => c.measureText(text).width))) + 16));
    const height = rows.length * 16 + 10;
    const x = Math.max(6, Math.min(FIELD.w - width - 6, bx - width / 2)), y = Math.max(36, by - 48 - height) + (1 - ease) * 6;
    const tailX = Math.max(x + 10, Math.min(x + width - 10, bx)), tipY = by - 36;
    c.fillStyle = '#120c28d9'; c.strokeStyle = '#d5ace699'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(x + 4, y); c.lineTo(x + width - 4, y); c.quadraticCurveTo(x + width, y, x + width, y + 4);
    c.lineTo(x + width, y + height - 4); c.quadraticCurveTo(x + width, y + height, x + width - 4, y + height);
    c.lineTo(tailX + 5, y + height); c.lineTo(bx, tipY); c.lineTo(tailX - 5, y + height);
    c.lineTo(x + 4, y + height); c.quadraticCurveTo(x, y + height, x, y + height - 4);
    c.lineTo(x, y + 4); c.quadraticCurveTo(x, y, x + 4, y); c.closePath(); c.fill(); c.stroke();
    const silent = game.battleComment!.text === '……';
    c.fillStyle = '#fff2dd'; c.textAlign = silent ? 'center' : 'left'; c.textBaseline = 'top'; c.shadowBlur = 0;
    rows.forEach((text, i) => { c.fillText(text, silent ? x + width / 2 : x + 8, y + 6 + i * 16); }); c.restore();
  }

  private drawDialogue(game: Game): void {
    const c = this.ctx;
    const line = game.lines[game.lineIndex]; if (!line) return;
    const opponent = game.boss;
    c.fillStyle = '#080915aa'; c.fillRect(FIELD.x, FIELD.y, FIELD.w, FIELD.h);
    this.image(game, `${game.player}-stand`, 30, 135, 168, 250, line.who === game.player ? 0.9 : 0.34);
    if (opponent === 'etokichi') this.image(game, 'etokichi-stand', 192, 93, 220, 220, line.who === opponent ? 0.95 : 0.34);
    else if (opponent) this.image(game, `${opponent}-stand`, 242, 87, 170, 275, line.who === opponent ? 0.95 : 0.34);
    c.fillStyle = '#100f2ee8'; c.fillRect(39, 330, 369, 110);
    c.strokeStyle = '#c4a8e9'; c.strokeRect(39, 330, 369, 110);
    this.text(line.who === game.player ? PLAYER_NAMES[game.player] : opponent ? NAMES[opponent] : '', 54, 350, 16, '#fbe8b9');
    this.wrapText(line.text, 53, 379, 340, 16);
    this.text('Z ▶   Ctrl 早送り', 397, 429, 10, '#aaa5c4', 'right');
  }

  private wrapText(value: string, x: number, y: number, width: number, size: number): void {
    const c = this.ctx;
    c.font = `${size}px "Hiragino Mincho ProN", "Yu Mincho", serif`;
    wrapDialogue(value, width, (text) => c.measureText(text).width).forEach((line, row) => {
      this.text(line, x, y + row * 22, size);
    });
  }

  private drawOverlay(game: Game): void {
    const c = this.ctx; c.fillStyle = '#080615cf';
    if (ultimateCutin(game.boss, game.phase?.pattern) && game.cutin > 0) c.fillRect(0, 0, 640, 480);
    else c.fillRect(32, 16, 384, 448);
    if (game.scene === 'clear') {
      const extra = game.stage === EXTRA_STAGE;
      this.text(extra ? 'EXTRA CLEAR' : 'この階の勝負、勝ったの！', 224, 115, 24, '#ffebc2', 'center');
      const record = extra ? EXTRA_RECORD : RECORDS[game.stage - 1];
      this.card(56, 162, 336, 145, '#1e2837', '#64766a');
      this.uiText(record.title, 72, 184, 15, '#eadbb9', 'left', 300);
      record.lines.forEach((line, i) => { this.uiText(line, 72, 224 + i * 25, 12, '#d8ded4', 'left', 300); });
      this.uiText(`クリアボーナス  ${game.clearBonus.toLocaleString()}`, 224, 345, 14, '#fff', 'center');
      this.uiText(game.practice || extra ? 'Z  タイトルへ' : game.stage === STORY_STAGE_COUNT ? 'Z  エンディングへ' : 'Z  次の階へ', 224, 399, 13, '#e0d4f8', 'center');
    }
    if (game.scene === 'pause') { this.text('PAUSE', 224, 139, 32, '#ffebc2', 'center'); this.overlayMenu(['再開', 'タイトルへ戻る', 'やり直し'], game.menu); }
    if (game.scene === 'gameover') { this.text('GAME OVER', 224, 139, 32, '#ffb9c8', 'center'); this.overlayMenu(['コンティニュー', 'タイトルへ戻る'], game.menu); }
  }

  private overlayMenu(entries: string[], selected: number): void {
    entries.forEach((entry, i) => { this.text(`${selected === i ? '◆  ' : '    '}${entry}`, 224, 222 + i * 39, 18, selected === i ? '#ffebc2' : '#aea8c5', 'center'); });
  }

  private drawLetter(): void {
    const c = this.ctx; c.save();
    c.fillStyle = '#080915bb'; c.fillRect(32, 16, 384, 448);
    c.fillStyle = '#f4edda'; c.fillRect(56, 88, 336, 280); c.strokeStyle = '#b9ac87'; c.strokeRect(56.5, 88.5, 335, 279);
    c.fillStyle = '#3d3540'; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    c.font = '20px "Hiragino Mincho ProN", serif'; c.fillText(INVITATION[0], 82, 135);
    c.font = '17px "Hiragino Mincho ProN", serif'; INVITATION.slice(1).forEach((line, i) => { c.fillText(line, 82, 185 + i * 33); });
    c.font = '12px "Hiragino Sans", sans-serif'; c.fillStyle = '#716773'; c.fillText('Z　進む', 314, 348); c.restore();
  }

  private drawEnding(game: Game): void {
    const c = this.ctx; const gradient = c.createLinearGradient(0, 0, 640, 480);
    const dawn = game.scene === 'credits' ? 1 : Math.min(1, game.endingFrame / 600);
    const blend = (night: number[], morning: number[], progress = dawn) => `rgb(${night.map((value, i) => Math.round(value + (morning[i] - value) * progress)).join(',')})`;
    gradient.addColorStop(0, blend([40, 38, 68], [226, 164, 126]));
    gradient.addColorStop(1, blend([62, 49, 80], [250, 218, 166]));
    c.fillStyle = gradient; c.fillRect(0, 0, 640, 480);
    this.stars(game.frame, 640, 480, 0.45 * (1 - dawn));
    if (game.scene === 'ending') {
      const transition = Math.max(0, Math.min(1, (game.endingFrame - 300) / 120));
      const ink = blend([255, 241, 203], [60, 40, 60], transition);
      const shadow = 4 * (1 - transition);
      this.image(game, `${game.player}-stand`, 30, 58, 230, 365, 0.85);
      game.endingLines.forEach((line, i) => { c.globalAlpha = game.endingLineAlpha(i); this.text(line, 266, 146 + i * 44, 14, ink, 'left', shadow); });
      c.globalAlpha = 1;
      this.fade(game.endingExitAlpha, '#f5efe1');
    } else this.drawCredits(game);
  }

  private drawCredits(game: Game): void {
    const frame = game.creditsFrame;
    const c = this.ctx, { scene, index, local, progress, alpha } = creditsScene(frame);
    c.save(); c.globalAlpha = 1; c.fillStyle = '#f5efe1'; c.fillRect(0, 0, 640, 480); c.globalAlpha = alpha;
    const image = game.images[`credits-${scene.art}`];
    if (image?.complete && image.naturalWidth) {
      const zoom = Math.max(640 / image.naturalWidth, 480 / image.naturalHeight) * (index < 11 ? 1 + progress * 0.025 : 1);
      const width = image.naturalWidth * zoom, height = image.naturalHeight * zoom;
      c.drawImage(image, (640 - width) / 2, (480 - height) / 2, width, height);
    }
    const text = (value: string, x: number, y: number, size: number, color = '#49392f') => {
      c.font = `${size}px "Hiragino Sans", sans-serif`; c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText(value, x, y);
    };
    if ('cast' in scene) {
      const paper = c.createLinearGradient(0, 378, 0, 480);
      paper.addColorStop(0, '#f5efe100'); paper.addColorStop(0.45, '#f5efe18c'); paper.addColorStop(1, '#f5efe1e6');
      c.fillStyle = paper; c.fillRect(0, 378, 640, 102);
      text('出演', 320, 428, 11, '#665344');
      text(scene.cast, 320, 451, 21);
      text(index === 4 ? 'エトキチの大冒険より' : 'チーム owlery', 320, 472, 10);
    } else if (index < 4) {
      // 絵の切り替えをまたいで、制作スタッフは1本のロールとして流す。
      c.globalAlpha = 1;
      const paper = c.createLinearGradient(340, 0, 640, 0);
      paper.addColorStop(0, '#f5efe100'); paper.addColorStop(0.55, '#f5efe1d9'); paper.addColorStop(1, '#f5efe1f2');
      c.fillStyle = paper; c.fillRect(0, 0, 640, 480);
      const support = 90 + CREDITS_STAFF.length * 66;
      const height = support + 140;
      const top = 500 - frame / CREDITS_STAFF_FRAMES * (height + 530);
      const rollText = (value: string, offset: number, size: number) => {
        const y = top + offset;
        c.globalAlpha = Math.max(0, Math.min(1, (y - 16) / 32, (472 - y) / 32));
        text(value, 510, y, size);
      };
      rollText(GAME_TITLE, 0, 27); rollText('制作スタッフ', 30, 11);
      CREDITS_STAFF.forEach((row, i) => { rollText(row.role, 90 + i * 66, 11); rollText(row.name, 113 + i * 66, 12); });
      rollText('制作支援', support + 10, 11); rollText('Codex・Claude Code・Gemini', support + 33, 11);
      rollText('画像生成　Codex内蔵imagegen', support + 55, 10); rollText('BGM生成　Lyria 3.5', support + 76, 11);
    } else {
      text('主演', 504, 303, 12); text('みみこ', 504, 333, 24); text('チーム owlery', 504, 358, 10);
      if (local >= 240) {
        c.globalAlpha = alpha * Math.min(1, (local - 240) / 90);
        const paper = c.createLinearGradient(0, 412, 0, 480); paper.addColorStop(0, '#f5efe100'); paper.addColorStop(1, '#f5efe1e6');
        c.fillStyle = paper; c.fillRect(0, 412, 640, 68); text('遊んでくれたあなたへ、ありがとう。', 320, 455, 13);
      }
    }
    c.restore(); this.fade(creditsFade(frame), '#080817');
  }
}
