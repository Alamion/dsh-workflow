import {
    Background,
    BackgroundVariant,
    type Edge,
    MiniMap,
    type Node,
    type NodeChange,
    type NodeProps,
    ReactFlow,
    type ReactFlowInstance,
    useReactFlow,
    useStore,
    type Viewport,
} from '@xyflow/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { branchData, BranchDetails, Branches, Timer, toolLabel } from './branches';
import { type BoardGroup, buildWorkspaceGroups, shouldGroup } from './groups';
import type { HostProps, SessionStatusSnapshot, Translate, UseSessionStatus } from './host';
import { readLayout, saveLayout } from './layoutStore';
import {
    type BoardSize,
    branchWidth,
    CARD_HEIGHT,
    CARD_WIDTH,
    CHILD_WIDTH,
    groupFrame,
    type Layers,
    layoutBoard,
    nextFreeSlot,
    type Point,
    TOOL_WIDTH,
} from './placement';
import { Highlight, SearchTerms, searchTerms } from './search';
import {
    RECENT_LIMIT,
    recentSessions,
    selectBoardSessions,
    sessionMetrics,
    sessionTitle,
    useSessionCatalogue,
    useWorkspaceItems,
} from './sessions';
import { boardStatus, type BoardStatusState } from './status';

interface CardData extends Record<string, unknown> {
    title: string;
    meta: string;
    state: BoardStatusState;
    statusLabel: string;
    active: boolean;
    metrics: ReturnType<typeof sessionMetrics>;
    branch: ReturnType<typeof branchData>;
    layers: Layers;
    t: Translate;
    contextLabel: string;
    workspace: string;
}

interface FrameData extends Record<string, unknown> {
    label: string;
    meta: string;
}

type CardNode = Node<CardData, 'session'>;
type FrameNode = Node<FrameData, 'workspace'>;
type BoardNode = CardNode | FrameNode;

interface BoardCache {
    move(viewport: Viewport, ids: readonly string[]): void;
    setLayers(layers: Layers): void;
    pinned: boolean;
    pin(ids: readonly string[], manual: boolean): void;
    reset(): void;
    layers: Layers;
    manual: boolean;
    setManual(value: boolean): void;
    positions: Map<string, Point>;
    viewport: Viewport | null;
}

/** Automatic layouts adapt on reload; an explicit drag pins the full arrangement. */
function makeCache(all: boolean): BoardCache {
    const restored = readLayout(all);
    return {
        move(viewport, ids) {
            this.viewport = viewport;
            saveLayout(this, this.pinned ? ids : [], this.manual, all);
        },
        setLayers(layers) {
            this.layers = layers;
        },
        pinned: !!restored?.positions.size,
        pin(ids, manual) {
            this.pinned = true;
            saveLayout(this, ids, manual, all);
        },
        reset() {
            this.positions.clear();
            this.pinned = false;
            this.viewport = null;
            saveLayout(this, [], false, all);
        },
        layers: restored?.layers ?? { tools: true, agents: true },
        positions: restored?.positions ?? new Map(),
        viewport: restored?.viewport ?? null,
        manual: !!restored?.viewport,
        setManual(value) {
            this.manual = value;
        },
    };
}
const recentCache = makeCache(false);
const fullCache = makeCache(true);
const VIRTUAL_LIMIT = 48;
const largeView = { x: 22, y: 28, zoom: 0.85 };

const EMPTY_EDGES: Edge[] = [];
const fitOptions = { padding: 0.1, minZoom: 0.05, maxZoom: 1 };
function measure(element: HTMLElement): BoardSize {
    return {
        width: Math.max(1, element.clientWidth),
        height: Math.max(1, element.clientHeight - 46),
    };
}
function tone(key: string) {
    let hash = 0;
    for (const c of key) hash = (hash * 31 + c.charCodeAt(0)) >>> 0;
    return `dw-tone-${hash % 5}`;
}

const updatedFormat = new Intl.DateTimeFormat(undefined, {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
});

const createdFormat = new Intl.DateTimeFormat(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
});

function formatTime(value: number | undefined, format: Intl.DateTimeFormat): string {
    if (typeof value !== 'number' || !Number.isFinite(value)) return '';
    try {
        return format.format(new Date(value));
    } catch {
        return '';
    }
}

