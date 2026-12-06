(() => {
'use strict';

/* =====================================================================
   helpers
   ===================================================================== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else if (k === 'value' || k === 'checked' || k === 'selected') e[k] = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null) e.append(c.nodeType ? c : document.createTextNode(c));
  return e;
}
const ICONS = {
  dots: '<svg class="fill" viewBox="0 0 24 24"><circle cx="12" cy="5.5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="18.5" r="1.8"/></svg>',
};
const icon = n => { const t = document.createElement('template'); t.innerHTML = ICONS[n]; return t.content.firstChild; };
const svg = html => { const t = document.createElement('template'); t.innerHTML = html; return t.content.firstChild; };
function downloadBlob(name, blob) {
  const a = h('a', { href: URL.createObjectURL(blob), download: name });
  document.body.append(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 10));
const wait = ms => new Promise(r => setTimeout(r, ms));
function ago(t) {
  const s = (Date.now() - t) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return Math.floor(s / 60) + ' min ago';
  if (s < 86400) return Math.floor(s / 3600) + ' h ago';
  if (s < 604800) return Math.floor(s / 86400) + ' d ago';
  return new Date(t).toLocaleDateString();
}
let toastT;
function toast(msg, action, ms) {
  const t = $('#toast');
  t.className = 'toast' + (action ? ' act' : '');
  t.textContent = '';
  t.append(h('span', { text: msg }));
  const hide = () => { t.hidden = true; };
  if (action) t.append(h('button', { text: action.label, onclick: () => { hide(); action.fn(); } }));
  t.hidden = false;
  clearTimeout(toastT);
  toastT = setTimeout(hide, ms || (action ? 6000 : 1800));
}
async function copyText(text, msg) {
  try { await navigator.clipboard.writeText(text); }
  catch (_) {
    const ta = h('textarea', { style: 'position:fixed;opacity:0' }); ta.value = text;
    document.body.append(ta); ta.select(); try { document.execCommand('copy'); } catch (__) {} ta.remove();
  }
  toast(msg || 'Copied');
}
function download(name, text, type) {
  const a = h('a', { href: URL.createObjectURL(new Blob([text], { type: type || 'text/plain' })), download: name });
  document.body.append(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}
const fileSafe = s => (String(s).replace(/[^\w\-. ]+/g, '_').trim() || 'program');

/* =====================================================================
   storage: IndexedDB (falls back to memory if unavailable)
   ===================================================================== */
const DB = (() => {
  let dbp, mem = null;
  const open = () => dbp || (dbp = new Promise((res, rej) => {
    const r = indexedDB.open('mobilemath', 1);
    r.onupgradeneeded = () => { const d = r.result; d.createObjectStore('programs', { keyPath: 'id' }); d.createObjectStore('kv'); };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  }));
  async function run(store, mode, op, ...args) {
    let d;
    if (!mem) {
      try { d = await open(); }
      catch (e) { mem = { programs: new Map(), kv: new Map() }; toast('Storage unavailable – changes will not be kept', null, 4000); }
    }
    if (mem) {
      const m = mem[store];
      if (op === 'getAll') return [...m.values()];
      if (op === 'get') return m.get(args[0]);
      if (op === 'delete') { m.delete(args[0]); return; }
      m.set(store === 'programs' ? args[0].id : args[1], args[0]); return;
    }
    return new Promise((res, rej) => {
      const t = d.transaction(store, mode); let out;
      const rq = t.objectStore(store)[op](...args);
      rq.onsuccess = () => { out = rq.result; };
      t.oncomplete = () => res(out); t.onerror = t.onabort = () => rej(t.error);
    });
  }
  return {
    all: () => run('programs', 'readonly', 'getAll'),
    put: p => run('programs', 'readwrite', 'put', p),
    del: id => run('programs', 'readwrite', 'delete', id),
    get: k => run('kv', 'readonly', 'get', k),
    set: (k, v) => run('kv', 'readwrite', 'put', v, k),
  };
})();

/* =====================================================================
   settings
   ===================================================================== */
const DEFAULTS = { theme: 'auto', fontSize: 15, precision: 14, notation: 'auto', numberType: 'number',
  enterRuns: true, wrap: true, timeout: 30, lastBackup: 0, replMode: 'math', seeded: false };
let settings = { ...DEFAULTS };
let saveSetT;
const saveSettings = () => { clearTimeout(saveSetT); saveSetT = setTimeout(() => DB.set('settings', settings).catch(() => {}), 250); };
function applySettings() {
  const root = document.documentElement;
  root.dataset.theme = settings.theme;
  root.style.setProperty('--fs', settings.fontSize + 'px');
  if (window.PlotView) PlotView.redraw();
  document.body.classList.toggle('wrapoff', !settings.wrap);
  requestAnimationFrame(() => {
    const bg = getComputedStyle(root).getPropertyValue('--bg').trim();
    const m = $('meta[name=theme-color]'); if (m && bg) m.content = bg;
  });
  $('#repl-mode').textContent = settings.replMode === 'math' ? 'math' : 'js';
  $('#repl-input').placeholder = settings.replMode === 'math'
    ? '2^10, sqrt(2), x = 3, A = [1,2;3,4] …' : 'JavaScript – sqrt(2), matrix([[1,2],[3,4]]) …';
}

/* =====================================================================
   workers
   ===================================================================== */
let seq = 0, mathVersion = '';
const wcfg = () => ({ numberType: settings.numberType, precision: settings.precision, notation: settings.notation });
function spawn() { const w = new Worker('worker.js'); w.postMessage({ t: 'cfg', cfg: wcfg() }); return w; }
let spare = null;
function takeWorker() {
  const w = spare || spawn(); spare = null;
  setTimeout(() => { if (!spare && !document.hidden) spare = spawn(); }, 500);
  return w;
}
function dropSpare() { if (spare) { spare.terminate(); spare = null; } }

/* =====================================================================
   text insertion helpers (keep native undo working)
   ===================================================================== */
function insert(ta, text) {
  let ok = false;
  try { ok = document.execCommand('insertText', false, text); } catch (_) {}
  if (!ok) { ta.setRangeText(text, ta.selectionStart, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input', { bubbles: true })); }
}
function insertKey(ta, k) {
  ta.focus({ preventScroll: true });
  const s = ta.selectionStart, e = ta.selectionEnd;
  let text = k.t, back = k.back || 0;
  if (k.pair && s !== e) { text = k.t[0] + ta.value.slice(s, e) + k.t[1]; back = 0; }
  insert(ta, text);
  if (back) { const p = ta.selectionStart - back; ta.setSelectionRange(p, p); }
}
function moveCaret(ta, d) {
  ta.focus({ preventScroll: true });
  const s = ta.selectionStart, e = ta.selectionEnd;
  let p = s !== e ? (d < 0 ? s : e) : s + d;
  p = Math.max(0, Math.min(ta.value.length, p));
  ta.setSelectionRange(p, p);
}

/* ---- symbol key rows ---- */
const K = (l, t, o = {}) => ({ l, t, ...o });
const SP = { sp: 1 };
const KEYS_REPL = [
  { l: 'ƒ', act: 'fn', cls: 'fn', aria: 'Function reference' },
  { l: '←', act: 'left', rep: 1 }, { l: '→', act: 'right', rep: 1 }, { l: '↑', act: 'up' }, { l: '↓', act: 'down' }, SP,
  K('()', '()', { back: 1, pair: 1 }), K('[]', '[]', { back: 1, pair: 1 }), K('^', '^'), K('*', '*'), K('/', '/'), K('+', '+'), K('-', '-'), K('=', '='),
  K(',', ','), K(';', ';'), K('.', '.'), K(':', ':'), K('%', '%'), K('!', '!'), SP,
  K('ans', 'ans', { cls: 'w' }), K('pi', 'pi', { cls: 'w' }), K('sqrt', 'sqrt()', { cls: 'w', back: 1 }), K('⏎', '\n', { aria: 'New line' }),
];
const KEYS_ED = [
  { l: 'ƒ', act: 'fn', cls: 'fn', aria: 'Function reference' },
  { l: 'Tab', act: 'tab', cls: 'w' }, { l: '↶', act: 'undo', aria: 'Undo' }, { l: '↷', act: 'redo', aria: 'Redo' },
  { l: '←', act: 'left', rep: 1 }, { l: '→', act: 'right', rep: 1 }, SP,
  K('()', '()', { back: 1, pair: 1 }), K('{}', '{}', { back: 1, pair: 1 }), K('[]', '[]', { back: 1, pair: 1 }),
  K('""', '""', { back: 1, pair: 1 }), K("''", "''", { back: 1, pair: 1 }), K('``', '``', { back: 1, pair: 1 }), SP,
  K(';', ';'), K('=', '='), K('=>', '=> ', { cls: 'w' }), K('+', '+'), K('-', '-'), K('*', '*'), K('/', '/'), K('%', '%'), K('.', '.'), K(',', ','),
  K(':', ':'), K('<', '<'), K('>', '>'), K('!', '!'), K('&', '&'), K('|', '|'), K('?', '?'), K('_', '_'), K('$', '$'), K('\\', '\\'), K('^', '^'),
];
let histNav = () => {};
function buildKeys(box, keys, getTa) {
  box.textContent = '';
  for (const k of keys) {
    if (k.sp) { box.append(h('i', { class: 'key sp' })); continue; }
    const b = h('button', { class: 'key ' + (k.cls || ''), type: 'button', text: k.l, 'aria-label': k.aria || k.l });
    let sx = 0, sy = 0, down = false, rep = null, moved = false, repeated = false;
    const fire = () => {
      const ta = getTa();
      switch (k.act) {
        case 'fn': openFunctions(ta); break;
        case 'left': moveCaret(ta, -1); break;
        case 'right': moveCaret(ta, 1); break;
        case 'up': histNav(-1); break;
        case 'down': histNav(1); break;
        case 'tab': insertKey(ta, { t: '  ' }); break;
        case 'undo': ta.focus({ preventScroll: true }); document.execCommand('undo'); break;
        case 'redo': ta.focus({ preventScroll: true }); document.execCommand('redo'); break;
        default: insertKey(ta, k);
      }
    };
    const stop = () => { down = false; b.classList.remove('hot'); clearTimeout(rep); clearInterval(rep); rep = null; };
    // act on release, so swiping the row to scroll it never types anything
    b.addEventListener('pointerdown', e => {
      e.preventDefault(); down = true; moved = false; repeated = false; sx = e.clientX; sy = e.clientY; b.classList.add('hot');
      if (k.rep) rep = setTimeout(() => { repeated = true; fire(); rep = setInterval(fire, 55); }, 380);
    });
    b.addEventListener('pointermove', e => { if (down && Math.hypot(e.clientX - sx, e.clientY - sy) > 10) { moved = true; stop(); } });
    b.addEventListener('pointerup', () => { if (down && !moved && !repeated) fire(); stop(); });
    b.addEventListener('pointercancel', stop);
    b.addEventListener('pointerleave', stop);
    b.addEventListener('mousedown', e => e.preventDefault());
    b.addEventListener('click', e => e.preventDefault());
    box.append(b);
  }
}

/* =====================================================================
   sheets (bottom dialogs) + history integration for the Back button
   ===================================================================== */
const sheetEl = $('#sheet');
let popGuard = 0, sheetCleanup = null;
const pushView = v => history.pushState({ v }, '');
const popView = v => { if (history.state && history.state.v === v) { popGuard++; history.back(); } };
function openSheet(title, node) {
  $('#sheet-title').textContent = title;
  const b = $('#sheet-body'); b.textContent = ''; b.append(node); b.scrollTop = 0;
  if (sheetEl.hidden) { sheetEl.hidden = false; pushView('sheet'); }
}
function closeSheet(fromPop) {
  if (sheetEl.hidden) return;
  sheetEl.hidden = true; $('#sheet-body').textContent = '';
  const c = sheetCleanup; sheetCleanup = null; if (c) c();
  if (!fromPop) popView('sheet');
}
$('#sheet-close').onclick = () => closeSheet();
$('.scrim', sheetEl).onclick = () => closeSheet();
function showMenu(title, items) {
  openSheet(title, h('div', { class: 'menu' }, items.filter(Boolean).map(it =>
    h('button', { class: it.bad ? 'bad' : '', type: 'button', onclick: () => it.fn() },
      h('span', {}, it.label, it.sub ? h('small', { text: it.sub }) : null)))));
}
function ask(title, value, okLabel) {
  return new Promise(res => {
    const inp = h('input', { type: 'text', value: value || '', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' });
    const done = v => { sheetCleanup = null; res(v); closeSheet(); };
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') done(inp.value.trim()); });
    openSheet(title, h('div', {}, inp, h('div', { class: 'actions' },
      h('button', { class: 'btn', text: 'Cancel', onclick: () => done(null) }),
      h('button', { class: 'btn pri', text: okLabel || 'OK', onclick: () => done(inp.value.trim()) }))));
    sheetCleanup = () => res(null);
    setTimeout(() => { inp.focus(); inp.select(); }, 60);
  });
}
function confirmSheet(title, msg, okLabel) {
  return new Promise(res => {
    const done = v => { sheetCleanup = null; res(v); closeSheet(); };
    openSheet(title, h('div', {}, h('p', { class: 'note', text: msg }), h('div', { class: 'actions' },
      h('button', { class: 'btn', text: 'Cancel', onclick: () => done(false) }),
      h('button', { class: 'btn bad', text: okLabel || 'Delete', onclick: () => done(true) }))));
    sheetCleanup = () => res(false);
  });
}

/* =====================================================================
   function reference (docs come from math.js itself, via the REPL worker)
   ===================================================================== */
let docsCache = null, docsWait = null, docsResolve = null;
function getDocs() {
  if (docsCache) return Promise.resolve(docsCache);
  if (docsWait) return docsWait;
  docsWait = new Promise(res => { docsResolve = l => { docsCache = l; docsWait = null; res(l); }; ensureRepl().postMessage({ t: 'docs' }); });
  return docsWait;
}
async function openFunctions(ta) {
  const list = h('div'), q = h('input', { type: 'text', placeholder: 'Search 230+ functions…', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' });
  const wrap = h('div', {}, h('div', { class: 'fnq' }, q), list);
  openSheet('Functions', wrap);
  list.append(h('p', { class: 'note', text: 'Loading…' }));
  const docs = await getDocs();
  const render = () => {
    const s = q.value.trim().toLowerCase();
    const rows = docs.filter(d => !s || d.n.toLowerCase().includes(s) || d.d.toLowerCase().includes(s) || d.c.toLowerCase().includes(s))
      .sort((a, b) => (s && (b.n.toLowerCase().startsWith(s) - a.n.toLowerCase().startsWith(s))) || a.n.localeCompare(b.n)).slice(0, 120);
    list.textContent = '';
    if (!rows.length) list.append(h('p', { class: 'note', text: 'No match.' }));
    for (const d of rows) list.append(h('button', { class: 'fnrow', type: 'button', onclick: () => detail(d) },
      h('b', { text: d.n }), h('em', { class: 'cat', text: d.c }), h('span', { text: d.d })));
  };
  const detail = d => {
    const ins = text => { closeSheet(); setTimeout(() => insertKey(ta, { t: text }), 120); };
    openSheet(d.n, h('div', { class: 'fndet' },
      h('p', { text: d.d }),
      d.s.length ? h('pre', { text: d.s.join('\n') }) : null,
      d.e.length ? h('p', { class: 'note', text: 'Examples (tap to insert)' }) : null,
      ...d.e.map(x => h('button', { class: 'ex', type: 'button', text: x, onclick: () => ins(x) })),
      h('div', { class: 'actions' },
        h('button', { class: 'btn', text: 'Back', onclick: () => { openSheet('Functions', wrap); } }),
        h('button', { class: 'btn pri', text: 'Insert ' + d.n + '()', onclick: () => { closeSheet(); setTimeout(() => insertKey(ta, { t: d.n + '()', back: 1 }), 120); } }))));
  };
  q.addEventListener('input', render);
  render();
  setTimeout(() => q.focus(), 80);
}

/* =====================================================================
   REPL
   ===================================================================== */
const inp = $('#repl-input'), tape = $('#tape');
let replW = null, replBusy = null, tapeHist = [], inputHist = [], histIdx = -1, draft = '';
let shiftDown = false;

function ensureRepl() {
  if (replW) return replW;
  replW = spawn();
  replW.onmessage = onReplMsg;
  replW.onerror = e => { e.preventDefault(); if (replBusy) { addResult(replBusy, 'error', e.message || 'Worker error'); finishRepl(replBusy, false); } killRepl(); };
  return replW;
}
function killRepl() { if (replW) { replW.terminate(); replW = null; } docsWait = null; }
function emptyHint() {
  tape.append(h('div', { class: 'empty' },
    'Type math like ', h('code', { text: '2^10' }), ', ', h('code', { text: 'sqrt(2)' }), ', ', h('code', { text: 'x = 3' }),
    ' or ', h('code', { text: 'det([1,2;3,4])' }), '. Tap ', h('code', { text: 'math' }), ' to switch to JavaScript, ',
    h('code', { text: 'ƒ' }), ' for the function list, ', h('code', { text: ':help sqrt' }), ' for docs.'));
}
function makeEntry(code, mode) {
  const ent = h('article', { class: 'ent' },
    h('div', { class: 'in', title: 'Tap to reuse' }, h('span', { class: 'm', text: mode === 'math' ? 'm' : 'js' }), h('span', { text: code })),
    h('div', { class: 'logs', hidden: true }),
    h('div', { class: 'res', hidden: true }, h('pre')));
  $('.in', ent).addEventListener('click', () => {
    settings.replMode = mode; saveSettings(); applySettings();
    inp.value = code; autosize(); inp.focus();
  });
  $('.res pre', ent).addEventListener('click', () => { const t = $('.res pre', ent).textContent; if (t) copyText(t); });
  return ent;
}
function addLog(ent, kind, text) {
  const box = $('.logs', ent); box.hidden = false;
  const last = box.lastElementChild;
  if (last && last.dataset.k === kind) last.firstChild.appendData('\n' + text);
  else { const d = h('div', { class: kind }); d.dataset.k = kind; d.append(document.createTextNode(text)); box.append(d); }
}
function addResult(b, kind, text) {
  b.kind = kind; b.text = (b.text ? b.text + '\n' : '') + text;
  const res = $('.res', b.ent); res.hidden = false;
  res.className = 'res' + (kind === 'error' ? ' err' : '');
  $('pre', res).textContent = b.text;
}
function stickBottom(fn) {
  const near = tape.scrollHeight - tape.scrollTop - tape.clientHeight < 80;
  fn(); if (near) tape.scrollTop = tape.scrollHeight;
}
function onReplMsg(e) {
  const m = e.data;
  if (m.t === 'ready') { mathVersion = m.version; return; }
  if (m.t === 'docs') { if (docsResolve) docsResolve(m.list); return; }
  if (m.t === 'plot') { PlotView.add('repl', 'REPL', m.pid, m.scene); if (replBusy && m.id === replBusy.id) replBusy.plots = (replBusy.plots || 0) + 1; return; }
  if (m.t === 'unplot') { PlotView.remove('repl', m.pids); return; }
  const b = replBusy; if (!b || m.id !== b.id) return;
  if (m.t === 'out') stickBottom(() => { for (const [k, t] of m.items) { if (k === 'result' || k === 'error') addResult(b, k, t); else addLog(b.ent, k, t); } });
  else if (m.t === 'clear') { const l = $('.logs', b.ent); l.textContent = ''; l.hidden = true; }
  else if (m.t === 'done') finishRepl(b, m.ok);
}
function finishRepl(b, ok) {
  if (replBusy !== b) return;
  clearTimeout(b.timer); replBusy = null; setReplRunning(false);
  if (b.plots) toast(b.plots === 1 ? 'Plot ready' : b.plots + ' plots ready', { label: 'View', fn: () => setTab('plots') }, 5000);
  if (!b.kind && $('.logs', b.ent).hidden) { const res = $('.res', b.ent); res.hidden = false; res.className = 'res info'; $('pre', res).textContent = '✓'; }
  tapeHist.push({ c: b.code, m: b.mode, k: b.kind || 'ok', t: b.text || '' });
  tapeHist = tapeHist.slice(-60); DB.set('tape', tapeHist).catch(() => {});
  stickBottom(() => {});
}
function setReplRunning(on) {
  const r = $('#repl-run'); r.classList.toggle('stop', on);
  r.textContent = on ? '■' : '='; r.setAttribute('aria-label', on ? 'Stop' : 'Evaluate');
}
function stopRepl(msg) {
  const b = replBusy; if (!b) return;
  killRepl(); addResult(b, 'error', msg || 'Stopped. Variables were reset.'); finishRepl(b, false);
}
function replSubmit() {
  if (replBusy) { stopRepl(); return; }
  const code = inp.value; if (!code.trim()) return;
  const mode = settings.replMode;
  if (inputHist[inputHist.length - 1] !== code) inputHist.push(code);
  inputHist = inputHist.slice(-100); histIdx = -1;
  inp.value = ''; autosize();
  if (code.trim() === ':clear') { clearTape(); return; }
  const ent = makeEntry(code, mode);
  const e0 = $('.empty', tape); if (e0) e0.remove();
  tape.append(ent); tape.scrollTop = tape.scrollHeight;
  const id = ++seq;
  const b = replBusy = { id, ent, code, mode, kind: null, text: '', timer: null };
  setReplRunning(true);
  ensureRepl().postMessage({ t: 'repl', id, mode, code });
  if (settings.timeout > 0) b.timer = setTimeout(() => stopRepl('Timed out after ' + settings.timeout + ' s. Variables were reset.'), settings.timeout * 1000);
}
function clearTape(resetVars) {
  tape.textContent = ''; tapeHist = []; DB.set('tape', []).catch(() => {}); emptyHint();
  if (resetVars) { if (replBusy) { clearTimeout(replBusy.timer); replBusy = null; setReplRunning(false); } killRepl(); toast('Cleared'); }
}
function restoreTape() {
  tape.textContent = '';
  if (!tapeHist.length) { emptyHint(); return; }
  for (const x of tapeHist) {
    const ent = makeEntry(x.c, x.m);
    if (x.t) { const res = $('.res', ent); res.hidden = false; res.className = 'res' + (x.k === 'error' ? ' err' : x.k === 'ok' ? ' info' : ''); $('pre', res).textContent = x.t; }
    tape.append(ent);
  }
  tape.append(h('div', { class: 'sep', text: 'new session – variables reset' }));
  tape.scrollTop = tape.scrollHeight;
}
function autosize() { inp.style.height = 'auto'; inp.style.height = Math.min(inp.scrollHeight + 2, 132) + 'px'; }
histNav = d => {
  if (!inputHist.length) return;
  if (histIdx === -1) { if (d > 0) return; draft = inp.value; histIdx = inputHist.length; }
  histIdx = Math.max(0, Math.min(inputHist.length, histIdx + d));
  inp.value = histIdx === inputHist.length ? draft : inputHist[histIdx];
  if (histIdx === inputHist.length) histIdx = -1;
  autosize(); inp.setSelectionRange(inp.value.length, inp.value.length);
};
inp.addEventListener('input', autosize);
document.addEventListener('keydown', e => { if (e.key === 'Shift') shiftDown = true; });
document.addEventListener('keyup', e => { if (e.key === 'Shift') shiftDown = false; });
inp.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || e.isComposing) return;
  if (settings.enterRuns ? !e.shiftKey : (e.ctrlKey || e.metaKey)) { e.preventDefault(); replSubmit(); }
});
inp.addEventListener('beforeinput', e => {
  if (e.inputType === 'insertLineBreak' && settings.enterRuns && !shiftDown && e.cancelable) { e.preventDefault(); replSubmit(); }
});
$('#repl-run').addEventListener('pointerdown', e => e.preventDefault());
$('#repl-run').addEventListener('click', replSubmit);
$('#repl-mode').addEventListener('click', () => {
  settings.replMode = settings.replMode === 'math' ? 'js' : 'math'; saveSettings(); applySettings();
  toast(settings.replMode === 'math' ? 'math.js expressions' : 'JavaScript (math functions are global)');
});
$('#repl-fn').addEventListener('click', () => openFunctions(inp));
$('#repl-reset').addEventListener('click', () => showMenu('REPL', [
  { label: 'Clear tape', sub: 'Keeps your variables', fn: () => { clearTape(); closeSheet(); } },
  { label: 'Reset variables', sub: 'Restarts the REPL engine', fn: () => { clearTape(true); closeSheet(); } },
]));

/* =====================================================================
   programs
   ===================================================================== */
let programs = [], curId = null;
const byId = id => programs.find(p => p.id === id);
const ed = $('#ed-code'), nameIn = $('#ed-name');
const editorOpen = () => !$('#prog-edit').hidden;

function nextName(base) {
  const names = new Set(programs.map(p => p.name)); if (!names.has(base)) return base;
  for (let i = 2; ; i++) if (!names.has(base + ' ' + i)) return base + ' ' + i;
}
async function addProgram(name, code) {
  const now = Date.now();
  const p = { id: uid(), name: nextName(name || 'Untitled'), code: code || '', created: now, updated: now };
  programs.push(p); await DB.put(p); return p;
}
function preview(code) {
  for (const l of code.split('\n')) { const t = l.trim(); if (t) return t.replace(/^\/\/\s*/, '').slice(0, 90); }
  return '(empty)';
}
function renderList() {
  const q = $('#prog-q').value.trim().toLowerCase(), box = $('#prog-items');
  const list = programs.filter(p => !q || p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q)).sort((a, b) => b.updated - a.updated);
  box.textContent = '';
  if (!list.length) box.append(h('div', { class: 'none', text: programs.length ? 'No match.' : 'No programs yet. Tap + to write one.' }));
  for (const p of list) box.append(h('div', { class: 'row' },
    h('button', { class: 'main', type: 'button', onclick: () => openProgram(p.id) },
      h('div', { class: 't', text: p.name || 'Untitled' }), h('div', { class: 's', text: preview(p.code) }), h('div', { class: 'when', text: ago(p.updated) })),
    h('button', { class: 'ibtn', type: 'button', 'aria-label': 'Actions for ' + p.name, onclick: () => programMenu(p) }, icon('dots'))));
  renderBackup();
}
function renderBackup() {
  const n = $('#backup-note'); n.textContent = ''; n.className = 'backup';
  if (!programs.length) return;
  const old = !settings.lastBackup || Date.now() - settings.lastBackup > 14 * 864e5;
  if (old) n.classList.add('warn');
  n.append(h('button', { class: 'txt', type: 'button', onclick: exportAll,
    text: (settings.lastBackup ? 'Last backup ' + ago(settings.lastBackup) : 'Never backed up') + ' · Export all' }));
}

/* ---- autosave ---- */
let saveT = null, dirty = false;
function markDirty() { dirty = true; $('#ed-dot').classList.add('dirty'); clearTimeout(saveT); saveT = setTimeout(flushSave, 600); }
async function flushSave() {
  clearTimeout(saveT); if (!dirty) return;
  const p = byId(curId); if (!p) { dirty = false; return; }
  dirty = false;
  try { await DB.put({ ...p }); if (!dirty) $('#ed-dot').classList.remove('dirty'); }
  catch (e) { dirty = true; toast('Could not save – storage full?', null, 4000); }
}
ed.addEventListener('input', () => { const p = byId(curId); if (!p) return; p.code = ed.value; p.updated = Date.now(); markDirty(); });
nameIn.addEventListener('input', () => { const p = byId(curId); if (!p) return; p.name = nameIn.value; p.updated = Date.now(); markDirty(); });
nameIn.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); nameIn.blur(); } });
addEventListener('pagehide', flushSave);
document.addEventListener('visibilitychange', () => { if (document.hidden) flushSave(); });

