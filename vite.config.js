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
      return html.replace(/<link rel="stylesheet" crossorigin /g, '<link rel="stylesheet" ');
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
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
        },
      },
    },
  },
});
