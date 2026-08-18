import type { ClientContext } from '@deepseek-ai/dsh-client-runtime/client';
/** Required services: the Remote carrier and the picker pipeline. */
export declare const inject: string[];
/**
 * Compose the user-defined command surface.
 * @param ctx - client root context.
 */
export declare function apply(ctx: ClientContext): void;
