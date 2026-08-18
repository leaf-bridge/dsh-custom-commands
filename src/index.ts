/**
 * dsh-custom-commands host plugin: mounts the `customCommands` Typert Remote service
 * (user-defined command discovery for the browser's `/` picker) and registers
 * its strict Typert manifest. The client half ships in the same package
 * (`./client`); the web server serves it under /plugins/dsh-custom-commands/client.js.
 */
import type { Context } from '@deepseek-ai/cordis'
import z from '@deepseek-ai/schemastery'
// Type-only: brings the `ctx.typert` Context merge into this program.
import type {} from '@deepseek-ai/dsh-typert-registry'
import { CustomCommandsRuntime } from './runtime.ts'
import { TYPERT_MANIFEST } from './typert.ts'
import type { ResolvedConfig } from './types.ts'

/** Cordis plugin name (the Loader entry and client bundle id). */
export const name = 'dsh-custom-commands'

/** Services required before load: the Typert registry. */
export const inject = ['typert']

/** Host plugin configuration, validated at load by the Loader. */
export interface Config {
  /** Hard cap on commands discovered per workspace. */
  maxCommands: number
  /** Extra directories scanned for `*.md` commands (beyond project + global). */
  commandsDirs: string[]
}

/**
 * Configuration schema: deployment-varying bounds stay tunable from the
 * profile patch. The inferred schema type keeps the callable form accepting
 * partial input, so `Config({})` yields the defaults (what the Loader does).
 */
export const Config = z.object({
  maxCommands: z.natural().min(1).default(500),
  commandsDirs: z.array(z.string()).default([]),
})

/**
 * Mount the customCommands service and its strict manifest.
 * @param ctx - host cordis context.
 * @param config - validated plugin configuration (schema defaults applied).
 */
export function apply(ctx: Context, config?: Config): void {
  const resolved: ResolvedConfig = Config(config ?? {})
  new CustomCommandsRuntime(ctx, resolved)
  // Strict endpoint registration: the gateway resolves customCommands/list
  // from this manifest, independent of decorator marker state.
  ctx.effect(() => {
    const dispose = ctx.typert.register(TYPERT_MANIFEST)
    return () => { void dispose() }
  }, 'dsh-custom-commands: typert manifest')
}
