MobileMath – math.js REPL + JavaScript programs for mobile Chrome

Local test:   cd mobilemath && python3 -m http.server 8000   ->  http://localhost:8000
Phone:        host the folder on any static HTTPS host (GitHub Pages, Netlify, Cloudflare Pages),
              open it in Chrome, menu -> "Install app" / "Add to Home screen".
Updating:     edit files, bump VERSION in sw.js, redeploy. The app shows an "Update ready - Reload" toast.
Backups:      programs live in this browser only (IndexedDB). Use Settings -> Export all now and then.
math.js:      math.js (15.3.0) is your uploaded file, unmodified; swap it for another build if you like.
