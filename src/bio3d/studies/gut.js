// Bio 4.3 · 3D — Ống tiêu hóa & vi nhung mao: cấu hình, điều khiển, trạng thái.
import { buildTract } from './gut-tract.js';
import { buildVillus } from './gut-villus.js';
import { gutSvg } from './gut-fallback.js';
import { PH, STAGE_VI, stageOf, digest, absorbed, hormones } from './gut-physio.js';
import { phMeter, digestChart, hormonePanel } from './gut-charts.js';
import { PARTS, MACRO, STEPS, PATHO, NUTRIENT, FEYNMAN, ANKI } from '../data/gut.js';

const BADGE = { mouth: 'pH ~6,8 · amylase', esophagus: 'pH ~7 · không enzyme', stomach: 'pH ~2 · pepsin', duodenum: 'pH ~8 · enzyme tụy + mật', jejunum: 'pH 7–8 · diềm bàn chải', ileum: 'pH ~7,5 · B₁₂, muối mật', colon: 'pH 5,5–7 · vi khuẩn', liver: 'tạo mật (không phải enzyme)', pancreas: 'amylase, lipase, trypsinogen', gallbladder: 'dự trữ, cô đặc mật' };
const HNAME = { gastrin: 'Gastrin', secretin: 'Secretin', cck: 'CCK' };
const all = (s) => s.macro === 'all';
export default {
  id: 'gut', code: 'Bio 4.3', title: 'Ống tiêu hóa & Vi nhung mao 3D', en: 'GI Tract & Villus', source: ['tract'], feynman: FEYNMAN, anki: ANKI, fallback: gutSvg,
  defaults: { gcut: 10, organs: 'all', macro: 'carb', patho: 'normal', pos: 0, absorb: 0, flow: 0 },
  views: [
    { id: 'tract', vi: 'Ống tiêu hóa', en: 'GI tract', build: buildTract, part: 'stomach', play: ['▶ Cho thức ăn đi', '❚❚ Dừng'], parts: ['mouth', 'salivary', 'esophagus', 'stomach', 'liver', 'gallbladder', 'bileduct', 'pancreas', 'duodenum', 'jejunum', 'ileum', 'appendix', 'colon', 'rectum'], labels: (s) => (s.organs === 'deep' ? ['duodenum', 'pancreas', 'gallbladder', 'bileduct', 'stone'] : s.organs === 'tube' ? ['mouth', 'esophagus', 'stomach', 'duodenum', 'jejunum', 'ileum', 'appendix', 'colon', 'rectum'] : ['mouth', 'salivary', 'esophagus', 'stomach', 'liver', 'gallbladder', 'bileduct', 'pancreas', 'colon', 'jejunum', 'ileum', 'rectum', 'stone']) },
    { id: 'villus', vi: 'Vi nhung mao', en: 'Intestinal villus', build: buildVillus, part: 'lacteal', play: ['▶ Cho hấp thu', '❚❚ Dừng'], parts: ['epithelium', 'microvilli', 'goblet', 'capillary', 'lacteal', 'arteriole', 'venule', 'crypt', 'villi'], labels: () => ['epithelium', 'microvilli', 'goblet', 'capillary', 'lacteal', 'arteriole', 'venule', 'crypt'] }
  ],
  controls: [
    { view: ['tract', 'villus'], type: 'seg', id: 'macro', vi: 'Theo dõi', en: 'Bolus tracker', options: [['carb', 'Tinh bột', 'Carbohydrate'], ['protein', 'Protein', 'Protein'], ['lipid', 'Chất béo', 'Lipid'], ['all', 'Tổng quan', 'Overview']] },
    { view: 'tract', type: 'range', id: 'pos', vi: 'Vị trí viên thức ăn', en: 'Bolus position', min: 0, max: 5, step: 0.01, stops: true, when: (s) => !all(s), fmt: (v) => STAGE_VI[stageOf(v)] },
    { view: ['tract', 'villus'], type: 'seg', id: 'patho', vi: 'Bệnh lý', en: 'Pathology', options: [['normal', 'Bình thường', 'Normal'], ['bile', 'Tắc ống mật', 'Bile duct blockage'], ['celiac', 'Teo vi nhung mao', 'Villus atrophy / Coeliac']] },
    { view: 'tract', type: 'seg', id: 'organs', vi: 'Hiển thị', recam: true, options: [['all', 'Tất cả', 'All organs'], ['tube', 'Chỉ ống', 'Tube only'], ['deep', 'Tá tràng & tụy', 'Duodenum & pancreas']] },
    { view: 'tract', type: 'range', id: 'gcut', vi: 'Độ sâu cắt', min: -3, max: 10, step: 0.1, flip: true, fmt: (v) => (v >= 9.5 ? 'Chưa cắt' : 'Đang cắt') },
    { view: 'tract', type: 'chart', id: 'phm', vi: 'Máy đo pH tại chỗ', en: 'Local pH', when: (s) => !all(s), draw: phMeter },
    { view: 'tract', type: 'chart', id: 'horm', vi: 'Hormone kích hoạt', en: 'Hormone triggers', when: (s) => !all(s), draw: hormonePanel },
    { view: 'tract', type: 'chart', id: 'dig', vi: 'Tiêu hóa & hấp thu (minh họa)', en: 'Digestion & absorption', when: (s) => !all(s), draw: digestChart }
  ],
  legend: {
    tract: [[MACRO.carb.color, 'Viên tinh bột'], [MACRO.protein.color, 'Viên protein'], [MACRO.lipid.color, 'Viên chất béo · giọt mỡ'], ['#D8F04A', 'Mật'], ['#9a9a9a', 'Tạng tối: không tiêu hóa chất này']],
    villus: [[NUTRIENT.glucose, 'Glucose → máu'], [NUTRIENT.amino, 'Amino acid → máu'], [NUTRIENT.fat, 'Acid béo, monoglyceride'], ['#FFE27A', 'Chylomicron → bạch huyết']]
  },
  badges: Object.fromEntries(Object.entries(BADGE).map(([k, t]) => [k, (s) => (s.patho === 'bile' && k === 'duodenum' ? 'pH ~8 · THIẾU MẬT' : s.patho === 'celiac' && k === 'jejunum' ? 'teo vi nhung mao' : t)])),
  status(view, s) {
    const p = PATHO[s.patho];
    if (view === 'tract') {
      if (all(s)) return { vi: p ? p.vi : 'pH và enzyme theo từng đoạn', en: p ? p.en : 'Regional pH & enzymes', rows: [['Miệng', 'pH ~6,8 · amylase'], ['Dạ dày', 'pH ~2 · pepsin'], ['Tá tràng', 'pH ~8 · enzyme tụy'], ['Hồi tràng', 'pH ~7,5']], text: p ? p.text : 'Mỗi enzyme chỉ chạy tốt ở pH của nơi nó làm việc. Chọn Tinh bột, Protein hoặc Chất béo để theo dõi một viên thức ăn.', trap: p ? p.trap : 'Mật KHÔNG chứa enzyme. Muối mật NHŨ TƯƠNG HÓA chất béo để lipase tụy có nhiều bề mặt hơn.' };
      const i = stageOf(s.pos), m = MACRO[s.macro], [enz, what] = STEPS[s.macro][i], h = hormones(s.macro, s.pos), on = Object.keys(h).filter((k) => h[k]).map((k) => HNAME[k] + (h[k] === 1 ? ' (yếu)' : ''));
      const blocked = s.patho === 'bile' && s.macro === 'lipid' && i === 3;
      return { vi: `${m.vi} · ${STAGE_VI[i]}`, en: p ? `${m.en} · ${p.en}` : `${m.en} bolus`, rows: [['pH tại chỗ', String(PH[i])], ['Hormone', on.join(', ') || '—'], ['Đã tiêu hóa', `~${Math.round(digest(s.macro, s.pos, s.patho))}%`], ['Đã hấp thu', `~${Math.round(absorbed(s.macro, s.pos, s.patho))}%`]],
        text: `<b>Enzyme: ${blocked ? 'lipase tụy (THIẾU muối mật)' : enz}.</b> ${blocked ? 'Giọt mỡ vẫn to, lipase chỉ cắt được lớp ngoài.' : what}${p ? `<br><br><b>${p.vi}:</b> ${p.text}` : ''}`,
        trap: p ? p.trap : { carb: 'Amylase nước bọt NGỪNG ở dạ dày; amylase tụy làm tiếp ở tá tràng. Người KHÔNG có cellulase.', protein: 'Trypsinogen được ENTEROKINASE của tá tràng hoạt hóa thành trypsin, rồi trypsin hoạt hóa các enzyme còn lại.', lipid: 'CCK làm túi mật co và tụy tiết enzyme; SECRETIN chủ yếu gọi HCO₃⁻.' }[s.macro] };
    }
    const area = s.patho === 'celiac' ? 'Giảm mạnh' : 'Bình thường', cap = s.patho === 'celiac' ? 'Kém' : 'Tốt', fat = s.patho === 'celiac' ? 'Kém' : s.patho === 'bile' ? 'Kém (thiếu micelle)' : 'Tốt';
    const rows = [['Diện tích hấp thu', area], ['Glucose, amino acid → máu', cap], ['Lipid → bạch huyết', fat]];
    if (p) return { vi: p.vi, en: p.en, rows, text: p.text, trap: p.trap };
    const n = { all: ['Hai đường hấp thu', 'Two absorption routes', 'Chất tan trong nước vào mao mạch máu, theo tĩnh mạch cửa về gan. Chất béo được gói thành chylomicron, đi vào mạch bạch huyết trung tâm rồi đổ vào máu gần tim.', 'Chất béo chuỗi dài KHÔNG về gan trước: chúng đi đường BẠCH HUYẾT.'], carb: ['Hấp thu glucose', 'Glucose absorption', 'Glucose vào tế bào ruột cùng Na⁺ (SGLT1), ra máu qua GLUT2, theo tĩnh mạch cửa về gan.', 'SGLT1 là vận chuyển chủ động THỨ CẤP. Insulin không điều khiển bước này. Fructose vào qua GLUT5.'], protein: ['Hấp thu amino acid', 'Amino acid absorption', 'Amino acid đồng vận chuyển với Na⁺; di- và tripeptide đồng vận chuyển với H⁺. Trong tế bào phần lớn thành amino acid rồi ra mao mạch máu.', 'Protein phải được cắt thành amino acid hoặc peptide rất ngắn mới vào được tế bào ruột.'], lipid: ['Hấp thu chất béo', 'Lipid absorption', 'Acid béo và monoglyceride khuếch tán từ micelle qua màng, được ghép lại thành triglyceride, bọc protein thành chylomicron rồi xuất bào vào mạch bạch huyết.', 'MICELLE ở lòng ruột (muối mật); CHYLOMICRON được tạo trong tế bào ruột. Vitamin A, D, E, K đi cùng chất béo.'] }[s.macro];
    return { vi: n[0], en: n[1], rows, text: n[2], trap: n[3] };
  },
  parts: PARTS,
  note: 'Các tạng từ thực quản tới trực tràng, gan, túi mật và tụy là hình BodyParts3D, đã giảm lưới và tô màu lại. Nguồn chỉ có mặt ngoài, nên bề dày thành và mặt trong của các tạng rỗng được dựng thêm khi cắt mở. Khoang miệng, tuyến nước bọt, đường mật, sỏi, viên thức ăn và vi nhung mao là hình dựng minh họa, không đúng tỉ lệ. pH là khoảng điển hình; phần trăm tiêu hóa và hấp thu chỉ để minh họa xu hướng.'
};
