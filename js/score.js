// スコアエンジン。ブラウザ/Node両用の純粋ESM（DOMに触らないこと）。
// 数式は docs/企画書.md §4 が出典。変更したら必ず `node tools/balance.mjs` を通すこと。

import { TOPPINGS, SYNERGIES, toppingById } from './toppings.js';

// 旨味カーブ: 424回ピークの山なり（納豆科学: 旨味は約400回で頭打ち）
export function umami(N) {
  return 100 * Math.exp(-((N - 424) ** 2) / (2 * 170 ** 2));
}

// タレ係数: 305回付近の後入れにボーナス。未投入は1
export function tareK(nt) {
  if (nt == null) return 1;
  return 1 + 0.15 * Math.exp(-((nt - 305) ** 2) / (2 * 40 ** 2));
}

// 発動中のシナジー一覧
export function activeSynergies(ids) {
  return SYNERGIES.filter(sy => sy.pair.every(id => ids.includes(id)));
}

// 美味しさ（点）
export function taste(N, nt, ids) {
  const b = ids.reduce((sum, id) => sum + toppingById(id).b, 0);
  const syn = activeSynergies(ids).reduce((sum, sy) => sum + sy.taste, 0);
  return (umami(N) + b + syn) * tareK(nt);
}

// 伸びポテンシャル（cm）: 粘りは610回ピーク（旨味とズラしてある＝どこで止めるかが戦略）
export function stretchPotential(N, ids) {
  let s = ids.reduce((prod, id) => prod * toppingById(id).s, 1);
  for (const sy of activeSynergies(ids)) {
    if (sy.stretch != null) s *= sy.stretch;
  }
  return 500 * Math.exp(-((N - 610) ** 2) / (2 * 230 ** 2)) * s;
}

// 総合スコア。L=確定した伸びcm（L≦P。粘りすぎ断裂時は呼び出し側で L=0.5P にする）
export function totalScore(N, nt, ids, L) {
  return Math.floor(taste(N, nt, ids) * L);
}

// レシピコード（攻略会話の共通言語）例: N490|タレ305|ね・卵 ／ N424|タレなし|素
// 同一ビルドが同一コードになるよう、表記はTOPPINGS定義順に正規化する
const TOPPING_ORDER = new Map(TOPPINGS.map((t, i) => [t.id, i]));
export function recipeCode(N, nt, ids) {
  const tare = nt == null ? 'タレなし' : `タレ${nt}`;
  const sorted = [...ids].sort((a, b) => TOPPING_ORDER.get(a) - TOPPING_ORDER.get(b));
  const tops = sorted.length === 0 ? '素' : sorted.map(id => toppingById(id).code).join('・');
  return `N${N}|${tare}|${tops}`;
}

// 称号（スコア帯12段階）。しきい値は tools/balance.mjs の全探索結果から較正済み:
// 素納豆の理論値≈46,540（N=490）・全ビルド理論上限≈48,859（キムチ×ラー油・N=508）
export const TITLES = [
  { min: 0,     name: '納豆みならい' },
  { min: 1500,  name: 'まぜっ子' },
  { min: 4000,  name: '糸ひきビギナー' },
  { min: 8000,  name: 'ねばねば係' },
  { min: 13000, name: 'まぜまぜ職人' },
  { min: 18000, name: '糸引き名人' },
  { min: 24000, name: '納豆ソムリエ' },
  { min: 30000, name: '糸のマエストロ' },
  { min: 36000, name: 'ネバーランド住人' },
  { min: 41000, name: '魯山人級' },
  { min: 45000, name: '納豆仙人' },
  { min: 47500, name: '大豆の神' },
];

export function titleFor(score) {
  let t = TITLES[0];
  for (const cand of TITLES) if (score >= cand.min) t = cand;
  return t.name;
}

// 実物換算（スクショのネタ性担保）。lengthCm以上の最後の項目を採用
export const COMPARISONS = [
  { cm: 0,   label: 'なっとうのつぶ' },
  { cm: 4,   label: 'いちごパック' },
  { cm: 9,   label: '納豆パック' },
  { cm: 15,  label: '歯ブラシ' },
  { cm: 30,  label: 'ものさし' },
  { cm: 58,  label: 'おったんちゃんの身長' },
  { cm: 75,  label: 'ビニール傘' },
  { cm: 100, label: 'ギター' },
  { cm: 140, label: 'ちゃぶ台2つ' },
  { cm: 170, label: '自転車' },
  { cm: 200, label: '玄関ドア' },
  { cm: 250, label: '軽トラの荷台' },
  { cm: 300, label: 'バスケットゴール' },
  { cm: 350, label: '軽自動車' },
  { cm: 400, label: '信号機のたかさ' },
  { cm: 450, label: 'キリン' },
  { cm: 560, label: '電柱…はまだ先' },
];

export function comparisonFor(cm) {
  let c = COMPARISONS[0];
  for (const cand of COMPARISONS) if (cm >= cand.cm) c = cand;
  return c.label;
}

// 不正検知・結果の妥当性チェック（Phase 2でEdge Functionにも同じ式を置く）
export function validateResult(N, nt, ids, L) {
  if (!Array.isArray(ids)) return false;
  if (!Number.isInteger(N) || N < 0 || N > 3000) return false;
  // タレボタンは150回以降にしか出ない。NaN・小数・文字列はNumber.isIntegerで弾く
  if (nt != null && (!Number.isInteger(nt) || nt < 150 || nt > N)) return false;
  if (ids.length > 3 || new Set(ids).size !== ids.length) return false;
  if (ids.some(id => !toppingById(id))) return false;
  if (typeof L !== 'number' || !Number.isFinite(L) || L < 0) return false;
  const P = stretchPotential(N, ids);
  return L <= P * 1.001;
}
