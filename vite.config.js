import { defineConfig } from 'vite';

// GitHub Pages phục vụ thẳng thư mục gốc (file ở public/), còn Vite đưa public/ lên gốc:
// viết lại đường dẫn khi dev/build để một index.html chạy được cả hai, không cần document.write.
const publicPaths = {
  name: 'imat-public-paths',
  transformIndexHtml: { order: 'pre', handler: (html) => html.replace(/(<(?:script|link)\b[^>]*?(?:src|href)=")public\//g, '$1') },
};

export default defineConfig({
  plugins: [publicPaths],
  server: {
    port: 3000,
    host: '0.0.0.0',
    strictPort: true,
    allowedHosts: true,
    hmr: false,
    ws: false,
  },
  preview: {
    port: 3000,
    host: '0.0.0.0',
    allowedHosts: true,
  },
});
