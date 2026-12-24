// Mô hình tiêu hóa rút gọn (hàm thuần, không đụng DOM/3D). Phần trăm là minh họa xu hướng, không phải số đo.
import { clamp, smooth, mix } from '../math.js';

export const STAGES = ['mouth', 'esophagus', 'stomach', 'duodenum', 'jejunum', 'colon'];
export const STAGE_VI = ['Miệng', 'Thực quản', 'Dạ dày', 'Tá tràng', 'Hỗng–hồi tràng', 'Đại tràng'];
export const PH = [6.8, 7, 2, 8, 7.5, 6.5];
export const stageOf = (pos) => Math.round(clamp(pos, 0, 5));

// % đã tiêu hóa hóa học tính tới hết mỗi đoạn
const DIGEST = { carb: [30, 35, 35, 80, 100, 100], protein: [0, 0, 15, 60, 100, 100], lipid: [0, 0, 10, 80, 100, 100] };
export function digest(macro, pos, patho = 'normal') {
  let c = DIGEST[macro];
  if (patho === 'bile' && macro === 'lipid') c = [0, 0, 10, 30, 45, 45];
  if (patho === 'celiac') c = { carb: [30, 35, 35, 70, 75, 75], protein: [0, 0, 15, 50, 80, 80], lipid: [0, 0, 10, 60, 75, 75] }[macro]; // mất enzyme diềm bàn chải, giảm CCK
  const p = clamp(pos, 0, 5), i = Math.min(4, Math.floor(p));
  return mix(c[i], c[i + 1], p - i);
}
// % hấp thu: chỉ bắt đầu ở ruột non
export function absorbMax(macro, patho = 'normal') {
  if (patho === 'celiac') return 35;
  if (patho === 'bile' && macro === 'lipid') return 40;
  return 95;
}
export const absorbed = (macro, pos, patho) => Math.min(digest(macro, pos, patho), absorbMax(macro, patho) * smooth(2.8, 4.4, pos));
// Cường độ hormone 0 (không) · 1 (yếu) · 2 (mạnh)
export function hormones(macro, pos) {
  const s = stageOf(pos);
  return {
    gastrin: s === 2 ? (macro === 'protein' ? 2 : 1) : 0,
    secretin: s === 3 ? 2 : 0, // dưỡng trấp acid vào tá tràng, loại thức ăn nào cũng vậy
    cck: s === 3 ? (macro === 'carb' ? 1 : 2) : 0
  };
}
// Cơ quan làm việc ở đoạn hiện tại, và mọi nơi phân giải chất đang theo dõi
const ACTIVE = {
  carb: [['mouth', 'salivary'], ['esophagus'], ['stomach'], ['duodenum', 'pancreas'], ['jejunum', 'ileum'], ['colon']],
  protein: [['mouth'], ['esophagus'], ['stomach'], ['duodenum', 'pancreas'], ['jejunum', 'ileum'], ['colon']],
  lipid: [['mouth'], ['esophagus'], ['stomach'], ['duodenum', 'pancreas', 'gallbladder', 'liver'], ['jejunum', 'ileum'], ['colon']]
};
export const SITES = { carb: ['mouth', 'salivary', 'pancreas', 'duodenum', 'jejunum', 'ileum'], protein: ['stomach', 'pancreas', 'duodenum', 'jejunum', 'ileum'], lipid: ['stomach', 'liver', 'gallbladder', 'pancreas', 'duodenum', 'jejunum', 'ileum'] };
export const activeOrgans = (macro, pos) => ACTIVE[macro][stageOf(pos)];
