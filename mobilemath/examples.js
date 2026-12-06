/* MobileMath bundled examples (read-only in the app; "Save a copy" to edit). */
(() => {
'use strict';
const E = (id, name, desc, code) => ({ id, name, desc, code });
window.MM_EXAMPLES = [
{ cat: 'Basics', blurb: 'print, return, units, include, async, errors', items: [
E('hello', 'Hello: print and return', 'Output, return values, math.js functions by name', `// Shows: print, return, and math.js functions used by name.
// Try: change r; return a matrix or a unit instead.
const r = 3;
print('circle area', pi * r ** 2);
print('hypotenuse', hypot(3, 4));
print('matrix', matrix([[1, 2], [3, 4]]));
return unit('90 minutes').to('hours');
`),
E('units', 'Units and constants', 'Conversions and physical constants', `// Shows: units, conversions and constants with evaluate().
// Try: any unit math.js knows: miles, psi, kWh, degC, ...
print(evaluate('5 km/h to m/s'));
print(unit(60, 'miles/hour').to('km/h'));
print(evaluate('9.81 m/s^2 * 2 kg'));
print('speed of light', evaluate('speedOfLight'));
print(evaluate('1 inch to cm'));
print(evaluate('100 degC to degF'));
`),
E('include', 'Sharing code with include', 'Use functions from another saved program', `// Shows: include("name") loads another saved program and returns its exports.
// Setup: create a program named  geometry  containing these two lines:
//   exports.circleArea = r => pi * r ** 2;
//   exports.hypot2 = (a, b) => Math.sqrt(a * a + b * b);
// Then run this one.
let g;
try { g = include('geometry'); }
catch (e) { print('Create the program "geometry" first (see the comments above).'); return; }
print('area of r = 2:', g.circleArea(2));
print('hypotenuse:', g.hypot2(3, 4));
`),
E('sleep', 'Waiting with sleep', 'await sleep(ms) and progress output', `// Shows: await sleep(ms) for pauses, and printing progress.
// Try: more steps, a longer pause; the Stop button ends the program.
for (let i = 1; i <= 5; i++) {
  await sleep(200);
  print('step', i, 'of 5');
}
print('done');
`),
E('numtypes', 'BigNumber and Fraction', 'Exact decimals and rational arithmetic', `// Shows: opting in to exact arithmetic inside JavaScript code.
// Tip: Settings -> Digits controls how many digits are printed.
print('plain number     :', String(0.1 + 0.2));
print('BigNumber        :', add(bignumber('0.1'), bignumber('0.2')));
print('Fraction         :', add(fraction(1, 10), fraction(2, 10)));
print('1/3 as a Fraction:', divide(fraction(1), 3));
print('2^200 exactly    :', pow(bignumber(2), 200));
print('30! exactly      :', factorial(bignumber(30)));
`),
E('errors', 'Errors and try/catch', 'Handling errors; see the Go to line button', `// Shows: handling errors yourself.
// Try: delete the try/catch and run again to get the "Go to line" button.
function safeSqrt(x) {
  if (x < 0) throw new Error('negative input: ' + x);
  return sqrt(x);
}
for (const v of [4, -1, 9]) {
  try { print(v, '->', safeSqrt(v)); }
  catch (e) { console.warn('caught:', e.message); }
}
`),
] },

{ cat: 'math.js', blurb: 'matrices, calculus, statistics, complex numbers', items: [
E('matrices', 'Matrices and linear algebra', 'det, inverse, eigenvalues, solving systems', `// Shows: matrices, determinants, inverses, eigenvalues, solving A x = b.
const A = matrix([[4, -2], [1, 1]]);
print('det(A)', det(A));
print('inverse', inv(A));
print('transpose', transpose(A));
print('A * A', multiply(A, A));
print('eigenvalues of [[2,1],[1,2]]', eigs([[2, 1], [1, 2]]).values);
print('solve A x = [2, 3]', lusolve(A, [2, 3]));
`),
E('calculus', 'Derivatives and integrals', 'Symbolic derivative and a numeric integral', `// Shows: symbolic derivative(), simplify(), and a trapezoid integral.
// Try: another formula in f.
const f = 'x^3 * sin(x)';
const df = derivative(f, 'x');
print("f'(x) =", df.toString());
print("f'(2) =", df.evaluate({ x: 2 }));
print('simplify:', simplify('2x + 3x + x').toString());
const F = compile(f);
const n = 1000, a = 0, b = 2, h = (b - a) / n;
let s = 0;
for (let i = 0; i <= n; i++) s += (i === 0 || i === n ? 0.5 : 1) * F.evaluate({ x: a + i * h });
print('integral from 0 to 2 =', s * h);
`),
E('stats', 'Statistics', 'mean, median, quantiles, correlation', `// Shows: descriptive statistics on random data.
const data = Array.from({ length: 200 }, () => Math.random() * 10 + Math.random() * 10);
print('mean', mean(data));
print('median', median(data));
print('std', std(data));
print('quartiles', quantileSeq(data, [0.25, 0.5, 0.75]));
const xs = data.slice(0, 100), ys = xs.map(x => 2 * x + Math.random() * 5);
print('correlation', corr(xs, ys));
`),
E('complex', 'Complex numbers', 'Modulus, argument, roots of unity', `// Shows: complex arithmetic and nthRoots.
const z = complex(3, 4);
print('|z|', abs(z));
print('arg(z)', arg(z));
print('z^2', multiply(z, z));
print('sqrt(-9)', sqrt(-9));
print('cube roots of 1:');
for (const r of nthRoots(1, 3)) print('  ', r);
print(evaluate('(1 + 2i) * (3 - i)'));
`),
E('numtheory', 'Number theory', 'gcd, lcm, primes, factorials, combinations', `// Shows: integer functions and a small factorisation routine.
print('gcd(84, 36)', gcd(84, 36));
print('lcm(4, 6, 10)', lcm(4, 6, 10));
print('isPrime(97)', isPrime(97));
function factors(n) {
  const out = [];
  for (let p = 2; p * p <= n; p++) while (n % p === 0) { out.push(p); n /= p; }
  if (n > 1) out.push(n);
  return out;
}
print('360 =', factors(360).join(' x '));
print('C(52, 5) =', combinations(52, 5));
print('20! =', factorial(20));
`),
E('parser', 'Parsing and evaluating', 'parse, compile, evaluate with a scope', `// Shows: math.js expression parsing, compiling once and evaluating many times.
const expr = parse('a * x^2 + b');
const g = expr.compile();
print(expr.toString());
for (const x of [0, 1, 2, 3]) print('x =', x, '->', g.evaluate({ a: 2, b: 1, x }));
const scope = {};
evaluate('f(x) = x^2 + 1', scope);
print('f(4) =', evaluate('f(4)', scope));
print(simplify('x + x + 3x').toString());
`),
] },

{ cat: 'Plot: curves', blurb: 'functions, styling, log axes, poles, parametric, polar', items: [
E('p-basic', 'Function plots', 'Expressions, JS functions, several curves', `// Shows: plot() with expressions and with JavaScript functions.
// Try: other formulas; add plotLegends: true to the first plot.
plot('sin(x)/x', [-20, 20], { title: 'sinc(x)' });
plot(['sin(x)', 'cos(x)', 'sin(x) + cos(x)'], [0, 2 * pi], { plotLegends: true, title: 'Waves' });
plot(x => Math.exp(-x / 3) * Math.cos(3 * x), [0, 12], { title: 'Decaying oscillation', filling: 'axis' });
`),
E('p-options', 'Styling options', 'Titles, labels, colours, ranges, parameters', `// Shows: the options most plots share (see Help -> Common options).
plot(['x', 'x^2', 'x^3'], [-1.5, 1.5], {
  title: 'Powers', axesLabel: ['x', 'y'], plotLegends: ['x', 'x squared', 'x cubed'],
  plotStyle: ['#4da3ff', 'tomato', 'seagreen'], plotRange: [[-1.5, 1.5], [-3, 3]],
  lineWidth: 3, gridLines: false,
});
plot('sin(x)', [0, 4 * pi], { aspectRatio: 0.3, filling: 'axis', title: 'wide and flat' });
plot('a * sin(b * x)', [0, 2 * pi], { scope: { a: 2, b: 3 }, title: 'parameters through scope' });
`),
E('p-log', 'Logarithmic axes', 'logPlot, logLogPlot, logLinearPlot', `// Shows: which axes are logarithmic in each variant.
logPlot('exp(x)', [0, 10], { title: 'exponential growth is a straight line' });
logLogPlot(['x', 'x^2', 'x^3'], [0.1, 100], { plotLegends: true, title: 'power laws are straight lines' });
logLinearPlot('sin(log(x))', [0.01, 100], { title: 'logarithmic x axis only' });
`),
E('p-poles', 'Poles, jumps and gaps', 'How plot() handles bad places', `// Shows: tan, 1/x and floor are drawn without false vertical lines;
// undefined regions (sqrt, log of negatives) leave gaps.
plot('tan(x)', [-2 * pi, 2 * pi], { title: 'tan: poles break the line' });
plot('1/x', [-2, 2], { title: '1/x' });
plot('floor(x)', [-3, 3], { title: 'floor: jumps' });
plot(x => (x < 0 ? -1 : 1), [-2, 2], { title: 'sign jump' });
plot('sqrt(x)', [-4, 4], { title: 'sqrt: nothing for x < 0' });
plot('log(x)', [-2, 5], { title: 'log: complex values leave a gap' });
`),
E('p-param', 'Parametric curves', 'x(t), y(t): Lissajous, cycloid, spiral, heart', `// Shows: parametricPlot with expression strings and with a JS function.
parametricPlot(['cos(3 t)', 'sin(2 t)'], [0, 2 * pi], { title: 'Lissajous' });
parametricPlot(t => [t - Math.sin(t), 1 - Math.cos(t)], [0, 4 * pi], { title: 'cycloid' });
parametricPlot(['t cos(t)', 't sin(t)'], [0, 6 * pi], { title: 'spiral' });
parametricPlot(['16 sin(t)^3', '13 cos(t) - 5 cos(2t) - 2 cos(3t) - cos(4t)'], [0, 2 * pi], { title: 'heart' });
`),
E('p-polar', 'Polar curves', 'Cardioid, roses, limacon, spiral', `// Shows: polarPlot, r as a function of the angle t.
polarPlot('1 + cos(t)', [0, 2 * pi], { title: 'cardioid' });
polarPlot(['sin(5 t)', 'cos(3 t)'], [0, 2 * pi], { plotLegends: true, title: 'two roses' });
polarPlot('1 + 2 cos(t)', [0, 2 * pi], { title: 'limacon with an inner loop' });
polarPlot('t', [0, 6 * pi], { title: 'Archimedean spiral' });
`),
] },

{ cat: 'Plot: your data', blurb: 'listPlot in every shape, fills, series, fits, gaps, log, polar', items: [
E('d-shapes', 'Every data shape', 'Flat lists, pairs, xs and ys, series, matrices', `// Shows: the ways of handing data to list plots (Help -> Data shapes).
const ys = [2, 3, 5, 4, 6, 8];
listPlot(ys, { title: 'flat list: x = 1, 2, 3 ...' });
listPlot(ys.map((y, i) => [i * 10, y]), { title: 'pairs [x, y]' });
listPlot([0, 10, 20, 30, 40, 50], ys, { title: 'xs, then ys' });
listLinePlot([ys, ys.map(y => y * 0.7)], { title: 'two lists' });
listLinePlot({ measured: ys, model: ys.map(y => y + 0.5) }, { title: 'named series', plotLegends: true });
listPlot(matrix([[1, 2], [2, 4], [3, 9]]), { title: 'a math.js matrix' });
`),
E('d-modes', 'Points, lines, steps', 'listPlot, listLinePlot, listStepPlot, markers', `// Shows: the same data drawn four ways.
const data = Array.from({ length: 12 }, (_, i) => Math.round(5 + 4 * Math.sin(i / 2) + Math.random() * 2));
listPlot(data, { title: 'listPlot' });
listLinePlot(data, { title: 'listLinePlot with markers', plotMarkers: true });
listStepPlot(data, { title: 'listStepPlot' });
listPlot(data, { joined: true, pointSize: 6, lineWidth: 1, title: 'joined, big points' });
`),
E('d-fill', 'Stems and area fills', 'The filling option', `// Shows: filling: 'axis' | 'bottom' | 'top' | a number.
const xs = range(0, 6.3, 0.3).toArray();
const ys = xs.map(x => Math.sin(x));
listPlot(xs, ys, { filling: 'axis', title: 'points with stems' });
listLinePlot(xs, ys, { filling: 'axis', title: 'area to the axis' });
listLinePlot(xs, ys, { filling: 'bottom', title: 'area to the bottom' });
listLinePlot(xs, ys, { filling: 0.5, title: 'area to y = 0.5' });
`),
E('d-series', 'Several series and legends', 'Named series, custom legends and colours', `// Shows: an object of named series, markers, legends, colours.
const days = range(1, 15).toArray();
const series = {
  A: days.map(d => [d, 10 + d * 1.5 + Math.random() * 3]),
  B: days.map(d => [d, 20 + d * 0.5 + Math.random() * 3]),
  C: days.map(d => [d, 30 - d + Math.random() * 3]),
};
listLinePlot(series, { plotLegends: true, plotMarkers: true, title: 'Three groups', axesLabel: ['day', 'value'] });
listLinePlot(series, { plotLegends: ['first', 'second', 'third'], plotStyle: ['tomato', 'gold', 'skyblue'] });
`),
E('d-fit', 'Fit a line and overlay it', 'Least squares and show()', `// Shows: a least-squares line, drawn over the data with show().
const xs = range(0, 20).toArray();
const ys = xs.map(x => 2.5 * x + 4 + (Math.random() - 0.5) * 12);
const n = xs.length, sx = sum(xs), sy = sum(ys);
const sxy = sum(xs.map((x, i) => x * ys[i])), sxx = sum(xs.map(x => x * x));
const a = (n * sxy - sx * sy) / (n * sxx - sx * sx), b = (sy - a * sx) / n;
print('fit: y =', a, '* x +', b);
const data = listPlot(xs, ys, { display: false, plotStyle: 'gray' });
const fit = plot(x => a * x + b, [0, 19], { display: false, plotStyle: 'tomato' });
show(data, fit, { title: 'Linear fit', plotLegends: ['data', 'fit'] });
`),
E('d-missing', 'Missing values and outliers', 'NaN gaps and the automatic range', `// Shows: NaN/null break the line; the automatic range ignores far outliers.
listLinePlot([1, 2, 3, NaN, 5, 6, null, 8, 9], { plotMarkers: true, title: 'NaN and null leave gaps' });
const w = Array.from({ length: 30 }, (_, i) => (i === 15 ? 1000 : 2 + Math.sin(i)));
listPlot(w, { title: 'one outlier: ignored by the automatic range' });
listPlot(w, { plotRange: 'all', title: "plotRange: 'all' shows everything" });
`),
E('d-loglog', 'Log scales for data', 'listLogPlot, listLogLogPlot, listLogLinearPlot', `// Shows: which axis is logarithmic in each list variant.
const ns = range(1, 200).toArray();
listLogPlot(ns.map(n => [n, 1.05 ** n]), { joined: true, title: 'listLogPlot: exponential growth' });
listLogLogPlot(ns.map(n => [n, 3 * n ** 1.5]), { joined: true, title: 'listLogLogPlot: power law' });
listLogLinearPlot(ns.map(n => [n, Math.log(n)]), { joined: true, title: 'listLogLinearPlot' });
`),
E('d-polar', 'Polar data', 'listPolarPlot with pairs or radii', `// Shows: listPolarPlot takes [angle, radius] pairs, or just radii.
const th = range(0, 6.29, 0.05).toArray();
listPolarPlot(th.map(t => [t, 1 + 0.5 * Math.sin(5 * t)]), { joined: true, title: 'pairs [angle, radius]' });
listPolarPlot([1, 2, 3, 4, 3, 2, 1, 2], { joined: true, title: 'radii only, evenly spaced angles' });
`),
] },

{ cat: 'Plot: charts', blurb: 'histograms and bar charts', items: [
E('c-hist', 'Histograms', 'Bins, bin width, probability, density', `// Shows: the histogram options bins, binWidth and type.
const normal = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
const data = Array.from({ length: 2000 }, () => 5 + 2 * normal());
histogram(data, { title: 'automatic bins' });
histogram(data, { bins: 12, title: '12 bins' });
histogram(data, { binWidth: 0.5, type: 'probability', title: 'bin width 0.5, probabilities' });
histogram(data, { bins: [-2, 2, 4, 5, 6, 8, 12], type: 'pdf', title: 'chosen edges, density' });
`),
E('c-overlay', 'Compare two distributions', 'Overlaid histograms', `// Shows: several datasets on the same bins.
const a = Array.from({ length: 1500 }, () => Math.random() * 6);
const b = Array.from({ length: 1500 }, () => (Math.random() + Math.random() + Math.random()) * 2);
histogram({ uniform: a, 'sum of three': b }, { bins: 24, type: 'pdf', plotLegends: true, title: 'Two distributions' });
`),
E('c-bars', 'Bar charts', 'Single, grouped and labelled', `// Shows: barChart with labels, groups and legends.
barChart([12, 19, 7, 15], { labels: ['Mon', 'Tue', 'Wed', 'Thu'], title: 'one series' });
barChart({ 2023: [3, 5, 4], 2024: [4, 6, 2] }, { labels: ['A', 'B', 'C'], plotLegends: true, title: 'grouped by year' });
barChart([[3, 4], [5, 6], [4, 2]], { labels: ['x', 'y'], plotLegends: ['first', 'second', 'third'], title: 'a list of lists is a set of groups' });
`),
E('c-pdf', 'Histogram plus theory', 'Overlay a density curve with show()', `// Shows: show() combining a histogram and a function plot.
const normal = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
const mu = 1.5, sigma = 0.8;
const data = Array.from({ length: 3000 }, () => mu + sigma * normal());
const h = histogram(data, { bins: 30, type: 'pdf', display: false });
const curve = plot(x => Math.exp(-((x - mu) ** 2) / (2 * sigma ** 2)) / (sigma * Math.sqrt(2 * Math.PI)), [-1, 4], { display: false });
show(h, curve, { title: 'Normal(1.5, 0.8)' });
`),
] },

{ cat: 'Plot: fields', blurb: 'contour, density, region, vector, stream, grids', items: [
E('f-contour', 'Contour plots', 'Levels, colour maps, lines only', `// Shows: contourPlot with level count, chosen levels, lines only.
contourPlot('x^2 - y^2', [-2, 2], [-2, 2], { contours: 12, title: 'saddle' });
contourPlot('sin(x) * cos(y)', [-3, 3], [-3, 3], { contours: [-0.75, -0.25, 0.25, 0.75], colorFunction: 'coolwarm', title: 'chosen levels' });
contourPlot('x^2 + y^2', [-2, 2], [-2, 2], { contourShading: false, contours: 6, title: 'lines only' });
contourPlot((x, y) => Math.exp(-(x * x + y * y)) + 0.5 * Math.exp(-((x - 1.5) ** 2 + (y + 1) ** 2)), [-3, 3], [-3, 3], { colorFunction: 'magma', title: 'two bumps' });
`),
E('f-density', 'Density plots and colour maps', 'All five colour maps and colorRange', `// Shows: the colour maps, and colorRange to clip the scale.
for (const cm of ['viridis', 'magma', 'coolwarm', 'gray', 'rainbow']) {
  densityPlot('sin(x^2 + y^2)', [-3, 3], [-3, 3], { colorFunction: cm, title: cm });
}
densityPlot('x * y', [-2, 2], [-2, 2], { colorRange: [-1, 1], colorFunction: 'coolwarm', title: 'colorRange: [-1, 1]' });
`),
E('f-region', 'Regions', 'Inequalities, several regions, resolution', `// Shows: regionPlot with one condition, several conditions, and plotPoints.
regionPlot('x^2 + y^2 < 1', [-2, 2], [-2, 2], { title: 'unit disk' });
regionPlot(['x^2 + y^2 < 4', 'x > y^2'], [-3, 3], [-3, 3], { plotLegends: true, title: 'disk and parabola' });
regionPlot('x > 0 and abs(x) + abs(y) < 2', [-3, 3], [-3, 3], { title: 'half diamond' });
regionPlot('sin(x) > y and y > -1', [-4, 4], [-3, 3], { plotPoints: 300, title: 'finer grid' });
`),
E('f-vector', 'Vector fields', 'Arrows coloured by magnitude', `// Shows: vectorPlot with expressions and with a function.
vectorPlot(['-y', 'x'], [-3, 3], [-3, 3], { title: 'rotation' });
vectorPlot(['2 x', '2 y'], [-2, 2], [-2, 2], { colorFunction: false, plotStyle: 'orange', title: 'gradient of x^2 + y^2, one colour' });
vectorPlot(['cos(x) * cos(y)', '-sin(x) * sin(y)'], [-3, 3], [-3, 3], { vectorPoints: 16, colorFunction: 'magma', title: 'gradient of sin(x) cos(y)' });
vectorPlot((x, y) => [Math.sin(y), Math.cos(x)], [-3, 3], [-3, 3], { vectorPoints: 18, title: 'a JS function' });
`),
E('f-stream', 'Stream plots', 'Phase portraits and flows', `// Shows: streamlines. Try streamPoints for denser or sparser lines.
streamPlot(['y', '-sin(x) - 0.3 y'], [-6, 6], [-4, 4], { title: 'damped pendulum' });
streamPlot(['x', '-y'], [-3, 3], [-3, 3], { streamPoints: 10, title: 'saddle' });
streamPlot(['x - x y', '-y + x y'], [0, 3], [0, 3], { title: 'predator-prey (Lotka-Volterra)' });
`),
E('f-grid', 'Grid data from loops', 'listDensityPlot, listContourPlot, listVectorPlot', `// Shows: rows go up the y axis; dataRange places the grid.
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
listContourPlot(grid, { dataRange: dr, contours: 8, title: 'the same data as contours' });
const m = 14;
const vf = Array.from({ length: m }, (_, j) => Array.from({ length: m }, (_, i) => [j - m / 2, -(i - m / 2)]));
listVectorPlot(vf, { dataRange: dr, title: 'a grid of [dx, dy]' });
listStreamPlot(vf, { dataRange: dr, title: 'flow through the same vectors' });
`),
E('f-scatter', 'Scattered samples', 'Interpolated triples and point/vector pairs', `// Shows: {x, y, z} triples are interpolated onto a grid; point/vector pairs.
const pts = Array.from({ length: 300 }, () => { const x = Math.random() * 4 - 2, y = Math.random() * 4 - 2; return [x, y, x * y]; });
listDensityPlot(pts, { title: 'scattered samples of x * y' });
const pairs = [];
for (let x = -2; x <= 2; x += 0.5) for (let y = -2; y <= 2; y += 0.5) pairs.push([[x, y], [-y, x]]);
listVectorPlot(pairs, { title: 'point / vector pairs' });
`),
] },

{ cat: 'Recipes', blurb: 'complete small projects that end in a plot', items: [
E('r-ode', 'ODE: Euler vs Runge-Kutta', 'Compare numerical solvers to the exact solution', `// Shows: solving y' = -2y + sin(t), y(0) = 1 with Euler and RK4.
// Try: fewer steps (N) to see Euler drift away.
const f = (t, y) => -2 * y + Math.sin(t);
const T = 6, N = 30, h = T / N;
const euler = [[0, 1]], rk4 = [[0, 1]];
let ye = 1, yr = 1;
for (let i = 0; i < N; i++) {
  const t = i * h;
  ye += h * f(t, ye);
  const k1 = f(t, yr), k2 = f(t + h / 2, yr + h * k1 / 2), k3 = f(t + h / 2, yr + h * k2 / 2), k4 = f(t + h, yr + h * k3);
  yr += h * (k1 + 2 * k2 + 2 * k3 + k4) / 6;
  euler.push([t + h, ye]); rk4.push([t + h, yr]);
}
const exact = t => (2 * Math.sin(t) - Math.cos(t)) / 5 + 1.2 * Math.exp(-2 * t);
print('error at t = 6: Euler', Math.abs(ye - exact(T)), ' RK4', Math.abs(yr - exact(T)));
const pe = plot(exact, [0, T], { display: false, plotStyle: 'gray' });
const p1 = listLinePlot(euler, { display: false, plotMarkers: true, plotStyle: 'tomato' });
const p2 = listLinePlot(rk4, { display: false, plotMarkers: true, plotStyle: '#4da3ff' });
show(pe, p1, p2, { title: 'Euler vs RK4, 30 steps', plotLegends: ['exact', 'Euler', 'RK4'] });
`),
E('r-fourier', 'Fourier series', 'Partial sums of a square wave', `// Shows: a family of functions built by a function factory.
const partial = N => x => {
  let s = 0;
  for (let k = 1; k <= N; k += 2) s += Math.sin(k * x) / k;
  return 4 / Math.PI * s;
};
plot([partial(1), partial(3), partial(9), partial(31)], [-6.4, 6.4], {
  plotLegends: ['1 term', '2 terms', '5 terms', '16 terms'], title: 'Fourier series of a square wave',
});
`),
E('r-pi', 'Monte Carlo estimate of pi', 'Random points in the unit square', `// Shows: two point sets as named series. Try a larger N.
const N = 3000, inside = [], outside = [];
for (let i = 0; i < N; i++) {
  const x = Math.random(), y = Math.random();
  (x * x + y * y < 1 ? inside : outside).push([x, y]);
}
print('pi is about', 4 * inside.length / N);
listPlot({ inside, outside }, { plotStyle: ['#5fd38d', '#ff6b7a'], pointSize: 1.5, plotLegends: true, aspectRatio: 'equal', title: 'Monte Carlo pi' });
`),
E('r-polyfit', 'Polynomial least squares', 'Fit a quadratic with the normal equations', `// Shows: linear algebra with lusolve, then data and fit together.
// Try: deg = 1 or 3.
const xs = range(0, 10, 0.5, true).toArray();
const ys = xs.map(x => 0.3 * x * x - 2 * x + 3 + (Math.random() - 0.5) * 3);
const deg = 2;
const A = xs.map(x => Array.from({ length: deg + 1 }, (_, k) => x ** k));
const At = transpose(A);
const coef = flatten(lusolve(multiply(At, A), multiply(At, ys)));
print('coefficients (constant first):', coef);
const poly = x => coef.reduce((s, c, k) => s + c * x ** k, 0);
const d = listPlot(xs, ys, { display: false, plotStyle: 'gray' });
const p = plot(poly, [0, 10], { display: false, plotStyle: 'tomato' });
show(d, p, { title: 'Quadratic fit', plotLegends: ['data', 'fit'] });
`),
E('r-integral', 'Integration error', 'Trapezoid versus Simpson on a log-log plot', `// Shows: the error of two quadrature rules vs the number of intervals.
const exact = Math.E - 1, f = x => Math.exp(x);
const trap = n => { const h = 1 / n; let s = (f(0) + f(1)) / 2; for (let i = 1; i < n; i++) s += f(i * h); return s * h; };
const simp = n => { const h = 1 / n; let s = f(0) + f(1); for (let i = 1; i < n; i++) s += f(i * h) * (i % 2 ? 4 : 2); return s * h / 3; };
const ns = [2, 4, 8, 16, 32, 64, 128];
listLogLogPlot({
  trapezoid: ns.map(n => [n, Math.abs(trap(n) - exact)]),
  Simpson: ns.map(n => [n, Math.abs(simp(n) - exact) + 1e-17]),
}, { joined: true, plotMarkers: true, plotLegends: true, title: 'Integration error vs intervals' });
`),
E('r-walk', 'Random walks', 'Several 1D walks and one 2D walk', `// Shows: named series from a loop, and an equal-aspect path.
const walks = {};
for (let w = 1; w <= 5; w++) {
  let x = 0;
  walks['walk ' + w] = Array.from({ length: 200 }, () => (x += Math.random() < 0.5 ? -1 : 1));
}
listLinePlot(walks, { title: 'Five random walks', lineWidth: 1.5 });
let px = 0, py = 0;
const path = [[0, 0]];
for (let i = 0; i < 1500; i++) {
  const a = Math.random() * 2 * Math.PI;
  px += Math.cos(a); py += Math.sin(a);
  path.push([px, py]);
}
listLinePlot(path, { title: 'A 2D walk', aspectRatio: 'equal', lineWidth: 1 });
`),
E('r-finance', 'Savings and loan', 'Compound interest and a mortgage schedule', `// Shows: simulating a schedule in a loop, then plotting it.
const P = 10000, rate = 0.05, years = 30;
const grow = range(0, years + 1).toArray().map(t => [t, P * (1 + rate) ** t]);
listLinePlot(grow, { filling: 'axis', title: 'Savings at 5 %', axesLabel: ['years', 'balance'] });
const loan = 200000, mr = 0.04 / 12, months = 360;
const pay = loan * mr / (1 - (1 + mr) ** -months);
print('monthly payment', round(pay, 2));
let bal = loan;
const balance = [], interest = [];
for (let m = 0; m <= months; m++) {
  balance.push([m / 12, bal]);
  const part = bal * mr;
  interest.push([m / 12, part]);
  bal = bal + part - pay;
}
listLinePlot({ 'balance owed': balance }, { title: 'Loan balance', axesLabel: ['years', 'owed'] });
listLinePlot({ 'interest in each payment': interest }, { filling: 'axis', title: 'Interest shrinks over time' });
`),
E('r-mandel', 'Mandelbrot set', 'A density plot of escape times', `// Shows: building a grid in a loop and plotting it with listDensityPlot.
// Try: larger n for more detail (n = 200 takes a few seconds), other colour maps.
const n = 90, maxIter = 40, grid = [];
for (let j = 0; j < n; j++) {
  const row = [];
  for (let i = 0; i < n; i++) {
    const cr = -2 + 3 * i / (n - 1), ci = -1.2 + 2.4 * j / (n - 1);
    let zr = 0, zi = 0, k = 0;
    while (k < maxIter && zr * zr + zi * zi < 4) {
      const t = zr * zr - zi * zi + cr;
      zi = 2 * zr * zi + ci; zr = t; k++;
    }
    row.push(k);
  }
  grid.push(row);
}
listDensityPlot(grid, { dataRange: [[-2, 1], [-1.2, 1.2]], colorFunction: 'magma', title: 'Mandelbrot set' });
`),
E('r-logistic', 'Logistic map', 'The bifurcation diagram: 18 000 points', `// Shows: a big scatter plot (tens of thousands of points are fine).
const pts = [];
for (let r = 2.5; r <= 4; r += 0.005) {
  let x = 0.5;
  for (let i = 0; i < 200; i++) x = r * x * (1 - x);
  for (let i = 0; i < 60; i++) { x = r * x * (1 - x); pts.push([r, x]); }
}
listPlot(pts, { pointSize: 0.7, plotStyle: '#9b8cff', title: 'Logistic map bifurcation', axesLabel: ['r', 'x'] });
`),
] },
];
const flat = [];
for (const c of window.MM_EXAMPLES) for (const it of c.items) { it.cat = c.cat; flat.push(it); }
window.MM_EXAMPLES.flat = flat;
})();
