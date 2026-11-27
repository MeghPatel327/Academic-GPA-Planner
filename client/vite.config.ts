import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import { resolve } from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
      '@components': resolve(__dirname, './src/components'),
      '@pages': resolve(__dirname, './src/pages'),
      '@hooks': resolve(__dirname, './src/hooks'),
      '@utils': resolve(__dirname, './src/utils'),
      '@config': resolve(__dirname, './src/config'),
      '@types': resolve(__dirname, './src/types'),
    },
  },
  server: {
    port: 5173,
    open: true,
  },
  define: {
    'process.env': {
      NEXT_PUBLIC_FIREBASE_API_KEY: JSON.stringify(process.env.NEXT_PUBLIC_FIREBASE_API_KEY || 'demo-api-key'),
      NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: JSON.stringify(process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || 'demo-project.firebaseapp.com'),
      NEXT_PUBLIC_FIREBASE_PROJECT_ID: JSON.stringify(process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'demo-project'),
    },
  },
  envPrefix: ['VITE_', 'NEXT_PUBLIC_'],
});