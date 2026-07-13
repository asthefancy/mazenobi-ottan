// 円スワイプの混ぜ計数。丼の中心まわりの掃引角を累積し、22.5°=1回（1周=16回）。
// 「1スワイプでおったんちゃんが一気に混ぜてくれる」増幅設計:
// 最適N≈490に速い円スワイプで約7秒・伸びピーク610回でも約9秒で到達し、指の負担を抑える。
// 表示回数・スコア式（424/305/490の科学ネタ）は変えない。
// 上限70回/秒（それ以上の高速回転は切り捨て＝チート的連打の抑制を兼ねる）。

const RAD_PER_COUNT = (Math.PI * 2) / 16; // 22.5°
const MAX_COUNTS_PER_SEC = 70;

export class MixTracker {
  constructor(cx, cy) {
    this.cx = cx;
    this.cy = cy;
    this.sweptRad = 0;       // 累積掃引角（絶対値）
    this.lastAngle = null;
    this.budget = 0;         // このフレームで加算してよい残り角度（レート制限）
    this.speed = 0;          // 現在の回転スピード（回/秒、表示・SE用）
    this._recent = [];       // 直近の(時刻,角度)でスピード算出
  }

  get count() {
    return Math.floor(this.sweptRad / RAD_PER_COUNT);
  }

  // 毎フレーム呼ぶ。dt秒ぶんのレート予算を補充し、スピードを減衰
  update(dt) {
    this.budget = Math.min(this.budget + MAX_COUNTS_PER_SEC * RAD_PER_COUNT * dt,
      MAX_COUNTS_PER_SEC * RAD_PER_COUNT * 0.25);
    const now = performance.now();
    this._recent = this._recent.filter(r => now - r.t < 500);
    const swept = this._recent.reduce((s, r) => s + r.rad, 0);
    this.speed = (swept / RAD_PER_COUNT) / 0.5;
  }

  pointerDown(x, y) {
    this.lastAngle = Math.atan2(y - this.cy, x - this.cx);
  }

  pointerMove(x, y) {
    if (this.lastAngle == null) return 0;
    const a = Math.atan2(y - this.cy, x - this.cx);
    let d = a - this.lastAngle;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    this.lastAngle = a;
    // 中心から遠すぎ・近すぎは無効（丼の外をなでても混ざらない）
    const dist = Math.hypot(x - this.cx, y - this.cy);
    if (dist < 20 || dist > 300) return 0;
    let add = Math.abs(d);
    add = Math.min(add, this.budget);
    this.budget -= add;
    const before = this.count;
    this.sweptRad += add;
    this._recent.push({ t: performance.now(), rad: add });
    return this.count - before; // このイベントで増えた回数
  }

  pointerUp() {
    this.lastAngle = null;
  }
}

// 混ぜ段階のフィードバック定義（見た目・ヒント・表情は art/game 側がこれを参照）
// 数値のネタバレはヒント文に入れないこと（「何回が正解？」論争の燃料を守る）
export const MIX_STAGES = [
  { from: 0,    expr: 'normal',  hint: '丼の上で ぐるぐる まぜよう' },
  { from: 20,   expr: 'waku',    hint: 'ねばっ… 糸が出てきた！' },
  { from: 100,  expr: 'waku',    hint: 'しっとりしてきた…' },
  { from: 200,  expr: 'yodare',  hint: 'ツヤツヤ！ いいかんじ〜' },
  { from: 250,  expr: 'yodare',  hint: 'タレ、いつ入れる…？' },
  { from: 380,  expr: 'sparkle', hint: 'おったんちゃんの目がかがやいている…！' },
  { from: 470,  expr: 'normal',  hint: 'ん？ おちついてきた…？' },
  { from: 550,  expr: 'worry',   hint: 'なんだか豆がくたびれてきた…' },
  { from: 700,  expr: 'worry',   hint: '豆がくずれてきたかも…' },
  { from: 1000, expr: 'dizzy',   hint: 'まぜすぎ……！' },
];

export function stageFor(N) {
  let s = MIX_STAGES[0];
  for (const st of MIX_STAGES) if (N >= st.from) s = st;
  return s;
}
