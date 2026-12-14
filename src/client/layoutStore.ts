import type { Viewport } from '@xyflow/react';

import type { Layers, Point } from './placement';

const KEY = 'dsh-workflow:layout:v1';
const MAX_CARDS = 5000;
const coordinate = (n: unknown): n is number =>
    typeof n === 'number' && Number.isFinite(n) && Math.abs(n) <= 1e7;

interface Layout {
    positions: Map<string, Point>;
    viewport: Viewport | null;
    layers: Layers;
}

/** Only explicit geometry and layer preferences survive a reload, never session content. */
export function readLayout(all = false): Layout | null {
    try {
        const raw = window.localStorage.getItem(all ? `${KEY}:all` : KEY);
        if (!raw || raw.length > 2_000_000) return null;
        const { version, positions, viewport, layers } = JSON.parse(raw);
        if (
            version !== 1 ||
            !Array.isArray(positions) ||
            positions.length > MAX_CARDS ||
            typeof layers?.agents !== 'boolean' ||
            typeof layers.tools !== 'boolean'
        )
            return null;
        const points = new Map<string, Point>();
        for (const [id, x, y] of positions) {
            if (
                typeof id !== 'string' ||
                !id ||
                id.length > 512 ||
                !coordinate(x) ||
                !coordinate(y)
            )
                return null;
            points.set(id, { x, y });
        }
        if (
            viewport !== null &&
            (!coordinate(viewport.x) ||
                !coordinate(viewport.y) ||
                !coordinate(viewport.zoom) ||
                viewport.zoom < 0.05 ||
                viewport.zoom > 1.5)
        )
            return null;
        return {
            positions: points,
            viewport: viewport && { x: viewport.x, y: viewport.y, zoom: viewport.zoom },
            layers: { agents: layers.agents, tools: layers.tools },
        };
    } catch {
        return null;
    }
}

export function saveLayout(layout: Layout, ids: readonly string[], manual: boolean, all = false) {
    try {
        const positions = [];
        for (const id of ids) {
            const point = layout.positions.get(id);
            if (point) positions.push([id, point.x, point.y]);
        }
        if (positions.length > MAX_CARDS) return;
        window.localStorage.setItem(
            all ? `${KEY}:all` : KEY,
            JSON.stringify({
                version: 1,
                positions,
                viewport: manual ? layout.viewport : null,
                layers: layout.layers,
            })
        );
    } catch {
        // Storage can be blocked or full; the panel still has its in-memory layout.
    }
}
