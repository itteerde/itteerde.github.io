/* MobileMath Help viewer: renders MM_DOCS pages (guides + plot reference). */
(() => {
'use strict';
const HV = window.MMHelp = {};
let host = null, root = null, bodyEl = null, titleEl = null, stack = [];
const FAMILIES = ['Curves', 'Lists', 'Charts', 'Layering', 'Fields'];

HV.init = h => { host = h; };
HV.isOpen = () => !!root;

function inline(s) {
  const frag = document.createDocumentFragment(), re = /(`[^`]+`|\*\*[^*]+\*\*|\[\[[^\]]+\]\])/g;
  let last = 0, m;
  while ((m = re.exec(s))) {
    if (m.index > last) frag.append(s.slice(last, m.index));
    const t = m[0];
    if (t[0] === '`') frag.append(host.h('code', { text: t.slice(1, -1) }));
    else if (t[0] === '*') frag.append(host.h('strong', { text: t.slice(2, -2) }));
    else {
      const [id, label] = t.slice(2, -2).split('|'), pg = MM_DOCS.find(id);
      if (pg) frag.append(host.h('button', { class: 'hlink', type: 'button', text: label || pg.title, onclick: () => go(pg.id) }));
      else frag.append(label || id);
    }
    last = m.index + t.length;
  }
  if (last < s.length) frag.append(s.slice(last));
  return frag;
}
const el = (tag, cls, ...kids) => host.h(tag, { class: cls }, ...kids);

function codeBlock(src, opts, page) {
  const mode = (opts && opts.mode) || 'js', box = el('div', 'hcode'), pre = host.h('pre', { text: src });
  const bar = el('div', 'hbar');
  if (!(opts && opts.norun)) bar.append(host.h('button', { class: 'hb run', type: 'button', text: '▶ Run', onclick: () => host.runSnippet(src, mode) }));
  bar.append(host.h('button', { class: 'hb', type: 'button', text: 'Copy', onclick: () => host.copyText(src, 'Copied') }));
  if (!(opts && opts.norun)) bar.append(host.h('button', { class: 'hb', type: 'button', text: 'Save as program', onclick: () => host.saveAsProgram((page.title || 'Snippet') + ' example', src) }));
  if (mode === 'math') bar.append(el('span', 'hmode', 'math mode'));
  box.append(pre, bar); return box;
}
function block(b, page) {
  switch (b[0]) {
    case 'p': return el('p', 'hp', inline(b[1]));
    case 'h': return host.h('h3', {}, b[1]);
    case 'note': return el('div', 'hnote', inline(b[1]));
    case 'list': return host.h('ul', { class: 'hl' }, b[1].map(x => host.h('li', {}, inline(x))));
    case 'code': return codeBlock(b[1], b[2], page);
    case 'table': {
      if (b[1][0] === 'Option') {
        const box = el('div', 'hopts');
        for (const r of b[2]) box.append(el('div', 'hopt', el('div', 'hh', host.h('b', { text: r[0] }), host.h('span', { class: 'ht', text: r[1] })), el('div', 'hm', inline(String(r[3]))), el('div', 'hd', 'Default: ' + r[2])));
        return box;
      }
      const t = host.h('table', {}, host.h('thead', {}, host.h('tr', {}, b[1].map(c => host.h('th', {}, inline(String(c)))))),
        host.h('tbody', {}, b[2].map(r => host.h('tr', {}, r.map(c => host.h('td', {}, inline(String(c))))))));
      return el('div', b[1][0] === 'Option' ? 'hscroll opt' : 'hscroll', t);
    }
    case 'see': return el('div', 'hsee', 'See also ', ...b[1].map(id => { const pg = MM_DOCS.find(id); return pg ? host.h('button', { class: 'hlink', type: 'button', text: pg.title, onclick: () => go(pg.id) }) : null; }));
  }
  return null;
}
function textOf(p) { let s = p.title + ' ' + p.summary + ' ' + p.id; for (const b of p.blocks) { if (b[0] === 'p' || b[0] === 'h' || b[0] === 'note' || b[0] === 'code') s += ' ' + b[1]; else if (b[0] === 'list') s += ' ' + b[1].join(' '); else if (b[0] === 'table') s += ' ' + b[2].map(r => r.join(' ')).join(' '); } return s.toLowerCase(); }

function row(p) {
  return host.h('button', { class: 'hrow', type: 'button', onclick: () => go(p.id) },
    host.h('b', { class: p.ref ? 'mono' : '', text: p.title }), host.h('span', { text: p.summary }));
}
function renderIndex() {
  titleEl.textContent = 'Help'; bodyEl.textContent = '';
  const q = host.h('input', { type: 'search', placeholder: 'Search help (e.g. contour, legend, NaN)', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' });
  const list = el('div');
  bodyEl.append(el('div', 'hsearch', q), list);
  const draw = () => {
    const s = q.value.trim().toLowerCase(); list.textContent = '';
    if (s) {
      const hits = MM_DOCS.pages.filter(p => s.split(/\s+/).every(w => textOf(p).includes(w)));
      hits.sort((a, b) => (b.title.toLowerCase().startsWith(s) - a.title.toLowerCase().startsWith(s)) || a.title.localeCompare(b.title));
      if (!hits.length) list.append(el('p', 'hp', 'Nothing found.'));
      for (const p of hits) list.append(row(p));
      return;
    }
    list.append(host.h('h3', {}, 'Guides'));
    for (const p of MM_DOCS.pages.filter(p => !p.ref)) list.append(row(p));
    list.append(host.h('h3', {}, 'Plot reference'));
    for (const f of FAMILIES) {
      const ps = MM_DOCS.pages.filter(p => p.ref && p.group === f); if (!ps.length) continue;
      list.append(el('div', 'hfam', f)); for (const p of ps) list.append(row(p));
    }
  };
  q.addEventListener('input', draw); draw();
}
function renderPage(id) {
  const p = MM_DOCS.find(id); if (!p) { renderIndex(); return; }
  titleEl.textContent = p.title; titleEl.className = p.ref ? 'mono' : '';
  bodyEl.textContent = '';
  if (p.ref) bodyEl.append(el('div', 'hfam', p.group + ' · plot reference'));
  for (const b of p.blocks) { const e = block(b, p); if (e) bodyEl.append(e); }
  bodyEl.append(host.h('button', { class: 'btn hback', type: 'button', text: 'All help topics', onclick: () => { stack = [null]; render(); } }));
  bodyEl.scrollTop = 0;
}
function render() {
  const id = stack[stack.length - 1];
  if (titleEl) titleEl.className = '';
  if (id) renderPage(id); else renderIndex();
  bodyEl.scrollTop = 0;
}
function go(id) { stack.push(id); render(); }
function back() { if (stack.length > 1) { stack.pop(); render(); } else HV.close(); }

HV.open = function (id) {
  if (!root) {
    titleEl = host.h('h1', { text: 'Help' }); bodyEl = el('div', 'hbody');
    root = el('div', 'helpv',
      host.h('header', { class: 'bar' },
        host.h('button', { class: 'ibtn', type: 'button', 'aria-label': 'Back', onclick: back }, host.svg('<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>')),
        titleEl, el('span', 'grow'),
        host.h('button', { class: 'ibtn', type: 'button', 'aria-label': 'Close help', onclick: () => HV.close() }, host.svg('<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>'))),
      bodyEl);
    document.getElementById('app').append(root);
    host.pushView('help'); stack = [null];
  }
  if (id && MM_DOCS.find(id)) { const pg = MM_DOCS.find(id); if (stack[stack.length - 1] !== pg.id) stack.push(pg.id); }
  render();
};
HV.close = function (fromPop) {
  if (!root) return;
  root.remove(); root = null; bodyEl = titleEl = null; stack = [];
  if (!fromPop) host.popView('help');
};
})();
