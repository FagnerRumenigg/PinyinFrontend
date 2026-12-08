import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'

// Builds the desktop processes, one file each: the mode is "main" or "preload".
// The sandboxed preload cannot require other local files.
export default defineConfig(({ mode }) => ({
  publicDir: false,
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    ssr: true,
    target: 'node22',
    outDir: 'dist-electron',
    emptyOutDir: mode === 'main',
    rolldownOptions: {
      input: `electron/${mode}.ts`,
      external: ['electron', /^node:/],
      output: { format: 'cjs', entryFileNames: `${mode}.cjs` },
    },
  },
}))
