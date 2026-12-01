import { expand, total, locate, Clock, crossed, workOverlap, sanitize, fmt, uid, COLORS, MAX_STEPS } from './engine.js';
import { store, SOUNDS } from './store.js';
import { unlock, wake, play, speak, hush } from './audio.js';

// ---------- utilidades ----------
const root = document.getElementById('app');
const tabs = document.getElementById('tabs');
const sheet = document.getElementById('sheet');

const clean = kids => kids.flat(9).filter(x => x !== null && x !== undefined && x !== false);
const put = (el, ...kids) => el.replaceChildren(...clean(kids));
function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'vars') for (const [n, x] of Object.entries(v)) e.style.setProperty(n, x);
    else if (k in e && typeof v !== 'string') e[k] = v;
    else if (k === 'value') e.value = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...clean(kids));
  return e;
}
const ICON = {
  play: 'M7 4l13 8-13 8z', pause: 'M6 4h4v16H6zM14 4h4v16h-4z', next: 'M5 4l10 8-10 8zM17 4h3v16h-3z', prev: 'M19 4L9 12l10 8zM4 4h3v16H4z',
  plus: 'M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7z', close: 'M6 4.6L12 10.6 18 4.6 19.4 6 13.4 12 19.4 18 18 19.4 12 13.4 6 19.4 4.6 18 10.6 12 4.6 6z',
  more: 'M5 10a2 2 0 100 4 2 2 0 000-4zM12 10a2 2 0 100 4 2 2 0 000-4zM19 10a2 2 0 100 4 2 2 0 000-4z',
  up: 'M12 7l7 7-1.5 1.5L12 10l-5.500 5.500L5 14z', sound: 'M4 9v6h4l5 5V4L8 9zM15.500 8.500a5 5 0 010 7l1.400 1.400a7 7 0 000-9.800z', mute: 'M4 9v6h4l5 5V4L8 9zM16 9l5 5-1.400 1.400-5-5zM19.600 8.600L21 10l-5 5-1.400-1.400z',
  redo: 'M12 5V1L7 6l5 5V7a5 5 0 11-5 5H5a7 7 0 107-7z',
};
function icon(n) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', ICON[n]); s.append(p); return s;
}
const ib = (n, label, onclick, cls = '') => h('button', { class: 'ib ' + cls, 'aria-label': label, onclick }, icon(n));
function show(...kids) { put(root, kids); root.scrollTop = 0; scrollTo(0, 0); }
let toastT;
function toast(msg) {
  const t = document.getElementById('toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600);
}
const warn = ok => { if (!ok) toast('Sem espaço para salvar neste aparelho'); return ok; };

function openSheet(title, ...body) {
  put(sheet, h('div', { class: 'sheet-in' }, h('header', {}, h('h2', {}, title), ib('close', 'Fechar', () => sheet.close())), body));
  if (!sheet.open) sheet.showModal();
}
sheet.addEventListener('click', e => { if (e.target === sheet) sheet.close(); });
function confirmSheet(title, text, label, fn) {
  openSheet(title, h('p', {}, text), h('button', { class: 'btn danger', onclick: () => { sheet.close(); fn(); } }, label));
}
function timeSheet(title, sec, min, done) {
  let v = sec;
  const m = h('input', { type: 'number', inputmode: 'numeric', min: '0', max: '599', 'aria-label': 'Minutos' });
  const s = h('input', { type: 'number', inputmode: 'numeric', min: '0', max: '59', 'aria-label': 'Segundos' });
  const paint = () => { m.value = Math.floor(v / 60); s.value = String(v % 60).padStart(2, '0'); };
  const set = n => { v = Math.min(35999, Math.max(0, n)); paint(); };
  const readIn = () => { v = Math.min(35999, Math.max(0, (parseInt(m.value, 10) || 0) * 60 + (parseInt(s.value, 10) || 0))); };
  [m, s].forEach(i => { i.addEventListener('input', readIn); i.addEventListener('blur', paint); i.addEventListener('focus', () => i.select()); });
  paint();
  openSheet(title, h('div', { class: 'timein' }, m, h('span', {}, ':'), s),
    h('div', { class: 'chips' }, [-15, -5, -1, 1, 5, 15].map(d => h('button', { onclick: () => { readIn(); set(v + d); } }, (d > 0 ? '+' : '−') + Math.abs(d)))),
    h('div', { class: 'chips' }, [10, 20, 30, 45, 60, 90, 180].map(d => h('button', { onclick: () => set(d) }, fmt(d)))),
    h('button', { class: 'btn', onclick: () => { readIn(); sheet.close(); done(Math.max(min, v)); } }, 'Definir'));
}

// ---------- navegação ----------
let tab = 'treinos';
const VIEWS = { treinos: viewList, cronometro: viewStopwatch, diario: viewHistory, ajustes: viewSettings };
function go(t) {
  tab = t; document.body.className = '';
  [...tabs.children].forEach(b => (b.dataset.t === t ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
  VIEWS[t]();
}
[...tabs.children].forEach(b => b.addEventListener('click', () => go(b.dataset.t)));

// ---------- treinos ----------
function summary(w) {
  const reps = w.rounds.map(r => r.repeats).join('+'), n = w.rounds.length;
  return [n > 1 ? `${n} rounds` : `${reps} ${w.rounds[0].repeats > 1 ? 'repetições' : 'repetição'}`, w.cycles > 1 && `${w.cycles} ciclos`].filter(Boolean).join(' · ');
}
/** Miniatura do treino: cada passo com largura proporcional ao tempo. */
function strip(w) {
  const s = expand(w), big = s.length > 120;
  return h('div', { class: 'strip', 'aria-hidden': 'true' }, (big ? s.slice(0, 120) : s).map(x => h('i', { class: 't-' + x.type, vars: { '--w': String(x.seconds) } })));
}
let install = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); install = e; if (tab === 'treinos' && !session && !document.body.className) viewList(); });
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

