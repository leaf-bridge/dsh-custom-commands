/**
 * The dsh-custom-commands host Remote service (`ctx.customCommands`, wire namespace
 * `customCommands`). Registered as a TypertRemoteService so the Host Gateway's
 * source-mode discovery exports its @Remote methods to the Web client under
 * `/api/customCommands/list` with zero generated artifacts. Only the user's
 * own command files are read; nothing else in the workspace is touched.
 */
import type { Context } from '@deepseek-ai/cordis'
import { Remote, TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol'
import type { Agent } from '@deepseek-ai/dsh-agent'
import { discoverCommands } from './discover.ts'
import type { CommandEntry } from './contract.ts'
import type { ResolvedConfig } from './types.ts'

/** Command discovery service: list the addressed workspace's user-defined commands. */
export class CustomCommandsRuntime extends TypertRemoteService {
  /**
   * Register the service under the `customCommands` key (the wire namespace).
   * @param ctx - owning cordis context.
   * @param config - resolved plugin configuration.
   */
  constructor(
    ctx: Context,
    private readonly config: ResolvedConfig,
  ) {
    super(ctx, 'customCommands')
  }

  /**
   * Discover the addressed agent's commands and return them name-sorted.
   * @param agent - the live agent resolved from the `agentId` wire field; its
   *   session header owns the workspace cwd.
   * @param signal - caller lifetime (checked before the walk begins).
   */
  @Remote
  async list(agent: Agent, signal: AbortSignal): Promise<readonly CommandEntry[]> {
    if (signal.aborted) throw signal.reason
    const cwd = agent.session.header.cwd
    return discoverCommands(cwd, this.config.commandsDirs, this.config.maxCommands)
  }
}
