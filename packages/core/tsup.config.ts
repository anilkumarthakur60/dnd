import { defineConfig } from 'tsup'
import { copyFile } from 'node:fs/promises'

export default defineConfig((options) => ({
  entry: ['src/index.ts'],
  format: ['esm', 'cjs', 'iife'],
  globalName: 'DndCore',
  dts: true,
  sourcemap: true,
  // Keep dist in watch mode so the adapters can resolve core while it rebuilds.
  clean: !options.watch,
  target: 'es2020',
  onSuccess: async () => {
    await copyFile('src/styles.css', 'dist/styles.css')
  },
}))
