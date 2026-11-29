import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],

  server: {
    port: 3000,
    proxy: {
      // All /api/* calls → API Gateway running on port 8080
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        // Vite strips the /api prefix so the gateway sees the path as-is:
        //   /api/members → http://localhost:8080/api/members
        // If your gateway does NOT use an /api prefix, uncomment the rewrite:
        // rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
})
