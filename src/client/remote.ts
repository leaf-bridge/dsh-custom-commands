/**
 * The client-side Typert Remote contribution for the dsh-custom-commands host
 * service: mounts the shared strict descriptors into `ctx.remote.customCommands`.
 * The descriptors and codecs come from the shared contract module, so the
 * browser bundle and the host manifest stay on one wire definition.
 */
import type { RemoteResult, TypertRemoteContribution } from '@deepseek-ai/dsh-typert-protocol'
import type { SessionId } from '@deepseek-ai/dsh-client-runtime/client'
import { CUSTOM_COMMANDS_INVOCATIONS } from '../contract.ts'
import type { CommandEntry } from '../contract.ts'

export type { CommandEntry } from '../contract.ts'

/** The customCommands Remote namespace's client contribution. */
export const CUSTOM_COMMANDS_REMOTE: TypertRemoteContribution = {
  package: 'dsh-custom-commands',
  descriptors: CUSTOM_COMMANDS_INVOCATIONS,
}

declare module '@deepseek-ai/dsh-typert-protocol' {
  // Typed face of the mounted namespace. Note: the runtime access is NOT the
  // dotted `ctx.remote.customCommands` read — that path walks the cordis fiber
  // chain and stops at the Loader's runtime-less internal forks between a
  // plugin entry and the root fiber. The plugin resolves the namespace service
  // through `ctx.reflect.get('remote.customCommands')` instead (see client/index.ts).
  interface TypertRemoteNamespace$637573746f6d436f6d6d616e6473 {
    list: (agentId: SessionId, signal?: AbortSignal) => Promise<RemoteResult<readonly import('../contract.ts').CommandEntry[]>>
  }
  interface TypertRemoteMap {
    'customCommands/list': (agentId: SessionId, signal?: AbortSignal) => Promise<RemoteResult<readonly import('../contract.ts').CommandEntry[]>>
  }
  interface TypertRemoteNamespaceMap {
    customCommands: TypertRemoteNamespace$637573746f6d436f6d6d616e6473
  }
}