/* ---- open / close ---- */
function setPane(p) {
  $('#ed-split').dataset.pane = p;
  $$('#ed-seg button').forEach(b => b.classList.toggle('on', b.dataset.pane === p));
  if (p === 'out' && document.activeElement && document.activeElement.blur) document.activeElement.blur();
}
function openProgram(id, focus) {
  const p = byId(id); if (!p) return;
  curId = id; dirty = false; $('#ed-dot').classList.remove('dirty');
  nameIn.value = p.name; ed.value = p.code;
  clearOut(); setStatus('');
  $('#prog-list').hidden = true; $('#prog-edit').hidden = false;
  setPane('code'); pushView('edit'); updatePlotsBtn();
  ed.scrollTop = 0; ed.setSelectionRange(0, 0);
  if (focus) setTimeout(() => ed.focus(), 60);
}
function closeEditor(fromPop) {
  if (!editorOpen()) return;
  if (run) stopRun('Stopped');
  flushSave();
  $('#prog-edit').hidden = true; $('#prog-list').hidden = false; curId = null;
  renderList();
  if (!fromPop) popView('edit');
}
$('#ed-back').addEventListener('click', () => closeEditor());
$('#prog-new').addEventListener('click', async () => { const p = await addProgram('Untitled', ''); renderList(); openProgram(p.id, true); });
$('#prog-q').addEventListener('input', renderList);
$$('#ed-seg button').forEach(b => b.addEventListener('click', () => (b.dataset.pane === 'plots' ? setTab('plots') : setPane(b.dataset.pane))));

