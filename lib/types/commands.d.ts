/**
 * Pure command-file parsing and prompt-template expansion. No host filesystem
 * or platform imports: the client bundles this module for expansion and the
 * host reuses the same parser, so the two halves agree on the file format.
 */
import type { CommandEntry } from './contract.ts';
/** Parsed file body: everything except the resolved source tag. */
export type ParsedCommand = Omit<CommandEntry, 'source'>;
/** One tokenized `/query`: the command name and any whitespace-separated args. */
export interface CommandQuery {
    readonly name: string;
    readonly args: readonly string[];
}
/**
 * Parse one `.md` command file. The leading `---` block (when present) is
 * frontmatter with one `key: value` per line; the remainder is the template
 * body. `description` and `argument` are the recognized keys; anything else is
 * ignored, and a missing block means the whole file is the body.
 */
export declare function parseCommandFile(text: string, name: string): ParsedCommand;
/** Split the text after `/` into the command name and its arguments. */
export declare function parseQuery(query: string): CommandQuery;
/**
 * Expand `$ARGUMENTS`, `$@`, `$1`…`$9`, and `$$` in a template body.
 * `$ARGUMENTS`/`$@` expand to all args space-joined, `$N` to the Nth arg
 * (missing ⇒ empty), and `$$` to a literal `$`. Unmatched `$name` stays as-is.
 */
export declare function expandCommandBody(body: string, args: readonly string[]): string;
