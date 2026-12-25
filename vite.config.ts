import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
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