/* ---- editor niceties: auto-indent ---- */
ed.addEventListener('beforeinput', e => {
  if (e.inputType !== 'insertLineBreak' || !e.cancelable) return;
  const v = ed.value, s = ed.selectionStart, ls = s > 0 ? v.lastIndexOf('\n', s - 1) + 1 : 0;
  const ind = (v.slice(ls, s).match(/^[ \t]*/) || [''])[0];
  const before = v[s - 1], after = v[ed.selectionEnd], close = { '{': '}', '(': ')', '[': ']' }[before];
  e.preventDefault();
  if (close) {
    if (after === close) { insert(ed, '\n' + ind + '  \n' + ind); const p = ed.selectionStart - ind.length - 1; ed.setSelectionRange(p, p); }
    else insert(ed, '\n' + ind + '  ');
  } else insert(ed, '\n' + ind);
});
ed.addEventListener('keydown', e => {
  if (e.key === 'Tab') { e.preventDefault(); insert(ed, '  '); }
  else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); runProgram(); }
});

/* ---- running ---- */
let run = null, outLines = [], lastOut = null;
function setStatus(t, cls) { const s = $('#ed-status'); s.textContent = t; s.className = 'status' + (cls ? ' ' + cls : ''); }
function clearOut() {
  const o = $('#out'); o.textContent = ''; outLines = []; lastOut = null;
  o.append(h('div', { class: 'hint', text: 'Output appears here. Use print(...) or return a value.' }));
}
function appendOut(items) {
  const o = $('#out'), near = o.scrollHeight - o.scrollTop - o.clientHeight < 60;
  const hint = $('.hint', o); if (hint) hint.remove();
  for (const [k, t] of items) {
    outLines.push(t);
    if (k === 'result') { o.append(h('div', { class: 'result', text: t })); lastOut = null; continue; }
    if (lastOut && lastOut.dataset.k === k) lastOut.firstChild.appendData('\n' + t);
    else { const d = h('div', { class: 'ln ' + k }); d.dataset.k = k; d.append(document.createTextNode(t)); o.append(d); lastOut = d; }
  }
  if (near) o.scrollTop = o.scrollHeight;
}
function updatePlotsBtn() {
  const n = curId ? PlotView.count('p:' + curId) : 0, b = $('#ed-plots-btn');
  b.textContent = n ? 'Plots (' + n + ')' : 'Plots'; b.classList.toggle('has', n > 0);
}
function setRunning(on) {
  const b = $('#ed-run'); b.classList.toggle('stop', on);
  b.innerHTML = on ? '<svg viewBox="0 0 24 24" class="fill"><rect x="6.5" y="6.5" width="11" height="11" rx="1.5"/></svg>'
                   : '<svg viewBox="0 0 24 24" class="fill"><path d="M7 4.5v15l12-7.5z"/></svg>';
  b.setAttribute('aria-label', on ? 'Stop' : 'Run');
}
function runProgram() {
  if (run) { stopRun('Stopped'); return; }
  const p = byId(curId); if (!p) return;
  flushSave(); setPane('out'); clearOut();
  const id = ++seq, w = takeWorker(), gkey = 'p:' + p.id;
  PlotView.clearGroup(gkey);
  const r = run = { w, id, t0: performance.now(), timer: null, plots: 0 };
  setRunning(true); setStatus('running…'); updatePlotsBtn();
  const lib = {}; for (const q of programs) lib[q.name] = q.code;
  w.onmessage = e => {
    const m = e.data; if (m.id !== id) return;
    if (m.t === 'out') appendOut(m.items);
    else if (m.t === 'plot') { PlotView.add(gkey, p.name || 'Program', m.pid, m.scene); r.plots++; updatePlotsBtn(); }
    else if (m.t === 'unplot') { PlotView.remove(gkey, m.pids); updatePlotsBtn(); }
    else if (m.t === 'clear') clearOut();
    else if (m.t === 'done') finishRun(r, m);
  };
  w.onerror = e => { e.preventDefault(); appendOut([['error', e.message || 'Worker error']]); finishRun(r, { ok: false }); };
  w.postMessage({ t: 'prog', id, code: ed.value, lib });
  if (settings.timeout > 0) r.timer = setTimeout(() => stopRun('Timed out after ' + settings.timeout + ' s'), settings.timeout * 1000);
}
function elapsed(r) { const ms = performance.now() - r.t0; return ms < 1000 ? Math.round(ms) + ' ms' : (ms / 1000).toFixed(2) + ' s'; }
function finishRun(r, m) {
  if (run !== r) return;
  clearTimeout(r.timer); r.w.terminate(); run = null; setRunning(false);
  const np = PlotView.count('p:' + curId);
  setStatus((m.ok ? '✓ ' : '✕ ') + elapsed(r) + (np ? ' · ' + np + (np === 1 ? ' plot' : ' plots') : ''), m.ok ? 'ok' : 'bad');
  updatePlotsBtn();
  if (m.ok && np && !outLines.length) { setTab('plots'); return; }
  if (m.ok && !outLines.length && !np) appendOut([['info', '(no output – use print(...) or return a value)']]);
  if (!m.ok && m.line) {
    const o = $('#out');
    o.append(h('button', { class: 'goto', type: 'button', text: 'Go to line ' + m.line, onclick: () => gotoLine(m.line) }));
    o.scrollTop = o.scrollHeight;
  }
}
function stopRun(msg) {
  const r = run; if (!r) return;
  appendOut([['error', msg]]); finishRun(r, { ok: false });
}
function gotoLine(n) {
  setPane('code');
  const lines = ed.value.split('\n'); let pos = 0;
  for (let i = 0; i < n - 1 && i < lines.length; i++) pos += lines[i].length + 1;
  ed.focus(); ed.setSelectionRange(pos, pos + (lines[n - 1] || '').length);
  const lh = parseFloat(getComputedStyle(ed).lineHeight) || 22; ed.scrollTop = Math.max(0, (n - 3) * lh);
}
$('#ed-run').addEventListener('click', runProgram);
$('#out-clear').addEventListener('click', () => { clearOut(); setStatus(''); });
$('#out-copy').addEventListener('click', () => outLines.length ? copyText(outLines.join('\n'), 'Output copied') : toast('Nothing to copy'));

