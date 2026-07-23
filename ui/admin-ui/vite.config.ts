import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      '/api': { target: 'http://127.0.0.1:9040', changeOrigin: true },
      '/booking-api': {
        target: 'http://127.0.0.1:9041',
        changeOrigin: true,
        rewrite: path => path.replace(/^\/booking-api/, '/api'),
      },
      '/actuator': { target: 'http://127.0.0.1:9140', changeOrigin: true },
    },
  },
});