function viewList() {
  const ws = store.workouts(), act = store.active();
  show(h('header', { class: 'top' }, h('h1', {}, 'Ritmo'), h('button', { class: 'btn small', onclick: () => viewEdit(null) }, icon('plus'), 'Novo treino')),
    act && h('section', { class: 'resume' }, h('div', {}, h('b', {}, 'Treino interrompido'), h('span', {}, `${act.workout.name} · faltam ${fmt(Math.max(0, total(expand(act.workout)) - act.pos))}`)),
      h('button', { class: 'btn small', onclick: () => startSession(act.workout, act) }, 'Continuar'),
      ib('close', 'Descartar', () => { store.saveActive(null); viewList(); })),
    install && h('button', { class: 'btn ghost', onclick: async () => { const p = install; install = null; await p.prompt(); viewList(); } }, 'Instalar no celular'),
    ws.length ? h('ul', { class: 'cards' }, ws.map(w => {
      const s = expand(w);
      return h('li', { class: 'card', vars: { '--c': w.color } },
        h('button', { class: 'card-main', onclick: () => startSession(w), 'aria-label': `Iniciar ${w.name}` },
          h('span', { class: 'card-name' }, w.name), h('span', { class: 'card-time' }, fmt(total(s))), h('span', { class: 'card-sub' }, summary(w)), strip(w)),
        ib('more', `Opções de ${w.name}`, () => menu(w), 'card-more'));
    })) : h('div', { class: 'empty' }, h('p', {}, 'Nenhum treino salvo. Crie um do zero ou traga os modelos de volta.'),
      h('button', { class: 'btn ghost', onclick: () => { warn(store.restorePresets()); viewList(); } }, 'Restaurar modelos')));
}
function menu(w) {
  const act = (label, fn, cls = 'ghost') => h('button', { class: 'btn ' + cls, onclick: () => { sheet.close(); fn(); } }, label);
  openSheet(w.name, act('Iniciar', () => startSession(w), ''), act('Editar', () => viewEdit(w)),
    act('Duplicar', () => { warn(store.saveWorkout(sanitize({ ...w, id: uid(), name: (w.name + ' cópia').slice(0, 40) }))); viewList(); }),
    act('Excluir', () => confirmSheet('Excluir treino?', `“${w.name}” sai da sua lista. O diário não muda.`, 'Excluir', () => { warn(store.removeWorkout(w.id)); viewList(); }), 'danger'));
}

