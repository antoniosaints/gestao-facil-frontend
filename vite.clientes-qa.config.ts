import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath } from 'node:url'
export default defineConfig({
  root: 'qa/clientes',
  publicDir: fileURLToPath(new URL('./public', import.meta.url)),
  plugins: [vue()],
  define: {
    'import.meta.env.VITE_API_URL': JSON.stringify('/qa-api'),
    'import.meta.env.VITE_BACKEND_URL': JSON.stringify(''),
  },
  resolve: {
    alias: [
      {
        find: '@/pluguins/socket',
        replacement: fileURLToPath(new URL('./qa/clientes/socket.ts', import.meta.url)),
      },
      { find: '@', replacement: fileURLToPath(new URL('./src', import.meta.url)) },
    ],
  },
  server: {
    host: '127.0.0.1',
    port: 4196,
    strictPort: true,
    fs: { allow: [fileURLToPath(new URL('.', import.meta.url))] },
  },
})
