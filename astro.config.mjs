import node from '@astrojs/node';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';

// SSR: страницы каталога и кабинета собираются на сервере при каждом запросе.
export default defineConfig({
  output: 'server',
  security: { allowedDomains: [{ protocol: 'http', hostname: '81.90.24.194', port: '11111' }] },
  adapter: node({ mode: 'standalone' }),
  // Панель Astro на защите только мешает показывать витрину.
  devToolbar: { enabled: false },
  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'viewport',
  },
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
    ssr: {
      external: ['sharp', 'exceljs', '@prisma/client'],
    },
    server: {
      // База и загруженные фото лежат в data/ и не должны перезапускать dev-сервер.
      watch: {
        ignored: ['**/data/**', '**/*.db', '**/*.db-journal'],
      },
    },
  },
});
