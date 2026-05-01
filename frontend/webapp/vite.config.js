import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    allowedHosts: [
      'certifiedflavor.ngoccreative.com'
    ]
  },
  build: {
    sourcemap: false,
    minify: true,
    chunkSizeWarningLimit: 600,

    rollupOptions: {
      output: {
        manualChunks(id) {
          // ── Core React ──────────────────────────────────────
          if (id.includes('node_modules/react-dom') ||
              id.includes('node_modules/react/') ||
              id.includes('node_modules/react-router')) {
            return 'vendor-react';
          }

          // ── Clerk Auth ───────────────────────────────────────
          if (id.includes('node_modules/@clerk')) {
            return 'clerk';
          }

          // ── Charts (recharts + chart.js) ─────────────────────
          if (id.includes('node_modules/recharts') ||
              id.includes('node_modules/d3-') ||
              id.includes('node_modules/victory-') ||
              id.includes('node_modules/react-chartjs') ||
              id.includes('node_modules/chart.js')) {
            return 'charts';
          }

          // ── FullCalendar (rất nặng ~500KB) ───────────────────
          if (id.includes('node_modules/@fullcalendar')) {
            return 'fullcalendar';
          }

          // ── Maps (Leaflet) ───────────────────────────────────
          if (id.includes('node_modules/leaflet') ||
              id.includes('node_modules/react-leaflet')) {
            return 'maps';
          }

          // ── Excel export (xlsx nặng ~250KB) ──────────────────
          if (id.includes('node_modules/xlsx')) {
            return 'xlsx';
          }

          // ── SweetAlert2 (~70KB) ──────────────────────────────
          if (id.includes('node_modules/sweetalert2')) {
            return 'sweetalert2';
          }

          // ── QR Code (~120KB total) ────────────────────────────
          if (id.includes('node_modules/html5-qrcode') ||
              id.includes('node_modules/qrcode.react') ||
              id.includes('node_modules/qr-scanner')) {
            return 'qrcode';
          }

          // ── UI utilities ─────────────────────────────────────
          if (id.includes('node_modules/framer-motion')) {
            return 'framer-motion';
          }
          if (id.includes('node_modules/lucide-react')) {
            return 'lucide';
          }
          if (id.includes('node_modules/react-icons')) {
            return 'react-icons';
          }

          // ── Date utils ───────────────────────────────────────
          if (id.includes('node_modules/date-fns') ||
              id.includes('node_modules/dayjs') ||
              id.includes('node_modules/moment')) {
            return 'datetime';
          }

          // ── HTTP / WebSocket ─────────────────────────────────
          if (id.includes('node_modules/axios')) {
            return 'http';
          }
          if (id.includes('node_modules/stompjs') ||
              id.includes('node_modules/@stomp') ||
              id.includes('node_modules/sockjs')) {
            return 'websocket';
          }

          // ── Toast ─────────────────────────────────────────────
          if (id.includes('node_modules/react-hot-toast')) {
            return 'toast';
          }

          // ── Radix / Headless UI ──────────────────────────────
          if (id.includes('node_modules/@radix-ui') ||
              id.includes('node_modules/@headlessui')) {
            return 'radix';
          }

          // ── Tất cả node_modules còn lại ──────────────────────
          if (id.includes('node_modules/')) {
            return 'vendor-misc';
          }
        },
        chunkFileNames: 'assets/js/[hash].js',
        entryFileNames: 'assets/js/[hash].js',
        assetFileNames: 'assets/[ext]/[hash].[ext]',
      },
    },
  },
})

