/**
 * dsh-custom-commands client plugin: the browser half of the user-defined slash
 * command. Mounts the customCommands Remote namespace and registers the '/'
 * trigger source (picker landing the expanded template text). The Host only
 * discovers and serves the user's command files; expansion happens here.
 */
// Type-only: the ctx.remote merge.
import type {} from '@deepseek-ai/dsh-api-remotes/client'
import type { ClientContext, SessionId } from '@deepseek-ai/dsh-client-runtime/client'
import type { InputTriggerServiceContract } from '@deepseek-ai/dsh-client-ui-input-trigger/client'
import type { CommandEntry } from '../contract.ts'
import { CUSTOM_COMMANDS_REMOTE } from './remote.ts'
import { createCommandsSource } from './source.ts'

/** Required services: the Remote carrier and the picker pipeline. */
export const inject = ['inputTriggers', 'remote']

/** The mounted customCommands namespace service's callable face. */
interface CustomCommandsNamespaceFace {
  list(sessionId: SessionId, signal?: AbortSignal): Promise<{ ok: true; value: readonly CommandEntry[] } | { ok: false; error: { code: string; message: string; details: object } }>
}

/**
 * Compose the user-defined command surface.
 * @param ctx - client root context.
 */
export function apply(ctx: ClientContext): void {
  let commandsRemote: CustomCommandsNamespaceFace | undefined

  // The mounted namespace handle resolves through the service store
  // (`ctx.reflect.get`), not through `ctx.remote.customCommands`: the generated
  // style dotted read walks the cordis fiber chain, which stops at the Loader's
  // runtime-less internal forks between a plugin entry and the root fiber.
  ctx.effect(async () => {
    const dispose = await ctx.remote.$mount(CUSTOM_COMMANDS_REMOTE)
    commandsRemote = (ctx.reflect as unknown as { get(name: string): unknown }).get('remote.customCommands') as CustomCommandsNamespaceFace | undefined
    if (commandsRemote === undefined) {
      throw new Error('dsh-custom-commands: the customCommands Remote namespace did not mount')
    }
    return () => {
      commandsRemote = undefined
      void dispose()
    }
  }, 'dsh-custom-commands: remote')

  const inputTriggers = ctx.get('inputTriggers') as InputTriggerServiceContract

  const { source, invalidateAll } = createCommandsSource({
    list: async (sessionId, signal) => {
      if (commandsRemote === undefined) throw new Error('dsh-custom-commands: the customCommands Remote is not mounted')
      const result = await commandsRemote.list(sessionId, signal)
      if (!result.ok) throw new Error(`list failed: ${result.error.code}: ${result.error.message}`)
      return result.value
    },
  })

  ctx.effect(() => inputTriggers.registerSource(source), 'dsh-custom-commands: slash source')

  // Reconnect may have rebuilt the host: cached lists die with it.
  ctx.on('connection/reset', () => {
    invalidateAll()
  })
}
