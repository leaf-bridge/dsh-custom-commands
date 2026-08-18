/**
 * The hand-written host Typert manifest for the customCommands Remote.
 * Registered through `ctx.typert.register` in the plugin body, it claims the
 * wire endpoint through the strict registry — the same path generated
 * `./typert` artifacts use — so the Host Gateway resolves `customCommands/list`
 * without consulting the `@Remote` marker table. That marker independence
 * matters in the harness's source-launch development environment, where the
 * tsx-loaded gateway and a profile-loaded plugin bundle can hold separate
 * copies of the decorator module state.
 */
import type { TypertContribution } from '@deepseek-ai/dsh-typert-registry/types'
import { CUSTOM_COMMANDS_INVOCATIONS } from './contract.ts'

/** The customCommands namespace's host manifest (strict codecs shared with the client). */
export const TYPERT_MANIFEST: TypertContribution = {
  package: 'dsh-custom-commands',
  face: 'host',
  schemas: [],
  model: {
    services: [
      {
        key: 'customCommands',
        exportName: 'CustomCommandsRuntime',
        description: 'User-defined slash-command discovery for the composer picker.',
        tags: [],
        members: [
          {
            kind: 'method',
            name: 'list',
            signature: 'list(agent: Agent, signal: AbortSignal): Promise<readonly CommandEntry[]>',
          },
        ],
        types: [],
      },
    ],
    events: [],
    objects: [],
  },
  invocations: CUSTOM_COMMANDS_INVOCATIONS,
}
