import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: 'http://localhost:18080', changeOrigin: true },
      '/actuator': { target: 'http://localhost:18082', changeOrigin: true },
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('/recharts/') || id.includes('/victory-vendor/') || /\/d3-[a-z]+\//.test(id)) {
            return 'recharts';
          }
          if (id.includes('/react-router') || id.includes('/@remix-run/')) return 'router';
          if (id.includes('/@tanstack/')) return 'tanstack';
          if (id.includes('/react/') || id.includes('/react-dom/') || id.includes('/scheduler/')) {
            return 'react-vendor';
          }
          return undefined;
        },
      },
    },
    chunkSizeWarningLimit: 600,
  },
});
