// Công thức hóa học: hiển thị chỉ số trên/dưới và kiểm tra cân bằng nguyên tử, điện tích.
// Quy ước viết: "2Fe^3+(aq) + 6OH^-(aq) -> 2Fe(OH)3(s)" — các chất cách nhau bằng " + ".
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export { esc };

export function formulaHTML(text) {
  return esc(text)
    .replace(/&lt;=&gt;/g, '⇌').replace(/-&gt;/g, '→')
    .replace(/\((s|l|g|aq)\)/g, '<i class="cl-state">($1)</i>')
    .replace(/\^(\d*)([+-])/g, (_, n, c) => `<sup>${n}${c === '-' ? '−' : '+'}</sup>`)
    .replace(/([A-Za-z\])])(\d+)/g, '$1<sub>$2</sub>');
}

function atoms(formula) {
  const s = formula.replace(/\((s|l|g|aq)\)\s*$/, '').replace(/[=≡\s]|-(?![\d]*$)/g, ''), stack = [{}];
  let charge = 0, body = s.replace(/\^(\d*)([+-])/g, (_, n, c) => { charge += (c === '+' ? 1 : -1) * Number(n || 1); return ''; }).replace(/-/g, '');
  if (body === 'e') return { n: {}, charge };
  const re = /([A-Z][a-z]?)(\d*)|([([])|([)\]])(\d*)/y;
  while (re.lastIndex < body.length) {
    const m = re.exec(body); if (!m) return null;
    if (m[1]) stack[stack.length - 1][m[1]] = (stack[stack.length - 1][m[1]] || 0) + Number(m[2] || 1);
    else if (m[3]) stack.push({});
    else { const top = stack.pop(), k = Number(m[5] || 1); if (!stack.length) return null; Object.keys(top).forEach((e) => { stack[stack.length - 1][e] = (stack[stack.length - 1][e] || 0) + top[e] * k; }); }
  }
  return stack.length === 1 ? { n: stack[0], charge } : null;
}
// true: cân bằng · false: lệch · null: không đọc được công thức
export function isBalanced(eq) {
  const sides = String(eq || '').split(/<=>|->/); if (sides.length !== 2) return null;
  const sum = {}; let charge = 0;
  for (let i = 0; i < 2; i++) for (const term of sides[i].trim().split(/\s\+\s/)) {
    const m = term.trim().match(/^(\d*)\s*(.+)$/); if (!m) return null;
    const a = atoms(m[2]); if (!a) return null; const k = Number(m[1] || 1) * (i ? -1 : 1);
    Object.keys(a.n).forEach((e) => { sum[e] = (sum[e] || 0) + a.n[e] * k; }); charge += a.charge * k;
  }
  return charge === 0 && Object.values(sum).every((v) => v === 0);
}
