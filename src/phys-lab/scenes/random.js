export { seeded } from '../../bio3d/engine-lite.js';
// Box–Muller: mỗi thành phần vận tốc Maxwell là phân bố chuẩn
export const gauss = (rnd) => Math.sqrt(-2 * Math.log(rnd() || 1e-9)) * Math.cos(2 * Math.PI * rnd());
