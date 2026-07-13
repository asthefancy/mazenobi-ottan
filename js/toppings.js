// トッピング係数とシナジーの定義。ゲームバランスの正。
// 変更したら必ず `node tools/balance.mjs` で単体中立・シナジー優位を確認すること。
// b: 美味しさ加点（加算） / s: 伸び係数（乗算・1未満）
// 損益分岐は b ≈ 93×(1/s−1)。単体はほぼ中立、シナジーがメタを決める。

export const TOPPINGS = [
  { id: 'karashi', name: 'からし', code: 'か', b: 8,  s: 0.92, color: '#e3b322', desc: 'ツンと少量高効率' },
  { id: 'yakumi',  name: 'やくみ', code: 'や', b: 6,  s: 0.94, color: '#7a8f4e', desc: 'ペナルティ最軽量' },
  { id: 'negi',    name: 'ねぎ',   code: 'ね', b: 10, s: 0.90, color: '#7cb65c', desc: '王道' },
  { id: 'kimchi',  name: 'キムチ', code: 'キ', b: 20, s: 0.82, color: '#d94f2b', desc: '旨さの大砲' },
  { id: 'rayu',    name: 'ラー油', code: 'ラ', b: 16, s: 0.85, color: '#b3271a', desc: '油は糸の敵' },
  { id: 'egg',     name: '生卵',   code: '卵', b: 40, s: 0.70, color: '#f6b73c', desc: '最強の旨さ・粘り激減' },
  { id: 'ontama',  name: '温泉卵', code: '温', b: 15, s: 0.86, color: '#f2d8a7', desc: 'まろやか・影響小' },
];

// pair: 同時投入で発動。taste: 美味しさ加点 / stretch: 伸びへの追加乗算（ネタビルド用）
export const SYNERGIES = [
  { pair: ['kimchi', 'rayu'],   name: '旨辛マシマシ', taste: 10 },
  { pair: ['negi',   'egg'],    name: '月見小鉢',     taste: 8 },
  { pair: ['karashi', 'negi'],  name: '王道の薬味',   taste: 6 },
  { pair: ['egg',    'ontama'], name: '卵に溺れる',   taste: 5, stretch: 0.5 },
];

export const MAX_TOPPINGS = 3;

export function toppingById(id) {
  return TOPPINGS.find(t => t.id === id);
}
