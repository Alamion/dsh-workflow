import type { BoardGroup } from './groups';

export interface Point {
    x: number;
    y: number;
}

/** Card box used by the free-slot scan; keep in sync with `.dw-card` in styles. */
export const CARD_WIDTH = 288;
export const CARD_HEIGHT = 128;
export const GAP_X = 28;
export const GAP_Y = 24;
export const COLUMNS = 2;
export const PADDING = 24;
export const GROUP_HEADER = 36;
export const GROUP_GAP = 36;
export const TOOL_WIDTH = 154;
export const CHILD_WIDTH = 204;
export interface Layers {
    tools: boolean;
    agents: boolean;
}
export function branchWidth(layers: Layers) {
    const lane = layers.tools ? TOOL_WIDTH : 0;
    return CARD_WIDTH + lane + (layers.agents ? CHILD_WIDTH + lane : 0);
}

/** Grid slot for a card index. */
export function slotPosition(index: number, width = CARD_WIDTH): Point {
    const column = index % COLUMNS;
    const row = Math.floor(index / COLUMNS);
    return { x: column * (width + GAP_X), y: row * (CARD_HEIGHT + GAP_Y) };
}

function overlaps(a: Point, b: Point, width: number): boolean {
    return Math.abs(a.x - b.x) < width + GAP_X - 1 && Math.abs(a.y - b.y) < CARD_HEIGHT + GAP_Y - 1;
}

export interface BoardSize {
    width: number;
    height: number;
}

/** Bounded two-level packing. Score rectangles only, then materialize the winner once. */
export function layoutBoard(
    groups: readonly BoardGroup[],
    grouped: boolean,
    size?: BoardSize,
    widths?: ReadonlyMap<string, number>
): Record<string, Point> {
    const bands = grouped ? groups.map((g) => g.ids) : [groups.flatMap((g) => g.ids)];
    const dy = CARD_HEIGHT + GAP_Y;
    const pitch = CARD_WIDTH + GAP_X;
    const maxCards = bands.reduce(
        (n, ids) =>
            Math.max(
                n,
                Math.ceil(
                    ids.reduce((sum, id) => sum + (widths?.get(id) ?? CARD_WIDTH) + GAP_X, 0) /
                        pitch
                )
            ),
        0
    );
    function pack(
        ids: readonly string[],
        cols: number,
        place?: (id: string, x: number, y: number) => void
    ) {
        const limit = cols * pitch - GAP_X;
        let x = 0,
            y = 0,
            width = 0;
        for (const id of ids) {
            const w = widths?.get(id) ?? CARD_WIDTH;
            if (x && x + w > limit) {
                x = 0;
                y += dy;
            }
            place?.(id, x, y);
            width = Math.max(width, x + w);
            x += w + GAP_X;
        }
        return { width, height: y + CARD_HEIGHT };
    }
    const pad = grouped ? PADDING : 0,
        head = grouped ? GROUP_HEADER : 0;
    let best = Infinity;
    let winner: { ids: readonly string[]; x: number; y: number; cols: number }[] = [];
    for (let cols = size ? 1 : COLUMNS; cols <= (size ? Math.min(32, maxCards) : COLUMNS); cols++) {
        const bandSizes = bands.map((ids) => pack(ids, cols));
        for (let count = 1; count <= (size ? Math.min(8, bands.length) : 1); count++) {
            const columns = Array.from({ length: count }, () => ({ width: 0, height: 0, x: 0 }));
            const placed = bands.map((ids, index) => {
                const col = columns.reduce((a, b) => (a.height <= b.height ? a : b));
                const y = col.height;
                col.width = Math.max(col.width, bandSizes[index]!.width + 2 * pad);
                col.height += head + bandSizes[index]!.height + pad + GROUP_GAP;
                return { ids, col, y };
            });
            let width = 0;
            for (const col of columns) {
                col.x = width;
                width += col.width + GROUP_GAP;
            }
            const height = Math.max(...columns.map((c) => c.height)) - GROUP_GAP;
            const score = size
                ? Math.max((width - GROUP_GAP) / size.width, height / size.height)
                : 0;
            if (score >= best) continue;
            best = score;
            winner = placed.map(({ ids, col, y }) => ({ ids, x: col.x + pad, y: y + head, cols }));
        }
    }
    const positions: Record<string, Point> = {};
    for (const { ids, x, y, cols } of winner) {
        pack(ids, cols, (id, left, top) => {
            positions[id] = { x: x + left, y: y + top };
        });
    }
    return positions;
}

/** Bounds of one workspace frame around its current card positions. */
export function groupFrame(
    ids: readonly string[],
    positions: Readonly<Record<string, Point>>,
    bodies?: ReadonlyMap<string, number>
): { x: number; y: number; width: number; height: number } | null {
    let minX = Number.POSITIVE_INFINITY;
    let minY = Number.POSITIVE_INFINITY;
    let maxX = Number.NEGATIVE_INFINITY;
    let maxY = Number.NEGATIVE_INFINITY;
    for (const id of ids) {
        const point = positions[id];
        if (!point) continue;
        minX = Math.min(minX, point.x);
        minY = Math.min(minY, point.y);
        maxX = Math.max(maxX, point.x + (bodies?.get(id) ?? CARD_WIDTH));
        maxY = Math.max(maxY, point.y + CARD_HEIGHT);
    }
    if (!Number.isFinite(minX)) return null;
    return {
        x: minX - PADDING,
        y: minY - GROUP_HEADER,
        width: maxX - minX + PADDING * 2,
        height: maxY - minY + GROUP_HEADER + PADDING,
    };
}

export function nextFreeSlot(
    occupied: Iterable<Point>,
    preferred?: Point,
    width = CARD_WIDTH
): Point {
    const taken = [...occupied];
    if (preferred && !taken.some((p) => overlaps(preferred, p, width))) return preferred;
    for (let index = 0; index < 4096; index += 1) {
        const candidate = slotPosition(index, width);
        if (!taken.some((point) => overlaps(candidate, point, width))) return candidate;
    }
    return { x: 0, y: taken.reduce((y, p) => Math.max(y, p.y + CARD_HEIGHT + GAP_Y), 0) };
}
