import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  root: 'src',
  envDir: path.resolve(__dirname),   // Load .env from project root, not from 'src/'
  base: './',   // CRITICAL: Electron loads via file://, so all asset refs must be relative
  plugins: [react()],
  build: {
    outDir: path.resolve(__dirname, 'renderer'),
    emptyOutDir: false,
    rollupOptions: {
      input: path.resolve(__dirname, 'src/index.html'),
    },
  },
});
