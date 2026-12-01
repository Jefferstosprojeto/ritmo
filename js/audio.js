// Sons sintetizados (nenhum arquivo de áudio) e voz do próprio aparelho.
let ctx = null, gain = null;

/** Precisa ser chamado dentro de um toque do usuário (regra do iOS). */
export function unlock(settings) {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  // iOS: 'transient' toca por cima da música; 'playback' soa mesmo no silencioso
  try { if (navigator.audioSession) navigator.audioSession.type = settings.mixMusic ? 'transient' : 'playback'; } catch { /* opcional */ }
  if (!ctx) {
    ctx = new AC();
    gain = ctx.createGain();
    const comp = ctx.createDynamicsCompressor();
    gain.connect(comp); comp.connect(ctx.destination);
  }
  wake();
}
export function wake() { if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); }

function tone(freq, at, dur, { type = 'sine', vol = 0.6, to = null } = {}) {
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.linearRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(gain); o.start(t); o.stop(t + dur + 0.05);
}

const BANK = {
  sino() { [880, 1320, 1975, 2640].forEach((f, i) => tone(f, 0, 1.1 - i * 0.2, { vol: 0.5 / (i + 1) })); },
  bipe() { tone(988, 0, 0.16, { type: 'square', vol: 0.3 }); tone(988, 0.22, 0.3, { type: 'square', vol: 0.3 }); },
  apito() { tone(2300, 0, 0.14, { vol: 0.5, to: 2500 }); tone(2400, 0.18, 0.4, { vol: 0.5, to: 2250 }); },
  gongo() { [110, 164, 221, 331, 447].forEach((f, i) => tone(f, 0, 2 - i * 0.25, { vol: 0.6 / (i + 1), type: 'triangle' })); },
  conta() { tone(740, 0, 0.12, { type: 'triangle', vol: 0.6 }); },
  tique() { tone(1800, 0, 0.03, { type: 'square', vol: 0.12 }); },
  fim() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.16, 0.5, { type: 'triangle', vol: 0.6 })); },
};

export function play(name, settings) {
  if (!settings.sound || !ctx || ctx.state !== 'running') return;
  gain.gain.value = settings.volume / 100;
  BANK[name]?.();
}

export function speak(text, settings) {
  if (!settings.voice || !settings.sound || !('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'pt-BR'; u.volume = settings.volume / 100; u.rate = 1.1;
  const v = speechSynthesis.getVoices(), pick = v.find(x => /pt[-_]BR/i.test(x.lang)) || v.find(x => /^pt/i.test(x.lang));
  if (pick) u.voice = pick;
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}
export const hush = () => window.speechSynthesis?.cancel();
