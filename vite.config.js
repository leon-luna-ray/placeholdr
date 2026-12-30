import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  // Dev-only stand-in for worker/index.js
  const {
    UNSPLASH_ACCESS_KEY,
    LOREM_API_URL = 'https://ipsum.rayluna.app',
    LOREM_API_KEY,
  } = loadEnv(mode, process.cwd(), '');

  return {
    build: {
      outDir: 'dist',
    },
    plugins: [react()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      proxy: {
        // Must come before /api, because the first match wins
        '/api/lorem': {
          target: LOREM_API_URL,
          changeOrigin: true,
          rewrite: (path) =>
            path.startsWith('/api/lorem/health') ? '/health' : path.replace(/^\/api\/lorem/, '/api/v1/lorem'),
          headers: LOREM_API_KEY ? { Authorization: `Bearer ${LOREM_API_KEY}` } : {},
        },
        '/api': {
          target: 'https://api.unsplash.com',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api/, ''),
          headers: { Authorization: `Client-ID ${UNSPLASH_ACCESS_KEY}` },
        },
      },
    },
  };
});
