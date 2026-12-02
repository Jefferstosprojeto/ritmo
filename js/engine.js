// Motor puro: sem DOM, sem áudio. Tudo em segundos.
export const MAX_STEPS = 5000;
// paleta própria: amarelo, laranja, vermelho, verde, azul, roxo
export const COLORS = ['#ffd23f', '#ff8c2b', '#f2433a', '#8be04e', '#2f8cff', '#b45cff'];
export const DEF = { prepare: COLORS[0], work: COLORS[3], rest: COLORS[2], cycleRest: COLORS[5], cooldown: COLORS[4], lap: COLORS[3] };
export const PHASE_NAME = { prepare: 'Preparar', cycleRest: 'Descanso entre ciclos', cooldown: 'Relaxar', lap: 'Tempo de volta' };
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

const int = (v, lo, hi, d) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d;
};
const str = (v, n, d) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : d);
const hex = (v, d) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : d);
const snd = v => (typeof v === 'string' && /^[a-z0-9-]{1,20}$/.test(v) ? v : '');
const look = (o, type) => ({ color: hex(o?.color, DEF[type]), sound: snd(o?.sound) });

/** Normaliza um treino vindo do editor, do armazenamento, de um link ou de um backup. */
export function sanitize(w) {
  if (!w || typeof w !== 'object' || Array.isArray(w)) return null;
  const mode = w.mode === 'stopwatch' ? 'stopwatch' : 'timer';
  const rounds = (Array.isArray(w.rounds) ? w.rounds : []).slice(0, 20).map(r => {
    const iv = (Array.isArray(r?.intervals) ? r.intervals : [])
      .filter(i => i && typeof i === 'object').slice(0, 20)
      .map(i => {
        const kind = i.kind === 'rest' ? 'rest' : 'work';
        return { kind, name: str(i.name, 30, kind === 'rest' ? 'Descansar' : 'Exercício'), seconds: int(i.seconds, 1, 35999, 30), ...look(i, kind) };
      });
    return { intervals: iv.length ? iv : [{ kind: 'work', name: 'Exercício', seconds: 30, ...look(null, 'work') }], repeats: int(r?.repeats, 1, 99, 1) };
  });
  const ph = w.phase && typeof w.phase === 'object' ? w.phase : {};
  return {
    id: /^[\w-]{1,40}$/.test(w.id) ? w.id : uid(),
    mode,
    name: str(w.name, 40, mode === 'stopwatch' ? 'Cronômetro' : 'Novo timer'),
    desc: typeof w.desc === 'string' ? w.desc.trim().slice(0, 80) : '',
    color: hex(w.color, COLORS[3]),
    prepare: int(w.prepare, 0, 3599, 10),
    lap: int(w.lap, 0, 35999, 60),
    rounds: rounds.length ? rounds : [{
      intervals: [{ kind: 'work', name: 'Exercício', seconds: 20, ...look(null, 'work') }, { kind: 'rest', name: 'Descansar', seconds: 10, ...look(null, 'rest') }], repeats: 8,
    }],
    cycles: int(w.cycles, 1, 99, 1),
    cycleRest: int(w.cycleRest, 0, 3599, 0),
    cooldown: int(w.cooldown, 0, 3599, 0),
    skipLastRest: w.skipLastRest !== false,
    phase: { prepare: look(ph.prepare, 'prepare'), cycleRest: look(ph.cycleRest, 'cycleRest'), cooldown: look(ph.cooldown, 'cooldown') },
  };
}

/** Transforma o treino na sequência linear de passos. */
export function expand(w) {
  const out = [];
  let t = 0;
  const add = (type, name, seconds, extra) => {
    if (!(seconds > 0) || out.length >= MAX_STEPS) return;
    out.push({ type, name, seconds, start: t, end: t + seconds, color: DEF[type], sound: '', ...extra });
    t += seconds;
  };
  const first = { repsLeft: w.rounds[0].repeats, cyclesLeft: w.cycles, ...w.phase.prepare };
  add('prepare', PHASE_NAME.prepare, w.prepare, first);
  if (w.mode === 'stopwatch') {
    add('lap', PHASE_NAME.lap, Infinity, { lap: w.lap, repsLeft: 0, cyclesLeft: 0 });
    return out;
  }
  for (let c = 0; c < w.cycles && out.length < MAX_STEPS; c++) {
    const lastCycle = c === w.cycles - 1;
    w.rounds.forEach((r, ri) => {
      for (let p = 0; p < r.repeats && out.length < MAX_STEPS; p++) {
        r.intervals.forEach((iv, ii) => {
          const tail = ri === w.rounds.length - 1 && p === r.repeats - 1 && ii === r.intervals.length - 1;
          // o descanso do fim só é pulado se não separar dois ciclos
          if (tail && iv.kind === 'rest' && w.skipLastRest && r.intervals.length > 1 && (lastCycle || w.cycleRest > 0)) return;
          add(iv.kind, iv.name, iv.seconds, { color: iv.color, sound: iv.sound, repsLeft: r.repeats - p, cyclesLeft: w.cycles - c, round: ri + 1, rounds: w.rounds.length, ri, ii });
        });
      }
    });
    if (!lastCycle) add('cycleRest', PHASE_NAME.cycleRest, w.cycleRest, { ...w.phase.cycleRest, repsLeft: w.rounds[0].repeats, cyclesLeft: w.cycles - c - 1 });
  }
  add('cooldown', PHASE_NAME.cooldown, w.cooldown, { ...w.phase.cooldown, repsLeft: 0, cyclesLeft: 0 });
  return out;
}

