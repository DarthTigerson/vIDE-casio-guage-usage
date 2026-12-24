import { build } from 'esbuild'
import { cpSync, mkdirSync, rmSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(fileURLToPath(import.meta.url))
const p = (...s) => resolve(root, ...s)

rmSync(p('dist'), { recursive: true, force: true })
mkdirSync(p('dist/assets'), { recursive: true })

// Renderer: ES module, React resolved from the host at runtime.
await build({
  entryPoints: [p('src/renderer/index.tsx')],
  outfile: p('dist/renderer.js'),
  bundle: true,
  format: 'esm',
  platform: 'browser',
  target: 'es2022',
  jsx: 'automatic',
  minify: true,
  alias: {
    react: p('src/renderer/shims/react.ts'),
    'react/jsx-runtime': p('src/renderer/shims/jsx-runtime.ts'),
    'react/jsx-dev-runtime': p('src/renderer/shims/jsx-runtime.ts'),
  },
  define: { 'process.env.NODE_ENV': '"production"' },
})

cpSync(p('manifest.json'), p('dist/manifest.json'))
// Everything in assets/ (icon, screenshots) ships; store/README.md is the Store's About text.
cpSync(p('assets'), p('dist/assets'), { recursive: true })
cpSync(p('store/README.md'), p('dist/README.md'))
console.log('built dist/')
cpSync(p('src/renderer/style.css'), p('dist/style.css'))
