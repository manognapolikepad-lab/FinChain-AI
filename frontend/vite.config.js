import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig(({ mode }) => {
  const frontendEnv = loadEnv(mode, __dirname, '');
  const backendEnv = loadEnv(mode, path.resolve(__dirname, '../backend'), '');
  const supabaseUrl = frontendEnv.VITE_SUPABASE_URL
    || process.env.VITE_SUPABASE_URL
    || backendEnv.SUPABASE_URL
    || backendEnv.NEXT_PUBLIC_SUPABASE_URL
    || '';
  const supabaseAnonKey = frontendEnv.VITE_SUPABASE_ANON_KEY
    || process.env.VITE_SUPABASE_ANON_KEY
    || backendEnv.SUPABASE_ANON_KEY
    || backendEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
    || '';

  return {
    plugins: [react()],
    define: {
      'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(supabaseUrl),
      'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify(supabaseAnonKey),
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: process.env.FINCHAIN_API_TARGET || 'http://localhost:5000',
          changeOrigin: true,
        },
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('/node_modules/@supabase/')) return 'supabase';
            if (
              id.includes('/node_modules/react/')
              || id.includes('/node_modules/react-dom/')
              || id.includes('/node_modules/react-router')
            ) {
              return 'react-vendor';
            }
            return undefined;
          },
        },
      },
    },
  };
});
