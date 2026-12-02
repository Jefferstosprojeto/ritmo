import { expand, total, locate, Clock, crossed, workOverlap, sanitize, fmt, fmtClock, short, ink, encode, decode, uid, COLORS, DEF, MAX_STEPS, PHASE_NAME } from './engine.js';
import { CATEGORIES, blank } from './templates.js';
import { store, FORMATS, DEFAULTS } from './store.js';
import { unlock, wake, play, preview, speak, hush, rest, audioInfo, GROUPS, SOUNDS } from './audio.js';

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
  play: 'M7 4l13 8-13 8z', pause: 'M6 4h4v16H6zM14 4h4v16h-4z',
  dprev: 'M18.4 7.4L17 6l-6 6 6 6 1.4-1.4L13.8 12zM12.4 7.4L11 6l-6 6 6 6 1.4-1.4L7.8 12z',
  dnext: 'M5.6 7.4L7 6l6 6-6 6-1.4-1.4L10.2 12zM11.6 7.4L13 6l6 6-6 6-1.4-1.4L16.2 12z',
  plus: 'M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7z', close: 'M6 4.6L12 10.6 18 4.6 19.4 6 13.4 12 19.4 18 18 19.4 12 13.4 6 19.4 4.6 18 10.6 12 4.6 6z',
  more: 'M5 10a2 2 0 100 4 2 2 0 000-4zM12 10a2 2 0 100 4 2 2 0 000-4zM19 10a2 2 0 100 4 2 2 0 000-4z',
  check: 'M9 16.2L4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z', back: 'M15.4 7.4L14 6l-6 6 6 6 1.4-1.4L10.8 12z', chev: 'M8.6 16.6L13.2 12 8.6 7.4 10 6l6 6-6 6z',
  up: 'M12 7l7 7-1.4 1.4L12 9.8l-5.6 5.6L5 14z',
  search: 'M15.5 14h-.8l-.3-.3A6.5 6.5 0 109.5 16a6.5 6.5 0 004.2-1.6l.3.3v.8l5 5 1.5-1.5zm-6 0a4.5 4.5 0 110-9 4.5 4.5 0 010 9z',
  sound: 'M4 9v6h4l5 5V4L8 9zm11.5-.5a5 5 0 010 7l1.4 1.4a7 7 0 000-9.8z', mute: 'M4 9v6h4l5 5V4L8 9zm12 0l5 5-1.4 1.4-5-5zm3.6-.4L21 10l-5 5-1.4-1.4z',
  sliders: 'M3 17v2h6v-2zM3 5v2h10V5zm10 16v-2h8v-2h-8v-2h-2v6zM7 9v2H3v2h4v2h2V9zm14 4v-2H11v2zm-6-4h2V7h4V5h-4V3h-2z',
  redo: 'M12 5V1L7 6l5 5V7a5 5 0 11-5 5H5a7 7 0 107-7z',
  timer: 'M15 1H9v2h6zm-4 13h2V8h-2zm8-6.6l1.4-1.4-1.4-1.4L17.6 6A9 9 0 1019 7.4zM12 20a7 7 0 110-14 7 7 0 010 14z',
  share: 'M18 16a3 3 0 00-2.1.8L8.9 12.7a3 3 0 000-1.4l7-4A3 3 0 1015 5a3 3 0 00.1.7l-7 4a3 3 0 100 4.6l7.1 4.1A3 3 0 1018 16z',
  copy: 'M16 1H4a2 2 0 00-2 2v14h2V3h12zm3 4H8a2 2 0 00-2 2v14a2 2 0 002 2h11a2 2 0 002-2V7a2 2 0 00-2-2zm0 16H8V7h11z',
  trash: 'M6 19a2 2 0 002 2h8a2 2 0 002-2V7H6zM19 4h-3.5l-1-1h-5l-1 1H5v2h14z',
  edit: 'M3 17.2V21h3.8L17.8 9.9l-3.7-3.7zM20.7 7a1 1 0 000-1.4l-2.3-2.3a1 1 0 00-1.4 0l-1.8 1.8 3.7 3.7z',
  import: 'M19 9h-4V3H9v6H5l7 7zM5 18v2h14v-2z', note: 'M12 3v10.6A4 4 0 1014 17V7h4V3z',
  book: 'M18 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V4a2 2 0 00-2-2zM6 4h5v8l-2.5-1.5L6 12z',
  help: 'M12 2a10 10 0 100 20 10 10 0 000-20zm1 17h-2v-2h2zm2.1-7.7l-.9.9c-.7.8-1.2 1.4-1.2 2.8h-2v-.5c0-1.1.5-2.1 1.2-2.8l1.2-1.3a2 2 0 10-3.4-1.4H7a5 5 0 1110 0c0 .9-.4 1.7-.9 2.3z',
  palette: 'M12 2a10 10 0 000 20 1.7 1.7 0 001.2-2.8 1.7 1.7 0 011.3-2.8h2A5.5 5.5 0 0022 11c0-5-4.5-9-10-9zM6.5 12a1.5 1.5 0 110-3 1.5 1.5 0 010 3zm3-4a1.5 1.5 0 110-3 1.5 1.5 0 010 3zm5 0a1.5 1.5 0 110-3 1.5 1.5 0 010 3zm3 4a1.5 1.5 0 110-3 1.5 1.5 0 010 3z',
  bolt: 'M7 2v11h3v9l7-12h-4l4-8z', clock: 'M12 2a10 10 0 100 20 10 10 0 000-20zm1 10.6l3.5 2-1 1.7L11 13.5V6h2z',
  loop: 'M12 4V1L8 5l4 4V6a6 6 0 016 6 6 6 0 01-.7 2.8l1.5 1.5A8 8 0 0012 4zm0 14a6 6 0 01-6-6 6 6 0 01.7-2.8L5.2 7.7A8 8 0 0012 20v3l4-4-4-4z',
  flag: 'M14.4 6L14 4H5v17h2v-7h5.6l.4 2h7V6z',
  snow: 'M11 2h2v4.2l2.6-2.6 1.4 1.4L13 9v2h2l4-4 1.4 1.4-2.6 2.6H22v2h-4.2l2.6 2.6L19 17l-4-4h-2v2l4 4-1.4 1.4-2.6-2.6V22h-2v-4.2l-2.6 2.6L7 19l4-4v-2H9l-4 4-1.4-1.4L6.2 13H2v-2h4.2L3.6 8.4 5 7l4 4h2V9L7 5l1.4-1.4L11 6.2z',
};
function icon(n) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', ICON[n]); p.setAttribute('fill-rule', 'evenodd'); s.append(p); return s;
}
const ib = (n, label, onclick, cls = '') => h('button', { class: 'ib ' + cls, 'aria-label': label, onclick }, icon(n));
function show(...kids) { put(root, kids); scrollTo(0, 0); }
let toastT;
function toast(msg) {
  const t = document.getElementById('toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600);
}
const warn = ok => { if (!ok) toast('Sem espaço para salvar neste aparelho'); return ok; };
const norm = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const p2 = v => String(v).padStart(2, '0');
// mesma versão de sw.js; aparece em Ajustes
const APP_VERSION = '7';
// Temas: as cores guardadas são as da paleta base; cada tema as troca na hora de mostrar.
const THEMES = {
  classico: { name: 'Clássico', hint: 'Amarelo, verde e vermelho', bar: '#1d1d1d', map: ['#feff3c', '#ff8d28', '#f13729', '#98ff45', '#0088ff', '#cb30e0'] },
  setubal: { name: 'Verde e branco', hint: 'Cores do Vitória de Setúbal', bar: '#0f1712', map: ['#8fdca6', '#c8f0d6', '#ffffff', '#00843d', '#2f6f4a', '#141414'] },
};
let theme = THEMES.classico;
function applyTheme(t) {
  theme = THEMES[t] ?? THEMES.classico;
  document.documentElement.dataset.theme = THEMES[t] ? t : 'classico';
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', theme.bar);
}
const tc = c => { const i = COLORS.indexOf(c); return i < 0 ? c : theme.map[i]; };
// cor de texto sobre fundo escuro: cores quase pretas viram cinza-claro
const seen = c => (parseInt(c.slice(1, 3), 16) + parseInt(c.slice(3, 5), 16) + parseInt(c.slice(5, 7), 16) < 120 ? '#d8d8d8' : c);
const isMine = w => !!store.workout(w.id);

function openSheet(title, body, extra = null) {
  put(sheet, h('div', { class: 'sheet-in' }, h('header', {}, ib('close', 'Fechar', () => sheet.close()), h('h2', {}, title), extra ?? h('span', { class: 'ib' })), body));
  if (!sheet.open) sheet.showModal();
}
sheet.addEventListener('click', e => { if (e.target === sheet) sheet.close(); });
function confirmSheet(title, text, label, fn) {
  openSheet(title, [h('p', {}, text), h('button', { class: 'btn danger', onclick: () => { sheet.close(); fn(); } }, label)]);
}
function menuSheet(title, items) {
  openSheet(title, h('div', { class: 'menu' }, items.filter(Boolean).map(([label, ic, fn, danger]) =>
    h('button', { class: 'menu-i' + (danger ? ' danger' : ''), onclick: () => { sheet.close(); fn(); } }, icon(ic), label))));
}
/** Barra de topo das telas cheias: [esquerda] título [direita]. */
const bar = (left, title, right) => h('header', { class: 'bar' }, left ?? h('span', { class: 'ib' }), h('h1', {}, title), right ?? h('span', { class: 'ib' }));
const okBtn = (fn, label = 'Salvar') => h('button', { class: 'ib ok', 'aria-label': label, onclick: fn }, icon('check'));
function toggle(name, hint, on, set) {
  return h('label', { class: 'row tog' }, h('div', { class: 'row-l' }, h('b', {}, name), hint && h('small', {}, hint)),
    h('input', { type: 'checkbox', checked: on, onchange: e => set(e.target.checked) }));
}
const navRow = (ic, name, value, onclick, hint) => h('button', { class: 'row nav', onclick },
  ic && h('span', { class: 'r-ic' }, icon(ic)), h('div', { class: 'row-l' }, h('b', {}, name), hint && h('small', {}, hint)), value != null && h('span', { class: 'row-v' }, value), icon('chev'));

/** Roleta (rolagem com encaixe). Teclado: setas para cima e para baixo. */
function wheel(values, value, label, onChange, txt = v => p2(v)) {
  const IH = 52;
  let idx = Math.max(0, values.indexOf(value));
  const el = h('div', { class: 'wheel', tabindex: '0', role: 'spinbutton', 'aria-label': label, 'aria-valuemin': String(values[0]), 'aria-valuemax': String(values[values.length - 1]) },
    values.map((v, i) => h('div', { class: 'w-item', onclick: () => to(i, true) }, txt(v))));
  const sync = () => {
    el.setAttribute('aria-valuenow', String(values[idx])); el.setAttribute('aria-valuetext', txt(values[idx]));
    el.querySelector('.on')?.classList.remove('on'); el.children[idx].classList.add('on');
  };
  const set = i => { idx = Math.max(0, Math.min(values.length - 1, i)); sync(); onChange(values[idx]); };
  const to = (i, smooth) => { set(i); el.scrollTo({ top: idx * IH, behavior: smooth ? 'smooth' : 'auto' }); };
  let tm;
  el.addEventListener('scroll', () => { clearTimeout(tm); tm = setTimeout(() => { if (!el.isConnected) return; const i = Math.round(el.scrollTop / IH); if (i !== idx) set(i); }, 90); });
  el.addEventListener('keydown', e => {
    const d = { ArrowUp: -1, ArrowDown: 1, PageUp: -10, PageDown: 10 }[e.key];
    if (d) { e.preventDefault(); to(idx + d, false); }
  });
  sync();
  requestAnimationFrame(() => { el.scrollTop = idx * IH; });
  return el;
}
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

// ---------- navegação ----------
let tab = 'timers';
const VIEWS = { timers: viewTimers, modelos: viewModels, ajustes: viewSettings };
function go(t = tab) {
  tab = t; document.body.className = '';
  [...tabs.children].forEach(b => (b.dataset.t === t ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
  VIEWS[t]();
}
[...tabs.children].forEach(b => b.addEventListener('click', () => go(b.dataset.t)));
const full = () => { document.body.className = 'full'; };

// ---------- listas ----------
function card(w, open, items) {
  const t = h('span', { class: 'card-time' }, w.mode === 'stopwatch' ? icon('timer') : fmt(total(expand(w))));
  return h('li', { class: 'card', vars: { '--c': tc(w.color), '--ct': seen(tc(w.color)) } },
    h('button', { class: 'card-main', onclick: open, 'aria-label': `Abrir ${w.name}` },
      h('span', { class: 'card-top' }, t, h('span', { class: 'card-name' }, w.name)), w.desc && h('span', { class: 'card-sub' }, w.desc)),
    ib('more', `Opções de ${w.name}`, () => menuSheet(w.name, items), 'card-more'));
}
function searchHead(title, query, set) {
  const head = h('header', { class: 'bar' });
  const paint = open => {
    if (open) {
      const inp = h('input', { type: 'search', class: 'search', placeholder: 'Pesquisar', value: query(), 'aria-label': 'Pesquisar', oninput: e => set(e.target.value) });
      put(head, h('span', { class: 'search-w' }, icon('search'), inp), ib('close', 'Fechar pesquisa', () => { set(''); paint(false); }));
      inp.focus();
    } else put(head, h('span', { class: 'ib' }), h('h1', {}, title), ib('search', 'Pesquisar', () => paint(true)));
  };
  paint(!!query());
  return head;
}
async function share(w) {
  const url = location.origin + location.pathname + '#t=' + encode(w);
  try {
    if (navigator.share) { await navigator.share({ title: w.name, text: `Timer “${w.name}” no Ritmo`, url }); return; }
  } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); toast('Link copiado'); }
  catch { openSheet('Compartilhar', [h('p', {}, 'Copie o link:'), h('textarea', { class: 'code', readOnly: true, rows: 4, onfocus: e => e.target.select() }, url)]); }
}
const copyOf = (w, name = w.name) => sanitize({ ...structuredClone(w), id: uid(), name });

let timersQuery = '';
function viewTimers() {
  const ws = store.workouts(), act = store.active(), list = h('ul', { class: 'cards' });
  const paint = () => {
    const f = norm(timersQuery), items = ws.filter(w => !f || norm(w.name + ' ' + w.desc).includes(f));
    put(list, items.length ? items.map(w => card(w, () => openPlayer(w), [
      ['Editar', 'edit', () => viewEdit(w)],
      ['Compartilhar', 'share', () => share(w)],
      ['Duplicar', 'copy', () => { warn(store.saveWorkout(copyOf(w, (w.name + ' cópia').slice(0, 40)))); viewTimers(); }],
      ['Excluir', 'trash', () => confirmSheet('Excluir timer?', `“${w.name}” sai da sua lista. O diário não muda.`, 'Excluir', () => { warn(store.removeWorkout(w.id)); viewTimers(); }), true],
    ])) : h('li', { class: 'empty' }, ws.length ? 'Nada encontrado.' : 'Nenhum timer. Toque em + para criar ou veja os Modelos.'));
  };
  show(searchHead('Meus timers', () => timersQuery, v => { timersQuery = v; paint(); }),
    act && h('section', { class: 'resume' }, h('div', {}, h('b', {}, 'Treino interrompido'),
      h('span', {}, act.workout.name + (act.workout.mode === 'stopwatch' ? '' : ` · faltam ${fmt(Math.max(0, total(expand(act.workout)) - act.pos))}`))),
    h('button', { class: 'btn small', onclick: () => openPlayer(act.workout, act) }, 'Continuar'),
    ib('close', 'Descartar treino interrompido', () => { store.saveActive(null); viewTimers(); })),
    list, h('button', { class: 'fab', 'aria-label': 'Novo timer', onclick: newSheet }, icon('plus')));
  paint();
}
function newSheet() {
  const opt = (ic, name, hint, fn) => h('button', { class: 'opt', onclick: () => { sheet.close(); fn(); } },
    h('span', { class: 'opt-l' }, h('b', {}, icon(ic), name), h('small', {}, hint)), icon('plus'));
  openSheet('Novo timer', h('div', { class: 'opts' },
    opt('timer', 'Tabata', '20 s de exercício, 10 s de pausa', () => viewEdit(blank('tabata'), { isNew: true })),
    opt('loop', 'Rondas', 'Blocos repetidos de exercício e pausa', () => viewEdit(blank('rondas'), { isNew: true })),
    opt('clock', 'Cronômetro', 'Contagem crescente, sinal a cada volta', () => viewEdit(blank('crono'), { isNew: true })),
    opt('plus', 'Personalizado', 'Monte os seus intervalos', () => viewEdit(blank('custom'), { isNew: true }))),
  ib('import', 'Importar timer', importSheet));
}
function importSheet() {
  const inp = h('textarea', { class: 'code', rows: 3, placeholder: 'Cole aqui o link do timer', 'aria-label': 'Link do timer' });
  const add = () => {
    const w = decode(inp.value);
    if (!w) return toast('Link inválido');
    sheet.close(); addShared(w);
  };
  openSheet('Importar timer', [h('p', { class: 'hint' }, 'Cole o link que alguém compartilhou com você.'), inp,
    navigator.clipboard?.readText && h('button', { class: 'btn ghost', onclick: async () => { try { inp.value = await navigator.clipboard.readText(); } catch { toast('Sem acesso à área de transferência'); } } }, 'Colar'),
    h('button', { class: 'btn', onclick: add }, 'Importar')]);
}
function addShared(w) {
  if (warn(store.saveWorkout(w))) { toast(`“${w.name}” adicionado aos seus timers`); go('timers'); }
}

let modelsQuery = '';
function viewModels() {
  const body = h('div', { class: 'cats' });
  const paint = () => {
    const f = norm(modelsQuery);
    const cats = CATEGORIES.map(([c, ts]) => [c, ts.filter(w => !f || norm(c + ' ' + w.name + ' ' + w.desc).includes(f))]).filter(([, ts]) => ts.length);
    put(body, cats.length ? cats.map(([c, ts]) => h('section', {}, h('h3', {}, c), h('ul', { class: 'cards' }, ts.map(w => card(w, () => openPlayer(w), [
      ['Adicionar aos meus timers', 'plus', () => { if (warn(store.saveWorkout(copyOf(w)))) toast(`“${w.name}” está nos seus timers`); }],
      ['Editar e salvar', 'edit', () => viewEdit(w, { isNew: true })],
      ['Compartilhar', 'share', () => share(w)],
    ]))))) : h('p', { class: 'empty' }, 'Nada encontrado.'));
  };
  show(searchHead('Modelos', () => modelsQuery, v => { modelsQuery = v; paint(); }), body);
  paint();
}

// ---------- editor ----------
const newIv = kind => (kind === 'work' ? { kind, name: 'Exercício', seconds: 30, color: DEF.work, sound: '' } : { kind, name: 'Descansar', seconds: 15, color: DEF.rest, sound: '' });
function viewEdit(orig, { isNew = false, done = w => openPlayer(w), cancel = () => go() } = {}) {
  full();
  const w = sanitize(structuredClone(orig));
  if (isNew || !isMine(orig)) { w.id = uid(); isNew = true; }
  const before = JSON.stringify(w), sw = w.mode === 'stopwatch';
  let palette = false;
  const sum = h('small', { class: 'ed-total' }), body = h('div', { class: 'ed' });
  const page = h('div', {}, bar(ib('close', 'Cancelar', () => leave()), h('span', {}, isNew ? (sw ? 'Novo cronômetro' : 'Novo timer') : 'Editar timer', sum), okBtn(() => save())), body);
  function leave() {
    if (JSON.stringify(w) !== before) confirmSheet('Descartar alterações?', 'O que você mudou não será salvo.', 'Descartar', cancel); else cancel();
  }
  function save() {
    if (!sw && tot().length >= MAX_STEPS) return toast('Timer longo demais. Reduza rondas ou ciclos.');
    const x = sanitize(w);
    if (warn(store.saveWorkout(x))) { toast('Timer salvo'); done(x); }
  }
  const tot = () => { const s = expand(w); sum.textContent = sw ? '' : fmt(total(s)); return s; };
  let y = 0;
  const sub = fn => { y = scrollY; fn(() => { full(); show(page); paint(); scrollTo(0, y); }); };
  // linha de um campo; vazio = tracejado com +
  const field = (ic, color, name, hint, value, onclick) => h('button', { class: 'row nav' + (value == null ? ' dashed' : ''), onclick, vars: { '--t': tc(color) }, 'aria-label': value == null ? `Adicionar ${name.toLowerCase()}` : `${name}: ${value}` },
    h('span', { class: 'r-ic' }, icon(ic)), h('div', { class: 'row-l' }, h('b', {}, name), hint && h('small', {}, hint)),
    value == null ? icon('plus') : [h('span', { class: 'row-v' }, value), icon('chev')]);
  const ivRow = (iv, r, ii) => h('button', { class: 'row nav iv', vars: { '--t': tc(iv.color) }, 'aria-label': `${iv.name}: ${short(iv.seconds)}`, onclick: () => sub(back => ivPage({
    title: 'Editar intervalo', it: iv, min: 1, kind: true, back,
    onDelete: r.intervals.length > 1 ? () => { r.intervals.splice(ii, 1); } : null,
  })) }, h('i', { class: 'dot' }), h('div', { class: 'row-l' }, h('b', {}, iv.name)), h('span', { class: 'row-v' }, short(iv.seconds)), icon('chev'));
  const phaseField = (type, ic, name, hint, key) => field(ic, w.phase[type].color, name, hint, w[key] ? short(w[key]) : null, () => sub(back => ivPage({
    title: name, it: { ...w.phase[type], seconds: w[key] || (type === 'prepare' ? 10 : 60) }, min: 1, back,
    save: o => { w[key] = o.seconds; w.phase[type] = { color: o.color, sound: o.sound }; },
    onDelete: w[key] ? () => { w[key] = 0; } : null,
  })));

  function paint() {
    put(body,
      h('label', { class: 'lbl', for: 'ed-name' }, 'Nome'),
      h('div', { class: 'name-row' }, h('input', { id: 'ed-name', value: w.name, maxLength: 40, oninput: e => { w.name = e.target.value; } }),
        h('button', { class: 'cdot', vars: { '--c': tc(w.color) }, 'aria-label': 'Cor do timer', 'aria-expanded': String(palette), onclick: () => { palette = !palette; paint(); } })),
      palette && h('div', { class: 'colors', role: 'group', 'aria-label': 'Cor do timer' }, COLORS.map((c, i) => h('button', { vars: { '--c': tc(c) }, 'aria-label': `Cor ${i + 1}`, 'aria-pressed': String(c === w.color), onclick: () => { w.color = c; palette = false; paint(); } }))),
      h('input', { class: 'desc', value: w.desc, maxLength: 80, placeholder: 'Descrição breve…', 'aria-label': 'Descrição', oninput: e => { w.desc = e.target.value; } }),
      phaseField('prepare', 'bolt', 'Preparar', 'Contagem antes de começar', 'prepare'),
      sw ? field('flag', DEF.lap, 'Tempo de volta', 'Sinal sonoro a cada volta', w.lap ? short(w.lap) : null, () => sub(back => ivPage({
        title: 'Tempo de volta', it: { seconds: w.lap || 60 }, min: 1, back, save: o => { w.lap = o.seconds; }, onDelete: w.lap ? () => { w.lap = 0; } : null })))
        : [
          w.rounds.map((r, ri) => h('section', { class: 'serie' },
            h('header', {}, h('small', {}, `Série ${ri + 1}`), ib('more', `Opções da série ${ri + 1}`, () => menuSheet(`Série ${ri + 1}`, [
              w.rounds.length < 20 && ['Duplicar série', 'copy', () => { w.rounds.splice(ri + 1, 0, structuredClone(r)); paint(); }],
              ri > 0 && ['Mover para cima', 'up', () => { [w.rounds[ri - 1], w.rounds[ri]] = [w.rounds[ri], w.rounds[ri - 1]]; paint(); }],
              w.rounds.length > 1 && ['Excluir série', 'trash', () => { w.rounds.splice(ri, 1); paint(); }, true],
            ]), 'mini')),
            r.intervals.map((iv, ii) => ivRow(iv, r, ii)),
            r.intervals.length < 20 && h('button', { class: 'link', onclick: () => {
              r.intervals.push(newIv(r.intervals[r.intervals.length - 1].kind === 'rest' ? 'work' : 'rest')); paint(); } }, icon('plus'), 'Adicionar intervalo à série'),
            field('loop', DEF.cooldown, 'Rondas', 'Uma ronda são todos os intervalos desta série', String(r.repeats), () => sub(back => numberPage('Rondas', r.repeats, 1, 99, n => { r.repeats = n; }, null, back))))),
          w.rounds.length < 20 && h('button', { class: 'row add', onclick: () => { w.rounds.push({ intervals: [newIv('work'), newIv('rest')], repeats: 1 }); paint(); } }, icon('plus'), 'Adicionar série'),
          field('redo', DEF.prepare, 'Ciclos', 'Repete todas as séries', w.cycles > 1 ? String(w.cycles) : null, () => sub(back => numberPage('Ciclos', Math.max(2, w.cycles), 1, 99, n => { w.cycles = n; }, w.cycles > 1 ? () => { w.cycles = 1; } : null, back))),
          w.cycles > 1 && phaseField('cycleRest', 'clock', 'Descanso entre ciclos', 'Pausa entre um ciclo e outro', 'cycleRest'),
          phaseField('cooldown', 'snow', 'Relaxar', 'Descanso no final', 'cooldown'),
          toggle('Pular o último descanso', 'Termina direto no último exercício', w.skipLastRest, v => { w.skipLastRest = v; tot(); }),
        ]);
    tot();
  }
  show(page); paint();
}

/** Tela de um intervalo: nome, tipo, som, cor e tempo em roletas. */
function ivPage({ title, it, min = 0, kind = false, back, save, onDelete }) {
  const o = { name: it.name, kind: it.kind, color: it.color, sound: it.sound ?? '', seconds: it.seconds };
  const hasLook = it.color !== undefined;
  const page = h('div', { class: 'ivpage' });
  const apply = () => { o.seconds = Math.max(min, o.seconds); if (save) save(o); else Object.assign(it, o); };
  const paint = () => {
    put(page, bar(ib('close', 'Cancelar', back), title, okBtn(() => { apply(); back(); }, 'Confirmar')),
      h('div', { class: 'ed' },
        o.name !== undefined && [h('label', { class: 'lbl', for: 'iv-name' }, 'Nome'),
          h('input', { id: 'iv-name', value: o.name, maxLength: 30, oninput: e => { o.name = e.target.value.trim() || (o.kind === 'rest' ? 'Descansar' : 'Exercício'); } })],
        kind && h('div', { class: 'seg', role: 'group', 'aria-label': 'Tipo' }, [['work', 'Exercício'], ['rest', 'Descanso']].map(([k, l]) =>
          h('button', { 'aria-pressed': String(o.kind === k), onclick: () => { o.kind = k; paint(); } }, l))),
        hasLook && [navRow('note', 'Som', o.sound === 'none' ? 'Sem som' : SOUNDS[o.sound] ?? 'Padrão', () => soundPage(o.sound, true, s => { o.sound = s; }, () => { full(); show(page); paint(); })),
          h('div', { class: 'colors', role: 'group', 'aria-label': 'Cor' }, COLORS.map((c, i) => h('button', { vars: { '--c': tc(c) }, 'aria-label': `Cor ${i + 1}`, 'aria-pressed': String(c === o.color), onclick: () => { o.color = c; paint(); } })))]),
      h('div', { class: 'wheels' },
        wheel(range(0, 599), Math.floor(o.seconds / 60), 'Minutos', v => { o.seconds = v * 60 + o.seconds % 60; }), h('span', { class: 'w-u' }, 'min'),
        wheel(range(0, 59), o.seconds % 60, 'Segundos', v => { o.seconds = Math.floor(o.seconds / 60) * 60 + v; }), h('span', { class: 'w-u' }, 'seg')),
      onDelete && h('button', { class: 'link danger', onclick: () => { onDelete(); back(); } }, icon('trash'), 'Excluir'));
  };
  full(); show(page); paint();
}
function numberPage(title, value, min, max, save, onDelete, back) {
  let v = value;
  full();
  show(bar(ib('close', 'Cancelar', back), title, okBtn(() => { save(v); back(); }, 'Confirmar')),
    h('div', { class: 'wheels one' }, wheel(range(min, max), value, title, n => { v = n; }, String)),
    onDelete && h('button', { class: 'link danger', onclick: () => { onDelete(); back(); } }, icon('trash'), 'Remover'));
}
function soundPage(current, allowDefault, pick, back) {
  const st = store.settings();
  let cur = current;
  const page = h('div', {});
  const row = (key, label) => h('button', { class: 'row snd', 'aria-pressed': String(cur === key), onclick: () => { cur = key; if (SOUNDS[key]) preview(key, st); paint(); } },
    h('span', { class: 'r-ic' }, icon(SOUNDS[key] ? 'play' : key === 'none' ? 'mute' : 'note')), h('b', {}, label), cur === key && icon('check'));
  const paint = () => put(page, bar(ib('close', 'Cancelar', back), 'Som', okBtn(() => { pick(cur); back(); }, 'Escolher')),
    h('div', { class: 'ed' }, allowDefault && row('', `Padrão (${SOUNDS[st.defaultSound]})`), row('none', 'Sem som'),
      GROUPS.map(([g, list]) => [h('h3', {}, g), Object.entries(list).map(([k, l]) => row(k, l))])));
  full(); show(page); paint();
}

// ---------- player ----------
let session = null, lock = null;
async function keepAwake(on) {
  try {
    if (!on) { const l = lock; lock = null; await l?.release(); return; }
    if ('wakeLock' in navigator && !lock && document.visibilityState === 'visible') {
      const l = await navigator.wakeLock.request('screen');
      l.addEventListener('release', () => { if (lock === l) lock = null; });
      if (!session?.clock.running) return void l.release();
      lock = l;
    }
  } catch { /* sem suporte ou bateria baixa: o timer segue normal */ }
}
const soften = c => '#' + [1, 3, 5].map(i => Math.round(parseInt(c.slice(i, i + 2), 16) * 0.62 + 0x6a * 0.38).toString(16).padStart(2, '0')).join('');

function openPlayer(w, from = null, origin = tab) {
  const st = store.settings();
  const steps = expand(w), T = total(steps), sw = w.mode === 'stopwatch';
  if (!steps.length) return toast('Este timer não tem tempo definido');
  if (isMine(w) && st.lastId !== w.id) { st.lastId = w.id; store.saveSettings(st); }
  document.body.className = 'full playing';
  document.getElementById('toast').classList.remove('on');
  const col = c => (st.soft ? soften(tc(c)) : tc(c));
  const $ = {}, ref = (n, e) => ($[n] = e);
  const view = h('main', { class: 'player' + (sw ? ' is-sw' : '') },
    h('header', { class: 'p-top' },
      ref('x', h('button', { class: 'p-x', 'aria-label': 'Sair do treino', onclick: () => quit() }, icon('close'))),
      h('div', { class: 'p-prog', 'aria-hidden': 'true' }, ref('prog', h('i'))),
      h('div', { class: 'p-tot' }, ref('tot', h('b')), h('small', {}, w.name))),
    h('section', { class: 'p-face' }, ref('flash', h('div', { class: 'flash' })),
      h('div', { class: 'p-tools' }, ref('edit', h('button', { class: 'p-link stop-only', onclick: () => editOrReset() })),
        h('button', { class: 'p-link stop-only', onclick: () => editSounds() }, 'Editar sons'),
        ref('mute', ib('sound', 'Silenciar', () => { s.muted = !s.muted; if (s.muted) hush(); paintMute(); }))),
      h('div', { class: 'p-mid' }, ref('name', h('h2', { 'aria-live': 'polite' })), ref('time', h('div', { class: 'time', role: 'timer' }))),
      h('div', { class: 'p-nav' }, ib('dprev', 'Intervalo anterior', () => jump(-1)),
        h('button', { class: 'p-link stop-only', onclick: () => showIntervals() }, 'Ver intervalos'),
        ib('dnext', 'Próximo intervalo', () => jump(1)))),
    h('div', { class: 'p-next' }, h('small', {}, 'A seguir'), ref('nextName', h('b'))),
    h('footer', { class: 'p-bot' },
      h('div', { class: 'count c-reps' }, h('small', {}, sw ? 'Voltas' : 'Rondas restantes'), ref('reps', h('b'))),
      ref('play', h('button', { class: 'playbtn', onclick: () => flip() })),
      h('div', { class: 'count c-cyc' }, h('small', {}, sw ? '' : 'Ciclos restantes'), ref('cyc', h('b')))));
  const s = session = { clock: new Clock(), last: 0, idx: -2, lapK: -1, elapsed: from?.elapsed ?? 0, work: from?.work ?? 0, saved: 0, raf: 0, timer: 0, muted: false, done: false };
  if (from) { s.clock.seek(Math.min(from.pos, T - 0.01)); s.last = s.clock.pos(); }
  const started = () => s.elapsed > 0 || s.clock.pos() > 0;
  const cue = name => { if (!s.muted) play(name, st); };
  const say = t => { if (!s.muted) speak(t, st); };

  const paintMute = () => { $.mute.replaceChildren(icon(s.muted ? 'mute' : 'sound')); $.mute.setAttribute('aria-label', s.muted ? 'Ligar som' : 'Silenciar'); };
  const paintPlay = () => {
    const r = s.clock.running;
    $.play.replaceChildren(icon(r ? 'pause' : 'play')); $.play.setAttribute('aria-label', r ? 'Pausar' : started() ? 'Continuar' : 'Começar');
    view.classList.toggle('running', r);
    $.edit.replaceChildren(...(started() ? [icon('redo'), 'Reiniciar'] : [icon('sliders'), 'Editar timer']));
  };
  const persist = () => { if (started() && !s.done) store.saveActive({ workout: w, pos: s.clock.pos(), elapsed: s.elapsed, work: s.work }); };
  const setColors = (c, a, b) => { view.style.setProperty(a, col(c)); view.style.setProperty(b, ink(col(c))); };

  function announce(i) {
    const x = steps[i], n = steps[i + 1];
    const snd = x.sound === 'none' ? null : x.sound || (x.type === 'prepare' ? null : st.defaultSound);
    if (snd && st.intervalSound) cue(snd);
    if (st.sayName) say(x.type === 'prepare' ? `Prepare-se${n && n.type !== 'lap' ? '. ' + n.name : ''}` : x.type === 'lap' ? 'Valendo' : x.name);
    if (st.vibrate) navigator.vibrate?.(x.type === 'work' ? [200, 80, 200] : 200);
    if (st.flash) { $.flash.classList.remove('on'); void $.flash.offsetWidth; $.flash.classList.add('on'); }
  }
  function enter(i, quiet) {
    const x = steps[i], n = steps[i + 1];
    s.idx = i; s.lapK = -1;
    setColors(x.color, '--ph', '--phi');
    view.dataset.type = x.type;
    $.name.textContent = x.name;
    if (x.type !== 'lap') {
      setColors(n ? n.color : '#2a2a2a', '--nx', '--nxi');
      $.nextName.textContent = n ? n.name : 'Fim';
      $.reps.textContent = sw ? '0' : x.repsLeft; $.cyc.textContent = x.cyclesLeft;
    }
    if (!quiet) announce(i);
  }
  function frame() {
    const pos = s.clock.pos(), gap = pos - s.last;
    if (s.clock.running) { const to = Math.min(pos, T); s.elapsed += Math.max(0, to - s.last); s.work += workOverlap(steps, s.last, to); }
    const i = locate(steps, pos);
    if (i < 0) return finish();
    const x = steps[i];
    if (i !== s.idx) enter(i, !s.clock.running);
    else if (s.clock.running && gap > 0 && gap < 1.5) {
      if (x.type === 'lap') {
        const k = x.lap ? Math.floor((pos - x.start) / x.lap) : 0;
        if (x.lap && k > Math.floor((s.last - x.start) / x.lap)) {
          if (st.intervalSound) cue(st.defaultSound);
          if (st.sayName) say(`Volta ${k}`);
          if (st.vibrate) navigator.vibrate?.(200);
          if (st.flash) { $.flash.classList.remove('on'); void $.flash.offsetWidth; $.flash.classList.add('on'); }
        }
      } else {
        for (const n of crossed(x.end - s.last, x.end - pos)) {
          if (n >= 1 && n <= 3 && st.countdown) cue('conta');
          else if (n >= 1 && st.tick) cue('tique');
          if (st.ten && n === 10 && x.seconds >= 20) say('Faltam 10 segundos');
          else if (st.half && x.type === 'work' && x.seconds >= 20 && n === Math.floor(x.seconds / 2)) say('Metade');
        }
      }
    }
    s.last = pos;
    const up = x.type === 'lap', txt = fmtClock(up ? pos - x.start : x.end - pos, st.format, up);
    if ($.time.textContent !== txt) {
      $.time.textContent = txt;
      const sep = (txt.match(/[:.]/g) || []).length;
      $.time.style.setProperty('--n', String(txt.length - sep + 0.4 * sep));
    }
    $.tot.textContent = sw ? fmt(Math.max(0, pos - (steps[0].type === 'prepare' ? steps[0].end : 0))) : fmt(Math.ceil(T - pos - 1e-9));
    let p = pos / T;
    if (up) {
      const k = x.lap ? Math.floor((pos - x.start) / x.lap) : 0;
      p = x.lap ? ((pos - x.start) % x.lap) / x.lap : 0;
      if (k !== s.lapK) {
        s.lapK = k; $.name.textContent = x.lap ? `Volta ${k + 1}` : 'Cronômetro'; $.reps.textContent = k;
        setColors(x.color, '--nx', '--nxi');
        $.nextName.textContent = x.lap ? `Volta ${k + 2}` : 'Sem limite';
      }
    }
    $.prog.style.transform = `scaleX(${Math.min(1, p)})`;
    if (s.clock.running && Date.now() - s.saved > 2000) { s.saved = Date.now(); persist(); }
  }
  function loop() { if (session !== s) return; frame(); if (session === s && s.clock.running) s.raf = requestAnimationFrame(loop); }
  function run() {
    unlock(st);
    if (s.clock.pos() === 0 && s.idx >= 0) announce(s.idx);
    s.last = s.clock.pos(); s.clock.start(); keepAwake(true); paintPlay();
    // o intervalo mantém bipes em abas sem foco, onde o requestAnimationFrame para
    clearInterval(s.timer); s.timer = setInterval(() => { if (session === s && document.hidden) frame(); }, 250);
    cancelAnimationFrame(s.raf); loop();
  }
  function halt() { frame(); if (session !== s) return; s.clock.pause(); s.last = s.clock.pos(); cancelAnimationFrame(s.raf); clearInterval(s.timer); keepAwake(false); hush(); rest(); paintPlay(); persist(); }
  function flip() { if (s.clock.running) halt(); else run(); }
  function jump(d) {
    frame(); if (session !== s) return;
    const pos = s.clock.pos(), x = steps[s.idx];
    let t = s.idx + d;
    if (d < 0 && pos - x.start > 2 && x.type !== 'lap') t = s.idx;
    if (t >= steps.length) { if (!sw) finish(); return; }
    t = Math.max(0, t); s.clock.seek(steps[t].start); s.last = steps[t].start; s.idx = -2; frame(); paintPlay();
  }
  function leave() { cancelAnimationFrame(s.raf); clearInterval(s.timer); if (session === s) session = null; keepAwake(false); hush(); rest(); document.removeEventListener('keydown', keys); }
  function record(done) {
    return s.elapsed >= 5 ? warn(store.addHistory({ id: uid(), date: Date.now(), name: w.name, color: w.color, elapsed: Math.round(s.elapsed), work: Math.round(s.work), done })) : false;
  }
  function finish() {
    if (s.done) return; s.done = true;
    const saved = record(true); leave(); store.saveActive(null);
    cue('fim'); if (st.vibrate) navigator.vibrate?.([300, 100, 300, 100, 600]); say('Treino concluído');
    full();
    const c = col(w.color);
    show(h('main', { class: 'done', vars: { '--ph': c, '--phi': ink(c) } },
      h('div', { class: 'done-mid' }, h('h1', {}, 'Treino concluído!'), h('div', { class: 'time', vars: { '--n': '4.8' } }, fmt(s.elapsed)),
        h('p', {}, `${w.name} · em exercício ${fmt(s.work)}`), h('small', {}, saved ? 'Guardado no diário' : 'Curto demais para o diário')),
      h('div', { class: 'done-bot' }, h('button', { class: 'd-rep', onclick: () => openPlayer(w, null, origin) }, icon('redo'), 'Repetir'),
        h('button', { class: 'd-ok', onclick: () => go(origin) }, icon('check'), 'Concluído'))));
  }
  function quit() {
    if (s.clock.running) halt();
    if (session !== s) return;
    // treino de verdade que foi interrompido entra no diário como parcial
    if (s.elapsed >= 30 && record(false)) toast('Guardado no diário como parcial');
    leave(); store.saveActive(null); go(origin);
  }
  function editOrReset() {
    if (started()) {
      store.saveActive(null);
      s.clock = new Clock(); s.last = 0; s.idx = -2; s.elapsed = 0; s.work = 0; frame(); paintPlay(); return;
    }
    leave();
    viewEdit(w, { done: nw => openPlayer(nw, null, origin), cancel: () => openPlayer(w, null, origin) });
  }
  function editSounds() {
    const snap = started() ? { pos: s.clock.pos(), elapsed: s.elapsed, work: s.work } : null;
    leave(); viewSounds(() => openPlayer(w, snap, origin));
  }
  function showIntervals() {
    const x = steps[Math.max(0, s.idx)];
    const row = (on, color, name, value) => h('div', { class: 'row vi' + (on ? ' on' : ''), vars: { '--t': col(color) } }, h('i', { class: 'dot' }), h('b', {}, name), h('span', { class: 'row-v' }, value));
    openSheet('Intervalos', [h('div', { class: 'vlist' },
      w.prepare > 0 && row(x.type === 'prepare', w.phase.prepare.color, 'Preparar', short(w.prepare)),
      sw ? row(x.type === 'lap', DEF.lap, 'Tempo de volta', w.lap ? short(w.lap) : '—')
        : [w.rounds.map((r, ri) => [h('small', { class: 'vh' }, `Série ${ri + 1}`),
          r.intervals.map((iv, ii) => row(x.ri === ri && x.ii === ii, iv.color, iv.name, short(iv.seconds))),
          row(false, DEF.cooldown, 'Rondas', String(r.repeats))]),
        w.cycles > 1 && row(false, DEF.prepare, 'Ciclos', String(w.cycles)),
        w.cycles > 1 && w.cycleRest > 0 && row(x.type === 'cycleRest', w.phase.cycleRest.color, PHASE_NAME.cycleRest, short(w.cycleRest)),
        w.cooldown > 0 && row(x.type === 'cooldown', w.phase.cooldown.color, PHASE_NAME.cooldown, short(w.cooldown))]),
    !started() && h('button', { class: 'btn ghost', onclick: () => { sheet.close(); editOrReset(); } }, icon('sliders'), 'Editar timer')]);
  }
  function keys(e) {
    if (sheet.open || e.target.closest?.('input,textarea')) return;
    if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) flip(); }
    else if (e.code === 'ArrowRight') jump(1); else if (e.code === 'ArrowLeft') jump(-1); else if (e.code === 'Escape' && !s.clock.running) quit();
  }
  document.addEventListener('keydown', keys);
  s.resync = () => { if (s.clock.running) { keepAwake(true); wake(); cancelAnimationFrame(s.raf); loop(); } };
  s.persist = persist;
  show(view); paintMute(); frame(); paintPlay();
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) session?.persist();
  else session?.resync();
});
addEventListener('pagehide', () => session?.persist());

