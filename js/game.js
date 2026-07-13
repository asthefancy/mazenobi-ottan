// 状態機械: title → open → topping → mix → stretch → eat → result
// 画面はDOMオーバーレイ、シーンはCanvasに描く。

import * as sfx from './sfx.js';
import { TOPPINGS, MAX_TOPPINGS, toppingById } from './toppings.js';
import { taste, stretchPotential, totalScore, recipeCode, titleFor, comparisonFor, COMPARISONS, validateResult } from './score.js';
import { MixTracker, stageFor } from './mixing.js';
import { Rope, drawRope } from './rope.js';
import * as art from './art.js';
import * as storage from './storage.js';
import { buildShareText, openXIntent, shareImage } from './share.js';

export const W = 540;
export const H = 960;
const BOWL = { cx: 270, cy: 660, rx: 190, ry: 95 };
const PX_PER_CM = 2;          // のばしシーンの縮尺
const TELL_RATIO = 0.85;      // 糸が震え始める割合
const TARE_UNLOCK = 150;      // タレボタンが出る混ぜ回数

export class Game {
  constructor() {
    this.state = 'title';
    this.t = 0;
    this.timeScale = 1;
    this.beans = art.makeBeans();
    this.pointer = { x: 0, y: 0, down: false };
    this.particles = [];
    this.run = null;
    this.dom = {};
    this.expr = 'normal';
    this.hintTimer = 0;
    this.initDom();
    this.enterTitle();
  }

  // ---------- DOM ----------
  el(id) { return document.getElementById(id); }

  initDom() {
    const ids = ['screen-title', 'screen-topping', 'hud-mix', 'hud-stretch', 'screen-result',
      'btn-start', 'btn-mix-start', 'btn-tare', 'btn-stop', 'btn-share-x', 'btn-share-img',
      'btn-retry', 'btn-change', 'title-best', 'topping-grid', 'topping-count', 'mix-counter',
      'mix-hint', 'stretch-cm', 'stretch-hint', 'res-cm', 'res-compare', 'res-taste',
      'res-score', 'res-title', 'res-recipe', 'res-newbest', 'res-badge', 'btn-mute'];
    for (const id of ids) this.dom[id] = this.el(id);

    // サウンド切替（設定復元→トグル）
    const applyMute = m => {
      sfx.setMuted(m);
      this.dom['btn-mute'].textContent = m ? '🔇' : '🔊';
    };
    applyMute(storage.loadMuted());
    this.dom['btn-mute'].addEventListener('click', () => {
      const m = !sfx.isMuted();
      applyMute(m);
      storage.saveMuted(m);
      if (!m) { sfx.unlock(); sfx.tick(); }
    });

    this.dom['btn-start'].addEventListener('click', () => { sfx.unlock(); sfx.tick(); this.enterOpen(); });
    this.dom['btn-mix-start'].addEventListener('click', () => { sfx.tick(); this.enterMix(); });
    this.dom['btn-tare'].addEventListener('click', () => this.pourTare());
    this.dom['btn-stop'].addEventListener('click', () => { sfx.tick(); this.enterStretch(); });
    this.dom['btn-retry'].addEventListener('click', () => { sfx.tick(); this.enterMix(); });
    this.dom['btn-change'].addEventListener('click', () => { sfx.tick(); this.enterTopping(); });
    this.dom['btn-share-x'].addEventListener('click', () => openXIntent(buildShareText(this.lastResult)));
    this.dom['btn-share-img'].addEventListener('click', () => shareImage(this.lastResult, buildShareText(this.lastResult)));

    // トッピンググリッド生成
    const grid = this.dom['topping-grid'];
    this.selected = new Set();
    for (const t of TOPPINGS) {
      const btn = document.createElement('button');
      btn.className = 'top-btn';
      btn.dataset.id = t.id;
      btn.innerHTML = `<span class="swatch" style="background:${t.color}"></span>` +
        `<span><span class="t-name">${t.name}</span><span class="t-desc">${t.desc}</span></span>`;
      btn.addEventListener('click', () => this.toggleTopping(t.id, btn));
      grid.appendChild(btn);
    }
  }

