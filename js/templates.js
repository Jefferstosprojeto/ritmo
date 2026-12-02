// Biblioteca de modelos (conteúdo próprio do Ritmo).
import { sanitize, COLORS } from './engine.js';

const [Y, O, R, G, B, P] = COLORS;
const ex = (seconds, name = 'Exercício', color) => ({ kind: 'work', name, seconds, color });
const re = (seconds, name = 'Descansar', color) => ({ kind: 'rest', name, seconds, color });
const t = (id, name, desc, color, o) => sanitize({ id: 'm-' + id, name, desc, color, prepare: 10, ...o });
const one = (intervals, repeats = 1) => [{ intervals, repeats }];

export const CATEGORIES = [
  ['HIIT e cardio', [
    t('tabata', 'Tabata', '8 tiros de 20 s com 10 s de pausa.', G, { rounds: one([ex(20), re(10)], 8) }),
    t('hiit4020', 'HIIT 40/20', '10 tiros de 40 s, 3 ciclos.', B, { rounds: one([ex(40), re(20)], 10), cycles: 3, cycleRest: 60 }),
    t('hiit3030', 'HIIT para começar', '30 s forte, 30 s leve, 2 ciclos.', Y, { rounds: one([ex(30), re(30)], 8), cycles: 2, cycleRest: 60 }),
    t('hiit4515', 'HIIT intenso', '45 s forte, 15 s de pausa, 2 ciclos.', R, { rounds: one([ex(45), re(15)], 10), cycles: 2, cycleRest: 60 }),
    t('tiro60', 'Tiros de 1 minuto', '8 tiros de 60 s com 60 s de pausa.', O, { rounds: one([ex(60, 'Tiro'), re(60)], 8) }),
  ]],
  ['Força', [
    t('pausa60', 'Pausa de 60 s', 'Descanso curto entre séries.', G, { prepare: 0, rounds: one([re(60, 'Descansar')]) }),
    t('pausa90', 'Pausa de 90 s', 'Descanso padrão entre séries.', O, { prepare: 0, rounds: one([re(90, 'Descansar')]) }),
    t('pausa180', 'Pausa de 3 min', 'Para cargas pesadas.', R, { prepare: 0, rounds: one([re(180, 'Descansar')]) }),
    t('series', 'Séries de força', '5 séries de 45 s, 3 exercícios.', B, { rounds: one([ex(45, 'Série'), re(75)], 5), cycles: 3, cycleRest: 120 }),
    t('superset', 'Superset', 'Dois exercícios seguidos e pausa.', P, { rounds: one([ex(40, 'Exercício A', G), ex(40, 'Exercício B', B), re(60)], 4) }),
  ]],
  ['Em casa', [
    t('casa', 'Circuito em casa', '4 exercícios de 40 s, 3 voltas.', G, { rounds: one([ex(40, 'Polichinelo'), re(20), ex(40, 'Agachamento'), re(20), ex(40, 'Flexão'), re(20), ex(40, 'Prancha'), re(20)]), cycles: 3, cycleRest: 60 }),
    t('sete', 'Treino de 7 minutos', '12 exercícios de 30 s com o peso do corpo.', R, { rounds: one(['Polichinelo', 'Cadeira na parede', 'Flexão', 'Abdominal', 'Subida no banco', 'Agachamento', 'Tríceps no banco', 'Prancha', 'Corrida parada', 'Avanço', 'Flexão com giro', 'Prancha lateral'].flatMap(n => [ex(30, n), re(10)])) }),
    t('semequip', 'Sem equipamento', '6 exercícios, 2 voltas.', O, { rounds: one([ex(45, 'Burpee'), re(15), ex(45, 'Agachamento'), re(15), ex(45, 'Escalador'), re(15), ex(45, 'Ponte'), re(15), ex(45, 'Avanço'), re(15), ex(45, 'Abdominal'), re(15)]), cycles: 2, cycleRest: 60 }),
    t('manha', 'Manhã rápida', '6 tiros curtos para acordar.', Y, { rounds: one([ex(30), re(15)], 6), cooldown: 60 }),
  ]],
  ['Funcional', [
    t('emom10', 'EMOM 10', 'Um bloco no início de cada minuto, 10 minutos.', B, { rounds: one([ex(60, 'Minuto')], 10) }),
    t('emom20', 'EMOM 20', 'Um bloco no início de cada minuto, 20 minutos.', P, { rounds: one([ex(60, 'Minuto')], 20) }),
    t('amrap12', 'AMRAP 12', 'O máximo de voltas em 12 minutos.', R, { rounds: one([ex(720, 'Máximo de voltas')]) }),
    t('amrap20', 'AMRAP 20', 'O máximo de voltas em 20 minutos.', O, { rounds: one([ex(1200, 'Máximo de voltas')]) }),
    t('estacoes', 'Cinco estações', '5 estações de 1 min, 3 voltas.', G, { rounds: one(['Estação 1', 'Estação 2', 'Estação 3', 'Estação 4', 'Estação 5'].map(n => ex(60, n))), cycles: 3, cycleRest: 60 }),
  ]],
  ['Boxe e luta', [
    t('boxe3', 'Boxe 3 rounds', 'Rounds de 3 min com 1 min de pausa.', R, { rounds: one([ex(180, 'Round'), re(60)], 3) }),
    t('boxe12', 'Boxe 12 rounds', 'Rounds de 3 min com 1 min de pausa.', B, { rounds: one([ex(180, 'Round'), re(60)], 12) }),
    t('mma', 'MMA', 'Rounds de 5 min com 1 min de pausa.', P, { rounds: one([ex(300, 'Round'), re(60)], 3) }),
    t('saco', 'Saco de pancada', '6 rounds de 2 min.', O, { rounds: one([ex(120, 'Round'), re(30)], 6) }),
    t('muay', 'Muay thai', '5 rounds de 3 min com 2 min de pausa.', Y, { rounds: one([ex(180, 'Round'), re(120)], 5) }),
  ]],
  ['Corrida', [
    t('corrida', 'Corrida intervalada', '1 min correndo, 2 min caminhando.', G, { rounds: one([ex(60, 'Correr'), re(120, 'Caminhar')], 8), cooldown: 300 }),
    t('cinco3', 'Corrida 5 × 3 min', 'Tiros de 3 min com trote leve.', R, { rounds: one([ex(180, 'Correr'), re(90, 'Trote leve')], 5), cooldown: 300 }),
    t('fartlek', 'Fartlek', '30 s rápido, 90 s leve.', O, { rounds: one([ex(30, 'Rápido'), re(90, 'Leve')], 10) }),
    t('camcorr', 'Caminhar e correr', 'Para quem está começando a correr.', B, { rounds: one([re(240, 'Caminhar', G), ex(60, 'Correr', O)], 6), skipLastRest: false }),
  ]],
  ['Alongamento', [
    t('along', 'Alongamento 10 min', '10 posições de 45 s.', B, { rounds: one([ex(45, 'Alongar', B), re(15, 'Trocar', P)], 10) }),
    t('mobil', 'Mobilidade', '8 movimentos de 40 s.', P, { rounds: one([ex(40, 'Movimento', P), re(10, 'Trocar', Y)], 8) }),
    t('resp', 'Respiração 4-7-8', 'Inspira 4, segura 7, solta 8.', G, { prepare: 5, rounds: one([ex(4, 'Inspirar', B), ex(7, 'Segurar', P), re(8, 'Expirar', G)], 4), skipLastRest: false }),
  ]],
  ['Pirâmides', [
    t('piramide', 'Pirâmide', 'Sobe de 20 a 40 s e desce.', O, { rounds: [20, 30, 40, 30, 20].map(s => ({ intervals: [ex(s), re(15)], repeats: 1 })) }),
    t('sobe', 'Escada crescente', '15, 30, 45 e 60 s.', G, { rounds: [15, 30, 45, 60].map(s => ({ intervals: [ex(s), re(20)], repeats: 1 })) }),
    t('desce', 'Escada decrescente', '60, 45, 30 e 15 s.', R, { rounds: [60, 45, 30, 15].map(s => ({ intervals: [ex(s), re(20)], repeats: 1 })) }),
  ]],
];

