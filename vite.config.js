import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: '/bengaluru-airpulse-3d/',
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 2500
  }
})
