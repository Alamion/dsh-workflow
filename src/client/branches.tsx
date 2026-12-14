import { useEffect, useState } from 'react';

import type { Activity } from '../host/activity';
import type { SessionStatusSnapshot, Translate } from './host';
import { CARD_WIDTH, CHILD_WIDTH, type Layers, TOOL_WIDTH } from './placement';
import { Highlight } from './search';
import { type SessionCatalogue, sessionTitle } from './sessions';
import { boardStatus } from './status';

export function branchData(
    id: string,
    catalogue: SessionCatalogue,
    statuses: SessionStatusSnapshot,
    t: Translate
) {
    const { rows, projections } = catalogue;
    const values = projections?.[id]?.values;
    const summary = rows[id]?.projectionValues;
    const catalog = new Map(
        (values?.subagentCatalog ?? summary?.subagentCatalog ?? []).map((entry) => [
            entry.id,
            entry,
        ])
    );
    for (const childId of catalogue.children?.get(id) ?? []) {
        if (!catalog.has(childId)) catalog.set(childId, { id: childId });
    }
    const children = [...catalog.values()].map((entry) => {
        const row = rows[entry.id];
        const child = { ...row?.projectionValues, ...projections?.[entry.id]?.values };
        const status = boardStatus(statuses.get(entry.id));
        const done =
            status.state === 'idle' &&
            (child.subagentTiming?.lastTurnCompleted || child.workflowActivity?.elapsed != null);
        return {
            id: entry.id,
            label: entry.label || entry.name || sessionTitle(row, t('untitled')),
            state: done ? 'done' : status.state,
            status: t(done ? 'status.completed' : status.labelKey),
            activity: child.workflowActivity,
        };
    });
    return { activity: values?.workflowActivity ?? summary?.workflowActivity, children };
}
type Branch = ReturnType<typeof branchData>;

function duration(ms: number) {
    const seconds = Math.max(0, Math.floor(ms / 1000));
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/** Only running turns tick, without rebuilding the board or changing its bounds. */
export function Timer({ start }: { start: number }) {
    const [now, setNow] = useState(Date.now);
    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), 1000);
        return () => clearInterval(timer);
    }, []);
    return <time>{duration(now - start)}</time>;
}

function leaves(activity: Activity, limit: number, t: Translate) {
    const shown = activity.tools.slice(
        0,
        activity.tools.length > limit ||
            activity.tools.reduce((sum, c) => sum + c.count, 0) < activity.total
            ? limit - 1
            : limit
    );
    const remaining = activity.total - shown.reduce((sum, c) => sum + c.count, 0);
    return remaining ? [...shown, { name: t('more'), count: remaining, status: 'other' }] : shown;
}

export function toolLabel(name: string) {
    return name === 'working_directory' ? 'cwd' : name === 'list_subagent_models' ? 'models' : name;
}

function ToolFan({
    activity,
    x,
    y,
    compact,
    t,
}: {
    activity?: Activity;
    x: number;
    y: number;
    compact?: boolean;
    t: Translate;
}) {
    if (!activity?.total) return null;
    const items = leaves(activity, compact ? 2 : 3, t);
    return (
        <div className="dw-fan" style={{ left: x, top: y }}>
            {items.map(({ name, count, status }, i) => {
                const offset = (i - (items.length - 1) / 2) * 27;
                const icon = /read|file|write|edit/.test(name)
                    ? 'M3 1h6l4 4v10H3ZM9 1v4h4M6 9h4M6 12h3'
                    : /agent/.test(name)
                      ? 'M2 5h12v9H2ZM8 5V2M5 8v3M11 8v3'
                      : 'M2 3l5 5-5 5M8 13h6';
                const label = `${name} ×${count}${status === 'other' ? '' : ` · ${t('call.' + status)}`}`;
                return (
                    <button
                        type="button"
                        className="dw-chip nodrag"
                        key={i}
                        data-state={status}
                        title={label}
                        aria-label={label}
                        style={{ top: offset - 11 }}
                    >
                        <svg
                            className="dw-wire"
                            aria-hidden="true"
                            width="32"
                            height="80"
                            viewBox="0 -40 32 80"
                        >
                            <path d={`M0 ${-offset} C16 ${-offset} 16 0 32 0`} />
                        </svg>
                        <svg
                            width="12"
                            height="12"
                            viewBox="0 0 16 16"
                            stroke="currentColor"
                            fill="none"
                            strokeWidth="1.5"
                            aria-hidden="true"
                        >
                            <path d={icon} />
                        </svg>
                        <span>
                            <Highlight alias={name}>{toolLabel(name)}</Highlight>
                        </span>
                        {count > 1 && <b>×{count}</b>}
                    </button>
                );
            })}
        </div>
    );
}

