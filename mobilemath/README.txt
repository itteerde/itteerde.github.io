MobileMath – math.js REPL + JavaScript programs for mobile Chrome

Local test:   cd mobilemath && python3 -m http.server 8000   ->  http://localhost:8000
Phone:        host the folder on any static HTTPS host (GitHub Pages, Netlify, Cloudflare Pages),
              open it in Chrome, menu -> "Install app" / "Add to Home screen".
Updating:     edit files, bump VERSION in sw.js, redeploy. The app shows an "Update ready - Reload" toast.
Backups:      programs live in this browser only (IndexedDB). Use Settings -> Export all now and then.
math.js:      math.js (15.3.0) is your uploaded file, unmodified; swap it for another build if you like.

Plotting (v2)
  Plots appear in the Plots tab. From a program or the REPL call, e.g.:
    listPlot(ys)  listPlot(xs, ys)  listPlot([[x,y],...])  listLinePlot  listStepPlot
    listLogPlot  listLogLogPlot  listLogLinearPlot  listPolarPlot
    plot(f, [a,b])  logPlot  logLogPlot  logLinearPlot  parametricPlot  polarPlot
    histogram  barChart  show(plotA, plotB)
  f is a math.js expression string, a math.js function, or a JS function; every function also
  exists with Wolfram capitalisation (Plot, ListPlot, Histogram, Show, ...).
  Options: title, axesLabel, plotRange, plotLegends, joined, filling, gridLines, plotStyle, ...
Files: index.html style.css app.js plotview.js worker.js plotapi.js sw.js manifest.json math.js icons

Field plots (v3)
    contourPlot  densityPlot  regionPlot  vectorPlot  streamPlot            (f in x and y over [x0,x1],[y0,y1])
    listContourPlot  listDensityPlot  listVectorPlot  listStreamPlot        (grid rows = y upward, columns = x;
                                                                              dataRange: [[x0,x1],[y0,y1]]; {x,y,z} points are interpolated)
  Options: contours (number or list of levels), colorFunction ('viridis','magma','coolwarm','gray','rainbow'),
           colorRange, plotPoints, vectorPoints, streamPoints, plotLegends: false hides the colour bar.

Documentation and examples (v4)
  Help (the ? buttons, ":help", ":help plot", help("listPlot") in code) - docs.js holds the guides and one reference page per plot function.
  Examples (Programs tab -> Examples) - examples.js holds the bundled read-only example programs; "Save a copy" adds one to your list.
  Both files are plain data. Add a page with G(...) / R(...) in docs.js, an example with E(...) in examples.js.
  Test: every example and every runnable help snippet is executed by a Node script during development; re-run it after changing options.
