import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: true,
    port: 5578,
    proxy: {
      '/api': 'http://localhost:5577',
      '/uploads': 'http://localhost:5577'
    }
  }
});
