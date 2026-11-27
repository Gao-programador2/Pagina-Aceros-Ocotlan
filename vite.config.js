import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { optimizeRasterAssets } from './plugins/optimizeRasterAssets.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // Solo en `pnpm run build`: reduce peso de JPG/PNG/WebP en dist/ sin tocar src/assets.
    optimizeRasterAssets({ maxWidth: 1920, quality: 78 }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  optimizeDeps: {
    // MapLibre v6: el worker falla si se pre-bundlea; dejar que Vite lo trate como ESM.
    exclude: ['maplibre-gl'],
  },
  build: {
    // MapLibre (~1 MB) ya va en un chunk lazy; no se puede bajar de 500 kB sin romper el mapa.
    chunkSizeWarningLimit: 1200,
    rolldownOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/maplibre-gl')) return 'maplibre';
          if (
            id.includes('node_modules/react-dom') ||
            id.includes('node_modules/react-router') ||
            id.includes('node_modules/react/')
          ) {
            return 'react-vendor';
          }
        },
      },
    },
  },
  server: {
    // Escucha en todas las interfaces (necesario para móvil en la misma Wi‑Fi)
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    // Evita fallos de WebSocket/HMR en Safari/WebKit al abrir por IP
    hmr: {
      protocol: 'ws',
      clientPort: 5173,
    },
    proxy: {
      // Blog + bolsa → nginx :80 del 190 → API NSSM :8005 (LAN no abre 8005).
      // No usar :3001 (Grúas) ni :8005 directo desde 192.168.200.x.
      '/api/posts': {
        target: 'http://192.168.0.190',
        changeOrigin: true,
      },
      '/api/uploads': {
        target: 'http://192.168.0.190',
        changeOrigin: true,
      },
      '/api/bolsa': {
        target: 'http://192.168.0.190',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://192.168.0.190',
        changeOrigin: true,
      },
      // Correos / transparencia (FastAPI local)
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
      '/health': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },
});