// ---------- sons ----------
function viewSounds(back = () => go('ajustes')) {
  const st = store.settings(), save = () => warn(store.saveSettings(st));
  const page = h('div', {});
  const tog = (k, n, t) => toggle(n, t, st[k], v => { st[k] = v; save(); if (k === 'voice') paint(); });
  const slider = (k, n, test) => h('label', { class: 'row' }, h('b', {}, n), h('input', { type: 'range', min: '0', max: '100', value: String(st[k]), onchange: e => { st[k] = +e.target.value; save(); test(); } }));
  const paint = () => put(page, bar(ib('back', 'Voltar', back), 'Sons'), h('div', { class: 'ed' },
    h('button', { class: 'btn', onclick: () => viewSoundTest(() => { full(); show(page); paint(); }) }, icon('sound'), 'Testar som'),
    h('p', { class: 'hint' }, 'Não ouviu? Confira o volume e o botão de silencioso do iPhone. Para tocar mesmo no silencioso, desligue "Tocar junto com a música" lá embaixo.'),
    slider('volume', 'Volume geral', () => preview(st.defaultSound, st)),
    h('h3', {}, 'Som do intervalo'),
    tog('intervalSound', 'Som na troca de intervalo'),
    navRow('note', 'Som padrão', SOUNDS[st.defaultSound], () => soundPage(st.defaultSound, false, k => { st.defaultSound = SOUNDS[k] ? k : DEFAULTS.defaultSound; save(); }, () => { full(); show(page); paint(); })),
    slider('soundVolume', 'Volume do som', () => preview(st.defaultSound, st)),
    tog('countdown', 'Contagem 3, 2, 1', 'Bipes nos últimos 3 segundos'), tog('tick', 'Tique-taque', 'Um tique a cada segundo'),
    h('h3', {}, 'Voz'),
    tog('voice', 'Avisos de voz', 'Usa a voz do aparelho'),
    st.voice && [tog('sayName', 'Nome do intervalo'), tog('ten', 'Faltam 10 segundos', 'Em intervalos de 20 s ou mais'), tog('half', 'Metade', 'Na metade de cada exercício'),
      slider('voiceVolume', 'Volume da voz', () => { unlock(st); speak('Exercício', st); })],
    h('h3', {}, 'Outros'),
    tog('vibrate', 'Vibrar', 'Só funciona no Android'),
    tog('mixMusic', 'Tocar junto com a música', 'Ligado: segue o botão de silencioso do iPhone. Desligado: toca mesmo no silencioso, mas pausa a música'),
    h('button', { class: 'link danger', onclick: () => { for (const k of ['volume', 'defaultSound', 'intervalSound', 'soundVolume', 'voice', 'countdown', 'ten', 'half', 'sayName', 'voiceVolume', 'tick', 'vibrate', 'mixMusic']) st[k] = DEFAULTS[k]; save(); paint(); toast('Sons padrão restaurados'); } }, icon('redo'), 'Restaurar sons padrão')));
  full(); show(page); paint();
}

