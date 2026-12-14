import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// Canonical / Open-Graph URLs only appear when VITE_SITE_URL is set (e.g. https://anik.is-a.dev once this
// version becomes the main site). Until then they are removed so nothing points at the wrong address.
const siteUrl = () => ({
  name: 'site-url',
  transformIndexHtml(html) {
    const url = (process.env.VITE_SITE_URL || '').replace(/\/$/, '');
    if (!url) return html.replace(/[ \t]*<(link|meta)[^>]*data-site[^>]*>\n?/g, '');
    return html.replace(/%SITE_URL%/g, url).replace(/ data-site/g, '');
  },
});

// Relative base keeps the build working on GitHub Pages (custom domain root),
// Vercel, Netlify or any static host.
export default defineConfig({
  base: './',
  plugins: [siteUrl()],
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
