import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import pkg from '../package.json' with { type: 'json' };
const base = `/apps/${pkg.name}/`;
export default defineConfig({
  base,
  publicDir: '../public/web',
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    rolldownOptions: { output: { entryFileNames: 'assets/index.js', assetFileNames: 'assets/[name].[ext]' } },
  },
  server: { port: 5173, proxy: { [`${base}api`]: { target: 'http://localhost:17187', changeOrigin: true } } },
});
