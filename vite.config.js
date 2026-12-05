import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Let the browser code read the same NEXT_PUBLIC_ variables Oriole used
  // (DATABASE_URL has no prefix, so it never reaches the browser).
  envPrefix: ['VITE_', 'NEXT_PUBLIC_'],
  server: {
    // Send API calls to the tRPC server started by `npm run dev` (server/index.ts).
    proxy: {
      '/api/trpc': 'http://localhost:3001',
    },
  },
})

