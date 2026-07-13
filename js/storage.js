// localStorage永続化（自己ベスト・プレイ回数・隠し実績）
// localStorageがthrowする環境（Cookie全ブロックのSafari・一部WebView）では
// メモリキャッシュに退避し、セッション内のベスト比較・バッジ既得判定を守る。
const PREFIX = 'mazenobi.';
const mem = new Map();

function get(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (raw != null) return JSON.parse(raw);
  } catch (e) { /* メモリへフォールバック */ }
  return mem.has(key) ? mem.get(key) : fallback;
}

function set(key, value) {
  mem.set(key, value);
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch (e) { /* プライベートモード等ではメモリのみ */ }
}

export function loadBest() {
  return get('best', null); // { score, L, taste, recipe, title }
}

export function saveBestIfBetter(result) {
  const best = loadBest();
  if (!best || result.score > best.score) {
    set('best', result);
    return true;
  }
  return false;
}

export function loadMuted() {
  return get('muted', false);
}

export function saveMuted(m) {
  set('muted', !!m);
}

export function addPlay() {
  const plays = get('plays', 0) + 1;
  set('plays', plays);
  return plays;
}

export function totalMixes(add = 0) {
  const total = get('totalMixes', 0) + add;
  if (add > 0) set('totalMixes', total);
  return total;
}

// 隠し実績。unlockBadge は新規解除のときだけ実績オブジェクトを返す
export const BADGES = [
  { id: 'yon24',   name: 'よんにーよん',        test: r => r.N === 424 },
  { id: 'roz305',  name: '魯山人の一滴',        test: r => r.nt === 305 },
  { id: 'snap',    name: 'ネバー・ギブ・アップ', test: r => r.snapped },
  { id: 'wegg',    name: '卵に溺れる',          test: r => r.ids.includes('egg') && r.ids.includes('ontama') },
  { id: 'over1k',  name: 'まぜすぎ注意報',      test: r => r.N >= 1000 },
  { id: 'pure',    name: '素材の味',            test: r => r.ids.length === 0 && r.score >= 40000 },
  { id: 'short',   name: 'みじかっ',            test: r => r.L < 10 },
  { id: 'giraffe', name: 'キリンごえ',          test: r => r.L >= 450 },
];

export function unlockBadges(result) {
  const owned = new Set(get('badges', []));
  const fresh = [];
  for (const b of BADGES) {
    if (!owned.has(b.id) && b.test(result)) {
      owned.add(b.id);
      fresh.push(b);
    }
  }
  if (fresh.length) set('badges', [...owned]);
  return fresh;
}
