'use strict';
/* MobileMath worker: runs REPL input and programs, away from the UI thread. */
importScripts('math.js', 'plotapi.js');

const M = self.math;
let cfg = { numberType: 'number', precision: 14, notation: 'auto' };
let scope = {};            // math-mode REPL variables
let cur = 0;               // id of the request currently running
let lines = 0, chars = 0;  // output cap counters
const MAX_LINES = 20000, MAX_CHARS = 1500000;

const RESERVED = new Set(('break case catch class const continue debugger default delete do else enum export extends false ' +
  'finally for function if import in instanceof new null return super switch this throw true try typeof var void while with ' +
  'yield let static implements interface package private protected public await async arguments eval Infinity NaN undefined ' +
  'math print console include sleep module exports').split(' '));
const ID_RE = /^[A-Za-z_$][\w$]*$/;

/* ---------- output batching ---------- */
let buf = [], lastFlush = 0, timer = null;
function flush() {
  if (timer) { clearTimeout(timer); timer = null; }
  if (!buf.length) return;
  postMessage({ t: 'out', id: cur, items: buf });
  buf = []; lastFlush = Date.now();
}
function emit(kind, text) {
  if (kind !== 'result' && kind !== 'error') {
    lines += 1 + (text.match(/\n/g) || []).length; chars += text.length;
    if (lines > MAX_LINES || chars > MAX_CHARS) {
      flush(); postMessage({ t: 'out', id: cur, items: [['error', 'Output limit reached – program stopped.']] });
      throw new Error('Output limit reached');
    }
  }
  buf.push([kind, text]);
  const now = Date.now();
  if (buf.length >= 200 || now - lastFlush > 80) flush();
  else if (!timer) timer = setTimeout(flush, 60);
}

/* ---------- formatting ---------- */
function fmtScalar(v) {
  if (typeof v === 'string') return JSON.stringify(v);
  try { return M.format(v, { precision: cfg.precision, notation: cfg.notation }); } catch (e) { return String(v); }
}
function fmtMatrix(v) {
  let arr = M.isMatrix(v) ? v.toArray() : v;
  if (!Array.isArray(arr) || !arr.length || !Array.isArray(arr[0])) return null;
  const w = arr[0].length;
  let n = 0;
  for (const r of arr) {
    if (!Array.isArray(r) || r.length !== w) return null;
    for (const c of r) { if (Array.isArray(c)) return null; n++; }
  }
  if (n > 400) return null;
  const cells = arr.map(r => r.map(fmtScalar));
  const widths = cells[0].map((_, j) => Math.max(...cells.map(r => r[j].length)));
  return '[' + cells.map((r, i) => (i ? ' ' : '') + '[' + r.map((c, j) => c.padStart(widths[j])).join(', ') + ']').join(',\n') + ']';
}
function fmt(v, raw) {
  try {
    if (v === undefined) return 'undefined';
    if (v === null) return 'null';
    if (typeof v === 'string') return raw ? v : JSON.stringify(v);
    if (typeof v === 'function') return String(v.syntax ? 'function ' + v.syntax : v).split('\n')[0].slice(0, 200);
    if (v instanceof Error) return v.name + ': ' + v.message;
    if (M.isHelp && v instanceof M.Help) return String(v);
    if (typeof v === 'object') { const m = fmtMatrix(v); if (m) return m; }
    return M.format(v, { precision: cfg.precision, notation: cfg.notation });
  } catch (e) { try { return String(v); } catch (_) { return '[unprintable]'; } }
}

