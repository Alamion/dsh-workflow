import { describe, expect, it } from 'vitest';

import { boardStatus } from '../src/client/status';

describe('board status', () => {
    it('shows a pending interaction before a running flag', () => {
        expect(
            boardStatus({
                running: true,
                pendingInteraction: { kind: 'approval' },
            })
        ).toEqual({ state: 'waiting', labelKey: 'status.waitingApproval' });
        expect(boardStatus({ pendingInteraction: { kind: 'question' } })).toEqual({
            state: 'waiting',
            labelKey: 'status.waitingAnswer',
        });
    });

    it('maps running, completed and idle states', () => {
        expect(boardStatus({ running: true })).toEqual({
            state: 'running',
            labelKey: 'status.running',
        });
        expect(boardStatus({ completionUnread: true })).toEqual({
            state: 'done',
            labelKey: 'status.completed',
        });
        expect(boardStatus(undefined)).toEqual({ state: 'idle', labelKey: 'status.idle' });
    });
});
