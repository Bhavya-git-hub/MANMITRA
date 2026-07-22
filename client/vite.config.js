import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// The client talks to the API at a same-origin `/api` prefix. In dev we proxy
// that to the Express server on :5000 so cookies (the httpOnly `mm_refresh`
// refresh token, scoped to /api/auth) stay first-party — no CORS/credentials
// dance. In production, set VITE_API_URL to the deployed API origin.
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icon.svg'],
      manifest: {
        name: 'MannMitra — Student Mental Health',
        short_name: 'MannMitra',
        description: 'Confidential AI mental-health first-aid, screening, and support for students.',
        theme_color: '#0d9488',
        background_color: '#f8fafc',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' },
        ],
      },
      workbox: {
        // Network-first for API calls so students never see stale safety content;
        // precache the app shell for offline resource reading.
        navigateFallback: '/index.html',
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/api'),
            handler: 'NetworkFirst',
            options: { cacheName: 'api', networkTimeoutSeconds: 5 },
          },
        ],
      },
    }),
  ],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: 'http://localhost:5000', changeOrigin: true },
    },
  },
});
