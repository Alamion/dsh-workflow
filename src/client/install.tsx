import type { ComponentType } from 'react';

import { Board } from './board';
import type { HostProps, InstallContext, PanelIconProps, Translate } from './host';
import { fallbackTranslate } from './locales';
import { installStyles, removeStyles } from './styles';

export const PANEL_ID = 'workflow';
const NAMESPACE = 'dsh-workflow';

function PanelIcon({ size }: PanelIconProps) {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <rect x="2" y="2.5" width="3.2" height="11" rx="1" />
            <rect x="6.4" y="2.5" width="3.2" height="7.5" rx="1" />
            <rect x="10.8" y="2.5" width="3.2" height="9" rx="1" />
        </svg>
    );
}

/** Registers the global sidebar panel and its main-column board. */
export function installBoard(ctx: InstallContext): () => void {
    const slots = ctx.slots;
    if (slots === undefined || slots === null) return () => {};
    installStyles();

    let t: Translate;
    try {
        t = ctx.locale?.bind ? ctx.locale.bind(NAMESPACE) : fallbackTranslate;
    } catch {
        t = fallbackTranslate;
    }
    const sessions = ctx.sessions ?? (ctx.get?.('sessions') as HostProps['sessions']);
    const workspaces = ctx.workspaces ?? (ctx.get?.('workspaces') as HostProps['workspaces']);
    const ui = ctx.get?.('uiWorkspace') as InstallContext['uiWorkspace'];
    const layout = ctx.get?.('layout') as InstallContext['layout'];
    const openSession = ui?.openSession
        ? (sessionId: string) => {
              const intent = new CustomEvent('dsh-workbench:open-session', {
                  cancelable: true,
                  detail: { sessionId, reveal: true },
              });
              if (!window.dispatchEvent(intent)) return false;
              if (layout && ui.selection?.getSnapshot().sessionId === sessionId)
                  layout.selectPanel(null);
              else ui.openSession(sessionId);
              return true;
          }
        : undefined;

    const Entry = (props: HostProps) => (
        <Board
            {...props}
            sessions={sessions}
            workspaces={workspaces}
            t={t}
            openSession={openSession}
        />
    );
    const disposers: (() => void)[] = [];
    try {
        disposers.push(
            slots.inject('sidebar.panellist', () =>
                slots.register(
                    {
                        name: 'sidebar.panellist',
                        id: PANEL_ID,
                        order: 20,
                        label: () => t('panel'),
                        locale: NAMESPACE,
                    },
                    PanelIcon as ComponentType<PanelIconProps>
                )
            )
        );
        disposers.push(
            slots.inject('main', () =>
                slots.register(
                    { name: 'main', key: PANEL_ID, locale: NAMESPACE },
                    Entry as ComponentType<HostProps>
                )
            )
        );
    } catch (error) {
        for (const dispose of disposers) {
            try {
                dispose();
            } catch {
                // Already withdrawn.
            }
        }
        removeStyles();
        throw error;
    }

    return () => {
        for (const dispose of disposers) {
            try {
                dispose();
            } catch {
                // Already released.
            }
        }
        removeStyles();
    };
}
