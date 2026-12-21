import { defineConfig } from 'vite';

const apiProxyTarget = process.env.VITE_API_PROXY_TARGET || 'http://127.0.0.1:3001';

/**
 * Removes crossorigin from stylesheet links in built HTML so CSS loads cleanly
 * even if dist/index.html is opened directly from Finder (file://).
 */
function stripStylesheetCrossorigin() {
  return {
    name: 'strip-stylesheet-crossorigin',
    transformIndexHtml(html) {
      const siteUrl = (process.env.VITE_PUBLIC_SITE_URL || '').replace(/\/+$/, '');
      return html.replace(/<link rel="stylesheet" crossorigin /g, '<link rel="stylesheet" ')
        .replace(/content="\.\/kurologic-social\.png"/g, siteUrl ? `content="${siteUrl}/kurologic-social.png"` : 'content="./kurologic-social.png"');
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [stripStylesheetCrossorigin()],
  server: {
    proxy: {
      '/api': {
        target: apiProxyTarget,
        changeOrigin: true,
      },
    },
  },
  build: {
    target: 'es2020',
    sourcemap: false,
  },
});
