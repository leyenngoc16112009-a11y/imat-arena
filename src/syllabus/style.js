// Kiểu dáng của Lộ trình, chỉ dùng token màu của giao diện.
export default `
  .syl { display:grid; gap:20px; color:var(--text-primary); }
  .syl [hidden] { display:none !important; }
  .syl-card { background:var(--bg-card); border:1px solid var(--border-color); border-radius:16px; padding:18px 20px; }
  .syl-head { display:flex; flex-wrap:wrap; gap:12px; align-items:flex-start; justify-content:space-between; }
  .syl h1 { font-size:22px; line-height:1.3; font-weight:700; margin:0; }
  .syl h2 { font-size:17px; font-weight:700; margin:0; }
  .syl-sub { font-size:14px; color:var(--text-secondary); margin:4px 0 0; }
  .syl-row-btns { display:flex; flex-wrap:wrap; gap:8px; }
  .syl-btn { display:inline-flex; align-items:center; justify-content:center; gap:6px; min-height:44px; padding:8px 14px; border:1px solid var(--border-color); border-radius:10px; background:var(--bg-card); color:var(--text-primary); font-size:14px; font-weight:600; white-space:nowrap; cursor:pointer; touch-action:manipulation; }
  .syl-btn:hover { background:var(--bg-subtle); }
  .syl-btn.is-main { background:var(--accent); border-color:var(--accent); color:var(--accent-contrast); }
  .syl button:focus-visible, .syl input:focus-visible, .syl textarea:focus-visible { outline:2px solid var(--accent); outline-offset:2px; }
  #syl-root { container-type:inline-size; }
  .syl-total { display:flex; align-items:center; gap:24px; margin:16px 0; }
  .syl-total b { font-size:38px; line-height:1; font-weight:700; font-variant-numeric:tabular-nums; white-space:nowrap; }
  .syl-total b small { font-size:16px; font-weight:600; color:var(--text-secondary); }
  .syl-total > span { font-size:13px; color:var(--text-secondary); } .syl-total > span b { display:block; margin-bottom:6px; color:var(--text-primary); }
  .syl-total div { flex:1; min-width:0; }
  .syl-total p { font-size:14px; color:var(--text-secondary); margin:0 0 8px; }
  .syl-bar { display:block; height:8px; border-radius:4px; background:var(--bg-hover); overflow:hidden; }
  .syl-bar i { display:block; height:100%; width:100%; background:var(--accent); transform-origin:left; transition:transform .25s ease; }
  .syl-subjects { display:grid; grid-template-columns:repeat(5,minmax(0,1fr)); gap:8px 16px; }
  .syl-subject { min-height:44px; padding:8px 0; text-align:left; background:none; border:0; cursor:pointer; color:inherit; }
  .syl-subject span { display:flex; justify-content:space-between; gap:8px; font-size:14px; font-weight:600; }
  .syl-subject small { display:block; font-size:12px; color:var(--text-secondary); margin:2px 0 8px; }
  .syl-next h2 { margin-bottom:4px; }
  .syl-next ol { list-style:none; margin:10px 0 0; padding:0; }
  .syl-next li { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:10px 0; border-top:1px solid var(--border-color); }
  .syl-next li:last-child { padding-bottom:0; }
  .syl-next strong { display:block; font-size:15.5px; font-weight:600; line-height:1.45; }
  .syl-next small { font-size:13px; color:var(--text-secondary); }
  .syl-tools { display:flex; flex-wrap:wrap; gap:10px; }
  .syl-pills { display:flex; flex-wrap:wrap; gap:8px; }
  .syl-pills .syl-btn[aria-pressed=true] { background:var(--accent-soft); border-color:var(--accent); color:var(--accent); }
  .syl-search { flex:1 1 220px; min-width:0; min-height:44px; padding:8px 14px; border:1px solid var(--border-color); border-radius:10px; background:var(--bg-card); color:var(--text-primary); font-size:16px; }
  .syl-group { padding:0; overflow:hidden; scroll-margin-top:calc(var(--sticky-top, 64px) + 12px); }
  .syl-group > header { display:flex; align-items:baseline; justify-content:space-between; gap:12px; padding:14px 20px; background:var(--bg-subtle); }
  .syl-group > header span { font-size:13px; color:var(--text-secondary); font-variant-numeric:tabular-nums; }
  .syl-topic { border-top:1px solid var(--border-color); padding:12px 20px; display:flex; flex-wrap:wrap; align-items:center; gap:10px 16px; }
  .syl-name { flex:1 1 260px; min-width:0; }
  .syl-name strong { display:block; font-size:15.5px; font-weight:600; line-height:1.45; }
  .syl-name em { font-style:normal; font-size:13px; color:var(--text-secondary); margin-right:8px; }
  .syl-meta { font-size:13px; color:var(--text-secondary); margin-top:4px; display:flex; flex-wrap:wrap; align-items:center; gap:4px 10px; }
  .syl-meta b { color:var(--text-primary); font-weight:600; font-variant-numeric:tabular-nums; }
  .syl-group:not(.syl-flat) .syl-subj { display:none; }
  .syl-tag { display:inline-block; font-size:12px; font-weight:600; padding:1px 8px; border-radius:6px; white-space:nowrap; }
  .syl-tag.shared { background:var(--sem-note-soft); color:var(--sem-note-ink); }
  .syl-tag.imat { background:var(--sem-warn-soft); color:var(--sem-warn); }
  .syl-status { width:192px; justify-content:flex-start; }
  .syl-status[data-s="1"] { background:var(--sem-warn-soft); border-color:var(--sem-warn-border); }
  .syl-status[data-s="2"] { background:var(--sem-done-soft); border-color:var(--sem-done-border); }
  .syl-flag { width:44px; padding:0; }
  .syl-flag span { filter:grayscale(1); opacity:.5; }
  .syl-flag[aria-pressed=true] { background:var(--sem-trap-soft); border-color:var(--sem-trap-border); }
  .syl-flag[aria-pressed=true] span { filter:none; opacity:1; }
  .syl-notebtn.has-note { color:var(--accent); border-color:var(--accent); }
  .syl-learn, .syl-lab { color:var(--accent); padding-left:10px; padding-right:10px; } .syl-lab { min-width:112px; }
  .syl-note { flex:1 0 100%; }
  .syl-note textarea { display:block; width:100%; min-height:88px; resize:vertical; padding:10px 12px; border:1px solid var(--border-color); border-radius:10px; background:var(--bg-main); color:var(--text-primary); font-size:16px; line-height:1.6; }
  .syl-note small { display:block; min-height:18px; margin-top:4px; font-size:12px; color:var(--text-secondary); }
  .syl-empty { text-align:center; color:var(--text-secondary); font-size:15px; }
  @container (max-width:1000px) { .syl-topic .syl-name { flex-basis:100%; } }
  @container (max-width:800px) { .syl-subjects { grid-template-columns:repeat(2,minmax(0,1fr)); } }
  @container (max-width:560px) {
    .syl-card { padding:16px; } .syl-group { padding:0; } .syl-topic, .syl-group > header { padding-left:14px; padding-right:14px; }
    .syl-topic .syl-row-btns { width:100%; } .syl-status { flex:1 1 calc(100% - 52px); }
    .syl-topic :is(.syl-notebtn, .syl-learn, .syl-lab) { flex:1 1 auto; width:auto; padding-left:6px; padding-right:6px; }
    .syl-total { flex-wrap:wrap; gap:16px 24px; } .syl-total div { flex-basis:100%; } .syl-total b { font-size:32px; }
  }
  @media (prefers-reduced-motion:reduce) { .syl-bar i { transition:none; } }
  .syl-countdown { display:flex; flex-wrap:wrap; gap:8px; align-items:stretch; margin-top:14px; }
  .syl-exam { flex:1 1 130px; padding:8px 14px; border:1px solid var(--border-color); border-radius:10px; background:var(--bg-subtle); }
  .syl-exam b { display:block; font-size:18px; font-variant-numeric:tabular-nums; }
  .syl-exam small, .syl-exam span { font-size:12px; color:var(--text-secondary); }
  .syl-settings { display:flex; flex-wrap:wrap; gap:10px; margin-top:10px; padding:12px; border:1px solid var(--border-color); border-radius:10px; }
  .syl-settings label { display:grid; gap:4px; font-size:13px; font-weight:600; }
  .syl-settings input { min-height:44px; padding:6px 10px; border:1px solid var(--border-color); border-radius:10px; background:var(--bg-main); color:var(--text-primary); font-size:16px; }
  .syl-phase { margin:10px 0 8px; } .syl-phase .syl-btn { white-space:normal; }
  .syl-next .syl-row-btns { flex:none; }
  .syl-terms { font-size:13px; color:var(--text-secondary); margin-top:4px; }
  .syl-stale { min-height:44px; padding:2px 10px; border:1px solid var(--sem-warn-border); border-radius:8px; background:var(--sem-warn-soft); color:var(--text-primary); font-size:12px; font-weight:600; cursor:pointer; }
  .syl-labs { display:contents; }
  @container (max-width:560px) { .syl-next li { flex-wrap:wrap; } }`;
