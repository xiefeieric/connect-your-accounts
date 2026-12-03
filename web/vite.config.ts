import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

const API_SERVER = 'http://localhost:8080'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: { '/api': API_SERVER },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
})