function SessionCard({ data }: NodeProps<CardNode>) {
    const level = useStore(({ transform: [, , z] }) =>
        z < 0.35 ? 'overview' : z < 0.62 ? 'compact' : 'full'
    );
    const { context, last, next, goal, prompt } = data.metrics;
    const preview = goal?.phase === 'active' ? goal.objective : prompt;
    const model = last?.model ?? next?.model;
    return (
        <>
            <article
                className="dw-card"
                data-level={level}
                data-state={data.state}
                data-active={data.active ? '' : undefined}
            >
                <div className="dw-card-title">
                    <Highlight>{data.title}</Highlight>
                </div>
                {preview && preview !== data.title && (
                    <div className="dw-preview" title={preview}>
                        <Highlight>{preview}</Highlight>
                    </div>
                )}
                <div className="dw-metrics">
                    {model && (
                        <span title={model}>
                            {!last?.model ? '→ ' : ''}
                            <Highlight>{model}</Highlight>
                        </span>
                    )}
                    {context && (
                        <>
                            <meter
                                aria-label={data.contextLabel}
                                title={data.contextLabel}
                                min={0}
                                max={100}
                                value={context.percent}
                            />
                            {context.percent}%
                        </>
                    )}
                </div>
                <div className="dw-card-foot">
                    <span className="dw-status" data-state={data.state}>
                        <span className="dw-dot" aria-hidden="true" />
                        {data.statusLabel}
                    </span>
                    {!!data.branch.activity?.total && (
                        <span className="dw-total" title={data.t('tools')}>
                            &gt;_ {data.branch.activity.total}
                        </span>
                    )}
                    {!!data.branch.children.length &&
                        (!data.layers.agents || level === 'overview') && (
                            <span className="dw-total" title={data.t('agents')}>
                                ↳ {data.branch.children.length}
                            </span>
                        )}
                    {data.branch.activity?.started != null &&
                    ['waiting', 'running'].includes(data.state) ? (
                        <Timer start={data.branch.activity.started} />
                    ) : data.meta === '' ? null : (
                        <span className="dw-card-meta">{data.meta}</span>
                    )}
                </div>
            </article>
            {level !== 'overview' && (
                <Branches branch={data.branch} layers={data.layers} t={data.t} />
            )}
        </>
    );
}

function WorkspaceFrame({ data }: NodeProps<FrameNode>) {
    return (
        <div className="dw-frame">
            <div className="dw-frame-head">
                <span className="dw-frame-title">
                    <Highlight>{data.label}</Highlight>
                </span>
                <span className="dw-frame-meta">{data.meta}</span>
            </div>
        </div>
    );
}

const NODE_TYPES = { session: SessionCard, workspace: WorkspaceFrame };

/** Subscribe to visibility, not every pan pixel, outside the board's node builder. */
function Overview({
    label,
    t,
    cache,
    large,
}: {
    label: string;
    t: Translate;
    cache: BoardCache;
    large: boolean;
}) {
    const percent = useStore((s) => Math.round(s.transform[2] * 100));
    const clipped = useStore(({ transform: [x, y, z], width, height, nodes }) =>
        nodes.some((node) => {
            if (node.type !== 'session') return false;
            const left = x + node.position.x * z,
                top = y + node.position.y * z;
            return (
                left < 0 ||
                top < 0 ||
                left + (node.width ?? CARD_WIDTH) * z > width ||
                top + CARD_HEIGHT * z > height
            );
        })
    );
    const flow = useReactFlow<BoardNode, Edge>();
    const width = useStore((s) => s.width);
    const height = useStore((s) => s.height);
    useEffect(() => {
        if (!width || !height || cache.manual || large) return;
        const frame = requestAnimationFrame(() => void flow.fitView(fitOptions));
        return () => cancelAnimationFrame(frame);
    }, [width, height, flow, cache, large]);
    return (
        <>
            <div className="dw-zoom">
                <button
                    type="button"
                    className="dw-arrange"
                    aria-label={t('zoomOut')}
                    disabled={percent <= 5}
                    onClick={() => {
                        cache.setManual(true);
                        void flow.zoomOut();
                    }}
                >
                    −
                </button>
                <button
                    type="button"
                    className="dw-arrange"
                    title={t('fit')}
                    aria-label={t('fit')}
                    onClick={() => {
                        cache.setManual(false);
                        void flow.fitView(fitOptions);
                    }}
                >
                    {percent}%
                </button>
                <button
                    type="button"
                    className="dw-arrange"
                    aria-label={t('zoomIn')}
                    disabled={percent >= 150}
                    onClick={() => {
                        cache.setManual(true);
                        void flow.zoomIn();
                    }}
                >
                    +
                </button>
            </div>
            {clipped && (
                <MiniMap<BoardNode>
                    ariaLabel={label}
                    pannable
                    zoomable
                    style={{ width: 138, height: 86 }}
                    nodeClassName={(node) =>
                        node.type === 'workspace' ? 'dw-map-frame' : `dw-map-${node.data.state}`
                    }
                    onClick={(_, position) => {
                        cache.setManual(true);
                        void flow.setCenter(position.x, position.y, { zoom: flow.getZoom() });
                    }}
                />
            )}
        </>
    );
}

