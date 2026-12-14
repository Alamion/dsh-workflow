import { z } from 'zod';

const LIMIT = 12;
const tool = z.object({
    name: z.string().max(80),
    count: z.number().int().positive(),
    status: z.enum(['running', 'done', 'error', 'interrupted']),
});
const viewSchema = z.object({
    started: z.number().nullable(),
    elapsed: z.number().nonnegative().nullable(),
    total: z.number().int().nonnegative(),
    tools: z.array(tool).max(LIMIT),
});
export type Activity = z.infer<typeof viewSchema>;
const stateSchema = viewSchema.extend({
    inherited: z.number(),
    latest: z.array(z.string()).max(LIMIT),
});
type State = z.infer<typeof stateSchema>;
type Event = { seq: number; time: number } & (
    | { type: 'turn/start' | 'turn/end' }
    | { type: 'tool/call'; data: { name: string; callId: string } }
    | { type: 'tool/result'; data: { message: { source: { callId: string }; isError?: boolean } } }
);

function interrupt(state: State): State {
    return {
        ...state,
        latest: [],
        tools: state.tools.map((t) =>
            t.status === 'running' ? { ...t, status: 'interrupted' } : t
        ),
    };
}

/** Counts cover the session's own log. Status is that of the newest call of each name. */
function fold(state: State, event: Event): State {
    if (event.seq < state.inherited) return state;
    switch (event.type) {
        case 'turn/start':
            return { ...interrupt(state), started: event.time, elapsed: null };
        case 'turn/end':
            return {
                ...interrupt(state),
                started: null,
                elapsed: state.started === null ? null : Math.max(0, event.time - state.started),
            };
        case 'tool/call': {
            const name = event.data.name.slice(0, 80);
            const index = state.tools.findIndex((t) => t.name === name);
            if (index < 0 && state.tools.length === LIMIT)
                return { ...state, total: state.total + 1 };
            const count = (state.tools[index]?.count ?? 0) + 1;
            return {
                ...state,
                total: state.total + 1,
                tools: [
                    { name, count, status: 'running' },
                    ...state.tools.filter((_, i) => i !== index),
                ],
                latest: [event.data.callId, ...state.latest.filter((_, i) => i !== index)],
            };
        }
        case 'tool/result': {
            const { message } = event.data;
            const index = state.latest.indexOf(message.source.callId);
            if (index < 0) return state;
            return {
                ...state,
                tools: state.tools.map((t, i) =>
                    i === index ? { ...t, status: message.isError ? 'error' : 'done' } : t
                ),
            };
        }
        default:
            return state;
    }
}

export const activityProjection = {
    key: 'workflowActivity',
    stateVersion: 1,
    stateSchema,
    init: (_header: unknown, inherited: number): State => ({
        inherited,
        started: null,
        elapsed: null,
        total: 0,
        tools: [],
        latest: [],
    }),
    apply: fold,
    wire: {
        viewSchema,
        summary: true,
        view: ({ started, elapsed, total, tools }: State): Activity => ({
            started,
            elapsed,
            total,
            tools,
        }),
    },
};
