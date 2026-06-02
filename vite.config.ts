import { rmSync } from 'node:fs'
import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import electron from 'vite-plugin-electron'
import pkg from './package.json'

export default defineConfig(({ command }) => {
  rmSync('dist-electron', { recursive: true, force: true })

  const isServe = command === 'serve'
  const isBuild = command === 'build'
  const sourcemap = isServe || !!process.env.VSCODE_DEBUG

  return {
    resolve: {
      alias: {
        '@': path.join(__dirname, 'src'),
      },
    },
    plugins: [
      react(),
      tailwindcss(),
      electron([
        {
          entry: 'electron/main/index.ts',
          onstart(options) {
            options.startup()
          },
          vite: {
            build: {
              sourcemap,
              minify: isBuild,
              outDir: 'dist-electron/main',
              lib: {
                entry: 'electron/main/index.ts',
                formats: ['es'],
              },
              rollupOptions: {
                external: Object.keys(pkg.dependencies),
                output: {
                  entryFileNames: 'index.js',
                },
              },
            },
          },
        },
        {
          entry: 'electron/preload/index.ts',
          onstart(options) {
            options.reload()
          },
          vite: {
            build: {
              sourcemap,
              minify: isBuild,
              outDir: 'dist-electron/preload',
              lib: {
                entry: 'electron/preload/index.ts',
                formats: ['cjs'],
              },
              rollupOptions: {
                output: {
                  entryFileNames: 'index.js',
                },
              },
            },
          },
        },
      ]),
    ],
    clearScreen: false,
  }
})
