import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  server: {
    proxy: {
      // Proxy para autenticação OAuth2 do Sentinel Hub clássico
      '/sh-auth': {
        target: 'https://services.sentinel-hub.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/sh-auth/, '/auth'),
        secure: true,
      },
      // Proxy para Process API do Sentinel Hub clássico
      '/sh-api': {
        target: 'https://services.sentinel-hub.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/sh-api/, '/api'),
        secure: true,
      },
      // Proxy para autenticação OAuth2 do CDSE (Copernicus)
      '/cdse-auth': {
        target: 'https://identity.dataspace.copernicus.eu',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/cdse-auth/, '/auth'),
        secure: true,
      },
      // Proxy para Process API do CDSE (Copernicus)
      '/cdse-api': {
        target: 'https://sh.dataspace.copernicus.eu',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/cdse-api/, '/api'),
        secure: true,
      },
    },
  },
})
