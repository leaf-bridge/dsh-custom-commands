import ts from 'typescript'
import { defineConfig } from 'vitest/config'

const decoratorSyntax = /@(?:Remote|RemoteScope)\b/

/**
 * Pre-transform standard (stage-3) decorators with the TypeScript compiler:
 * vitest's esbuild pipeline does not accept the `@Remote` decorators the host
 * runtime uses, so decorator-bearing modules pass through `ts.transpileModule`
 * first — the same approach the harness's shared vitest config takes. v1 tests
 * only cover the decorator-free pure modules, but the plugin keeps this so the
 * runtime becomes testable without a config change.
 */
function standardDecoratorPlugin() {
  return {
    name: 'dsh-commands-standard-decorators',
    enforce: 'pre' as const,
    transform(code: string, id: string) {
      const file = id.split('?', 1)[0]!
      if (!/\.[cm]?tsx?$/.test(file) || !decoratorSyntax.test(code)) return
      const result = ts.transpileModule(code, {
        fileName: file,
        compilerOptions: {
          target: ts.ScriptTarget.ES2024,
          module: ts.ModuleKind.ESNext,
          sourceMap: true,
        },
      })
      return {
        code: result.outputText.replace(/\n?\/\/# sourceMappingURL=.*$/u, '\n'),
        map: result.sourceMapText,
      }
    },
  }
}

export default defineConfig({
  plugins: [standardDecoratorPlugin()],
  test: {
    environment: 'node',
    include: ['tests/**/*.spec.ts'],
  },
})
