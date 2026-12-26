import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5178,
    host: '127.0.0.1',
    proxy: {
      '/api': 'http://127.0.0.1:5179',
      '/katex': 'http://127.0.0.1:5179',
      '/local-fonts': 'http://127.0.0.1:5179',
      '/__render': 'http://127.0.0.1:5179',
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    target: 'es2022',
  },
});
