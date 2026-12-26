// CSS của thư viện sách. Màu lấy từ token chung (ui-polish.css), màu môn qua data-subject.
export default `
.bk { --bk-canvas:#FCF9F2; --bk-trap:#BE123C; --bk-trap-bg:#FFF1F2; --bk-ok:#047857; --bk-ok-bg:#ECFDF5; --bk-c:var(--subject-solid, var(--accent)); --bk-tap:36px; color:var(--text-primary); font-family:var(--font-sans); font-size:15px; line-height:1.6; }
html.dark .bk { --bk-canvas:#161A20; --bk-trap:#FDA4AF; --bk-trap-bg:rgba(190,18,60,.16); --bk-ok:#6EE7B7; --bk-ok-bg:rgba(5,150,105,.16); --bk-c:var(--subject-ink, var(--accent)); }
@media (any-pointer: coarse) { .bk { --bk-tap:44px; } }
.bk *, #bk-print * { box-sizing:border-box; }
.bk h2, .bk h3, .bk p, .bk ul, .bk ol, .bk dl, .bk dd { margin:0; }
.bk h3 { font-size:16.5px; font-weight:700; line-height:1.4; text-wrap:balance; }
.bk .bk-sub { margin-top:8px; color:var(--bk-trap); }
.bk .katex { font-size:1.06em; }
.bk .katex-display { margin:10px 0; overflow-x:auto; overflow-y:hidden; padding:2px 0; }
.bk button, .bk summary { cursor:pointer; touch-action:manipulation; }
.bk button:disabled { cursor:default; }
.bk :focus-visible { outline:2px solid var(--accent); outline-offset:2px; }
.bk kbd, .bk-num, .bk-code { font-family:var(--font-mono, 'JetBrains Mono', monospace); font-variant-numeric:tabular-nums; }
.bk kbd { font-size:12px; padding:1px 5px; border:1px solid var(--border-color); border-radius:4px; background:var(--bg-subtle); }
.bk-code { font-size:.86em; color:var(--bk-c); font-weight:600; }
.bk-dim, .bk small { color:var(--text-secondary); font-size:13.5px; }
.bk small { display:block; }
.bk-en { display:block; font-size:.86em; font-weight:500; color:var(--text-secondary); }
.bk-grow { flex:1; min-width:0; text-align:left; }
.bk-row { display:flex; flex-wrap:wrap; align-items:center; gap:8px; }
.bk-between { justify-content:space-between; }
.bk-shelf, .bk-hub, .bk-panel, .bk-hub #bk-hub-list { display:flex; flex-direction:column; gap:14px; }

.bk-card { background:var(--bg-card); border:1.5px solid var(--border-color); border-radius:12px; padding:16px; display:flex; flex-direction:column; gap:10px; min-width:0; }
.bk-card > header { display:flex; justify-content:space-between; align-items:flex-start; gap:10px; }
.bk-card.is-trap { border-left:4px solid var(--bk-trap); }
.bk-btn, .bk-pill { min-height:var(--bk-tap); display:inline-flex; align-items:center; justify-content:center; gap:6px; padding:6px 12px; border:1px solid var(--border-color); border-radius:8px; background:var(--bg-card); color:var(--text-primary); font-size:13.5px; font-weight:600; line-height:1.3; }
.bk-btn:hover:not(:disabled), .bk-pill:hover { background:var(--bg-hover); }
.bk-btn:disabled { opacity:.5; }
.bk-btn[aria-pressed="true"] { background:var(--accent-soft); border-color:var(--accent-border, var(--accent)); color:var(--accent); }
.bk-btn.is-main { background:var(--accent); border-color:var(--accent); color:var(--accent-contrast, #fff); }
.bk-btn.is-main:hover:not(:disabled) { background:var(--accent-hover, var(--accent)); }
.bk-btn.is-warn, .bk-tag.is-warn { color:#92400E; background:#FEF3C7; border-color:#FDE68A; }
html.dark .bk-btn.is-warn, html.dark .bk-tag.is-warn { color:#FCD34D; background:rgba(217,119,6,.18); border-color:rgba(252,211,77,.35); }
.bk-pill { border-radius:999px; font-weight:500; }
.bk-pill[data-subject] { background:var(--subject-soft); border-color:var(--subject-border); color:var(--subject-ink); }
.bk-pill[aria-pressed="true"] { background:var(--subject-solid, var(--accent)); border-color:transparent; color:#fff; font-weight:600; }
html.dark .bk-pill:not([data-subject])[aria-pressed="true"] { color:var(--accent-contrast, #fff); }
html.dark .bk-reader .bk-pill[aria-pressed="true"]:not([data-subject]) { color:#fff; }
.bk-link { min-height:var(--bk-tap); padding:4px 0; background:none; border:0; color:var(--accent); font-size:13.5px; font-weight:600; text-align:left; }
.bk-link:hover { text-decoration:underline; }
.bk-tag { display:inline-block; flex-shrink:0; padding:2px 8px; border:1px solid var(--subject-border, var(--border-color)); border-radius:6px; background:var(--subject-soft, var(--bg-subtle)); color:var(--subject-ink, var(--text-secondary)); font-size:12.5px; font-weight:600; }
.bk-input { width:100%; min-height:max(40px, var(--bk-tap)); padding:8px 12px; border:1.5px solid var(--border-color); border-radius:8px; background:var(--bg-card); color:var(--text-primary); font-size:16px; }
.bk-field { display:flex; flex-direction:column; gap:4px; font-size:13.5px; font-weight:600; min-width:0; }
.bk-fields { display:grid; grid-template-columns:repeat(auto-fit, minmax(min(220px, 100%), 1fr)); gap:12px; }
.bk-check { display:inline-flex; align-items:center; gap:8px; min-height:var(--bk-tap); font-size:13.5px; cursor:pointer; }
.bk-check input { width:18px; height:18px; accent-color:var(--accent); }
.bk-seg { display:inline-flex; border:1px solid var(--border-color); border-radius:8px; overflow:hidden; background:var(--bg-card); }
.bk-seg button { min-height:var(--bk-tap); padding:4px 12px; border:0; background:none; color:var(--text-secondary); font-size:13.5px; font-weight:600; }
.bk-seg button + button { border-left:1px solid var(--border-color); }
.bk-seg button[aria-pressed="true"] { background:var(--accent-soft); color:var(--accent); }
.bk-seg button:focus-visible { outline-offset:-2px; }
.bk-marks { display:flex; flex-shrink:0; }
.bk-marks button { width:var(--bk-tap); height:var(--bk-tap); border:0; border-radius:8px; background:none; font-size:16px; filter:grayscale(1); opacity:.5; }
.bk-marks button:hover { background:var(--bg-hover); opacity:.9; }
.bk-marks button[aria-pressed="true"] { filter:none; opacity:1; background:var(--mark-yellow, var(--bg-subtle)); }
.bk-empty { padding:24px 16px; border:1.5px dashed var(--border-color); border-radius:12px; display:flex; flex-direction:column; gap:10px; align-items:flex-start; }
.bk-empty p { color:var(--text-secondary); max-width:65ch; }
.bk-mastery { display:flex; align-items:center; gap:10px; font-size:13.5px; }
.bk-bar { flex:1; height:6px; border-radius:99px; background:var(--bg-hover); overflow:hidden; }
.bk-bar i { display:block; height:100%; border-radius:99px; background:var(--subject-color, var(--accent)); }

.bk-books { display:grid; grid-template-columns:repeat(auto-fill, minmax(min(320px, 100%), 1fr)); gap:14px; align-items:start; }
.bk-book { border-color:var(--subject-border); }
.bk-book > header { justify-content:flex-start; }
.bk-icon { width:42px; height:42px; flex-shrink:0; display:grid; place-items:center; border-radius:10px; background:var(--subject-soft); font-size:21px; }
.bk-list { list-style:none; padding:0; display:flex; flex-direction:column; }
.bk-list li { border-top:1px solid var(--border-color); }
.bk-list li:first-child { border-top:0; }
.bk-list button, .bk-list [data-hit] { width:100%; min-height:44px; display:flex; align-items:center; gap:10px; padding:8px 6px; border:0; background:none; color:inherit; font-size:14.5px; cursor:pointer; }
.bk-list button:hover, .bk-list [data-hit]:hover { background:var(--bg-hover); }
.bk-list b { font-weight:600; overflow-wrap:anywhere; }
.bk-resume { width:100%; display:flex; align-items:center; gap:14px; padding:14px 16px; border:1.5px solid var(--subject-border); border-radius:12px; background:var(--subject-soft); color:var(--subject-ink); font-size:15px; }
.bk-resume small { color:inherit; }

.book-studio-shell.bk-reader { overflow:visible; background:var(--bk-canvas); border:1.5px solid var(--border-color); border-radius:12px; }
.bk-top { padding:12px 16px; display:flex; flex-direction:column; gap:10px; }
.bk-top h2 .bk-en { font-size:15px; }
.bk-tabs { position:sticky; top:var(--bk-sticky, 0px); z-index:5; display:flex; overflow-x:auto; overscroll-behavior-x:contain; background:var(--bk-canvas); border-block:1px solid var(--border-color); scrollbar-width:none; }
.bk-tabs::-webkit-scrollbar { display:none; }
.bk-tabs button { flex:1 0 auto; min-height:44px; padding:8px 14px; border:0; border-bottom:3px solid transparent; background:none; color:var(--text-secondary); font-size:14px; font-weight:600; white-space:nowrap; }
.bk-tabs button:hover { color:var(--text-primary); }
.bk-tabs button[aria-selected="true"] { color:var(--bk-c); border-bottom-color:var(--bk-c); }
.bk-tabs button:focus-visible { outline-offset:-3px; }
.bk-panel { padding:16px; min-height:50vh; }
.bk-foot { position:sticky; bottom:var(--bk-nav, 0px); z-index:4; display:flex; align-items:center; justify-content:space-between; gap:8px; padding:8px 16px; border-top:1px solid var(--border-color); border-radius:0 0 12px 12px; background:var(--bk-canvas); }
@media (max-width:767px) { .bk-top > .bk-chips { flex-wrap:nowrap; overflow-x:auto; margin-inline:-16px; padding-inline:16px; } .bk-chips > * { flex-shrink:0; } .bk-keys { display:none; } .bk-panel { padding:12px 10px; } }
@media (hover:none) { .bk-keys { display:none; } }

.bk-prose { max-width:72ch; font-size:16px; line-height:1.7; overflow-wrap:break-word; }
.bk .bk-prose > * + * { margin-top:.75em; }
.bk-prose ul { padding-left:1.3em; list-style:disc; } .bk-prose ol { padding-left:1.5em; list-style:decimal; }
.bk .bk-prose li + li { margin-top:.3em; }
.bk-prose h4 { font-weight:700; }
.bk mark { background:var(--mark-yellow, #FEF3C7); color:var(--mark-yellow-ink, #92400E); border-radius:3px; padding:0 3px; }
.bk-duo { display:grid; grid-template-columns:repeat(auto-fit, minmax(min(340px, 100%), 1fr)); gap:12px 24px; }
.bk-duo > [lang="en"] { color:var(--text-secondary); }
.bk-section, .bk-panel > .bk-card { scroll-margin-top:calc(var(--bk-sticky, 0px) + 60px); }
.bk-cloze { display:inline; min-width:56px; padding:3px 10px; border:1.5px solid var(--bk-c); border-radius:6px; background:var(--bk-c); color:var(--bg-card); font:inherit; font-weight:600; line-height:1.4; }
.bk-cloze.is-open { background:var(--subject-soft, var(--accent-soft)); color:var(--subject-ink, var(--accent)); border-color:var(--subject-border, var(--border-color)); padding:1px 6px; }
@media (any-pointer: coarse) { .bk-cloze:not(.is-open) { padding:8px 16px; } }
.bk-trap-inline, .bk-trap { color:var(--bk-trap); }
.bk-trap-inline { display:block; margin:8px 0; padding:8px 12px; border-left:4px solid var(--bk-trap); background:var(--bk-trap-bg); }
.bk-trap { padding:8px 12px; border-left:4px solid var(--bk-trap); background:var(--bk-trap-bg); font-size:14.5px; }
.bk-example { padding:12px; border-radius:8px; background:var(--bg-subtle); display:flex; flex-direction:column; gap:8px; align-items:flex-start; }
.bk-example > * { max-width:100%; }
.bk-solution, .bk-answer { padding-top:8px; border-top:1px solid var(--border-color); }
.bk-read { border-top:1px solid var(--border-color); padding-top:6px; }
.bk-toc { display:flex; flex-wrap:wrap; gap:6px; }
.bk-toc button { min-height:var(--bk-tap); padding:4px 10px; border:1px solid var(--border-color); border-radius:8px; background:var(--bg-card); color:var(--text-secondary); font-size:13.5px; text-align:left; }
.bk .bk-chain { list-style:none; padding:0; display:flex; flex-wrap:wrap; gap:6px 0; }
.bk-chain li { display:flex; align-items:center; padding:4px 10px; border-radius:6px; background:var(--subject-soft); color:var(--subject-ink); font-size:14px; }
.bk-chain li + li { margin-left:26px; position:relative; }
.bk-chain li + li::before { content:"→"; position:absolute; left:-20px; color:var(--text-secondary); }
.bk-gloss { display:grid; grid-template-columns:repeat(auto-fill, minmax(min(340px, 100%), 1fr)); gap:10px; }
.bk-gloss > div { padding:12px; border:1px solid var(--border-color); border-radius:10px; background:var(--bg-card); }
.bk-gloss dt b { color:var(--bk-c); } .bk-gloss dd { font-size:14.5px; }
#bk-gloss-q { flex:1 1 220px; width:auto; }

.bk-scroll { max-width:100%; overflow-x:auto; -webkit-overflow-scrolling:touch; }
.bk-scroll table { width:100%; border-collapse:collapse; font-size:14.5px; }
.bk-scroll th, .bk-scroll td { padding:8px 10px; border:1px solid var(--border-color); text-align:left; vertical-align:top; font-weight:400; min-width:110px; }
.bk-scroll thead th { background:var(--bg-subtle); font-weight:600; }
.bk-scroll tbody th { font-weight:500; }
.bk-cheats { display:grid; grid-template-columns:repeat(auto-fill, minmax(min(420px, 100%), 1fr)); gap:14px; align-items:start; }
.formula-drawer-panel .bk-cheats { grid-template-columns:minmax(0, 1fr); }
.bk-cheat { border-top:3px solid var(--subject-color); }
.bk-cheat h3 { margin-top:4px; }
.bk-mask { width:100%; min-height:var(--bk-tap); border:0; border-radius:6px; background:var(--bk-c); color:var(--bg-card); font-size:13.5px; font-weight:600; }
.bk-rehide { border:0; background:none; color:var(--accent); font-size:12.5px; text-decoration:underline; min-height:28px; }
.bk-helper, .bk-menu { border:1px solid var(--border-color); border-radius:8px; background:var(--bg-card); }
.bk-helper summary, .bk-menu summary { min-height:var(--bk-tap); display:flex; align-items:center; padding:4px 12px; font-size:13.5px; font-weight:600; }
.bk-tools { display:flex; flex-wrap:wrap; align-items:flex-start; gap:8px; }
.bk-tools details[open] { flex-basis:100%; }
.bk-menu > .bk-row { padding:0 12px 12px; }
.bk-helper-body { padding:0 12px 12px; display:grid; gap:10px; max-height:46vh; overflow-y:auto; }
.bk-conv { display:grid; grid-template-columns:minmax(90px, 1fr) 96px; gap:4px 8px; align-items:end; font-size:13.5px; font-weight:600; }
.bk-conv output { grid-column:1 / -1; font-size:14px; }
@media (min-width:640px) { .bk-helper-body { grid-template-columns:1fr 1fr; } .formula-drawer-panel .bk-helper-body { grid-template-columns:1fr; } }
.bk-approx > div { display:flex; flex-wrap:wrap; gap:4px 16px; font-size:14px; }
#formula-drawer-tools { display:flex; flex-direction:column; gap:8px; }
#formula-drawer-tabs.bk-row { flex-wrap:nowrap; overflow-x:auto; } #formula-drawer-tabs .bk-pill { flex-shrink:0; }

.bk-passage { max-height:40vh; overflow-y:auto; padding:12px; border-radius:8px; background:var(--bg-subtle); }
.bk .bk-options { list-style:none; padding:0; display:flex; flex-direction:column; gap:8px; }
.bk-options button { width:100%; min-height:48px; display:flex; align-items:center; gap:12px; padding:10px 14px; border:1.5px solid var(--border-color); border-radius:10px; background:var(--bg-card); color:inherit; font-size:15.5px; text-align:left; }
.bk-options button > span { min-width:0; overflow-x:auto; }
.bk-options button:hover:not(:disabled) { border-color:var(--accent); background:var(--accent-soft); }
.bk-options button em { font-style:normal; font-weight:700; }
.bk-options .is-right { border-color:var(--bk-ok); background:var(--bk-ok-bg); } .bk-options .is-right em { color:var(--bk-ok); }
.bk-options .is-wrong { border-color:var(--bk-trap); background:var(--bk-trap-bg); } .bk-options .is-wrong em { color:var(--bk-trap); }
.bk-note { padding:4px 14px 2px 40px; font-size:14px; color:var(--text-secondary); }
.bk-explain { padding-top:10px; border-top:1px solid var(--border-color); }
.bk-blind { padding:24px; border:1.5px dashed var(--border-color); border-radius:10px; display:flex; flex-direction:column; align-items:center; gap:10px; text-align:center; }
.bk-blind .bk-num { font-size:22px; }
.bk-score { font-size:18px; } .bk-score b { font-size:30px; }

.bk-pal { position:fixed; inset:0; z-index:99999; display:flex; justify-content:center; align-items:flex-start; padding:max(10vh, env(safe-area-inset-top)) 12px 12px; background:rgba(15,23,42,.45); }
.bk-pal-box { width:min(640px, 100%); max-height:75vh; display:flex; flex-direction:column; border-radius:12px; background:var(--bg-card); border:1.5px solid var(--border-color); overflow:hidden; }
.bk-pal-top { display:flex; gap:8px; padding:10px; border-bottom:1px solid var(--border-color); }
.bk-pal .bk-list { overflow-y:auto; padding:4px 8px; }
.bk-pal [aria-selected="true"] { background:var(--accent-soft); }

#bk-print { display:none; }
@media print {
  @page { size:A4; margin:11mm; }
  body.bk-printing { background:#fff !important; padding:0 !important; }
  body.bk-printing > *:not(#bk-print) { display:none !important; }
  body.bk-printing #bk-print { display:block; --bg-card:#fff; --bg-subtle:#fff; --bg-hover:#fff; --border-color:#CBD5E1; --text-primary:#0F172A; --text-secondary:#334155; --subject-soft:#fff; --subject-ink:#0F172A; --mark-yellow:#fff; --mark-yellow-ink:#0F172A; --bk-trap:#BE123C; --bk-trap-bg:#fff; background:#fff !important; color:#0F172A; font-size:9.5pt; line-height:1.4; }
  #bk-print header h1 { font-size:14pt; font-weight:700; } #bk-print > header { margin-bottom:4mm; }
  #bk-print .bk-cheats { display:block; columns:2; column-gap:5mm; }
  #bk-print .bk-card { display:block; break-inside:avoid; margin:0 0 4mm; padding:2.5mm; border-width:1px; border-radius:2mm; }
  #bk-print .bk-card > * + * { margin-top:1.5mm; }
  #bk-print .bk-card.is-trap { border-left:4px solid var(--bk-trap); }
  #bk-print .katex-display { overflow:visible; } #bk-print .katex-display > .katex { white-space:normal; }
  #bk-print h3 { font-size:10.5pt; } #bk-print .bk-prose, #bk-print .bk-trap, #bk-print .bk-dim, #bk-print table { font-size:9pt; line-height:1.4; }
  #bk-print mark { padding:0; font-weight:700; }
  #bk-print .bk-scroll { overflow:visible; } #bk-print th, #bk-print td { min-width:0; padding:1mm 1.5mm; }
  #bk-print .bk-duo { display:block; }
}
`;