export const total = s => (s.length ? s[s.length - 1].end : 0);

/** Índice do passo em `pos`; -1 = terminou. */
export function locate(s, pos) {
  if (pos >= total(s)) return -1;
  let lo = 0, hi = s.length - 1;
  while (lo < hi) {
    const m = (lo + hi) >> 1;
    if (pos < s[m].end) hi = m; else lo = m + 1;
  }
  return lo;
}

/** Relógio por hora do sistema: continua certo se a página congelar em segundo plano. */
export class Clock {
  constructor(now = () => Date.now()) { this.now = now; this.base = 0; this.t0 = null; }
  get running() { return this.t0 !== null; }
  pos() { return this.base + (this.running ? (this.now() - this.t0) / 1000 : 0); }
  start() { if (!this.running) this.t0 = this.now(); }
  pause() { this.base = this.pos(); this.t0 = null; }
  seek(p) { this.base = Math.max(0, p); if (this.running) this.t0 = this.now(); }
}

/** Segundos inteiros (restantes) cruzados ao cair de `a` para `b`. */
export function crossed(a, b) {
  const r = [];
  for (let n = Math.ceil(a) - 1; n >= b; n--) r.push(n);
  return r;
}

export const workOverlap = (s, a, b) => s.reduce(
  (n, x) => n + (x.type === 'work' || x.type === 'lap' ? Math.max(0, Math.min(b, x.end) - Math.max(a, x.start)) : 0), 0);

const p2 = v => String(v).padStart(2, '0');
export function fmt(sec) {
  const n = Math.max(0, Math.floor(sec)), h = Math.floor(n / 3600);
  return (h ? h + ':' : '') + p2(Math.floor(n % 3600 / 60)) + ':' + p2(n % 60);
}
/** Tempo do player no formato escolhido. `up` = contagem crescente (cronômetro). */
export function fmtClock(sec, format = '00:00', up = false) {
  sec = Math.max(0, sec);
  if (format === '00:00') return fmt(up ? sec : Math.ceil(sec - 1e-9));
  const cs = Math.floor(sec * 100 + 1e-6), n = Math.floor(cs / 100), h = Math.floor(n / 3600), m = Math.floor(n % 3600 / 60), s = n % 60;
  const head = h ? h + ':' + p2(m) : format === '0:00.0' ? String(m) : p2(m);
  return head + ':' + p2(s) + (format === '0:00.0' ? '.' + Math.floor(cs % 100 / 10) : '.' + p2(cs % 100));
}
/** Tempo curto do editor: ":20", "1:30", "1:00:00". */
export function short(sec) {
  const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
  return h ? `${h}:${p2(m)}:${p2(s)}` : m ? `${m}:${p2(s)}` : ':' + p2(s);
}

/** Cor do texto sobre uma cor de fundo. */
export function ink(c) {
  const v = parseInt(c.slice(1), 16), f = x => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
  const L = 0.2126 * f(v >> 16) + 0.7152 * f(v >> 8 & 255) + 0.0722 * f(v & 255);
  return L > 0.3 ? '#101010' : '#ffffff';
}

/** Link de compartilhamento: o treino vai no próprio endereço, sem servidor. */
export function encode(w) {
  const x = sanitize(w); delete x.id;
  const b = new TextEncoder().encode(JSON.stringify(x));
  let s = ''; b.forEach(c => { s += String.fromCharCode(c); });
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function decode(code) {
  const m = String(code).trim().match(/(?:[#&?]t=)?([A-Za-z0-9_-]{8,20000})$/);
  if (!m) return null;
  try {
    const bin = atob(m[1].replace(/-/g, '+').replace(/_/g, '/'));
    const w = sanitize(JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0)))));
    if (w) w.id = uid();
    return w;
  } catch { return null; }
}