// ---------- editor ----------
function viewEdit(orig) {
  document.body.className = 'full';
  const w = sanitize(structuredClone(orig ?? { name: 'Meu treino', color: COLORS[Math.floor(Math.random() * COLORS.length)] }));
  const before = JSON.stringify(w);
  const leave = () => { if (JSON.stringify(w) !== before) confirmSheet('Descartar alterações?', 'O que você mudou não será salvo.', 'Descartar', () => go('treinos')); else go('treinos'); };
  const sum = h('span', { class: 'ed-total' }), body = h('div', { class: 'ed' });

  const stepper = (v, min, max, set, label) => {
    const out = h('output', {}, String(v));
    const ch = d => { v = Math.min(max, Math.max(min, v + d)); out.textContent = v; set(v); tot(); };
    return h('div', { class: 'stepper' }, h('button', { 'aria-label': `Menos ${label}`, onclick: () => ch(-1) }, '−'), out, h('button', { 'aria-label': `Mais ${label}`, onclick: () => ch(1) }, '+'));
  };
  const row = (type, name, hint, ctl) => h('div', { class: 'row t-' + type }, h('div', { class: 'row-l' }, h('b', {}, name), hint && h('small', {}, hint)), ctl);
  const timeBtn = (title, v, min, set) => h('button', { class: 'timebtn', 'aria-label': `${title}: ${fmt(v)}`, onclick: () => timeSheet(title, v, min, n => { set(n); paint(); }) }, fmt(v));
  const tot = () => { const s = expand(w); sum.textContent = fmt(total(s)); sum.classList.toggle('bad', s.length >= MAX_STEPS); return s; };
  const move = (a, i, d) => { const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; paint(); };

  function paint() {
    const y = scrollY;
    put(body,
      h('label', { class: 'field' }, 'Nome', h('input', { value: w.name, maxLength: 40, oninput: e => { w.name = e.target.value; } })),
      h('div', { class: 'colors', role: 'group', 'aria-label': 'Cor' }, COLORS.map((c, i) => h('button', { vars: { '--c': c }, 'aria-label': `Cor ${i + 1}`, 'aria-pressed': String(c === w.color), onclick: () => { w.color = c; paint(); } }))),
      row('prepare', 'Preparar', 'Contagem antes de começar', timeBtn('Preparar', w.prepare, 0, n => { w.prepare = n; })),
      w.rounds.map((r, ri) => h('section', { class: 'round' },
        h('header', {}, h('h3', {}, w.rounds.length > 1 ? `Round ${ri + 1}` : 'Intervalos'),
          w.rounds.length > 1 && [ib('up', 'Subir round', () => move(w.rounds, ri, -1)), ib('close', 'Remover round', () => { w.rounds.splice(ri, 1); paint(); })]),
        r.intervals.map((iv, ii) => h('div', { class: 'row t-' + iv.kind },
          h('button', { class: 'kind', 'aria-label': `Tipo: ${iv.kind === 'work' ? 'exercício' : 'descanso'}. Trocar`, onclick: () => {
            const def = { work: 'Exercício', rest: 'Descanso' }, was = iv.kind; iv.kind = was === 'work' ? 'rest' : 'work';
            if (iv.name === def[was]) iv.name = def[iv.kind]; paint(); } }, iv.kind === 'work' ? 'EX' : 'DE'),
          h('input', { class: 'ivname', value: iv.name, maxLength: 30, 'aria-label': 'Nome do intervalo', oninput: e => { iv.name = e.target.value; } }),
          timeBtn(iv.name, iv.seconds, 1, n => { iv.seconds = n; }),
          r.intervals.length > 1 && [ib('up', 'Subir', () => move(r.intervals, ii, -1), 'mini'), ib('close', 'Remover', () => { r.intervals.splice(ii, 1); paint(); }, 'mini')])),
        r.intervals.length < 20 && h('button', { class: 'link', onclick: () => {
          const last = r.intervals[r.intervals.length - 1].kind, work = last === 'rest';
          r.intervals.push({ kind: work ? 'work' : 'rest', name: work ? 'Exercício' : 'Descanso', seconds: work ? 30 : 15 }); paint(); } }, '+ Adicionar intervalo'),
        row('reps', 'Repetições', 'Deste round', stepper(r.repeats, 1, 99, n => { r.repeats = n; }, 'repetições')))),
      w.rounds.length < 20 && h('button', { class: 'btn ghost', onclick: () => { w.rounds.push(structuredClone(w.rounds[w.rounds.length - 1])); paint(); } }, icon('plus'), 'Adicionar round'),
      row('cycles', 'Ciclos', 'Repete todos os rounds', stepper(w.cycles, 1, 99, n => { const was = w.cycles; w.cycles = n; if ((was === 1) !== (n === 1)) paint(); }, 'ciclos')),
      w.cycles > 1 && row('cycleRest', 'Descanso entre ciclos', 'Recuperação', timeBtn('Descanso entre ciclos', w.cycleRest, 0, n => { w.cycleRest = n; })),
      row('cooldown', 'Volta à calma', 'No fim do treino', timeBtn('Volta à calma', w.cooldown, 0, n => { w.cooldown = n; })),
      toggle('Pular o último descanso', 'Termina direto no exercício', w.skipLastRest, v => { w.skipLastRest = v; tot(); }));
    tot(); scrollTo(0, y);
  }
  show(h('header', { class: 'top sticky' }, ib('close', 'Cancelar', leave), h('div', { class: 'ed-head' }, h('b', {}, orig ? 'Editar treino' : 'Novo treino'), sum),
    h('button', { class: 'btn small', onclick: () => {
      if (tot().length >= MAX_STEPS) return toast('Treino longo demais. Reduza repetições ou ciclos.');
      if (warn(store.saveWorkout(sanitize(w)))) { toast('Treino salvo'); go('treinos'); } } }, 'Salvar')), body);
  paint();
}
function toggle(name, hint, on, set) {
  return h('label', { class: 'row tog' }, h('div', { class: 'row-l' }, h('b', {}, name), hint && h('small', {}, hint)),
    h('input', { type: 'checkbox', checked: on, onchange: e => set(e.target.checked) }));
}