/* ---------- console / print ---------- */
const mk = kind => (...a) => emit(kind, a.map(x => fmt(x, true)).join(' '));
const print = mk('log');
const fakeConsole = { log: print, info: mk('info'), warn: mk('warn'), error: mk('error'), debug: print, table: print,
  clear() { flush(); postMessage({ t: 'clear', id: cur }); } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
self.print = print; self.console = fakeConsole; self.sleep = sleep;

/* ---------- plotting (scenes are drawn by the page) ---------- */
const PLOT = self.makePlotAPI(M, {
  emit: (pid, scene) => postMessage({ t: 'plot', id: cur, pid, scene }),
  unplot: pids => postMessage({ t: 'unplot', id: cur, pids })
});
PLOT.help = function help(x) {
  const name = typeof x === 'string' ? x : (typeof x === 'function' ? (Object.keys(M).find(k => M[k] === x) || x.name) : '');
  postMessage({ t: 'help', id: cur, name: String(name || '') });
};

/* ---------- configuration ---------- */
function applyCfg(c) {
  cfg = Object.assign(cfg, c);
  try { M.config({ number: cfg.numberType, precision: 64 }); } catch (e) {}
  self.math = M;
  installGlobals();
}
const installed = new Set();
function installGlobals() {
  // lazy globals so the JS REPL can call sqrt(2), pi, ... directly (assignable, so user code can shadow them)
  for (const k of Object.keys(M)) {
    if (!ID_RE.test(k) || RESERVED.has(k)) continue;
    if (!installed.has(k) && k in self) continue;
    installed.add(k);
    Object.defineProperty(self, k, {
      configurable: true, enumerable: false,
      get() { return M[k]; },
      set(v) { Object.defineProperty(self, k, { value: v, writable: true, configurable: true, enumerable: true }); }
    });
  }
}

/* ---------- compile user code ---------- */
for (const k of Object.keys(PLOT)) { try { self[k] = PLOT[k]; } catch (e) {} }
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
function usedNames(code, extra) {
  const seen = new Set(extra), out = [];
  for (const m of code.matchAll(/[A-Za-z_$][\w$]*/g)) {
    const k = m[0];
    if (seen.has(k) || RESERVED.has(k) || !(k in M || k in PLOT)) continue;
    seen.add(k); out.push(k);
  }
  return out;
}
// user code starts on line 4 of the generated source (see lineFromError)
function build(code, extra, isAsync) {
  const names = usedNames(code, extra);
  const outer = new Function('math', 'print', 'console', 'include', 'sleep', ...extra, ...names,
    'return ' + (isAsync ? 'async ' : '') + 'function(){\n' + code + '\n}');
  return { outer, names };
}
function lineFromError(e) {
  if (e instanceof SyntaxError) return null;
  const m = e && e.stack && String(e.stack).match(/<anonymous>:(\d+):\d+/);
  if (!m) return null;
  const n = +m[1] - 3;
  return n >= 1 ? n : null;
}

/* ---------- programs ---------- */
async function runProgram(id, code, lib) {
  const cache = Object.create(null);
  function include(name) {
    if (cache[name]) return cache[name].exports;
    if (!Object.prototype.hasOwnProperty.call(lib, name)) throw new Error('include: no program named "' + name + '"');
    const module = { exports: {} };
    cache[name] = module;
    const { outer, names } = build(lib[name], ['module', 'exports'], false);
    outer(M, print, fakeConsole, include, sleep, module, module.exports, ...names.map(n => (n in PLOT ? PLOT[n] : M[n])))();
    return module.exports;
  }
  try {
    const { outer, names } = build(code, [], true);
    const r = await outer(M, print, fakeConsole, include, sleep, ...names.map(n => (n in PLOT ? PLOT[n] : M[n])))();
    if (r !== undefined) emit('result', fmt(r));
    flush(); postMessage({ t: 'done', id, ok: true });
  } catch (e) {
    flush();
    postMessage({ t: 'out', id, items: [['error', (e && e.name ? e.name : 'Error') + ': ' + (e && e.message ? e.message : e)]] });
    postMessage({ t: 'done', id, ok: false, line: lineFromError(e) });
  }
}

/* ---------- REPL ---------- */
function formatMathResult(r) {
  if (M.isResultSet(r)) return r.entries.filter(x => x !== undefined).map(x => fmt(x)).join('\n');
  return fmt(r);
}
let docsCache = null;
function getDocs() {
  if (docsCache) return docsCache;
  docsCache = [];
  for (const k of Object.keys(M)) {
    if (!/^[a-z]/.test(k) || typeof M[k] !== 'function') continue;
    try { const d = M.help(k).doc; if (d) docsCache.push({ n: String(d.name || k), c: String(d.category || ''), d: String(d.description || ''), s: [].concat(d.syntax || []).map(String), e: [].concat(d.examples || []).map(String) }); } catch (e) {}
  }
  docsCache.sort((a, b) => a.n.localeCompare(b.n));
  return docsCache;
}
async function runRepl(id, mode, code) {
  try {
    const t = code.trim();
    if (t === ':reset') { scope = {}; emit('info', 'variables cleared'); }
    else if (t === ':vars') {
      const keys = Object.keys(scope).filter(k => k !== 'ans' && !(k in PLOT));
      emit('result', keys.length ? keys.map(k => k + ' = ' + fmt(scope[k])).join('\n') : '(no variables)');
    } else if (t.startsWith(':help')) {
      const name = t.slice(5).trim();
      emit('result', name ? String(M.help(name)).trim() : 'Usage: :help sqrt   ·   :vars   ·   :reset   ·   :clear');
    } else if (mode === 'math') {
      for (const k in PLOT) if (!(k in scope)) scope[k] = PLOT[k];
      const r = M.evaluate(code, scope);
      if (r !== undefined && !(M.isResultSet(r) && !r.entries.length)) {
        scope.ans = M.isResultSet(r) ? r.entries[r.entries.length - 1] : r;
        emit('result', formatMathResult(r));
      }
    } else {
      const src = code.replace(/^(\s*)(const|let)\s/gm, '$1var ');
      let r = (0, eval)(src);
      if (r && typeof r.then === 'function') r = await r;
      if (r !== undefined) emit('result', fmt(r));
    }
    flush(); postMessage({ t: 'done', id, ok: true });
  } catch (e) {
    flush();
    postMessage({ t: 'out', id, items: [['error', (e && e.name ? e.name : 'Error') + ': ' + (e && e.message ? e.message : e)]] });
    postMessage({ t: 'done', id, ok: false });
  }
}

/* ---------- messages ---------- */
onmessage = e => {
  const m = e.data;
  if (m.t === 'cfg') { applyCfg(m.cfg); }
  else if (m.t === 'prog') { cur = m.id; lines = chars = 0; runProgram(m.id, m.code, m.lib || {}); }
  else if (m.t === 'repl') { cur = m.id; lines = chars = 0; runRepl(m.id, m.mode, m.code); }
  else if (m.t === 'docs') { postMessage({ t: 'docs', list: getDocs() }); }
};
applyCfg({});
postMessage({ t: 'ready', version: M.version });
