/* MobileMath plot renderer + Plots tab + fullscreen viewer (main thread). */
(() => {
'use strict';
const PV = window.PlotView = {};
let host = null;

/* ---------------------------------------------------------------
   drawing
   --------------------------------------------------------------- */
function theme() {
  const cs = getComputedStyle(document.documentElement), g = n => cs.getPropertyValue(n).trim();
  return { fg: g('--fg'), dim: g('--dim'), line: g('--line'), bg: g('--bg'), panel: g('--panel'), panel2: g('--panel2') };
}
function prep(scene) {          // cache transformed (log) copies of the data
  const key = (scene.xLog ? 'x' : '') + (scene.yLog ? 'y' : '');
  if (scene._key === key) return;
  scene._key = key;
  scene._tp = scene.series.map(s => {
    const src = s.pts || s.rects; if (!src) return null;
    const out = new Float64Array(src.length);
    if (s.pts) for (let i = 0; i < src.length; i += 2) { out[i] = scene.xLog ? (src[i] > 0 ? Math.log10(src[i]) : NaN) : src[i]; out[i + 1] = scene.yLog ? (src[i + 1] > 0 ? Math.log10(src[i + 1]) : NaN) : src[i + 1]; }
    else for (let i = 0; i < src.length; i += 4) {
      const f = (v, lg) => (lg ? (v > 0 ? Math.log10(v) : NaN) : v);
      out[i] = f(src[i], scene.xLog); out[i + 1] = f(src[i + 1], scene.xLog); out[i + 2] = scene.yLog ? NaN : src[i + 2]; out[i + 3] = f(src[i + 3], scene.yLog);
    }
    return out;
  });
}
const STOPS = {
  viridis: ['#440154', '#46327e', '#365c8d', '#277f8e', '#1fa187', '#4ac16d', '#9fda3a', '#fde725'],
  magma: ['#000004', '#2c115f', '#721f81', '#b63679', '#f1605d', '#feb078', '#fcfdbf'],
  coolwarm: ['#3b4cc0', '#7b9ff9', '#c0d4f5', '#f2f2f2', '#f4c5ad', '#ee8468', '#b40426'],
  gray: ['#101010', '#f0f0f0'],
  rainbow: ['#30123b', '#4662d7', '#36aaf9', '#1ae4b6', '#72fe5e', '#c7ef34', '#faba39', '#f66b19', '#ca2a04', '#7a0403'],
};
const LUTS = {};
function lut(name) {
  if (LUTS[name]) return LUTS[name];
  const st = (STOPS[name] || STOPS.viridis).map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))), out = new Uint8ClampedArray(256 * 3);
  for (let k = 0; k < 256; k++) {
    const u = k / 255 * (st.length - 1), i = Math.min(st.length - 2, Math.floor(u)), f = u - i;
    for (let c = 0; c < 3; c++) out[3 * k + c] = st[i][c] + (st[i + 1][c] - st[i][c]) * f;
  }
  return (LUTS[name] = out);
}
const cmapCss = (name, t) => { const L = lut(name), k = Math.max(0, Math.min(255, Math.round(t * 255))) * 3; return 'rgb(' + L[k] + ',' + L[k + 1] + ',' + L[k + 2] + ')'; };
let _tmp = null;
function toRGB(css) {
  _tmp = _tmp || document.createElement('canvas').getContext('2d'); _tmp.fillStyle = '#000'; _tmp.fillStyle = css;
  const v = _tmp.fillStyle;
  if (v[0] === '#') return [1, 3, 5].map(i => parseInt(v.slice(i, i + 2), 16));
  const m = v.match(/[\d.]+/g) || [0, 0, 0]; return [+m[0], +m[1], +m[2]];
}
let OFF = null;
function niceTicks(lo, hi, target) {
  const span = hi - lo; if (!(span > 0)) return { ticks: [lo], step: 1 };
  const raw = span / Math.max(2, target), p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p;
  const step = (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * p, ticks = [];
  for (let v = Math.ceil(lo / step - 1e-9) * step, n = 0; v <= hi + step * 1e-9 && n < 200; v += step, n++) ticks.push(Math.abs(v) < step * 1e-9 ? 0 : +v.toPrecision(12));
  return { ticks, step };
}
function fmtTick(v, step) {
  if (v === 0) return '0';
  const a = Math.abs(v);
  if (a >= 1e6 || a < 1e-4) return v.toExponential(1).replace('e+', 'e').replace('.0e', 'e');
  return v.toFixed(Math.min(10, Math.max(0, -Math.floor(Math.log10(step) + 1e-9))));
}
function logLabel(k) { return k >= -3 && k <= 4 ? String(Number('1e' + k)) : '1e' + k; }
function axisTicks(lo, hi, px, log, custom, perPx) {
  if (custom) return { major: custom.filter(t => t.v >= lo && t.v <= hi).map(t => ({ v: t.v, l: t.l })), minor: [] };
  if (log) {
    const major = [], minor = [], stepE = Math.max(1, Math.ceil((hi - lo) / Math.max(2, px / perPx)));
    for (let k = Math.ceil(lo - 1e-9); k <= hi + 1e-9; k += stepE) major.push({ v: k, l: logLabel(k) });
    if (stepE === 1 && hi - lo <= 4) for (let k = Math.floor(lo) - 1; k <= Math.ceil(hi); k++) for (let m = 2; m <= 9; m++) { const v = k + Math.log10(m); if (v > lo && v < hi) minor.push({ v }); }
    return { major, minor };
  }
  const { ticks, step } = niceTicks(lo, hi, px / perPx);
  return { major: ticks.map(v => ({ v, l: fmtTick(v, step) })), minor: [] };
}
const clampPx = p => (p > 1e6 ? 1e6 : p < -1e6 ? -1e6 : p);

/* draw(canvas, scene, state) -> { eff, rect }.  state: { view, trace, bg, interactive } */
function draw(canvas, scene, st) {
  prep(scene);
  const dpr = canvas._dpr || 1, W = canvas._w, H = canvas._h, ctx = canvas.getContext('2d'), th = theme();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = st.bg || th.panel; ctx.fillRect(0, 0, W, H);
  ctx.textBaseline = 'alphabetic';
  const small = W < 420, fs = small ? 11 : 12;
  let top = 8;
  if (scene.title) { ctx.font = '600 ' + (small ? 13 : 14) + 'px system-ui,sans-serif'; ctx.fillStyle = th.fg; ctx.textAlign = 'center'; ctx.fillText(fit(ctx, scene.title, W - 20), W / 2, top + 13); top += 24; }
  // legend rows
  const leg = [];
  if (scene.legends) {
    ctx.font = fs + 'px system-ui,sans-serif';
    let x = 12, row = 0; const items = [];
    scene.series.forEach(s => {
      if (s.name == null) return;
      const label = fit(ctx, String(s.name), W - 50), w = 22 + ctx.measureText(label).width;
      if (x + w > W - 8 && x > 12) { x = 12; row++; }
      items.push({ x, row, label, color: s.color }); x += w + 8;
    });
    const rows = items.length ? items[items.length - 1].row + 1 : 0;
    for (const it of items) leg.push(it);
    top += rows * 17 + (rows ? 2 : 0); leg.rows = rows; leg.y0 = top - rows * 17 - (rows ? 2 : 0);
  }
  const bottom = (scene.axesLabel && scene.axesLabel[0] ? 36 : 22) + 4;
  let view = Object.assign({}, st.view || scene.view);
  // y ticks first (they decide the left margin)
  const hEst = H - top - bottom;
  const yt = axisTicks(view.y0, view.y1, hEst, scene.yLog, null, 38);
  ctx.font = fs + 'px system-ui,sans-serif';
  let lw = 0; for (const t of yt.major) lw = Math.max(lw, ctx.measureText(t.l).width);
  const cbW = scene.colorbar ? (small ? 50 : 58) : 0;
  const L = Math.max(30, Math.ceil(lw) + 12 + (scene.axesLabel && scene.axesLabel[1] ? 16 : 0)), R = W - 12 - cbW, T = top + 2, B = H - bottom;
  if (R - L < 40 || B - T < 40) return { eff: view, rect: { L, T, R, B } };
  if (scene.equal) {
    const w = R - L, h = B - T, k = Math.max((view.x1 - view.x0) / w, (view.y1 - view.y0) / h);
    const cx = (view.x0 + view.x1) / 2, cy = (view.y0 + view.y1) / 2;
    view = { x0: cx - k * w / 2, x1: cx + k * w / 2, y0: cy - k * h / 2, y1: cy + k * h / 2 };
  }
  const kx = (R - L) / (view.x1 - view.x0), ky = (B - T) / (view.y1 - view.y0);
  const X = v => L + (v - view.x0) * kx, Y = v => B - (v - view.y0) * ky;
  const xt = axisTicks(view.x0, view.x1, R - L, scene.xLog, scene.xTicks, small ? 58 : 70);
  const yt2 = axisTicks(view.y0, view.y1, B - T, scene.yLog, null, 38);
  // grid
  ctx.lineWidth = 1;
  if (scene.grid) {
    ctx.strokeStyle = th.line; ctx.globalAlpha = 0.55; ctx.beginPath();
    for (const t of xt.major) { const x = Math.round(X(t.v)) + 0.5; ctx.moveTo(x, T); ctx.lineTo(x, B); }
    for (const t of yt2.major) { const y = Math.round(Y(t.v)) + 0.5; ctx.moveTo(L, y); ctx.lineTo(R, y); }
    ctx.stroke(); ctx.globalAlpha = 0.25; ctx.beginPath();
    for (const t of xt.minor) { const x = Math.round(X(t.v)) + 0.5; ctx.moveTo(x, T); ctx.lineTo(x, B); }
    for (const t of yt2.minor) { const y = Math.round(Y(t.v)) + 0.5; ctx.moveTo(L, y); ctx.lineTo(R, y); }
    ctx.stroke(); ctx.globalAlpha = 1;
  }
  // zero axes
  ctx.strokeStyle = th.dim; ctx.globalAlpha = 0.7; ctx.beginPath();
  if (!scene.xLog && 0 > view.x0 && 0 < view.x1) { const x = Math.round(X(0)) + 0.5; ctx.moveTo(x, T); ctx.lineTo(x, B); }
  if (!scene.yLog && 0 > view.y0 && 0 < view.y1) { const y = Math.round(Y(0)) + 0.5; ctx.moveTo(L, y); ctx.lineTo(R, y); }
  ctx.stroke(); ctx.globalAlpha = 1;
  // series (clipped)
  ctx.save(); ctx.beginPath(); ctx.rect(L, T, R - L, B - T); ctx.clip();
  scene.series.forEach((s, i) => drawSeries(ctx, scene, s, scene._tp[i], view, { L, T, R, B, X, Y, kx, ky }));
  ctx.restore();
  // frame + tick labels
  ctx.strokeStyle = th.dim; ctx.lineWidth = 1; ctx.strokeRect(L + 0.5, T + 0.5, R - L - 1, B - T - 1);
  ctx.fillStyle = th.dim; ctx.font = fs + 'px system-ui,sans-serif'; ctx.textAlign = 'center';
  ctx.beginPath();
  let lastEnd = -1e9;
  for (const t of xt.major) {
    const x = X(t.v); ctx.moveTo(Math.round(x) + 0.5, B); ctx.lineTo(Math.round(x) + 0.5, B + 4);
    const w = ctx.measureText(t.l).width;
    if (x - w / 2 > lastEnd + 6) { ctx.fillText(t.l, x, B + 16); lastEnd = x + w / 2; }
  }
  ctx.textAlign = 'right';
  for (const t of yt2.major) { const y = Y(t.v); ctx.moveTo(L - 4, Math.round(y) + 0.5); ctx.lineTo(L, Math.round(y) + 0.5); ctx.fillText(t.l, L - 7, y + 4); }
  ctx.stroke();
  if (scene.axesLabel) {
    ctx.fillStyle = th.fg; ctx.font = (fs + 1) + 'px system-ui,sans-serif'; ctx.textAlign = 'center';
    if (scene.axesLabel[0]) ctx.fillText(fit(ctx, scene.axesLabel[0], R - L), (L + R) / 2, H - 6);
    if (scene.axesLabel[1]) { ctx.save(); ctx.translate(12, (T + B) / 2); ctx.rotate(-Math.PI / 2); ctx.fillText(fit(ctx, scene.axesLabel[1], B - T), 0, 0); ctx.restore(); }
  }
  if (scene.colorbar) {
    const cb = scene.colorbar, bx = R + 10, bw = 12, lu = lut(cb.cmap);
    for (let y = 0; y < B - T; y++) { const k = Math.round((1 - y / (B - T - 1)) * 255) * 3; ctx.fillStyle = 'rgb(' + lu[k] + ',' + lu[k + 1] + ',' + lu[k + 2] + ')'; ctx.fillRect(bx, T + y, bw, 1.5); }
    ctx.strokeStyle = th.dim; ctx.strokeRect(bx + 0.5, T + 0.5, bw - 1, B - T - 1);
    const ct = niceTicks(cb.zmin, cb.zmax, (B - T) / 38); ctx.fillStyle = th.dim; ctx.font = (fs - 1) + 'px system-ui,sans-serif'; ctx.textAlign = 'left';
    for (const v of ct.ticks) { const y = T + (B - T) * (1 - (v - cb.zmin) / ((cb.zmax - cb.zmin) || 1)); ctx.fillText(fmtTick(v, ct.step), bx + bw + 4, y + 4); }
  }
  // legend
  ctx.font = fs + 'px system-ui,sans-serif'; ctx.textAlign = 'left';
  for (const it of leg) {
    const y = leg.y0 + it.row * 17 + 10;
    ctx.fillStyle = it.color; ctx.fillRect(it.x, y - 8, 12, 4 + 4); ctx.fillStyle = th.fg; ctx.fillText(it.label, it.x + 17, y);
  }
  // trace marker
  if (st.trace) drawTrace(ctx, scene, st.trace, { L, T, R, B, X, Y }, th, small);
  return { eff: view, rect: { L, T, R, B }, X, Y };
}
function fit(ctx, text, maxW) {
  if (ctx.measureText(text).width <= maxW) return text;
  while (text.length > 1 && ctx.measureText(text + '…').width > maxW) text = text.slice(0, -1);
  return text + '…';
}
function drawGrid(ctx, s, view, g) {
  const { L, T, R, B, X, Y, kx, ky } = g, e = s.ext;
  const ax = X(e[0]), bx = X(e[1]), ay = Y(e[3]), by = Y(e[2]);
  const dx0 = Math.max(L, Math.min(ax, bx)), dx1 = Math.min(R, Math.max(ax, bx)), dy0 = Math.max(T, Math.min(ay, by)), dy1 = Math.min(B, Math.max(ay, by));
  if (dx1 - dx0 < 1 || dy1 - dy0 < 1) return;
  const sc = Math.min(1.5, ctx.canvas._dpr || 1), w = Math.max(1, Math.round((dx1 - dx0) * sc)), h = Math.max(1, Math.round((dy1 - dy0) * sc));
  OFF = OFF || document.createElement('canvas'); OFF.width = w; OFF.height = h;
  const octx = OFF.getContext('2d'), img = octx.createImageData(w, h), data = img.data;
  const nx = s.nx, ny = s.ny, z = s.z, sx = (nx - 1) / (e[1] - e[0]), sy = (ny - 1) / (e[3] - e[2]);
  const lu = s.cmap ? lut(s.cmap) : null, bands = s.bands, nb = bands ? bands.length : 0, zr = (s.zmax - s.zmin) || 1;
  const rgb = s.region ? toRGB(s.color) : null;
  for (let py = 0; py < h; py++) {
    const yy = dy0 + (py + 0.5) / sc, y = view.y0 + (B - yy) / ky, v = (y - e[2]) * sy;
    if (v < 0 || v > ny - 1) continue;
    const j = Math.min(ny - 2, Math.floor(v)), fy = v - j;
    for (let px = 0; px < w; px++) {
      const xx = dx0 + (px + 0.5) / sc, x = view.x0 + (xx - L) / kx, u = (x - e[0]) * sx;
      if (u < 0 || u > nx - 1) continue;
      const i = Math.min(nx - 2, Math.floor(u)), fx = u - i, k = j * nx + i;
      const a = z[k], b = z[k + 1], c = z[k + nx], d = z[k + nx + 1];
      if (a !== a || b !== b || c !== c || d !== d) continue;
      const val = (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy, o = 4 * (py * w + px);
      if (rgb) { if (val >= 0.5) { data[o] = rgb[0]; data[o + 1] = rgb[1]; data[o + 2] = rgb[2]; data[o + 3] = 120; } continue; }
      let t;
      if (nb) { let q = 0; while (q < nb && bands[q] <= val) q++; t = nb ? q / nb : 0; } else t = (val - s.zmin) / zr;
      const ci = (t <= 0 ? 0 : t >= 1 ? 255 : Math.round(t * 255)) * 3;
      data[o] = lu[ci]; data[o + 1] = lu[ci + 1]; data[o + 2] = lu[ci + 2]; data[o + 3] = 255;
    }
  }
  octx.putImageData(img, 0, 0);
  ctx.imageSmoothingEnabled = true; ctx.drawImage(OFF, 0, 0, w, h, dx0, dy0, dx1 - dx0, dy1 - dy0);
}
function drawContours(ctx, s, g) {
  const { X, Y } = g; ctx.lineWidth = s.width || 1.2; ctx.lineCap = 'round';
  for (const l of s.levels) {
    ctx.strokeStyle = s.color || cmapCss(s.cmap || 'viridis', (l.v - s.zmin) / ((s.zmax - s.zmin) || 1));
    ctx.beginPath(); const q = l.segs;
    for (let i = 0; i < q.length; i += 4) { ctx.moveTo(X(q[i]), Y(q[i + 1])); ctx.lineTo(X(q[i + 2]), Y(q[i + 3])); }
    ctx.stroke();
  }
}
function drawVectors(ctx, s, g) {
  const { X, Y, kx, ky } = g, v = s.vec, lu = s.cmap ? lut(s.cmap) : null;
  const cellPx = Math.min(Math.abs(s.cell[0] * kx), Math.abs(s.cell[1] * ky)) * 0.9, mm = s.maxMag || 1;
  ctx.lineWidth = 1.5; ctx.lineCap = 'round';
  for (let i = 0; i < v.length; i += 4) {
    const dx = v[i + 2], dy = v[i + 3], mag = Math.hypot(dx, dy); if (!(mag > 0)) continue;
    let ux = dx * kx, uy = -dy * ky; const pm = Math.hypot(ux, uy) || 1; ux /= pm; uy /= pm;
    const len = Math.max(3, s.fixed ? s.fixed : (mag / mm) * cellPx), cx = X(v[i]), cy = Y(v[i + 1]);
    const sx = cx - ux * len / 2, sy = cy - uy * len / 2, ex = cx + ux * len / 2, ey = cy + uy * len / 2;
    if (lu) { const k = Math.round(Math.min(1, mag / mm) * 255) * 3; ctx.strokeStyle = ctx.fillStyle = 'rgb(' + lu[k] + ',' + lu[k + 1] + ',' + lu[k + 2] + ')'; } else { ctx.strokeStyle = ctx.fillStyle = s.color; }
    const hd = Math.min(7, len * 0.42 + 1.5);
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex - ux * hd * 0.5, ey - uy * hd * 0.5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex - ux * hd - uy * hd * 0.45, ey - uy * hd + ux * hd * 0.45); ctx.lineTo(ex - ux * hd + uy * hd * 0.45, ey - uy * hd - ux * hd * 0.45); ctx.closePath(); ctx.fill();
  }
}
function drawSeries(ctx, scene, s, tp, view, g) {
  if (s.mode === 'grid') return drawGrid(ctx, s, view, g);
  if (s.mode === 'contours') return drawContours(ctx, s, g);
  if (s.mode === 'vectors') return drawVectors(ctx, s, g);
  const { L, T, R, B, X, Y, kx } = g, col = s.color;
  ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (s.mode === 'bars') {
    ctx.globalAlpha = s.alpha || 0.85;
    for (let i = 0; i < tp.length; i += 4) {
      const x0 = tp[i], x1 = tp[i + 1], y0 = tp[i + 2], y1 = tp[i + 3];
      if (!(x0 === x0 && x1 === x1 && y1 === y1)) continue;
      const px0 = X(x0), px1 = X(x1), py0 = Y(y0 === y0 ? y0 : view.y0), py1 = Y(y1);
      ctx.fillRect(Math.min(px0, px1), Math.min(py0, py1), Math.max(1, Math.abs(px1 - px0) - 0.5), Math.abs(py0 - py1));
    }
    ctx.globalAlpha = 1; return;
  }
  const n = tp.length / 2, mode = s.mode, lw = s.width || 2;
  let base = null;
  if (s.fill != null) base = typeof s.fill === 'number' ? s.fill : s.fill === 'bottom' ? view.y0 : s.fill === 'top' ? view.y1 : 0;
  if (base != null && scene.yLog) base = view.y0;
  if (mode === 'line' || mode === 'both') {
    ctx.lineWidth = lw; ctx.beginPath();
    const dense = s.sorted && n > 8000;
    if (dense) {
      let col0 = NaN, first = 0, last = 0, mn = 0, mx = 0, started = false;
      const flush = () => { if (col0 !== col0) return; const pts = [first, mn, mx, last]; for (const y of pts) { if (!started) { ctx.moveTo(col0, y); started = true; } else ctx.lineTo(col0, y); } };
      for (let i = 0; i < n; i++) {
        const x = tp[2 * i], y = tp[2 * i + 1];
        if (x !== x || y !== y) { flush(); col0 = NaN; started = false; continue; }
        const px = Math.floor(X(x)), py = clampPx(Y(y));
        if (px !== col0) { flush(); col0 = px; first = last = mn = mx = py; }
        else { last = py; if (py < mn) mn = py; if (py > mx) mx = py; }
      }
      flush();
    } else {
      let pen = false;
      for (let i = 0; i < n; i++) {
        const x = tp[2 * i], y = tp[2 * i + 1];
        if (x !== x || y !== y) { pen = false; continue; }
        const px = X(x), py = clampPx(Y(y));
        if (!pen) { ctx.moveTo(px, py); pen = true; } else ctx.lineTo(px, py);
      }
    }
    ctx.stroke();
    if (base != null) {                     // area fill, one polygon per continuous run
      ctx.globalAlpha = 0.18; const by = Y(base); let run = [];
      const close = () => { if (run.length > 1) { ctx.beginPath(); ctx.moveTo(run[0][0], by); for (const p of run) ctx.lineTo(p[0], p[1]); ctx.lineTo(run[run.length - 1][0], by); ctx.closePath(); ctx.fill(); } run = []; };
      for (let i = 0; i < n; i++) { const x = tp[2 * i], y = tp[2 * i + 1]; if (x !== x || y !== y) { close(); continue; } run.push([X(x), clampPx(Y(y))]); }
      close(); ctx.globalAlpha = 1;
    }
  } else if (mode === 'step') {
    ctx.lineWidth = lw; ctx.beginPath(); let pen = false, py0 = 0;
    for (let i = 0; i < n; i++) {
      const x = tp[2 * i], y = tp[2 * i + 1];
      if (x !== x || y !== y) { pen = false; continue; }
      const px = X(x), py = clampPx(Y(y));
      if (!pen) { ctx.moveTo(px, py); pen = true; } else { ctx.lineTo(px, py0); ctx.lineTo(px, py); }
      py0 = py;
    }
    ctx.stroke();
  }
  if (mode === 'points' || mode === 'both') {
    if (mode === 'points' && base != null) {            // stems
      ctx.lineWidth = 1.2; ctx.globalAlpha = 0.7; ctx.beginPath(); const by = Y(base);
      for (let i = 0; i < n; i++) { const x = tp[2 * i], y = tp[2 * i + 1]; if (x !== x || y !== y) continue; const px = X(x); ctx.moveTo(px, by); ctx.lineTo(px, clampPx(Y(y))); }
      ctx.stroke(); ctx.globalAlpha = 1;
    }
    const r = (mode === 'both' ? 2.4 : (s.size || 3.2));
    if (n > 40000) {
      for (let i = 0; i < n; i++) { const x = tp[2 * i], y = tp[2 * i + 1]; if (x !== x || y !== y) continue; ctx.fillRect(X(x) - 1, Y(y) - 1, 2, 2); }
    } else {
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const x = tp[2 * i], y = tp[2 * i + 1]; if (x !== x || y !== y) continue;
        const px = X(x), py = Y(y); if (px < L - 6 || px > R + 6 || py < T - 6 || py > B + 6) continue;
        ctx.moveTo(px + r, py); ctx.arc(px, py, r, 0, 6.2832);
      }
      ctx.fill();
    }
  }
}
function fmtVal(v) { if (!Number.isFinite(v)) return String(v); const a = Math.abs(v); return (a !== 0 && (a >= 1e7 || a < 1e-4)) ? v.toExponential(4) : String(+v.toPrecision(7)); }
function drawTrace(ctx, scene, tr, g, th, small) {
  const s = scene.series[tr.si], tp = scene._tp[tr.si]; if (!s) return;
  let x, y, lab;
  if (tr.grid) { x = tr.x; y = tr.y; lab = '(' + fmtVal(x) + ', ' + fmtVal(y) + ')  z = ' + fmtVal(tr.z); }
  else if (tr.vi != null) { x = s.vec[tr.vi]; y = s.vec[tr.vi + 1]; lab = '(' + fmtVal(x) + ', ' + fmtVal(y) + ') → (' + fmtVal(s.vec[tr.vi + 2]) + ', ' + fmtVal(s.vec[tr.vi + 3]) + ')'; }
  else if (s.pts) { x = tp[2 * tr.i]; y = tp[2 * tr.i + 1]; lab = '(' + fmtVal(s.pts[2 * tr.i]) + ', ' + fmtVal(s.pts[2 * tr.i + 1]) + ')'; }
  else { x = (tp[4 * tr.i] + tp[4 * tr.i + 1]) / 2; y = tp[4 * tr.i + 3]; lab = fmtVal(s.rects[4 * tr.i]) + '…' + fmtVal(s.rects[4 * tr.i + 1]) + ': ' + fmtVal(s.rects[4 * tr.i + 3]); }
  const px = g.X(x), py = g.Y(y);
  ctx.strokeStyle = th.fg; ctx.lineWidth = 1; ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.moveTo(px, g.T); ctx.lineTo(px, g.B); ctx.moveTo(g.L, py); ctx.lineTo(g.R, py); ctx.stroke(); ctx.globalAlpha = 1;
  ctx.fillStyle = (tr.grid || tr.vi != null) ? th.fg : s.color; ctx.strokeStyle = th.fg; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(px, py, 5, 0, 6.2832); ctx.fill(); ctx.stroke();
  ctx.font = '600 ' + (small ? 12 : 13) + 'px ui-monospace,Menlo,monospace'; ctx.textAlign = 'left';
  const text = (s.name && !tr.grid && tr.vi == null ? s.name + '  ' : '') + lab, w = ctx.measureText(text).width + 16;
  let bx = px + 12; if (bx + w > g.R) bx = px - 12 - w; if (bx < g.L) bx = g.L + 4;
  let by = py - 34; if (by < g.T) by = py + 12;
  ctx.fillStyle = th.fg; ctx.globalAlpha = 0.94; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(bx, by, w, 24, 6) : ctx.rect(bx, by, w, 24); ctx.fill(); ctx.globalAlpha = 1;
  ctx.fillStyle = th.bg; ctx.fillText(text, bx + 8, by + 16);
}
function nearest(scene, st, rect, X, Y, mx, my, eff) {
  let best = null, bd = 30 * 30;
  scene.series.forEach((s, si) => {
    const tp = scene._tp[si];
    if (s.mode === 'grid' && !s.region) {
      const x = eff.x0 + (mx - rect.L) / (rect.R - rect.L) * (eff.x1 - eff.x0), y = eff.y1 - (my - rect.T) / (rect.B - rect.T) * (eff.y1 - eff.y0), e = s.ext;
      if (x < e[0] || x > e[1] || y < e[2] || y > e[3]) return;
      const u = (x - e[0]) / (e[1] - e[0]) * (s.nx - 1), v = (y - e[2]) / (e[3] - e[2]) * (s.ny - 1), i = Math.min(s.nx - 2, Math.floor(u)), j = Math.min(s.ny - 2, Math.floor(v)), fx = u - i, fy = v - j, k = j * s.nx + i, z = s.z;
      const val = (z[k] * (1 - fx) + z[k + 1] * fx) * (1 - fy) + (z[k + s.nx] * (1 - fx) + z[k + s.nx + 1] * fx) * fy;
      if (Number.isFinite(val)) { best = { si, grid: true, x, y, z: val }; bd = 0; }
      return;
    }
    if (s.mode === 'vectors') { for (let i = 0; i < s.vec.length; i += 4) { const dx = X(s.vec[i]) - mx, dy = Y(s.vec[i + 1]) - my, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = { si, vi: i }; } } return; }
    if (!tp) return;
    if (s.pts) { for (let i = 0; i < tp.length; i += 2) { const x = tp[i], y = tp[i + 1]; if (x !== x || y !== y) continue; const dx = X(x) - mx, dy = Y(y) - my, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = { si, i: i / 2 }; } } }
    else for (let i = 0; i < tp.length; i += 4) { const x0 = X(tp[i]), x1 = X(tp[i + 1]), yt = Y(tp[i + 3]), yb = Y(tp[i + 2]); if (mx >= Math.min(x0, x1) && mx <= Math.max(x0, x1) && my >= Math.min(yt, yb) - 6 && my <= Math.max(yt, yb) + 6) { best = { si, i: i / 4 }; bd = 0; } }
  });
  return best;
}
function sizeCanvas(canvas, w, h) {
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  canvas._dpr = dpr; canvas._w = w; canvas._h = h;
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
}
const csvOf = scene => {
  const field = scene.series.some(s => s.mode === 'grid' || s.mode === 'vectors'), rows = [field ? 'series,x,y,z_or_dx,dy' : 'series,x,y'];
  scene.series.forEach((s, si) => { const nm = JSON.stringify(s.name == null ? 'Series ' + (si + 1) : String(s.name));
    if (s.mode === 'grid') { for (let j = 0; j < s.ny; j++) for (let i = 0; i < s.nx; i++) rows.push(nm + ',' + (s.ext[0] + (s.ext[1] - s.ext[0]) * i / (s.nx - 1)) + ',' + (s.ext[2] + (s.ext[3] - s.ext[2]) * j / (s.ny - 1)) + ',' + s.z[j * s.nx + i] + ','); }
    else if (s.mode === 'vectors') { for (let i = 0; i < s.vec.length; i += 4) rows.push(nm + ',' + s.vec[i] + ',' + s.vec[i + 1] + ',' + s.vec[i + 2] + ',' + s.vec[i + 3]); }
    else if (s.mode === 'contours') return;
    else if (s.pts) for (let i = 0; i < s.pts.length; i += 2) rows.push(nm + ',' + s.pts[i] + ',' + s.pts[i + 1]);
    else for (let i = 0; i < s.rects.length; i += 4) rows.push(nm + ',' + (s.rects[i] + s.rects[i + 1]) / 2 + ',' + s.rects[i + 3]); });
  return rows.join('\n');
};
const titleOf = (scene, k) => scene.title || ({ contourPlot: 'Contour plot', densityPlot: 'Density plot', regionPlot: 'Region plot', vectorPlot: 'Vector plot', streamPlot: 'Stream plot', listContourPlot: 'Contour plot', listDensityPlot: 'Density plot', listVectorPlot: 'Vector plot', listStreamPlot: 'Stream plot', plot: 'Plot', listPlot: 'List plot', listLinePlot: 'Line plot', histogram: 'Histogram', barChart: 'Bar chart', parametricPlot: 'Parametric plot', polarPlot: 'Polar plot', show: 'Combined plot' }[scene.fn] || scene.fn);

