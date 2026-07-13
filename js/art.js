// おったんちゃん（オリジナルの大豆の妖精）・丼・納豆の描画。
// 実在人物の似姿要素は入れないこと（docs/企画書.md §2 権利の安全ライン）。

const INK = '#5a3d24';
const BODY = '#f3e6c8';
const BODY_SHADE = '#e2cda0';

export const EXPRESSIONS = [
  'normal',   // ふつう
  'waku',     // わくわく（混ぜはじめ）
  'yodare',   // よだれ（ツヤが出てきた）
  'sparkle',  // 目キラキラ（旨さ頂点のテル）
  'worry',    // しんぱい（混ぜすぎかけ）
  'dizzy',    // 白目ぐるぐる（混ぜすぎ）
  'tense',    // ふんばり（のばし中）
  'pecho',    // 顔に納豆ぺちょ（断裂）
  'cry',      // うれし泣き（自己ベスト）
  'bliss',    // 至福（實食）
  'mogu',     // もぐもぐ（いただきます演出）
];

// メイン: おったんちゃんを (x, y) に身長スケール s で描く（y=体の中心）
export function drawOttan(ctx, x, y, s, expr = 'normal', t = 0) {
  ctx.save();
  ctx.translate(x, y);
  // ぷにぷに呼吸（スクワッシュ＆ストレッチ）
  const wob = expr === 'tense' ? 0 : Math.sin(t * 2.4) * 0.03;
  ctx.scale(s * (1 + wob), s * (1 - wob));
  ctx.lineWidth = 7;
  ctx.strokeStyle = INK;
  ctx.lineJoin = 'round';

  // あんよ
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(dir * 34, 66, 18, 12, 0, 0, Math.PI * 2);
    ctx.fillStyle = BODY_SHADE;
    ctx.fill();
    ctx.stroke();
  }

  // 大豆ボディ（まんまる、下がすこし広い）
  ctx.beginPath();
  ctx.ellipse(0, 0, 62, 70, 0, 0, Math.PI * 2);
  ctx.fillStyle = BODY;
  ctx.fill();
  ctx.stroke();
  // 豆のわれ目（大豆らしさ）
  ctx.beginPath();
  ctx.arc(30, -18, 40, Math.PI * 0.75, Math.PI * 1.2);
  ctx.strokeStyle = 'rgba(90,61,36,0.35)';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 7;

  // おてて
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(dir * 58, 18, 14, 11, dir * 0.5, 0, Math.PI * 2);
    ctx.fillStyle = BODY;
    ctx.fill();
    ctx.stroke();
  }

  // 藁苞（わらづと）まえかけ
  ctx.beginPath();
  ctx.moveTo(-34, 26);
  ctx.lineTo(34, 26);
  ctx.lineTo(26, 58);
  ctx.lineTo(-26, 58);
  ctx.closePath();
  ctx.fillStyle = '#d9b96a';
  ctx.fill();
  ctx.stroke();
  ctx.lineWidth = 3;
  for (let i = -20; i <= 20; i += 10) {
    ctx.beginPath();
    ctx.moveTo(i, 28);
    ctx.lineTo(i * 0.78, 56);
    ctx.strokeStyle = 'rgba(90,61,36,0.4)';
    ctx.stroke();
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = 7;

  // ネバネバのアホ毛（ゆれる）＋先っぽの小豆
  const sway = Math.sin(t * 3.1) * 8;
  ctx.beginPath();
  ctx.moveTo(0, -66);
  ctx.quadraticCurveTo(6 + sway, -96, sway * 1.4, -108);
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(sway * 1.4, -112, 8, 6, 0.3, 0, Math.PI * 2);
  ctx.fillStyle = BODY_SHADE;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.lineWidth = 7;

  // ほっぺ
  ctx.fillStyle = '#f0a894';
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(dir * 36, 8, 10, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawFace(ctx, expr, t);
  ctx.restore();
}

function drawFace(ctx, expr, t) {
  ctx.fillStyle = INK;
  ctx.strokeStyle = INK;
  const eyeY = -14;
  const eyeDX = 22;

  const dotEyes = (ry = 6) => {
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(dir * eyeDX, eyeY, 5, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  const smile = (w = 12, open = false) => {
    ctx.beginPath();
    if (open) {
      ctx.arc(0, 8, w, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.closePath();
      ctx.fillStyle = '#8c4a3c';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.stroke();
    } else {
      ctx.arc(0, 6, w, 0.2 * Math.PI, 0.8 * Math.PI);
      ctx.lineWidth = 5;
      ctx.stroke();
    }
    ctx.fillStyle = INK;
  };

  switch (expr) {
    case 'waku': {
      dotEyes(7);
      smile(13, true);
      break;
    }
    case 'yodare': {
      dotEyes();
      smile(11);
      // よだれ
      ctx.beginPath();
      ctx.ellipse(14, 20 + Math.sin(t * 4) * 2, 4, 7, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#9fd3e6';
      ctx.fill();
      ctx.fillStyle = INK;
      break;
    }
    case 'sparkle': {
      // 星形の目
      for (const dir of [-1, 1]) star(ctx, dir * eyeDX, eyeY, 9, '#f5c542');
      smile(14, true);
      break;
    }
    case 'worry': {
      // 下がり眉＋なみなみ口
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(dir * (eyeDX - 8), eyeY - 12);
        ctx.lineTo(dir * (eyeDX + 8), eyeY - 18);
        ctx.lineWidth = 4;
        ctx.stroke();
      }
      dotEyes(5);
      wavyMouth(ctx, 0, 10, 12);
      break;
    }
    case 'dizzy': {
      // ぐるぐる白目
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(dir * eyeDX, eyeY, 8, 0, Math.PI * 2);
        ctx.fillStyle = '#fff';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(dir * eyeDX, eyeY, 5, t * 6, t * 6 + Math.PI * 1.5);
        ctx.stroke();
      }
      ctx.fillStyle = INK;
      wavyMouth(ctx, 0, 12, 14);
      break;
    }
    case 'tense': {
      // ＞＜ 目
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(dir * (eyeDX + 7), eyeY - 7);
        ctx.lineTo(dir * (eyeDX - 5), eyeY);
        ctx.lineTo(dir * (eyeDX + 7), eyeY + 7);
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.ellipse(0, 10, 7, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'pecho': {
      // 目をとじて顔に納豆ぺちょ
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(dir * (eyeDX - 8), eyeY);
        ctx.lineTo(dir * (eyeDX + 8), eyeY);
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
      wavyMouth(ctx, 0, 12, 12);
      // 納豆のかたまり
      blob(ctx, -12, -34, 16);
      blob(ctx, 20, 2, 11);
      break;
    }
    case 'cry': {
      // うれし泣き
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(dir * eyeDX, eyeY, 8, Math.PI, 0);
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.stroke();
        // なみだ
        ctx.fillStyle = '#9fd3e6';
        for (let i = 0; i < 2; i++) {
          ctx.beginPath();
          const ty = eyeY + 12 + ((t * 90 + i * 22) % 44);
          ctx.ellipse(dir * (eyeDX + 4), ty, 4, 6, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = INK;
      }
      smile(15, true);
      break;
    }
    case 'bliss': {
      // うっとり
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(dir * eyeDX, eyeY + 3, 8, Math.PI * 1.15, Math.PI * 1.85);
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.ellipse(0, 10, 9, 7, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#8c4a3c';
      ctx.fill();
      ctx.fillStyle = INK;
      break;
    }
    case 'mogu': {
      // 目をとじてもぐもぐ。ほおばりが左右にふくらむ
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(dir * eyeDX, eyeY + 3, 8, Math.PI * 1.15, Math.PI * 1.85);
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
      const side = Math.sin(t * 9) > 0 ? 1 : -1;
      ctx.beginPath();
      ctx.ellipse(side * 17, 12, 13, 10, 0, 0, Math.PI * 2);
      ctx.fillStyle = BODY;
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.stroke();
      // むにむに口
      ctx.beginPath();
      ctx.ellipse(-side * 4, 10, 6, 4 + Math.abs(Math.sin(t * 9)) * 3, 0, 0, Math.PI * 2);
      ctx.fillStyle = INK;
      ctx.fill();
      break;
    }
    default: { // normal
      dotEyes();
      smile(10);
    }
  }
}

function star(ctx, x, y, r, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rr = i % 2 === 0 ? r : r * 0.4;
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

function wavyMouth(ctx, x, y, w) {
  ctx.beginPath();
  ctx.moveTo(x - w, y);
  ctx.quadraticCurveTo(x - w / 2, y + 6, x, y);
  ctx.quadraticCurveTo(x + w / 2, y - 6, x + w, y);
  ctx.lineWidth = 4;
  ctx.stroke();
}

function blob(ctx, x, y, r) {
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.75, 0.3, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(214,192,140,0.95)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

// ---- 丼と納豆 ----

export function drawBowl(ctx, cx, cy, rx, ry) {
  ctx.save();
  ctx.lineWidth = 7;
  ctx.strokeStyle = INK;
  // 器の胴
  ctx.beginPath();
  ctx.moveTo(cx - rx, cy);
  ctx.bezierCurveTo(cx - rx * 0.85, cy + ry * 2.1, cx + rx * 0.85, cy + ry * 2.1, cx + rx, cy);
  ctx.fillStyle = '#c96f4a';
  ctx.fill();
  ctx.stroke();
  // 模様（横じま）
  ctx.beginPath();
  ctx.moveTo(cx - rx * 0.88, cy + ry * 0.9);
  ctx.bezierCurveTo(cx - rx * 0.5, cy + ry * 1.5, cx + rx * 0.5, cy + ry * 1.5, cx + rx * 0.88, cy + ry * 0.9);
  ctx.strokeStyle = 'rgba(253,246,230,0.8)';
  ctx.lineWidth = 8;
  ctx.stroke();
  // 口（内側）
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#8a4631';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.restore();
}

// 豆の配置（初期化時に一度だけ生成して使い回す）
export function makeBeans(count = 42) {
  const beans = [];
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * 0.82;
    beans.push({
      a, r,
      phase: Math.random() * Math.PI * 2,
      size: 9 + Math.random() * 5,
      tone: Math.random(),
    });
  }
  return beans;
}

// 納豆（丼の中身）。stir: 0〜1のかき混ぜ強度 / N: 混ぜ回数 / stirPos: 箸の位置(論理座標 or null)
export function drawNatto(ctx, cx, cy, rx, ry, beans, N, stir, toppingColors, t, stirPos) {
  const wet = Math.min(1, N / 500);
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx * 0.92, ry * 0.9, 0, 0, Math.PI * 2);
  ctx.clip();

  // ベースの納豆だまり（混ぜるほど白っぽく・ふわっと）
  ctx.beginPath();
  ctx.ellipse(cx, cy + 2, rx * 0.88, ry * 0.85, 0, 0, Math.PI * 2);
  ctx.fillStyle = `rgb(${205 + wet * 30}, ${180 + wet * 40}, ${130 + wet * 60})`;
  ctx.fill();

  // 豆（かき混ぜで公転＋ぷるぷる）
  const spin = t * (0.4 + stir * 5);
  for (const b of beans) {
    const a = b.a + spin * (0.5 + b.r);
    const jig = stir * 4;
    const x = cx + Math.cos(a) * b.r * rx * 0.8 + Math.sin(t * 9 + b.phase) * jig;
    const y = cy + Math.sin(a) * b.r * ry * 0.75 + Math.cos(t * 8 + b.phase) * jig * 0.6;
    ctx.beginPath();
    ctx.ellipse(x, y, b.size, b.size * 0.75, a, 0, Math.PI * 2);
    const c = 150 + b.tone * 40 + wet * 25;
    ctx.fillStyle = `rgb(${c}, ${c * 0.78}, ${c * 0.5})`;
    ctx.fill();
    ctx.strokeStyle = 'rgba(90,61,36,0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // トッピングの彩り（点々）
  toppingColors.forEach((color, ti) => {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + ti * 1.7 + spin * 0.7;
      const r = 0.25 + ((i * 37 + ti * 13) % 10) / 16;
      const x = cx + Math.cos(a) * r * rx * 0.75;
      const y = cy + Math.sin(a) * r * ry * 0.7;
      ctx.beginPath();
      ctx.ellipse(x, y, 5, 3.5, a, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    }
  });

  // 泡（混ぜが進むほど増える）
  const foamCount = Math.floor(wet * 26);
  ctx.fillStyle = 'rgba(255,252,240,0.75)';
  for (let i = 0; i < foamCount; i++) {
    const a = i * 2.4 + spin;
    const r = ((i * 53) % 17) / 20;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * r * rx * 0.8, cy + Math.sin(a) * r * ry * 0.75, 3 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }

  // かき混ぜ中の糸（箸に向かって伸びる）
  if (stirPos && stir > 0.05) {
    ctx.strokeStyle = 'rgba(240,230,200,0.8)';
    for (let i = 0; i < 4; i++) {
      const a = spin * 1.3 + i * 1.9;
      const sx = cx + Math.cos(a) * rx * 0.5;
      const sy = cy + Math.sin(a) * ry * 0.5;
      ctx.lineWidth = 2.5 + wet * 2;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo((sx + stirPos.x) / 2 + Math.sin(t * 7 + i) * 12, (sy + stirPos.y) / 2, stirPos.x, stirPos.y);
      ctx.stroke();
    }
  }
  ctx.restore();

  // 旨さ頂点ゾーンのオーラ（380〜470回。数値は出さず光だけで示す）
  if (N >= 380 && N <= 470) {
    ctx.save();
    const glow = 0.25 + Math.sin(t * 5) * 0.12;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * 1.03, ry * 1.08, 0, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(245,197,66,${glow})`;
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.restore();
  }
}

// 箸（stirPos に持ち手が来る）
export function drawChopsticks(ctx, x, y, angle = -0.5) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.lineCap = 'round';
  for (const off of [-5, 5]) {
    ctx.beginPath();
    ctx.moveTo(off, 0);
    ctx.lineTo(off * 2.2, -95);
    ctx.strokeStyle = '#a0642d';
    ctx.lineWidth = 7;
    ctx.stroke();
  }
  ctx.restore();
}

// 納豆パック（開封演出用）。openRatio 0=閉 1=全開
export function drawPack(ctx, cx, cy, w, openRatio, t) {
  ctx.save();
  ctx.lineWidth = 7;
  ctx.strokeStyle = INK;
  // 本体
  const h = w * 0.62;
  roundRect(ctx, cx - w / 2, cy - h / 2, w, h, 16);
  ctx.fillStyle = '#fbf8ef';
  ctx.fill();
  ctx.stroke();
  ctx.font = `bold ${Math.round(w * 0.13)}px sans-serif`;
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.fillText('なっとう', cx, cy + h * 0.28);
  // フタ（開くと上へ回転）
  ctx.save();
  ctx.translate(cx - w / 2, cy - h / 2);
  ctx.rotate(-openRatio * 2.4);
  roundRect(ctx, 0, -h * 0.18, w, h * 0.2, 8);
  ctx.fillStyle = '#f1e9d2';
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// 実物比較の目盛り（のばし計測シーン用）
export function drawComparisonTick(ctx, x, y, label) {
  ctx.save();
  ctx.strokeStyle = 'rgba(90,61,36,0.5)';
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + 250, y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = 'bold 19px "Hiragino Maru Gothic ProN", sans-serif';
  ctx.fillStyle = INK;
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 6, y - 8);
  ctx.restore();
}
