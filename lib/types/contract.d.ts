/**
 * The dsh-custom-commands wire contract, shared verbatim by the host manifest
 * (`ctx.typert.register` in typert.ts) and the client contribution
 * (`ctx.remote.$mount` in client/remote.ts). The service exposes user-defined
 * command discovery only: command files live on the host filesystem and their
 * prompt-template bodies cross this boundary as ordinary text. Expansion
 * happens client-side at pick time.
 */
import { z } from 'zod';
import type { InvocationDescriptor } from '@deepseek-ai/dsh-typert-protocol';
/** One discovered command: its resolved name, display metadata, and template body. */
export interface CommandEntry {
    readonly name: string;
    /** One-line description shown in the picker. */
    readonly description?: string;
    /** Argument hint shown in the picker; present ⇒ the command accepts arguments. */
    readonly argument?: string;
    /** Prompt-template body (`$ARGUMENTS`-style tokens are expanded by the client). */
    readonly body: string;
    /** Where the file came from (display + precedence). */
    readonly source: 'project' | 'global' | 'custom';
}
/** Wire codec: one session identity (branded string on the wire). */
export declare const sessionIdSchema: z.ZodString;
/** Strict wire codec for one command entry. */
export declare const commandEntrySchema: z.ZodReadonly<z.ZodObject<{
    name: z.ZodString;
    description: z.ZodOptional<z.ZodString>;
    argument: z.ZodOptional<z.ZodString>;
    body: z.ZodString;
    source: z.ZodEnum<{
        project: "project";
        global: "global";
        custom: "custom";
    }>;
}, z.core.$strip>>;
/** The customCommands Remote namespace's strict invocation descriptors. */
export declare const CUSTOM_COMMANDS_INVOCATIONS: readonly InvocationDescriptor[];
