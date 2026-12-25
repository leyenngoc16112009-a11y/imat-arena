import { useStyle } from '../bio3d/style.js';

const CSS = `
.pp.h3 { height:auto; display:grid; gap:12px; } .pp .h3-card { padding:12px 14px; } .pp .h3-main { display:grid; gap:12px; min-width:0; }
.pp .h3-stage { border-radius:12px; height:min(50vh,440px); min-height:300px; border:1px solid var(--border-color); } .pp .h3-stage[hidden],.pp [hidden] { display:none; }
.pp p { margin:8px 0 0; font-size:14px; line-height:1.6; } .pp p small,.pp h3 small,.pp .h3-trap small,.pp .pp-fx small,.pp button small { font-weight:500; color:var(--text-secondary); } .pp p small,.pp .h3-trap small,.pp .pp-say small { display:block; font-size:13px; } .pp .h3-trap strong { color:var(--sem-trap); } .pp button small { display:block; font-size:11.5px; } .pp button[aria-pressed="true"] small { color:inherit; opacity:.8; }
.pp-ctl { display:grid; grid-template-columns:repeat(auto-fit,minmax(220px,1fr)); gap:8px 18px; align-items:end; margin-top:10px; } .pp-ctl .pp-wide { grid-column:1 / -1; }
.pp-grp { display:grid; gap:3px; font-size:13px; font-weight:600; color:var(--text-secondary); min-width:0; } .pp-grp output { font:700 13px 'JetBrains Mono',monospace; color:var(--text-primary); float:right; } .pp-grp input { display:block; width:100%; min-height:44px; margin:0; accent-color:var(--accent); touch-action:pan-y; }
.pp-read { display:grid; grid-template-columns:repeat(auto-fit,minmax(130px,1fr)); gap:8px 12px; margin:8px 0 0; } .pp-read dt { font-size:12px; color:var(--text-secondary); } .pp-read dd { margin:0; font:700 15px/1.4 'JetBrains Mono',monospace; font-variant-numeric:tabular-nums; overflow-wrap:anywhere; }
.pp-say { margin-top:10px; padding:8px 10px; border-radius:9px; background:var(--bg-subtle); font-size:13.5px; font-weight:600; line-height:1.5; }
.pp-svg { display:block; width:100%; height:auto; max-width:640px; margin:0 auto; } .pp-svg text { font:700 13px 'Be Vietnam Pro',system-ui,sans-serif; fill:var(--text-primary); } .pp-svg text.pp-tick { font:600 11.5px 'JetBrains Mono',monospace; fill:var(--text-secondary); } .pp-pair { display:flex; flex-wrap:wrap; gap:10px; } .pp-pair > svg { flex:1 1 280px; min-width:0; }
.pp-fx { display:grid; gap:10px; margin-top:8px; } .pp-fx > div { min-width:0; overflow-x:auto; overflow-y:hidden; } .pp-f { font-size:15.5px; } .pp-si { display:inline-block; margin-top:3px; padding:2px 8px; border-radius:7px; background:var(--accent-soft); font:700 11.5px/1.5 'JetBrains Mono',monospace; } .pp-si[data-ok="false"] { background:var(--sem-trap); color:#fff; }
.pp-table { width:100%; border-collapse:collapse; margin-top:8px; font:600 12.5px 'JetBrains Mono',monospace; } .pp-table th,.pp-table td { padding:4px 5px; border-bottom:1px solid var(--border-color); text-align:right; } .pp-table :first-child { text-align:left; }
.dz .pp.h3 { display:block; } .dz .pp > * { margin-bottom:12px; } .dz .pp .h3-stage { height:56vh; height:56dvh; }
`;
export function useLabStyle() {
  useStyle();
  if (!document.getElementById('pp-style')) document.head.appendChild(Object.assign(document.createElement('style'), { id: 'pp-style', textContent: CSS }));
}