/** Teste de som: três caminhos diferentes e o que o aparelho respondeu. */
function viewSoundTest(back) {
  const st = store.settings();
  const log = h('pre', { class: 'diag', 'aria-live': 'polite' });
  const line = t => { log.textContent += t + String.fromCharCode(10); };
  const info = () => { const i = audioInfo(); line(`áudio: ${i.state} · sessão: ${i.session} · ${i.rate} Hz`); };
  const step = (n, title, hint, fn) => h('div', { class: 'row tst' }, h('div', { class: 'row-l' }, h('b', {}, `${n}. ${title}`), h('small', {}, hint)), h('button', { class: 'btn small', onclick: fn }, 'Tocar'));
  show(bar(ib('back', 'Voltar', () => { rest(); back(); }), 'Teste de som'), h('div', { class: 'ed' },
    h('p', { class: 'hint' }, 'Toque em cada botão e veja se ouve. Depois me conte quais tocaram, ou mande uma captura desta tela.'),
    step(1, 'Sino do app', 'O som normal dos avisos', () => {
      preview(st.defaultSound, st); line('1 sino pedido'); setTimeout(info, 400);
    }),
    step(2, 'Arquivo de áudio', 'Outro jeito de tocar, que ignora o silencioso', () => {
      const a = new Audio('sounds/teste.wav'); a.setAttribute('playsinline', '');
      a.play().then(() => line('2 arquivo: tocando')).catch(e => line('2 arquivo: erro ' + e.name));
    }),
    step(3, 'Voz', 'A voz do aparelho falando', () => {
      if (!('speechSynthesis' in window)) return line('3 voz: sem suporte');
      const u = new SpeechSynthesisUtterance('Som funcionando'); u.lang = 'pt-BR'; u.volume = 1;
      u.onstart = () => line('3 voz: começou'); u.onend = () => line('3 voz: terminou'); u.onerror = e => line('3 voz: erro ' + e.error);
      speechSynthesis.speak(u); const i = audioInfo(); line(`3 voz pedida · vozes: ${i.voices} · português: ${i.pt}`);
    }),
    h('p', { class: 'hint' }, `Silencioso: ${st.mixMusic ? '"Tocar junto com a música" ligado, o botão de silencioso cala o app' : 'configurado para tocar mesmo no silencioso'}.`),
    log));
  const i = audioInfo();
  line(`aparelho: ${navigator.userAgent.match(/\(([^)]+)\)/)?.[1] ?? '?'}`);
  line(`modo: ${standalone() ? 'atalho na tela de início' : 'navegador'} · web audio: ${i.webaudio ? 'sim' : 'não'} · sessão: ${i.session}`);
}