// ---------- player ----------
let session = null, lock = null;
async function keepAwake(on) {
  try {
    if (!on) { const l = lock; lock = null; await l?.release(); return; }
    if ('wakeLock' in navigator && !lock && document.visibilityState === 'visible') {
      const l = await navigator.wakeLock.request('screen');
      l.addEventListener('release', () => { if (lock === l) lock = null; });
      if (!session?.clock.running && !sw.clock.running) return void l.release();
      lock = l;
    }
  } catch { /* sem suporte ou bateria baixa: o timer segue normal */ }
}

function startSession(w, from = null) {
  const st = store.settings(); unlock(st);
  const steps = expand(w);
  if (!steps.length) return toast('Este treino não tem tempo definido');
  document.body.className = 'full playing';
  document.getElementById('toast').classList.remove('on');
  const $ = {};
  const ref = (n, e) => ($[n] = e);
  const view = h('main', { class: 'player' },
    h('div', { class: 'p-top' }, ib('close', 'Sair do treino', () => quit()), h('div', { class: 'p-title' }, h('b', {}, w.name), ref('left', h('span'))), ref('mute', ib('sound', 'Som', () => {
      st.sound = !st.sound; warn(store.saveSettings(st)); if (!st.sound) hush(); paintMute(); }))),
    ref('stage', h('section', { class: 'stage' }, ref('fill', h('div', { class: 'fill' })), ref('flash', h('div', { class: 'flash' })),
      ref('name', h('h2', { 'aria-live': 'polite' })), ref('time', h('div', { class: 'time', role: 'timer' })), ref('round', h('div', { class: 'p-round' })))),
    ref('next', h('div', { class: 'upnext' })),
    h('div', { class: 'p-ctl' },
      h('div', { class: 'count' }, ref('reps', h('b')), h('small', {}, 'repetições')),
      ib('prev', 'Voltar intervalo', () => jump(-1)), ref('play', h('button', { class: 'playbtn', onclick: () => flip() })), ib('next', 'Avançar intervalo', () => jump(1)),
      h('div', { class: 'count' }, ref('cyc', h('b')), h('small', {}, 'ciclos'))),
    h('div', { class: 'p-bar', 'aria-hidden': 'true' }, ref('bar', h('i'))));
  const s = session = { w, steps, st, clock: new Clock(), last: 0, idx: -2, elapsed: from?.elapsed ?? 0, work: from?.work ?? 0, saved: 0, raf: 0, timer: 0 };
  if (from) { s.clock.seek(Math.min(from.pos, total(steps) - 0.01)); s.last = s.clock.pos(); }

  const paintMute = () => $.mute.replaceChildren(icon(st.sound ? 'sound' : 'mute'));
  const paintPlay = () => { $.play.replaceChildren(icon(s.clock.running ? 'pause' : 'play')); $.play.setAttribute('aria-label', s.clock.running ? 'Pausar' : 'Retomar'); view.classList.toggle('paused', !s.clock.running); };
  const persist = () => store.saveActive({ workout: w, pos: s.clock.pos(), elapsed: s.elapsed, work: s.work });

  function enter(i, quiet) {
    const x = steps[i], n = steps[i + 1];
    s.idx = i;
    view.dataset.type = x.type; $.name.textContent = x.name;
    $.round.textContent = x.rounds > 1 ? `Round ${x.round} de ${x.rounds}` : '';
    $.next.replaceChildren(h('small', {}, 'A seguir'), h('b', {}, n ? n.name : 'Fim'), h('span', {}, n ? fmt(n.seconds) : ''));
    $.next.className = 'upnext ' + (n ? 't-' + n.type : '');
    $.reps.textContent = x.repsLeft; $.cyc.textContent = x.cyclesLeft;
    if (quiet) return;
    if (x.type !== 'prepare') play(x.type === 'work' ? st.workSound : st.restSound, st);
    speak(x.type === 'prepare' ? `Prepare-se. ${n ? n.name : ''}` : x.name, st);
    if (st.vibrate) navigator.vibrate?.(x.type === 'work' ? [200, 80, 200] : 200);
    if (st.flash && x.type !== 'prepare') { $.flash.classList.remove('on'); void $.flash.offsetWidth; $.flash.classList.add('on'); }
  }
  function frame() {
    const pos = s.clock.pos(), gap = pos - s.last;
    if (s.clock.running) { const to = Math.min(pos, total(steps)); s.elapsed += Math.max(0, to - s.last); s.work += workOverlap(steps, s.last, to); }
    const i = locate(steps, pos);
    if (i < 0) return finish(true);
    const x = steps[i], rem = x.end - pos, whole = Math.ceil(rem);
    const changed = i !== s.idx;
    if (changed) enter(i, !s.clock.running);
    else if (s.clock.running && gap > 0 && gap < 1.5) {
      for (const n of crossed(x.end - s.last, rem)) {
        if (n >= 1 && n <= 3 && st.countdown) play('conta', st);
        else if (n >= 1 && st.tick) play('tique', st);
        if (st.half && x.type === 'work' && x.seconds >= 20 && n === Math.floor(x.seconds / 2)) speak('Metade', st);
      }
    }
    s.last = pos;
    const txt = fmt(whole);
    if ($.time.textContent !== txt) { $.time.textContent = txt; $.time.classList.toggle('long', txt.length > 5); }
    $.left.textContent = 'faltam ' + fmt(Math.ceil(total(steps) - pos));
    $.fill.style.transform = `scaleY(${Math.max(0, rem / x.seconds)})`;
    $.bar.style.transform = `scaleX(${pos / total(steps)})`;
    if (s.clock.running && Date.now() - s.saved > 2000) { s.saved = Date.now(); persist(); }
  }
  function loop() { if (session !== s) return; frame(); if (session === s && s.clock.running) s.raf = requestAnimationFrame(loop); }
  function run() {
    unlock(st); s.last = s.clock.pos(); s.clock.start(); keepAwake(true); paintPlay();
    // o intervalo mantém bipes em abas sem foco, onde o requestAnimationFrame para
    clearInterval(s.timer); s.timer = setInterval(() => { if (session === s && document.hidden) frame(); }, 250);
    cancelAnimationFrame(s.raf); loop();
  }
  function halt() { frame(); if (session !== s) return; s.clock.pause(); s.last = s.clock.pos(); cancelAnimationFrame(s.raf); clearInterval(s.timer); keepAwake(false); hush(); paintPlay(); persist(); }
  function flip() { if (s.clock.running) halt(); else run(); }
  function jump(d) {
    frame(); if (session !== s) return;
    const pos = s.clock.pos(), x = steps[s.idx];
    let t = s.idx + d;
    if (d < 0 && pos - x.start > 2) t = s.idx;
    if (t >= steps.length) return finish(true);
    t = Math.max(0, t); s.clock.seek(steps[t].start); s.last = steps[t].start; s.idx = -2; frame();
  }
  function stop() { cancelAnimationFrame(s.raf); clearInterval(s.timer); session = null; keepAwake(false); hush(); store.saveActive(null); document.removeEventListener('keydown', keys); }
  function record(done) { return s.elapsed >= 5 ? warn(store.addHistory({ id: uid(), date: Date.now(), name: w.name, color: w.color, elapsed: Math.round(s.elapsed), work: Math.round(s.work), done })) : false; }
  function finish(done) {
    const saved = record(done); stop();
    if (done) { play('fim', st); if (st.vibrate) navigator.vibrate?.([300, 100, 300, 100, 600]); speak('Treino concluído', st); }
    document.body.className = 'full';
    show(h('main', { class: 'done' }, h('h1', {}, done ? 'Treino concluído' : 'Treino encerrado'), h('p', {}, w.name),
      h('dl', {}, h('div', {}, h('dt', {}, 'Tempo ativo'), h('dd', {}, fmt(s.elapsed))), h('div', {}, h('dt', {}, 'Em exercício'), h('dd', {}, fmt(s.work)))),
      h('small', {}, saved ? 'Guardado no diário.' : 'Curto demais para o diário.'),
      h('button', { class: 'btn', onclick: () => startSession(w) }, icon('redo'), 'Repetir'), h('button', { class: 'btn ghost', onclick: () => go('treinos') }, 'Voltar aos treinos')));
  }
  function quit() {
    if (s.clock.running) halt(); if (session !== s) return;
    openSheet('Encerrar treino?', h('button', { class: 'btn', onclick: () => { sheet.close(); run(); } }, 'Continuar treinando'),
      h('button', { class: 'btn ghost', onclick: () => { sheet.close(); s.clock.seek(0); s.last = 0; s.idx = -2; s.elapsed = 0; s.work = 0; run(); } }, 'Recomeçar do início'),
      h('button', { class: 'btn danger', onclick: () => { sheet.close(); if (s.elapsed >= 5) finish(false); else { stop(); go('treinos'); } } }, 'Encerrar'));
  }
  function keys(e) {
    if (sheet.open) return;
    if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) flip(); }
    else if (e.code === 'ArrowRight') jump(1); else if (e.code === 'ArrowLeft') jump(-1); else if (e.code === 'Escape') quit();
  }
  document.addEventListener('keydown', keys);
  s.resync = () => { if (s.clock.running) { keepAwake(true); wake(); cancelAnimationFrame(s.raf); loop(); } };
  s.persist = persist;
  show(view); paintMute();
  if (from) { paintPlay(); frame(); } else run();
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) session?.persist();
  else { session?.resync(); if (sw.clock.running) keepAwake(true); }
});
addEventListener('pagehide', () => session?.persist());

