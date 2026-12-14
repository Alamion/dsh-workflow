import type { Context } from '@deepseek-ai/cordis';

import { activityProjection } from './activity';

export const inject = ['sessionProjections'];

/** DSH owns replay, checkpoints, wire delivery and release on fiber disposal. */
export async function apply(
    ctx: Context & {
        sessionProjections: { register(definition: typeof activityProjection): Promise<unknown> };
    }
): Promise<void> {
    await ctx.sessionProjections.register(activityProjection);
}
