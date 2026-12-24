# IMAT Arena — Project Rules
- Inspect existing repo structure (`package.json`, `index.html`, `src/`, `public/`, existing `sw.js`) and match the codebase's actual language/framework conventions. Respect the existing lockfile (`bun.lock` or `package-lock.json`); do NOT introduce a second lockfile.
- Theme & UX: Calm dark mode, responsive Desktop and iPad Safari (touch-friendly, `ResizeObserver`, crisp math/chemical formulas).
- 3D/WebGL: Always lazy-load Three.js scenes, handle `webglcontextlost` with a clean 2D SVG fallback, and call `renderer.dispose()` plus dispose geometries/materials on tab unmount.
- Fullscreen diagrams: Expanded/fullscreen view must render in a top-level Portal/Overlay (`position: fixed; inset: 0; z-index: 99999`) above all sidebars and floating widgets, with Close button and `Esc` support.
- Active recall standard for every lab: Bilingual `VI | EN | Song ngữ` toggle, IMAT Exam Trap callout box, 1-sentence Feynman Check (30s) toggle, and direct browser `.tsv` download for Anki (Front, Back, Tags; no Python scripts).
- Architecture: Keep data in dedicated data files, pure math/chemistry helpers separated from UI/3D views, and each simulator modularized so single files stay manageable.
- After edits: Bump `CACHE_NAME` by +1 in `sw.js` / `public/sw.js` (whichever exists) and register any new static files added under `public/` in `SHELL_ASSETS`; wire matching `Mở Lab` deep-links in `Lộ trình IMAT × THPTQG` if present; run `npm run build` to verify.
- Do NOT run `git commit` or `git push`; the queue runner script handles commits.