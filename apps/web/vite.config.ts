import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Note: VitePWA plugin removed — workbox service worker generation fails on
// Windows paths containing apostrophes (e.g. "AI Women safety network").
// Re-add when project is moved to a path without special characters.

export default defineConfig({
  plugins: [
    react(),
  ],
  server: {
    port: 3000,
    proxy: {
      '/api': { target: 'http://localhost:5000', changeOrigin: true },
    },
  },
  build: {
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-map': ['leaflet', 'react-leaflet'],
          'vendor-ui': ['lucide-react', 'clsx'],
          'vendor-data': ['axios', 'zustand'],
        },
      },
    },
  },
});
