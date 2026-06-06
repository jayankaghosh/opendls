import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In dev, proxy API + media requests to the backend so cookies share an origin.
// In production, the backend serves the built `dist/` directly (single-server).
export default defineConfig({
  plugins: [react()],
  server: {
    host: true, // expose dev server on the LAN too
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
  },
});