/* ---------------------------------------------------------------
   Plots tab: groups of cards
   --------------------------------------------------------------- */
const groups = [];            // { key, label, t, plots: [{pid, scene}] }
let listEl = null, ro = null, redrawQ = false;
const total = () => groups.reduce((n, g) => n + g.plots.length, 0);
function changed() { if (host.onChange) host.onChange(total()); schedule(); }
function schedule() { if (redrawQ) return; redrawQ = true; requestAnimationFrame(() => { redrawQ = false; render(); }); }
function render() {
  if (!listEl) return;
  const visible = listEl.offsetParent !== null;
  listEl.textContent = '';
  if (!total()) {
    listEl.append(host.h('div', { class: 'pempty' },
      host.h('p', { text: 'Plots appear here.' }),
      host.h('pre', { text: "listPlot([1, 4, 9, 16])\nplot('sin(x)/x', [-20, 20])\nhistogram(myData, { bins: 20 })" }),
      host.h('p', { class: 'note', text: 'Call these from a program or the REPL. Tap a plot to zoom, pan and trace values.' })));
    return;
  }
  const width = Math.max(240, listEl.clientWidth - 24);
  for (const g of groups.slice().reverse()) {
    if (!g.plots.length) continue;
    listEl.append(host.h('div', { class: 'pgroup' }, host.h('span', { text: g.label }), host.h('span', { class: 'grow' }),
      host.h('button', { class: 'txt', type: 'button', text: 'Clear', onclick: () => { g.plots = []; changed(); } })));
    for (const p of g.plots) {
      const sc = p.scene, h = Math.round(width * (sc.aspect || (sc.equal ? 0.86 : 0.64)));
      const cv = host.h('canvas', { class: 'pc', role: 'img', 'aria-label': titleOf(sc) });
      sizeCanvas(cv, width, Math.max(180, h));
      cv.addEventListener('click', () => PV.openViewer(sc));
      listEl.append(host.h('div', { class: 'pcard' }, cv,
        host.h('button', { class: 'ibtn x', type: 'button', 'aria-label': 'Remove plot', onclick: e => { e.stopPropagation(); g.plots = g.plots.filter(q => q !== p); changed(); } },
          host.svg('<svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7L7 17"/></svg>'))));
      if (visible) draw(cv, sc, { view: sc.view });
    }
  }
}
PV.init = function (h) {
  host = h;
  listEl = document.getElementById('plots-list');
  ro = new ResizeObserver(() => { if (listEl.offsetParent !== null) schedule(); });
  ro.observe(listEl);
  addEventListener('resize', schedule);
  render();
};
PV.shown = schedule;
PV.redraw = schedule;
PV.add = (key, label, pid, scene) => {
  let g = groups.find(x => x.key === key);
  if (!g) { g = { key, label, t: Date.now(), plots: [] }; groups.push(g); }
  g.label = label; g.plots.push({ pid, scene });
  let n = total(); while (n > 40) { const old = groups.find(x => x.plots.length); old.plots.shift(); n--; }
  changed();
};
PV.remove = (key, pids) => { const g = groups.find(x => x.key === key); if (g) { g.plots = g.plots.filter(p => !pids.includes(p.pid)); changed(); } };
PV.clearGroup = key => { const g = groups.find(x => x.key === key); if (g && g.plots.length) { g.plots = []; changed(); } };
PV.clearAll = () => { groups.forEach(g => { g.plots = []; }); changed(); };
PV.count = key => { const g = groups.find(x => x.key === key); return g ? g.plots.length : 0; };
PV.total = total;

