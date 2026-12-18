// audio.js — procedural WebAudio: rope creaks, card snaps, river splashes.
// No audio files, no network. Every sound is two oscillators and a noise puff.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function splash(delay = 0) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.floor(ac.sampleRate * 0.35);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1400, t0);
  filter.frequency.exponentialRampToValueAtTime(300, t0 + 0.35);
  const amp = ac.createGain();
  amp.gain.setValueAtTime(0.16, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.35);
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  select() { tone(660, 0.07, 'triangle', 0.06); },
  lay() { tone(220, 0.16, 'triangle', 0.14, 330); tone(880, 0.1, 'sine', 0.07, null, 0.05); },
  drop() { tone(520, 0.5, 'sawtooth', 0.05, 90); splash(0.42); },
  cut() { tone(1400, 0.12, 'square', 0.05, 500); splash(0.25); },
  gust() { tone(300, 0.4, 'sine', 0.08, 900); },
  discard() { tone(440, 0.1, 'triangle', 0.06, 380); },
  charm() { [523, 659, 784].forEach((f, i) => tone(f, 0.22, 'sine', 0.09, null, i * 0.09)); },
  win() { [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.4, 'triangle', 0.11, null, i * 0.13)); },
  loss() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.45, 'triangle', 0.1, null, i * 0.16)); splash(0.5); },
};
