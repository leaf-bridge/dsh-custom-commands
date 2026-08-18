/**
 * Pure command-file parsing and prompt-template expansion. No host filesystem
 * or platform imports: the client bundles this module for expansion and the
 * host reuses the same parser, so the two halves agree on the file format.
 */
import type { CommandEntry } from './contract.ts'

/** Frontmatter delimiters: a leading `---` block of `key: value` lines. */
const FRONTMATTER = /^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/

/** `$ARGUMENTS` / `$@` / `$1`…`$9` / `$$` template tokens. */
const ARG_TOKENS = /\$\$|\$ARGUMENTS|\$@|\$([1-9])/g

/** Parsed file body: everything except the resolved source tag. */
export type ParsedCommand = Omit<CommandEntry, 'source'>

/** One tokenized `/query`: the command name and any whitespace-separated args. */
export interface CommandQuery {
  readonly name: string
  readonly args: readonly string[]
}

/**
 * Parse one `.md` command file. The leading `---` block (when present) is
 * frontmatter with one `key: value` per line; the remainder is the template
 * body. `description` and `argument` are the recognized keys; anything else is
 * ignored, and a missing block means the whole file is the body.
 */
export function parseCommandFile(text: string, name: string): ParsedCommand {
  let description: string | undefined
  let argument: string | undefined
  let body = text
  const match = FRONTMATTER.exec(text)
  if (match !== null) {
    body = text.slice(match[0].length)
    for (const line of match[1].split(/\r?\n/)) {
      const index = line.indexOf(':')
      if (index === -1) continue
      const key = line.slice(0, index).trim()
      const value = line.slice(index + 1).trim()
      if (key === 'description') description = value === '' ? undefined : value
      else if (key === 'argument') argument = value === '' ? undefined : value
    }
  }
  // Optional keys are added only when defined: the Typert gateway's wire
  // boundary rejects `undefined` values as not JSON-safe, so a present-but-
  // undefined `description`/`argument` would fail `assertJsonValue`.
  return {
    name,
    ...(description !== undefined ? { description } : {}),
    ...(argument !== undefined ? { argument } : {}),
    body: body.trimEnd(),
  }
}

/** Split the text after `/` into the command name and its arguments. */
export function parseQuery(query: string): CommandQuery {
  const trimmed = query.trim()
  const parts = trimmed === '' ? [] : trimmed.split(/\s+/)
  return { name: parts[0] ?? '', args: parts.slice(1) }
}

/**
 * Expand `$ARGUMENTS`, `$@`, `$1`…`$9`, and `$$` in a template body.
 * `$ARGUMENTS`/`$@` expand to all args space-joined, `$N` to the Nth arg
 * (missing ⇒ empty), and `$$` to a literal `$`. Unmatched `$name` stays as-is.
 */
export function expandCommandBody(body: string, args: readonly string[]): string {
  const all = args.join(' ')
  return body.replace(ARG_TOKENS, (match, digit: string | undefined) => {
    if (match === '$$') return '$'
    if (match === '$ARGUMENTS' || match === '$@') return all
    if (digit === undefined) return ''
    return args[Number(digit) - 1] ?? ''
  })
}