// ---------- diário ----------
function weekStart(d = new Date()) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return x; }
function viewHistory() {
  full();
  const all = store.history(), ws = weekStart(), week = all.filter(e => e.date >= ws.getTime()), goal = store.settings().weeklyGoal;
  const sum = (a, k) => a.reduce((n, e) => n + e[k], 0);
  const days = [...'STQQSSD'].map((l, i) => { const d = new Date(ws); d.setDate(d.getDate() + i); const n = new Date(d); n.setDate(n.getDate() + 1); return { l, sec: sum(week.filter(e => e.date >= +d && e.date < +n), 'elapsed') }; });
  const max = Math.max(1, ...days.map(d => d.sec));
  const df = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  show(bar(ib('back', 'Voltar', () => go('ajustes')), 'Diário'),
    h('section', { class: 'week' }, h('div', { class: 'week-h' }, h('div', {}, h('b', {}, `${week.length} de ${goal}`), h('small', {}, 'treinos nesta semana')), h('div', {}, h('b', {}, fmt(sum(week, 'elapsed'))), h('small', {}, 'tempo ativo')), h('div', {}, h('b', {}, String(all.length)), h('small', {}, 'no total'))),
      h('div', { class: 'bars' }, days.map(d => h('div', { title: fmt(d.sec) }, h('i', { vars: { '--h': String(d.sec / max) } }), h('small', {}, d.l))))),
    all.length ? h('ul', { class: 'log' }, all.slice(0, 200).map(e => h('li', { vars: { '--c': tc(e.color) } }, h('div', {}, h('b', {}, e.name), h('small', {}, df.format(e.date) + (e.done ? '' : ' · parcial'))), h('span', {}, fmt(e.elapsed)),
      ib('close', 'Excluir registro', () => confirmSheet('Excluir registro?', `${e.name}, ${df.format(e.date)}`, 'Excluir', () => { warn(store.removeHistory(e.id)); viewHistory(); }), 'mini'))))
      : h('div', { class: 'empty' }, h('p', {}, 'Termine um treino e ele aparece aqui.')));
}

