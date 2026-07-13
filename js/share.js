// 共有: Wordle型テキスト（X Web Intent）＋Canvas結果カード（Web Share API / 画像保存）。
// プリセットタグは #まぜのび のみ。番組タグ・本人名タグは入れないこと（docs/企画書.md §6）。

import { drawOttan } from './art.js';

const GAME_URL = location.origin.startsWith('http')
  ? location.origin + location.pathname.replace(/index\.html$/, '')
  : 'https://asthefancy.github.io/mazenobi-ottan/'; // file:直開き時のフォールバック

export function buildShareText(r) {
  // r: { L, taste, score, title, comparison, recipe }
  return [
    'まぜのび！おったんちゃん 🫘',
    `のび ${r.L}cm（${r.comparison}級）× 美味しさ${r.taste}点`,
    `スコア ${r.score.toLocaleString('ja-JP')}《${r.title}》`,
    r.recipe,
    '#まぜのび',
    GAME_URL,
  ].join('\n');
}

export function openXIntent(text) {
  const url = 'https://x.com/intent/tweet?text=' + encodeURIComponent(text);
  window.open(url, '_blank', 'noopener');
}

// 結果カード画像（1080×1080）を生成
export function renderCard(r) {
  const c = document.createElement('canvas');
  c.width = 1080;
  c.height = 1080;
  const ctx = c.getContext('2d');

  // 背景
  ctx.fillStyle = '#fdf6e6';
  ctx.fillRect(0, 0, 1080, 1080);
  ctx.strokeStyle = '#5a3d24';
  ctx.lineWidth = 14;
  ctx.strokeRect(24, 24, 1032, 1032);
  ctx.setLineDash([26, 18]);
  ctx.strokeStyle = '#c9a24b';
  ctx.lineWidth = 6;
  ctx.strokeRect(52, 52, 976, 976);
  ctx.setLineDash([]);

  const font = (size, weight = 'bold') => `${weight} ${size}px "Hiragino Maru Gothic ProN", "Yu Gothic UI", sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#5a3d24';

  ctx.font = font(56);
  ctx.fillText('まぜのび！おったんちゃん', 540, 140);

  // 糸のかざり
  ctx.strokeStyle = '#e8dcc0';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(120, 200);
  ctx.bezierCurveTo(350, 260, 730, 150, 960, 210);
  ctx.stroke();

  // おったんちゃん（断裂したときは ぺちょ顔）
  drawOttan(ctx, 540, 420, 1.55, r.snapped ? 'pecho' : (r.newBest ? 'cry' : 'bliss'), 1.2);

  ctx.fillStyle = '#5a3d24';
  ctx.font = font(150);
  ctx.fillText(`${r.L}cm`, 540, 700);
  ctx.font = font(52);
  ctx.fillStyle = '#a0642d';
  ctx.fillText(`${r.comparison}級`, 540, 770);

  ctx.fillStyle = '#5a3d24';
  ctx.font = font(46);
  ctx.fillText(`美味しさ ${r.taste}点 ／ スコア ${r.score.toLocaleString('ja-JP')}`, 540, 860);
  ctx.font = font(54);
  ctx.fillStyle = '#8c2f1b';
  ctx.fillText(`《 ${r.title} 》`, 540, 935);

  ctx.font = font(34, 'normal');
  ctx.fillStyle = '#5a3d24';
  ctx.fillText(r.recipe + '　#まぜのび', 540, 1000);
  return c;
}

// 画像共有: Web Share API(files) → 非対応なら画像DL＋Intentのフォールバック
export async function shareImage(r, text) {
  const canvas = renderCard(r);
  const blob = await new Promise(res => canvas.toBlob(res, 'image/png'));
  if (!blob) return openXIntent(text);
  const file = new File([blob], 'mazenobi.png', { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text });
      return;
    } catch (e) {
      if (e.name === 'AbortError') return; // ユーザーキャンセルは何もしない
    }
  }
  // フォールバック: 画像を保存してもらい、テキストはIntentへ
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'mazenobi.png';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  openXIntent(text);
}
