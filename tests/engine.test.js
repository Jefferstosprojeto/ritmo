import test from 'node:test';
import assert from 'node:assert/strict';
import { expand, total, Clock, locate, crossed, workOverlap, sanitize, fmt, fmtClock, short, ink, encode, decode, MAX_STEPS, DEF } from '../js/engine.js';
import { CATEGORIES, starters, blank } from '../js/templates.js';

const W = (o = {}) => sanitize({ name: 'T', prepare: 5, rounds: [{ intervals: [{ kind: 'work', name: 'Exercício', seconds: 20 }, { kind: 'rest', name: 'Descanso', seconds: 10 }], repeats: 2 }], cycles: 2, cycleRest: 30, cooldown: 15, skipLastRest: true, ...o });

test('expande preparo, repetições, ciclos e volta à calma', () => {
  const s = expand(W());
  assert.deepEqual(s.map(x => x.type), ['prepare', 'work', 'rest', 'work', 'cycleRest', 'work', 'rest', 'work', 'cooldown']);
  assert.equal(total(s), 5 + (20 + 10 + 20) * 2 + 30 + 15);
});
test('mantém o último descanso quando pedido', () => {
  assert.equal(expand(W({ skipLastRest: false })).filter(x => x.type === 'rest').length, 4);
});
test('sem descanso entre ciclos, só o descanso final é pulado', () => {
  assert.deepEqual(expand(W({ cycleRest: 0, cooldown: 0, prepare: 0 })).map(x => x.type), ['work', 'rest', 'work', 'rest', 'work', 'rest', 'work']);
});
test('rounds com tempos diferentes (pirâmide)', () => {
  const r = [30, 60, 30].map(n => ({ intervals: [{ kind: 'work', name: 'A', seconds: n }], repeats: 1 }));
  assert.deepEqual(expand(W({ rounds: r, cycles: 1, prepare: 0, cooldown: 0 })).map(s => s.seconds), [30, 60, 30]);
});
test('contadores de repetições e ciclos restantes', () => {
  const s = expand(W());
  assert.equal(s[1].repsLeft, 2); assert.equal(s[3].repsLeft, 1);
  assert.equal(s[1].cyclesLeft, 2); assert.equal(s[5].cyclesLeft, 1);
});
test('locate nas fronteiras', () => {
  const s = expand(W());
  assert.equal(locate(s, 0), 0); assert.equal(locate(s, 4.999), 0); assert.equal(locate(s, 5), 1);
  assert.equal(locate(s, total(s)), -1);
});
test('relógio pausa, retoma, salta e sobrevive ao segundo plano', () => {
  let t = 1000; const c = new Clock(() => t);
  c.start(); t += 3000; assert.equal(c.pos(), 3);
  c.pause(); t += 60000; assert.equal(c.pos(), 3);
  c.start(); t += 600000; assert.equal(c.pos(), 603);
  c.seek(10); assert.equal(c.pos(), 10); t += 500; assert.equal(c.pos(), 10.5);
  c.start(); assert.equal(c.pos(), 10.5);
});
test('segundos cruzados da contagem final', () => {
  assert.deepEqual(crossed(3.2, 2.9), [3]);
  assert.deepEqual(crossed(3, 2.5), []);
  assert.deepEqual(crossed(2.5, 2), [2]);
});
test('tempo de exercício por sobreposição', () => {
  const s = expand(W());
  assert.equal(workOverlap(s, 0, total(s)), 80);
  assert.equal(workOverlap(s, 10, 30), 15);
});
test('sanitize limita e limpa dados importados', () => {
  const w = sanitize({ name: 'x'.repeat(500), prepare: -4, cycles: 1e9, rounds: 'nada', color: 'url(x)' });
  assert.ok(w.name.length <= 40); assert.equal(w.prepare, 0); assert.equal(w.cycles, 99);
  assert.ok(w.rounds.length >= 1); assert.match(w.color, /^#[0-9a-f]{6}$/i);
  assert.equal(sanitize(null), null);
  assert.ok(sanitize({ rounds: [null, { intervals: [null] }] }).rounds[0].intervals.length >= 1);
});
test('expansão gigante é barrada', () => {
  const iv = Array.from({ length: 20 }, () => ({ kind: 'work', name: 'a', seconds: 1 }));
  assert.ok(expand(W({ rounds: Array.from({ length: 20 }, () => ({ intervals: iv, repeats: 99 })), cycles: 99 })).length <= MAX_STEPS);
});
test('formato do tempo', () => {
  assert.equal(fmt(0), '00:00'); assert.equal(fmt(75), '01:15'); assert.equal(fmt(3671), '1:01:11');
});
test('modelos: 8 categorias, mais de 30, todos válidos', () => {
  const all = CATEGORIES.flatMap(c => c[1]);
  assert.equal(CATEGORIES.length, 8); assert.ok(all.length >= 30);
  assert.equal(new Set(all.map(w => w.id)).size, all.length);
  for (const w of all) assert.ok(total(expand(w)) > 0, w.name);
  const tab = all.find(w => w.name === 'Tabata');
  assert.equal(total(expand(tab)), 240); // 10 + 8×30 − 10 do último descanso
  for (const w of [...starters(), ...['tabata', 'rondas', 'crono', 'custom'].map(blank)]) assert.ok(total(expand(w)) > 0);
});
test('cor e som por intervalo e por fase', () => {
  const w = W({ rounds: [{ intervals: [{ kind: 'work', name: 'A', seconds: 5, color: '#123456', sound: 'apito' }, { kind: 'rest', seconds: 5 }], repeats: 1 }], skipLastRest: false, phase: { prepare: { color: '#abcdef', sound: 'none' } } });
  const s = expand(w);
  assert.equal(s[0].color, '#abcdef'); assert.equal(s[0].sound, 'none');
  assert.equal(s[1].color, '#123456'); assert.equal(s[1].sound, 'apito');
  assert.equal(s[2].color, DEF.rest);
  assert.equal(sanitize({ rounds: [{ intervals: [{ color: 'red;x', sound: '<b>' }] }] }).rounds[0].intervals[0].sound, '');
});
test('cronômetro: preparo e volta sem fim', () => {
  const s = expand(sanitize({ mode: 'stopwatch', prepare: 5, lap: 60 }));
  assert.deepEqual(s.map(x => x.type), ['prepare', 'lap']);
  assert.equal(total(s), Infinity); assert.equal(locate(s, 1e6), 1); assert.equal(s[1].lap, 60);
});
test('formatos do tempo', () => {
  assert.equal(fmtClock(9.2), '00:10'); assert.equal(fmtClock(10), '00:10'); assert.equal(fmtClock(0.001), '00:01');
  assert.equal(fmtClock(9.25, '0:00.0'), '0:09.2'); assert.equal(fmtClock(75.5, '00:00.00'), '01:15.50');
  assert.equal(fmtClock(9.9, '00:00', true), '00:09');
  assert.equal(short(20), ':20'); assert.equal(short(90), '1:30'); assert.equal(short(3600), '1:00:00');
});
test('texto legível sobre a cor', () => {
  assert.equal(ink('#ffd23f'), '#101010'); assert.equal(ink('#f2433a'), '#ffffff'); assert.equal(ink('#2f8cff'), '#ffffff');
});
test('link de compartilhamento ida e volta', () => {
  const w = W({ name: 'Ação 💪', desc: 'teste' }), back = decode('https://x.io/ritmo/#t=' + encode(w));
  assert.equal(back.name, 'Ação 💪'); assert.equal(total(expand(back)), total(expand(w))); assert.notEqual(back.id, w.id);
  assert.equal(decode('lixo!!'), null); assert.equal(decode('#t=AAAAAAAAAAAA'), null);
});
