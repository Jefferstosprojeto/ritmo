import test from 'node:test';
import assert from 'node:assert/strict';
import { expand, total, Clock, locate, crossed, workOverlap, sanitize, fmt, presets, MAX_STEPS } from '../js/engine.js';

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
test('modelos prontos são válidos', () => {
  for (const p of presets()) assert.ok(total(expand(p)) > 0, p.name);
  const tab = presets().find(p => p.name === 'Tabata');
  assert.equal(expand(tab).filter(s => s.type === 'work').length, 8);
});
