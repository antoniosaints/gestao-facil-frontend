import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath } from 'node:url'
export default defineConfig({
  root: 'qa/site-onboarding', publicDir: '../../public', plugins: [vue()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: { host: '127.0.0.1', port: 4195, strictPort: true, fs: { allow: [fileURLToPath(new URL('.', import.meta.url))] } },
})
