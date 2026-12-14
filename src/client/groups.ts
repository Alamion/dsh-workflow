import type { SessionRow, WorkspaceView } from './host';

/** One workspace band on the board. `key` is the workspace id or '' for strays. */
export interface BoardGroup {
    key: string;
    label: string;
    createdAt?: number;
    ids: readonly string[];
}

/**
 * Workspace membership comes from the Workspaces list, not from cwd guessing.
 * Order follows the Host workspace order; sessions without a workspace form one
 * trailing group.
 */
export function buildWorkspaceGroups(
    ids: readonly string[],
    rows: Record<string, SessionRow>,
    workspaces: readonly WorkspaceView[],
    ungroupedLabel: string
): BoardGroup[] {
    void rows;
    const owner = new Map<string, WorkspaceView>();
    for (const workspace of workspaces) {
        const workspaceId = workspace.workspaceId;
        if (typeof workspaceId !== 'string' || workspaceId === '') continue;
        for (const sessionId of workspace.sessionIds ?? []) {
            if (!owner.has(sessionId)) owner.set(sessionId, workspace);
        }
    }

    const buckets = new Map<string, string[]>();
    const labels = new Map<string, string>();
    const created = new Map<string, number>();
    for (const workspace of workspaces) {
        const workspaceId = workspace.workspaceId;
        if (typeof workspaceId !== 'string' || workspaceId === '') continue;
        if (!buckets.has(workspaceId)) {
            buckets.set(workspaceId, []);
            labels.set(
                workspaceId,
                typeof workspace.title === 'string' && workspace.title.trim() !== ''
                    ? workspace.title
                    : ungroupedLabel
            );
            if (typeof workspace.createdAt === 'number') {
                created.set(workspaceId, workspace.createdAt);
            }
        }
    }

    const stray: string[] = [];
    for (const id of ids) {
        const workspace = owner.get(id);
        const workspaceId = workspace?.workspaceId;
        if (typeof workspaceId === 'string' && buckets.has(workspaceId)) {
            buckets.get(workspaceId)?.push(id);
        } else {
            stray.push(id);
        }
    }

    const groups: BoardGroup[] = [];
    for (const [workspaceId, members] of buckets) {
        if (members.length === 0) continue;
        groups.push({
            key: workspaceId,
            label: labels.get(workspaceId) ?? ungroupedLabel,
            createdAt: created.get(workspaceId),
            ids: members,
        });
    }
    if (stray.length > 0) {
        groups.push({ key: '', label: ungroupedLabel, ids: stray });
    }
    return groups;
}

/** Keep workspace identity visible even for a single named band. */
export function shouldGroup(groups: readonly BoardGroup[]): boolean {
    return groups.some((group) => group.key !== '');
}