/* ---------------------------------------------------------------
   fullscreen viewer: pan, pinch, wheel, tap-to-trace
   --------------------------------------------------------------- */
let viewer = null;
PV.viewerOpen = () => !!viewer;
PV.openViewer = function (scene) {
  if (viewer) return;
  const st = { view: Object.assign({}, scene.view), trace: null, bg: null };
  const cv = host.h('canvas', { class: 'pbig' });
  const title = host.h('h1', { text: titleOf(scene) });
  const root = host.h('div', { class: 'pfull' },
    host.h('header', { class: 'bar' },
      host.h('button', { class: 'ibtn', type: 'button', 'aria-label': 'Close', onclick: () => PV.closeViewer() }, host.svg('<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>')),
      title, host.h('span', { class: 'grow' }),
      host.h('button', { class: 'txt', type: 'button', text: 'Fit', onclick: () => { st.view = Object.assign({}, scene.view); st.trace = null; redraw(); } }),
      host.h('button', { class: 'ibtn', type: 'button', 'aria-label': 'More', onclick: menu }, host.svg('<svg class="fill" viewBox="0 0 24 24"><circle cx="12" cy="5.5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="18.5" r="1.8"/></svg>'))),
    host.h('div', { class: 'pwrap' }, cv),
    host.h('div', { class: 'phint', text: 'Drag to pan · pinch or scroll to zoom · tap a point to read it' }));
  document.getElementById('app').append(root);
  host.pushView('plot');
  const wrap = root.querySelector('.pwrap'); let last = null;
  function redraw() {
    const w = wrap.clientWidth, h = wrap.clientHeight; if (w < 50 || h < 50) return;
    if (cv._w !== w || cv._h !== h) sizeCanvas(cv, w, h);
    last = draw(cv, scene, st);
  }
  const rob = new ResizeObserver(redraw); rob.observe(wrap);
  viewer = { root, rob, close() { rob.disconnect(); root.remove(); viewer = null; } };
  requestAnimationFrame(redraw);

  /* gestures */
  const ptrs = new Map(); let tap = null, pinch = null;
  const pos = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const takeView = () => { if (last) st.view = Object.assign({}, last.eff); };
  cv.addEventListener('pointerdown', e => {
    cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, pos(e)); takeView();
    if (ptrs.size === 1) tap = { p: pos(e), t: performance.now(), moved: false, v: Object.assign({}, st.view) };
    else if (ptrs.size === 2) { tap = null; const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, v: Object.assign({}, st.view), m: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } }; }
  });
  cv.addEventListener('pointermove', e => {
    if (!ptrs.has(e.pointerId) || !last) return;
    ptrs.set(e.pointerId, pos(e));
    const { L, T, R, B } = last.rect;
    if (ptrs.size === 1 && tap) {
      const p = pos(e), dx = p.x - tap.p.x, dy = p.y - tap.p.y;
      if (!tap.moved && Math.hypot(dx, dy) > 7) tap.moved = true;
      if (tap.moved) {
        const ux = (tap.v.x1 - tap.v.x0) / (R - L), uy = (tap.v.y1 - tap.v.y0) / (B - T);
        st.view = { x0: tap.v.x0 - dx * ux, x1: tap.v.x1 - dx * ux, y0: tap.v.y0 + dy * uy, y1: tap.v.y1 + dy * uy }; st.trace = null; redraw();
      }
    } else if (ptrs.size === 2 && pinch) {
      const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y) || 1, k = pinch.d / d, m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      zoomAbout(pinch.v, k, pinch.m, m, last.rect);
    }
  });
  const end = e => {
    if (tap && !tap.moved && ptrs.size === 1 && performance.now() - tap.t < 500 && last) {
      const hit = nearest(scene, st, last.rect, last.X, last.Y, tap.p.x, tap.p.y, last.eff);
      st.trace = hit; redraw();
    }
    ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null; if (!ptrs.size) tap = null;
    if (ptrs.size === 1) { takeView(); const [p] = [...ptrs.values()]; tap = { p, t: 0, moved: true, v: Object.assign({}, st.view) }; }
  };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  function zoomAbout(v0, k, from, to, rect) {
    const { L, T, R, B } = rect, sx = v0.x1 - v0.x0, sy = v0.y1 - v0.y0;
    const fx = v0.x0 + (from.x - L) / (R - L) * sx, fy = v0.y1 - (from.y - T) / (B - T) * sy;
    const nx = sx * k, ny = sy * k;
    st.view = { x0: fx - (to.x - L) / (R - L) * nx, x1: fx - (to.x - L) / (R - L) * nx + nx, y1: fy + (to.y - T) / (B - T) * ny, y0: fy + (to.y - T) / (B - T) * ny - ny };
    st.trace = null; redraw();
  }
  cv.addEventListener('wheel', e => { if (!last) return; e.preventDefault(); takeView(); const p = pos(e); zoomAbout(st.view, Math.exp(e.deltaY * 0.0016), p, p, last.rect); }, { passive: false });
  cv.addEventListener('dblclick', () => { st.view = Object.assign({}, scene.view); st.trace = null; redraw(); });

  function pngBlob() {
    return new Promise(res => {
      const c = document.createElement('canvas'); sizeCanvas(c, 900, scene.equal ? 800 : 600); c._dpr = 2; c.width = 1800; c.height = scene.equal ? 1600 : 1200;
      draw(c, scene, { view: st.view, bg: theme().panel }); c.toBlob(res, 'image/png');
    });
  }
  function menu() {
    host.showMenu(titleOf(scene), [
      { label: 'Save as PNG', fn: async () => { const b = await pngBlob(); host.downloadBlob('plot.png', b); host.closeSheet(); } },
      navigator.canShare ? { label: 'Share image…', fn: async () => { const b = await pngBlob(); const f = new File([b], 'plot.png', { type: 'image/png' }); host.closeSheet(); if (navigator.canShare({ files: [f] })) navigator.share({ files: [f], title: titleOf(scene) }).catch(() => {}); else host.toast('Sharing files is not supported here'); } } : null,
      { label: 'Copy data as CSV', fn: () => { host.copyText(csvOf(scene), 'Data copied'); host.closeSheet(); } },
      { label: 'Download data (CSV)', fn: () => { host.download('plot-data.csv', csvOf(scene), 'text/csv'); host.closeSheet(); } },
    ]);
  }
};
PV.closeViewer = function (fromPop) {
  if (!viewer) return;
  viewer.close(); if (!fromPop) host.popView('plot');
};
})();
