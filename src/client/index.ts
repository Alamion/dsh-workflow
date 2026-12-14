/** Browser half: the session board as a global sidebar panel. */
import type { Context } from '@deepseek-ai/cordis';

import type { InstallContext } from './host';
import { installBoard } from './install';
import { dictionaries } from './locales';

export const inject = ['slots', 'sessions', 'workspaces', 'locale', 'uiWorkspace', 'layout'];

export function apply(ctx: Context): void {
    const install = ctx as unknown as InstallContext;
    try {
        const locale = install.locale;
        if (locale !== undefined && locale.register !== undefined) {
            ctx.effect(() => locale.register!('dsh-workflow', dictionaries));
        }
    } catch {
        // A host without the locale service uses the English fallback table.
    }
    ctx.effect(() => installBoard(install));
}
