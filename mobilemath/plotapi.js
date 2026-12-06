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
      for (const q of s.series) n += q.pts ? q.pts.length / 2 : q.rects ? q.rects.length / 4 : q.z ? q.z.length : q.vec ? q.vec.length / 4 : 0;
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
    if (r.parameters && !r.scope) r.scope = plain(r.parameters);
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

  /* ---------- 2D fields: contour / density / region / vector / stream ---------- */
  const CMAPS = { viridis: 1, magma: 1, coolwarm: 1, gray: 1, rainbow: 1 };
  const CMAP_ALIAS = { temperature: 'coolwarm', temperaturemap: 'coolwarm', thermometercolors: 'coolwarm', grayscale: 'gray', greylevel: 'gray', sunset: 'magma', sunsetcolors: 'magma', rainbowcolors: 'rainbow', turbo: 'rainbow' };
  function cmapName(o, dflt) {
    let c = o.colorFunction != null ? o.colorFunction : o.cmap; if (c === false) return null;
    c = String(c == null ? dflt : c).toLowerCase(); c = CMAP_ALIAS[c] || c; return CMAPS[c] ? c : dflt;
  }
  function args2D(args, name) {
    let i = 1, x0, x1, y0, y1; const rx = plain(args[1]), ry = plain(args[2]);
    if (Array.isArray(rx) && rx.length === 2 && Array.isArray(ry) && ry.length === 2) { [x0, x1] = rx.map(num); [y0, y1] = ry.map(num); i = 3; }
    else { x0 = num(args[1]); x1 = num(args[2]); y0 = num(args[3]); y1 = num(args[4]); i = 5; }
    if (![x0, x1, y0, y1].every(Number.isFinite) || x0 === x1 || y0 === y1) throw new TypeError(name + ': give ranges like [x0, x1], [y0, y1]');
    if (x0 > x1) [x0, x1] = [x1, x0]; if (y0 > y1) [y0, y1] = [y1, y0];
    return { ext: [x0, x1, y0, y1], opts: args[i] };
  }
  function mkEval2(f, extra, name) {
    if (typeof f === 'function') return { call: (x, y) => num(f(x, y)), err: () => null };
    let code; if (typeof f === 'string') code = M.compile(f); else if (f && f.isNode) code = f.compile();
    else throw new TypeError(name + ': expected an expression in x and y, or a function (x, y) => …');
    const scope = Object.assign({}, extra); let err = null;
    return { call: (x, y) => { scope.x = x; scope.y = y; try { return num(code.evaluate(scope)); } catch (e) { if (!err) err = e; return NaN; } }, err: () => err };
  }
  function mkField(f, extra, name) {
    f = plain(f);
    if (typeof f === 'function') return Object.assign((x, y) => { const r = plain(f(x, y)); return [num(r[0]), num(r[1])]; }, { err: () => null });
    if (Array.isArray(f) && f.length === 2) {
      const a = mkEval2(f[0], extra, name), b = mkEval2(f[1], extra, name);
      return Object.assign((x, y) => [a.call(x, y), b.call(x, y)], { err: () => a.err() || b.err() });
    }
    throw new TypeError(name + ': give [fx, fy] expressions, or a function (x, y) => [fx, fy]');
  }
  function gridSize(o, dflt) { const p = plain(o.plotPoints); if (Array.isArray(p)) return [Math.max(2, Math.min(500, p[0] | 0)), Math.max(2, Math.min(500, p[1] | 0))]; const n = typeof p === 'number' ? Math.max(2, Math.min(500, p | 0)) : dflt; return [n, n]; }
  function sampleGrid(ev, ext, nx, ny) {
    const z = new Float64Array(nx * ny); let ok = 0;
    for (let j = 0; j < ny; j++) { const y = ext[2] + (ext[3] - ext[2]) * j / (ny - 1);
      for (let i = 0; i < nx; i++) { const v = ev.call(ext[0] + (ext[1] - ext[0]) * i / (nx - 1), y); z[j * nx + i] = Number.isFinite(v) ? v : NaN; if (z[j * nx + i] === z[j * nx + i]) ok++; } }
    if (!ok && ev.err && ev.err()) throw ev.err();
    return z;
  }
  function zExtent(z, o) {
    const cr = plain(o.colorRange);
    if (Array.isArray(cr) && cr.length === 2 && cr.every(v => Number.isFinite(num(v)))) return [num(cr[0]), num(cr[1])];
    let lo = Infinity, hi = -Infinity; for (const v of z) if (v === v) { if (v < lo) lo = v; if (v > hi) hi = v; }
    if (!Number.isFinite(lo)) return [0, 1]; if (lo === hi) return [lo - 0.5, hi + 0.5]; return [lo, hi];
  }
  function levelsFor(o, lo, hi) {
    const c = plain(o.contours);
    if (Array.isArray(c)) return c.map(num).filter(Number.isFinite).sort((a, b) => a - b);
    const n = typeof c === 'number' ? Math.max(1, Math.min(60, c | 0)) : 10, out = [];
    for (let k = 1; k <= n; k++) out.push(lo + (hi - lo) * k / (n + 1)); return out;
  }
  function contourSegs(z, nx, ny, ext, lv) {
    const out = [], dx = (ext[1] - ext[0]) / (nx - 1), dy = (ext[3] - ext[2]) / (ny - 1);
    const at = (za, zb, p0, p1) => p0 + (p1 - p0) * ((lv - za) / (zb - za));
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const a = z[j * nx + i], b = z[j * nx + i + 1], c = z[(j + 1) * nx + i + 1], d = z[(j + 1) * nx + i];
      if (a !== a || b !== b || c !== c || d !== d) continue;
      const idx = (a >= lv ? 1 : 0) | (b >= lv ? 2 : 0) | (c >= lv ? 4 : 0) | (d >= lv ? 8 : 0);
      if (idx === 0 || idx === 15) continue;
      const xl = ext[0] + i * dx, xr = xl + dx, yb = ext[2] + j * dy, yt = yb + dy;
      const E = [() => [at(a, b, xl, xr), yb], () => [xr, at(b, c, yb, yt)], () => [at(d, c, xl, xr), yt], () => [xl, at(a, d, yb, yt)]];
      const seg = (p, q) => { const u = E[p](), v = E[q](); out.push(u[0], u[1], v[0], v[1]); };
      switch (idx) {
        case 1: case 14: seg(3, 0); break; case 2: case 13: seg(0, 1); break; case 3: case 12: seg(3, 1); break;
        case 4: case 11: seg(1, 2); break; case 6: case 9: seg(0, 2); break; case 7: case 8: seg(3, 2); break;
        case 5: if ((a + b + c + d) / 4 >= lv) { seg(0, 1); seg(2, 3); } else { seg(3, 0); seg(1, 2); } break;
        case 10: if ((a + b + c + d) / 4 >= lv) { seg(3, 0); seg(1, 2); } else { seg(0, 1); seg(2, 3); } break;
      }
    }
    return new Float64Array(out);
  }
  const LINE_ON = { viridis: 'rgba(255,255,255,0.45)', magma: 'rgba(255,255,255,0.45)', coolwarm: 'rgba(0,0,0,0.35)', gray: 'rgba(255,60,60,0.8)', rainbow: 'rgba(0,0,0,0.35)' };
  function fieldScene(fn, series, o, ext, d) {
    return { v: 1, fn, title: o.plotLabel != null ? String(o.plotLabel) : (o.title != null ? String(o.title) : null),
      axesLabel: Array.isArray(o.axesLabel) ? o.axesLabel.map(x => (x == null ? null : String(x))) : [o.xLabel != null ? String(o.xLabel) : null, o.yLabel != null ? String(o.yLabel) : null],
      legends: d.legends || null, grid: o.gridLines === true, equal: !!d.equal || str(o.aspectRatio) === 'equal', aspect: typeof o.aspectRatio === 'number' ? o.aspectRatio : null,
      xLog: false, yLog: false, view: { x0: ext[0], x1: ext[1], y0: ext[2], y1: ext[3] }, xTicks: null, series,
      colorbar: o.plotLegends === false ? null : (d.colorbar || null) };
  }
  function gridSeries(z, nx, ny, ext, zr, cm, extra) { return Object.assign({ name: null, mode: 'grid', nx, ny, ext, z, zmin: zr[0], zmax: zr[1], cmap: cm }, extra); }
  function contourFamily(fn, filled) {
    return function (f, ...rest) {
      const { ext, opts } = args2D([f, ...rest], fn), o = normOpts(opts), [nx, ny] = gridSize(o, 100);
      const ev = mkEval2(f, o.scope, fn), z = sampleGrid(ev, ext, nx, ny);
      return contourOut(fn, z, nx, ny, ext, o, filled);
    };
  }
  function contourOut(fn, z, nx, ny, ext, o, wantFill) {
    const zr = zExtent(z, o), cm = cmapName(o, 'viridis'), lv = levelsFor(o, zr[0], zr[1]);
    const shade = o.contourShading != null ? !!o.contourShading : wantFill;
    const series = [];
    if (shade) series.push(gridSeries(z, nx, ny, ext, zr, cm || 'viridis', wantFill ? { bands: lv } : {}));
    if (wantFill ? o.contourLines !== false : true) {
      const levels = lv.map(v => ({ v, segs: contourSegs(z, nx, ny, ext, v) })).filter(l => l.segs.length);
      series.push({ name: null, mode: 'contours', levels, cmap: shade ? null : (cm || 'viridis'), zmin: zr[0], zmax: zr[1], color: shade ? LINE_ON[cm || 'viridis'] : null, width: shade ? 1 : 1.6 });
    }
    return emit(fieldScene(fn, series, o, ext, { equal: o.aspectRatio == null, colorbar: cm ? { cmap: cm, zmin: zr[0], zmax: zr[1] } : null }), o);
  }
  function densityFamily(fn) {
    return function (f, ...rest) {
      const { ext, opts } = args2D([f, ...rest], fn), o = normOpts(opts), [nx, ny] = gridSize(o, 120);
      const z = sampleGrid(mkEval2(f, o.scope, fn), ext, nx, ny), zr = zExtent(z, o), cm = cmapName(o, 'viridis') || 'viridis';
      const series = [gridSeries(z, nx, ny, ext, zr, cm, {})];
      return emit(fieldScene(fn, series, o, ext, { equal: o.aspectRatio == null, colorbar: { cmap: cm, zmin: zr[0], zmax: zr[1] } }), o);
    };
  }
  function regionPlot(f, ...rest) {
    const { ext, opts } = args2D([f, ...rest], 'regionPlot'), o = normOpts(opts), [nx, ny] = gridSize(o, 160);
    const conds = Array.isArray(plain(f)) ? plain(f) : [f], sty = styleList(o.plotStyle), series = [];
    conds.forEach((c, i) => {
      const ev = mkEval2(c, o.scope, 'regionPlot'), z = sampleGrid(ev, ext, nx, ny), col = colorOf(sty, i);
      const lab = typeof c === 'string' ? c : null;
      series.push(gridSeries(z, nx, ny, ext, [0, 1], null, { region: true, color: col.color, auto: col.auto, name: lab }));
      series.push({ name: null, mode: 'contours', levels: [{ v: 0.5, segs: contourSegs(z, nx, ny, ext, 0.5) }], cmap: null, color: col.color, width: 2, auto: col.auto, follow: i * 2 });
    });
    const sc = fieldScene('regionPlot', series, o, ext, { equal: true, legends: conds.length > 1 && o.plotLegends !== false ? true : null });
    if (sc.legends) series.forEach(q => { if (q.mode === 'grid' && q.name == null) q.name = 'Region'; else if (q.mode === 'contours') q.name = null; });
    return emit(sc, o);
  }
  function vectorSeries(F, ext, o, nx, ny) {
    const vec = []; let maxMag = 0;
    const dx = (ext[1] - ext[0]) / nx, dy = (ext[3] - ext[2]) / ny;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const x = ext[0] + dx * (i + 0.5), y = ext[2] + dy * (j + 0.5), v = F(x, y);
      if (!Number.isFinite(v[0]) || !Number.isFinite(v[1])) continue;
      vec.push(x, y, v[0], v[1]); maxMag = Math.max(maxMag, Math.hypot(v[0], v[1]));
    }
    return { vec: new Float64Array(vec), maxMag, cell: [dx, dy] };
  }
  function vectorOut(fn, F, ext, o, nx, ny) {
    const vs = vectorSeries(F, ext, o, nx, ny), cm = cmapName(o, 'viridis'), sty = styleList(o.plotStyle), c = colorOf(sty, 0);
    const series = [{ name: null, mode: 'vectors', vec: vs.vec, maxMag: vs.maxMag, cell: vs.cell, cmap: cm, color: c.color, auto: c.auto }];
    return emit(fieldScene(fn, series, o, ext, { equal: true, colorbar: cm && vs.maxMag > 0 ? { cmap: cm, zmin: 0, zmax: vs.maxMag } : null }), o);
  }
  function vecCounts(o) { const p = plain(o.vectorPoints); if (Array.isArray(p)) return [p[0] | 0 || 14, p[1] | 0 || 14]; const n = typeof p === 'number' ? p | 0 : 14; return [Math.max(2, Math.min(60, n)), Math.max(2, Math.min(60, n))]; }
  function vectorPlot(f, ...rest) {
    const { ext, opts } = args2D([f, ...rest], 'vectorPlot'), o = normOpts(opts), F = mkField(f, o.scope, 'vectorPlot'), [nx, ny] = vecCounts(o);
    return vectorOut('vectorPlot', F, ext, o, nx, ny);
  }
  function streamLines(F, ext, o) {
    const [x0, x1, y0, y1] = ext, W = x1 - x0, H = y1 - y0, ns = typeof o.streamPoints === 'number' ? Math.max(3, Math.min(40, o.streamPoints | 0)) : 14, N = 48;
    const occ = new Int32Array(N * N), cellOf = (x, y) => { const i = Math.floor((x - x0) / W * N), j = Math.floor((y - y0) / H * N); return i < 0 || j < 0 || i >= N || j >= N ? -1 : j * N + i; };
    const ds = Math.min(W, H) / N * 0.8;
    const dir = (x, y) => { const v = F(x, y), m = Math.hypot(v[0], v[1]); return m > 1e-12 && Number.isFinite(m) ? [v[0] / m, v[1] / m] : null; };
    function trace(sx, sy, sign, id) {
      const out = []; let x = sx, y = sy;
      for (let k = 0; k < 600; k++) {
        const k1 = dir(x, y); if (!k1) break; const h = sign * ds;
        const k2 = dir(x + h / 2 * k1[0], y + h / 2 * k1[1]); if (!k2) break;
        const k3 = dir(x + h / 2 * k2[0], y + h / 2 * k2[1]); if (!k3) break;
        const k4 = dir(x + h * k3[0], y + h * k3[1]); if (!k4) break;
        x += h * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]) / 6; y += h * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]) / 6;
        if (x < x0 || x > x1 || y < y0 || y > y1) break;
        const ci = cellOf(x, y); if (ci < 0) break; if (occ[ci] && occ[ci] !== id && k > 1) break;
        occ[ci] = id; out.push(x, y);
      }
      return out;
    }
    const pts = [], arrows = []; let id = 0;
    for (let j = 0; j < ns; j++) for (let i = 0; i < ns; i++) {
      const sx = x0 + W * (i + 0.5) / ns, sy = y0 + H * (j + 0.5) / ns, ci = cellOf(sx, sy); if (occ[ci]) continue;
      id++; occ[ci] = id; const fw = trace(sx, sy, 1, id), bw = trace(sx, sy, -1, id), line = [];
      for (let k = bw.length - 2; k >= 0; k -= 2) line.push(bw[k], bw[k + 1]); line.push(sx, sy); for (const v of fw) line.push(v);
      if (line.length < 8) continue;
      const m = (line.length / 4 | 0) * 2, d = dir(line[m], line[m + 1]);
      if (d) arrows.push(line[m], line[m + 1], d[0], d[1]);
      for (const v of line) pts.push(v); pts.push(NaN, NaN);
    }
    return { pts: new Float64Array(pts), arrows: new Float64Array(arrows) };
  }
  function streamOut(fn, F, ext, o) {
    const sl = streamLines(F, ext, o), sty = styleList(o.plotStyle), c = colorOf(sty, 0);
    const series = [{ name: null, mode: 'line', pts: sl.pts, sorted: false, color: c.color, auto: c.auto, width: 1.6, fill: null },
                    { name: null, mode: 'vectors', vec: sl.arrows, fixed: 10, maxMag: 1, cell: [1, 1], cmap: null, color: c.color, auto: c.auto }];
    return emit(fieldScene(fn, series, o, ext, { equal: true }), o);
  }
  function streamPlot(f, ...rest) {
    const { ext, opts } = args2D([f, ...rest], 'streamPlot'), o = normOpts(opts), F = mkField(f, o.scope, 'streamPlot');
    return streamOut('streamPlot', F, ext, o);
  }
  /* ---- list versions: data on a grid (rows = y upward, columns = x, like Wolfram) ---- */
  function gridFromList(data, o, fname, vec) {
    data = plain(data);
    if (!Array.isArray(data) || !data.length) throw new TypeError(fname + ': expected a 2D array of values');
    const rows = data.map(r => plain(r));
    const fmt0 = str(o.dataFormat);
    const isTriple = !vec && fmt0 !== 'grid' && (fmt0 === 'points' || rows.every(r => Array.isArray(r) && r.length === 3 && !isSeq(plain(r[0]))));
    if (isTriple) return gridFromTriples(rows, o, fname);
    if (!rows.every(Array.isArray)) throw new TypeError(fname + ': expected an array of rows');
    const ny = rows.length, nx = Math.max(...rows.map(r => r.length));
    if (nx < 2 || ny < 2) throw new TypeError(fname + ': need at least a 2 × 2 array');
    const dr = plain(o.dataRange); let ext = [1, nx, 1, ny];
    if (Array.isArray(dr) && dr.length === 2) { const a = plain(dr[0]), b = plain(dr[1]); ext = [num(a[0]), num(a[1]), num(b[0]), num(b[1])]; }
    if (vec) { const fx = new Float64Array(nx * ny).fill(NaN), fy = new Float64Array(nx * ny).fill(NaN);
      rows.forEach((r, j) => r.forEach((c, i) => { c = plain(c); fx[j * nx + i] = num(c[0]); fy[j * nx + i] = num(c[1]); })); return { nx, ny, ext, fx, fy }; }
    const z = new Float64Array(nx * ny).fill(NaN);
    rows.forEach((r, j) => r.forEach((c, i) => { const v = num(plain(c)); z[j * nx + i] = Number.isFinite(v) ? v : NaN; }));
    return { nx, ny, ext, z };
  }
  function gridFromTriples(rows, o, fname) {
    const P = rows.map(r => [num(r[0]), num(r[1]), num(r[2])]).filter(p => p.every(Number.isFinite));
    if (P.length < 4) throw new TypeError(fname + ': need at least 4 {x, y, z} points');
    const xs = [...new Set(P.map(p => p[0]))].sort((a, b) => a - b), ys = [...new Set(P.map(p => p[1]))].sort((a, b) => a - b);
    const ext = [xs[0], xs[xs.length - 1], ys[0], ys[ys.length - 1]];
    if (xs.length * ys.length === P.length && xs.length > 1 && ys.length > 1) {
      const nx = xs.length, ny = ys.length, z = new Float64Array(nx * ny).fill(NaN), xi = new Map(xs.map((v, i) => [v, i])), yi = new Map(ys.map((v, i) => [v, i]));
      for (const p of P) z[yi.get(p[1]) * nx + xi.get(p[0])] = p[2];
      return { nx, ny, ext: xs.length > 1 && ys.length > 1 ? ext : ext, z, irregular: xs.some((v, i) => i && Math.abs((v - xs[i - 1]) - (xs[1] - xs[0])) > 1e-9 * Math.abs(ext[1] - ext[0])) ? { xs, ys } : null };
    }
    if (P.length > 5000) throw new Error(fname + ': scattered data limited to 5000 points');
    const nx = 80, ny = 80, z = new Float64Array(nx * ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const x = ext[0] + (ext[1] - ext[0]) * i / (nx - 1), y = ext[2] + (ext[3] - ext[2]) * j / (ny - 1); let sw = 0, sv = 0, hit = null;
      for (const p of P) { const d = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (d < 1e-18) { hit = p[2]; break; } const w = 1 / d; sw += w; sv += w * p[2]; }
      z[j * nx + i] = hit != null ? hit : sv / sw;
    }
    return { nx, ny, ext, z };
  }
  function resampleIrregular(g) {                      // non-uniform x/y spacing -> uniform grid for drawing
    if (!g.irregular) return g;
    const { xs, ys } = g.irregular, nx = Math.min(200, xs.length * 3), ny = Math.min(200, ys.length * 3), z = new Float64Array(nx * ny);
    const idxOf = (arr, v) => { let lo = 0, hi = arr.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (arr[m] <= v) lo = m; else hi = m; } return lo; };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const x = g.ext[0] + (g.ext[1] - g.ext[0]) * i / (nx - 1), y = g.ext[2] + (g.ext[3] - g.ext[2]) * j / (ny - 1);
      const a = idxOf(xs, x), b = idxOf(ys, y), tx = (x - xs[a]) / ((xs[a + 1] - xs[a]) || 1), ty = (y - ys[b]) / ((ys[b + 1] - ys[b]) || 1), W = g.nx;
      const v00 = g.z[b * W + a], v10 = g.z[b * W + a + 1], v01 = g.z[(b + 1) * W + a], v11 = g.z[(b + 1) * W + a + 1];
      z[j * nx + i] = (v00 * (1 - tx) + v10 * tx) * (1 - ty) + (v01 * (1 - tx) + v11 * tx) * ty;
    }
    return { nx, ny, ext: g.ext, z };
  }
  function listContour(fn, filled) { return function (data, opts) { const o = normOpts(opts), g = resampleIrregular(gridFromList(data, o, fn)); return contourOut(fn, g.z, g.nx, g.ny, g.ext, o, filled); }; }
  function listDensity(data, opts) {
    const o = normOpts(opts), g = resampleIrregular(gridFromList(data, o, 'listDensityPlot')), zr = zExtent(g.z, o), cm = cmapName(o, 'viridis') || 'viridis';
    return emit(fieldScene('listDensityPlot', [gridSeries(g.z, g.nx, g.ny, g.ext, zr, cm, {})], o, g.ext, { equal: o.aspectRatio == null, colorbar: { cmap: cm, zmin: zr[0], zmax: zr[1] } }), o);
  }
  function listVectorPlot(data, opts) {
    const o = normOpts(opts); let d = plain(data);
    if (Array.isArray(d) && d.length && d.every(e => { e = plain(e); return Array.isArray(e) && e.length === 2 && Array.isArray(plain(e[0])) && plain(e[0]).length === 2; })) {   // [[x,y],[dx,dy]] pairs
      const vec = []; let maxMag = 0, x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (const e0 of d) { const e = plain(e0), p = plain(e[0]).map(num), v = plain(e[1]).map(num); if (![...p, ...v].every(Number.isFinite)) continue; vec.push(p[0], p[1], v[0], v[1]); maxMag = Math.max(maxMag, Math.hypot(v[0], v[1])); x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
      const n = Math.sqrt(vec.length / 4), cx = (x1 - x0) / Math.max(1, n - 1) || 1, cy = (y1 - y0) / Math.max(1, n - 1) || 1, cm = cmapName(o, 'viridis'), c = colorOf(styleList(o.plotStyle), 0);
      const ext = [x0 - cx / 2, x1 + cx / 2, y0 - cy / 2, y1 + cy / 2];
      return emit(fieldScene('listVectorPlot', [{ name: null, mode: 'vectors', vec: new Float64Array(vec), maxMag, cell: [cx, cy], cmap: cm, color: c.color, auto: c.auto }], o, ext, { equal: true, colorbar: cm && maxMag > 0 ? { cmap: cm, zmin: 0, zmax: maxMag } : null }), o);
    }
    const g = gridFromList(d, o, 'listVectorPlot', true), vec = []; let maxMag = 0;
    const cx = (g.ext[1] - g.ext[0]) / (g.nx - 1), cy = (g.ext[3] - g.ext[2]) / (g.ny - 1);
    for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) { const dx = g.fx[j * g.nx + i], dy = g.fy[j * g.nx + i]; if (!Number.isFinite(dx) || !Number.isFinite(dy)) continue; vec.push(g.ext[0] + cx * i, g.ext[2] + cy * j, dx, dy); maxMag = Math.max(maxMag, Math.hypot(dx, dy)); }
    const cm = cmapName(o, 'viridis'), c = colorOf(styleList(o.plotStyle), 0), ext = [g.ext[0] - cx / 2, g.ext[1] + cx / 2, g.ext[2] - cy / 2, g.ext[3] + cy / 2];
    return emit(fieldScene('listVectorPlot', [{ name: null, mode: 'vectors', vec: new Float64Array(vec), maxMag, cell: [cx, cy], cmap: cm, color: c.color, auto: c.auto }], o, ext, { equal: true, colorbar: cm && maxMag > 0 ? { cmap: cm, zmin: 0, zmax: maxMag } : null }), o);
  }
  function listStreamPlot(data, opts) {
    const o = normOpts(opts), g = gridFromList(data, o, 'listStreamPlot', true), { nx, ny, ext, fx, fy } = g;
    const F = (x, y) => {
      const u = (x - ext[0]) / (ext[1] - ext[0]) * (nx - 1), v = (y - ext[2]) / (ext[3] - ext[2]) * (ny - 1);
      if (u < 0 || v < 0 || u > nx - 1 || v > ny - 1) return [NaN, NaN];
      const i = Math.min(nx - 2, Math.floor(u)), j = Math.min(ny - 2, Math.floor(v)), tx = u - i, ty = v - j, at = (a, ii, jj) => a[jj * nx + ii];
      const bil = a => (at(a, i, j) * (1 - tx) + at(a, i + 1, j) * tx) * (1 - ty) + (at(a, i, j + 1) * (1 - tx) + at(a, i + 1, j + 1) * tx) * ty;
      return [bil(fx), bil(fy)];
    };
    return streamOut('listStreamPlot', F, ext, o);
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
    contourPlot: contourFamily('contourPlot', true), densityPlot: densityFamily('densityPlot'), regionPlot, vectorPlot, streamPlot,
    listContourPlot: listContour('listContourPlot', true), listDensityPlot: listDensity, listVectorPlot, listStreamPlot,
  };
  // errors point to the documentation
  for (const k of Object.keys(api)) {
    const f = api[k];
    api[k] = function (...a) {
      try { return f.apply(this, a); }
      catch (e) { if (e && typeof e.message === 'string' && !e.__mm) { e.message += '  (see help("' + k + '"))'; e.__mm = 1; } throw e; }
    };
  }
  // Wolfram-style capitalised aliases (Plot, ListPlot, Histogram, Show …) cost nothing
  for (const k of Object.keys(api)) api[k[0].toUpperCase() + k.slice(1)] = api[k];
  api.Plot3D = api.ListPlot3D = () => { throw new Error('3D plots are not available yet'); };
  return api;
};