// ---------- ajustes ----------
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
let install = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); install = e; if (tab === 'ajustes' && !document.body.className) viewSettings(); });
function viewSettings() {
  const st = store.settings(), save = () => warn(store.saveSettings(st));
  const tog = (k, n, t) => toggle(n, t, st[k], v => { st[k] = v; save(); });
  const file = h('input', { type: 'file', accept: 'application/json,.json', hidden: true, onchange: async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { if (f.size > 5e6) throw new Error('Arquivo grande demais.'); store.importAll(JSON.parse(await f.text())); toast('Backup importado'); viewSettings(); }
    catch (x) { toast(x instanceof SyntaxError ? 'O arquivo não pôde ser lido.' : x.message); } } });
  const week = store.history().filter(e => e.date >= weekStart().getTime()).length;
  show(bar(null, 'Ajustes'), h('div', { class: 'ed' },
    navRow('note', 'Sons', null, () => viewSounds()),
    h('a', { class: 'row nav', href: 'manual.html' }, h('span', { class: 'r-ic' }, icon('help')), h('div', { class: 'row-l' }, h('b', {}, 'Manual de uso'), h('small', {}, 'Como usar cada tela')), icon('chev')),
    navRow('palette', 'Tema', theme.name, () => menuSheet('Tema', Object.entries(THEMES).map(([k, t]) => [t.name + (t === theme ? ' (atual)' : '') + ' · ' + t.hint, 'palette', () => { st.theme = k; save(); applyTheme(k); viewSettings(); }]))),
    navRow('book', 'Diário de treinos', `${week} de ${st.weeklyGoal}`, viewHistory, 'Treinos desta semana'),
    navRow('import', 'Importar timer', null, importSheet),
    h('h3', {}, 'Tela'),
    tog('flash', 'Flash da tela', 'Pisca na troca de intervalo'),
    tog('soft', 'Cores suaves', 'Cores menos fortes no treino'),
    tog('openLast', 'Abrir o último timer', 'Ao abrir o app'),
    navRow('clock', 'Formato do tempo', st.format, () => menuSheet('Formato do tempo', FORMATS.map(f => [f === st.format ? `${f} (atual)` : f, 'clock', () => { st.format = f; save(); viewSettings(); }]))),
    h('label', { class: 'row' }, h('b', {}, 'Meta de treinos por semana'), h('input', { class: 'num', type: 'number', min: '1', max: '14', value: String(st.weeklyGoal), onchange: e => { st.weeklyGoal = Math.min(14, Math.max(1, parseInt(e.target.value, 10) || 3)); e.target.value = st.weeklyGoal; save(); } })),
    h('h3', {}, 'Dados'), h('p', { class: 'hint' }, 'Tudo fica só neste aparelho.'),
    h('button', { class: 'btn ghost', onclick: () => {
      const u = URL.createObjectURL(new Blob([JSON.stringify(store.exportAll(), null, 1)], { type: 'application/json' }));
      const a = h('a', { href: u, download: 'ritmo-backup.json' }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); } }, 'Exportar backup'),
    h('button', { class: 'btn ghost', onclick: () => file.click() }, 'Importar backup'), file,
    h('button', { class: 'btn ghost', onclick: () => { warn(store.restoreStarters()); toast('Timers iniciais restaurados'); } }, 'Restaurar timers iniciais'),
    install && h('button', { class: 'btn', onclick: async () => { const p = install; install = null; await p.prompt(); viewSettings(); } }, 'Instalar no celular'),
    !standalone() && [h('h3', {}, 'Atalho no celular'), h('p', { class: 'hint' }, 'iPhone: abra no Safari, toque em Compartilhar e depois em Adicionar à Tela de Início.'), h('p', { class: 'hint' }, 'Android: no menu do Chrome, toque em Instalar app.')],
    h('p', { class: 'hint' }, 'Mantenha a tela acesa durante o treino. Com ela bloqueada, o tempo segue certo, mas os avisos podem parar.'),
    h('h3', {}, 'Sobre'),
    h('div', { class: 'row' }, h('div', { class: 'row-l' }, h('b', {}, `Versão ${APP_VERSION}`), h('small', {}, 'Ritmo · timer de treino'))),
    h('button', { class: 'btn ghost', onclick: checkUpdate }, icon('redo'), 'Procurar atualização')));
}
async function checkUpdate() {
  const r = await navigator.serviceWorker?.getRegistration().catch(() => null);
  if (!r) { location.reload(); return; }
  toast('Procurando atualização…');
  try { await r.update(); } catch { toast('Sem internet agora. Tente mais tarde.'); return; }
  if (!r.installing && !r.waiting) toast(`Você já está na versão mais nova (${APP_VERSION})`);
  // se houver versão nova, a página recarrega sozinha quando ela assumir (veja abaixo)
}

