// エントリポイント: Canvas初期化・ポインタ入力・メインループ
import { Game, W, H } from './game.js';
import * as sfx from './sfx.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const dpr = Math.min(window.devicePixelRatio || 1, 2); // 高解像度端末でも2で頭打ち
canvas.width = W * dpr;
canvas.height = H * dpr;

const game = new Game();
window.__game = game; // 自動テスト用フック（スコアはPhase 2でサーバ側再計算するためここは公開でよい）

function toLogical(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) / rect.width) * W,
    y: ((e.clientY - rect.top) / rect.height) * H,
  };
}

// 単一ポインタ所有権: 最初に触れた指だけを追跡する。
// 2本目の指・掌の接触で「混ぜが止まる」「のばしが勝手に確定する」事故を防ぐ。
// 状態遷移で game.pointer.down が false に戻るため、指を残したまま遷移しても
// 次の新しい指が所有権を取れる（古い指のup/cancelはIDずれで無視される）。
let activePointerId = null;

canvas.addEventListener('pointerdown', e => {
  e.preventDefault();
  if (activePointerId !== null && game.pointer.down) return; // 2本目以降は無視
  activePointerId = e.pointerId;
  try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* 古い端末は無視 */ }
  const p = toLogical(e);
  game.onPointerDown(p.x, p.y);
});
canvas.addEventListener('pointermove', e => {
  if (e.pointerId !== activePointerId) return;
  const p = toLogical(e);
  game.onPointerMove(p.x, p.y);
});
canvas.addEventListener('pointerup', e => {
  if (e.pointerId !== activePointerId) return;
  activePointerId = null;
  game.onPointerUp();
});
canvas.addEventListener('pointercancel', e => {
  // OSジェスチャ介入（通知シェード・エッジスワイプ・着信）は「離した」扱いにしない
  if (e.pointerId !== activePointerId) return;
  activePointerId = null;
  game.onPointerCancel();
});
canvas.addEventListener('contextmenu', e => e.preventDefault());

// iOSのピンチ・ダブルタップズーム抑止と初回オーディオ解錠
document.addEventListener('pointerdown', () => sfx.unlock(), { once: true });
document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('dblclick', e => e.preventDefault());
// アプリ切替・着信でAudioContextが'interrupted'になったら復帰時に再開を試みる
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') sfx.unlock();
});

let last = performance.now();
function frame(now) {
  const dt = (now - last) / 1000;
  last = now;
  game.update(dt);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  game.draw(ctx);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
