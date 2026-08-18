/**
 * The '/' input-trigger source: turns the ui-input-trigger pipeline into the
 * user-defined command picker. `candidates` fetches the command list once per
 * session and filters locally per keystroke; `onPick` lands the expanded
 * template text — the draft gains the readable command body, no chip. Pure
 * factory over injected deps: the browser bundle wires the real Remote, tests
 * wire stubs.
 */
import type { InputTriggerSource } from '@deepseek-ai/dsh-client-ui-input-trigger/client';
import type { SessionId } from '@deepseek-ai/dsh-client-runtime/client';
import type { CommandEntry } from '../contract.ts';
declare module '@deepseek-ai/dsh-client-ui-input-trigger/client' {
    interface InputTriggerCandidate {
        /** Source-owned stable value (the expanded template text) for a display name. */
        readonly value?: string;
    }
}
/** Owner source name (the menu group label). */
export declare const SOURCE_NAME = "custom-commands";
/** Design cap on visible picker rows. */
export declare const MAX_CANDIDATES = 12;
/** How long one session's command list stays hot before the next menu open refetches. */
export declare const INDEX_TTL_MS = 30000;
/** Everything the source needs that the browser bundle supplies (tests stub). */
export interface CommandsSourceDeps {
    /** List the addressed session's user-defined commands (Remote wrapper). */
    list(sessionId: SessionId, signal: AbortSignal): Promise<readonly CommandEntry[]>;
    /** Monotonic clock for list freshness (default Date.now). */
    now?: () => number;
}
/** The registered source plus the cache teardown the wiring layer owns. */
export interface CommandsSource {
    readonly source: InputTriggerSource;
    /** Drop every per-session cache (connection reset). */
    invalidateAll(): void;
}
/**
 * Build the '/' trigger source over the injected deps. One source per plugin
 * fiber; per-session caches live in the returned closure and die with it.
 */
export declare function createCommandsSource(deps: CommandsSourceDeps): CommandsSource;