// ---------- início ----------
applyTheme(store.settings().theme);
go('timers');
const shared = /[#&]t=/.test(location.hash) && decode(location.hash);
if (location.hash) history.replaceState(null, '', location.pathname + location.search);
if (shared) {
  openSheet('Timer recebido', [h('p', {}, `Adicionar “${shared.name}” (${shared.mode === 'stopwatch' ? 'cronômetro' : fmt(total(expand(shared)))}) aos seus timers?`),
    h('button', { class: 'btn', onclick: () => { sheet.close(); addShared(shared); } }, 'Adicionar'),
    h('button', { class: 'btn ghost', onclick: () => { sheet.close(); openPlayer(shared); } }, 'Só abrir')]);
} else {
  const st = store.settings(), last = st.openLast && !store.active() && store.workout(st.lastId);
  if (last) openPlayer(last);
}
if ('serviceWorker' in navigator) {
  // versão nova assumiu: recarrega para usá-la, a menos que haja um treino rodando
  const hadController = !!navigator.serviceWorker.controller;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return;
    if (session?.clock.running) { toast('Versão nova pronta. Ela entra quando o treino terminar.'); return; }
    reloading = true; location.reload();
  });
  navigator.serviceWorker.register('sw.js').catch(e => console.warn('Offline indisponível', e));
}