// ---------- cronômetro ----------
const sw = { clock: new Clock(), laps: [], raf: 0 };
function viewStopwatch() {
  const time = h('div', { class: 'sw-time', role: 'timer' }), list = h('ol', { class: 'laps' }), main = h('button', { class: 'btn' }), side = h('button', { class: 'btn ghost' });
  const f = v => fmt(v) + '.' + Math.floor(v % 1 * 10);
  const tickf = () => { time.textContent = f(sw.clock.pos()); if (sw.clock.running && time.isConnected) sw.raf = requestAnimationFrame(tickf); };
  const paint = () => {
    main.textContent = sw.clock.running ? 'Pausar' : sw.clock.pos() ? 'Retomar' : 'Iniciar'; side.textContent = sw.clock.running ? 'Volta' : 'Zerar'; side.disabled = !sw.clock.pos() && !sw.clock.running;
    list.replaceChildren(...sw.laps.map((l, i) => h('li', {}, h('span', {}, `Volta ${i + 1}`), h('b', {}, f(l - (sw.laps[i - 1] ?? 0))), h('span', {}, f(l)))).reverse());
  };
  main.onclick = () => { if (sw.clock.running) { sw.clock.pause(); keepAwake(false); } else { const st = store.settings(); unlock(st); sw.clock.start(); keepAwake(true); } cancelAnimationFrame(sw.raf); tickf(); paint(); };
  side.onclick = () => { if (sw.clock.running) { sw.laps.push(sw.clock.pos()); play('conta', store.settings()); } else { sw.clock = new Clock(); sw.laps = []; } tickf(); paint(); };
  show(h('header', { class: 'top' }, h('h1', {}, 'Cronômetro')), h('div', { class: 'sw' }, time, h('div', { class: 'two' }, side, main), list));
  cancelAnimationFrame(sw.raf); tickf(); paint();
}

