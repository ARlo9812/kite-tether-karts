// Tiny WebAudio synth: wind rush tied to kite altitude, chimes for
// ribbons/pickups, a snap and a thud. Starts on first user gesture.
let ctx = null, windGain = null;
export function initAudio() {
  if (ctx) return;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const filt = ctx.createBiquadFilter(); filt.type = "bandpass"; filt.frequency.value = 700;
    windGain = ctx.createGain(); windGain.gain.value = 0;
    src.connect(filt).connect(windGain).connect(ctx.destination); src.start();
  } catch (e) { /* silent is fine */ }
}
export function setWind(altitude, speedKmh) {
  if (windGain) windGain.gain.value = Math.min(0.12, altitude / 600 + speedKmh / 4000);
}
function tone(freq, dur, type = "sine", vol = 0.08, slide = 0) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), ctx.currentTime + dur);
  g.gain.setValueAtTime(vol, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + dur);
}
export const sfx = {
  ribbon: () => { tone(880, 0.18); setTimeout(() => tone(1320, 0.22), 70); },
  pickup: () => tone(660, 0.14, "triangle", 0.09),
  snap: () => tone(1400, 0.3, "sawtooth", 0.06, -1200),
  snag: () => tone(160, 0.35, "square", 0.08, -80),
  clear: () => tone(520, 0.15, "triangle", 0.06),
  count: () => tone(440, 0.15, "square", 0.05),
  go: () => tone(880, 0.4, "square", 0.06),
  finish: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.3, "triangle", 0.09), i * 130)),
};
