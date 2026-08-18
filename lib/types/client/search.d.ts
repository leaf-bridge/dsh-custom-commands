/**
 * Pure command-name ranking for the `/` menu. A plain query matches command
 * names (never template bodies); exact > prefix > substring > compact
 * subsequence, ties broken by name length then alphabetical. The empty query
 * returns the alphabetical browse view.
 */
import type { CommandEntry } from '../contract.ts';
/** Ranked top-N commands whose name matches `query`. */
export declare function rankCommands(commands: readonly CommandEntry[], query: string, limit: number): readonly CommandEntry[];
/** Exact, prefix, substring, then compact subsequence scoring for one name. */
export declare function scoreName(name: string, query: string): number;
