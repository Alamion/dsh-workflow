import { useCallback, useMemo, useSyncExternalStore } from 'react';

import type {
    ProjectionValues,
    SessionListSnapshot,
    SessionRow,
    SessionsFace,
    SessionStatusSnapshot,
    WorkspaceListSnapshot,
    WorkspacesFace,
    WorkspaceView,
} from './host';
import { boardStatus } from './status';

export const RECENT_LIMIT = 24;

/** Never evict a running or blocked conversation just because its last message is old. */
export function recentSessions(
    { ids, rows, children }: SessionCatalogue,
    statuses: SessionStatusSnapshot
): readonly string[] {
    if (ids.length <= RECENT_LIMIT) return ids;
    const active = (id: string) => {
        const { state } = boardStatus(statuses.get(id));
        return state === 'running' || state === 'waiting';
    };
    const ordered = [...ids].sort((a, b) => (rows[b]?.updatedAt ?? 0) - (rows[a]?.updatedAt ?? 0));
    return ordered.filter(
        (id, index) => index < RECENT_LIMIT || active(id) || children?.get(id)?.some(active)
    );
}

const noop = () => {};

export interface SessionCatalogue {
    children?: ReadonlyMap<string, readonly string[]>;
    ids: readonly string[];
    rows: Record<string, SessionRow>;
    projections?: SessionListSnapshot['projectionsBySession'];
}

const EMPTY: SessionCatalogue = Object.freeze({ ids: [], rows: {} });
const EMPTY_WORKSPACES: readonly WorkspaceView[] = Object.freeze([]);

function subscribeTo(
    source: { subscribe?(listener: () => void): () => void } | undefined,
    listener: () => void
): () => void {
    if (source?.subscribe === undefined) return noop;
    try {
        return source.subscribe(listener);
    } catch {
        return noop;
    }
}

/**
 * `ids` is the membership authority; `byId` also holds retained fallback rows,
 * so only rows reachable through ids become cards.
 */
export function readCatalogue(snapshot: SessionListSnapshot | undefined): SessionCatalogue {
    if (snapshot === undefined) return EMPTY;
    const ids = Array.isArray(snapshot.ids) ? snapshot.ids : [];
    const byId = snapshot.byId ?? {};
    const rows: Record<string, SessionRow> = {};
    for (const id of ids) {
        const row = byId[id];
        if (row !== undefined) rows[id] = row;
    }
    return { ids, rows, projections: snapshot.projectionsBySession };
}

/** DSH publishes whole projection keys independently; explicit null clears older data. */
export function sessionMetrics(summary?: ProjectionValues, full?: ProjectionValues) {
    const values = { ...summary, ...full };
    const pressure = values.contextPressure;
    const used = pressure?.projectedTokens ?? pressure?.pressureTokens;
    const capacity = pressure?.contextWindow;
    const context =
        typeof used === 'number' &&
        Number.isFinite(used) &&
        used >= 0 &&
        typeof capacity === 'number' &&
        Number.isFinite(capacity) &&
        capacity > 0
            ? { used, capacity, percent: Math.min(100, Math.round((used / capacity) * 100)) }
            : undefined;
    const selection = values.modelSelection;
    const last = selection?.lastUsed;
    const next = selection?.next;
    const goal = values.goal?.goal;
    return {
        context,
        last,
        next:
            next?.model && (next.model !== last?.model || next.provider !== last?.provider)
                ? next
                : undefined,
        goal: goal && goal.phase !== 'complete' ? goal : undefined,
        prompt: values.turnOutline?.at(-1)?.prompt?.trim() || undefined,
    };
}

/** Human-facing card title; blank entries are New Session placeholders. */
export function sessionTitle(row: SessionRow | undefined, untitled: string): string {
    if (row?.blank === true) return untitled;
    for (const value of [row?.title, row?.displayTitle]) {
        if (typeof value === 'string' && value.trim() !== '') return value;
    }
    return untitled;
}

/** The board shows chats, so New Session placeholders stay off the canvas. */
export function selectBoardSessions(catalogue: SessionCatalogue): SessionCatalogue {
    const listed = new Set(catalogue.ids.filter((id) => catalogue.rows[id]?.blank !== true));
    const children = new Map<string, string[]>();
    const ids = [...listed].filter((id) => {
        const row = catalogue.rows[id];
        const parent = row?.parentId;
        if (row?.origin !== 'subagent' || !parent || !listed.has(parent) || parent === id)
            return true;
        // Only direct children are drawn. A deeper descendant stays reachable as a card.
        if (catalogue.rows[parent]?.origin === 'subagent') return true;
        const bucket = children.get(parent) ?? [];
        bucket.push(id);
        children.set(parent, bucket);
        return false;
    });
    return { ...catalogue, ids, children };
}

/** Workspace rows (session ownership and the creation date shown in a group). */
export function useWorkspaceItems(
    workspaces: WorkspacesFace | undefined
): readonly WorkspaceView[] {
    const list = workspaces?.list;
    const subscribe = useCallback((listener: () => void) => subscribeTo(list, listener), [list]);
    const getSnapshot = useCallback((): WorkspaceListSnapshot | undefined => {
        try {
            return list?.getSnapshot();
        } catch {
            return undefined;
        }
    }, [list]);
    const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
    return useMemo(() => {
        const items = snapshot?.items;
        return Array.isArray(items) ? items : EMPTY_WORKSPACES;
    }, [snapshot]);
}

/** Host-listed sessions, kept live through `useSyncExternalStore`. */
export function useSessionCatalogue(sessions: SessionsFace | undefined): SessionCatalogue {
    const list = sessions?.list;
    const subscribe = useCallback((listener: () => void) => subscribeTo(list, listener), [list]);
    const getSnapshot = useCallback((): SessionListSnapshot | undefined => {
        try {
            return list?.getSnapshot();
        } catch {
            return undefined;
        }
    }, [list]);
    const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
    return useMemo(() => readCatalogue(snapshot), [snapshot]);
}
