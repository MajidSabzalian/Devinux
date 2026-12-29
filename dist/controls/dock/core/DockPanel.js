// @ts-nocheck
// Devinux UI Toolkit - Dock internal module
// Ported from the Dock docking framework; runtime code is kept unchanged and
// intentionally not type-checked here. The public face is devinuxDockManager.
const REGIONS = new Set(['top', 'left', 'right', 'bottom', 'center']);
const DEFAULT_ALLOWED = ['top', 'left', 'right', 'bottom', 'center', 'float'];
let panelSequence = 0;
/**
 * A tool window or an editor document.
 *
 * The panel owns metadata only. The actual DOM content is resolved and cached by
 * the DockManager, which keeps serialization independent from live DOM nodes.
 */
export class DockPanel {
    constructor(config = {}) {
        if (!config.id || typeof config.id !== 'string') {
            throw new TypeError('DockPanel requires a non-empty string id.');
        }
        if (config.kind != null && config.kind !== 'tool' && config.kind !== 'document') {
            throw new TypeError(`Invalid panel kind "${config.kind}". Use "tool" or "document".`);
        }
        this.id = config.id;
        this.title = config.title || config.id;
        this.icon = config.icon || (config.kind === 'document' ? 'document' : 'panel');
        this.tooltip = config.tooltip || '';
        this.kind = config.kind === 'document' ? 'document' : 'tool';
        /** User supplied HTMLElement, DocumentFragment, string or factory. */
        this.content = config.content ?? null;
        /** Optional devinuxPage instance driving this panel's content. */
        this.page = config.page ?? null;
        /** Optional cleanup callback for custom content. */
        this.onDispose = typeof config.onDispose === 'function' ? config.onDispose : null;
        this.position = this.#normaliseRegion(config.position) || (this.kind === 'document' ? 'center' : 'right');
        this.visible = true;
        this.collapsed = false;
        this.pinned = config.pinned !== false;
        this.floating = false;
        this.active = false;
        this.closed = false;
        this.dirty = Boolean(config.dirty);
        this.minWidth = numberOr(config.minWidth, this.kind === 'document' ? 280 : 180);
        this.minHeight = numberOr(config.minHeight, this.kind === 'document' ? 180 : 120);
        this.maxWidth = numberOr(config.maxWidth, Infinity);
        this.maxHeight = numberOr(config.maxHeight, Infinity);
        this.closable = config.closable !== false;
        this.floatable = config.floatable !== false && this.kind === 'tool' ? true : config.floatable === true;
        this.autoHideable = config.autoHideable !== false && this.kind === 'tool';
        this.allowedPositions = Array.isArray(config.allowedPositions)
            ? config.allowedPositions.filter((p) => p === 'float' || REGIONS.has(p))
            : [...DEFAULT_ALLOWED];
        this.lastRegion = this.#normaliseRegion(config.lastRegion) || this.position;
        this.preferredSize = Number.isFinite(config.size) && config.size > 0 ? config.size : null;
        this.state = 'docked'; // docked | autohide | floating | closed
        /** @type {import('../layout/PanelGroup.js').PanelGroup|null} */
        this.parentGroup = null;
        /** @type {object|null} floating window record owned by FloatingWindowManager */
        this.floatingEntry = null;
        // Remember the home coordinates so resetLayout() can rebuild a sensible
        // default even after a user has moved panels around.
        this.homePosition = this.position;
        this.homePinned = this.pinned;
        this.uid = `panel-${++panelSequence}`;
    }
    #normaliseRegion(value) {
        return typeof value === 'string' && REGIONS.has(value) ? value : null;
    }
    /** Whether this panel may be placed in a region (not a group kind check). */
    allowsRegion(region) {
        if (region === 'float')
            return this.floatable && this.allowedPositions.includes('float');
        if (!REGIONS.has(region))
            return false;
        if (this.kind === 'document')
            return region === 'center';
        return region !== 'center' && this.allowedPositions.includes(region);
    }
    /** Whether this panel may be docked into the supplied group. */
    canDockToGroup(group) {
        if (!group)
            return false;
        if (this.kind === 'document')
            return group.kind === 'document';
        return group.kind === 'tool';
    }
    setActive(active) {
        this.active = Boolean(active);
    }
    /** Runtime state flags kept in sync by the manager. */
    setState(state) {
        this.state = state;
        this.floating = state === 'floating';
        this.collapsed = state === 'autohide';
        this.closed = state === 'closed';
        this.visible = state !== 'closed';
    }
    /** Stable, content-free descriptor used by the layout serializer. */
    toDescriptor() {
        return {
            id: this.id,
            title: this.title,
            icon: this.icon,
            kind: this.kind,
            tooltip: this.tooltip,
            minWidth: this.minWidth,
            minHeight: this.minHeight,
            maxWidth: this.maxWidth,
            maxHeight: this.maxHeight,
            closable: this.closable,
            floatable: this.floatable,
            autoHideable: this.autoHideable,
            allowedPositions: [...this.allowedPositions],
            pinned: this.pinned,
            dirty: this.dirty,
            lastRegion: this.lastRegion,
            position: this.position,
            size: this.preferredSize,
        };
    }
    /** Apply metadata from a serialized descriptor. Content is never touched. */
    applyDescriptor(descriptor) {
        if (!descriptor || typeof descriptor !== 'object')
            return;
        if (typeof descriptor.title === 'string')
            this.title = descriptor.title;
        if (typeof descriptor.icon === 'string')
            this.icon = descriptor.icon;
        if (typeof descriptor.tooltip === 'string')
            this.tooltip = descriptor.tooltip;
        if (['top', 'left', 'right', 'bottom', 'center'].includes(descriptor.lastRegion)) {
            this.lastRegion = descriptor.lastRegion;
        }
        if (['top', 'left', 'right', 'bottom', 'center'].includes(descriptor.position)) {
            this.position = descriptor.position;
        }
        this.minWidth = numberOr(descriptor.minWidth, this.minWidth);
        this.minHeight = numberOr(descriptor.minHeight, this.minHeight);
        this.maxWidth = numberOr(descriptor.maxWidth, this.maxWidth);
        this.maxHeight = numberOr(descriptor.maxHeight, this.maxHeight);
        if (typeof descriptor.closable === 'boolean')
            this.closable = descriptor.closable;
        if (typeof descriptor.floatable === 'boolean' && this.kind === 'tool')
            this.floatable = descriptor.floatable;
        if (typeof descriptor.autoHideable === 'boolean' && this.kind === 'tool') {
            this.autoHideable = descriptor.autoHideable;
        }
        if (typeof descriptor.pinned === 'boolean')
            this.pinned = descriptor.pinned;
        if (typeof descriptor.dirty === 'boolean')
            this.dirty = descriptor.dirty;
        if (Array.isArray(descriptor.allowedPositions)) {
            this.allowedPositions = descriptor.allowedPositions.filter((p) => p === 'float' || REGIONS.has(p));
        }
    }
}
function numberOr(value, fallback) {
    return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}
export { REGIONS };
//# sourceMappingURL=DockPanel.js.map