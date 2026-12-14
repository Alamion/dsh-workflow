import { afterEach, expect, it, vi } from 'vitest';

import { readLayout, saveLayout } from '../src/client/layoutStore';

afterEach(() => {
    vi.unstubAllGlobals();
});

const layout = {
    positions: new Map([
        ['a', { x: 10, y: -20 }],
        ['old', { x: 1, y: 1 }],
    ]),
    viewport: { x: 5, y: 6, zoom: 1.17 },
    layers: { tools: false, agents: true },
};

it('keeps the All camera and offscreen cards when Recent is rearranged', () => {
    const data = new Map();
    vi.stubGlobal('window', {
        localStorage: { getItem: data.get.bind(data), setItem: data.set.bind(data) },
    });
    saveLayout(layout, ['a', 'old'], true, true);
    saveLayout(layout, ['a'], false);
    expect(readLayout(true)).toEqual(layout);
    expect(readLayout()?.viewport).toBeNull();
    expect([...readLayout()!.positions.keys()]).toEqual(['a']);
});

it('rejects invalid cameras and tolerates blocked writes', () => {
    const raw = JSON.stringify({
        ...layout,
        version: 1,
        positions: [],
        viewport: { x: 0, y: 0, zoom: 0 },
    });
    vi.stubGlobal('window', {
        localStorage: {
            getItem: () => raw,
            setItem: () => {
                throw new Error('quota');
            },
        },
    });
    expect(readLayout()).toBeNull();
    expect(() => saveLayout(layout, ['a'], true)).not.toThrow();
});
