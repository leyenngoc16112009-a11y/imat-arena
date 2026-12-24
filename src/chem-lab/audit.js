// Hàm thuần cho Reaction Sandbox: màu chuẩn của hiện tượng, phân loại để chấm "Dự đoán trước", thẻ Anki. Không đụng DOM.
const CLEAR = '#DCEFF8';
// Màu kết tủa / khí đã kiểm tra: dữ liệu AI trả về bị ghi đè bằng bảng này
export const PPT = {
  AgCl: { color: '#FFFFFF' }, AgBr: { color: '#F3E9A6' }, AgI: { color: '#F2C81E' }, BaSO4: { color: '#FFFFFF' }, CaCO3: { color: '#FFFFFF' },
  'Cu(OH)2': { color: '#5BB8EE' }, 'Fe(OH)2': { color: '#D5E8D2', later: '#9A4419' }, 'Fe(OH)3': { color: '#9A4419' }, 'Al(OH)3': { color: '#F6F8FA', texture: 'gel' },
  CuS: { color: '#1C1C1E' }, PbS: { color: '#1C1C1E' }
};
export const GAS = { NO2: '#A6501E', Cl2: '#B9CF3A', H2: null, CO2: null, O2: null, NH3: null, SO2: null, H2S: null, NO: null };
const bare = (f) => String(f || '').replace(/\((s|l|g|aq)\)\s*$/, '').trim();

export function canonColors(effect) {
  const p = effect.precipitate, g = effect.gas, key = p && bare(p.formula), gk = g && bare(g.formula);
  return { ...effect, precipitate: p && PPT[key] ? { ...p, ...PPT[key] } : p, gas: g && gk in GAS ? { ...g, color: GAS[gk] } : g };
}

export const GUESSES = [
  ['ppt', 'Kết tủa', 'Precipitate'], ['gas', 'Sủi khí', 'Gas'], ['color', 'Đổi / mất màu', 'Colour change'], ['metal', 'Kim loại bám · gương bạc', 'Metal coating'],
  ['dissolve', 'Kết tủa rồi tan', 'Precipitate redissolves'], ['layer', 'Tách lớp', 'Two layers'], ['none', 'Không thấy gì', 'No visible change']
];
// out: kết quả của lookup/askGemini; a, b: chất phản ứng. Trả về các hiện tượng được tính là đúng
export function phenomena(out, a, b) {
  if (!out || out.kind !== 'reaction') return ['none'];
  const e = out.data.effect, p = e.precipitate, tags = [];
  if (p) tags.push(p.texture === 'metal' ? 'metal' : p.redissolves ? 'dissolve' : 'ppt');
  if (e.mirror && !tags.includes('metal')) tags.push('metal');
  if (e.gas) tags.push('gas');
  if (e.layer) tags.push('layer');
  const wet = [a, b].filter((r) => r && (r.state === 'aq' || r.state === 'l')), tinted = wet.filter((r) => r.color !== CLEAR);
  if (tinted.length ? tinted.some((r) => r.color !== e.solution) : e.solution !== CLEAR) tags.push('color');
  return tags.length ? tags : ['none'];
}

export function ankiRows(db) {
  const R = Object.fromEntries(db.reagents.map((r) => [r.id, r])), name = (id) => R[id].formula + (R[id].note ? ' (' + R[id].note + ')' : ''), tag = (kind) => 'IMAT Chemistry Reactions ' + kind;
  return [
    ...db.reactions.map((r) => [`${name(r.a)} + ${name(r.b)}${r.needs.heat ? ', t°' : ''}: hiện tượng và phương trình?<br><i>Observation and equation?</i>`, `${r.observe.vi}<br><i>${r.observe.en}</i><br><b>${r.equation}</b><br>⚠️ ${r.trap.vi}`, tag(r.id)]),
    ...db.noReaction.map((n) => [`${name(n.a)} + ${name(n.b)}${n.onlyCold ? ', nguội / cold' : ''}: có phản ứng không?<br><i>Does it react?</i>`, `Không / No. ${n.reason.vi}<br><i>${n.reason.en}</i><br>⚠️ ${n.trap.vi}`, tag(n.passivation ? 'passivation' : 'no-reaction')])
  ];
}
export const tsv = (rows) => '#separator:tab\n#html:true\n#columns:Front\tBack\tTags\n#tags column:3\n' + rows.map((r) => r.map((s) => String(s).replace(/[\t\r\n]+/g, ' ')).join('\t')).join('\n') + '\n';
