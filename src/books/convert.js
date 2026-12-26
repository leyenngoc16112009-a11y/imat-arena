// Đổi đơn vị hay gặp trong đề, hàm thuần. Không phải máy tính: chỉ quy đổi một số.
export const UNITS = {
  temp: { label: 'Nhiệt độ', units: ['°C', 'K'] },
  pressure: { label: 'Áp suất', units: ['atm', 'kPa', 'Pa', 'mmHg'], per: { atm: 101325, kPa: 1000, Pa: 1, mmHg: 101325 / 760 } },
  volume: { label: 'Thể tích', units: ['mL', 'L', 'm³'], per: { mL: 1e-6, L: 1e-3, 'm³': 1 } },
  energy: { label: 'Năng lượng', units: ['kJ', 'J'], per: { kJ: 1000, J: 1 } }
};
export function convert(kind, value, from) {
  const u = UNITS[kind], x = Number(String(value).trim().replace(',', '.'));
  if (!u || !u.units.includes(from) || String(value).trim() === '' || !Number.isFinite(x)) return null;
  if (kind === 'temp') { const k = from === 'K' ? x : x + 273.15; return k < 0 ? null : [[from === 'K' ? '°C' : 'K', from === 'K' ? k - 273.15 : k]]; }
  return u.units.filter((t) => t !== from).map((t) => [t, (x * u.per[from]) / u.per[t]]);
}
/** 4 chữ số có nghĩa; số rất lớn hoặc rất nhỏ viết dạng a × 10ⁿ */
export function pretty(x) {
  if (!x) return '0';
  const e = Math.floor(Math.log10(Math.abs(x)));
  if (e >= -3 && e < 7) return String(Number(x.toPrecision(e >= 4 ? 6 : 4))).replace('-', '−').replace('.', ',');
  const [m, p] = x.toExponential(3).split('e');
  return `${String(Number(m)).replace('-', '−').replace('.', ',')} × 10${String(Number(p)).replace(/[-\d]/g, (c) => '⁻⁰¹²³⁴⁵⁶⁷⁸⁹'['-0123456789'.indexOf(c)])}`;
}