// ---------- diário ----------
const DAY = 864e5;
function weekStart(d = new Date()) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return x; }
function viewHistory() {
  const all = store.history(), ws = weekStart(), week = all.filter(e => e.date >= ws.getTime()), goal = store.settings().weeklyGoal;
  const sum = (a, k) => a.reduce((n, e) => n + e[k], 0);
  const days = [...'STQQSSD'].map((l, i) => { const d = new Date(ws); d.setDate(d.getDate() + i); const n = new Date(d); n.setDate(n.getDate() + 1); return { l, sec: sum(week.filter(e => e.date >= +d && e.date < +n), 'elapsed') }; });
  const max = Math.max(1, ...days.map(d => d.sec));
  const df = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  show(h('header', { class: 'top' }, h('h1', {}, 'Diário')),
    h('section', { class: 'week' }, h('div', { class: 'week-h' }, h('div', {}, h('b', {}, `${week.length} de ${goal}`), h('small', {}, 'treinos nesta semana')), h('div', {}, h('b', {}, fmt(sum(week, 'elapsed'))), h('small', {}, 'tempo ativo')), h('div', {}, h('b', {}, String(all.length)), h('small', {}, 'no total'))),
      h('div', { class: 'bars' }, days.map(d => h('div', { title: fmt(d.sec) }, h('i', { vars: { '--h': String(d.sec / max) } }), h('small', {}, d.l))))),
    all.length ? h('ul', { class: 'log' }, all.slice(0, 200).map(e => h('li', { vars: { '--c': e.color } }, h('div', {}, h('b', {}, e.name), h('small', {}, df.format(e.date) + (e.done ? '' : ' · parcial'))), h('span', {}, fmt(e.elapsed)),
      ib('close', 'Excluir registro', () => confirmSheet('Excluir registro?', `${e.name}, ${df.format(e.date)}`, 'Excluir', () => { warn(store.removeHistory(e.id)); viewHistory(); }), 'mini'))))
      : h('div', { class: 'empty' }, h('p', {}, 'Termine um treino e ele aparece aqui.')));
}

