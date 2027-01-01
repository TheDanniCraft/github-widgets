import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const server = 'http://127.0.0.1:3000';

export default defineConfig({
  root: 'src/page',
  plugins: [react(), tailwindcss()],
  build: {
    outDir: '../../dist',
    emptyOutDir: true,
    // Licenses of everything that ends up in the browser.
    license: { fileName: 'licenses.txt' },
  },
  // "npm run dev:page" serves the page and passes everything else to "npm run dev".
  server: { proxy: { '/api': server, '/preview': server } },
});