export function Branches({ branch, layers, t }: { branch: Branch; layers: Layers; t: Translate }) {
    const x = CARD_WIDTH + (layers.tools && branch.activity?.total ? TOOL_WIDTH : 0);
    return (
        <>
            {layers.tools && <ToolFan activity={branch.activity} x={CARD_WIDTH} y={64} t={t} />}
            {layers.agents &&
                branch.children.slice(0, 2).map((child, i) => {
                    const y = branch.children.length === 1 ? 64 : 32 + i * 64;
                    return (
                        <div
                            key={child.id}
                            className="dw-child"
                            style={{ left: x, top: y }}
                            data-state={child.state}
                        >
                            <svg
                                className="dw-wire"
                                aria-hidden="true"
                                width={x - CARD_WIDTH + 40}
                                height="128"
                                style={{ left: CARD_WIDTH - x, top: -y }}
                            >
                                <path
                                    d={`M0 ${x === CARD_WIDTH ? 64 : 116} H${x - CARD_WIDTH + 18} V${y} H${x - CARD_WIDTH + 40}`}
                                />
                            </svg>
                            <button type="button" className="dw-agent nodrag" title={child.label}>
                                <span>
                                    <Highlight>{child.label}</Highlight>
                                </span>
                                <small>
                                    {child.status}
                                    {i === 1 && branch.children.length > 2
                                        ? ` · +${branch.children.length - 2}`
                                        : ''}
                                </small>
                            </button>
                            {layers.tools && (
                                <ToolFan
                                    activity={child.activity}
                                    x={CHILD_WIDTH}
                                    y={0}
                                    compact
                                    t={t}
                                />
                            )}
                        </div>
                    );
                })}
        </>
    );
}

function Calls({ activity, t }: { activity?: Activity; t: Translate }) {
    if (!activity) return null;
    return (
        <>
            <div className="dw-section">
                {t('tools')} · {activity.total}
            </div>
            {leaves(activity, activity.tools.length + 1, t).map(({ name, status, count }, i) => (
                <div className="dw-call" key={i} data-state={status}>
                    <span>
                        <Highlight alias={toolLabel(name)}>{name}</Highlight> ×{count}
                    </span>
                    {status !== 'other' && <small>{t('call.' + status)}</small>}
                </div>
            ))}
        </>
    );
}

export function BranchDetails({ branch, t }: { branch: Branch; t: Translate }) {
    const { activity, children } = branch;
    return (
        <>
            {activity?.elapsed != null && (
                <div className="dw-section">
                    {t('elapsed')} · {duration(activity.elapsed)}
                </div>
            )}
            <Calls activity={activity} t={t} />
            {children.length > 0 && (
                <div className="dw-section">
                    {t('agents')} · {children.length}
                </div>
            )}
            {children.map((child) => (
                <div className="dw-child-detail" key={child.id}>
                    <strong>
                        <Highlight>{child.label}</Highlight>
                    </strong>{' '}
                    · {child.status}
                    <Calls activity={child.activity} t={t} />
                </div>
            ))}
        </>
    );
}
