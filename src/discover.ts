/**
 * Host-side command discovery over node:fs. Reads the project-scoped
 * `.dsh/commands`, any configured extra directories, and the global
 * `$DSH_HOME/commands` directory; first name wins, so project commands shadow
 * global ones. Only regular `*.md` files are considered; the basename (minus
 * the extension) is the command name. Discovery is best-effort: unreadable
 * directories and files are skipped rather than failing the endpoint.
 */
import { readdir, readFile } from 'node:fs/promises'
import { join, basename, extname } from 'node:path'
import { homedir } from 'node:os'
import { parseCommandFile } from './commands.ts'
import type { CommandEntry } from './contract.ts'

/** One discovered command file's text plus its source tag. */
interface Candidate {
  readonly text: string
  readonly name: string
  readonly source: CommandEntry['source']
}

/** One ordered discovery directory. */
export interface CommandDir {
  readonly dir: string
  readonly source: CommandEntry['source']
}

/** Resolve the DSH home directory (env override, then ~/.dsh). */
export function dshHome(): string {
  const env = process.env.DSH_HOME
  if (env !== undefined && env !== '') return env
  return join(homedir(), '.dsh')
}

/** List `*.md` files in one directory; missing/unreadable dirs yield nothing. */
async function readCommandDir(dir: string, source: CommandEntry['source']): Promise<Candidate[]> {
  let entries
  try {
    entries = await readdir(dir, { withFileTypes: true })
  } catch {
    return []
  }
  const out: Candidate[] = []
  for (const entry of entries) {
    if (!entry.isFile() || extname(entry.name) !== '.md') continue
    const name = basename(entry.name, '.md')
    if (name === '') continue
    try {
      const text = await readFile(join(dir, entry.name), 'utf8')
      out.push({ text, name, source })
    } catch {
      // Unreadable file is skipped; discovery stays best-effort.
    }
  }
  return out
}

/** Ordered source directories for one workspace (project → custom → global). */
export function commandDirs(workspace: string | undefined, extraDirs: readonly string[]): readonly CommandDir[] {
  const dirs: CommandDir[] = []
  if (workspace !== undefined) {
    dirs.push({ dir: join(workspace, '.dsh', 'commands'), source: 'project' })
  }
  for (const dir of extraDirs) dirs.push({ dir, source: 'custom' })
  dirs.push({ dir: join(dshHome(), 'commands'), source: 'global' })
  return dirs
}

/**
 * Discover and parse every command; first-seen name wins (project shadows
 * global), and the result is name-sorted and bounded by `max`.
 */
export async function discoverCommands(
  workspace: string | undefined,
  extraDirs: readonly string[],
  max: number,
): Promise<readonly CommandEntry[]> {
  const seen = new Set<string>()
  const out: CommandEntry[] = []
  for (const { dir, source } of commandDirs(workspace, extraDirs)) {
    const candidates = await readCommandDir(dir, source)
    for (const candidate of candidates) {
      if (seen.has(candidate.name)) continue
      seen.add(candidate.name)
      out.push({ ...parseCommandFile(candidate.text, candidate.name), source })
      if (out.length >= max) break
    }
    if (out.length >= max) break
  }
  out.sort((a, b) => (a.name < b.name ? -1 : 1))
  return out
}
