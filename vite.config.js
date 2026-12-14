import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// Relative base keeps the build working on GitHub Pages (custom domain root),
// Vercel, Netlify or any static host.
export default defineConfig({
  base: './',
  build: {
    target: 'es2020',
    sourcemap: false,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        admin: resolve(__dirname, 'admin.html'),
      },
    },
  },
  server: { port: 5173, host: true },
});
