import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { imagetools } from 'vite-imagetools'

export default defineConfig({
  plugins: [
    react(),
    imagetools(),
  ],
  build: {
    rollupOptions: {
      output: {
        // Code splitting para lazy loading de rotas
        manualChunks(id) {
          if (id.includes('framer-motion')) return 'motion'
          if (id.includes('posthog-js') || id.includes('@sentry')) return 'analytics'
          if (id.includes('node_modules/react') || id.includes('node_modules/react-dom')) return 'vendor'
        },
      },
    },
  },
})
