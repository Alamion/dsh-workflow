import { createContext, useContext } from 'react';

/** Literal terms shared by the root filter and all visible text, including React Flow nodes. */
export function searchTerms(query: string) {
    return [...new Set(query.trim().split(/\s+/).filter(Boolean))].map(
        (word) => new RegExp(word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'iu')
    );
}

export const SearchTerms = createContext<readonly RegExp[]>([]);

export function Highlight({ children, alias }: { children: string; alias?: string }) {
    const terms = useContext(SearchTerms);
    if (!terms.length) return children;
    const ranges: Array<[number, number]> = [];
    for (const term of terms) {
        if (!term.test(children)) {
            // A compact tool chip can display "cwd" for a hit on "working_directory".
            if (alias && term.test(alias)) return <mark>{children}</mark>;
            continue;
        }
        for (const hit of children.matchAll(new RegExp(term, 'giu'))) {
            ranges.push([hit.index, hit.index + hit[0].length]);
        }
    }
    if (!ranges.length) return children;
    ranges.sort((a, b) => a[0] - b[0]);
    const parts = [];
    let cursor = 0;
    for (const [start, end] of ranges) {
        if (end <= cursor) continue;
        if (start > cursor) parts.push(children.slice(cursor, start));
        parts.push(<mark key={end}>{children.slice(Math.max(start, cursor), end)}</mark>);
        cursor = end;
    }
    return (
        <>
            {parts}
            {children.slice(cursor)}
        </>
    );
}