/* ---- per-program menu ---- */
function programMenu(p) {
  showMenu(p.name || 'Untitled', [
    { label: 'Rename', fn: async () => {
        if (editorOpen() && curId === p.id) { closeSheet(); setTimeout(() => { nameIn.focus(); nameIn.select(); }, 150); return; }
        const n = await ask('Rename', p.name, 'Rename'); if (!n) return;
        p.name = n; p.updated = Date.now(); await DB.put({ ...p }); renderList(); } },
    { label: 'Duplicate', fn: async () => { closeSheet(); const c = await addProgram(p.name + ' copy', p.code); renderList(); toast('Duplicated as “' + c.name + '”'); } },
    { label: 'Share…', sub: navigator.share ? 'Send the code to another app' : 'Copies the code', fn: () => {
        if (navigator.share) navigator.share({ title: p.name, text: p.code }).catch(() => {}); else copyText(p.code, 'Code copied'); closeSheet(); } },
    { label: 'Export as .js file', fn: () => { download(fileSafe(p.name) + '.js', p.code, 'text/javascript'); closeSheet(); } },
    { label: 'Copy code', fn: () => { copyText(p.code, 'Code copied'); closeSheet(); } },
    { label: 'Delete', bad: true, fn: async () => {
        const ok = await confirmSheet('Delete “' + p.name + '”?', 'You can undo right after.', 'Delete'); if (!ok) return;
        await removeProgram(p); } },
  ]);
}
async function removeProgram(p) {
  if (editorOpen() && curId === p.id) { dirty = false; closeEditor(); }
  programs = programs.filter(x => x.id !== p.id);
  PlotView.clearGroup('p:' + p.id);
  await DB.del(p.id); renderList();
  toast('Deleted “' + p.name + '”', { label: 'Undo', fn: async () => { programs.push(p); await DB.put({ ...p }); renderList(); } });
}
$('#ed-menu').addEventListener('click', () => { const p = byId(curId); if (p) programMenu(p); });