/** Timers que já vêm na lista na primeira vez. */
export function starters() {
  return [
    sanitize({ id: 'p-tabata', name: 'Tabata', desc: '20 s forte, 10 s de pausa, 8 vezes.', color: G, prepare: 10, rounds: one([ex(20), re(10)], 8) }),
    sanitize({ id: 'p-rondas', name: 'Rondas', desc: '5 rondas de 1 min com 30 s de pausa.', color: B, prepare: 10, rounds: one([ex(60, 'Ronda'), re(30)], 5) }),
    sanitize({ id: 'p-crono', mode: 'stopwatch', name: 'Cronômetro', desc: 'Sinal a cada volta de 1 min.', color: Y, prepare: 5, lap: 60 }),
  ];
}

/** Bases do botão +. */
export function blank(kind) {
  if (kind === 'tabata') return sanitize({ name: 'Tabata', color: G, prepare: 10, rounds: one([ex(20), re(10)], 8) });
  if (kind === 'rondas') return sanitize({ name: 'Rondas', color: B, prepare: 10, rounds: one([ex(180, 'Ronda'), re(60)], 3) });
  if (kind === 'crono') return sanitize({ mode: 'stopwatch', name: 'Cronômetro', color: Y, prepare: 5, lap: 60 });
  return sanitize({ name: 'Novo timer', color: G, prepare: 0, rounds: one([ex(40), re(20)], 1) });
}
