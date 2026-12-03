import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const API_SERVER = 'http://localhost:8080'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // The web app calls /api on its own origin; the dev server forwards it to Spring Boot.
    proxy: {
      '/api': API_SERVER,
    },
  },
})
