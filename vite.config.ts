import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { coveLocalPreviewProxy } from './scripts/preview-proxy.ts';

const ROOT = resolve(import.meta.dirname);
const pkg = JSON.parse(readFileSync(resolve(ROOT, 'package.json'), 'utf8')) as { version: string };

/**
 * Cove build configuration.
 *
 * Production builds never register the local preview proxy: all network-fetching
 * dev middleware lives in scripts/preview-proxy.ts and only runs under `vite`
 * or `vite preview`. `build.manifest` feeds the initial-vs-lazy bundle budget.
 */
export default defineConfig(({ command, isPreview }) => ({
  define: {
    __COVE_VERSION__: JSON.stringify(pkg.version)
  },
  plugins:
    command === 'serve' || isPreview ? [svelte(), coveLocalPreviewProxy()] : [svelte()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: true
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
    allowedHosts: true
  },
  build: {
    target: 'es2022',
    minify: 'terser',
    manifest: true,
    terserOptions: {
      compress: { inline: false }
    },
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        newtab: resolve(ROOT, 'index.html'),
        blocked: resolve(ROOT, 'blocked.html'),
        background: resolve(ROOT, 'src/background/index.ts')
      },
      output: {
        entryFileNames: (chunkInfo: { name: string }) => {
          if (chunkInfo.name === 'background') return 'background.js';
          return 'assets/[name]-[hash].js';
        },
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]'
      }
    }
  }
}));
