import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In development, /api is forwarded to the backend, so the browser sees one origin (no CORS).
// In Docker, nginx does the same job (see nginx.conf).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': process.env.VITE_BACKEND || 'http://localhost:3000' },
  },
  test: { environment: 'jsdom' },
});
