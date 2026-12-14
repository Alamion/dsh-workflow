import type { SessionStatus } from './host';

export type BoardStatusState = 'running' | 'waiting' | 'done' | 'idle';

export interface BoardStatus {
    state: BoardStatusState;
    labelKey: string;
}

const PENDING_LABEL: Record<string, string> = {
    approval: 'status.waitingApproval',
    'plan-review': 'status.planReview',
    question: 'status.waitingAnswer',
};

/**
 * Actionability order: a pending question hides a stale running flag; a fresh
 * completion is worth showing before plain idle.
 */
export function boardStatus(status: SessionStatus | undefined): BoardStatus {
    const kind = status?.pendingInteraction?.kind;
    if (typeof kind === 'string') {
        return {
            state: 'waiting',
            labelKey: PENDING_LABEL[kind] ?? 'status.waiting',
        };
    }
    if (status?.running === true) {
        return { state: 'running', labelKey: 'status.running' };
    }
    if (status?.completionUnread === true) {
        return { state: 'done', labelKey: 'status.completed' };
    }
    return { state: 'idle', labelKey: 'status.idle' };
}
