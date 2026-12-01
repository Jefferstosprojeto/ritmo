// Motor puro: sem DOM, sem áudio. Tudo em segundos.
export const MAX_STEPS = 5000;
export const COLORS = ['#ff6b4a', '#ffb020', '#4fd1a5', '#4aa8ff', '#a98bff', '#ff7eb6'];
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

const int = (v, lo, hi, d) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d;
};
const str = (v, n, d) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : d);

/** Normaliza um treino vindo do editor, do armazenamento ou de um backup. */
export function sanitize(w) {
  if (!w || typeof w !== 'object' || Array.isArray(w)) return null;
  const rounds = (Array.isArray(w.rounds) ? w.rounds : []).slice(0, 20).map(r => {
    const iv = (Array.isArray(r?.intervals) ? r.intervals : [])
      .filter(i => i && typeof i === 'object').slice(0, 20)
      .map(i => {
        const kind = i.kind === 'rest' ? 'rest' : 'work';
        return { kind, name: str(i.name, 30, kind === 'rest' ? 'Descanso' : 'Exercício'), seconds: int(i.seconds, 1, 35999, 30) };
      });
    return { intervals: iv.length ? iv : [{ kind: 'work', name: 'Exercício', seconds: 30 }], repeats: int(r?.repeats, 1, 99, 1) };
  });
  return {
    id: /^[\w-]{1,40}$/.test(w.id) ? w.id : uid(),
    name: str(w.name, 40, 'Meu treino'),
    color: /^#[0-9a-f]{6}$/i.test(w.color) ? w.color : COLORS[0],
    prepare: int(w.prepare, 0, 3599, 10),
    rounds: rounds.length ? rounds : [{
      intervals: [{ kind: 'work', name: 'Exercício', seconds: 30 }, { kind: 'rest', name: 'Descanso', seconds: 15 }], repeats: 4,
    }],
    cycles: int(w.cycles, 1, 99, 1),
    cycleRest: int(w.cycleRest, 0, 3599, 0),
    cooldown: int(w.cooldown, 0, 3599, 0),
    skipLastRest: w.skipLastRest !== false,
  };
}

/** Transforma o treino na sequência linear de passos. */
export function expand(w) {
  const out = [];
  let t = 0;
  const add = (type, name, seconds, extra) => {
    if (!(seconds > 0) || out.length >= MAX_STEPS) return;
    out.push({ type, name, seconds, start: t, end: t + seconds, ...extra });
    t += seconds;
  };
  const first = { repsLeft: w.rounds[0].repeats, cyclesLeft: w.cycles };
  add('prepare', 'Preparar', w.prepare, first);
  for (let c = 0; c < w.cycles && out.length < MAX_STEPS; c++) {
    const lastCycle = c === w.cycles - 1;
    w.rounds.forEach((r, ri) => {
      for (let p = 0; p < r.repeats && out.length < MAX_STEPS; p++) {
        r.intervals.forEach((iv, ii) => {
          const tail = ri === w.rounds.length - 1 && p === r.repeats - 1 && ii === r.intervals.length - 1;
          // o descanso do fim só é pulado se não separar dois ciclos
          if (tail && iv.kind === 'rest' && w.skipLastRest && r.intervals.length > 1 && (lastCycle || w.cycleRest > 0)) return;
          add(iv.kind, iv.name, iv.seconds, { repsLeft: r.repeats - p, cyclesLeft: w.cycles - c, round: ri + 1, rounds: w.rounds.length });
        });
      }
    });
    if (!lastCycle) add('cycleRest', 'Descanso entre ciclos', w.cycleRest, { repsLeft: w.rounds[0].repeats, cyclesLeft: w.cycles - c - 1 });
  }
  add('cooldown', 'Volta à calma', w.cooldown, { repsLeft: 0, cyclesLeft: 0 });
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
  (n, x) => n + (x.type === 'work' ? Math.max(0, Math.min(b, x.end) - Math.max(a, x.start)) : 0), 0);

export function fmt(sec) {
  const n = Math.max(0, Math.floor(sec)), h = Math.floor(n / 3600);
  const p = v => String(v).padStart(2, '0');
  return (h ? h + ':' : '') + p(Math.floor(n % 3600 / 60)) + ':' + p(n % 60);
}

export function presets() {
  const ex = (s, n = 'Exercício') => ({ kind: 'work', name: n, seconds: s });
  const re = s => ({ kind: 'rest', name: 'Descanso', seconds: s });
  return [
    { id: 'p-tabata', name: 'Tabata', color: COLORS[0], rounds: [{ intervals: [ex(20), re(10)], repeats: 8 }] },
    { id: 'p-hiit', name: 'HIIT 40/20', color: COLORS[1], rounds: [{ intervals: [ex(40), re(20)], repeats: 6 }], cycles: 3, cycleRest: 60, cooldown: 60 },
    { id: 'p-circ', name: 'Circuito', color: COLORS[2], rounds: [{ intervals: [ex(45, 'Agachamento'), re(15), ex(45, 'Flexão'), re(15), ex(45, 'Prancha'), re(15)], repeats: 1 }], cycles: 3, cycleRest: 90, cooldown: 60 },
    { id: 'p-box', name: 'Boxe', color: COLORS[3], prepare: 15, rounds: [{ intervals: [ex(180, 'Round'), re(60)], repeats: 5 }] },
    { id: 'p-emom', name: 'EMOM 10', color: COLORS[4], rounds: [{ intervals: [ex(60, 'Minuto')], repeats: 10 }] },
    { id: 'p-pir', name: 'Pirâmide', color: COLORS[5], rounds: [20, 30, 40, 30, 20].map(s => ({ intervals: [ex(s), re(15)], repeats: 1 })) },
  ].map(sanitize);
}
