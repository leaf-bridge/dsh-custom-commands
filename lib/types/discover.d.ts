import type { CommandEntry } from './contract.ts';
/** One ordered discovery directory. */
export interface CommandDir {
    readonly dir: string;
    readonly source: CommandEntry['source'];
}
/** Resolve the DSH home directory (env override, then ~/.dsh). */
export declare function dshHome(): string;
/** Ordered source directories for one workspace (project → custom → global). */
export declare function commandDirs(workspace: string | undefined, extraDirs: readonly string[]): readonly CommandDir[];
/**
 * Discover and parse every command; first-seen name wins (project shadows
 * global), and the result is name-sorted and bounded by `max`.
 */
export declare function discoverCommands(workspace: string | undefined, extraDirs: readonly string[], max: number): Promise<readonly CommandEntry[]>;
