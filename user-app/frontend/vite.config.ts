import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
    plugins: [react()],
    server: {
        port: 5173,
        proxy: {
            // Proxy API requests to backend
            '/api': {
                target: 'http://localhost:2487',
                changeOrigin: true,
                secure: false
            }
        }
    }
});
