import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const backendPort = process.env.VITE_BACKEND_PORT || '18080';
const backendTarget = `http://localhost:${backendPort}`;

// Development server proxies API traffic to the Spring Boot backend so the
// browser only ever talks to one origin (relative URLs).
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    proxy: {
      '/api': { target: backendTarget, changeOrigin: true },
      '/swagger-ui': { target: backendTarget, changeOrigin: true },
      '/v3/api-docs': { target: backendTarget, changeOrigin: true },
      '/actuator': { target: backendTarget, changeOrigin: true }
    }
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 1200
  }
});
