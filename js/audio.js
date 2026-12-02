// Avisos tocam por arquivos de áudio (sounds/fx, gerados por tools/gen-sounds.mjs): no iPhone
// é o jeito que toca com mais segurança. A síntese abaixo fica só como reserva.
let ctx = null, gain = null, keeper = null, pool = null, turn = 0;
const POOL = 4;

/**
 * Precisa ser chamado dentro de um toque do usuário (regra do iOS).
 * Com `mixMusic` desligado, um áudio silencioso em repetição põe o iPhone no modo
 * de reprodução: os avisos tocam mesmo com o botão de silencioso ligado.
 */
export function unlock(settings) {
  try { if (navigator.audioSession) navigator.audioSession.type = settings.mixMusic ? 'ambient' : 'playback'; } catch { /* opcional */ }
  // o iPhone só deixa tocar depois que cada player tocou uma vez dentro de um toque
  if (!pool) {
    pool = Array.from({ length: POOL }, () => { const a = new Audio(); a.setAttribute('playsinline', ''); a.preload = 'auto'; return a; });
    for (const a of pool) { a.src = 'sounds/silencio.wav'; a.play().then(() => { if (a.src.endsWith('silencio.wav')) a.pause(); }).catch(() => {}); }
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  if (!ctx) {
    ctx = new AC();
    gain = ctx.createGain();
    const comp = ctx.createDynamicsCompressor();
    gain.connect(comp); comp.connect(ctx.destination);
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  // toque silencioso: destrava o áudio em iPhones mais antigos
  try { const src = ctx.createBufferSource(); src.buffer = ctx.createBuffer(1, 1, 22050); src.connect(ctx.destination); src.start(0); } catch { /* ignora */ }
  if (!settings.mixMusic) {
    if (!keeper) { keeper = new Audio('sounds/silencio.wav'); keeper.loop = true; keeper.setAttribute('playsinline', ''); }
    keeper.play().catch(() => {});
  } else keeper?.pause();
}
/** Solta o modo de reprodução quando o treino para. */
export function rest() { keeper?.pause(); }
export function wake() { if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); }

function tone(freq, at, dur, { type = 'sine', vol = 0.6, to = null, attack = 0.008 } = {}) {
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(gain); o.start(t); o.stop(t + dur + 0.05);
}
const bell = (f, at = 0, len = 1.4, v = 0.5) => [1, 2.76, 5.4, 8.9].forEach((m, i) => tone(f * m, at, len / (i + 1), { vol: v / (i * 1.6 + 1) }));
const rep = (n, gap, fn) => { for (let i = 0; i < n; i++) fn(i * gap); };

export const GROUPS = [
  ['Bipes', { bipe: 'Bipe', 'bipe-duplo': 'Bipe duplo', 'bipe-longo': 'Bipe longo', 'bipe-triplo': 'Três bipes', digital: 'Relógio digital' }],
  ['Sinos', { sino: 'Sino', 'sino-grave': 'Sino grave', sininho: 'Sininho', gongo: 'Gongo', tigela: 'Tigela' }],
  ['Apitos e buzinas', { apito: 'Apito', 'apito-duplo': 'Apito duplo', 'apito-longo': 'Apito longo', buzina: 'Buzina', sirene: 'Sirene' }],
  ['Luta', { ringue: 'Sino de ringue', campainha: 'Campainha', madeira: 'Batida de madeira' }],
  ['Suaves', { gota: 'Gota', acorde: 'Acorde', subida: 'Subida', descida: 'Descida' }],
];
export const SOUNDS = Object.assign({}, ...GROUPS.map(g => g[1]));

const BANK = {
  bipe() { tone(988, 0, 0.25, { type: 'square', vol: 0.3 }); },
  'bipe-duplo'() { rep(2, 0.2, a => tone(988, a, 0.14, { type: 'square', vol: 0.3 })); },
  'bipe-longo'() { tone(880, 0, 0.8, { type: 'square', vol: 0.28 }); },
  'bipe-triplo'() { rep(3, 0.16, a => tone(1175, a, 0.1, { type: 'square', vol: 0.28 })); },
  digital() { rep(2, 0.5, a => rep(4, 0.07, b => tone(2637, a + b, 0.045, { type: 'square', vol: 0.18 }))); },
  sino() { bell(660); },
  'sino-grave'() { bell(330, 0, 2.2, 0.6); },
  sininho() { bell(1320, 0, 0.9, 0.35); bell(1320, 0.18, 0.9, 0.3); },
  gongo() { [110, 164, 221, 331, 447].forEach((f, i) => tone(f, 0, 2.6 - i * 0.3, { vol: 0.6 / (i + 1), type: 'triangle', attack: 0.02 })); },
  tigela() { [432, 864.5, 1296.8].forEach((f, i) => tone(f, 0, 3 - i * 0.6, { vol: 0.35 / (i + 1), attack: 0.08 })); },
  apito() { tone(2300, 0, 0.5, { vol: 0.45, to: 2500 }); },
  'apito-duplo'() { tone(2300, 0, 0.16, { vol: 0.45, to: 2500 }); tone(2400, 0.22, 0.4, { vol: 0.45, to: 2250 }); },
  'apito-longo'() { tone(2350, 0, 1.3, { vol: 0.42, to: 2450 }); },
  buzina() { [233, 294, 349].forEach(f => tone(f, 0, 0.9, { type: 'sawtooth', vol: 0.16, attack: 0.02 })); },
  sirene() { tone(600, 0, 0.6, { type: 'triangle', vol: 0.4, to: 1300 }); tone(1300, 0.6, 0.6, { type: 'triangle', vol: 0.4, to: 600 }); },
  ringue() { rep(3, 0.28, a => bell(880, a, 0.8, 0.45)); },
  campainha() { rep(10, 0.06, a => tone(1568, a, 0.05, { type: 'triangle', vol: 0.3 })); },
  madeira() { rep(2, 0.18, a => tone(1100, a, 0.06, { type: 'triangle', vol: 0.6, to: 700 })); },
  gota() { tone(1400, 0, 0.18, { vol: 0.5, to: 500 }); },
  acorde() { [523, 659, 784].forEach(f => tone(f, 0, 1.2, { type: 'triangle', vol: 0.3, attack: 0.03 })); },
  subida() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.1, 0.35, { type: 'triangle', vol: 0.4 })); },
  descida() { [1047, 784, 659, 523].forEach((f, i) => tone(f, i * 0.1, 0.35, { type: 'triangle', vol: 0.4 })); },
  // utilitários
  conta() { tone(740, 0, 0.12, { type: 'triangle', vol: 0.6 }); },
  tique() { tone(1800, 0, 0.03, { type: 'square', vol: 0.12 }); },
  fim() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.16, 0.5, { type: 'triangle', vol: 0.6 })); },
};

