
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  server: {
    host: true, // lets tablet on the same wi-fi open the app
    proxy: {
      '/api': 'http://localhost:5000',
      '/uploads': 'http://localhost:5000'
    }
  },

  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',

      manifest: {
        name: 'PPDK CommuniCare',
        short_name: 'CommuniCare',
        description: 'Interactive Communication Board',
        theme_color: '#fff8f0',
        background_color: '#fff8f0',
        display: 'standalone',
        start_url: '/',
        icons: []
      },

      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,jpg,jpeg,webp}'],
        // keep uploaded pictures and audio available offline
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/uploads/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'media-library',
              cacheableResponse: { statuses: [200] }
            }
          }
        ]
      }
    })
  ]
});