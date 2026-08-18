/**
 * Single-file client + ESM host build for dsh-custom-commands.
 *
 * The web server serves exactly one file per plugin
 * (/plugins/dsh-custom-commands/client.js), so the client half is one CJS bundle
 * wrapped in the ModuleLoader factory handshake; @deepseek-ai/dsh-* stay
 * external (the profile's healed node_modules and the app's module system
 * provide them). The host half is plain ESM for Node, externalizing
 * @deepseek-ai/dsh-* while bundling schemastery and zod (the Loader validates
 * Config against the schema; the wire codecs must travel with the bundle).
 */
import { build } from 'esbuild'
import { existsSync, mkdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

mkdirSync('lib', { recursive: true })

const dshExternal = ['@deepseek-ai/cordis', '@deepseek-ai/dsh-*']

await build({
  entryPoints: ['src/index.ts'],
  outfile: 'lib/index.js',
  bundle: true,
  format: 'esm',
  platform: 'node',
  target: ['node22'],
  sourcemap: true,
  external: dshExternal,
  logLevel: 'info',
})

await build({
  entryPoints: ['src/client/index.ts'],
  outfile: 'lib/client.js',
  bundle: true,
  format: 'cjs',
  platform: 'browser',
  target: ['es2022'],
  sourcemap: true,
  external: [...dshExternal, 'react', 'react-dom', 'react/jsx-runtime', 'react/jsx-dev-runtime', 'scheduler'],
  banner: {
    js: "window.__ModuleLoader__.load({ id: 'dsh-custom-commands', factory: (require) => { var module = { exports: {} }; var exports = module.exports;",
  },
  footer: {
    js: 'return module.exports; } });',
  },
  logLevel: 'info',
})

// Emit .d.ts next to the bundles. Invoke tsc through node for a path that
// works identically under npm and pnpm on both Windows and POSIX.
const tsc = 'node_modules/typescript/bin/tsc'
if (!existsSync(tsc)) {
  throw new Error('typescript is not installed; run `npm install` first')
}
execFileSync(process.execPath, [tsc, '-p', 'tsconfig.json'], { stdio: 'inherit' })
