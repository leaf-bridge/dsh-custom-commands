/**
 * The '/' input-trigger source: turns the ui-input-trigger pipeline into the
 * user-defined command picker. `candidates` fetches the command list once per
 * session and filters locally per keystroke; `onPick` lands the expanded
 * template text — the draft gains the readable command body, no chip. Pure
 * factory over injected deps: the browser bundle wires the real Remote, tests
 * wire stubs.
 */
import type { InputTriggerCandidate, InputTriggerSource } from '@deepseek-ai/dsh-client-ui-input-trigger/client'
import type { SessionId } from '@deepseek-ai/dsh-client-runtime/client'
import type { CommandEntry } from '../contract.ts'
import { expandCommandBody, parseQuery } from '../commands.ts'
import { rankCommands } from './search.ts'

declare module '@deepseek-ai/dsh-client-ui-input-trigger/client' {
  interface InputTriggerCandidate {
    /** Source-owned stable value (the expanded template text) for a display name. */
    readonly value?: string
  }
}

/** Owner source name (the menu group label). */
export const SOURCE_NAME = 'custom-commands'

/** Design cap on visible picker rows. */
export const MAX_CANDIDATES = 12

/** How long one session's command list stays hot before the next menu open refetches. */
export const INDEX_TTL_MS = 30_000

/** Per-session list fetch: the shared promise, its abort handle, and the settled snapshot. */
interface ListCache {
  readonly promise: Promise<readonly CommandEntry[]>
  readonly abort: AbortController
  /** Settled snapshot backing synchronous reads; unset while in flight. */
  settled?: readonly CommandEntry[]
  /** Monotonic clock reading at fetch start (TTL base). */
  readonly at: number
}

/** Everything the source needs that the browser bundle supplies (tests stub). */
export interface CommandsSourceDeps {
  /** List the addressed session's user-defined commands (Remote wrapper). */
  list(sessionId: SessionId, signal: AbortSignal): Promise<readonly CommandEntry[]>
  /** Monotonic clock for list freshness (default Date.now). */
  now?: () => number
}

/** The registered source plus the cache teardown the wiring layer owns. */
export interface CommandsSource {
  readonly source: InputTriggerSource
  /** Drop every per-session cache (connection reset). */
  invalidateAll(): void
}

/**
 * Build the '/' trigger source over the injected deps. One source per plugin
 * fiber; per-session caches live in the returned closure and die with it.
 */
export function createCommandsSource(deps: CommandsSourceDeps): CommandsSource {
  const now = deps.now ?? (() => Date.now())
  const fetches = new Map<SessionId, ListCache>()

  const fetchList = (sessionId: SessionId, signal?: AbortSignal): Promise<readonly CommandEntry[]> => {
    const existing = fetches.get(sessionId)
    const fresh = existing !== undefined && now() - existing.at < INDEX_TTL_MS
    if (fresh) {
      if (existing.settled !== undefined) return Promise.resolve(existing.settled)
      // In flight and fresh: join it. The candidate caller's own signal is
      // superseded per keystroke; the shared fetch outlives the menu.
      return existing.promise
    }
    if (existing !== undefined) {
      fetches.delete(sessionId)
      existing.abort.abort()
    }
    const abort = new AbortController()
    const promise = deps.list(sessionId, abort.signal)
    const entry: ListCache = { promise, abort, at: now() }
    fetches.set(sessionId, entry)
    promise.then(
      (commands) => { entry.settled = commands },
      () => {
        // A failed fetch must not poison the key: the next consumer retries.
        if (fetches.get(sessionId) === entry) fetches.delete(sessionId)
      },
    )
    if (signal !== undefined) {
      // A superseded keystroke just yields early; the shared fetch stays warm.
      return promise.then(commands => (signal.aborted ? [] : commands))
    }
    return promise
  }

  const invalidateAll = (): void => {
    for (const [key, entry] of [...fetches]) {
      fetches.delete(key)
      entry.abort.abort()
    }
  }

  const source: InputTriggerSource = {
    trigger: '/',
    name: SOURCE_NAME,
    order: 20,
    async candidates(session, { query, signal }) {
      const commands = await fetchList(session.sessionId, signal)
      if (signal.aborted) return []
      const { name } = parseQuery(query)
      return rankCommands(commands, name, MAX_CANDIDATES).map(command => ({
        name: command.name,
        description: command.description,
        hint: command.argument,
        value: expandCommandBody(command.body, []),
      }))
    },
    warm(session) {
      // Fire-and-forget scope-birth prewarm; the shared fetch reports through
      // candidates.
      fetchList(session.sessionId).catch(() => {})
    },
    onPick({ candidate }) {
      if (candidate.value === undefined) return undefined
      // Plain-text insertion: the draft gains the expanded template body.
      return { text: candidate.value }
    },
  }

  return { source, invalidateAll }
}