const identityTranslate: Translate = (key, params) => {
    let value = key;
    if (params !== undefined) {
        for (const [name, replacement] of Object.entries(params)) {
            value = value.replaceAll(`{${name}}`, String(replacement));
        }
    }
    return value;
};

const EMPTY_STATUSES: SessionStatusSnapshot = new Map();
const useEmptyStatuses: UseSessionStatus = (selector) => {
    void selector;
    return EMPTY_STATUSES;
};

export function Board(props: HostProps) {
    const source = useSessionCatalogue(props.sessions);
    const catalogue = useMemo(() => selectBoardSessions(source), [source]);
    const { ids, rows, projections } = catalogue;
    const workspaces = useWorkspaceItems(props.workspaces);
    const t: Translate = props.t ?? identityTranslate;
    const useStatuses = props.useSessionStatus ?? useEmptyStatuses;
    const statuses = useStatuses((snapshot) => snapshot);
    const [all, setAll] = useState(false);
    const recent = useMemo(() => recentSessions(catalogue, statuses), [catalogue, statuses]);
    const canSwitch = ids.length > RECENT_LIMIT;
    const scopeAll = canSwitch && all;
    const cache = scopeAll ? fullCache : recentCache;
    const [layers, setLayers] = useState(cache.layers);
    const [searching, setSearching] = useState(false);
    const [query, setQuery] = useState('');
    const [state, setState] = useState('');
    const [workspace, setWorkspace] = useState('');
    const filtering = !!(query.trim() || state || workspace);
    const globalSearch = filtering && canSwitch && !scopeAll;
    const visibleIds = scopeAll || globalSearch ? ids : recent;
    const allGroups = useMemo(
        () => buildWorkspaceGroups(ids, rows, workspaces, t('ungrouped')),
        [ids, rows, workspaces, t]
    );
    const search = useRef<HTMLInputElement>(null);
    const toggle = useRef<HTMLButtonElement>(null);
    function clearFilters() {
        setQuery('');
        setState('');
        setWorkspace('');
    }
    function toggleSearch() {
        if (searching) {
            clearFilters();
            toggle.current?.focus();
        }
        setSearching(!searching);
    }
    useEffect(() => {
        if (searching) search.current?.focus();
    }, [searching]);
    const branches = useMemo(
        () => new Map(visibleIds.map((id) => [id, branchData(id, catalogue, statuses, t)])),
        [visibleIds, catalogue, statuses, t]
    );

    const groups = useMemo(
        () =>
            visibleIds === ids
                ? allGroups
                : buildWorkspaceGroups(visibleIds, rows, workspaces, t('ungrouped')),
        [visibleIds, rows, workspaces, t, ids, allGroups]
    );
    const grouped = shouldGroup(groups);
    const root = useRef<HTMLDivElement | null>(null);
    const [size, setSize] = useState<BoardSize | null>(null);
    const attach = useCallback((el: HTMLDivElement | null) => {
        root.current = el;
        if (el) setSize(measure(el));
    }, []);
    const [inspecting, setInspecting] = useState(false);
    const [openError, setOpenError] = useState<{ id: string; key: string }>();
    const closeButton = useRef<HTMLButtonElement>(null);
    const origin = useRef<HTMLElement | null>(null);
    function inspect(id: string) {
        setOpenError(undefined);
        setActive(id);
        setInspecting(true);
    }
    function close() {
        setInspecting(false);
        origin.current?.focus({ preventScroll: true });
    }
    useEffect(() => {
        if (inspecting) closeButton.current?.focus({ preventScroll: true });
    }, [inspecting]);

    const [tick, setTick] = useState(0);
    const [fitToken, setFitToken] = useState(0);
    const flowRef = useRef<ReactFlowInstance<BoardNode, Edge> | null>(null);
    const [active, setActive] = useState<string | null>(null);
    const last = useRef(new Map<BoardStatusState | 'search', string>());
    function jump(kind: BoardStatusState | 'search', ids: readonly string[]) {
        const id = ids[(ids.indexOf(last.current.get(kind) ?? '') + 1) % ids.length];
        if (!id) return;
        const point = flowRef.current?.getNode(id)?.position;
        if (!point) return;
        last.current.set(kind, id);
        cache.setManual(true);
        setActive(id);
        void flowRef.current?.setCenter(point.x + CARD_WIDTH / 2, point.y + CARD_HEIGHT / 2, {
            zoom: 1,
        });
    }

    const words = useMemo(() => searchTerms(query), [query]);
    const results = useMemo(() => {
        if (!words.length && !state && !workspace) return groups;
        return groups
            .filter((group) => !workspace || workspace === `ws:${group.key}`)
            .map((group) => ({
                ...group,
                ids: group.ids.filter((id) => {
                    if (state && boardStatus(statuses.get(id)).state !== state) return false;
                    if (!words.length) return true;
                    const branch = branches.get(id)!;
                    const { prompt, goal, last, next } = sessionMetrics(
                        rows[id]?.projectionValues,
                        projections?.[id]?.values
                    );
                    const text = [
                        sessionTitle(rows[id], t('untitled')),
                        group.label,
                        prompt,
                        goal?.objective,
                        last?.model,
                        next?.model,
                        ...branch.children.map((c) => c.label),
                        ...[branch, ...branch.children].flatMap(
                            (b) =>
                                b.activity?.tools.flatMap(({ name }) => [name, toolLabel(name)]) ??
                                []
                        ),
                    ].join(' ');
                    return words.every((word) => word.test(text));
                }),
            }))
            .filter((group) => group.ids.length);
    }, [words, state, workspace, groups, statuses, branches, rows, projections, t]);
    const matches = useMemo(
        () => (results === groups ? visibleIds : results.flatMap((g) => g.ids)),
        [results, groups, visibleIds]
    );
    const large = matches.length > VIRTUAL_LIMIT;
    // Global search from Recent is a temporary, compact view. It must not pin
    // unrelated ids or move the user's cards in either persistent arrangement.
    const layoutIds = globalSearch ? matches : visibleIds;
    const layoutGroups = globalSearch ? results : groups;
    const positions = useMemo(() => {
        void tick;
        const next: Record<string, Point> = globalSearch ? {} : Object.fromEntries(cache.positions);
        if (!size || !layoutIds.length) return next;
        if (!globalSearch) {
            const current = new Set(layoutIds);
            for (const id of cache.positions.keys())
                if (!current.has(id)) cache.positions.delete(id);
            if (layoutIds.every((id) => next[id])) return next;
        }
        const widths = new Map(
            layoutIds.map((id) => {
                const branch = branches.get(id)!;
                return [
                    id,
                    branchWidth({
                        tools:
                            layers.tools &&
                            !!(
                                branch.activity?.total ||
                                branch.children.length ||
                                statuses.get(id)?.running
                            ),
                        agents: layers.agents && !!branch.children.length,
                    }),
                ];
            })
        );
        const anchored = layoutBoard(layoutGroups, grouped, size, widths);
        if (globalSearch) return anchored;
        const occupied = layoutIds.map((id) => next[id]).filter((p): p is Point => !!p);
        const clean = occupied.length === 0;
        for (const id of layoutIds) {
            if (next[id] !== undefined) continue;
            const slot = clean
                ? anchored[id]!
                : nextFreeSlot(occupied, anchored[id], branchWidth(layers));
            next[id] = slot;
            occupied.push(slot);
            cache.positions.set(id, slot);
        }
        return next;
    }, [
        layoutGroups,
        grouped,
        size,
        tick,
        layoutIds,
        branches,
        layers,
        statuses,
        cache,
        globalSearch,
    ]);
    const nodes = useMemo<BoardNode[]>(() => {
        const frames: FrameNode[] = [];
        const owners = new Map<string, BoardGroup>();
        const bodies = new Map<string, number>();
        const expanded = new Set<string>();
        const fans = new Set<string>();
        for (const id of matches) {
            const branch = branches.get(id)!;
            const gap = layers.tools && branch.activity?.total ? TOOL_WIDTH : 0;
            const p = positions[id];
            // Late arrivals keep their counter and inspector if a neighbour blocks the fan.
            if (p && (gap || branch.children.length)) {
                let room = Infinity;
                for (const other of layoutIds) {
                    const q = positions[other];
                    if (q && q.x > p.x && Math.abs(q.y - p.y) < CARD_HEIGHT)
                        room = Math.min(room, q.x - p.x);
                }
                if (layers.tools && room >= CARD_WIDTH + TOOL_WIDTH) fans.add(id);
                if (layers.agents && branch.children.length && room >= branchWidth(layers))
                    expanded.add(id);
            }
            bodies.set(id, CARD_WIDTH + (expanded.has(id) ? gap + CHILD_WIDTH : 0));
        }
        if (grouped) {
            for (const group of results) {
                for (const id of group.ids) owners.set(id, group);
                const frame = groupFrame(group.ids, positions, bodies);
                if (frame === null) continue;
                frames.push({
                    id: `workspace:${group.key}`,
                    type: 'workspace',
                    handles: [],
                    measured: { width: frame.width, height: frame.height },
                    position: { x: frame.x, y: frame.y },
                    data: {
                        label: group.label,
                        meta: frameMeta(group, t),
                    },
                    draggable: false,
                    selectable: false,
                    connectable: false,
                    focusable: false,
                    className: `dw-workspace-node ${tone(group.key)}`,
                    width: frame.width,
                    height: frame.height,
                    style: {
                        width: frame.width,
                        height: frame.height,
                        zIndex: 0,
                        pointerEvents: 'none',
                    },
                });
            }
        }

        const cards: CardNode[] = matches.map((id) => {
            const status = boardStatus(statuses.get(id));
            const group = owners.get(id);
            const metrics = sessionMetrics(rows[id]?.projectionValues, projections?.[id]?.values);
            const { context } = metrics;
            const branch = branches.get(id)!;
            const tail = expanded.has(id)
                ? branch.children.slice(0, 2).some((c) => c.activity?.total)
                : branch.activity?.total;
            const width = bodies.get(id)! + (fans.has(id) && tail ? TOOL_WIDTH : 0);
            return {
                id,
                className: tone(group?.key ?? ''),
                type: 'session',
                handles: [],
                measured: { width, height: CARD_HEIGHT },
                position: positions[id] ?? { x: 0, y: 0 },
                data: {
                    title: sessionTitle(rows[id], t('untitled')),
                    meta: formatTime(rows[id]?.updatedAt, updatedFormat),
                    state: status.state,
                    statusLabel: t(status.labelKey),
                    active: active === id,
                    workspace: group?.label ?? t('ungrouped'),
                    metrics,
                    layers: { tools: fans.has(id), agents: expanded.has(id) },
                    branch,
                    t,
                    contextLabel: context
                        ? t('tokens', {
                              used: context.used.toLocaleString(),
                              capacity: context.capacity.toLocaleString(),
                          })
                        : t('unknown'),
                },
                // MiniMap reads the controlled node, not the DOM card's dimensions.
                width,
                height: CARD_HEIGHT,
                style: { zIndex: 1 },
            };
        });
        return [...frames, ...cards];
    }, [
        grouped,
        results,
        matches,
        positions,
        rows,
        projections,
        statuses,
        t,
        layoutIds,
        active,
        branches,
        layers,
    ]);

    const onNodesChange = useCallback(
        (changes: NodeChange<BoardNode>[]) => {
            let changed = false;
            for (const change of changes) {
                if (change.type !== 'position' || change.position === undefined) continue;
                cache.positions.set(change.id, change.position);
                changed = true;
            }
            if (changed) setTick((value) => value + 1);
        },
        [cache]
    );

    const previousView = useRef<{ viewport: Viewport; manual: boolean } | null>(null);
    const onDragStop = useCallback(
        (_: unknown, node: BoardNode) => {
            cache.positions.set(node.id, { x: node.position.x, y: node.position.y });
            cache.pin(visibleIds, previousView.current?.manual ?? cache.manual);
            setTick((value) => value + 1);
        },
        [visibleIds, cache]
    );

    useEffect(() => {
        if (fitToken === 0) return;
        if (large) void flowRef.current?.setViewport(largeView);
        else void flowRef.current?.fitView(fitOptions);
    }, [fitToken, large]);

    useEffect(() => {
        const flow = flowRef.current;
        if (!flow) return;
        if (query.trim() || state || workspace) {
            previousView.current ??= { viewport: flow.getViewport(), manual: cache.manual };
            const frame = requestAnimationFrame(() => {
                const first = flow.getNodes().find((n) => n.type === 'session');
                if (large && first)
                    void flow.setViewport({
                        x: 40 - first.position.x * largeView.zoom,
                        y: 54 - first.position.y * largeView.zoom,
                        zoom: largeView.zoom,
                    });
                else void flow.fitView(fitOptions);
            });
            return () => cancelAnimationFrame(frame);
        }
        const saved = previousView.current;
        if (saved) {
            previousView.current = null;
            cache.setManual(saved.manual);
            void flow.setViewport(saved.viewport);
        }
    }, [query, state, workspace, cache, large]);

    const arrange = useCallback(() => {
        previousView.current = null;
        cache.setManual(false);
        setActive(null);
        setInspecting(false);
        if (root.current) setSize(measure(root.current));
        cache.reset();
        setTick((value) => value + 1);
        setFitToken((value) => value + 1);
    }, [cache]);

    const selected = nodes.find((n): n is CardNode => n.type === 'session' && n.id === active);
    const detail = inspecting ? selected?.data : undefined;
    const inspectedId = inspecting ? selected?.id : undefined;
    const phase = inspectedId ? projections?.[inspectedId]?.state : undefined;
    const [failedId, setFailedId] = useState<string>();
    const sessions = props.sessions;
    useEffect(() => {
        if (!sessions?.refreshProjections) return;
        for (const node of nodes) {
            if (
                node.type !== 'session' ||
                (node.id !== inspectedId && (large || !(layers.agents && layers.tools)))
            )
                continue;
            for (const { id, activity } of node.data.branch.children.slice(0, 2)) {
                if (
                    !activity &&
                    rows[id]?.origin === 'subagent' &&
                    (!projections?.[id] || projections[id]?.state === 'idle')
                )
                    void sessions.refreshProjections(id).catch(() => undefined);
            }
        }
    }, [sessions, nodes, inspectedId, layers, rows, projections, large]);
    const load = useCallback(
        (id: string) => {
            void sessions?.refreshProjections?.(id).then(
                () => setFailedId((previous) => (previous === id ? undefined : previous)),
                () => setFailedId(id)
            );
        },
        [sessions]
    );
    // DSH coalesces in-flight requests. Only load details on demand, never on hover.
    useEffect(() => {
        if (inspectedId && (!phase || phase === 'idle')) load(inspectedId);
    }, [inspectedId, phase, load]);
    const failed = phase === 'error' || (!!inspectedId && failedId === inspectedId);
    if (visibleIds.length === 0) {
        return (
            <div className="dw-root">
                <div className="dw-empty">{t('empty')}</div>
            </div>
        );
    }
    return (
        <div
            ref={attach}
            className="dw-root"
            data-groups={groups.length}
            data-grouped={grouped ? '1' : '0'}
            onKeyDownCapture={(e) => {
                if (e.key === 'Escape' && searching && !detail) {
                    e.preventDefault();
                    e.stopPropagation();
                    toggleSearch();
                    return;
                }
                if (
                    e.key === 'Enter' &&
                    e.target === search.current &&
                    !e.nativeEvent.isComposing
                ) {
                    if (matches.length) jump('search', matches);
                    return;
                }
                if (e.key === 'Escape') {
                    if (detail) close();
                    else setActive(null);
                    return;
                }
                if ((e.target as HTMLElement).closest('button')) return;
                const node = (e.target as HTMLElement).closest<HTMLElement>(
                    '.react-flow__node-session'
                );
                if (node?.dataset.id && ['Enter', ' '].includes(e.key)) {
                    e.preventDefault();
                    e.stopPropagation();
                    origin.current = node;
                    if (e.key === 'Enter') inspect(node.dataset.id);
                    else setActive(node.dataset.id);
                }
            }}
        >
            <div className="dw-toolbar">
                {canSwitch ? (
                    <button
                        type="button"
                        className="dw-arrange dw-scope dw-layer"
                        aria-pressed={scopeAll}
                        title={t(scopeAll ? 'recent' : 'showAll')}
                        aria-label={t(scopeAll ? 'recent' : 'showAll')}
                        onClick={() => {
                            previousView.current = null;
                            clearFilters();
                            setActive(null);
                            setInspecting(false);
                            setLayers((scopeAll ? recentCache : fullCache).layers);
                            setFitToken(0);
                            setAll(!scopeAll);
                        }}
                    >
                        <span className="dw-label">{t(scopeAll ? 'all' : 'recentLabel')}</span>
                        {scopeAll ? ids.length : `${recent.length} / ${ids.length}`}
                        <span aria-hidden="true">⇄</span>
                    </button>
                ) : (
                    <span className="dw-count">{t('count', { n: visibleIds.length })}</span>
                )}
                <button
                    ref={toggle}
                    type="button"
                    className="dw-arrange dw-layer"
                    aria-label={t('search')}
                    title={t('search')}
                    aria-expanded={searching}
                    aria-pressed={searching}
                    onClick={toggleSearch}
                >
                    <svg
                        className="dw-arrange-icon"
                        viewBox="0 0 16 16"
                        stroke="currentColor"
                        fill="none"
                        strokeWidth="1.6"
                        aria-hidden="true"
                    >
                        <circle cx="6.5" cy="6.5" r="5" />
                        <path d="M10 10l5 5" />
                    </svg>
                    <span className="dw-label">{t('search')}</span>
                </button>
                {(['agents', 'tools'] as const).map((key) => (
                    <button
                        key={key}
                        type="button"
                        className="dw-arrange dw-layer"
                        data-layer={key}
                        aria-label={t(key)}
                        aria-pressed={layers[key]}
                        title={t(key)}
                        onClick={() => {
                            const next = { ...layers, [key]: !layers[key] };
                            cache.setLayers(next);
                            setLayers(next);
                            arrange();
                        }}
                    >
                        <svg
                            className="dw-arrange-icon"
                            viewBox="0 0 16 16"
                            stroke="currentColor"
                            fill="none"
                            strokeWidth="1.5"
                            aria-hidden="true"
                        >
                            <path
                                d={
                                    key === 'agents'
                                        ? 'M2 5h12v9H2ZM8 5V2M5 8v3M11 8v3'
                                        : 'M2 3l5 5-5 5M8 13h6'
                                }
                            />
                        </svg>
                        <span className="dw-label">{t(key)}</span>
                    </button>
                ))}
                {(['waiting', 'running'] as const).map((kind) => {
                    const ids = nodes
                        .filter((node) => node.type === 'session' && node.data.state === kind)
                        .map((node) => node.id);
                    if (!ids.length) return null;
                    const label = t(`next.${kind}`, { n: ids.length });
                    return (
                        <button
                            key={kind}
                            type="button"
                            className="dw-arrange dw-status"
                            data-state={kind}
                            aria-label={label}
                            title={label}
                            onClick={() => jump(kind, ids)}
                        >
                            <span className="dw-dot" aria-hidden="true" />
                            <span className="dw-label">{t(`status.${kind}`)}</span>
                            {ids.length}
                        </button>
                    );
                })}
                <button
                    type="button"
                    className="dw-arrange"
                    disabled={!selected}
                    title={t('details')}
                    aria-label={t('details')}
                    aria-expanded={!!detail}
                    onClick={(e) => {
                        if (detail) close();
                        else if (selected) {
                            origin.current = e.currentTarget;
                            inspect(selected.id);
                        }
                    }}
                >
                    <svg
                        className="dw-arrange-icon"
                        viewBox="0 0 16 16"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        aria-hidden="true"
                    >
                        <rect x="1" y="2" width="14" height="12" rx="2" />
                        <path d="M10 2v12" />
                    </svg>
                    <span className="dw-label">{t('details')}</span>
                </button>
                <button
                    type="button"
                    className="dw-arrange"
                    title={t('arrange')}
                    aria-label={t('arrange')}
                    onClick={arrange}
                >
                    <svg
                        className="dw-arrange-icon"
                        viewBox="0 0 16 16"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                    >
                        <rect x="2" y="2" width="5" height="5" rx="1" />
                        <rect x="9" y="2" width="5" height="5" rx="1" />
                        <rect x="2" y="9" width="5" height="5" rx="1" />
                        <rect x="9" y="9" width="5" height="5" rx="1" />
                    </svg>
                    <span className="dw-label">{t('arrange')}</span>
                </button>
            </div>
            {searching && (
                <div className="dw-filters" role="search">
                    <input
                        ref={search}
                        type="search"
                        className="dw-arrange"
                        placeholder={t('searchHint')}
                        aria-label={t('search')}
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                    />
                    <select
                        className="dw-arrange"
                        aria-label={t('allStates')}
                        value={state}
                        onChange={(e) => setState(e.target.value)}
                    >
                        <option value="">{t('allStates')}</option>
                        {['running', 'waiting', 'done', 'idle'].map((key) => (
                            <option key={key} value={key}>
                                {t('status.' + (key === 'done' ? 'completed' : key))}
                            </option>
                        ))}
                    </select>
                    <select
                        className="dw-arrange"
                        aria-label={t('allSpaces')}
                        value={workspace}
                        onChange={(e) => setWorkspace(e.target.value)}
                    >
                        <option value="">{t('allSpaces')}</option>
                        {allGroups.map((g) => (
                            <option key={g.key} value={`ws:${g.key}`}>
                                {g.label}
                            </option>
                        ))}
                    </select>
                    <span role="status">
                        {matches.length} / {ids.length}
                    </span>
                    <button
                        type="button"
                        className="dw-arrange"
                        onClick={() => {
                            clearFilters();
                            search.current?.focus();
                        }}
                    >
                        {t('reset')}
                    </button>
                </div>
            )}
            <SearchTerms.Provider value={words}>
                <div className="dw-surface">
                    <div className="dw-canvas">
                        {size && (
                            <ReactFlow
                                key={scopeAll ? 'all' : 'recent'}
                                onlyRenderVisibleElements={large}
                                nodesDraggable={!globalSearch}
                                fitView={!cache.viewport && !large}
                                fitViewOptions={fitOptions}
                                onNodeClick={(e, node) => {
                                    if (node.type === 'session') {
                                        const target = e.target as HTMLElement;
                                        origin.current = target.closest('button,.react-flow__node');
                                        if (target.closest('.dw-chip,.dw-agent')) inspect(node.id);
                                        else setActive(node.id);
                                    }
                                }}
                                onNodeDoubleClick={(_, node) => {
                                    if (node.type === 'session') inspect(node.id);
                                }}
                                zoomOnDoubleClick={false}
                                nodes={nodes}
                                edges={EMPTY_EDGES}
                                nodeTypes={NODE_TYPES}
                                onInit={(instance) => {
                                    flowRef.current = instance;
                                }}
                                onNodesChange={onNodesChange}
                                onNodeDragStop={onDragStop}
                                onMoveStart={(event) => {
                                    if (event) cache.setManual(true);
                                }}
                                onMoveEnd={(_, viewport) => {
                                    if (!previousView.current && !filtering) {
                                        cache.move(viewport, visibleIds);
                                    }
                                }}
                                defaultViewport={
                                    cache.viewport ??
                                    (large ? largeView : { x: 28, y: 28, zoom: 1 })
                                }
                                minZoom={0.05}
                                maxZoom={1.5}
                                nodesConnectable={false}
                                proOptions={{ hideAttribution: true }}
                            >
                                <Background
                                    variant={BackgroundVariant.Dots}
                                    gap={28}
                                    size={1}
                                    color="var(--dsw-alias-label-secondary, #888)"
                                    className="dw-grid"
                                />
                                <Overview label={t('map')} t={t} cache={cache} large={large} />
                            </ReactFlow>
                        )}
                        {!matches.length && <div className="dw-empty">{t('noMatches')}</div>}
                    </div>
                    {detail && (
                        <aside className="dw-inspector" aria-label={t('details')}>
                            <button
                                ref={closeButton}
                                className="dw-arrange"
                                type="button"
                                aria-label={t('close')}
                                onClick={close}
                            >
                                ×
                            </button>
                            <div className="dw-section">
                                <Highlight>{detail.workspace}</Highlight>
                            </div>
                            <div className="dw-heading">
                                <Highlight>{detail.title}</Highlight>
                            </div>
                            <span className="dw-status" data-state={detail.state}>
                                <span className="dw-dot" />
                                {detail.statusLabel} · {detail.meta}
                            </span>
                            {props.openSession && inspectedId && (
                                <>
                                    <button
                                        type="button"
                                        className="dw-arrange dw-open"
                                        onClick={() => {
                                            try {
                                                if (!props.openSession?.(inspectedId))
                                                    setOpenError({
                                                        id: inspectedId,
                                                        key: 'tabLimit',
                                                    });
                                            } catch {
                                                setOpenError({
                                                    id: inspectedId,
                                                    key: 'openFailed',
                                                });
                                            }
                                        }}
                                    >
                                        {t('openSession')}
                                        <svg
                                            className="dw-arrange-icon"
                                            viewBox="0 0 16 16"
                                            stroke="currentColor"
                                            strokeWidth="1.5"
                                            fill="none"
                                            aria-hidden="true"
                                        >
                                            <path d="M3 8h10M8 3l5 5-5 5" />
                                        </svg>
                                    </button>
                                    {openError?.id === inspectedId && (
                                        <div role="alert">{t(openError.key)}</div>
                                    )}
                                </>
                            )}
                            {failed && inspectedId ? (
                                <div role="status" className="dw-section">
                                    {t('failed')}{' '}
                                    <button
                                        type="button"
                                        className="dw-arrange"
                                        onClick={() => load(inspectedId)}
                                    >
                                        {t('retry')}
                                    </button>
                                </div>
                            ) : phase === 'loading' || phase === 'migration-required' ? (
                                <div role="status" className="dw-section">
                                    {t(phase === 'loading' ? 'loading' : 'migration')}
                                </div>
                            ) : null}
                            <div className="dw-section">{t('model')}</div>
                            <Highlight>
                                {[detail.metrics.last?.provider, detail.metrics.last?.model]
                                    .filter(Boolean)
                                    .join(' / ') || t('unknown')}
                            </Highlight>
                            {detail.metrics.next && (
                                <>
                                    <div className="dw-section">{t('nextModel')}</div>
                                    <Highlight>
                                        {[detail.metrics.next.provider, detail.metrics.next.model]
                                            .filter(Boolean)
                                            .join(' / ')}
                                    </Highlight>
                                </>
                            )}
                            <div className="dw-section">{t('context')}</div>
                            {detail.metrics.context ? (
                                <div className="dw-context">
                                    <meter
                                        min={0}
                                        max={100}
                                        aria-label={t('context')}
                                        value={detail.metrics.context.percent}
                                    />
                                    <span>
                                        {detail.metrics.context.percent}% · {detail.contextLabel}
                                    </span>
                                </div>
                            ) : (
                                detail.contextLabel
                            )}
                            {detail.metrics.goal && (
                                <>
                                    <div className="dw-section">
                                        {t('goal')}
                                        {detail.metrics.goal.phase !== 'active' &&
                                            ` · ${t(detail.metrics.goal.phase)}`}
                                    </div>
                                    <Highlight>{detail.metrics.goal.objective}</Highlight>
                                </>
                            )}
                            {detail.metrics.prompt && (
                                <>
                                    <div className="dw-section">{t('prompt')}</div>
                                    <Highlight>{detail.metrics.prompt}</Highlight>
                                </>
                            )}
                            <BranchDetails branch={detail.branch} t={t} />
                        </aside>
                    )}
                </div>
            </SearchTerms.Provider>
        </div>
    );
}

function frameMeta(
    group: BoardGroup,
    t: (key: string, params?: Record<string, string | number>) => string
): string {
    const parts = [t('count', { n: group.ids.length })];
    const created = formatTime(group.createdAt, createdFormat);
    if (created !== '') parts.push(t('created', { date: created }));
    return parts.join(' · ');
}
