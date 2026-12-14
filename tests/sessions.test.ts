import { describe, expect, it } from 'vitest';

import type { SessionCatalogue } from '../src/client/sessions';
import {
    readCatalogue,
    recentSessions,
    selectBoardSessions,
    sessionMetrics,
    sessionTitle,
} from '../src/client/sessions';

const catalogue = (rows: SessionCatalogue['rows'], ids = Object.keys(rows)): SessionCatalogue => ({
    ids,
    rows,
});

describe('DSH session metrics', () => {
    it('combines list and detailed keys, including cleared goals and a changed route', () => {
        const summary = {
            modelSelection: {
                lastUsed: { provider: 'a', model: 'm' },
                next: { provider: 'b', model: 'm' },
            },
            goal: { goal: { phase: 'active' as const, objective: 'old' } },
        };
        const result = sessionMetrics(summary, {
            goal: null,
            turnOutline: [{ prompt: 'first' }, { prompt: ' latest ' }],
        });
        expect(result.goal).toBeUndefined();
        expect(result.prompt).toBe('latest');
        expect(result.last?.provider).toBe('a');
        expect(result.next?.provider).toBe('b');
        expect(
            sessionMetrics({ modelSelection: { lastUsed: { model: 'm' }, next: { model: 'm' } } })
                .next
        ).toBeUndefined();
    });

    it('matches DSH occupancy, distinguishing missing data, zero and overflow', () => {
        const context = (projectedTokens?: number, pressureTokens?: number, contextWindow = 100) =>
            sessionMetrics({ contextPressure: { projectedTokens, pressureTokens, contextWindow } })
                .context;
        expect(context()).toBeUndefined();
        expect(context(50, undefined, 0)).toBeUndefined();
        expect(context(0, 20)?.percent).toBe(0);
        expect(context(undefined, 20)?.percent).toBe(20);
        expect(context(124)).toEqual({ used: 124, capacity: 100, percent: 100 });
    });

    it('preserves per-id projections when filtering blank sessions', () => {
        const result = selectBoardSessions(
            readCatalogue({
                ids: ['a', 'b'],
                byId: { a: { id: 'a', blank: true }, b: { id: 'b' } },
                projectionsBySession: {
                    b: { state: 'ready', values: { turnOutline: [{ prompt: 'B' }] } },
                },
            })
        );
        expect(result.ids).toEqual(['b']);
        expect(result.projections?.b?.values.turnOutline?.[0]?.prompt).toBe('B');
    });
});

describe('session catalogue', () => {
    it('includes older running, pending and active child owners outside the latest 24 roots', () => {
        const rows = Object.fromEntries(
            Array.from({ length: 1000 }, (_, i) => [`s${i}`, { id: `s${i}`, updatedAt: i }])
        );
        const source = { ...catalogue(rows), children: new Map([['s3', ['child']]]) };
        const result = recentSessions(
            source,
            new Map([
                ['s1', { running: true }],
                ['s2', { pendingInteraction: { kind: 'approval' } }],
                ['child', { running: true }],
                ['s999', { running: true }],
            ])
        );
        expect(result).toHaveLength(27);
        expect(result[0]).toBe('s999');
        expect(result.slice(-4)).toEqual(['s976', 's3', 's2', 's1']);
        expect(source.ids).toHaveLength(1000);
    });
    it('nests only confirmed children of visible roots, leaving forks and orphans accessible', () => {
        const result = selectBoardSessions(
            catalogue({
                root: { id: 'root' },
                child: { id: 'child', origin: 'subagent', parentId: 'root' },
                fork: { id: 'fork', parentId: 'root' },
                orphan: { id: 'orphan', origin: 'subagent', parentId: 'absent' },
            })
        );
        expect(result.ids).toEqual(['root', 'fork', 'orphan']);
        expect(result.children?.get('root')).toEqual(['child']);
    });
    it('keeps only ids that have a row', () => {
        const snapshot = {
            ids: ['a', 'missing'],
            byId: { a: { id: 'a', title: 'Alpha' } },
        };
        expect(readCatalogue(snapshot).ids).toEqual(['a', 'missing']);
        expect(readCatalogue(snapshot).rows).toEqual({ a: { id: 'a', title: 'Alpha' } });
    });

    it('drops blank New Session placeholders from the board', () => {
        const input = catalogue({
            a: { id: 'a', title: 'Chat' },
            b: { id: 'b', blank: true, title: 'default-workspace' },
        });
        expect(selectBoardSessions(input).ids).toEqual(['a']);
    });

    it('prefers the durable title and falls back to displayTitle', () => {
        expect(sessionTitle({ id: 'a', title: 'Title', displayTitle: 'Display' }, 'Untitled')).toBe(
            'Title'
        );
        expect(sessionTitle({ id: 'a', displayTitle: 'Display' }, 'Untitled')).toBe('Display');
        expect(sessionTitle({ id: 'a', title: '   ' }, 'Untitled')).toBe('Untitled');
        expect(sessionTitle(undefined, 'Untitled')).toBe('Untitled');
    });

    it('never shows a workspace name for a blank entry', () => {
        expect(
            sessionTitle(
                {
                    id: 'a',
                    blank: true,
                    title: 'default-workspace',
                    displayTitle: 'default-workspace',
                },
                'Untitled'
            )
        ).toBe('Untitled');
    });
});
