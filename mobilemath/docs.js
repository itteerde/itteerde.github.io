/* MobileMath documentation data: guides + plot reference.  Block types:
   ['p',text] ['h',text] ['code',src,{norun,mode}] ['table',[head],[[row]...]] ['list',[items]] ['note',text] ['see',[ids]]
   Inline: `code`, **bold**, [[page-id|label]] */
(() => {
'use strict';
const pages = [];
const G = (id, title, summary, blocks) => pages.push({ id, group: 'Guides', title, summary, blocks });

/* ---------- shared option catalogue ---------- */
const OPT = {
  title: ['title', 'string', 'none', 'Heading above the plot (plotLabel is an alias).'],
  axesLabel: ['axesLabel', '[x, y]', 'none', 'Axis captions; null skips one. xLabel and yLabel also work.'],
  plotRange: ['plotRange', "'all' | [ymin, ymax] | [[xmin, xmax], [ymin, ymax]]", 'automatic', 'Visible range. Automatic ignores extreme outliers; "all" shows every point.'],
  plotLegends: ['plotLegends', 'true | [names] | false', 'automatic', 'Legend for several series; a list of names overrides the series labels. In field plots false hides the colour bar.'],
  gridLines: ['gridLines', 'boolean', 'true (curves) · false (fields, bars)', 'Faint grid behind the data.'],
  aspectRatio: ['aspectRatio', "number | 'equal'", 'automatic', 'Height ÷ width of the plot card, or "equal" for equal axis scaling.'],
  plotStyle: ['plotStyle', 'colour | [colours] | {color, size, width}', 'palette', 'CSS colour per series, e.g. "tomato" or "#4da3ff".'],
  display: ['display', 'boolean', 'true', 'false builds the plot without showing it, so show() can combine it.'],
  scope: ['scope (parameters)', 'object', '{}', 'Extra variables for expression strings, e.g. { a: 2 } for "a*x".'],
  joined: ['joined', 'boolean', 'per function', 'Connect the points with lines.'],
  plotMarkers: ['plotMarkers', 'boolean', 'false', 'Also draw the points on a joined line.'],
  filling: ['filling', "'axis' | 'bottom' | 'top' | number", 'none', 'Fill down to a baseline. On a points plot this draws stems instead.'],
  pointSize: ['pointSize', 'number', '3.2', 'Dot radius in pixels.'],
  lineWidth: ['lineWidth', 'number', '2', 'Line width in pixels.'],
  xScale: ['xScale / yScale', "'linear' | 'log'", 'per function', 'Axis scaling. The log* function names set this for you.'],
  colorFunction: ['colorFunction', "'viridis' | 'magma' | 'coolwarm' | 'gray' | 'rainbow'", 'viridis', 'Colour map. See [[colors|Colours]].'],
  colorRange: ['colorRange', '[lo, hi]', 'data range', 'Values mapped to the ends of the colour map.'],
  contours: ['contours', 'number | [levels]', '10', 'Number of evenly spaced levels, or the exact level values.'],
  plotPoints: ['plotPoints', 'number | [nx, ny]', '100–160', 'Grid resolution when sampling a function (2 to 500).'],
  dataFormat: ['dataFormat', "'grid' | 'points'", 'auto', 'Rows of exactly three numbers are read as [x, y, z] points; set "grid" if your grid really has three columns.'],
  dataRange: ['dataRange', '[[x0, x1], [y0, y1]]', '[[1, ncols], [1, nrows]]', 'Coordinates of the grid edges for list data.'],
};
const rows = ks => ks.map(k => (Array.isArray(k) ? k : OPT[k]));

/* ---------- builder for plot reference pages ---------- */
function R(id, family, summary, s) {
  const b = [['p', summary], ['h', 'Signatures'], ['code', s.sigs.join('\n'), { norun: true }]];
  if (s.data) { b.push(['h', 'Data']); b.push(...s.data); }
  b.push(['h', 'Options']);
  b.push(['table', ['Option', 'Type', 'Default', 'Meaning'], rows(s.opts || []).concat(s.extra || [])]);
  b.push(['p', 'All plots also accept the [[common-options|common options]] (title, axesLabel, plotLegends, …) unless a line above says otherwise.']);
  if (s.ret) { b.push(['h', 'Returns']); b.push(['p', s.ret]); }
  if (s.notes) { b.push(['h', 'Notes']); b.push(['list', s.notes]); }
  b.push(['h', 'Examples']); for (const e of s.ex) b.push(['code', e, s.mode ? { mode: s.mode } : {}]);
  if (s.see) b.push(['see', s.see]);
  pages.push({ id, group: family, title: id, summary, blocks: b, ref: true });
}
const RET = 'A plot object (also shown in the Plots tab). Pass it to [[show]] to overlay it with other plots.';
const DOM = 'The plot x range [a, b] is exact; the y range is chosen from the data and ignores poles.';

/* =====================================================================
   GUIDES
   ===================================================================== */
G('start', 'Getting started', 'What the three tabs do, in one minute.', [
  ['p', 'MobileMath is a calculator and JavaScript scratchpad with the **math.js** library built in. Everything runs and is stored on your phone, so it works offline once installed.'],
  ['table', ['Tab', 'Use it for'], [
    ['REPL', 'One-liners and quick calculations. Switch between math.js expressions and JavaScript with the chip at the top. See [[repl]].'],
    ['Programs', 'Longer JavaScript programs you write, save and edit. Examples are in the Examples browser. See [[programs]].'],
    ['Plots', 'Every chart your code draws: tap one to zoom, pan and read values. See [[plotting]].']]],
  ['h', 'Try it'],
  ['p', 'Tap Run below to evaluate in the REPL (JavaScript mode). The plot appears in the Plots tab.'],
  ['code', "plot('sin(x)/x', [-20, 20], { title: 'sinc' })"],
  ['code', 'print(sqrt(2), det([[1, 2], [3, 4]]))'],
  ['h', 'Where next'],
  ['list', ['[[which-plot|Which plot do I need?]]', '[[data-shapes|How to hand data to list plots]]', '[[common-options|Options every plot understands]]', 'The Examples button in the Programs tab: about 45 runnable programs.']],
]);

G('repl', 'The REPL', 'Math mode, JavaScript mode, commands and shortcuts.', [
  ['p', 'Type a line, press Enter (or tap =). Results are right-aligned on the tape; tap a result to copy it, tap an input line to reuse it.'],
  ['table', ['Mode', 'What you type', 'Notes'], [
    ['math', '`2^10`, `x = 3`, `A = [1,2;3,4]`, `det(A)`, `f(x) = x^2`, `5 cm to inch`', 'math.js expression syntax. Variables stay until you reset. `ans` is the last result.'],
    ['js', '`const a = 5; a * 2`, `sqrt(2)`, `listPlot([1,4,9])`', 'JavaScript. Every math.js function is a global. Top-level const/let become var so they survive between lines.']]],
  ['h', 'Commands'],
  ['table', ['Command', 'Does'], [
    ['`:help sqrt`', 'math.js documentation, or the plot reference for plot functions.'],
    ['`:help`', 'Opens this help.'],
    ['`:vars`', 'Lists your variables (math mode).'],
    ['`:reset`', 'Forgets all variables.'],
    ['`:clear`', 'Clears the tape.']]],
  ['h', 'Keys and shortcuts'],
  ['list', ['ƒ opens the searchable math.js function list; tap an entry for syntax and examples.', 'The symbol row above the keyboard has brackets, operators, ← → (hold to repeat) and ↑ ↓ for input history.', 'Settings → "Enter evaluates" switches between Enter = run and Enter = new line.', 'The ■ button stops runaway code (also after the timeout in Settings). Stopping resets variables.']],
  ['h', 'Examples'],
  ['code', 'x = 3\ny = x^2 + 1\nsqrt(y)', { mode: 'math' }],
  ['code', 'f(x) = x^3 - 2x\nf(2)', { mode: 'math' }],
  ['code', 'const r = 2; print("area", pi * r ** 2); cbrt(27)'],
  ['see', ['programs', 'expressions']],
]);

G('programs', 'Writing programs', 'print, return, include, sleep, errors, and how programs run.', [
  ['p', 'A program is plain JavaScript that runs in a background worker, so a loop that never ends cannot freeze the app. Use **Stop** (the ■ button) or wait for the timeout.'],
  ['h', 'Output'],
  ['list', ['`print(a, b, …)` and `console.log` write to the Output tab. Numbers, matrices, complex numbers and units are formatted by math.js.', '`return value` shows a final result with an arrow.', 'Plots go to the Plots tab, not the Output tab. A program that only plots jumps to the Plots tab when it ends.', 'Output is capped at 20 000 lines.']],
  ['h', 'math.js functions'],
  ['p', 'Every math.js function is available by name (`sqrt`, `det`, `matrix`, `derivative`, `pi` …); `math.sqrt` works too. Your own variables shadow them, e.g. `const e = 5` is fine.'],
  ['h', 'Helpers'],
  ['table', ['Name', 'Does'], [
    ['`include("name")`', 'Runs another saved program (by its name) and returns its `exports`. In the other program write `exports.f = x => x * 2;`.'],
    ['`await sleep(ms)`', 'Pauses. Programs may use await at top level.'],
    ['`help("plot")`', 'Opens the documentation page for a plot function or a math.js function.'],
    ['`console.warn / error / info`', 'Coloured lines in the output.']]],
  ['h', 'Errors'],
  ['p', 'A runtime error shows the message and a **Go to line** button. Syntax errors have no line number (JavaScript does not report one for evaluated code); check the message text.'],
  ['h', 'Number types'],
  ['p', 'Settings → Number type changes how math.js parses and calculates: plain numbers, 64-digit BigNumber, or exact Fractions. Inside JavaScript code, plain literals stay plain numbers; use `bignumber("0.1")` or `fraction(1, 3)` to opt in.'],
  ['h', 'Examples'],
  ['code', 'print(sqrt(2), det([[1, 2], [3, 4]]));\nreturn unit("2 hours").to("minutes");', { norun: true }],
  ['see', ['expressions', 'plotting', 'troubleshooting']],
]);

G('plotting', 'Plotting overview', 'How plots are made, shown, combined and where they go.', [
  ['p', 'Call a plot function from a program or the REPL. The plot lands in the **Plots** tab, grouped by the program (or the REPL) that made it. Running a program again replaces its previous plots.'],
  ['table', ['You have', 'Use'], [
    ['A formula', '`plot`, `parametricPlot`, `polarPlot`, and the log variants'],
    ['A list of numbers or [x, y] pairs', '`listPlot`, `listLinePlot`, `listStepPlot`, `listLogPlot` …'],
    ['Raw samples to count', '`histogram`, `barChart`'],
    ['A formula in x and y', '`contourPlot`, `densityPlot`, `regionPlot`, `vectorPlot`, `streamPlot`'],
    ['A grid of values', '`listContourPlot`, `listDensityPlot`, `listVectorPlot`, `listStreamPlot`']]],
  ['h', 'Names'],
  ['p', 'camelCase is the native style. Every function also exists with Wolfram capitalisation (`Plot`, `ListPlot`, `Histogram`, `Show` …) and Wolfram-style option names such as `PlotRange` are accepted (the first letter is lowercased).'],
  ['h', 'Combining plots'],
  ['p', '`show(a, b, …)` overlays plots. The pieces disappear from the Plots tab and one combined plot replaces them. Use `display: false` to build a piece without showing it.'],
  ['code', "const f = plot('sin(x)', [0, 6], { display: false });\nconst pts = listPlot([[1, 0.8], [2, 0.9], [4, -0.7]], { display: false });\nshow(f, pts, { title: 'curve and data' })"],
  ['h', 'Reading plots'],
  ['p', 'Tap a plot card for the fullscreen viewer; see [[viewer]]. Plots are not saved when you leave the app; run the program again.'],
  ['see', ['which-plot', 'data-shapes', 'common-options', 'viewer', 'limits']],
]);

G('which-plot', 'Which plot do I need?', 'Pick a function from what you have.', [
  ['table', ['I have … and want …', 'Function'], [
    ['a formula y = f(x)', '`plot(f, [a, b])`'],
    ['several formulas to compare', '`plot([f, g], [a, b], { plotLegends: true })`'],
    ['a curve that grows exponentially', '`logPlot`; or `logLogPlot` for power laws'],
    ['x(t) and y(t)', '`parametricPlot([fx, fy], [t0, t1])`'],
    ['r(θ)', '`polarPlot(r, [0, 2*pi])`'],
    ['a list of measurements', '`listPlot(ys)` (points) or `listLinePlot(ys)` (line)'],
    ['paired x and y data', '`listPlot(xs, ys)` or `listPlot(pairs)`'],
    ['a staircase signal', '`listStepPlot`'],
    ['data over orders of magnitude', '`listLogPlot`, `listLogLogPlot`, `listLogLinearPlot`'],
    ['angles and radii', '`listPolarPlot`'],
    ['raw values; how are they distributed?', '`histogram(values)`'],
    ['one number per category', '`barChart(values, { labels })`'],
    ['z = f(x, y), shaded levels', '`contourPlot`'],
    ['z = f(x, y), smooth colours', '`densityPlot`'],
    ['where a condition holds', '`regionPlot("x^2+y^2 < 1", …)`'],
    ['a vector field (fx, fy)', '`vectorPlot` for arrows, `streamPlot` for flow lines'],
    ['a grid of numbers from my own code', '`listDensityPlot` / `listContourPlot`'],
    ['scattered x, y, z samples', '`listDensityPlot(triples)` (interpolated)'],
    ['two plots on one set of axes', '`show(a, b)`']]],
]);

G('data-shapes', 'Data shapes for list plots', 'Every way to give listPlot and friends your data.', [
  ['p', 'List plots accept ordinary arrays and math.js matrices. Missing values (`NaN`, `null`, `undefined`, non-numbers) break the line instead of plotting.'],
  ['table', ['Shape', 'Example', 'Means'], [
    ['flat list', '`[3, 1, 4, 1, 5]`', 'y values; x is 1, 2, 3 …'],
    ['pairs', '`[[0, 1], [1, 3], [2, 2]]`', 'one series of [x, y] points'],
    ['two arrays', '`listPlot(xs, ys)`', 'x values then y values'],
    ['several lists', '`[[1, 2, 3], [3, 2, 1]]`', 'several series (each flat or pairs)'],
    ['named series', '`{ a: [1, 2], b: [2, 4] }`', 'several series; the keys become the legend'],
    ['matrix', '`matrix([[0, 1], [1, 3]])`', 'treated like the nested array']]],
  ['note', 'A list whose elements are all two-number arrays is read as pairs. To plot two flat series of length 2, wrap them in an object.'],
  ['h', 'Examples'],
  ['code', 'listPlot([3, 1, 4, 1, 5, 9, 2, 6])'],
  ['code', 'const xs = [0, 1, 2, 3, 4];\nlistLinePlot(xs, xs.map(x => x * x))'],
  ['code', "listLinePlot({ squares: [1, 4, 9, 16], cubes: [1, 8, 27, 64] }, { plotLegends: true })"],
  ['h', 'Grids'],
  ['p', 'Field plots use grids instead: an array of rows. See [[fields]].'],
]);

G('common-options', 'Common options', 'Options understood by (almost) every plot.', [
  ['p', 'Pass them as an object after the data: `listPlot(ys, { title: "Run", axesLabel: ["day", "km"] })`. Names are camelCase; a capitalised name like `PlotRange` also works.'],
  ['table', ['Option', 'Type', 'Default', 'Meaning'], rows(['title', 'axesLabel', 'plotRange', 'plotLegends', 'gridLines', 'aspectRatio', 'plotStyle', 'scope', 'display'])],
  ['h', 'Curve and list plots only'],
  ['table', ['Option', 'Type', 'Default', 'Meaning'], rows(['joined', 'plotMarkers', 'filling', 'pointSize', 'lineWidth', 'xScale'])],
  ['code', "plot(['sin(x)', 'cos(x)'], [0, 2*pi], {\n  title: 'Waves', axesLabel: ['x', 'y'], plotLegends: true,\n  plotStyle: ['tomato', '#4da3ff'], plotRange: [-1.5, 1.5], filling: 'axis'\n})"],
  ['h', 'Field plots only'],
  ['table', ['Option', 'Type', 'Default', 'Meaning'], rows(['colorFunction', 'colorRange', 'contours', 'plotPoints', 'dataRange'])],
]);

G('colors', 'Colours', 'Colour maps and the default palette.', [
  ['p', 'Density, contour and vector plots colour by value with a colour map: `colorFunction: "viridis"` (default), `"magma"`, `"coolwarm"` (diverging, good for signed data), `"gray"`, `"rainbow"`. Wolfram names such as "TemperatureMap" and "GrayTones" are mapped to the nearest one.'],
  ['p', 'Curves and points cycle through a palette: blue, orange, green, pink, yellow, violet, cyan, red. Override with `plotStyle`.'],
  ['code', "densityPlot('sin(x) * cos(y)', [-3, 3], [-3, 3], { colorFunction: 'coolwarm' })"],
  ['code', "listPlot([1, 3, 2, 5], { plotStyle: 'tomato', pointSize: 6 })"],
]);

G('fields', 'Field plots: grids and ranges', 'How 2D data is laid out and how the field plots behave.', [
  ['p', 'Function versions take x and y ranges: `contourPlot(f, [x0, x1], [y0, y1])`. List versions take a **grid**: an array of rows.'],
  ['list', [
    'Row j, column i holds the value at (x = columns, y = rows). **Row 0 is the bottom** (like Wolfram), not the top.',
    'Without `dataRange` the grid corners are at 1 … columns and 1 … rows. Give `dataRange: [[x0, x1], [y0, y1]]` to put it where it belongs.',
    'Vector grids hold `[dx, dy]` in every cell.',
    'A grid with exactly three columns looks like a list of [x, y, z] points; add `dataFormat: "grid"` for that case.',
    'A list of `[x, y, z]` triples is also accepted. On a complete regular grid it is used directly; otherwise it is interpolated (inverse distance, up to 5 000 points) onto an 80 × 80 grid.',
    'Contour and density plots keep equal axis scaling unless you set `aspectRatio`.',
    'Contour levels: `contours: 8` gives 8 evenly spaced levels, `contours: [0, 0.5, 1]` exactly those.',
    'Function plots sample on a grid (`plotPoints`, default 100–160). Zooming in interpolates; it does not resample.']],
  ['code', "const grid = [];\nfor (let j = 0; j < 40; j++) {\n  const row = [];\n  for (let i = 0; i < 40; i++) row.push(Math.sin(i / 6) * Math.cos(j / 6));\n  grid.push(row);\n}\nlistDensityPlot(grid, { dataRange: [[0, 4], [0, 4]] })"],
]);

G('expressions', 'Expressions and functions', 'The two ways to describe a function, and which variable names are used.', [
  ['p', 'Wherever a plot wants a function you can pass either a **math.js expression string** or a **JavaScript function**.'],
  ['table', ['Plot', 'Variable(s) in the string', 'JS function form'], [
    ['plot, logPlot, …', '`x` (or the name you give as 2nd argument)', '`x => …`'],
    ['parametricPlot', '`t`', '`t => [x, y]` or two functions'],
    ['polarPlot', '`t` or `theta`', '`t => r`'],
    ['contourPlot, densityPlot', '`x`, `y`', '`(x, y) => z`'],
    ['regionPlot', '`x`, `y` (comparison or and/or)', '`(x, y) => boolean`'],
    ['vectorPlot, streamPlot', '`[fx, fy]` strings in x, y', '`(x, y) => [fx, fy]`']]],
  ['list', [
    'Expression strings use math.js syntax: `2x` means 2*x, `^` is power, `sqrt`, `abs`, `pi`, `e` are available.',
    'JavaScript functions are much faster for dense sampling and can use any code.',
    'Extra variables go in `scope`: `plot("a*sin(b x)", [0, 6], { scope: { a: 2, b: 3 } })`.',
    'Values that are not real numbers (complex results, errors, Infinity) leave a gap in the curve.',
    'Functions you define in the math-mode REPL (`f(x) = x^2`) can be passed by name from math mode: `plot(f, [0, 3])`.']],
  ['code', "plot('a * sin(b x)', [0, 2*pi], { scope: { a: 2, b: 3 } })"],
  ['code', 'plot(x => Math.sin(x) / x, [-20, 20])'],
]);

G('viewer', 'Plot viewer and export', 'Zoom, pan, read values and save plots.', [
  ['table', ['Gesture', 'Does'], [
    ['Tap a card', 'Open the fullscreen viewer.'],
    ['Drag', 'Pan.'],
    ['Pinch (or mouse wheel)', 'Zoom around the fingers.'],
    ['Tap a point', 'Show its exact coordinates (nearest point; for fields the value under your finger).'],
    ['Fit / double-tap', 'Back to the original view.'],
    ['Back button', 'Closes the viewer.']]],
  ['p', 'The menu (⋮) has **Save as PNG**, **Share image**, **Copy data as CSV** and **Download data**. CSV holds the plotted series (grid values for density plots).'],
  ['p', 'Log axes pan and zoom in log space. Zooming a function plot does not sample it again.'],
]);

G('limits', 'Limits and performance', 'What to expect from a phone.', [
  ['list', [
    'No 3D plots (plot3D calls say so).',
    'Plots are not stored between sessions; at most 40 are kept while the app is open.',
    'Expression strings are interpreted and slower than JS functions. 100 × 100 grids are instant; 400 × 400 take a moment.',
    'List plots handle tens of thousands of points; a joined line with more than about 8 000 sorted points is drawn as a min/max envelope.',
    'Field plots are linear only (no log axes).',
    'Function sampling is adaptive and detects poles and jumps heuristically; very narrow spikes between samples can be missed.',
    'Output stops at 20 000 lines; programs stop after the timeout (Settings).',
    'Everything is double precision when plotted, whatever number type math.js uses.']],
]);

G('storage', 'Storage, backup and updates', 'Where your programs live and how to keep them safe.', [
  ['list', [
    'Programs and settings live in the browser (IndexedDB) on this device only.',
    'Installing the app to the home screen makes Chrome treat the storage as persistent. Clearing Chrome\'s site data deletes everything.',
    '**Export all** (Settings or the footer of the Programs list) saves one JSON file; **Import** reads it or any .js files. Do this now and then.',
    'Each program also has Export as .js, Share and Copy in its ⋮ menu.',
    'When the app has an update it shows "Update ready – Reload". Bumping the cache version is how a new deployment reaches phones.']],
]);

G('troubleshooting', 'Troubleshooting', 'Common problems and fixes.', [
  ['table', ['Problem', 'Try'], [
    ['My plot is not there', 'Look in the Plots tab (bottom bar). A toast with View appears after a REPL plot.'],
    ['The plot is empty or flat', 'The data may be NaN or the range excludes it. Try `plotRange: "all"`; check the expression with print().'],
    ['"x is not defined"', 'In expression strings use the variable of that plot (see [[expressions]]). In JS code declare variables with const or let.'],
    ['Syntax error in an expression string', 'Strings use math.js syntax: `x^2`, `2x`, `sqrt(x)`. JS syntax like `Math.sin` only works in function form.'],
    ['Keyboard autocorrects my code', 'Turn off autocorrect/text correction in your keyboard settings (Gboard: Text correction).'],
    ['Code runs forever', 'Tap ■. Settings → Stop runaway code after… changes the timeout.'],
    ['0.1 + 0.2 looks like 0.30000000000000004', 'Output shows 14 digits by default, so this appears as 0.3; use BigNumber or Fraction for exact decimals.'],
    ['Programs disappeared', 'Chrome cleared its site data. Restore from an exported backup.'],
    ['App does not update', 'Reload when "Update ready" appears; otherwise close all app windows and reopen.']]],
]);

/* =====================================================================
   REFERENCE: curves
   ===================================================================== */
R('plot', 'Curves', 'Plot one or more functions of x over an interval, with adaptive sampling.', {
  sigs: ['plot(f, [a, b], options)', 'plot(f, a, b, options)', "plot(f, 'x', a, b, options)", 'plot([f, g, …], [a, b], options)'],
  data: [['p', '`f` is a math.js expression string (`"sin(x)/x"`), a JavaScript function (`x => …`) or a function defined in math mode. An array plots several curves. The optional name argument picks another variable, e.g. `plot("sin(t)", "t", 0, 6)`.']],
  opts: ['plotRange', 'plotLegends', 'filling', 'lineWidth', 'plotStyle', 'scope'],
  ret: RET,
  notes: [DOM, 'Sampling starts with 120 points and refines where the curve bends, up to about 6 000 points.', 'Poles and jumps (tan, 1/x, floor) are detected and the line is broken there.', 'With several curves and `plotLegends: true` the legend shows the expressions.'],
  ex: ["plot('sin(x)/x', [-20, 20], { title: 'sinc' })", "plot(['sin(x)', 'cos(x)'], [0, 2*pi], { plotLegends: true })", 'plot(x => Math.sin(1 / x), [0.005, 0.5])', "plot('x^2', [-2, 2], { filling: 'axis', plotStyle: 'tomato' })"],
  see: ['logPlot', 'parametricPlot', 'expressions'],
});
R('logPlot', 'Curves', 'Like plot, with a logarithmic y axis.', {
  sigs: ['logPlot(f, [a, b], options)'], data: [['p', 'Same arguments as [[plot]]. Values that are zero or negative are left out.']], opts: ['plotRange', 'plotLegends'], ret: RET,
  ex: ["logPlot('exp(x)', [0, 10])", "logPlot(['2^x', '3^x'], [0, 10], { plotLegends: true })"], see: ['plot', 'logLogPlot'] });
R('logLogPlot', 'Curves', 'Like plot, with logarithmic x and y axes. Power laws become straight lines.', {
  sigs: ['logLogPlot(f, [a, b], options)'], data: [['p', 'The range must be positive.']], opts: ['plotRange', 'plotLegends'], ret: RET,
  ex: ["logLogPlot(['x', 'x^2', 'x^3'], [0.1, 100], { plotLegends: true })"], see: ['plot', 'logLinearPlot'] });
R('logLinearPlot', 'Curves', 'Like plot, with a logarithmic x axis and a linear y axis.', {
  sigs: ['logLinearPlot(f, [a, b], options)'], data: [['p', 'The range must be positive.']], opts: ['plotRange', 'plotLegends'], ret: RET,
  ex: ["logLinearPlot('log(x)', [0.01, 100])"], see: ['plot', 'logLogPlot'] });
R('parametricPlot', 'Curves', 'Plot a curve given as x(t), y(t).', {
  sigs: ['parametricPlot([fx, fy], [t0, t1], options)', 'parametricPlot(t => [x, y], [t0, t1], options)', 'parametricPlot([[fx1, fy1], [fx2, fy2]], [t0, t1])'],
  data: [['p', 'Expression strings use `t`. Several curves: pass an array of [fx, fy] pairs. JS form: a function returning [x, y].']],
  opts: ['plotLegends', 'plotStyle', 'lineWidth', 'scope'], ret: RET,
  notes: ['1 200 samples per curve.', 'Axes use equal scaling, so circles look round.'],
  ex: ["parametricPlot(['cos(3 t)', 'sin(2 t)'], [0, 2*pi])", "parametricPlot(t => [t - Math.sin(t), 1 - Math.cos(t)], [0, 4*pi], { title: 'cycloid' })", "parametricPlot([['cos(t)', 'sin(t)'], ['2 cos(t)', '2 sin(t)']], [0, 2*pi])"],
  see: ['polarPlot', 'expressions'] });
R('polarPlot', 'Curves', 'Plot r as a function of the angle.', {
  sigs: ['polarPlot(r, [θ0, θ1], options)', 'polarPlot([r1, r2], [θ0, θ1], options)'],
  data: [['p', '`r` uses `t` (or `theta`) for the angle in radians. A JS function takes the angle: `t => 1 + Math.cos(t)`.']],
  opts: ['plotLegends', 'plotStyle', 'lineWidth', 'scope'], ret: RET, notes: ['Equal axis scaling.'],
  ex: ["polarPlot('1 + cos(t)', [0, 2*pi], { title: 'cardioid' })", "polarPlot(['sin(5 t)', 'cos(3 t)'], [0, 2*pi], { plotLegends: true })"], see: ['parametricPlot', 'listPolarPlot'] });

/* =====================================================================
   REFERENCE: lists
   ===================================================================== */
const LISTDATA = [['p', 'Flat list, pairs, two arrays, several lists, an object of named series or a matrix. See [[data-shapes]]. Missing values break the line.']];
const LISTOPT = ['joined', 'plotMarkers', 'filling', 'pointSize', 'lineWidth', 'plotRange', 'plotLegends', 'plotStyle'];
R('listPlot', 'Lists', 'Scatter plot of data from your own code.', {
  sigs: ['listPlot(data, options)', 'listPlot(xs, ys, options)'], data: LISTDATA, opts: LISTOPT, ret: RET,
  notes: ['Points by default; `joined: true` connects them (same as listLinePlot).', '`filling: "axis"` draws stems from the axis to each point.', 'Automatic range ignores far outliers; use `plotRange: "all"` to include them.'],
  ex: ['listPlot([3, 1, 4, 1, 5, 9, 2, 6])', 'const xs = range(0, 10, 0.5).toArray();\nlistPlot(xs, xs.map(x => Math.sin(x)), { filling: "axis", title: "stems" })', "listPlot({ a: [1, 2, 3], b: [3, 2, 1] }, { plotLegends: true, joined: true })"],
  see: ['listLinePlot', 'data-shapes'] });
R('listLinePlot', 'Lists', 'Line plot of data from your own code.', {
  sigs: ['listLinePlot(data, options)', 'listLinePlot(xs, ys, options)'], data: LISTDATA, opts: LISTOPT, ret: RET,
  ex: ['listLinePlot([1, 3, 2, 5, 4])', "listLinePlot(range(0, 6.3, 0.1).toArray().map(x => [x, Math.sin(x)]), { filling: 'axis', plotMarkers: true })"], see: ['listPlot', 'listStepPlot'] });
R('listStepPlot', 'Lists', 'Staircase line: each value holds until the next x.', {
  sigs: ['listStepPlot(data, options)'], data: LISTDATA, opts: ['plotMarkers', 'lineWidth', 'plotRange', 'plotLegends', 'plotStyle'], ret: RET,
  ex: ['listStepPlot([1, 3, 2, 5, 4, 4, 1])'], see: ['listLinePlot'] });
R('listLogPlot', 'Lists', 'List plot with a logarithmic y axis.', {
  sigs: ['listLogPlot(data, options)'], data: LISTDATA, opts: LISTOPT, ret: RET, notes: ['Zero and negative values are dropped.'],
  ex: ['listLogPlot([1, 2, 4, 8, 16, 32, 64], { joined: true })'], see: ['listLogLogPlot', 'listLogLinearPlot'] });
R('listLogLogPlot', 'Lists', 'List plot with logarithmic x and y axes.', {
  sigs: ['listLogLogPlot(data, options)'], data: LISTDATA, opts: LISTOPT, ret: RET, notes: ['x and y must be positive.'],
  ex: ['listLogLogPlot(range(1, 100).toArray().map(n => [n, n ** 2]), { joined: true })'], see: ['listLogPlot'] });
R('listLogLinearPlot', 'Lists', 'List plot with a logarithmic x axis and a linear y axis.', {
  sigs: ['listLogLinearPlot(data, options)'], data: LISTDATA, opts: LISTOPT, ret: RET,
  ex: ['listLogLinearPlot(range(1, 200).toArray().map(n => [n, Math.log(n)]), { joined: true })'], see: ['listLogPlot'] });
R('listPolarPlot', 'Lists', 'Plot data given as angle and radius.', {
  sigs: ['listPolarPlot(pairs, options)', 'listPolarPlot(radii, options)'],
  data: [['p', 'Pairs `[θ, r]` (radians), or a flat list of radii spread evenly over a full turn.']], opts: ['joined', 'plotRange', 'plotLegends', 'plotStyle'], ret: RET, notes: ['Equal axis scaling.'],
  ex: ['listPolarPlot([1, 2, 3, 2, 1, 2, 3, 2], { joined: true })', 'listPolarPlot(range(0, 6.3, 0.1).toArray().map(t => [t, 1 + t / 6]), { joined: true })'], see: ['polarPlot'] });

/* =====================================================================
   REFERENCE: charts and layering
   ===================================================================== */
R('histogram', 'Charts', 'Count how raw values are distributed.', {
  sigs: ['histogram(values, options)', 'histogram([values1, values2], options)', 'histogram({ name1: values1, … }, options)'],
  data: [['p', 'Raw numbers; non-numbers are ignored. Several datasets overlay as translucent bars on the same bins.']],
  opts: ['plotLegends'],
  extra: [['bins', "number | [edges] | 'auto'", 'auto', 'Number of equal bins, explicit edges, or automatic (Freedman–Diaconis, limited to 5–60 bins).'], ['binWidth', 'number', 'none', 'Width of each bin instead of a count.'], ['type', "'count' | 'probability' | 'pdf'", 'count', 'Bar height: counts, share of the data, or density (area 1).']],
  ret: RET,
  ex: ['histogram(Array.from({ length: 500 }, () => Math.random() + Math.random()), { bins: 20 })', "const a = Array.from({ length: 800 }, () => Math.random());\nconst b = Array.from({ length: 800 }, () => Math.random() ** 2);\nhistogram({ uniform: a, squared: b }, { bins: 15, plotLegends: true })"],
  see: ['barChart', 'show'] });
R('barChart', 'Charts', 'Bars for one value per category, single or grouped.', {
  sigs: ['barChart(values, options)', 'barChart([values1, values2], options)', 'barChart({ name1: values1, … }, options)'],
  data: [['p', 'One number per category. Several lists or an object become grouped bars; the object keys form the legend.']],
  opts: ['plotLegends', 'gridLines'], extra: [['labels (chartLabels)', '[strings]', '1, 2, 3 …', 'Category names under the bars.']], ret: RET,
  ex: ["barChart([3, 5, 4], { labels: ['A', 'B', 'C'] })", "barChart({ 2023: [3, 5, 4], 2024: [4, 6, 2] }, { labels: ['A', 'B', 'C'], plotLegends: true })"],
  see: ['histogram'] });
R('show', 'Layering', 'Overlay several plots on one set of axes.', {
  sigs: ['show(plotA, plotB, …, options)'],
  data: [['p', 'Plot objects returned by other plot functions (use `display: false` to keep the pieces out of the Plots tab). Options (last argument): title, axesLabel, plotRange, plotLegends, gridLines.']],
  opts: [], ret: 'The combined plot. The ranges are merged; the pieces must use the same axis scales.',
  notes: ['Pieces that were already shown are replaced by the combined plot.', 'Automatic colours are re-assigned in order.', 'You can combine curves, points, bars and fields.'],
  ex: ["const f = plot('sin(x)', [0, 6], { display: false });\nconst d = listPlot([[1, 0.8], [2, 0.9], [4, -0.7]], { display: false });\nshow(f, d, { title: 'curve and data', plotLegends: ['model', 'data'] })"],
  see: ['plotting'] });

/* =====================================================================
   REFERENCE: fields
   ===================================================================== */
const FN2 = [['p', '`f` is an expression in `x` and `y` (math.js syntax) or a function `(x, y) => z`. Ranges are `[x0, x1], [y0, y1]`.']];
R('contourPlot', 'Fields', 'Filled contour bands and level lines of z = f(x, y).', {
  sigs: ['contourPlot(f, [x0, x1], [y0, y1], options)'], data: FN2,
  opts: ['contours', 'colorFunction', 'colorRange', 'plotPoints', 'plotLegends', 'scope'],
  extra: [['contourShading', 'boolean', 'true', 'Fill the bands. false draws coloured lines only.'], ['contourLines', 'boolean', 'true', 'Draw the level lines on top of the bands.']], ret: RET,
  notes: ['A colour bar is drawn on the right.', 'Tap the plot in the viewer to read z at that point.'],
  ex: ["contourPlot('x^2 - y^2', [-2, 2], [-2, 2], { contours: 12 })", "contourPlot((x, y) => Math.sin(x) * Math.cos(y), [-3, 3], [-3, 3], { contours: [-0.5, 0, 0.5], colorFunction: 'coolwarm' })", "contourPlot('x^2 + y^2', [-2, 2], [-2, 2], { contourShading: false })"],
  see: ['densityPlot', 'fields', 'colors'] });
R('densityPlot', 'Fields', 'Smooth colour map of z = f(x, y).', {
  sigs: ['densityPlot(f, [x0, x1], [y0, y1], options)'], data: FN2, opts: ['colorFunction', 'colorRange', 'plotPoints', 'plotLegends', 'scope'], ret: RET,
  ex: ["densityPlot('sin(3 x) * cos(3 y)', [-2, 2], [-2, 2], { colorFunction: 'coolwarm' })", "densityPlot((x, y) => Math.exp(-(x*x + y*y)), [-2, 2], [-2, 2], { colorFunction: 'magma' })"],
  see: ['contourPlot', 'listDensityPlot'] });
R('regionPlot', 'Fields', 'Shade the region where a condition is true.', {
  sigs: ['regionPlot(condition, [x0, x1], [y0, y1], options)', 'regionPlot([c1, c2, …], [x0, x1], [y0, y1], options)'],
  data: [['p', 'A condition is a math.js string such as `"x^2 + y^2 < 1"` (use `and`, `or`, `not`) or a function `(x, y) => boolean`. Several conditions get their own colour and legend.']],
  opts: ['plotStyle', 'plotPoints', 'plotLegends', 'scope'], ret: RET, notes: ['Equal axis scaling. The default grid is 160 × 160; raise `plotPoints` for smoother edges.'],
  ex: ["regionPlot('x^2 + y^2 < 1', [-2, 2], [-2, 2])", "regionPlot(['x^2 + y^2 < 4', 'x > y^2'], [-3, 3], [-3, 3], { plotLegends: true })", "regionPlot('sin(x) > y and y > -1', [-4, 4], [-3, 3])"],
  see: ['fields'] });
R('vectorPlot', 'Fields', 'Arrows for a vector field (fx, fy).', {
  sigs: ['vectorPlot([fx, fy], [x0, x1], [y0, y1], options)', 'vectorPlot((x, y) => [fx, fy], [x0, x1], [y0, y1], options)'],
  data: [['p', 'Components as expressions in x and y, or one function returning [fx, fy].']],
  opts: ['colorFunction', 'plotStyle', 'plotLegends', 'scope'], extra: [['vectorPoints', 'number | [nx, ny]', '14', 'Arrows per axis (2 to 60).']], ret: RET,
  notes: ['Arrow length is proportional to magnitude; colour shows magnitude (colour bar). `colorFunction: false` gives single-colour arrows.', 'Equal axis scaling.'],
  ex: ["vectorPlot(['-y', 'x'], [-3, 3], [-3, 3])", "vectorPlot((x, y) => [Math.sin(y), Math.cos(x)], [-3, 3], [-3, 3], { vectorPoints: 18, colorFunction: 'magma' })", "vectorPlot(['2 x', '2 y'], [-2, 2], [-2, 2], { colorFunction: false, plotStyle: 'orange' })"],
  see: ['streamPlot', 'listVectorPlot'] });
R('streamPlot', 'Fields', 'Streamlines (flow lines) of a vector field.', {
  sigs: ['streamPlot([fx, fy], [x0, x1], [y0, y1], options)'],
  data: [['p', 'Same field arguments as [[vectorPlot]]. Lines follow the direction of the field; arrowheads show the way.']],
  opts: ['plotStyle', 'plotLegends', 'scope'], extra: [['streamPoints', 'number', '14', 'Seed points per axis (3 to 40); more gives denser lines.']], ret: RET,
  notes: ['Lines never get closer than about 1/48 of the plot, so the picture stays readable.', 'Equal axis scaling.'],
  ex: ["streamPlot(['y', '-sin(x) - 0.3 y'], [-6, 6], [-4, 4], { title: 'damped pendulum' })", "streamPlot(['x', '-y'], [-3, 3], [-3, 3], { streamPoints: 10 })"],
  see: ['vectorPlot'] });

const GRID = [['p', 'An array of rows; row 0 is the bottom. Use `dataRange` to place the grid. `[x, y, z]` triples are also accepted (interpolated if not on a regular grid). See [[fields]].']];
R('listContourPlot', 'Fields', 'Contour bands of grid data.', {
  sigs: ['listContourPlot(grid, options)'], data: GRID, opts: ['dataRange', 'dataFormat', 'contours', 'colorFunction', 'colorRange', 'plotLegends'],
  extra: [['contourShading', 'boolean', 'true', 'false draws coloured lines only.'], ['contourLines', 'boolean', 'true', 'Level lines on top of the bands.']], ret: RET,
  ex: ["const g = [];\nfor (let j = 0; j < 30; j++) { const r = []; for (let i = 0; i < 30; i++) r.push(Math.hypot(i - 15, j - 15)); g.push(r); }\nlistContourPlot(g, { contours: 8 })"],
  see: ['contourPlot', 'fields'] });
R('listDensityPlot', 'Fields', 'Colour map of grid data or scattered {x, y, z} samples.', {
  sigs: ['listDensityPlot(grid, options)', 'listDensityPlot([[x, y, z], …], options)'], data: GRID, opts: ['dataRange', 'dataFormat', 'colorFunction', 'colorRange', 'plotLegends'], ret: RET,
  notes: ['Scattered triples (not on a regular grid) are interpolated with inverse-distance weighting onto an 80 × 80 grid; limit 5 000 points.'],
  ex: ["listDensityPlot([[1, 2, 3, 4], [2, 3, 4, 5], [3, 4, 5, 6], [4, 5, 6, 7]], { colorFunction: 'gray' })", "listDensityPlot([[1, 2, 3], [4, 5, 6], [7, 8, 9]], { dataFormat: 'grid' })", "const pts = Array.from({ length: 200 }, () => { const x = Math.random() * 4 - 2, y = Math.random() * 4 - 2; return [x, y, x * y]; });\nlistDensityPlot(pts)"],
  see: ['densityPlot', 'fields'] });
R('listVectorPlot', 'Fields', 'Arrows for vectors given on a grid or at points.', {
  sigs: ['listVectorPlot(grid, options)', 'listVectorPlot([[[x, y], [dx, dy]], …], options)'],
  data: [['p', 'A grid whose cells are `[dx, dy]` (row 0 at the bottom, place it with `dataRange`), or a list of point/vector pairs.']],
  opts: ['dataRange', 'colorFunction', 'plotStyle', 'plotLegends'], ret: RET,
  ex: ["const v = Array.from({ length: 10 }, (_, j) => Array.from({ length: 10 }, (_, i) => [j - 5, 5 - i]));\nlistVectorPlot(v, { dataRange: [[-5, 5], [-5, 5]] })"],
  see: ['vectorPlot'] });
R('listStreamPlot', 'Fields', 'Streamlines through vectors given on a grid.', {
  sigs: ['listStreamPlot(grid, options)'], data: [['p', 'Same grid of `[dx, dy]` cells as [[listVectorPlot]]; the field is interpolated between cells.']],
  opts: ['dataRange', 'plotStyle'], extra: [['streamPoints', 'number', '14', 'Seed points per axis.']], ret: RET,
  ex: ["const v = Array.from({ length: 12 }, (_, j) => Array.from({ length: 12 }, (_, i) => [j - 6, 6 - i]));\nlistStreamPlot(v, { dataRange: [[-6, 6], [-6, 6]] })"],
  see: ['streamPlot'] });

/* ---------- lookup ---------- */
const byId = {};
for (const p of pages) byId[p.id.toLowerCase()] = p;
const ALIAS = {};
for (const p of pages) if (p.ref) ALIAS[p.id[0].toUpperCase() + p.id.slice(1)] = p.id;
window.MM_DOCS = {
  pages,
  find(name) { if (!name) return null; name = String(name); return byId[name.toLowerCase()] || byId[(ALIAS[name] || '').toLowerCase()] || null; },
};
})();