  show(id) { this.dom[id].classList.remove('hidden'); }
  hide(id) { this.dom[id].classList.add('hidden'); }
  showOnly(id) {
    // 状態遷移の共通処理: 前の状態から押しっぱなしの指を「所有権なし」に戻す
    this.pointer.down = false;
    for (const s of ['screen-title', 'screen-topping', 'hud-mix', 'hud-stretch', 'screen-result']) {
      s === id ? this.show(s) : this.hide(s);
    }
  }

  toggleTopping(id, btn) {
    if (this.selected.has(id)) {
      this.selected.delete(id);
      btn.classList.remove('selected');
    } else {
      if (this.selected.size >= MAX_TOPPINGS) { sfx.tick(); return; }
      this.selected.add(id);
      btn.classList.add('selected');
      sfx.pop();
    }
    this.dom['topping-count'].textContent = `えらんだ: ${this.selected.size}/${MAX_TOPPINGS}（いれなくてもOK）`;
  }

  // ---------- 状態遷移 ----------
  enterTitle() {
    this.state = 'title';
    this.expr = 'normal';
    this.showOnly('screen-title');
    const best = storage.loadBest();
    this.dom['title-best'].textContent = best
      ? `じこベスト: ${best.score.toLocaleString('ja-JP')}（${best.L}cm）《${best.title}》`
      : 'はじめての納豆、まぜてみよう';
  }

  enterOpen() {
    this.state = 'open';
    this.openRatio = 0;
    this.opened = false;
    this.expr = 'waku';
    this.showOnly('__none__'); // 全オーバーレイを隠してCanvas演出のみに
  }

  enterTopping() {
    this.state = 'topping';
    this.expr = 'waku';
    this.showOnly('screen-topping');
    this.dom['topping-count'].textContent = `えらんだ: ${this.selected.size}/${MAX_TOPPINGS}（いれなくてもOK）`;
  }

  enterMix() {
    this.state = 'mix';
    this.run = {
      ids: [...this.selected],
      N: 0, nt: null, L: 0, P: 0, snapped: false,
      startedAt: performance.now(),
    };
    this.mixer = new MixTracker(BOWL.cx, BOWL.cy);
    this.expr = 'normal';
    this.stir = 0;
    this.showOnly('hud-mix');
    this.hide('btn-tare');
    this.dom['mix-counter'].innerHTML = '0<span class="unit">かい</span>';
    this.dom['mix-hint'].textContent = stageFor(0).hint;
  }

  pourTare() {
    if (!this.run || this.run.nt != null) return;
    this.run.nt = this.mixer.count;
    sfx.tare();
    this.hide('btn-tare');
    this.dom['mix-hint'].textContent = 'タレとうにゅう！ さらにまぜる…';
    this.hintTimer = 1.6;
  }

  enterStretch() {
    const r = this.run;
    r.N = this.mixer.count;
    r.P = stretchPotential(r.N, r.ids);
    this.state = 'stretch';
    this.holding = false;
    this.holdTime = 0;
    this.finalized = false;
    this.telling = false;
    this.snapTimer = 0;
    this.expr = 'normal';
    this.rope = new Rope(270, 830, 830, 18);
    this.showOnly('hud-stretch');
    this.dom['stretch-cm'].innerHTML = '0<span class="unit">cm</span>';
    this.dom['stretch-hint'].textContent = 'ながおしで そーっと のばす…';
  }

  finalizeStretch(snapped) {
    if (this.finalized) return;
    this.finalized = true;
    const r = this.run;
    r.snapped = snapped;
    if (snapped) {
      r.L = r.P * 0.5;
      this.expr = 'pecho';
      sfx.putsun();
      navigator.vibrate?.(90);
      this.spawnSnapParticles();
      this.timeScale = 0.25;
      this.snapTimer = 0.9; // 実時間でこれだけスローモーション
    } else {
      sfx.fix();
      this.expr = 'bliss';
      this.snapTimer = 0.5;
    }
    this.dom['stretch-hint'].textContent = snapped ? 'ぷつん……！' : 'きろく かくてい！';
    this.dom['stretch-cm'].innerHTML = `${Math.floor(r.L)}<span class="unit">cm</span>`;
  }

