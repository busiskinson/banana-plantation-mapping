import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // MapLibre's worker is an ES module (see MapView.jsx).
  worker: { format: 'es' },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.js'],
    globals: true,
    css: false,
    testTimeout: 15000,
    // Tests must not depend on the developer's .env.local (or hit the live database):
    // always run the data service in mock mode unless a test asks for 'supabase' explicitly.
    env: { VITE_DATA_MODE: 'mock' },
  },
})
