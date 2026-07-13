// Verlet積分の質点チェーン（納豆の糸）。
// 上端=箸（駆動）・下端=丼（固定）で、途中の質点が重力とゆれで「たわみ」を作る。

export class Rope {
  constructor(x, yBottom, yTop, segments = 18) {
    this.segments = segments;
    this.points = [];
    for (let i = 0; i <= segments; i++) {
      const y = yBottom + (yTop - yBottom) * (i / segments);
      this.points.push({ x, y, px: x, py: y });
    }
    this.gravity = 900;      // px/s²（糸のたわみ用・弱め）
    this.iterations = 6;
    this.shake = 0;          // 断裂間近の震え 0〜1
  }

  // 上端・下端を外部から駆動する
  setEnds(bx, by, tx, ty) {
    const bottom = this.points[0];
    const top = this.points[this.segments];
    bottom.x = bx; bottom.y = by; bottom.px = bx; bottom.py = by;
    top.x = tx; top.y = ty; top.px = tx; top.py = ty;
  }

  step(dt) {
    const restLen = this.currentRestLength();
    // Verlet積分（端点以外）
    for (let i = 1; i < this.segments; i++) {
      const p = this.points[i];
      const vx = (p.x - p.px) * 0.985;
      const vy = (p.y - p.py) * 0.985;
      p.px = p.x; p.py = p.y;
      p.x += vx + (Math.random() - 0.5) * this.shake * 6;
      p.y += vy + this.gravity * dt * dt;
    }
    // 距離拘束
    for (let k = 0; k < this.iterations; k++) {
      for (let i = 0; i < this.segments; i++) {
        const a = this.points[i];
        const b = this.points[i + 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.max(0.0001, Math.hypot(dx, dy));
        const diff = (dist - restLen) / dist;
        const ax = i === 0 ? 0 : 0.5;                    // 端点は動かさない
        const bx = i + 1 === this.segments ? 0 : 0.5;
        a.x += dx * diff * ax; a.y += dy * diff * ax;
        b.x -= dx * diff * bx; b.y -= dy * diff * bx;
      }
    }
  }

  currentRestLength() {
    const bottom = this.points[0];
    const top = this.points[this.segments];
    const span = Math.hypot(top.x - bottom.x, top.y - bottom.y);
    return (span * 1.02) / this.segments; // わずかに余らせてたわみを出す
  }

  // Catmull-Rom風に滑らかな中間点列を返す（描画用）
  smoothPoints(res = 4) {
    const pts = this.points;
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[Math.min(pts.length - 1, i + 2)];
      for (let j = 0; j < res; j++) {
        const t = j / res;
        const t2 = t * t, t3 = t2 * t;
        out.push({
          x: 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
          y: 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
        });
      }
    }
    out.push({ x: pts[pts.length - 1].x, y: pts[pts.length - 1].y });
    return out;
  }
}

// 糸の描画（先細り＋ハイライトで粘性感）。whiteness 0〜1で白く震える見た目に
export function drawRope(ctx, rope, { baseWidth = 10, color = '#e8dcc0', whiteness = 0 } = {}) {
  const pts = rope.smoothPoints();
  if (pts.length < 2) return;
  const n = pts.length;
  for (let pass = 0; pass < 2; pass++) {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < n; i++) ctx.lineTo(pts[i].x, pts[i].y);
    if (pass === 0) {
      ctx.strokeStyle = mixColor(color, '#ffffff', whiteness);
      ctx.lineWidth = baseWidth;
    } else {
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = Math.max(1.5, baseWidth * 0.3);
    }
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

function mixColor(hexA, hexB, t) {
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const ch = (x, s) => (x >> s) & 255;
  const m = s => Math.round(ch(a, s) + (ch(b, s) - ch(a, s)) * t);
  return `rgb(${m(16)},${m(8)},${m(0)})`;
}
