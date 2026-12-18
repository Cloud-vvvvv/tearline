// Synthesized WebAudio: paper tears, splices, hits. No assets.
let ctx = null, muted = false;
export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
function tone(freq, dur, type = "sine", gain = 0.08, slide = 0) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.value = freq;
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), a.currentTime + dur);
  g.gain.setValueAtTime(gain, a.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
  o.connect(g).connect(a.destination);
  o.start(); o.stop(a.currentTime + dur);
}
function noise(dur, gain = 0.12, freq = 1800) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const buf = a.createBuffer(1, a.sampleRate * dur, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const src = a.createBufferSource(); src.buffer = buf;
  const f = a.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = freq;
  const g = a.createGain(); g.gain.value = gain;
  src.connect(f).connect(g).connect(a.destination);
  src.start();
}
export const sfx = {
  tear() { noise(0.22, 0.16, 2400); tone(320, 0.18, "sawtooth", 0.03, -180); },
  splice() { tone(523, 0.12, "triangle", 0.09); setTimeout(() => tone(784, 0.16, "triangle", 0.09), 70); },
  whole() { noise(0.1, 0.08, 900); tone(196, 0.16, "triangle", 0.1); },
  hit() { noise(0.12, 0.14, 500); tone(110, 0.16, "sine", 0.14, -50); },
  guard() { tone(392, 0.14, "triangle", 0.08); },
  draw() { noise(0.07, 0.05, 3200); },
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.3, "triangle", 0.1), i * 130)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.34, "triangle", 0.1), i * 160)); },
  click() { tone(660, 0.05, "triangle", 0.05); },
};
