import { describe, expect, it } from 'vitest';

import {
    CARD_HEIGHT,
    CARD_WIDTH,
    COLUMNS,
    GAP_X,
    GAP_Y,
    groupFrame,
    layoutBoard,
    nextFreeSlot,
    slotPosition,
} from '../src/client/placement';

describe('board placement', () => {
    it('reserves the tool tail without letting it widen the workspace frame', () => {
        const group = { key: 'a', label: 'A', ids: ['parent', 'plain'] };
        const pos = layoutBoard(
            [group],
            true,
            { width: 2000, height: 260 },
            new Map([['parent', 800]])
        );
        expect(pos.plain!.x - pos.parent!.x).toBe(800 + GAP_X);
        const frame = groupFrame(['parent'], pos, new Map([['parent', 646]]))!;
        expect(frame.x + frame.width).toBeLessThan(pos.parent!.x + 800);
        expect(frame.x + frame.width).toBeGreaterThan(pos.parent!.x + 646);
    });
    it('uses the wide panel and packs four workspaces without crossing frames', () => {
        const groups = Array.from({ length: 4 }, (_, i) => ({
            key: String(i),
            label: String(i),
            ids: Array.from({ length: 6 }, (_, j) => `${i}-${j}`),
        }));
        const positions = layoutBoard(groups, true, { width: 3560, height: 2100 });
        const frames = groups.map((g) => groupFrame(g.ids, positions)!);
        expect(new Set(frames.map((f) => f.x)).size).toBeGreaterThan(1);
        for (const [i, a] of frames.entries()) {
            expect(a.x + a.width).toBeLessThanOrEqual(3560);
            expect(a.y + a.height).toBeLessThanOrEqual(2100);
            for (const b of frames.slice(i + 1))
                expect(
                    a.x + a.width <= b.x ||
                        b.x + b.width <= a.x ||
                        a.y + a.height <= b.y ||
                        b.y + b.height <= a.y
                ).toBe(true);
        }
    });
    it('lays cards out in a two-column grid', () => {
        expect(slotPosition(0)).toEqual({ x: 0, y: 0 });
        expect(slotPosition(COLUMNS - 1)).toEqual({
            x: (COLUMNS - 1) * (CARD_WIDTH + GAP_X),
            y: 0,
        });
        expect(slotPosition(COLUMNS)).toEqual({ x: 0, y: CARD_HEIGHT + GAP_Y });
    });

    it('keeps appending cards instead of stacking them on a moved card', () => {
        const occupied = [{ x: 0, y: 0 }];
        expect(nextFreeSlot(occupied)).toEqual({ x: CARD_WIDTH + GAP_X, y: 0 });
    });

    it('skips every grid slot taken by a dragged card', () => {
        const occupied = [slotPosition(0), slotPosition(1), slotPosition(2)];
        expect(nextFreeSlot(occupied)).toEqual(slotPosition(3));
    });
});