function out(name, level) {
  if (!BANK[name]) return;
  if (pool) {
    const a = pool[turn++ % POOL];
    try {
      a.pause(); a.src = 'sounds/fx/' + name + '.wav'; a.volume = Math.min(1, Math.max(0, level)); a.currentTime = 0;
      a.play().catch(() => synth(name, level));
      return;
    } catch { /* cai na síntese */ }
  }
  synth(name, level);
}
function synth(name, level) {
  if (!ctx) return;
  const go = () => { gain.gain.value = level; BANK[name](); };
  // o iPhone libera o áudio um instante depois do toque: espera em vez de perder o som
  if (ctx.state === 'running') go();
  else ctx.resume().then(() => { if (ctx.state === 'running') go(); }).catch(() => {});
}
/** Som de aviso durante o treino. */
export function play(name, st) { out(name, st.volume / 100 * st.soundVolume / 100); }
/** Pré-escuta nos ajustes, mesmo com o som do intervalo desligado. */
export function preview(name, st) { unlock(st); out(name, Math.max(0.2, st.volume / 100 * st.soundVolume / 100)); }

export function speak(text, st) {
  if (!st.voice || !('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'pt-BR'; u.volume = st.volume / 100 * st.voiceVolume / 100; u.rate = 1.1;
  const v = speechSynthesis.getVoices(), pick = v.find(x => /pt[-_]BR/i.test(x.lang)) || v.find(x => /^pt/i.test(x.lang));
  if (pick) u.voice = pick;
  // no iPhone, cancelar e falar em seguida às vezes perde a fala
  if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel();
  speechSynthesis.speak(u);
}
export const hush = () => window.speechSynthesis?.cancel();

/** Estado do áudio, para a tela de teste. */
export function audioInfo() {
  return {
    webaudio: !!(window.AudioContext || window.webkitAudioContext),
    files: pool ? 'prontos' : 'não iniciados',
    state: ctx ? ctx.state : 'não criado',
    rate: ctx ? ctx.sampleRate : 0,
    session: navigator.audioSession ? navigator.audioSession.type : 'sem suporte',
    voices: 'speechSynthesis' in window ? speechSynthesis.getVoices().length : -1,
    pt: 'speechSynthesis' in window ? (speechSynthesis.getVoices().find(v => /^pt/i.test(v.lang))?.name ?? 'nenhuma') : '—',
  };
}