/* =====================================================================
   import / export
   ===================================================================== */
function exportAll() {
  if (!programs.length) { toast('Nothing to export'); return; }
  const data = { app: 'mobilemath', version: 1, exported: new Date().toISOString(),
    programs: programs.map(({ name, code, created, updated }) => ({ name, code, created, updated })) };
  download('mobilemath-backup-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify(data, null, 1), 'application/json');
  settings.lastBackup = Date.now(); saveSettings(); renderBackup(); toast('Backup saved to Downloads');
}
async function importFiles(files) {
  let n = 0;
  for (const f of files) {
    let text; try { text = await f.text(); } catch (_) { continue; }
    let list = null;
    if (/\.json$/i.test(f.name)) { try { const j = JSON.parse(text); if (j && Array.isArray(j.programs)) list = j.programs; } catch (_) {} }
    if (!list) list = [{ name: f.name.replace(/\.[^.]+$/, ''), code: text }];
    for (const it of list) {
      if (!it || typeof it.code !== 'string') continue;
      const name = String(it.name || 'Imported');
      if (programs.some(p => p.name === name && p.code === it.code)) continue;
      const p = await addProgram(name, it.code);
      if (it.created) p.created = +it.created || p.created;
      if (it.updated) { p.updated = +it.updated || p.updated; await DB.put({ ...p }); }
      n++;
    }
  }
  renderList(); toast(n ? 'Imported ' + n + (n === 1 ? ' program' : ' programs') : 'Nothing new to import');
}
const fileIn = $('#file-in');
fileIn.addEventListener('change', () => { if (fileIn.files.length) importFiles([...fileIn.files]); fileIn.value = ''; });
$('#prog-import').addEventListener('click', () => fileIn.click());

/* =====================================================================
   settings sheet
   ===================================================================== */
async function openSettings() {
  const sel = (label, key, opts, after) => h('label', { class: 'field' }, h('span', { text: label }),
    h('select', { onchange: e => { const v = e.target.value; settings[key] = typeof settings[key] === 'number' ? +v : v; saveSettings(); applySettings(); (after || (() => {}))(); } },
      opts.map(([v, t]) => h('option', { value: v, selected: String(settings[key]) === String(v), text: t }))));
  const tog = (label, key) => h('label', { class: 'toggle' }, h('span', { text: label }),
    h('input', { type: 'checkbox', checked: !!settings[key], onchange: e => { settings[key] = e.target.checked; saveSettings(); applySettings(); } }));
  const range = h('input', { type: 'range', min: 12, max: 22, step: 1, value: settings.fontSize,
    oninput: e => { settings.fontSize = +e.target.value; saveSettings(); applySettings(); } });
  const persisted = navigator.storage && navigator.storage.persisted ? await navigator.storage.persisted().catch(() => false) : false;
  const persist = h('p', { class: 'note', text: persisted ? 'Storage is marked persistent – Chrome will not clear it automatically.' : 'Storage is not marked persistent. Installing the app to your home screen usually fixes that.' });
  const body = h('div', {},
    sel('Theme', 'theme', [['auto', 'Follow phone'], ['dark', 'Dark'], ['light', 'Light']]),
    h('label', { class: 'field' }, h('span', { text: 'Text size' }), range),
    sel('Number notation', 'notation', [['auto', 'Automatic'], ['fixed', 'Fixed decimals'], ['exponential', 'Scientific'], ['engineering', 'Engineering']], () => { dropSpare(); if (replW) replW.postMessage({ t: 'cfg', cfg: wcfg() }); }),
    sel('Digits', 'precision', [6, 8, 10, 12, 14, 16, 20, 30, 50].map(n => [n, String(n)]), () => { dropSpare(); if (replW) replW.postMessage({ t: 'cfg', cfg: wcfg() }); }),
    sel('Number type in math.js expressions', 'numberType', [['number', 'number (fast, 64-bit)'], ['BigNumber', 'BigNumber (64 digits)'], ['Fraction', 'Fraction (exact)']], () => { dropSpare(); killRepl(); toast('REPL restarted – variables reset'); }),
    sel('Stop runaway code after', 'timeout', [[0, 'Never'], [10, '10 seconds'], [30, '30 seconds'], [60, '1 minute'], [120, '2 minutes'], [600, '10 minutes']]),
    tog('Enter evaluates in the REPL', 'enterRuns'),
    tog('Wrap long lines in the editor', 'wrap'),
    h('p', { class: 'note', text: 'Backup' }),
    h('div', { class: 'actions', style: 'justify-content:flex-start;margin-top:0' },
      h('button', { class: 'btn', text: 'Export all', onclick: exportAll }),
      h('button', { class: 'btn', text: 'Import…', onclick: () => fileIn.click() })),
    h('div', { class: 'actions', style: 'justify-content:flex-start;margin-top:-4px' },
      h('button', { class: 'btn', text: 'Add example programs', onclick: async () => { const n = await addSeeds([...SEEDS, ...PLOT_SEEDS, ...FIELD_SEEDS]); renderList(); toast(n ? n + ' examples added' : 'All examples are already there'); } })),
    persist,
    h('p', { class: 'note', text: 'Programs live only in this browser on this device. Export a backup now and then – clearing Chrome’s site data would delete them. ' +
      (mathVersion ? 'math.js ' + mathVersion + '.' : '') }));
  openSheet('Settings', body);
  if (!persisted && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
}
$$('[data-open="settings"]').forEach(b => b.addEventListener('click', openSettings));

/* =====================================================================
   tabs, keyboard / viewport, back button
   ===================================================================== */
let curTab = 'repl';
function updateBadge(n) {
  const b = $('#plots-badge'); const show = n > 0 && curTab !== 'plots';
  b.hidden = !show; if (show) b.textContent = n;
}
function setTab(t) {
  curTab = t;
  $$('.tab').forEach(x => x.classList.toggle('on', x.id === 'tab-' + t));
  $$('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
  if (t === 'plots') PlotView.shown();
  updateBadge(PlotView.total());
  if (t === 'repl') setTimeout(() => { tape.scrollTop = tape.scrollHeight; }, 0);
}
$$('#tabs button').forEach(b => b.addEventListener('click', () => {
  const t = b.dataset.tab;
  if (t === 'prog' && b.classList.contains('on') && editorOpen()) { closeEditor(); return; }
  setTab(t);
}));
addEventListener('popstate', () => {
  if (popGuard > 0) { popGuard--; return; }
  if (!sheetEl.hidden) closeSheet(true);
  else if (PlotView.viewerOpen()) PlotView.closeViewer(true);
  else if (editorOpen()) closeEditor(true);
});

$('#plots-clear').addEventListener('click', () => PlotView.clearAll());
if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => PlotView.redraw());
const app = $('#app'), vv = window.visualViewport;
let maxH = 0, lastW = 0;
function fit() {
  const hgt = vv ? vv.height : innerHeight, w = vv ? vv.width : innerWidth;
  if (Math.abs(w - lastW) > 1) { maxH = 0; lastW = w; }
  maxH = Math.max(maxH, hgt);
  app.style.height = hgt + 'px'; app.style.top = (vv ? vv.offsetTop : 0) + 'px';
  app.classList.toggle('kb', hgt < maxH - 140);
  if (!vv || vv.offsetTop === 0) scrollTo(0, 0);
}
if (vv) { vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); }
addEventListener('resize', fit); addEventListener('orientationchange', () => { maxH = 0; setTimeout(fit, 200); });

/* =====================================================================
   seed programs (first launch only)
   ===================================================================== */
const SEEDS = [
['Welcome', `// Welcome to MobileMath
// • Every math.js function is available by name: sqrt, det, matrix, derivative …
// • print(...) writes to the Output tab; "return value" shows a result.
// • include("other program") loads a saved program that sets exports.xyz = …
// • await sleep(500) pauses. Tap ƒ for the function list.

print(format(pi, { precision: 10 }));
print(evaluate('5 cm to inch'));
return unit('2 hours').to('minutes');
`],
['Quadratic equation', `// Solve a·x² + b·x + c = 0 (real or complex roots)
const a = 1, b = 2, c = 5;

const d = b * b - 4 * a * c;
const x1 = evaluate('(-b + sqrt(d)) / (2a)', { a, b, d });
const x2 = evaluate('(-b - sqrt(d)) / (2a)', { a, b, d });

print('discriminant', d);
print('x1 =', x1);
print('x2 =', x2);
`],
['Primes (sieve)', `// Sieve of Eratosthenes – change N and run again
const N = 100;
const sieve = new Array(N + 1).fill(true);
sieve[0] = sieve[1] = false;
for (let i = 2; i * i <= N; i++) {
  if (sieve[i]) for (let j = i * i; j <= N; j += i) sieve[j] = false;
}
const primes = sieve.map((isPrime, n) => isPrime && n).filter(Boolean);
print(primes.length, 'primes up to', N);
print(primes.join(' '));
`],
['Linear system', `// Solve A·x = b with LU decomposition
const A = matrix([[2, 1, -1], [-3, -1, 2], [-2, 1, 2]]);
const b = [8, -11, -3];

print('det(A) =', det(A));
const x = lusolve(A, b);
print('x =', x);
print('A·x =', multiply(A, x));
`],
["Newton's method", `// Newton's method for f(x) = 0, using math.js derivative()
const f = 'cos(x) - x';
const df = derivative(f, 'x');
const F = compile(f);
let x = 1;
for (let k = 1; k <= 6; k++) {
  x = x - F.evaluate({ x }) / df.evaluate({ x });
  print(k, x);
}
print('f(x) =', F.evaluate({ x }));
`],
];


const PLOT_SEEDS = [
['Plot: functions', `// Function plots. Expressions use math.js syntax, or pass a JS function.
// Plots show up in the Plots tab (bottom bar).
plot('sin(x)/x', [-20, 20], { title: 'sinc(x)' });

plot(['sin(x)', 'cos(x)', 'sin(x) + cos(x)'], [0, 2 * pi],
     { plotLegends: true, title: 'Waves' });

// Poles and jumps are detected, and the y range is chosen sensibly
plot('tan(x)', [-2 * pi, 2 * pi], { title: 'tan(x)' });

// Adaptive sampling resolves the fast oscillation near 0
plot(x => Math.sin(1 / x), [0.005, 0.5], { title: 'sin(1/x)' });
`],
['Plot: lists from code', `// ListPlot: plot data produced by your own code.

// 1) A plain list: x is 1, 2, 3 ...
const collatz = n => { let s = 0; while (n !== 1) { n = n % 2 ? 3 * n + 1 : n / 2; s++; } return s; };
const steps = range(1, 201).toArray().map(collatz);
listPlot(steps, { title: 'Collatz steps, n = 1 to 200', axesLabel: ['n', 'steps'] });

// 2) [x, y] pairs, joined, with the area under the curve
const xs = range(0, 10, 0.05).toArray();
listLinePlot(xs.map(x => [x, Math.exp(-x / 4) * Math.sin(2 * x)]),
             { title: 'Damped sine', filling: 'axis' });

// 3) Several named series on a logarithmic y axis
listLogPlot({
  '2^x':   xs.map(x => [x, 2 ** x]),
  '1.5^x': xs.map(x => [x, 1.5 ** x]),
}, { joined: true, plotLegends: true });
`],
['Plot: statistics', `// A histogram of random data, overlaid with the theoretical density via show()
const normal = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
const mu = 1.5, sigma = 0.8;
const data = Array.from({ length: 3000 }, () => mu + sigma * normal());

const h = histogram(data, { bins: 30, type: 'pdf' });
const curve = plot(x => Math.exp(-((x - mu) ** 2) / (2 * sigma ** 2)) / (sigma * Math.sqrt(2 * Math.PI)),
                   [-1, 4], { display: false });
show(h, curve, { title: 'Normal(1.5, 0.8)' });

barChart({ Q1: [3, 5, 4], Q2: [4, 6, 2] },
         { labels: ['A', 'B', 'C'], plotLegends: true, title: 'Sales' });
`],
['Plot: parametric and polar', `// Parametric and polar curves use equal axis scaling automatically
parametricPlot(['cos(3 t)', 'sin(2 t)'], [0, 2 * pi], { title: 'Lissajous curve' });
polarPlot('1 + cos(t)', [0, 2 * pi], { title: 'Cardioid' });
polarPlot('sin(5 t)', [0, 2 * pi], { title: 'Rose' });

// Polar data as [theta, r] pairs
listPolarPlot(range(0, 6.3, 0.1).toArray().map(t => [t, 1 + t / 6]),
              { joined: true, title: 'Spiral' });
`],
];

const FIELD_SEEDS = [
['Plot: contour and density', `// Fields over a rectangle. Expressions use x and y (math.js syntax),
// or pass a JS function (x, y) => ...
contourPlot('x^2 - y^2', [-2, 2], [-2, 2], { title: 'Saddle: x^2 - y^2', contours: 12 });

densityPlot('sin(3 x) * cos(3 y)', [-2, 2], [-2, 2],
            { title: 'Interference', colorFunction: 'coolwarm' });

// Choose the contour levels yourself
contourPlot((x, y) => Math.exp(-(x * x + y * y)) + 0.5 * Math.exp(-((x - 1.5) ** 2 + (y + 1) ** 2)),
            [-3, 3], [-3, 3],
            { contours: [0.1, 0.3, 0.5, 0.7, 0.9], colorFunction: 'magma', title: 'Two bumps' });
`],
['Plot: regions', `// regionPlot shades where a condition is true
regionPlot('x^2 + y^2 < 1', [-2, 2], [-2, 2], { title: 'Unit disk' });

// Several conditions get their own colour and legend
regionPlot(['x^2 + y^2 < 4', 'x > y^2'], [-3, 3], [-3, 3],
           { title: 'Disk and parabola', plotLegends: true });

regionPlot('x > 0 and abs(x) + abs(y) < 2', [-3, 3], [-3, 3], { title: 'Half diamond' });
`],
['Plot: vector and stream fields', `// Field given as [fx, fy] expressions in x and y, or a function returning [fx, fy]
vectorPlot(['-y', 'x'], [-3, 3], [-3, 3], { title: 'Rotation field' });

// Streamlines of a damped pendulum: its phase portrait
streamPlot(['y', '-sin(x) - 0.3 y'], [-6, 6], [-4, 4], { title: 'Damped pendulum' });

vectorPlot((x, y) => [Math.sin(y), Math.cos(x)], [-3, 3], [-3, 3],
           { vectorPoints: 18, colorFunction: 'magma', title: 'sin(y), cos(x)' });
`],
['Plot: grid data', `// Plot grids you build in code. Rows go up the y axis, columns along x.
const n = 60, dr = [[-3, 3], [-3, 3]];
const grid = [];
for (let j = 0; j < n; j++) {
  const row = [];
  for (let i = 0; i < n; i++) {
    const x = -3 + 6 * i / (n - 1), y = -3 + 6 * j / (n - 1);
    row.push(Math.sin(x * x + y * y) / (1 + x * x + y * y));
  }
  grid.push(row);
}
listDensityPlot(grid, { dataRange: dr, title: 'sin(r^2) / (1 + r^2)' });
listContourPlot(grid, { dataRange: dr, contours: 8, title: 'The same data as contours' });

// Vector data: every cell is [dx, dy]
const m = 14;
const vf = Array.from({ length: m }, (_, j) => Array.from({ length: m }, (_, i) => [j - m / 2, -(i - m / 2)]));
listVectorPlot(vf, { dataRange: dr, title: 'Vectors on a grid' });

// Scattered {x, y, z} points are interpolated onto a grid
const pts = Array.from({ length: 300 }, () => { const x = Math.random() * 4 - 2, y = Math.random() * 4 - 2; return [x, y, x * y]; });
listDensityPlot(pts, { title: 'Scattered data: x * y' });
`],
];
async function addSeeds(list) {
  const have = new Set(programs.map(p => p.name)); let n = 0, t = Date.now();
  for (const [name, code] of list) {
    if (have.has(name)) continue;
    t -= 1000; const p = { id: uid(), name, code, created: t, updated: t };
    programs.push(p); await DB.put(p).catch(() => {}); n++;
  }
  return n;
}

/* =====================================================================
   service worker
   ===================================================================== */
function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (reloading) return; reloading = true; location.reload(); });
  navigator.serviceWorker.register('sw.js').then(reg => {
    const prompt = () => toast('Update ready', { label: 'Reload', fn: () => (reg.waiting || reg.installing) && (reg.waiting || reg.installing).postMessage('skip') }, 20000);
    if (reg.waiting && navigator.serviceWorker.controller) prompt();
    reg.addEventListener('updatefound', () => {
      const n = reg.installing;
      if (n) n.addEventListener('statechange', () => { if (n.state === 'installed' && navigator.serviceWorker.controller) prompt(); });
    });
  }).catch(() => {});
}

