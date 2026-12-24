import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'আবহাওয়া বন্ধু (Abhawa Bondhu)',
        short_name: 'আবহাওয়া বন্ধু',
        description: 'বাংলাদেশের প্রতিদিনের সিদ্ধান্তের জন্য বাংলা-প্রথম আবহাওয়া অ্যাপ',
        theme_color: '#0f766e',
        background_color: '#f4f8fb',
        display: 'standalone',
        orientation: 'portrait',
        lang: 'bn',
        start_url: '/',
        icons: [
          {
            src: 'icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any'
          },
          {
            src: 'icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'maskable'
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,json,woff2}'],
        globIgnores: ['**/data/**'],
        runtimeCaching: [
          {
            urlPattern: /\/data\/(upazilas|unions)\.json$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'bd-admin-hierarchy',
              expiration: {
                maxEntries: 4,
                maxAgeSeconds: 60 * 60 * 24 * 60
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          },
          {
            urlPattern: /^https:\/\/api\.open-meteo\.com\/v1\/forecast.*/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'open-meteo-forecast',
              expiration: {
                maxEntries: 20,
                maxAgeSeconds: 60 * 60 * 6
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          },
          {
            urlPattern: /^https:\/\/air-quality-api\.open-meteo\.com\/v1\/air-quality.*/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'open-meteo-aqi',
              expiration: {
                maxEntries: 20,
                maxAgeSeconds: 60 * 60 * 6
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          },
          {
            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 30
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          }
        ]
      }
    })
  ],
  build: {
    target: 'es2020',
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'zustand', 'idb-keyval']
        }
      }
    }
  }
});