  // いただきます演出: 一口たべて「んまーっ！」→結果へ。タップでスキップ可
  enterEat() {
    this.state = 'eat';
    this.timeScale = 1;
    this.eatT = 0;
    this.moguCount = 0;
    this.unmaDone = false;
    this.expr = this.run.snapped ? 'pecho' : 'waku';
    this.showOnly('__none__');
  }

  enterResult() {
    const r = this.run;
    this.timeScale = 1;
    const T = taste(r.N, r.nt, r.ids);
    const score = totalScore(r.N, r.nt, r.ids, r.L);
    const Ldisp = Math.floor(r.L);
    const title = titleFor(score);
    const comparison = comparisonFor(Ldisp);
    const recipe = recipeCode(r.N, r.nt, r.ids);

    const resultRecord = { score, L: Ldisp, taste: Math.round(T), recipe, title };
    // 自己検証（Phase 2でサーバ側にも同じ式を置く。壊れた結果をベストに残さない）
    const valid = validateResult(r.N, r.nt, r.ids, r.L);
    const newBest = valid && storage.saveBestIfBetter(resultRecord);
    storage.addPlay();
    storage.totalMixes(r.N);
    const badges = storage.unlockBadges({ N: r.N, nt: r.nt, ids: r.ids, snapped: r.snapped, score, L: r.L });

    this.lastResult = {
      L: Ldisp, taste: Math.round(T), score, title, comparison, recipe,
      snapped: r.snapped, newBest,
    };

    this.state = 'result';
    this.expr = r.snapped ? 'pecho' : (newBest ? 'cry' : 'bliss');
    if (newBest) sfx.fanfare();

    const d = this.dom;
    d['res-cm'].textContent = Ldisp;
    d['res-compare'].textContent = `${comparison}級`;
    d['res-taste'].textContent = Math.round(T);
    d['res-score'].textContent = score.toLocaleString('ja-JP');
    d['res-title'].textContent = title;
    d['res-recipe'].textContent = recipe;
    d['res-newbest'].classList.toggle('hidden', !newBest);
    if (badges.length) {
      d['res-badge'].textContent = `かくしバッジ解除: ${badges.map(b => b.name).join('・')}`;
      d['res-badge'].classList.remove('hidden');
    } else {
      d['res-badge'].classList.add('hidden');
    }
    this.showOnly('screen-result');
  }

  // ---------- 入力 ----------
  onPointerDown(x, y) {
    this.pointer = { x, y, down: true };
    sfx.unlock();
    if (this.state === 'open' && !this.opened) {
      this.opened = true;
      sfx.peri();
    } else if (this.state === 'mix') {
      this.mixer.pointerDown(x, y);
    } else if (this.state === 'stretch' && !this.finalized) {
      this.holding = true;
      this.holdTime = 0;
      sfx.stretchStart();
      this.dom['stretch-hint'].textContent = 'はなすと きろく！';
    } else if (this.state === 'eat') {
      this.enterResult(); // 演出スキップ
    }
  }

  onPointerMove(x, y) {
    this.pointer.x = x;
    this.pointer.y = y;
    if (this.state === 'mix' && this.pointer.down) {
      const before = this.mixer.count;
      const added = this.mixer.pointerMove(x, y);
      if (added > 0) {
        const N = this.mixer.count;
        sfx.nucha(N);
        if (Math.floor(before / 100) !== Math.floor(N / 100)) navigator.vibrate?.(12);
        this.onMixCountChanged(N);
      }
    }
  }

  onPointerUp() {
    this.pointer.down = false;
    if (this.state === 'mix') this.mixer.pointerUp();
    if (this.state === 'stretch' && this.holding && !this.finalized) {
      this.holding = false;
      this.finalizeStretch(false);
    }
  }

