// Gera os arquivos .wav dos avisos (mesma síntese de js/audio.js). Uso: node tools/gen-sounds.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
const RATE = 22050, NYQ = RATE / 2 - 500;
let buf;
function tone(freq, at, dur, { type = 'sine', vol = 0.6, to = null, attack = 0.008 } = {}) {
  const s0 = Math.round(at * RATE), n = Math.round((dur + 0.05) * RATE);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / RATE, f = to ? freq * Math.pow(to / freq, Math.min(1, t / dur)) : freq;
    if (f > NYQ) return;
    ph += f / RATE; const p = ph % 1;
    const w = type === 'square' ? (p < 0.5 ? 1 : -1) : type === 'triangle' ? 4 * Math.abs(p - 0.5) - 1 : type === 'sawtooth' ? 2 * p - 1 : Math.sin(2 * Math.PI * p);
    let g;
    if (t < attack) g = 0.0001 * Math.pow(vol / 0.0001, t / attack);
    else if (t < dur) g = vol * Math.pow(0.0001 / vol, (t - attack) / (dur - attack));
    else g = 0;
    const k = s0 + i; if (k >= buf.length) return;
    buf[k] += w * g;
  }
}
const bell = (f, at = 0, len = 1.4, v = 0.5) => [1, 2.76, 5.4, 8.9].forEach((m, i) => tone(f * m, at, len / (i + 1), { vol: v / (i * 1.6 + 1) }));
const rep = (n, gap, fn) => { for (let i = 0; i < n; i++) fn(i * gap); };
const BANK = {
  bipe: [0.4, () => tone(988, 0, 0.25, { type: 'square', vol: 0.3 })],
  'bipe-duplo': [0.5, () => rep(2, 0.2, a => tone(988, a, 0.14, { type: 'square', vol: 0.3 }))],
  'bipe-longo': [0.95, () => tone(880, 0, 0.8, { type: 'square', vol: 0.28 })],
  'bipe-triplo': [0.5, () => rep(3, 0.16, a => tone(1175, a, 0.1, { type: 'square', vol: 0.28 }))],
  digital: [0.9, () => rep(2, 0.5, a => rep(4, 0.07, b => tone(2637, a + b, 0.045, { type: 'square', vol: 0.18 })))],
  sino: [1.5, () => bell(660)],
  'sino-grave': [2.3, () => bell(330, 0, 2.2, 0.6)],
  sininho: [1.15, () => { bell(1320, 0, 0.9, 0.35); bell(1320, 0.18, 0.9, 0.3); }],
  gongo: [2.7, () => [110, 164, 221, 331, 447].forEach((f, i) => tone(f, 0, 2.6 - i * 0.3, { vol: 0.6 / (i + 1), type: 'triangle', attack: 0.02 }))],
  tigela: [3.1, () => [432, 864.5, 1296.8].forEach((f, i) => tone(f, 0, 3 - i * 0.6, { vol: 0.35 / (i + 1), attack: 0.08 }))],
  apito: [0.6, () => tone(2300, 0, 0.5, { vol: 0.45, to: 2500 })],
  'apito-duplo': [0.7, () => { tone(2300, 0, 0.16, { vol: 0.45, to: 2500 }); tone(2400, 0.22, 0.4, { vol: 0.45, to: 2250 }); }],
  'apito-longo': [1.4, () => tone(2350, 0, 1.3, { vol: 0.42, to: 2450 })],
  buzina: [1, () => [233, 294, 349].forEach(f => tone(f, 0, 0.9, { type: 'sawtooth', vol: 0.16, attack: 0.02 }))],
  sirene: [1.3, () => { tone(600, 0, 0.6, { type: 'triangle', vol: 0.4, to: 1300 }); tone(1300, 0.6, 0.6, { type: 'triangle', vol: 0.4, to: 600 }); }],
  ringue: [1.45, () => rep(3, 0.28, a => bell(880, a, 0.8, 0.45))],
  campainha: [0.7, () => rep(10, 0.06, a => tone(1568, a, 0.05, { type: 'triangle', vol: 0.3 }))],
  madeira: [0.3, () => rep(2, 0.18, a => tone(1100, a, 0.06, { type: 'triangle', vol: 0.6, to: 700 }))],
  gota: [0.25, () => tone(1400, 0, 0.18, { vol: 0.5, to: 500 })],
  acorde: [1.3, () => [523, 659, 784].forEach(f => tone(f, 0, 1.2, { type: 'triangle', vol: 0.3, attack: 0.03 }))],
  subida: [0.7, () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.1, 0.35, { type: 'triangle', vol: 0.4 }))],
  descida: [0.7, () => [1047, 784, 659, 523].forEach((f, i) => tone(f, i * 0.1, 0.35, { type: 'triangle', vol: 0.4 }))],
  conta: [0.2, () => tone(740, 0, 0.12, { type: 'triangle', vol: 0.6 })],
  tique: [0.08, () => tone(1800, 0, 0.03, { type: 'square', vol: 0.12 })],
  fim: [1.05, () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.16, 0.5, { type: 'triangle', vol: 0.6 }))],
};
function wav(samples) {
  const b = Buffer.alloc(44 + samples.length * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + samples.length * 2, 4); b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(RATE, 24);
  b.writeUInt32LE(RATE * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((v, i) => b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), 44 + i * 2));
  return b;
}
const out = new URL('../sounds/fx/', import.meta.url); mkdirSync(out, { recursive: true });
for (const [name, [len, fn]] of Object.entries(BANK)) {
  buf = new Float32Array(Math.round(len * RATE)); fn();
  let peak = 0; for (const v of buf) peak = Math.max(peak, Math.abs(v));
  const k = (name === 'tique' ? 0.35 : 0.9) / Math.max(peak, 0.0001); // normaliza: alto e sem estourar
  for (let i = 0; i < buf.length; i++) buf[i] *= k;
  writeFileSync(new URL(name + '.wav', out), wav(buf));
}
console.log(Object.keys(BANK).length, 'arquivos');
