// Tiện ích không cần three.js (để module ôn chủ động không kéo theo cả động cơ 3D).
export const seeded = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
