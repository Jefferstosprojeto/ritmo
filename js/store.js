import { sanitize, uid } from './engine.js';
import { starters } from './templates.js';
import { SOUNDS } from './audio.js';

const K = { w: 'ritmo.workouts', h: 'ritmo.history', s: 'ritmo.settings', a: 'ritmo.active' };
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => {
  try { localStorage.setItem(k, JSON.stringify(v)); return true; }
  catch (e) { console.error('Não foi possível salvar', e); return false; }
};

export const FORMATS = ['00:00', '0:00.0', '00:00.00'];
export const DEFAULTS = {
  volume: 90, defaultSound: 'sino', intervalSound: true, soundVolume: 100,
  voice: true, countdown: true, ten: true, half: false, sayName: true, voiceVolume: 100,
  tick: false, vibrate: true, mixMusic: false, audioRev: 2,
  flash: false, soft: false, openLast: false, format: '00:00', weeklyGoal: 3, lastId: '', theme: 'classico',
};

const cleanSettings = s => {
  const o = { ...DEFAULTS };
  for (const k of Object.keys(o)) if (s && typeof s[k] === typeof o[k]) o[k] = s[k];
  if (s && typeof s.sound === 'boolean' && !s.sound) o.intervalSound = o.voice = false; // ajuste da v1
  if (s?.workSound && SOUNDS[s.workSound] && !s.defaultSound) o.defaultSound = s.workSound;
  // v7: o padrão passou a tocar mesmo no silencioso (muita gente não ouvia nada)
  if (o.audioRev !== 2) { o.mixMusic = false; o.audioRev = 2; }
  if (!SOUNDS[o.defaultSound]) o.defaultSound = DEFAULTS.defaultSound;
  if (!FORMATS.includes(o.format)) o.format = DEFAULTS.format;
  if (!['classico', 'setubal'].includes(o.theme)) o.theme = DEFAULTS.theme;
  for (const k of ['volume', 'soundVolume', 'voiceVolume']) o[k] = Math.min(100, Math.max(0, Math.round(o[k])));
  o.weeklyGoal = Math.min(14, Math.max(1, Math.round(o.weeklyGoal)));
  o.lastId = String(o.lastId).slice(0, 40);
  return o;
};
const cleanEntry = e => (e && Number.isFinite(e.date) && Number.isFinite(e.elapsed) ? {
  id: typeof e.id === 'string' ? e.id.slice(0, 40) : uid(), date: e.date, name: String(e.name ?? 'Treino').slice(0, 40),
  color: /^#[0-9a-f]{6}$/i.test(e.color) ? e.color : '#8be04e',
  elapsed: Math.max(0, e.elapsed), work: Math.max(0, Number(e.work) || 0), done: e.done === true,
} : null);
const list = (v, f) => (Array.isArray(v) ? v.map(f).filter(Boolean) : []);

export const store = {
  workouts() {
    const v = read(K.w, null);
    if (v) return list(v, sanitize);
    const p = starters(); write(K.w, p); return p;
  },
  workout(id) { return this.workouts().find(w => w.id === id) ?? null; },
  saveWorkout(w) {
    const all = this.workouts(), i = all.findIndex(x => x.id === w.id);
    if (i < 0) all.push(w); else all[i] = w;
    return write(K.w, all);
  },
  removeWorkout(id) { return write(K.w, this.workouts().filter(w => w.id !== id)); },
  restoreStarters() {
    const all = this.workouts(), ids = new Set(all.map(w => w.id));
    return write(K.w, [...all, ...starters().filter(p => !ids.has(p.id))]);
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
  exportAll() { return { app: 'ritmo', version: 2, workouts: this.workouts(), history: this.history(), settings: this.settings() }; },
  importAll(d) {
    if (!d || d.app !== 'ritmo' || !Array.isArray(d.workouts)) throw new Error('Este arquivo não é um backup do Ritmo.');
    const w = new Map(this.workouts().map(x => [x.id, x]));
    list(d.workouts, sanitize).forEach(x => w.set(x.id, x));
    const h = new Map(this.history().map(x => [x.id, x]));
    list(d.history, cleanEntry).forEach(x => h.set(x.id, x));
    const ok = write(K.w, [...w.values()]) && write(K.h, [...h.values()]) && this.saveSettings({ ...this.settings(), ...d.settings });
    if (!ok) throw new Error('Sem espaço para salvar o backup.');
  },
};
