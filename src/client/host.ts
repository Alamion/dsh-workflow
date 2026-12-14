/**
 * Minimal typed faces of the Host contracts this plugin touches. The Host
 * packages are runtime peers, so widening a face here is the explicit act of
 * widening what the board may do.
 */
import type { ComponentType } from 'react';

import type { Activity } from '../host/activity';

export type Translate = (key: string, params?: Record<string, string | number>) => string;

interface ModelRoute {
    provider?: string;
    model?: string;
}

export interface ProjectionValues {
    workflowActivity?: Activity;
    subagentCatalog?: readonly { id: string; label?: string; name?: string }[];
    subagentTiming?: { lastTurnCompleted?: boolean };
    modelSelection?: { lastUsed?: ModelRoute | null; next?: ModelRoute | null };
    contextPressure?: {
        projectedTokens?: number;
        pressureTokens?: number;
        contextWindow?: number;
    };
    turnOutline?: readonly { prompt?: string }[];
    goal?: {
        goal: { objective: string; phase: 'active' | 'paused' | 'blocked' | 'complete' };
    } | null;
}

export interface ProjectionSnapshot {
    state: 'idle' | 'loading' | 'ready' | 'migration-required' | 'error';
    values: ProjectionValues;
}

/** One Host-listed session row (only the fields the board reads). */
export interface SessionRow {
    origin?: 'subagent';
    parentId?: string;
    id: string;
    title?: string;
    displayTitle?: string;
    blank?: boolean;
    updatedAt?: number;
    projectionValues?: ProjectionValues;
    readonly [key: string]: unknown;
}

export interface SessionListSnapshot {
    ids?: readonly string[];
    byId?: Readonly<Record<string, SessionRow>>;
    projectionsBySession?: Readonly<Record<string, ProjectionSnapshot>>;
    phase?: 'pending' | 'ready' | string;
    readonly [key: string]: unknown;
}

export interface ObservableFace<T> {
    getSnapshot(): T;
    subscribe?(listener: () => void): () => void;
}

/** `ctx.sessions` as far as the board uses it. */
export interface SessionsFace {
    list?: ObservableFace<SessionListSnapshot>;
    refreshProjections?(id: string): Promise<void>;
}

/** One Workspace row (the fields the board groups by). */
export interface WorkspaceView {
    workspaceId?: string;
    title?: string;
    createdAt?: number;
    sessionIds?: readonly string[];
    readonly [key: string]: unknown;
}

export interface WorkspaceListSnapshot {
    items?: readonly WorkspaceView[];
    readonly [key: string]: unknown;
}

/** `ctx.workspaces` as far as the board uses it. */
export interface WorkspacesFace {
    list?: ObservableFace<WorkspaceListSnapshot>;
}

/** One Session's independent UI status facts (from the Host status hook). */
export interface SessionStatus {
    running?: boolean;
    pendingInteraction?: { kind?: string; readonly [key: string]: unknown };
    completionUnread?: boolean;
    readonly [key: string]: unknown;
}

export type SessionStatusSnapshot = ReadonlyMap<string, SessionStatus>;

export type UseSessionStatus = (
    selector: (snapshot: SessionStatusSnapshot) => SessionStatusSnapshot
) => SessionStatusSnapshot;

export interface LocaleSnapshot {
    active?: string;
    readonly [key: string]: unknown;
}

export interface LocaleFace extends ObservableFace<LocaleSnapshot> {
    bind?(namespace: string): Translate;
    register?(namespace: string, dictionaries: Record<string, Record<string, string>>): () => void;
}

/** One `slots.register` option set (only the fields this plugin sets). */
export interface SlotEntryOptions {
    name: string;
    key?: string;
    id?: string;
    order?: number;
    label?: string | (() => string);
    locale?: string;
    priority?: number;
    readonly [key: string]: unknown;
}

/** `ctx.slots` as far as the board uses it. */
export interface SlotsFace {
    inject(name: string, callback: () => () => void): () => void;
    register<P>(options: SlotEntryOptions, component: ComponentType<P>): () => void;
}

/** Props the Host injects into a `main` slot entry, plus the service we add. */
export interface HostProps {
    openSession?: (id: string) => boolean;
    sessions?: SessionsFace;
    workspaces?: WorkspacesFace;
    useSessionStatus?: UseSessionStatus;
    locale?: LocaleFace;
    t?: Translate;
    readonly [key: string]: unknown;
}

/** Props of one `sidebar.panellist` icon registration. */
export interface PanelIconProps {
    size: number;
    active?: boolean;
}

/** The slice of the plugin `ctx` the installer needs. */
export interface InstallContext {
    uiWorkspace?: {
        openSession(id: string): void;
        selection?: ObservableFace<{ sessionId?: string }>;
    };
    layout?: { selectPanel(id: string | null): void };
    slots?: SlotsFace;
    sessions?: SessionsFace;
    workspaces?: WorkspacesFace;
    locale?: LocaleFace;
    get?(name: string): unknown;
    effect?(callback: () => () => void): unknown;
}