  // OSジェスチャ介入で切れた場合は「離した」扱いにせず、のばしを中断状態に戻す
  onPointerCancel() {
    this.pointer.down = false;
    if (this.state === 'mix') this.mixer.pointerUp();
    if (this.state === 'stretch' && this.holding && !this.finalized) {
      this.holding = false;
      this.telling = false;
      sfx.stretchStop();
      this.dom['stretch-hint'].textContent = 'ながおしで そーっと のばす…';
    }
  }

  onMixCountChanged(N) {
    this.dom['mix-counter'].innerHTML = `${N}<span class="unit">かい</span>`;
    if (N >= TARE_UNLOCK && this.run.nt == null) this.show('btn-tare');
    if (this.hintTimer <= 0) {
      const stage = stageFor(N);
      this.dom['mix-hint'].textContent = stage.hint;
      this.expr = stage.expr;
    }
  }

  // ---------- 更新 ----------
  update(rdt) {
    // rdt=実時間。スローモーション中は描画用dtを縮める
    const dt = Math.min(rdt, 0.05) * this.timeScale;
    this.t += dt;
    if (this.hintTimer > 0) this.hintTimer -= rdt;

    switch (this.state) {
      case 'open': {
        if (this.opened) {
          this.openRatio = Math.min(1, this.openRatio + rdt * 2.2);
          if (this.openRatio >= 1) this.enterTopping();
        }
        break;
      }
      case 'mix': {
        this.mixer.update(rdt);
        // かき混ぜ強度（スピードに追従してなめらかに）。上限70回/秒の7割で全開
        const target = Math.min(1, this.mixer.speed / 50);
        this.stir += (target - this.stir) * Math.min(1, rdt * 6);
        break;
      }
      case 'stretch': {
        const r = this.run;
        if (this.holding && !this.finalized) {
          this.holdTime += dt;
          const v = 60 + 90 * this.holdTime; // だんだん速くなる（cm/s）
          r.L = Math.min(r.P, r.L + v * dt);
          const ratio = r.P > 0 ? r.L / r.P : 1;
          sfx.stretchUpdate(ratio);
          if (ratio >= TELL_RATIO && !this.telling) {
            this.telling = true;
            navigator.vibrate?.(40);
            this.expr = 'tense';
            this.dom['stretch-hint'].textContent = '！！ ゆれてる…！！';
          }
          this.rope.shake = ratio >= TELL_RATIO ? (ratio - TELL_RATIO) / (1 - TELL_RATIO) : 0;
          if (r.L >= r.P) this.finalizeStretch(true);
          this.dom['stretch-cm'].innerHTML = `${Math.floor(r.L)}<span class="unit">cm</span>`;
        }
        // 糸の物理
        const topY = 830 - r.L * PX_PER_CM;
        this.rope.setEnds(270, 830, 270 + Math.sin(this.t * 2) * 4, topY);
        this.rope.step(Math.max(dt, 0.001));
        // 確定後は少し待って、いただきます演出へ
        if (this.finalized) {
          this.snapTimer -= rdt;
          if (this.snapTimer <= 0.45 && this.timeScale < 1) this.timeScale = 1;
          if (this.snapTimer <= 0) this.enterEat();
        }
        break;
      }
      case 'eat': {
        this.eatT += rdt;
        const T_MOGU = 0.7, T_UNMA = 1.7, T_END = 2.3;
        if (this.eatT >= T_MOGU && this.eatT < T_UNMA) {
          this.expr = 'mogu';
          // 0.35秒ごとにもぐもぐSE
          const n = Math.floor((this.eatT - T_MOGU) / 0.35) + 1;
          if (n > this.moguCount) { this.moguCount = n; sfx.mogu(); }
        } else if (this.eatT >= T_UNMA && !this.unmaDone) {
          this.unmaDone = true;
          this.expr = 'bliss';
          sfx.unma();
          this.spawnUnmaParticles();
        }
        if (this.eatT >= T_END) this.enterResult();
        break;
      }
    }
    this.updateParticles(dt);
  }

