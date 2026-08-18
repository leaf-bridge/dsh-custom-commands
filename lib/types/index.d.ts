/**
 * dsh-custom-commands host plugin: mounts the `customCommands` Typert Remote service
 * (user-defined command discovery for the browser's `/` picker) and registers
 * its strict Typert manifest. The client half ships in the same package
 * (`./client`); the web server serves it under /plugins/dsh-custom-commands/client.js.
 */
import type { Context } from '@deepseek-ai/cordis';
import z from '@deepseek-ai/schemastery';
/** Cordis plugin name (the Loader entry and client bundle id). */
export declare const name = "dsh-custom-commands";
/** Services required before load: the Typert registry. */
export declare const inject: string[];
/** Host plugin configuration, validated at load by the Loader. */
export interface Config {
    /** Hard cap on commands discovered per workspace. */
    maxCommands: number;
    /** Extra directories scanned for `*.md` commands (beyond project + global). */
    commandsDirs: string[];
}
/**
 * Configuration schema: deployment-varying bounds stay tunable from the
 * profile patch. The inferred schema type keeps the callable form accepting
 * partial input, so `Config({})` yields the defaults (what the Loader does).
 */
export declare const Config: z<Schemastery.ObjectS<{
    maxCommands: z<number, number>;
    commandsDirs: z<string[], string[]>;
}>, Schemastery.ObjectT<{
    maxCommands: z<number, number>;
    commandsDirs: z<string[], string[]>;
}>>;
/**
 * Mount the customCommands service and its strict manifest.
 * @param ctx - host cordis context.
 * @param config - validated plugin configuration (schema defaults applied).
 */
export declare function apply(ctx: Context, config?: Config): void;
