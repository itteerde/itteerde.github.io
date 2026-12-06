'use strict';
/* MobileMath plotting API (runs inside the worker).
   Builds plain "scene" objects (typed arrays + settings); the page draws them. */
self.makePlotAPI = function (M, host) {
  const PALETTE = ['#4da3ff', '#ff9a4d', '#5fd38d', '#e86bd0', '#f2d14b', '#9b8cff', '#3fd0d4', '#ff6b7a'];
  const TWO_PI = Math.PI * 2;
  let pidSeq = 0;

  class Plot {
    constructor(scene) { this.scene = scene; this.pid = null; }
    toString() {
      const s = this.scene; let n = 0;
      for (const q of s.series) n += q.pts ? q.pts.length / 2 : q.rects.length / 4;
      return '‹' + s.fn + ': ' + s.series.length + (s.series.length === 1 ? ' series, ' : ' series, ') + n + ' points · see Plots tab›';
    }
  }

  /* ---------- value helpers ---------- */
  const plain = v => (v && v.isMatrix ? v.toArray() : v);
  function num(v) {
    if (typeof v === 'number') return v;
    if (v == null) return NaN;
    if (typeof v === 'bigint') return Number(v);
    if (typeof v === 'boolean') return v ? 1 : 0;
    if (typeof v === 'string') return v.trim() === '' ? NaN : Number(v);
    if (typeof v === 'object') {
      if (v.isComplex) return v.im === 0 ? v.re : NaN;
      if (v.units) return Number(v.value);
      try { return Number(v.valueOf()); } catch (_) { return NaN; }
    }
    return NaN;
  }
  const isSeq = v => Array.isArray(v) || (v && v.isMatrix === true);
  const isOptObj = o => o != null && typeof o === 'object' && !isSeq(o) && !o.isBigNumber && !o.isComplex && !o.isFraction && !o.units && !(o instanceof Plot) && Object.getPrototypeOf(o) === Object.prototype;
  const lower1 = k => k[0].toLowerCase() + k.slice(1);
  function normOpts(o) {
    const r = {}; if (!isOptObj(o)) return r;
    for (const k of Object.keys(o)) r[lower1(k)] = plain(o[k]);
    return r;
  }
  const str = v => (typeof v === 'string' ? v.toLowerCase() : v);

  /* ---------- data -> datasets ---------- */
  function finishPts(list) {            // list of [x,y] numbers -> Float64Array + sorted flag
    const n = list.length, pts = new Float64Array(2 * n); let sorted = true, last = -Infinity;
    for (let i = 0; i < n; i++) {
      const x = list[i][0], y = list[i][1];
      pts[2 * i] = Number.isFinite(x) ? x : NaN; pts[2 * i + 1] = Number.isFinite(y) ? y : NaN;
      if (Number.isFinite(x)) { if (x < last) sorted = false; last = x; } 
    }
    return { pts, sorted };
  }
  function isPair(e) { e = plain(e); return Array.isArray(e) && e.length === 2 && !isSeq(plain(e[0])) && !isSeq(plain(e[1])); }
  function oneDataset(arr, fname) {
    arr = plain(arr);
    if (!Array.isArray(arr)) throw new TypeError(fname + ': expected an array of numbers or [x, y] pairs');
    if (arr.length && arr.every(isPair)) return finishPts(arr.map(e => { e = plain(e); return [num(e[0]), num(e[1])]; }));
    const flat = arr.map(e => num(plain(e)));
    return finishPts(flat.map((y, i) => [i + 1, y]));
  }
  function toDatasets(data, ys, fname) {
    if (ys !== undefined && isSeq(ys)) {                    // listPlot(xs, ys)
      const xs = plain(data), yy = plain(ys);
      if (!Array.isArray(xs) || !Array.isArray(yy)) throw new TypeError(fname + ': xs and ys must be arrays');
      const n = Math.min(xs.length, yy.length), list = [];
      for (let i = 0; i < n; i++) list.push([num(xs[i]), num(yy[i])]);
      return [finishPts(list)];
    }
    data = plain(data);
    if (data && typeof data === 'object' && !Array.isArray(data) && isOptObj(data)) {   // { name: data, ... }
      return Object.keys(data).map(k => Object.assign({ name: k }, oneDataset(data[k], fname)));
    }
    if (!Array.isArray(data)) throw new TypeError(fname + ': expected an array, a matrix, or an object of named arrays');
    if (!data.length) return [finishPts([])];
    if (data.every(isPair)) return [oneDataset(data, fname)];
    if (data.every(e => isSeq(plain(e)))) return data.map(e => oneDataset(e, fname));   // several datasets
    return [oneDataset(data, fname)];
  }

  /* ---------- ranges ---------- */
  function quant(sorted, q) { const i = (sorted.length - 1) * q, lo = Math.floor(i), hi = Math.ceil(i); return sorted[lo] + (sorted[hi] - sorted[lo]) * (i - lo); }
  function robust(vals, factor) {
    const v = vals.filter(Number.isFinite).sort((a, b) => a - b);
    if (!v.length) return [0, 1];
    let lo = v[0], hi = v[v.length - 1];
    if (v.length > 12) {
      const q1 = quant(v, 0.02), q9 = quant(v, 0.98), span = q9 - q1;
      if (span > 0 && hi - lo > factor * span) { lo = Math.max(lo, q1 - 0.15 * span); hi = Math.min(hi, q9 + 0.15 * span); }
      else if (span === 0 && hi - lo > 0) { /* nearly constant with spikes: keep all */ }
    }
    return [lo, hi];
  }
  function madRange(initial, all, k) {      // central range from uniform samples, clipped to the data
    const f = initial.filter(Number.isFinite).sort((a, b) => a - b), g = all.filter(Number.isFinite);
    if (!g.length) return [0, 1];
    let lo = Math.min(...g), hi = Math.max(...g);
    if (f.length > 12) {
      const m = quant(f, 0.5), mad = quant(f.map(v => Math.abs(v - m)).sort((a, b) => a - b), 0.5) * 1.4826;
      if (mad > 0) { lo = Math.max(lo, m - k * mad); hi = Math.min(hi, m + k * mad); }
    }
    return [lo, hi];
  }
  function pad(lo, hi, f) {
    if (!(hi > lo)) { const c = Math.abs(lo) || 1; return [lo - 0.5 * c, hi + 0.5 * c]; }
    const d = (hi - lo) * f; return [lo - d, hi + d];
  }
  const tf = (v, log) => (log ? (v > 0 ? Math.log10(v) : NaN) : v);
  function collect(series, axis, log) {      // all transformed values on one axis
    const out = [];
    for (const s of series) {
      if (s.pts) for (let i = axis; i < s.pts.length; i += 2) out.push(tf(s.pts[i], log));
      else for (let i = 0; i < s.rects.length; i += 4) { const a = axis ? 2 : 0; out.push(tf(s.rects[i + a], log), tf(s.rects[i + a + 1], log)); }
    }
    return out;
  }
  function parseRange(r) {            // -> {x:[lo,hi]|null, y:[lo,hi]|null, all:bool}
    const out = { x: null, y: null, all: false };
    r = plain(r);
    if (r == null || str(r) === 'automatic') return out;
    if (str(r) === 'all') { out.all = true; return out; }
    if (Array.isArray(r) && r.length === 2) {
      const a = plain(r[0]), b = plain(r[1]);
      if (Array.isArray(a) || Array.isArray(b)) {
        const rx = Array.isArray(a) ? a.map(num) : null, ry = Array.isArray(b) ? b.map(num) : null;
        if (rx && rx.every(Number.isFinite)) out.x = rx; if (ry && ry.every(Number.isFinite)) out.y = ry;
      } else { const lo = num(a), hi = num(b); if (Number.isFinite(lo) && Number.isFinite(hi)) out.y = [lo, hi]; }
    }
    return out;
  }

  /* ---------- scene assembly ---------- */
  function styleList(v, n) { v = plain(v); if (v == null) return []; return Array.isArray(v) && typeof v[0] !== 'number' ? v : [v]; }
  function colorOf(sty, i) {
    const s = sty[i % (sty.length || 1)];
    if (typeof s === 'string') return { color: s, auto: false };
    if (s && typeof s === 'object' && s.color) return { color: String(s.color), auto: false, size: s.size, width: s.width };
    return { color: PALETTE[i % PALETTE.length], auto: true };
  }
  function buildScene(fn, series, o, d) {
    const xLog = (o.xScale || d.xScale) === 'log', yLog = (o.yScale || d.yScale) === 'log';
    const sty = styleList(o.plotStyle);
    series.forEach((s, i) => {
      const c = colorOf(sty, i); s.color = c.color; s.auto = c.auto; s.idx = i;
      if (c.size) s.size = c.size; if (c.width) s.width = c.width;
    });
    const legendNames = Array.isArray(o.plotLegends) ? o.plotLegends.map(String) : null;
    let legends = null;
    if (legendNames) { series.forEach((s, i) => { if (legendNames[i] != null) s.name = legendNames[i]; }); legends = true; }
    else if (o.plotLegends === true || str(o.plotLegends) === 'expressions' || (o.plotLegends == null && series.length > 1 && series.some(s => s.name))) legends = true;
    if (legends) series.forEach((s, i) => { if (s.name == null) s.name = 'Series ' + (i + 1); });

    const pr = parseRange(o.plotRange);
    const xs = collect(series, 0, xLog), ys = collect(series, 1, yLog);
    let xr, yr;
    const exact = d.exactX;
    if (pr.x) xr = pr.x.map(v => tf(v, xLog));
    else if (exact) xr = exact.map(v => tf(v, xLog));
    else { const r = pr.all ? [Math.min(...xs.filter(Number.isFinite)), Math.max(...xs.filter(Number.isFinite))] : robust(xs, 25); xr = pad(r[0], r[1], 0.03); if (!Number.isFinite(xr[0])) xr = [0, 1]; }
    if (pr.y) yr = pr.y.map(v => tf(v, yLog));
    else {
      let r = pr.all ? (() => { const f = ys.filter(Number.isFinite); return f.length ? [Math.min(...f), Math.max(...f)] : [0, 1]; })() : (d.yBase || robust(ys, d.robustFactor || 25));
      if (d.includeZero || (o.filling != null && o.filling !== false && !yLog)) { r = [Math.min(r[0], 0), Math.max(r[1], 0)]; }
      const nonNeg = r[0] >= 0;
      yr = pad(r[0], r[1], d.padY == null ? 0.05 : d.padY);
      if (d.includeZero && nonNeg && !yLog) yr[0] = 0;
    }
    const scene = {
      v: 1, fn, title: o.plotLabel != null ? String(o.plotLabel) : (o.title != null ? String(o.title) : null),
      axesLabel: Array.isArray(o.axesLabel) ? o.axesLabel.map(x => (x == null ? null : String(x))) : [o.xLabel != null ? String(o.xLabel) : null, o.yLabel != null ? String(o.yLabel) : null],
      legends: legends ? true : null, grid: o.gridLines === false || o.gridLines === 'none' ? false : true,
      equal: !!d.equal || str(o.aspectRatio) === 'equal',
      aspect: typeof o.aspectRatio === 'number' ? o.aspectRatio : null,
      xLog, yLog, view: { x0: xr[0], x1: xr[1], y0: yr[0], y1: yr[1] }, xTicks: d.xTicks || null, series,
    };
    return scene;
  }
  function emit(scene, o) {
    const p = new Plot(scene);
    if (!(o && o.display === false)) { p.pid = ++pidSeq; host.emit(p.pid, scene); }
    return p;
  }
  function mkSeries(ds, o, mode, extra) {
    return Object.assign({ name: ds.name || null, pts: ds.pts, sorted: ds.sorted, mode,
      fill: o.filling != null && o.filling !== false && str(o.filling) !== 'none' ? (typeof o.filling === 'number' ? o.filling : String(str(o.filling))) : null,
      size: o.pointSize, width: o.lineWidth, markers: !!o.plotMarkers }, extra || {});
  }

  /* ---------- list plots ---------- */
  function listFamily(fn, defaults) {
    return function (data, a, b) {
      let ys, opts;
      if (isOptObj(a)) opts = a; else { ys = a; opts = b; }
      const o = normOpts(opts), datasets = toDatasets(data, ys, fn);
      const joined = o.joined != null ? !!o.joined : defaults.joined;
      const mode = defaults.step ? 'step' : (joined ? (o.plotMarkers ? 'both' : 'line') : 'points');
      const series = datasets.map(ds => mkSeries(ds, o, mode));
      let sc;
      if (defaults.polar) {
        for (const s of series) {
          const p = s.pts, n = p.length / 2, q = new Float64Array(p.length);
          for (let i = 0; i < n; i++) {
            let th = p[2 * i], r = p[2 * i + 1];
            if (!datasetsHavePairs(data)) th = (TWO_PI * i) / n;
            q[2 * i] = r * Math.cos(th); q[2 * i + 1] = r * Math.sin(th);
          }
          s.pts = q; s.sorted = false;
        }
      }
      sc = buildScene(fn, series, o, { xScale: defaults.xScale, yScale: defaults.yScale, equal: defaults.polar });
      return emit(sc, o);
    };
  }
  function datasetsHavePairs(data) { data = plain(data); return Array.isArray(data) && data.length && data.every(isPair); }

  /* ---------- function sampling ---------- */
  function mkEval(f, vars, scopeExtra, name) {
    if (typeof f === 'function') return { call: x => num(f(x)), label: f.name || null };
    let code, label;
    if (typeof f === 'string') { code = M.compile(f); label = f; }
    else if (f && f.isNode) { code = f.compile(); label = f.toString(); }
    else throw new TypeError(name + ': expected an expression string or a function');
    const scope = Object.assign({}, scopeExtra);
    let firstErr = null;
    return { call: x => { for (const v of vars) scope[v] = x; try { return num(code.evaluate(scope)); } catch (e) { if (!firstErr) firstErr = e; return NaN; } },
             label, err: () => firstErr };
  }
  function argsRange(args, name) {          // (f, [a,b], opts) | (f, a, b, opts) | (f, 'x', a, b, opts)
    let variable = null, a, b, opts, i = 1;
    if (typeof args[i] === 'string') { variable = args[i]; i++; }
    const r = plain(args[i]);
    if (Array.isArray(r) && r.length === 2) { a = num(r[0]); b = num(r[1]); i++; }
    else { a = num(args[i]); b = num(args[i + 1]); i += 2; }
    opts = args[i];
    if (!Number.isFinite(a) || !Number.isFinite(b) || a === b) throw new TypeError(name + ': give a range like [a, b]');
    if (a > b) { const t = a; a = b; b = t; }
    return { variable, a, b, opts };
  }
  function adaptive(g, a, b, logX) {
    const N0 = 120, MAXD = 9, MAXP = 6000, tolF = 0.0012;
    const xs0 = [], ys0 = [];
    const map = u => (logX ? Math.pow(10, Math.log10(a) + (Math.log10(b) - Math.log10(a)) * u) : a + (b - a) * u);
    for (let i = 0; i <= N0; i++) {
      let u = i / N0; if (i > 0 && i < N0) u += 0.12 * Math.sin(12.9898 * i) / N0;
      const x = map(u); xs0.push(x); ys0.push(g(x));
    }
    const r0 = robust(ys0, 8), span = Math.max(r0[1] - r0[0], 1e-300);
    const X = [xs0[0]], Y = [ys0[0]];
    const fin = Number.isFinite;
    let count = N0;
    function rec(xa, ya, xb, yb, d) {
      if (d >= MAXD || count > MAXP) return;
      const xm = logX ? Math.sqrt(xa * xb) : (xa + xb) / 2, ym = g(xm); count++;
      const fa = fin(ya), fb = fin(yb), fm = fin(ym);
      let split;
      if (fa && fb && fm) split = Math.abs(ym - (ya + yb) / 2) > tolF * span || (Math.abs(yb - ya) > 0.25 * span && d < 6);
      else split = (fa || fb || fm) && d < MAXD;
      if (!split) return;
      rec(xa, ya, xm, ym, d + 1); X.push(xm); Y.push(ym); rec(xm, ym, xb, yb, d + 1);
    }
    for (let i = 1; i <= N0; i++) {
      rec(xs0[i - 1], ys0[i - 1], xs0[i], ys0[i], 0);
      X.push(xs0[i]); Y.push(ys0[i]);
    }
    // break lines at poles / jumps
    const fy = Y.filter(fin), rr = robust(fy, 6), vspan = Math.max(rr[1] - rr[0], 1e-300);
    const px = [], py = []; let broke = 0;
    for (let i = 0; i < X.length; i++) {
      if (i > 0 && fin(Y[i]) && fin(Y[i - 1])) {
        const dy = Math.abs(Y[i] - Y[i - 1]), dx = Math.abs(X[i] - X[i - 1]);
        if (dy > 0.35 * vspan && dx < (b - a) / N0 / 40 && (Y[i] * Y[i - 1] < 0 || dy > 0.6 * vspan)) { px.push(NaN); py.push(NaN); broke++; }
      }
      px.push(X[i]); py.push(fin(Y[i]) ? Y[i] : NaN);
    }
    return { x: px, y: py, y0: ys0, broke };
  }
  function toPts(x, y) { const n = x.length, p = new Float64Array(2 * n); for (let i = 0; i < n; i++) { p[2 * i] = x[i]; p[2 * i + 1] = y[i]; } return p; }
  function functionFamily(fn, defaults) {
    return function plotFn(f, ...rest) {
      const { variable, a, b, opts } = argsRange([f, ...rest], fn);
      const o = normOpts(opts), fs = Array.isArray(plain(f)) ? plain(f) : [f];
      const vars = variable ? [variable] : ['x'];
      const sc = o.parameters && typeof o.parameters === 'object' ? plain(o.parameters) : o.scope;
      const series = [], init0 = [], all0 = []; let err = null, lab = [], broke = 0;
      for (const fx of fs) {
        const ev = mkEval(fx, vars, sc, fn), g = x => ev.call(x);
        const r = adaptive(g, defaults.logX ? Math.max(a, 1e-300) : a, b, defaults.logX);
        if (ev.err && ev.err() && r.y.every(v => Number.isNaN(v))) { err = ev.err(); }
        series.push(mkSeries({ pts: toPts(r.x, r.y), sorted: true, name: ev.label }, o, 'line')); lab.push(ev.label);
        broke += r.broke; init0.push(...r.y0.map(v => tf(v, defaults.logY))); all0.push(...r.y.map(v => tf(v, defaults.logY)));
      }
      if (err) throw err;
      const scene = buildScene(fn, series, o, { xScale: defaults.logX ? 'log' : 'linear', yScale: defaults.logY ? 'log' : 'linear', exactX: [a, b], yBase: broke ? madRange(init0, all0, 6) : null, padY: 0.04 });
      return emit(scene, o);
    };
  }
  function parametric(fn, polar) {
    return function (spec, ...rest) {
      const { variable, a, b, opts } = argsRange([spec, ...rest], fn);
      const o = normOpts(opts), vars = variable ? [variable] : (polar ? ['t', 'theta'] : ['t']);
      let curves, c = plain(spec);
      if (polar) curves = Array.isArray(c) ? c.map(plain) : [c];
      else if (typeof c === 'function') curves = [c];
      else if (Array.isArray(c) && c.length === 2 && !isSeq(plain(c[0]))) curves = [c];      // [xExpr, yExpr]
      else if (Array.isArray(c)) curves = c.map(plain);                                         // several curves
      else throw new TypeError(fn + ': expected [xExpr, yExpr] or a function t => [x, y]');
      const N = 1200, series = [];
      for (const c of curves) {
        const pts = new Float64Array(2 * (N + 1));
        let g;
        if (polar) { const ev = mkEval(c, vars, o.scope, fn); g = t => { const r = ev.call(t); return [r * Math.cos(t), r * Math.sin(t)]; }; }
        else {
          const cc = plain(c);
          if (typeof cc === 'function') g = t => { const v = cc(t); const p = plain(v); return [num(p[0]), num(p[1])]; };
          else { const ex = mkEval(cc[0], vars, o.scope, fn), ey = mkEval(cc[1], vars, o.scope, fn); g = t => [ex.call(t), ey.call(t)]; }
        }
        for (let i = 0; i <= N; i++) { const t = a + (b - a) * i / N, p = g(t); pts[2 * i] = Number.isFinite(p[0]) ? p[0] : NaN; pts[2 * i + 1] = Number.isFinite(p[1]) ? p[1] : NaN; }
        series.push(mkSeries({ pts, sorted: false }, o, 'line'));
      }
      return emit(buildScene(fn, series, o, { equal: true, padY: 0.06 }), o);
    };
  }

  /* ---------- histogram / bar chart ---------- */
  function histogram(data, opts) {
    const o = normOpts(opts), sets = [];
    let d = plain(data);
    if (d && isOptObj(d)) Object.keys(d).forEach(k => sets.push({ name: k, v: plain(d[k]).map(num).filter(Number.isFinite) }));
    else if (Array.isArray(d) && d.length && d.every(e => isSeq(plain(e)))) d.forEach((e, i) => sets.push({ name: null, v: plain(e).map(num).filter(Number.isFinite) }));
    else if (Array.isArray(d)) sets.push({ name: null, v: d.map(num).filter(Number.isFinite) });
    else throw new TypeError('histogram: expected an array of numbers');
    const all = [].concat(...sets.map(s => s.v)); if (!all.length) throw new Error('histogram: no data');
    let lo = Math.min(...all), hi = Math.max(...all);
    let edges, bins = o.bins;
    if (Array.isArray(bins)) edges = bins.map(num).sort((p, q) => p - q);
    else {
      let k;
      if (typeof bins === 'number') k = Math.max(1, Math.round(bins));
      else if (typeof o.binWidth === 'number') k = Math.max(1, Math.ceil((hi - lo) / o.binWidth));
      else {
        const s = all.slice().sort((p, q) => p - q), iqr = quant(s, 0.75) - quant(s, 0.25);
        const w = iqr > 0 ? 2 * iqr / Math.cbrt(all.length) : 0;
        k = w > 0 ? Math.ceil((hi - lo) / w) : Math.ceil(Math.log2(all.length) + 1);
        k = Math.max(5, Math.min(60, k));
      }
      if (hi === lo) { lo -= 0.5; hi += 0.5; }
      const w = typeof o.binWidth === 'number' ? o.binWidth : (hi - lo) / k;
      edges = []; for (let i = 0; i <= k; i++) edges.push(lo + i * w);
    }
    const type = str(o.type || o.histogramScale || 'count');
    const series = sets.map((s, si) => {
      const counts = new Array(edges.length - 1).fill(0);
      for (const v of s.v) {
        let j = -1; for (let i = 0; i < edges.length - 1; i++) { if (v >= edges[i] && (v < edges[i + 1] || (i === edges.length - 2 && v <= edges[i + 1]))) { j = i; break; } }
        if (j >= 0) counts[j]++;
      }
      const rects = new Float64Array(4 * counts.length);
      counts.forEach((c, i) => {
        const w = edges[i + 1] - edges[i]; let h = c;
        if (type === 'probability') h = c / s.v.length; else if (type === 'pdf') h = c / (s.v.length * w);
        rects.set([edges[i], edges[i + 1], 0, h], 4 * i);
      });
      return { name: s.name, rects, mode: 'bars', alpha: sets.length > 1 ? 0.55 : 0.85 };
    });
    return emit(buildScene('histogram', series, o, { includeZero: true, exactX: null, padY: 0.04, robustFactor: 1e9 }), o);
  }
  function barChart(data, opts) {
    const o = normOpts(opts); let d = plain(data), groups = [];
    if (d && isOptObj(d)) groups = Object.keys(d).map(k => ({ name: k, v: plain(d[k]).map(num) }));
    else if (Array.isArray(d) && d.length && d.every(e => isSeq(plain(e)))) groups = d.map((e, i) => ({ name: null, v: plain(e).map(num) }));
    else if (Array.isArray(d)) groups = [{ name: null, v: d.map(num) }];
    else throw new TypeError('barChart: expected an array of numbers');
    const n = Math.max(...groups.map(g => g.v.length)), k = groups.length, bw = 0.8 / k;
    const series = groups.map((g, gi) => {
      const rects = new Float64Array(4 * g.v.length);
      g.v.forEach((v, i) => { const x0 = i + 1 - 0.4 + gi * bw; rects.set([x0, x0 + bw * 0.94, 0, Number.isFinite(v) ? v : 0], 4 * i); });
      return { name: g.name, rects, mode: 'bars', alpha: 0.9 };
    });
    const labels = Array.isArray(o.labels) ? o.labels : (Array.isArray(o.chartLabels) ? o.chartLabels : null);
    const xTicks = []; for (let i = 0; i < n; i++) xTicks.push({ v: i + 1, l: labels && labels[i] != null ? String(labels[i]) : String(i + 1) });
    const sc = buildScene('barChart', series, o, { includeZero: true, exactX: [0.4, n + 0.6], xTicks, padY: 0.05, robustFactor: 1e9 });
    sc.grid = o.gridLines === true; return emit(sc, o);
  }

  /* ---------- show: overlay several plots ---------- */
  function show(...args) {
    let o = {}; if (args.length && isOptObj(args[args.length - 1])) o = normOpts(args.pop());
    const plots = args.flat().filter(p => p instanceof Plot);
    if (!plots.length) throw new TypeError('show: pass plots returned by listPlot, plot, histogram …');
    const sc0 = plots[0].scene;
    const series = []; let v = null;
    for (const p of plots) {
      const s = p.scene;
      if (s.xLog !== sc0.xLog || s.yLog !== sc0.yLog) throw new Error('show: plots must use the same axis scales');
      for (const q of s.series) series.push(Object.assign({}, q));
      v = v ? { x0: Math.min(v.x0, s.view.x0), x1: Math.max(v.x1, s.view.x1), y0: Math.min(v.y0, s.view.y0), y1: Math.max(v.y1, s.view.y1) } : Object.assign({}, s.view);
    }
    series.forEach((q, i) => { if (q.auto) q.color = PALETTE[i % PALETTE.length]; });
    const scene = Object.assign({}, sc0, { fn: 'show', series, view: v, xTicks: sc0.xTicks || (plots.find(p => p.scene.xTicks) || { scene: {} }).scene.xTicks || null });
    scene.equal = plots.some(p => p.scene.equal);
    if (o.title != null || o.plotLabel != null) scene.title = String(o.plotLabel != null ? o.plotLabel : o.title);
    if (Array.isArray(o.axesLabel)) scene.axesLabel = o.axesLabel.map(x => (x == null ? null : String(x)));
    if (o.gridLines === false) scene.grid = false;
    if (o.plotLegends === true || Array.isArray(o.plotLegends)) {
      scene.legends = true;
      series.forEach((q, i) => { q.name = Array.isArray(o.plotLegends) && o.plotLegends[i] != null ? String(o.plotLegends[i]) : (q.name != null ? q.name : 'Series ' + (i + 1)); });
    } else if (series.filter(q => q.name).length >= 2) { scene.legends = true; series.forEach((q, i) => { if (q.name == null) q.name = 'Series ' + (i + 1); }); }
    const pr = parseRange(o.plotRange);
    if (pr.x) { scene.view.x0 = tf(pr.x[0], scene.xLog); scene.view.x1 = tf(pr.x[1], scene.xLog); }
    if (pr.y) { scene.view.y0 = tf(pr.y[0], scene.yLog); scene.view.y1 = tf(pr.y[1], scene.yLog); }
    const gone = plots.map(p => p.pid).filter(x => x != null); if (gone.length) host.unplot(gone);
    return emit(scene, o);
  }

  /* ---------- the public API ---------- */
  const api = {
    listPlot: listFamily('listPlot', { joined: false }),
    listLinePlot: listFamily('listLinePlot', { joined: true }),
    listStepPlot: listFamily('listStepPlot', { joined: true, step: true }),
    listLogPlot: listFamily('listLogPlot', { joined: false, yScale: 'log' }),
    listLogLogPlot: listFamily('listLogLogPlot', { joined: false, xScale: 'log', yScale: 'log' }),
    listLogLinearPlot: listFamily('listLogLinearPlot', { joined: false, xScale: 'log' }),
    listPolarPlot: listFamily('listPolarPlot', { joined: false, polar: true }),
    plot: functionFamily('plot', {}),
    logPlot: functionFamily('logPlot', { logY: true }),
    logLinearPlot: functionFamily('logLinearPlot', { logX: true }),
    logLogPlot: functionFamily('logLogPlot', { logX: true, logY: true }),
    parametricPlot: parametric('parametricPlot', false),
    polarPlot: parametric('polarPlot', true),
    histogram, barChart, show,
  };
  // Wolfram-style capitalised aliases (Plot, ListPlot, Histogram, Show …) cost nothing
  for (const k of Object.keys(api)) api[k[0].toUpperCase() + k.slice(1)] = api[k];
  api.Plot3D = api.ListPlot3D = () => { throw new Error('3D plots are not available yet'); };
  return api;
};
