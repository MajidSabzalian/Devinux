// @ts-nocheck
// Devinux UI Toolkit - Dock internal module
// Ported from the Dock docking framework; runtime code is kept unchanged and
// intentionally not type-checked here. The public face is devinuxDockManager.
/**
 * Inline SVG icon library. No icon font or external asset is required.
 * All paths use a 24x24 viewBox and stroke/fill currentColor.
 */
const PATHS = {
    close: '<path d="M18 6 6 18M6 6l12 12"/>',
    pin: '<path d="M12 17v5"/><path d="m9 3 6 0"/><path d="M10 3v5l-3 4v2h10v-2l-3-4V3"/><path d="M8 19h8"/>',
    unpin: '<path d="M12 17v5"/><path d="M9 3h6"/><path d="M10 3v5l-3 4v2h10v-2l-3-4V3" opacity=".35"/><path d="M4 4l16 16" stroke-width="1.6"/>',
    more: '<circle cx="5" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.4" fill="currentColor" stroke="none"/>',
    chevronLeft: '<path d="m15 18-6-6 6-6"/>',
    chevronRight: '<path d="m9 18 6-6-6-6"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    arrowLeft: '<path d="M19 12H5"/><path d="m11 18-6-6 6-6"/>',
    arrowRight: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
    arrowUp: '<path d="M12 19V5"/><path d="m6 11 6-6 6 6"/>',
    arrowDown: '<path d="M12 5v14"/><path d="m18 13-6 6-6-6"/>',
    tabs: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M7 7V4h7l3 3"/>',
    float: '<rect x="3" y="8" width="12" height="9" rx="1.5"/><path d="M14 5h7v7"/><path d="M11 12 21 4"/>',
    minimize: '<path d="M5 12h14"/>',
    maximize: '<rect x="5" y="5" width="14" height="14" rx="1"/>',
    restore: '<rect x="7" y="3" width="14" height="14" rx="1"/><path d="M17 17H4a1 1 0 0 1-1-1V7"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    folderOpen: '<path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v1"/><path d="M3 10h18l-2 9H5z"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
    document: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h6"/>',
    code: '<path d="m8 8-5 4 5 4"/><path d="m16 8 5 4-5 4"/><path d="m13 4-3 16"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06A1.7 1.7 0 0 0 15 19.36a1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 9 19.36a1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.64 15a1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.64 9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.64h.08a1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.55 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.36 9v.08a1.7 1.7 0 0 0 1.55 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.55 1z"/>',
    toolbox: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M3 12h18"/><path d="M10 12v2h4v-2"/>',
    terminal: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m7 9 3 3-3 3"/><path d="M13 15h4"/>',
    error: '<path d="M10.3 3.7 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.7a2 2 0 0 0-3.4 0z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    warning: '<path d="M10.3 3.7 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.7a2 2 0 0 0-3.4 0z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    live: '<path d="M4 5h16v14H4z"/><path d="M8 9h8M8 13h5"/><path d="M2 8h2M2 12h2M2 16h2"/>',
    outline: '<path d="M4 5h4M4 10h4M4 15h4M4 20h4"/><path d="M11 5h9M11 10h9M11 15h9M11 20h9"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    splitH: '<rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M12 4v16"/>',
    splitV: '<rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M3 12h18"/>',
    panel: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/><path d="M3 9h6"/>',
    layout: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 9v12"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8"/><path d="M7 3v5h8"/>',
    reset: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/>',
    theme: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    direction: '<path d="M4 8h15"/><path d="m16 5 3 3-3 3"/><path d="M20 16H5"/><path d="m8 13-3 3 3 3"/>',
    moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
    closeAll: '<path d="M18 6 6 18M6 6l12 12"/><path d="M3 3h6M3 3v6" opacity=".5"/>',
    dockLeft: '<path d="M4 4h16v16H4z"/><path d="M4 4h6v16H4z" fill="currentColor" opacity=".25"/>',
    dockRight: '<path d="M4 4h16v16H4z"/><path d="M14 4h6v16h-6z" fill="currentColor" opacity=".25"/>',
    dockTop: '<path d="M4 4h16v16H4z"/><path d="M4 4h16v6H4z" fill="currentColor" opacity=".25"/>',
    dockBottom: '<path d="M4 4h16v16H4z"/><path d="M4 14h16v6H4z" fill="currentColor" opacity=".25"/>',
    dockTab: '<rect x="3" y="7" width="18" height="13" rx="1.5"/><path d="M3 7h9V4h9v3"/>',
    pencil: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 3v6h-6"/>',
    play: '<path d="m7 4 13 8-13 8z"/>',
    lock: '<rect x="4" y="10" width="16" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
};
const FALLBACK = PATHS.panel;
/**
 * @param {string} name
 * @param {number} size
 * @param {string} className
 */
export function createIcon(name, size = 14, className = '') {
    const span = document.createElement('span');
    span.className = `dock-icon ${className}`.trim();
    span.setAttribute('aria-hidden', 'true');
    span.innerHTML = iconSvg(name, size);
    return span;
}
/** @param {string} name */
export function iconSvg(name, size = 14) {
    const body = PATHS[name] ?? FALLBACK;
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}
export function hasIcon(name) {
    return Object.prototype.hasOwnProperty.call(PATHS, name);
}
//# sourceMappingURL=Icons.js.map