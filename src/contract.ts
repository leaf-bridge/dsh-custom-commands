/**
 * The dsh-custom-commands wire contract, shared verbatim by the host manifest
 * (`ctx.typert.register` in typert.ts) and the client contribution
 * (`ctx.remote.$mount` in client/remote.ts). The service exposes user-defined
 * command discovery only: command files live on the host filesystem and their
 * prompt-template bodies cross this boundary as ordinary text. Expansion
 * happens client-side at pick time.
 */
import { z } from 'zod'
import type { InvocationDescriptor } from '@deepseek-ai/dsh-typert-protocol'

/** One discovered command: its resolved name, display metadata, and template body. */
export interface CommandEntry {
  readonly name: string
  /** One-line description shown in the picker. */
  readonly description?: string
  /** Argument hint shown in the picker; present ⇒ the command accepts arguments. */
  readonly argument?: string
  /** Prompt-template body (`$ARGUMENTS`-style tokens are expanded by the client). */
  readonly body: string
  /** Where the file came from (display + precedence). */
  readonly source: 'project' | 'global' | 'custom'
}

/** Wire codec: one session identity (branded string on the wire). */
export const sessionIdSchema = z.string().min(1)

/** Strict wire codec for one command entry. */
export const commandEntrySchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  argument: z.string().optional(),
  body: z.string(),
  source: z.enum(['project', 'global', 'custom']),
}).readonly()

/** The customCommands Remote namespace's strict invocation descriptors. */
export const CUSTOM_COMMANDS_INVOCATIONS: readonly InvocationDescriptor[] = [
  {
    id: 'dsh-custom-commands#customCommands/list',
    service: 'customCommands',
    namespace: 'customCommands',
    method: 'list',
    invocation: { kind: 'direct' },
    parameters: [
      {
        name: 'agent',
        wire: 'agentId',
        source: 'lookup',
        lookup: 'agent',
        // The type symbol must equal the agent lookup provider's wire identity
        // exactly — the gateway's strict path rejects a mismatched symbol.
        codec: { mode: 'strict', typeSymbol: '@deepseek-ai/dsh-session/types#SessionId', schema: sessionIdSchema },
      },
    ],
    cancellation: { parameter: 'signal' },
    result: {
      mode: 'strict',
      typeSymbol: 'dsh-custom-commands#CommandEntry[]',
      schema: z.array(commandEntrySchema),
    },
  },
]
