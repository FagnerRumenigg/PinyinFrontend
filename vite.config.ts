import { fileURLToPath, URL } from 'node:url'

import vue from '@vitejs/plugin-vue'
import { defineConfig, loadEnv, type Plugin, type ProxyOptions } from 'vite'
import vueDevTools from 'vite-plugin-vue-devtools'

import { apiProxy } from './config/apiProxy.ts'

// The built page may only use its own files. Development needs inline scripts, so it is left out.
const contentSecurityPolicy: Plugin = {
  name: 'content-security-policy',
  apply: 'build',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      attrs: {
        'http-equiv': 'Content-Security-Policy',
        // The HEIC converter and the text reader run in workers made from their own code, which
        // the page turns into blob addresses; the barcode and text readers are WebAssembly
        content:
          "default-src 'self'; script-src 'self' 'wasm-unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data:; worker-src blob:",
      },
      injectTo: 'head-prepend',
    },
  ],
}

// https://vite.dev/config/
export default defineConfig(({ command, mode }) => {
  // Only the development server talks to the back-end; build and tests need no variables
  const needsApi = command === 'serve' && mode !== 'test'
  const proxy: Record<string, ProxyOptions> = needsApi
    ? { '/api': apiProxy(loadEnv(mode, process.cwd(), 'PINYIN_')) }
    : {}

  return {
    // Relative paths, so that the desktop window can open the page from disk
    base: './',
    plugins: [vue(), vueDevTools(), contentSecurityPolicy],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: { proxy },
  }
})
