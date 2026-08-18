/**
 * Pure command-name ranking for the `/` menu. A plain query matches command
 * names (never template bodies); exact > prefix > substring > compact
 * subsequence, ties broken by name length then alphabetical. The empty query
 * returns the alphabetical browse view.
 */
import type { CommandEntry } from '../contract.ts'

/** Ranked top-N commands whose name matches `query`. */
export function rankCommands(
  commands: readonly CommandEntry[],
  query: string,
  limit: number,
): readonly CommandEntry[] {
  const q = query.trim().toLowerCase()
  if (q === '') return [...commands].sort(byName).slice(0, limit)
  return commands
    .map(command => ({ command, score: scoreName(command.name.toLowerCase(), q) }))
    .filter(entry => entry.score >= 0)
    .sort((a, b) => b.score - a.score
      || a.command.name.length - b.command.name.length
      || (a.command.name < b.command.name ? -1 : 1))
    .slice(0, limit)
    .map(entry => entry.command)
}

function byName(a: CommandEntry, b: CommandEntry): number {
  return a.name < b.name ? -1 : 1
}

/** Exact, prefix, substring, then compact subsequence scoring for one name. */
export function scoreName(name: string, query: string): number {
  if (name === query) return 5000
  if (name.startsWith(query)) return 4500 - name.length
  const contained = name.indexOf(query)
  if (contained >= 0) return 4000 - contained * 10 - name.length
  let first = -1
  let previous = -1
  let gaps = 0
  let at = 0
  for (const ch of query) {
    const found = name.indexOf(ch, at)
    if (found < 0) return -1
    if (first < 0) first = found
    if (previous >= 0) gaps += found - previous - 1
    previous = found
    at = found + 1
  }
  return 3000 - first * 10 - gaps * 5 - name.length
}
