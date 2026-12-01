import { sanitize, presets, uid } from './engine.js';

const K = { w: 'ritmo.workouts', h: 'ritmo.history', s: 'ritmo.settings', a: 'ritmo.active' };
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => {
  try { localStorage.setItem(k, JSON.stringify(v)); return true; }
  catch (e) { console.error('Não foi possível salvar', e); return false; }
};

export const SOUNDS = { sino: 'Sino', bipe: 'Bipe', apito: 'Apito', gongo: 'Gongo' };
export const DEFAULTS = {
  sound: true, volume: 80, workSound: 'sino', restSound: 'bipe', countdown: true, tick: false,
  voice: true, half: false, flash: true, vibrate: true, mixMusic: true, weeklyGoal: 3,
};

const cleanSettings = s => {
  const o = { ...DEFAULTS };
  for (const k of Object.keys(o)) if (s && typeof s[k] === typeof o[k]) o[k] = s[k];
  if (!SOUNDS[o.workSound]) o.workSound = DEFAULTS.workSound;
  if (!SOUNDS[o.restSound]) o.restSound = DEFAULTS.restSound;
  o.volume = Math.min(100, Math.max(0, o.volume));
  o.weeklyGoal = Math.min(14, Math.max(1, Math.round(o.weeklyGoal)));
  return o;
};
const cleanEntry = e => (e && Number.isFinite(e.date) && Number.isFinite(e.elapsed) ? {
  id: typeof e.id === 'string' ? e.id.slice(0, 40) : uid(), date: e.date, name: String(e.name ?? 'Treino').slice(0, 40),
  color: /^#[0-9a-f]{6}$/i.test(e.color) ? e.color : '#ff6b4a',
  elapsed: Math.max(0, e.elapsed), work: Math.max(0, Number(e.work) || 0), done: e.done === true,
} : null);
const list = (v, f) => (Array.isArray(v) ? v.map(f).filter(Boolean) : []);

export const store = {
  workouts() {
    const v = read(K.w, null);
    if (v) return list(v, sanitize);
    const p = presets(); write(K.w, p); return p;
  },
  saveWorkout(w) {
    const all = this.workouts(), i = all.findIndex(x => x.id === w.id);
    if (i < 0) all.unshift(w); else all[i] = w;
    return write(K.w, all);
  },
  removeWorkout(id) { return write(K.w, this.workouts().filter(w => w.id !== id)); },
  restorePresets() {
    const all = this.workouts(), ids = new Set(all.map(w => w.id));
    return write(K.w, [...all, ...presets().filter(p => !ids.has(p.id))]);
  },
  history() { return list(read(K.h, []), cleanEntry).sort((a, b) => b.date - a.date); },
  addHistory(e) { return write(K.h, [e, ...this.history()].slice(0, 2000)); },
  removeHistory(id) { return write(K.h, this.history().filter(e => e.id !== id)); },
  settings() { return cleanSettings(read(K.s, {})); },
  saveSettings(s) { return write(K.s, cleanSettings(s)); },
  active() {
    const a = read(K.a, null), w = a && sanitize(a.workout);
    return w && Number.isFinite(a.pos) ? { workout: w, pos: Math.max(0, a.pos), elapsed: Number(a.elapsed) || 0, work: Number(a.work) || 0 } : null;
  },
  saveActive(a) { if (a) write(K.a, a); else localStorage.removeItem(K.a); },
  exportAll() { return { app: 'ritmo', version: 1, workouts: this.workouts(), history: this.history(), settings: this.settings() }; },
  importAll(d) {
    if (!d || d.app !== 'ritmo' || !Array.isArray(d.workouts)) throw new Error('Este arquivo não é um backup do Ritmo.');
    const w = new Map(this.workouts().map(x => [x.id, x]));
    list(d.workouts, sanitize).forEach(x => w.set(x.id, x));
    const h = new Map(this.history().map(x => [x.id, x]));
    list(d.history, cleanEntry).forEach(x => h.set(x.id, x));
    const ok = write(K.w, [...w.values()]) && write(K.h, [...h.values()]) && this.saveSettings(d.settings);
    if (!ok) throw new Error('Sem espaço para salvar o backup.');
  },
};
