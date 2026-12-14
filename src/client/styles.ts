const CSS = `
.dw-root{position:relative;width:100%;height:100%;overflow:hidden;background:transparent;color:var(--dsw-alias-label-primary,#fff)}
.dw-empty{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:32px;text-align:center;font-size:13px;line-height:1.5;color:var(--dsw-alias-label-secondary,#aaa)}

.dw-toolbar{position:absolute;top:10px;right:12px;z-index:6;display:flex;align-items:center;gap:8px}
.dw-scope{white-space:nowrap;font-variant-numeric:tabular-nums}
@container (max-width:1100px){.dw-toolbar:has(.dw-scope) .dw-label{display:none}}
@container (max-width:390px){.dw-toolbar:has(.dw-scope){gap:2px}.dw-toolbar:has(.dw-scope) button.dw-arrange{padding:0 4px;gap:3px}}
.dw-count{padding:4px 9px;border:1px solid var(--dsw-alias-border-l2,rgba(128,128,128,.2));border-radius:999px;background:color-mix(in srgb,var(--dsw-alias-bg-base,#111) 74%,transparent);font-size:11.5px;line-height:1.4;color:var(--dsw-alias-label-secondary,#aaa);backdrop-filter:blur(8px)}
.dw-arrange{display:inline-flex;align-items:center;gap:6px;height:26px;padding:0 10px;border:1px solid var(--dsw-alias-border-l2,rgba(128,128,128,.25));border-radius:8px;background:var(--dsw-alias-button-elevated-fill,rgba(128,128,128,.08));color:var(--dsw-alias-label-primary,#fff);font:inherit;font-size:11.5px;cursor:pointer;backdrop-filter:blur(8px)}
.dw-arrange:hover{background:var(--dsw-alias-button-floating-hover,rgba(128,128,128,.16))}
.dw-arrange:focus-visible{outline:2px solid var(--dsw-alias-brand-primary-new-colorprimary-new-color,var(--dsw-alias-accent-color,#4a8cf7));outline-offset:2px}
.dw-arrange-icon{width:13px;height:13px;flex:none}
.dw-root{container-type:inline-size;display:flex;box-sizing:border-box;padding-top:46px}
.dw-root{flex-direction:column}
.dw-surface{display:flex;width:100%;min-height:0;flex:1}
.dw-filters,.dw-zoom{display:flex;align-items:center;gap:6px;font-size:12px}
.dw-filters{justify-content:flex-end;padding:0 12px 10px;flex-wrap:wrap}
.dw-filters input.dw-arrange{width:230px;cursor:text}
.dw-filters select{max-width:180px;text-overflow:ellipsis}
.dw-filters .dw-arrange,.dw-zoom .dw-arrange{box-sizing:border-box;color:var(--dsw-alias-label-primary,CanvasText);background-color:var(--dsw-alias-bg-module-platform,Canvas)}
.dw-filters span{white-space:nowrap;font-variant-numeric:tabular-nums}
.dw-zoom{position:absolute;bottom:10px;left:10px;z-index:5;gap:2px}
.dw-zoom button{justify-content:center;min-width:28px;padding:0 6px}
.dw-zoom button:nth-child(2){min-width:50px}
.dw-zoom button:disabled{opacity:.5}
.dw-card:not([data-level=full]) :is(.dw-preview,.dw-metrics,.dw-card-meta){display:none}
.dw-card[data-level=compact] .dw-card-title{font-size:20px;line-height:1.2;-webkit-line-clamp:3}
.dw-card:not([data-level=full]) .dw-status{font-size:15px;min-width:0;overflow:hidden;flex:1}
.dw-card:not([data-level=full]) .dw-dot{width:13px;height:13px;flex:none}
.dw-card[data-level=overview] .dw-card-title{font-size:29px;line-height:1.16}
.dw-card[data-level=overview] .dw-status{font-size:19px}
.dw-card[data-level=overview] .dw-dot{width:22px;height:22px}
.dw-card[data-level=overview] :is(.dw-total,time){font-size:16px}
.dw-canvas>.dw-empty{pointer-events:none}
.dw-root mark{background:#ffcf54;color:#392200;border-radius:2px;padding:0;font:inherit}
.dw-card[data-active] mark,.dw-inspector mark{background:#ffb743}
@container (max-width:780px){
.dw-filters{display:grid;grid-template-columns:1fr 1fr auto auto;padding:0 6px 6px}
.dw-filters input.dw-arrange{grid-column:1/3;width:100%;min-width:0}
.dw-filters select{grid-row:2;min-width:0;width:100%;max-width:none}
.dw-filters select:nth-child(2){grid-column:1/2}
.dw-filters select:nth-child(3){grid-column:2/5}
}
@container (max-width:980px){.dw-toolbar .dw-label{display:none}}
@container (max-width:450px){.dw-toolbar .dw-count{display:none}.dw-toolbar button.dw-arrange{padding:0 5px}}
.dw-canvas{position:relative;flex:1;min-width:0;min-height:0}
.dw-inspector{box-sizing:border-box;overflow:auto;width:min(32%,336px);padding:16px;border-inline-start:1px solid var(--dsw-alias-border-l3,#8886);background:var(--dsw-alias-bg-module-platform,Canvas);overflow-wrap:anywhere;font-size:13px;line-height:1.55}
.dw-inspector>button:first-child{float:right;font-size:18px}
.dw-inspector .dw-open{display:flex;margin:12px 0 6px;height:30px;font-size:12px;border-color:var(--dsw-alias-accent-color,#528af3);background:color-mix(in srgb,var(--dsw-alias-accent-color,#528af3) 12%,transparent)}
.dw-inspector .dw-open:hover{background:color-mix(in srgb,var(--dsw-alias-accent-color,#528af3) 22%,transparent)}
.dw-context{display:grid;gap:3px;font-variant-numeric:tabular-nums}
.dw-context meter{width:100%}
.dw-inspector .dw-section{clear:both}
.dw-inspector>button+.dw-section{clear:none}
.dw-heading{font-size:15px;font-weight:600;margin:8px 0}
.dw-section,.dw-preview{color:var(--dsw-alias-label-secondary,#888);font-size:12px}
.dw-section:not(:first-of-type){margin-top:16px}
.dw-toolbar button:disabled{opacity:.55;cursor:default}
.dw-tone-0{--dw-tone:var(--dsw-alias-accent-color,#528af3)}
.dw-tone-1{--dw-tone:#0f9885}
.dw-tone-2{--dw-tone:#9563da}
.dw-tone-3{--dw-tone:#ca6797}
.dw-tone-4{--dw-tone:#bd8429}
.dw-root .dw-frame{border:1px solid color-mix(in srgb,var(--dw-tone) 55%,transparent);background:color-mix(in srgb,var(--dw-tone) 6%,transparent)}
.dw-root .dw-frame-head{align-items:center;padding-top:0;transform:translateY(-50%)}
.dw-root .dw-frame-title{background:var(--dsw-alias-bg-module-platform,Canvas);border:1px solid var(--dw-tone);border-radius:14px;padding:3px 10px;color:var(--dsw-alias-label-primary,CanvasText)}
.dw-root .dw-frame-meta{background:var(--dsw-alias-bg-base,Canvas);opacity:1;padding:2px;max-width:60%;overflow:hidden;text-overflow:ellipsis}
.dw-root .dw-card{padding:10px 13px;gap:4px;border-left:3px solid var(--dw-tone)}
.dw-preview,.dw-metrics span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dw-metrics{display:flex;align-items:center;gap:6px;font-size:11px;line-height:16px}
.dw-metrics span{padding:0 6px;border-radius:6px;background:color-mix(in srgb,var(--dw-tone) 14%,transparent)}
.dw-metrics meter{width:64px;flex:none;margin-left:auto}
.dw-card .dw-preview{flex:none;line-height:16px}
.dw-card .dw-metrics{flex:none}
.dw-toolbar .dw-layer[aria-pressed=true]{border-color:var(--dsw-alias-accent-color,#528af3);background:color-mix(in srgb,var(--dsw-alias-accent-color,#528af3) 14%,var(--dsw-alias-bg-module-platform,Canvas))}
.dw-total,.dw-card time{font:11px/1.3 ui-monospace,monospace;white-space:nowrap;color:var(--dsw-alias-label-secondary,#888)}
.dw-fan,.dw-child{position:absolute;width:0;height:0}
.dw-chip,.dw-agent{position:absolute;box-sizing:border-box;display:flex;align-items:center;gap:4px;padding:0 6px;font:11px/1.2 ui-monospace,monospace;color:var(--dsw-alias-label-primary,CanvasText);background:var(--dsw-alias-bg-module-platform,Canvas);border:1px solid color-mix(in srgb,var(--dw-ink,var(--dw-tone)) 55%,var(--dsw-alias-border-l3,#8886));cursor:pointer;white-space:nowrap}
.dw-chip{left:32px;max-width:122px;height:22px;border-radius:12px}
.dw-chip span,.dw-agent span{white-space:nowrap;text-overflow:ellipsis;overflow:hidden;min-width:0;max-width:100%}
.dw-chip b,.dw-chip svg,.dw-agent small{flex:none;color:var(--dw-ink,var(--dw-tone))}
.dw-wire{position:absolute;pointer-events:none;fill:none;stroke:var(--dw-ink,var(--dw-tone));stroke-width:1.4;overflow:visible}
.dw-chip .dw-wire{left:-33px;top:-30px}
.dw-agent{left:40px;top:-26px;width:164px;height:52px;flex-direction:column;align-items:flex-start;justify-content:center;border-radius:9px;font-family:inherit;font-size:12px;line-height:1.3}
.dw-agent small{color:var(--dsw-alias-label-secondary,CanvasText)}
.dw-root .dw-child[data-state=done]{--dw-ink:var(--dsw-alias-state-done-primary,#9563da)}
.dw-chip[data-state=done]{--dw-ink:var(--dw-tone)}
.dw-chip svg:not(.dw-wire){flex:none}
.dw-chip:is(:hover,:focus-visible),.dw-agent:is(:hover,:focus-visible){outline:2px solid var(--dw-ink,var(--dw-tone));outline-offset:2px}
.react-flow__node-session:has(.dw-chip:hover,.dw-agent:hover) .dw-card{border-color:var(--dw-tone);transition-delay:.22s}
.dw-root :is(.dw-child,.dw-chip,.dw-call)[data-state=running]{--dw-ink:var(--dsw-alias-state-success-primary,#22c55e)}
.dw-root :is(.dw-child,.dw-chip,.dw-call)[data-state=waiting],.dw-root [data-state=interrupted]{--dw-ink:var(--dsw-alias-state-warn-primary,#d97706)}
.dw-root [data-state=error]{--dw-ink:var(--dsw-alias-state-error-primary,#e45151)}
.dw-root [data-state=running]>.dw-wire{stroke-dasharray:6 3}
.dw-root [data-state=waiting]>.dw-wire{stroke-dasharray:2 3}
.dw-call{display:flex;align-items:baseline;justify-content:space-between;gap:6px;padding:4px 0;font:12px/1.45 ui-monospace,monospace}
.dw-call small{color:var(--dw-ink,var(--dsw-alias-label-secondary,#888));flex:none}
.dw-inspector .dw-call small{font-size:11px;color:var(--dsw-alias-label-secondary,CanvasText)}
.dw-call[data-state=error],.dw-call[data-state=interrupted]{border-left:2px solid var(--dw-ink);padding-left:6px}
.dw-child-detail{margin-top:8px;padding:10px;border:1px solid var(--dsw-alias-border-l3,#8886);border-radius:8px}
@container (max-width:850px){.dw-label{display:none}}
@container (max-width:380px){.dw-count{display:none}}
@container (max-width:720px){.dw-surface{flex-direction:column}.dw-inspector{width:100%;max-height:42%;border-top:1px solid var(--dsw-alias-border-l3,#8886)}.dw-label{display:none}}
.dw-toolbar .dw-count,.dw-toolbar button{background:var(--dsw-alias-bg-module-platform,Canvas);color:var(--dsw-alias-label-primary,CanvasText);box-sizing:border-box;height:26px}
.dw-toolbar button:hover{background:color-mix(in srgb,var(--dsw-alias-label-primary,CanvasText) 9%,var(--dsw-alias-bg-module-platform,Canvas))}
.dw-card[data-active]{outline:2px solid var(--dsw-alias-accent-color,#4a8cf7);outline-offset:2px}
.dw-root .react-flow__minimap{position:absolute;bottom:12px;right:12px;z-index:5;overflow:hidden;border-radius:8px;box-shadow:0 0 0 1px var(--dsw-alias-border-l3,#8886);background:var(--dsw-alias-bg-module-platform,Canvas);cursor:crosshair}
.dw-root .react-flow__minimap-mask{fill:color-mix(in srgb,var(--dsw-alias-bg-module-platform,Canvas) 50%,transparent);stroke:var(--dsw-alias-accent-color,#4a8cf7);stroke-width:1.5;vector-effect:non-scaling-stroke}
.dw-root .react-flow__minimap-node{fill:var(--dsw-alias-label-secondary,#888)}
.dw-root .dw-map-frame{fill:none}
.dw-root .dw-map-running{fill:var(--dsw-alias-state-success-primary,#22c55e)}
.dw-root .dw-map-waiting{fill:var(--dsw-alias-state-warn-primary,#f59e0b)}
.dw-root .dw-map-done{fill:var(--dsw-alias-state-done-primary,#8b5cf6)}
@container (max-width:560px){.dw-label{display:none}.dw-toolbar{gap:4px;right:6px}.dw-arrange{padding:0 7px}}
@container (max-width:280px){.dw-count{display:none}}

/* Minimal React Flow base (MIT, @xyflow/react): only the parts this board uses. */
.react-flow{position:relative;overflow:hidden;width:100%;height:100%;direction:ltr;background:transparent}
.react-flow__container{position:absolute;top:0;left:0;width:100%;height:100%}
.react-flow__renderer{z-index:4}
.react-flow__pane{z-index:1;touch-action:none}
.react-flow__pane.draggable{cursor:grab}
.react-flow__pane.dragging{cursor:grabbing}
.react-flow__viewport{transform-origin:0 0;z-index:2;pointer-events:none}
.react-flow__nodes{pointer-events:none;transform-origin:0 0}
.react-flow__node{position:absolute;box-sizing:border-box;transform-origin:0 0;pointer-events:all;user-select:none;cursor:default}
.react-flow__node.draggable{cursor:grab}
.react-flow__node.draggable.dragging{cursor:grabbing}
.react-flow__node:focus-visible{outline:none}
.react-flow__node:focus-visible .dw-card{outline:2px solid var(--dsw-alias-accent-color,#4a8cf7);outline-offset:2px}
.react-flow__background{z-index:-1;pointer-events:none}
.react-flow__background-pattern.dots{fill:var(--xy-background-pattern-color-props,var(--xy-background-pattern-color,#91919a))}
.dw-grid{opacity:.3}

.dw-card{box-sizing:border-box;display:flex;flex-direction:column;gap:10px;width:288px;height:128px;padding:16px 18px;border:1px solid var(--dsw-alias-border-l3,rgba(128,128,128,.3));border-radius:12px;background:var(--dsw-alias-bg-module-platform,#1f1f21);box-shadow:0 1px 2px rgba(0,0,0,.10);transition:border-color .15s ease,box-shadow .15s ease}
.dw-card:hover{border-color:var(--dsw-alias-brand-primary-new-colorprimary-new-color,var(--dsw-alias-accent-color,#4a8cf7));box-shadow:0 4px 16px rgba(0,0,0,.16)}
.dw-card-title{display:-webkit-box;overflow:hidden;font-size:13.5px;font-weight:600;line-height:1.35;overflow-wrap:anywhere;-webkit-box-orient:vertical;-webkit-line-clamp:2;color:var(--dsw-alias-label-primary,#fff)}
.dw-card-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;min-width:0;margin-top:auto}
.dw-status{display:inline-flex;align-items:center;gap:6px;flex:none;font-size:11.5px;line-height:1.3;white-space:nowrap;color:var(--dsw-alias-label-secondary,#aaa)}
.dw-dot{width:7px;height:7px;border-radius:50%;background:var(--dsw-alias-state-idle-primary,#888)}
.dw-status[data-state=running] .dw-dot{background:var(--dsw-alias-state-success-primary,#22c55e)}
.dw-status[data-state=waiting] .dw-dot{background:var(--dsw-alias-state-warn-primary,#f59e0b)}
.dw-status[data-state=done] .dw-dot{background:var(--dsw-alias-state-done-primary,#8b5cf6)}
.dw-status[data-state=idle] .dw-dot{background:var(--dsw-alias-label-secondary,#888);opacity:.5}
.dw-card-meta{overflow:hidden;font-size:11px;line-height:1.3;white-space:nowrap;text-overflow:ellipsis;color:var(--dsw-alias-label-secondary,#aaa);opacity:.72}

.react-flow__node.dw-workspace-node{pointer-events:none}
.dw-frame{box-sizing:border-box;width:100%;height:100%;padding:0 16px;border:1px dashed var(--dsw-alias-border-l3,rgba(128,128,128,.3));border-radius:16px;background:color-mix(in srgb,var(--dsw-alias-bg-module-platform,#222) 36%,transparent);pointer-events:none}
.dw-frame-head{display:flex;align-items:baseline;gap:10px;box-sizing:border-box;height:36px;padding-top:9px;overflow:hidden}
.dw-frame-title{overflow:hidden;font-size:12px;font-weight:600;line-height:1.3;white-space:nowrap;text-overflow:ellipsis;color:var(--dsw-alias-label-secondary,#aaa)}
.dw-frame-meta{flex:none;font-size:11px;line-height:1.3;white-space:nowrap;color:var(--dsw-alias-label-secondary,#aaa);opacity:.68}
`;

const STYLE_ID = 'dsh-workflow/styles';

export function installStyles(): void {
    if (typeof document === 'undefined') return;
    if (document.querySelector(`style[data-plugin-css="${STYLE_ID}"]`) !== null) return;
    const tag = document.createElement('style');
    tag.dataset.plugin = 'dsh-workflow';
    tag.dataset.pluginCss = STYLE_ID;
    tag.textContent = CSS;
    document.head.appendChild(tag);
}

export function removeStyles(): void {
    if (typeof document === 'undefined') return;
    document.querySelector(`style[data-plugin-css="${STYLE_ID}"]`)?.remove();
}