// ---------- ajustes ----------
function viewSettings() {
  const st = store.settings(), save = () => warn(store.saveSettings(st));
  const tog = (k, n, t) => toggle(n, t, st[k], v => { st[k] = v; save(); });
  const snd = (k, n) => h('label', { class: 'row' }, h('b', {}, n), h('select', { onchange: e => { st[k] = e.target.value; save(); unlock(st); play(st[k], st); } }, Object.entries(SOUNDS).map(([v, l]) => h('option', { value: v, selected: v === st[k] }, l))));
  const file = h('input', { type: 'file', accept: 'application/json,.json', hidden: true, onchange: async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { if (f.size > 5e6) throw new Error('Arquivo grande demais.'); store.importAll(JSON.parse(await f.text())); toast('Backup importado'); viewSettings(); }
    catch (x) { toast(x instanceof SyntaxError ? 'O arquivo não pôde ser lido.' : x.message); } } });
  show(h('header', { class: 'top' }, h('h1', {}, 'Ajustes')), h('div', { class: 'ed' },
    h('h3', {}, 'Som'), tog('sound', 'Sons e voz'),
    h('label', { class: 'row' }, h('b', {}, 'Volume'), h('input', { type: 'range', min: '0', max: '100', value: String(st.volume), onchange: e => { st.volume = +e.target.value; save(); unlock(st); play('conta', st); } })),
    snd('workSound', 'Início do exercício'), snd('restSound', 'Início do descanso'),
    tog('countdown', 'Contagem 3, 2, 1'), tog('tick', 'Tique a cada segundo'), tog('voice', 'Voz', 'Anuncia cada intervalo'), tog('half', 'Avisar metade', 'Só em exercícios de 20 s ou mais'),
    tog('mixMusic', 'Tocar junto com a música', 'Desligado: no iPhone, soa mesmo no modo silencioso'),
    h('h3', {}, 'Tela e toque'), tog('flash', 'Piscar na troca'), tog('vibrate', 'Vibrar', 'Só em Android'),
    h('label', { class: 'row' }, h('b', {}, 'Meta de treinos por semana'), h('input', { class: 'num', type: 'number', min: '1', max: '14', value: String(st.weeklyGoal), onchange: e => { st.weeklyGoal = Math.min(14, Math.max(1, parseInt(e.target.value, 10) || 3)); e.target.value = st.weeklyGoal; save(); } })),
    h('h3', {}, 'Dados'), h('p', { class: 'hint' }, 'Tudo fica só neste aparelho.'),
    h('button', { class: 'btn ghost', onclick: () => {
      const u = URL.createObjectURL(new Blob([JSON.stringify(store.exportAll(), null, 1)], { type: 'application/json' }));
      const a = h('a', { href: u, download: 'ritmo-backup.json' }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); } }, 'Exportar backup'),
    h('button', { class: 'btn ghost', onclick: () => file.click() }, 'Importar backup'), file,
    h('button', { class: 'btn ghost', onclick: () => { warn(store.restorePresets()); toast('Modelos restaurados'); } }, 'Restaurar modelos prontos'),
    !standalone() && [h('h3', {}, 'Atalho no celular'), h('p', { class: 'hint' }, 'iPhone: abra no Safari, toque em Compartilhar e depois em Adicionar à Tela de Início.'), h('p', { class: 'hint' }, 'Android: no menu do Chrome, toque em Instalar app.')],
    h('p', { class: 'hint' }, 'Mantenha a tela acesa durante o treino. Com ela bloqueada, o tempo segue certo, mas os avisos podem parar.')));
}

go('treinos');
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(e => console.warn('Offline indisponível', e));
