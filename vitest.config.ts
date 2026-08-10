import { defineConfig } from 'vitest/config'
import { fileURLToPath, URL } from 'node:url'

// Kept separate from vite.config.ts: vitest bundles its own internal Vite
// version, and merging its `test` option into the app's PluginOption types
// produces spurious structural type conflicts between the two Vite copies.
// Vitest's CLI prefers this file automatically when both are present.
export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
