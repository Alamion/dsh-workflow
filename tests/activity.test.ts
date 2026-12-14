import { describe, expect, it } from 'vitest';

import { activityProjection as unit } from '../src/host/activity';

const call = (seq: number, name = 'read') => ({
    type: 'tool/call' as const,
    seq,
    time: 1000 + seq,
    data: { name, callId: `id${seq}`, arguments: 'private' },
});
const result = (seq: number, id: number, isError = false) => ({
    type: 'tool/result' as const,
    seq,
    time: 1000 + seq,
    data: { message: { source: { callId: `id${id}` }, isError } },
});

describe('workflow projection', () => {
    it('ignores inherited calls and late results, restores an in-flight checkpoint', () => {
        let s = unit.init({}, 2);
        expect(unit.apply(s, call(1))).toBe(s);
        s = unit.apply(s, { type: 'turn/start', seq: 2, time: 900 });
        s = unit.apply(unit.apply(s, call(3)), call(4));
        s = unit.stateSchema.parse(s);
        s = unit.apply(s, result(5, 4, true));
        expect(unit.apply(s, result(6, 3))).toBe(s);
        s = unit.apply(s, call(7, 'grep'));
        const view = unit.wire.view(unit.apply(s, { type: 'turn/end', seq: 8, time: 1400 }));
        expect(view).toEqual({
            started: null,
            elapsed: 500,
            total: 3,
            tools: [
                { name: 'grep', status: 'interrupted', count: 1 },
                { name: 'read', status: 'error', count: 2 },
            ],
        });
    });
    it('bounds the summary and keeps totals without serializing inputs or identifiers', () => {
        let s = unit.init({}, 0);
        for (let i = 0; i < 128; i++) s = unit.apply(s, call(i, `tool-${i}`));
        const view = unit.wire.view(s);
        expect(view.total).toBe(128);
        expect(view.tools).toHaveLength(12);
        expect(JSON.stringify(view)).not.toMatch(/private|id0|latest/);
    });
});