/* =====================================================================
   init
   ===================================================================== */
async function init() {
  buildKeys($('#keys-repl'), KEYS_REPL, () => inp);
  buildKeys($('#keys-ed'), KEYS_ED, () => ed);
  try { settings = { ...DEFAULTS, ...((await DB.get('settings')) || {}) }; } catch (_) {}
  PlotView.init({ h, svg, toast, copyText, download, downloadBlob, pushView, popView, showMenu, closeSheet: () => closeSheet(), onChange: updateBadge });
  applySettings(); fit();
  try { programs = (await DB.all()) || []; } catch (_) { programs = []; }
  if (!programs.length && !settings.seeded) {
    await addSeeds(SEEDS); await addSeeds(PLOT_SEEDS); await addSeeds(FIELD_SEEDS);
    settings.seeded = true; settings.seedVer = 3; saveSettings();
  } else {
    if ((settings.seedVer || 1) < 2) await addSeeds(PLOT_SEEDS);
    if ((settings.seedVer || 1) < 3) await addSeeds(FIELD_SEEDS);
    if ((settings.seedVer || 1) < 3) { settings.seedVer = 3; saveSettings(); }
  }
  try { tapeHist = (await DB.get('tape')) || []; } catch (_) { tapeHist = []; }
  restoreTape(); renderList();
  registerSW();
  setTimeout(() => { ensureRepl(); if (!spare) spare = spawn(); }, 400);
}
init();
})();
