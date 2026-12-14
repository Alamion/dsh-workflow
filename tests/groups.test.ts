import { describe, expect, it } from 'vitest';

import { buildWorkspaceGroups, shouldGroup } from '../src/client/groups';
import { CARD_HEIGHT, CARD_WIDTH, groupFrame, layoutBoard } from '../src/client/placement';

const workspaces = [
    { workspaceId: 'a', title: 'Alpha', createdAt: 1, sessionIds: ['s1', 's2'] },
    { workspaceId: 'b', title: 'Beta', createdAt: 2, sessionIds: ['s3'] },
];

describe('workspace groups', () => {
    it('follows workspace order and puts strays last', () => {
        const groups = buildWorkspaceGroups(
            ['s1', 's2', 's3', 's4'],
            {},
            workspaces,
            'No workspace'
        );
        expect(groups.map((group) => [group.key, group.label, group.ids])).toEqual([
            ['a', 'Alpha', ['s1', 's2']],
            ['b', 'Beta', ['s3']],
            ['', 'No workspace', ['s4']],
        ]);
    });

    it('shows named bands even for singletons but skips a stray-only frame', () => {
        expect(shouldGroup(buildWorkspaceGroups(['s1'], {}, [], 'No workspace'))).toBe(false);
        expect(
            shouldGroup(buildWorkspaceGroups(['s1', 's2', 's3'], {}, workspaces, 'No workspace'))
        ).toBe(true);
        expect(shouldGroup(buildWorkspaceGroups(['s1'], {}, workspaces, 'No workspace'))).toBe(
            true
        );
        const singles = [
            { workspaceId: 'a', title: 'Alpha', sessionIds: ['s1'] },
            { workspaceId: 'b', title: 'Beta', sessionIds: ['s2'] },
        ];
        expect(shouldGroup(buildWorkspaceGroups(['s1', 's2'], {}, singles, 'No workspace'))).toBe(
            true
        );
    });

    it('lays grouped bands out without overlapping frames', () => {
        const groups = buildWorkspaceGroups(['s1', 's2', 's3'], {}, workspaces, 'No workspace');
        const positions = layoutBoard(groups, true);
        expect(positions.s1).toEqual({ x: 24, y: 36 });
        expect(positions.s2).toEqual({ x: 24 + CARD_WIDTH + 28, y: 36 });

        const alpha = groupFrame(['s1', 's2'], positions);
        const beta = groupFrame(['s3'], positions);
        expect(alpha).not.toBeNull();
        expect(beta).not.toBeNull();
        expect(alpha!.height).toBeGreaterThanOrEqual(CARD_HEIGHT);
        expect(beta!.y).toBeGreaterThan(alpha!.y + alpha!.height);
    });
});
