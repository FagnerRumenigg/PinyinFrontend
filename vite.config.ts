import { fileURLToPath, URL } from 'node:url'

import vue from '@vitejs/plugin-vue'
import { defineConfig, loadEnv, type ProxyOptions } from 'vite'
import vueDevTools from 'vite-plugin-vue-devtools'

import { apiProxy } from './config/apiProxy.ts'

// https://vite.dev/config/
export default defineConfig(({ command, mode }) => {
  // Only the development server talks to the back-end; build and tests need no variables
  const needsApi = command === 'serve' && mode !== 'test'
  const proxy: Record<string, ProxyOptions> = needsApi
    ? { '/api': apiProxy(loadEnv(mode, process.cwd(), 'PINYIN_')) }
    : {}

  return {
    plugins: [vue(), vueDevTools()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: { proxy },
  }
})
