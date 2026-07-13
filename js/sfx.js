// オノマトペ準拠のWebAudio合成SE（外部音源なし）。
// iOS対策: 最初のユーザー操作で unlock() を呼ぶこと。

let ctx = null;
let master = null;
let muted = false;

export function unlock() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.25;
    master.connect(ctx.destination);
  }
  // iOSは着信・Siri・アプリ切替で'interrupted'になるため、非runningすべてで再開を試みる
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}

// ミュート切替（設定の永続化は storage 側。ここは音量だけを司る）
export function setMuted(m) {
  muted = !!m;
  if (master) master.gain.value = muted ? 0 : 0.25;
}
export function isMuted() { return muted; }

function ready() {
  return ctx && ctx.state === 'running';
}

function noiseBuffer(sec = 0.3) {
  const buf = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}

function playNoise({ dur = 0.15, freq = 1200, q = 5, gain = 0.5, type = 'bandpass', sweep = null }) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(dur + 0.05);
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, ctx.currentTime + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  src.connect(f).connect(g).connect(master);
  src.start();
  src.stop(ctx.currentTime + dur + 0.05);
}

function playTone({ freq = 440, dur = 0.2, type = 'sine', gain = 0.3, glide = null, delay = 0 }) {
  const t0 = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (glide) o.frequency.exponentialRampToValueAtTime(glide, t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  o.connect(g).connect(master);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}

// ぺりっ（フタ・フィルム）
export function peri() {
  if (!ready()) return;
  playNoise({ dur: 0.12, freq: 2600, q: 2, gain: 0.5, sweep: 4200 });
}

// ぬちゃ（混ぜ。Nが増えるほど粘っこい低音に）
let lastNucha = 0;
export function nucha(N) {
  if (!ready()) return;
  const now = performance.now();
  if (now - lastNucha < 70) return; // 鳴らしすぎ防止
  lastNucha = now;
  const wet = Math.min(1, N / 500);
  playNoise({
    dur: 0.07 + wet * 0.06,
    freq: 900 - wet * 550 + Math.random() * 120,
    q: 3 + wet * 6,
    gain: 0.25 + wet * 0.2,
  });
}

// ぽとっ（トッピング投入）
export function pop() {
  if (!ready()) return;
  playTone({ freq: 320, glide: 130, dur: 0.12, type: 'triangle', gain: 0.35 });
}

// とろ〜（タレ投入）
export function tare() {
  if (!ready()) return;
  playNoise({ dur: 0.5, freq: 1500, q: 1.2, gain: 0.3, sweep: 500 });
  playTone({ freq: 620, glide: 240, dur: 0.4, type: 'sine', gain: 0.15 });
}

// びよ〜ん（のばし中・cmに応じてピッチ上昇）
let stretchOsc = null;
let stretchGain = null;
export function stretchStart() {
  if (!ready()) return;
  stretchStop();
  stretchOsc = ctx.createOscillator();
  stretchOsc.type = 'sine';
  stretchOsc.frequency.value = 180;
  stretchGain = ctx.createGain();
  stretchGain.gain.value = 0.12;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 7;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 8;
  lfo.connect(lfoGain).connect(stretchOsc.frequency);
  lfo.start();
  stretchOsc.connect(stretchGain).connect(master);
  stretchOsc.start();
  stretchOsc._lfo = lfo;
}
export function stretchUpdate(ratio) { // ratio = L/P (0〜1)
  if (!stretchOsc) return;
  stretchOsc.frequency.value = 180 + ratio * 480;
  stretchGain.gain.value = 0.10 + ratio * 0.10;
}
export function stretchStop() {
  if (stretchOsc) {
    try { stretchOsc.stop(); stretchOsc._lfo.stop(); } catch (e) { /* 二重stopは無視 */ }
    stretchOsc = null;
    stretchGain = null;
  }
}

// ぷつん（断裂）
export function putsun() {
  if (!ready()) return;
  stretchStop();
  playNoise({ dur: 0.05, freq: 3000, q: 1, gain: 0.6 });
  playTone({ freq: 500, glide: 60, dur: 0.35, type: 'sawtooth', gain: 0.25, delay: 0.02 });
}

// しゃきーん（記録確定）
export function fix() {
  if (!ready()) return;
  stretchStop();
  playTone({ freq: 660, dur: 0.1, type: 'square', gain: 0.15 });
  playTone({ freq: 990, dur: 0.18, type: 'square', gain: 0.15, delay: 0.09 });
}

// ぱんぱかぱーん（自己ベスト）
export function fanfare() {
  if (!ready()) return;
  const notes = [523, 659, 784, 1047];
  notes.forEach((f, i) => playTone({ freq: f, dur: i === notes.length - 1 ? 0.5 : 0.16, type: 'square', gain: 0.14, delay: i * 0.13 }));
}

// もぐもぐ（いただきます演出の咀嚼）
export function mogu() {
  if (!ready()) return;
  playNoise({ dur: 0.09, freq: 420, q: 5, gain: 0.35, sweep: 260 });
  playTone({ freq: 180, glide: 120, dur: 0.09, type: 'triangle', gain: 0.18 });
}

// んまーっ！（ほっぺが落ちる）
export function unma() {
  if (!ready()) return;
  playTone({ freq: 523, glide: 784, dur: 0.18, type: 'triangle', gain: 0.22 });
  playTone({ freq: 784, dur: 0.28, type: 'triangle', gain: 0.18, delay: 0.14 });
}

// ことっ（ボタン等の汎用）
export function tick() {
  if (!ready()) return;
  playTone({ freq: 880, dur: 0.05, type: 'triangle', gain: 0.12 });
}