  spawnUnmaParticles() {
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 60 + Math.random() * 140;
      this.particles.push({
        x: 270 + (Math.random() - 0.5) * 40,
        y: 460,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 90,
        life: 0.7 + Math.random() * 0.4,
        size: 3 + Math.random() * 4,
      });
    }
  }

  spawnSnapParticles() {
    const r = this.run;
    const topY = 830 - r.L * PX_PER_CM;
    const camOff = this.cameraOffset();
    for (let i = 0; i < 26; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 80 + Math.random() * 260;
      this.particles.push({
        x: 270 + (Math.random() - 0.5) * 30,
        y: topY + camOff + Math.random() * (830 - topY) * 0.5,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 120,
        life: 1 + Math.random() * 0.6,
        size: 4 + Math.random() * 7,
      });
    }
  }

  updateParticles(dt) {
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 700 * dt;
    }
    this.particles = this.particles.filter(p => p.life > 0);
  }

  cameraOffset() {
    if (this.state !== 'stretch' || !this.run) return 0;
    const topY = 830 - this.run.L * PX_PER_CM;
    return Math.max(0, 260 - topY); // 糸の先端が画面上部260pxより上に行かないよう追従
  }

  // ---------- 描画 ----------
  draw(ctx) {
    // 背景（畳っぽい横じま）
    ctx.fillStyle = '#fdf6e6';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(201,162,75,0.12)';
    for (let y = 0; y < H; y += 48) ctx.fillRect(0, y, W, 22);

    switch (this.state) {
      case 'title': this.drawTitleScene(ctx); break;
      case 'open': this.drawOpenScene(ctx); break;
      case 'topping': this.drawToppingScene(ctx); break;
      case 'mix': this.drawMixScene(ctx); break;
      case 'stretch': this.drawStretchScene(ctx); break;
      case 'eat': this.drawEatScene(ctx); break;
      case 'result': this.drawResultScene(ctx); break;
    }

    // 断裂パーティクル（豆コンフェッティ）
    for (const p of this.particles) {
      ctx.globalAlpha = Math.min(1, p.life);
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.size, p.size * 0.75, p.life * 5, 0, Math.PI * 2);
      ctx.fillStyle = '#c9a24b';
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  toppingColors() {
    return (this.run ? this.run.ids : [...this.selected]).map(id => toppingById(id).color);
  }

  drawTitleScene(ctx) {
    const bounce = Math.abs(Math.sin(this.t * 2.2)) * 12;
    art.drawOttan(ctx, 270, 430 - bounce, 1.0, 'waku', this.t);
    // 丼は画面下端にちょこっとだけ覗かせる（ボタン類と重ねない）
    art.drawBowl(ctx, 270, 952, 215, 85);
    art.drawNatto(ctx, 270, 952, 215, 85, this.beans, 60, 0.04, [], this.t, null);
  }

  drawOpenScene(ctx) {
    art.drawOttan(ctx, 270, 300, 1.0, 'waku', this.t);
    art.drawPack(ctx, 270, 560, 320, this.openRatio, this.t);
    if (!this.opened) {
      ctx.font = 'bold 26px "Hiragino Maru Gothic ProN", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#5a3d24';
      ctx.fillText('タップで あける！', 270, 780 + Math.sin(this.t * 4) * 6);
    }
  }

  drawToppingScene(ctx) {
    art.drawBowl(ctx, BOWL.cx, 800, BOWL.rx * 0.8, BOWL.ry * 0.8);
    art.drawNatto(ctx, BOWL.cx, 800, BOWL.rx * 0.8, BOWL.ry * 0.8, this.beans, 0, 0, this.toppingColors(), this.t, null);
  }

  drawMixScene(ctx) {
    const N = this.mixer.count;
    art.drawOttan(ctx, 270, 330, 0.95, this.expr, this.t);
    art.drawBowl(ctx, BOWL.cx, BOWL.cy, BOWL.rx, BOWL.ry);
    const stirPos = this.pointer.down ? { x: this.pointer.x, y: this.pointer.y } : null;
    art.drawNatto(ctx, BOWL.cx, BOWL.cy, BOWL.rx, BOWL.ry, this.beans, N, this.stir, this.toppingColors(), this.t, stirPos);
    if (this.run && this.run.nt != null) {
      // タレのツヤ
      ctx.beginPath();
      ctx.ellipse(BOWL.cx, BOWL.cy, BOWL.rx * 0.7, BOWL.ry * 0.62, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(120,70,20,0.14)';
      ctx.fill();
    }
    if (stirPos) art.drawChopsticks(ctx, stirPos.x, stirPos.y, -0.4 + Math.sin(this.t * 10) * 0.1);
  }

  drawStretchScene(ctx) {
    const r = this.run;
    const off = this.cameraOffset();
    ctx.save();
    ctx.translate(0, off);

    // 実物比較の目盛り
    for (const c of COMPARISONS) {
      if (c.cm < 8) continue;
      const y = 830 - c.cm * PX_PER_CM;
      if (y + off < -40 || y + off > H + 40) continue;
      art.drawComparisonTick(ctx, 30, y, `${c.label}（${c.cm}cm）`);
    }

    // 丼
    art.drawBowl(ctx, 270, 860, BOWL.rx, BOWL.ry);
    art.drawNatto(ctx, 270, 860, BOWL.rx, BOWL.ry, this.beans, r.N, 0.02, this.toppingColors(), this.t, null);

    // 糸
    const whiteness = this.rope.shake;
    drawRope(ctx, this.rope, { baseWidth: 12 - Math.min(6, (r.L / Math.max(r.P, 1)) * 6), whiteness });

    // 箸とおったんちゃん（糸の先端を持って浮く）
    const topY = 830 - r.L * PX_PER_CM;
    const shakeX = whiteness > 0 ? (Math.random() - 0.5) * whiteness * 10 : 0;
    art.drawChopsticks(ctx, 270 + 40 + shakeX, topY - 10, -1.1);
    art.drawOttan(ctx, 270 + 95 + shakeX, topY - 55, 0.62, this.finalized ? this.expr : (this.telling ? 'tense' : 'waku'), this.t);

    ctx.restore();
  }

  drawEatScene(ctx) {
    const et = this.eatT;
    const r = this.run;
    // 丼（下）と食べかけの納豆
    art.drawBowl(ctx, 270, 860, BOWL.rx, BOWL.ry);
    art.drawNatto(ctx, 270, 860, BOWL.rx, BOWL.ry, this.beans, r.N, 0.02, this.toppingColors(), this.t, null);
    // 口へのびる糸（食べはじめるまで）
    if (et < 0.7) {
      ctx.strokeStyle = 'rgba(240,230,200,0.85)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(270, 830);
      ctx.quadraticCurveTo(230 + Math.sin(this.t * 5) * 14, 650, 275, 490);
      ctx.stroke();
    }
    // おったんちゃん（んまーっ！で跳ねる）
    const bounce = this.unmaDone ? Math.abs(Math.sin(this.t * 6)) * 16 : 0;
    art.drawOttan(ctx, 270, 470 - bounce, 1.15, this.expr, this.t);
    // 箸は手前に（口もとへ）
    if (et < 0.7) art.drawChopsticks(ctx, 348, 512, -1.25);
    // メッセージ
    const msg = et < 0.7
      ? (r.snapped ? '……たべよ。' : 'いただきま〜す！')
      : (et < 1.7 ? 'もぐ もぐ……' : 'んまーっ！！');
    ctx.font = 'bold 44px "Hiragino Maru Gothic ProN", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#5a3d24';
    ctx.fillText(msg, 270, 210);
    // スキップヒント（メッセージの下）
    ctx.font = 'bold 19px "Hiragino Maru Gothic ProN", sans-serif';
    ctx.fillStyle = 'rgba(90,61,36,0.45)';
    ctx.fillText('タップでとばす', 270, 248);
  }

  drawResultScene(ctx) {
    const bounce = this.lastResult && this.lastResult.newBest ? Math.abs(Math.sin(this.t * 5)) * 20 : 0;
    art.drawOttan(ctx, 270, 250 - bounce, 0.9, this.expr, this.t);
  }
}
