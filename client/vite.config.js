import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api/rss': 'http://127.0.0.1:3002',
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/src/data/generatedArticles.json') || id.includes('\\src\\data\\generatedArticles.json')) {
            return 'generated-articles'
          }
        },
      },
    },
  },
})
