// @ts-nocheck
// Devinux UI Toolkit - Dock internal module
// Ported from the Dock docking framework; runtime code is kept unchanged and
// intentionally not type-checked here. The public face is devinuxDockManager.
import { EventEmitter } from './EventEmitter.js';
import { DockPanel } from './DockPanel.js';
import { DockContainer } from './DockContainer.js';
import { DocumentContainer } from './DocumentContainer.js';
import { LayoutEngine } from '../layout/LayoutEngine.js';
import { LayoutSerializer } from '../layout/LayoutSerializer.js';
import { DockRenderer } from '../ui/DockRenderer.js';
import { ThemeManager } from '../ui/ThemeManager.js';
import { ContextMenu } from '../ui/ContextMenu.js';
import { AutoHideFlyout } from '../ui/AutoHideFlyout.js';
import { DockingGuide } from '../interaction/DockingGuide.js';
import { DragDropManager } from '../interaction/DragDropManager.js';
import { ResizeManager } from '../interaction/ResizeManager.js';
import { FloatingWindowManager } from '../interaction/FloatingWindowManager.js';
import { createIcon } from '../ui/Icons.js';
import { mirrorSide, resolveDirection } from './direction.js';
const DEFAULT_OPTIONS = {
    container: null,
    theme: 'light',
    direction: 'auto',
    allowFloating: true,
    allowAutoHide: true,
    allowNestedDocking: true,
    allowDocumentSplitting: true,
    autoHideHover: true,
    autoHideAutoClose: false,
    autoHideHoverDelay: 240,
    autoHideCloseDelay: 350,
    animations: true,
    animationDuration: 180,
    flyoutSize: 330,
    flyoutHeight: 280,
    closeOnEscape: true,
    onBeforeClose: null,
};
const SIDES = ['top', 'left', 'right', 'bottom'];
const REGIONS = new Set(['top', 'left', 'right', 'bottom', 'center']);
/**
 * The public entry point for the docking framework.
 *
 * @example
 * const dock = new DockManager({ container: '#workspace', theme: 'dark' });
 * dock.registerPanel({ id: 'explorer', title: 'Solution Explorer', icon: 'folder', position: 'left', content: el });
 * dock.openDocument({ id: 'readme', title: 'README.md', content: docEl });
 */
export class DockManager {
    constructor(options = {}) {
        const container = typeof options.container === 'string'
            ? document.querySelector(options.container)
            : options.container;
        if (!container)
            throw new Error('DockManager requires a valid container element.');
        this.options = { ...DEFAULT_OPTIONS, ...options };
        this.container = container;
        this.direction = resolveDirection(container, this.options.direction);
        this.events = new EventEmitter();
        this.panels = new Map();
        this.closedPanels = new Map();
        this.autoHide = new Map();
        this.activeDocumentId = null;
        this._contentCache = new Map();
        this._batchDepth = 0;
        this._layoutChangedPending = false;
        this._renderPending = false;
        this._flyoutOpenId = null;
        this._autoHideOpenTimer = null;
        this._autoHideCloseTimer = null;
        this._activeFloatingId = null;
        this._destroyed = false;
        this.layout = new LayoutEngine();
        this.layout.createInitialLayout();
        this.themeManager = new ThemeManager(this.options.theme);
        this.renderer = new DockRenderer(this);
        this.renderer.mount(container);
        this.contextMenu = new ContextMenu(this.renderer.menuHost);
        this.guide = new DockingGuide(this.renderer.guideLayer, this.renderer.workspace);
        this.resizeManager = new ResizeManager(this);
        this.dragDrop = new DragDropManager(this, this.guide);
        this.floatingManager = new FloatingWindowManager(this, this.renderer.floatLayer);
        this.autoHideFlyout = new AutoHideFlyout(this, this.renderer.flyoutHost);
        this.serializer = new LayoutSerializer({
            createToolContainer: (opts) => new DockContainer(opts),
            createDocumentContainer: (opts) => new DocumentContainer(opts),
            createPanel: (descriptor) => this._restorePanel(descriptor),
        });
        this.themeManager.attach(this.renderer.root, (resolved) => {
            this.emit('themeChanged', { theme: this.options.theme, resolved });
        });
        this._bindGlobalEvents();
        this._render();
        if (Array.isArray(options.panels)) {
            this.batch(() => {
                for (const config of options.panels)
                    this.registerPanel(config);
            });
        }
    }
    /* ------------------------------------------------------------------ */
    /* Events                                                              */
    /* ------------------------------------------------------------------ */
    /** Subscribe to a docking event. Returns an unsubscribe function. */
    on(eventName, handler) {
        return this.events.on(eventName, handler);
    }
    /** Subscribe once. */
    once(eventName, handler) {
        return this.events.once(eventName, handler);
    }
    /** Unsubscribe. */
    off(eventName, handler) {
        this.events.off(eventName, handler);
    }
    /** @internal */
    emit(eventName, payload) {
        this.events.emit(eventName, payload);
    }
    /* ------------------------------------------------------------------ */
    /* Panel API                                                           */
    /* ------------------------------------------------------------------ */
    /**
     * Register and display a tool panel.
     * @param {object} config panel descriptor; see DockPanel.
     * @returns {DockPanel}
     */
    registerPanel(config) {
        if (!config?.id)
            throw new Error('registerPanel requires an id.');
        if (this.panels.has(config.id)) {
            throw new Error(`A panel with id "${config.id}" is already registered.`);
        }
        const panel = new DockPanel(config);
        this.panels.set(panel.id, panel);
        if (config.floating && this.options.allowFloating && panel.floatable) {
            panel.setState('floating');
            panel.pinned = false;
            panel.lastRegion = this._toolRegion(panel.position);
            this.floatingManager.create({
                panel,
                bounds: config.bounds || this._defaultFloatBounds(),
            });
            this.emit('panelRegistered', { panel });
            this.emit('panelUndocked', { panel });
            this.emit('floatingWindowCreated', { panel });
            this._render();
            this._emitLayoutChanged();
            return panel;
        }
        const region = this._toolRegion(panel.position);
        if (panel.kind === 'document') {
            this._addDocumentToLayout(panel, config.active !== false);
        }
        else {
            this.layout.dockToRegion(panel, region);
        }
        panel.pinned = config.pinned !== false;
        if (!panel.pinned && panel.kind === 'tool' && this.options.allowAutoHide && panel.autoHideable) {
            this._removeDockedPanelForAutoHide(panel, region);
            this.emit('panelUndocked', { panel });
            this.emit('panelCollapsed', { panel });
        }
        if (panel.kind === 'document') {
            this.emit('documentOpened', { document: panel, panel });
            if (config.active !== false) {
                this.activeDocumentId = panel.id;
                this._setActivePanel(panel);
                this.emit('documentActivated', { document: panel, panel });
            }
        }
        this.emit('panelRegistered', { panel });
        if (panel.state === 'docked')
            this.emit('panelDocked', { panel, group: panel.parentGroup, region: panel.lastRegion });
        this._render();
        this._emitLayoutChanged();
        return panel;
    }
    /** Remove a panel permanently and release its content. */
    unregisterPanel(id) {
        const panel = this.panels.get(id);
        if (!panel)
            return false;
        if (panel.floatingEntry)
            this.floatingManager.remove(panel.floatingEntry);
        if (panel.parentGroup)
            this.layout.removePanel(panel);
        this.autoHide.delete(id);
        this.closedPanels.delete(id);
        if (this._flyoutOpenId === id)
            this._hideAutoHideFlyout(true);
        panel.setState('closed');
        panel.setActive(false);
        this._releaseContent(panel);
        this.panels.delete(id);
        if (this.activeDocumentId === id) {
            const next = this._syncActiveDocument();
            if (next)
                this.emit('documentActivated', { document: next, panel: next });
        }
        this._render();
        this.emit('panelRemoved', { panel });
        this._emitLayoutChanged();
        return true;
    }
    /** Get a registered panel by id (including closed panels). */
    getPanel(id) {
        return this.panels.get(id) ?? null;
    }
    /**
     * Close a panel. It remains registered and can be reopened with showPanel().
     * @param {string} id
     * @param {{force?: boolean}} [options]
     */
    closePanel(id, { force = false } = {}) {
        const panel = this.panels.get(id);
        if (!panel || panel.state === 'closed')
            return false;
        if (!force && typeof this.options.onBeforeClose === 'function') {
            if (this.options.onBeforeClose(panel) === false)
                return false;
        }
        if (panel.floatingEntry) {
            this.floatingManager.remove(panel.floatingEntry);
            this.emit('floatingWindowClosed', { panel });
        }
        if (panel.parentGroup)
            this.layout.removePanel(panel);
        if (panel.state === 'autohide') {
            this.autoHide.delete(id);
            if (this._flyoutOpenId === id)
                this._hideAutoHideFlyout(true);
        }
        panel.setState('closed');
        panel.setActive(false);
        this._releaseContent(panel);
        this.closedPanels.set(id, panel);
        if (panel.kind === 'document') {
            let next = null;
            if (this.activeDocumentId === id)
                next = this._syncActiveDocument();
            this.emit('documentClosed', { document: panel, panel });
            if (next)
                this.emit('documentActivated', { document: next, panel: next });
        }
        this._render();
        this.emit('panelClosed', { panel });
        this._emitLayoutChanged();
        return true;
    }
    /** Show a closed panel, reveal an auto-hidden one, or activate a docked one. */
    showPanel(id) {
        const panel = this.panels.get(id);
        if (!panel)
            return false;
        if (panel.state === 'closed')
            return this._reopenPanel(panel);
        if (this.autoHide.has(id)) {
            this._openAutoHideFlyout(id);
            return true;
        }
        if (panel.floatingEntry) {
            this.floatingManager.bringToFront(panel.floatingEntry);
            return true;
        }
        return this.activatePanel(id);
    }
    /**
     * Hide a panel. Tool windows collapse to their auto-hide rail; documents are
     * closed (and can be reopened by id).
     */
    hidePanel(id) {
        const panel = this.panels.get(id);
        if (!panel)
            return false;
        if (panel.kind === 'document')
            return this.closePanel(id);
        return this.unpinPanel(id);
    }
    /** Activate a panel and make it visible. */
    activatePanel(id) {
        const panel = this.panels.get(id);
        if (!panel)
            return false;
        if (panel.state === 'closed')
            return this._reopenPanel(panel);
        if (this.autoHide.has(id)) {
            this._openAutoHideFlyout(id, { activate: true });
            return true;
        }
        if (panel.floatingEntry) {
            this.floatingManager.bringToFront(panel.floatingEntry);
            return true;
        }
        const group = panel.parentGroup;
        if (!group)
            return false;
        group.setActive(panel);
        this.layout.noteActiveGroup(group);
        this._setActivePanel(panel);
        this._render();
        this.emit('panelActivated', { panel });
        if (panel.kind === 'document') {
            this.activeDocumentId = panel.id;
            this.emit('documentActivated', { document: panel, panel });
        }
        return true;
    }
    /**
     * Dock a panel to a region or next to another panel.
     * @param {string} id
     * @param {string} target region name or a panel id
     * @param {'left'|'right'|'top'|'bottom'|'center'} [position]
     */
    dockPanel(id, target = 'right', position = 'center') {
        const panel = this.panels.get(id);
        if (!panel)
            return false;
        if (typeof target === 'string' && REGIONS.has(target)) {
            if (panel.kind === 'document' && target !== 'center') {
                throw new Error('Documents can only be docked in the center area.');
            }
            if (panel.kind === 'tool' && target === 'center') {
                throw new Error('Tool panels cannot be docked in the document area.');
            }
            this._removeFromTransientState(panel);
            this.layout.dockToRegion(panel, target);
            panel.pinned = true;
            panel.setState('docked');
            panel.lastRegion = target;
            this._setActivePanel(panel);
            this._render();
            this.emit('panelDocked', { panel, group: panel.parentGroup, region: target });
            this._emitLayoutChanged();
            return true;
        }
        const targetPanel = this.panels.get(target);
        const group = targetPanel?.parentGroup;
        if (!group)
            return false;
        if (!this._isCompatible(panel, group)) {
            throw new Error('The panel cannot be docked next to that panel.');
        }
        this._removeFromTransientState(panel);
        this.layout.dockRelative(panel, group, position);
        panel.pinned = true;
        panel.setState('docked');
        this._setActivePanel(panel);
        this._render();
        this.emit('panelDocked', { panel, group: panel.parentGroup, region: panel.parentGroup?.region });
        this.emit('panelMoved', {
            panel,
            fromGroup: null,
            toGroup: panel.parentGroup,
            fromRegion: null,
            toRegion: panel.parentGroup?.region,
        });
        this._emitLayoutChanged();
        return true;
    }
    /** Float a tool panel as an independent window. */
    floatPanel(id, bounds = null) {
        const panel = this.panels.get(id);
        if (!panel || !this.options.allowFloating || !panel.floatable)
            return false;
        if (panel.floatingEntry) {
            this.floatingManager.bringToFront(panel.floatingEntry);
            return true;
        }
        const region = panel.parentGroup?.region ?? panel.lastRegion;
        if (panel.parentGroup)
            this.layout.removePanel(panel);
        this.autoHide.delete(id);
        this.closedPanels.delete(id);
        if (this._flyoutOpenId === id)
            this._hideAutoHideFlyout(true);
        panel.lastRegion = panel.kind === 'document' ? 'center' : SIDES.includes(region) ? region : 'right';
        panel.setState('floating');
        panel.pinned = false;
        this._releaseActiveDockedFlags(panel);
        this.floatingManager.create({
            panel,
            bounds: bounds || this._defaultFloatBounds(),
        });
        this._render();
        this.emit('panelUndocked', { panel });
        this.emit('floatingWindowCreated', { panel });
        this._emitLayoutChanged();
        return true;
    }
    /** Pin a panel back into its last docked region. */
    pinPanel(id) {
        const panel = this.panels.get(id);
        if (!panel)
            return false;
        if (panel.floatingEntry)
            return this._dockFloatingEntry(panel.floatingEntry);
        if (panel.closed)
            return this._reopenPanel(panel);
        const entry = this.autoHide.get(id);
        if (!entry) {
            panel.pinned = true;
            this._render();
            this.emit('panelPinned', { panel });
            return true;
        }
        this.autoHide.delete(id);
        panel.setState('docked');
        panel.pinned = true;
        if (this._flyoutOpenId === id)
            this._hideAutoHideFlyout(true);
        const region = SIDES.includes(entry.side) ? entry.side : 'right';
        this.layout.dockToRegion(panel, region);
        this.layout.noteActiveGroup(panel.parentGroup);
        panel.parentGroup?.setActive(panel);
        this._setActivePanel(panel);
        this._render();
        this.emit('panelPinned', { panel });
        this.emit('panelExpanded', { panel });
        this.emit('panelDocked', { panel, group: panel.parentGroup, region });
        this.emit('panelActivated', { panel });
        this._emitLayoutChanged();
        return true;
    }
    /** Unpin a tool panel and collapse it to the corresponding edge rail. */
    unpinPanel(id) {
        const panel = this.panels.get(id);
        if (!panel || panel.kind !== 'tool' || !panel.autoHideable || !this.options.allowAutoHide)
            return false;
        if (this.autoHide.has(id)) {
            this._openAutoHideFlyout(id);
            return true;
        }
        if (!panel.parentGroup)
            return false;
        const region = panel.parentGroup.region;
        const side = SIDES.includes(region) ? region : 'right';
        this._removeDockedPanelForAutoHide(panel, side);
        this._render();
        this.emit('panelUnpinned', { panel });
        this.emit('panelCollapsed', { panel });
        this._emitLayoutChanged();
        return true;
    }
    /** Temporarily open an auto-hidden panel. */
    expandPanel(id) {
        if (!this.autoHide.has(id))
            return false;
        this._openAutoHideFlyout(id);
        return true;
    }
    /** Collapse the auto-hide flyout for a panel. */
    collapsePanel(id) {
        if (this._flyoutOpenId !== id)
            return false;
        this._hideAutoHideFlyout();
        return true;
    }
    /** Mark a document dirty or clean without re-rendering its content. */
    setDocumentDirty(id, dirty) {
        const panel = this.panels.get(id);
        if (!panel || panel.kind !== 'document')
            return false;
        panel.dirty = Boolean(dirty);
        this._refreshTabDirty(panel);
        return true;
    }
    /** Split a document group, moving the active document into a new group. */
    splitDocument(id, side = 'right') {
        const panel = this.panels.get(id);
        if (!panel || panel.kind !== 'document' || !this.options.allowDocumentSplitting)
            return false;
        const group = panel.parentGroup;
        if (!group || group.panels.length < 2)
            return false;
        if (!['left', 'right', 'top', 'bottom'].includes(side))
            return false;
        this.layout.dockRelative(panel, group, side);
        this._setActivePanel(panel);
        this._render();
        this.emit('panelMoved', { panel, fromGroup: group, toGroup: panel.parentGroup, fromRegion: 'center', toRegion: 'center' });
        this.emit('documentActivated', { document: panel, panel });
        this.emit('panelActivated', { panel });
        this._emitLayoutChanged();
        return true;
    }
    /* ------------------------------------------------------------------ */
    /* Documents                                                           */
    /* ------------------------------------------------------------------ */
    /** Open a document in the center workspace. */
    openDocument(config) {
        if (!config?.id)
            throw new Error('openDocument requires an id.');
        const existing = this.panels.get(config.id);
        if (existing) {
            if (existing.kind !== 'document')
                throw new Error(`"${config.id}" is already a tool panel.`);
            if (existing.state === 'closed')
                this._reopenPanel(existing);
            else
                this.activatePanel(existing.id);
            return existing;
        }
        const document = new DockPanel({ ...config, kind: 'document', position: 'center', lastRegion: 'center' });
        this.panels.set(document.id, document);
        const activate = config.active !== false;
        this._addDocumentToLayout(document, activate);
        if (activate) {
            this._setActivePanel(document);
            this.activeDocumentId = document.id;
        }
        this._render();
        this.emit('documentOpened', { document, panel: document });
        if (activate) {
            this.emit('documentActivated', { document, panel: document });
            this.emit('panelActivated', { panel: document });
        }
        this._emitLayoutChanged();
        return document;
    }
    /** Close a document. */
    closeDocument(id, options) {
        const panel = this.panels.get(id);
        if (!panel || panel.kind !== 'document')
            return false;
        return this.closePanel(id, options);
    }
    /** Activate a document by id. */
    activateDocument(id) {
        const panel = this.panels.get(id);
        if (!panel || panel.kind !== 'document')
            return false;
        return this.activatePanel(id);
    }
    /** All open document panels, in tab order. */
    getDocuments() {
        return this.layout
            .getAllGroups('center')
            .flatMap((group) => group.panels)
            .filter((panel) => panel.kind === 'document');
    }
    /** The active document panel or null. */
    getActiveDocument() {
        return this.panels.get(this.activeDocumentId) ?? null;
    }
    /* ------------------------------------------------------------------ */
    /* Themes                                                              */
    /* ------------------------------------------------------------------ */
    /** Set "light", "dark" or "auto". */
    setTheme(theme) {
        this.options.theme = theme;
        this.themeManager.set(theme);
    }
    getTheme() {
        return this.options.theme;
    }
    /* ------------------------------------------------------------------ */
    /* Direction (LTR / RTL)                                               */
    /* ------------------------------------------------------------------ */
    /** Return "ltr" or "rtl" for the resolved layout direction. */
    getDirection() {
        return this.direction;
    }
    /**
     * Set the layout direction: "ltr", "rtl" or "auto".
     * "auto" follows the computed direction of the container.
     */
    setDirection(direction = 'auto') {
        if (direction !== 'ltr' && direction !== 'rtl' && direction !== 'auto') {
            throw new TypeError(`Invalid direction "${direction}". Use "ltr", "rtl" or "auto".`);
        }
        this.options.direction = direction;
        const next = resolveDirection(this.container, direction);
        this.renderer.root.dir = next;
        if (next === this.direction)
            return next;
        this.direction = next;
        this.resizeManager?.cancel();
        this._render();
        this.emit('directionChanged', { direction: next });
        return next;
    }
    /* ------------------------------------------------------------------ */
    /* Layout persistence                                                  */
    /* ------------------------------------------------------------------ */
    /** Return the complete, content-free layout as a plain object. */
    getLayout() {
        return this.serializer.serialize({
            layout: this.layout,
            activeDocumentId: this.activeDocumentId,
            autoHide: this._getAutoHideEntries(),
            floating: this.floatingManager.snapshot(),
            closedPanels: [...this.closedPanels.values()],
        });
    }
    /** Return the layout as a JSON string. */
    saveLayout() {
        return JSON.stringify(this.getLayout());
    }
    /** Restore a layout object or JSON string. Invalid input leaves the current layout untouched. */
    restoreLayout(value) {
        let restored;
        try {
            restored = this.serializer.deserialize(value);
        }
        catch (error) {
            this.emit('error', { error, message: error.message });
            return false;
        }
        const referenced = new Set();
        for (const panel of restored.layout.getAllPanels())
            referenced.add(panel.id);
        for (const entry of restored.autoHide)
            referenced.add(entry.panel.id);
        for (const entry of restored.floating)
            referenced.add(entry.panel.id);
        for (const panel of restored.closedPanels)
            referenced.add(panel.id);
        this.contextMenu.hide();
        this._hideAutoHideFlyout(true);
        this.floatingManager.destroyAll();
        const merged = new Map(this.panels);
        for (const panel of restored.panels.values())
            merged.set(panel.id, panel);
        this.panels = merged;
        // Registered panels that are not part of the restored layout become
        // closed (recoverable), never silently destroyed.
        const closure = new Map(restored.closedPanels.map((panel) => [panel.id, panel]));
        for (const panel of this.panels.values()) {
            if (!referenced.has(panel.id)) {
                panel.setState('closed');
                panel.setActive(false);
                closure.set(panel.id, panel);
            }
        }
        this.layout = restored.layout;
        this.activeDocumentId = restored.activeDocumentId;
        this.autoHide = new Map(restored.autoHide.map((entry) => [entry.panel.id, entry]));
        this.closedPanels = closure;
        this._activeFloatingId = null;
        for (const panel of this.closedPanels.values())
            this._releaseContent(panel);
        for (const panel of this.panels.values())
            panel.setActive(false);
        const activeDoc = this.panels.get(this.activeDocumentId);
        if (activeDoc) {
            activeDoc.setActive(true);
            activeDoc.parentGroup?.setActive(activeDoc);
            if (activeDoc.parentGroup)
                this.layout.noteActiveGroup(activeDoc.parentGroup);
        }
        this._render();
        for (const entry of restored.floating) {
            this.floatingManager.create(entry);
            this.emit('floatingWindowCreated', { panel: entry.panel });
        }
        this._renderAutoHideActive();
        this.emit('layoutChanged', { layout: this });
        if (activeDoc)
            this.emit('documentActivated', { document: activeDoc, panel: activeDoc });
        return true;
    }
    /** Alias for restoreLayout. */
    setLayout(layout) {
        return this.restoreLayout(layout);
    }
    /** Rebuild a sensible default arrangement from each panel's home position. */
    resetLayout() {
        this.contextMenu.hide();
        this._hideAutoHideFlyout(true);
        this.floatingManager.destroyAll();
        this.autoHide.clear();
        this.closedPanels.clear();
        this._activeFloatingId = null;
        this.layout = new LayoutEngine();
        this.layout.createInitialLayout();
        const docs = [];
        for (const panel of this.panels.values()) {
            panel.parentGroup = null;
            panel.setActive(false);
            panel.setState('docked');
            panel.pinned = panel.homePinned !== false;
            if (panel.kind === 'document') {
                this.layout.dockToRegion(panel, 'center');
                docs.push(panel);
            }
            else {
                const region = SIDES.includes(panel.homePosition) ? panel.homePosition : 'right';
                this.layout.dockToRegion(panel, region);
                panel.lastRegion = region;
            }
        }
        for (const panel of this.panels.values()) {
            if (panel.kind === 'tool' && panel.homePinned === false && panel.autoHideable) {
                const side = panel.parentGroup?.region ?? 'right';
                this._removeDockedPanelForAutoHide(panel, SIDES.includes(side) ? side : 'right');
            }
        }
        const firstDoc = docs[0] ?? null;
        this.activeDocumentId = firstDoc?.id ?? null;
        if (firstDoc) {
            firstDoc.parentGroup?.setActive(firstDoc);
            this._setActivePanel(firstDoc);
        }
        else {
            for (const panel of this.panels.values())
                panel.setActive(false);
        }
        this._render();
        this.emit('layoutChanged', { layout: this });
        if (firstDoc)
            this.emit('documentActivated', { document: firstDoc, panel: firstDoc });
    }
    /* ------------------------------------------------------------------ */
    /* Batching                                                            */
    /* ------------------------------------------------------------------ */
    /** Run multiple registrations/operations with a single render. */
    batch(callback) {
        this._batchDepth += 1;
        try {
            return callback();
        }
        finally {
            this._batchDepth -= 1;
            if (this._batchDepth === 0) {
                if (this._renderPending) {
                    this._renderPending = false;
                    this._render();
                }
                if (this._layoutChangedPending) {
                    this._layoutChangedPending = false;
                    this.events.emit('layoutChanged', { layout: this });
                }
            }
        }
    }
    /* ------------------------------------------------------------------ */
    /* Internal operations used by interaction modules                     */
    /* ------------------------------------------------------------------ */
    /** @internal */
    _beginItemDrag(event, panel, group, tabEl) {
        this.dragDrop.begin(event, panel, group, tabEl);
    }
    /** @internal */
    _isCompatible(panel, group) {
        if (!panel || !group)
            return false;
        if (panel.kind === 'document')
            return group.kind === 'document';
        return group.kind === 'tool' && panel.allowsRegion(group.region);
    }
    /**
     * Convert a visual left/right target (from pointer hit-testing) to the
     * logical side used by the layout tree. In RTL the first tree child is
     * rendered on the right, so visual and logical horizontal sides are swapped.
     * @internal
     */
    _logicalSide(side) {
        return mirrorSide(side, this.direction);
    }
    /** Convert a logical left/right side to the side shown on screen. @internal */
    _visualSide(side) {
        return this._logicalSide(side);
    }
    /** @internal Apply a completed drag/drop target. */
    _applyDrop(panel, target, { sourceGroup = null } = {}) {
        const fromGroup = panel.parentGroup ?? sourceGroup;
        const fromRegion = fromGroup?.region ?? null;
        try {
            if (target.kind === 'tab') {
                if (target.group === panel.parentGroup) {
                    this.layout.reorderPanel(panel, target.index);
                }
                else {
                    this.layout.movePanelToGroup(panel, target.group, target.index);
                }
                target.group.setActive(panel);
                this.layout.noteActiveGroup(target.group);
                this.emit('panelMoved', {
                    panel,
                    fromGroup,
                    toGroup: target.group,
                    fromRegion,
                    toRegion: target.group.region,
                });
            }
            else if (target.kind === 'group') {
                if (!this.options.allowNestedDocking && target.side !== 'center') {
                    this.layout.dockToRegion(panel, target.group.region);
                }
                else {
                    this.layout.dockRelative(panel, target.group, this._logicalSide(target.side));
                }
                panel.parentGroup?.setActive(panel);
                if (panel.parentGroup)
                    this.layout.noteActiveGroup(panel.parentGroup);
                this.emit('panelDocked', { panel, group: panel.parentGroup, region: panel.parentGroup?.region });
                this.emit('panelMoved', {
                    panel,
                    fromGroup,
                    toGroup: panel.parentGroup,
                    fromRegion,
                    toRegion: panel.parentGroup?.region,
                });
            }
            else if (target.kind === 'edge') {
                const region = this._logicalSide(target.region);
                this.layout.dockToRegion(panel, region);
                panel.parentGroup?.setActive(panel);
                if (panel.parentGroup)
                    this.layout.noteActiveGroup(panel.parentGroup);
                this.emit('panelDocked', { panel, group: panel.parentGroup, region });
            }
        }
        catch (error) {
            this.emit('error', { error, message: error.message });
            return false;
        }
        panel.setState('docked');
        panel.pinned = true;
        panel.lastRegion = panel.parentGroup?.region ?? panel.lastRegion;
        this._setActivePanel(panel);
        if (panel.kind === 'document') {
            this.activeDocumentId = panel.id;
            this.emit('documentActivated', { document: panel, panel });
        }
        this._render();
        this.emit('panelActivated', { panel });
        this._emitLayoutChanged();
        return true;
    }
    /** @internal Dock a floating entry back into the main container. */
    _dockFloatingEntry(entry, target = null) {
        if (!entry)
            return false;
        const panel = entry.panel;
        this.floatingManager.remove(entry);
        panel.setState('docked');
        panel.pinned = true;
        this._activeFloatingId = null;
        try {
            if (target?.kind === 'tab') {
                this.layout.movePanelToGroup(panel, target.group, target.index);
                target.group.setActive(panel);
                this.layout.noteActiveGroup(target.group);
            }
            else if (target?.kind === 'group') {
                if (target.side === 'center')
                    this.layout.movePanelToGroup(panel, target.group);
                else
                    this.layout.dockRelative(panel, target.group, this._logicalSide(target.side));
            }
            else if (target?.kind === 'edge') {
                this.layout.dockToRegion(panel, this._logicalSide(target.region));
            }
            else {
                const region = panel.kind === 'document'
                    ? 'center'
                    : SIDES.includes(panel.lastRegion)
                        ? panel.lastRegion
                        : 'right';
                this.layout.dockToRegion(panel, region);
            }
        }
        catch (error) {
            this.emit('error', { error, message: error.message });
            this._render();
            return false;
        }
        panel.parentGroup?.setActive(panel);
        if (panel.parentGroup)
            this.layout.noteActiveGroup(panel.parentGroup);
        this._setActivePanel(panel);
        if (panel.kind === 'document')
            this.activeDocumentId = panel.id;
        this._render();
        this.emit('floatingWindowClosed', { panel });
        this.emit('panelDocked', { panel, group: panel.parentGroup, region: panel.parentGroup?.region });
        this.emit('panelActivated', { panel });
        this._emitLayoutChanged();
        return true;
    }
    /** @internal */
    _onFloatingMoved() {
        this._emitLayoutChanged();
    }
    /** @internal */
    _setActiveFloating(panel) {
        if (!panel)
            return;
        if (this._activeFloatingId === panel.id)
            return;
        this._activeFloatingId = panel.id;
        panel.active = true;
        this.emit('panelActivated', { panel });
        if (panel.kind === 'document') {
            this.activeDocumentId = panel.id;
            this.emit('documentActivated', { document: panel, panel });
        }
    }
    /** @internal */
    _commitSplitSizes(split, sizes) {
        this.layout.setSplitSizes(split, sizes);
        this._render();
        const groups = [];
        split.walk((node) => {
            if (node.type === 'group')
                groups.push(node);
        });
        for (const group of groups) {
            for (const panel of group.panels) {
                this.emit('panelResized', { panel, group, split });
            }
        }
        this._emitLayoutChanged();
    }
    /** @internal */
    _equalizeSplit(split) {
        this.layout.equalizeSplit(split);
        this._render();
        this._emitLayoutChanged();
    }
    /** @internal */
    _onDragStarted(panel) {
        this.contextMenu.hide();
        this._cancelAutoHideOpen();
    }
    /** @internal */
    _onDragEnded() {
        /* Reserved for status-bar integrations. */
    }
    /** @internal */
    _getAutoHideEntries() {
        return [...this.autoHide.values()];
    }
    /** @internal */
    _isAutoHideOpen(panelId) {
        return this._flyoutOpenId === panelId;
    }
    /** @internal */
    _toggleAutoHidePanel(panelId) {
        if (this._flyoutOpenId === panelId)
            this._hideAutoHideFlyout();
        else
            this._openAutoHideFlyout(panelId);
    }
    /** @internal */
    _openAutoHideFlyout(panelId, { activate = true } = {}) {
        const entry = this.autoHide.get(panelId);
        if (!entry)
            return false;
        this.contextMenu.hide();
        if (entry.panel.state !== 'autohide')
            entry.panel.setState('autohide');
        entry.panel.collapsed = false;
        entry.panel.setActive(true);
        this._flyoutOpenId = panelId;
        this.autoHideFlyout.open(entry.panel, entry.side);
        this._renderAutoHideActive();
        this.emit('panelExpanded', { panel: entry.panel });
        if (activate)
            this.emit('panelActivated', { panel: entry.panel });
        return true;
    }
    /** @internal */
    _hideAutoHideFlyout(immediate = false) {
        this.autoHideFlyout.close(immediate);
    }
    /** @internal */
    _onAutoHideFlyoutOpened(panel) {
        this._flyoutOpenId = panel?.id ?? null;
        this._renderAutoHideActive();
    }
    /** @internal */
    _onAutoHideFlyoutClosed(panel) {
        if (this._flyoutOpenId === panel?.id)
            this._flyoutOpenId = null;
        this._renderAutoHideActive();
        if (panel && panel.state === 'autohide') {
            panel.collapsed = true;
            this.emit('panelCollapsed', { panel });
        }
    }
    /** @internal */
    _scheduleAutoHideOpen(panelId) {
        if (!this.options.autoHideHover)
            return;
        clearTimeout(this._autoHideOpenTimer);
        this._autoHideOpenTimer = window.setTimeout(() => {
            this._autoHideOpenTimer = null;
            if (!this.autoHide.has(panelId))
                return;
            if (this._flyoutOpenId === panelId)
                return;
            this._openAutoHideFlyout(panelId);
        }, this.options.autoHideHoverDelay);
    }
    /** @internal */
    _cancelAutoHideOpen() {
        clearTimeout(this._autoHideOpenTimer);
        this._autoHideOpenTimer = null;
    }
    /** @internal */
    _scheduleAutoHideClose() {
        if (!this.options.autoHideAutoClose)
            return;
        clearTimeout(this._autoHideCloseTimer);
        this._autoHideCloseTimer = window.setTimeout(() => {
            this._autoHideCloseTimer = null;
            if (this._flyoutOpenId)
                this._hideAutoHideFlyout();
        }, this.options.autoHideCloseDelay);
    }
    /** @internal */
    _cancelAutoHideClose() {
        clearTimeout(this._autoHideCloseTimer);
        this._autoHideCloseTimer = null;
    }
    /* ------------------------------------------------------------------ */
    /* Menus                                                               */
    /* ------------------------------------------------------------------ */
    /** @internal */
    _showPanelMenu(panel, x, y) {
        if (!panel)
            return;
        const group = panel.parentGroup;
        const isDoc = panel.kind === 'document';
        const items = [
            { label: 'Activate', icon: 'panel', action: () => this.activatePanel(panel.id) },
            { separator: true },
        ];
        if (isDoc) {
            const splitSide = this._visualSide('right');
            items.push({
                label: `Split ${splitSide[0].toUpperCase()}${splitSide.slice(1)}`,
                icon: 'splitH',
                disabled: !group || group.panels.length < 2 || !this.options.allowDocumentSplitting,
                action: () => this.splitDocument(panel.id, 'right'),
            }, {
                label: 'Split Down',
                icon: 'splitV',
                disabled: !group || group.panels.length < 2 || !this.options.allowDocumentSplitting,
                action: () => this.splitDocument(panel.id, 'bottom'),
            }, {
                label: 'Float Document',
                icon: 'float',
                disabled: !this.options.allowFloating || !panel.floatable,
                action: () => this.floatPanel(panel.id),
            }, { separator: true });
        }
        else {
            items.push({
                label: panel.floatingEntry ? 'Dock Panel' : 'Float Panel',
                icon: 'float',
                disabled: panel.floatingEntry ? false : !this.options.allowFloating || !panel.floatable,
                action: () => (panel.floatingEntry ? this.pinPanel(panel.id) : this.floatPanel(panel.id)),
            }, {
                label: panel.pinned ? 'Auto Hide' : 'Pin Panel',
                icon: panel.pinned ? 'unpin' : 'pin',
                disabled: !panel.autoHideable || !this.options.allowAutoHide,
                action: () => (panel.pinned ? this.unpinPanel(panel.id) : this.pinPanel(panel.id)),
            }, { separator: true });
            for (const region of SIDES) {
                const regionLabel = this._visualSide(region);
                items.push({
                    label: `Move to ${regionLabel[0].toUpperCase()}${regionLabel.slice(1)}`,
                    icon: `dock${regionLabel[0].toUpperCase()}${regionLabel.slice(1)}`,
                    checked: group?.region === region,
                    disabled: !panel.allowsRegion(region),
                    action: () => this.dockPanel(panel.id, region),
                });
            }
            items.push({ separator: true });
            if (group) {
                for (const [side, label] of [
                    ['left', 'Split Left'],
                    ['right', 'Split Right'],
                    ['top', 'Split Above'],
                    ['bottom', 'Split Below'],
                ]) {
                    const visual = this._visualSide(side);
                    const display = side === 'top' || side === 'bottom'
                        ? label
                        : `Split ${visual[0].toUpperCase()}${visual.slice(1)}`;
                    items.push({
                        label: display,
                        icon: side === 'left' || side === 'right' ? 'splitH' : 'splitV',
                        disabled: group.panels.length < 2 || !panel.allowsRegion(group.region),
                        action: () => {
                            try {
                                this.layout.dockRelative(panel, group, side);
                                this._setActivePanel(panel);
                                this._render();
                                this.emit('panelMoved', { panel, fromGroup: group, toGroup: panel.parentGroup, fromRegion: group.region, toRegion: panel.parentGroup?.region });
                                this._emitLayoutChanged();
                            }
                            catch (error) {
                                this.emit('error', { error, message: error.message });
                            }
                        },
                    });
                }
            }
            items.push({ separator: true });
        }
        items.push({
            label: isDoc ? 'Close Document' : 'Close Panel',
            icon: 'close',
            danger: true,
            disabled: !panel.closable,
            action: () => this.closePanel(panel.id),
        }, {
            label: 'Close Others',
            icon: 'closeAll',
            disabled: !group,
            action: () => this._closeOthers(panel),
        });
        if (isDoc) {
            items.push({
                label: 'Close All Documents',
                icon: 'closeAll',
                action: () => {
                    for (const doc of this.getDocuments())
                        this.closePanel(doc.id);
                },
            });
        }
        this.contextMenu.show(items, x, y);
    }
    /** @internal */
    _showGroupMenu(group, x, y) {
        if (!group)
            return;
        const isDoc = group.kind === 'document';
        const items = [];
        for (const panel of group.panels) {
            items.push({
                label: panel.title,
                icon: panel.icon,
                checked: panel.id === group.activePanelId,
                action: () => this.activatePanel(panel.id),
            });
        }
        if (items.length)
            items.push({ separator: true });
        const active = group.activePanel;
        if (active) {
            if (isDoc) {
                const splitSide = this._visualSide('right');
                items.push({
                    label: `Split ${splitSide[0].toUpperCase()}${splitSide.slice(1)}`,
                    icon: 'splitH',
                    disabled: group.panels.length < 2 || !this.options.allowDocumentSplitting,
                    action: () => this.splitDocument(active.id, 'right'),
                }, {
                    label: 'Split Down',
                    icon: 'splitV',
                    disabled: group.panels.length < 2 || !this.options.allowDocumentSplitting,
                    action: () => this.splitDocument(active.id, 'bottom'),
                });
            }
            else {
                items.push({
                    label: 'Float Active Panel',
                    icon: 'float',
                    disabled: !this.options.allowFloating || !active.floatable,
                    action: () => this.floatPanel(active.id),
                });
                items.push({
                    label: 'Auto Hide Active Panel',
                    icon: 'unpin',
                    disabled: !this.options.allowAutoHide || !active.autoHideable,
                    action: () => this.unpinPanel(active.id),
                });
            }
            items.push({ separator: true });
        }
        items.push({
            label: isDoc ? 'Close Active Document' : 'Close Active Panel',
            icon: 'close',
            danger: true,
            disabled: !active?.closable,
            action: () => active && this.closePanel(active.id),
        });
        this.contextMenu.show(items, x, y);
    }
    _closeOthers(panel) {
        const group = panel.parentGroup;
        if (!group)
            return;
        for (const other of [...group.panels]) {
            if (other !== panel && other.closable)
                this.closePanel(other.id);
        }
    }
    /* ------------------------------------------------------------------ */
    /* Content lifecycle                                                   */
    /* ------------------------------------------------------------------ */
    /** @internal */
    _mountPanelContent(container, panel) {
        const element = this._resolveContent(panel);
        container.appendChild(element);
        return element;
    }
    _resolveContent(panel) {
        let element = this._contentCache.get(panel.id)?.element ?? null;
        if (element)
            return element;
        // A devinuxPage panel mounts its rendered element straight into the dock.
        if (panel.page) {
            const page = panel.page;
            element =
                typeof page.render === 'function' ? page.render().get(0) : null;
            if (!element)
                element = this._createMissingContent(panel);
            this._contentCache.set(panel.id, { element });
            return element;
        }
        let content = panel.content;
        if (typeof content === 'function')
            content = content(panel);
        if (content == null) {
            element = this._createMissingContent(panel);
        }
        else if (content instanceof DocumentFragment) {
            element = document.createElement('div');
            element.className = 'dock-fragment-content';
            element.appendChild(content);
        }
        else if (typeof content === 'string') {
            element = document.createElement('div');
            element.className = 'dock-text-content';
            element.textContent = content;
        }
        else if (content instanceof HTMLElement) {
            element = content;
        }
        else {
            element = this._createMissingContent(panel);
        }
        this._contentCache.set(panel.id, { element });
        return element;
    }
    _createMissingContent(panel) {
        const wrap = document.createElement('div');
        wrap.className = 'dock-missing-content';
        wrap.appendChild(createIcon(panel.kind === 'document' ? 'document' : 'panel', 32));
        const title = document.createElement('h3');
        title.textContent = panel.title;
        const text = document.createElement('p');
        text.textContent = panel._restoredPlaceholder
            ? 'This panel was restored from a saved layout, but no content is registered for its id. Register content with this id to reconnect it.'
            : 'No content was supplied for this panel.';
        wrap.append(title, text);
        return wrap;
    }
    _releaseContent(panel) {
        const record = this._contentCache.get(panel.id);
        if (!record)
            return;
        try {
            if (typeof panel.onDispose === 'function')
                panel.onDispose(record.element, panel);
        }
        catch {
            /* user disposal errors must not break closing */
        }
        record.element.remove?.();
        this._contentCache.delete(panel.id);
    }
    _refreshTabDirty(panel) {
        const tab = this.renderer.root?.querySelector(`.dock-tab[data-panel-id="${cssEscape(panel.id)}"]`);
        if (!tab)
            return;
        let dirty = tab.querySelector('.dock-tab-dirty');
        if (panel.dirty && !dirty) {
            dirty = document.createElement('span');
            dirty.className = 'dock-tab-dirty';
            dirty.title = 'Unsaved changes';
            dirty.setAttribute('aria-label', 'Unsaved changes');
            tab.querySelector('.dock-tab-title')?.after(dirty);
        }
        else if (!panel.dirty && dirty) {
            dirty.remove();
        }
    }
    /* ------------------------------------------------------------------ */
    /* Restore internals                                                   */
    /* ------------------------------------------------------------------ */
    _restorePanel(descriptor) {
        const existing = this.panels.get(descriptor.id);
        if (existing) {
            existing.applyDescriptor(descriptor);
            return existing;
        }
        const panel = new DockPanel({
            ...descriptor,
            content: () => this._createMissingContent(panel),
        });
        panel._restoredPlaceholder = true;
        this.panels.set(panel.id, panel);
        return panel;
    }
    _addDocumentToLayout(panel, activate = true) {
        const previous = activate ? null : this.getActiveDocument();
        this.layout.dockToRegion(panel, 'center');
        panel.pinned = true;
        panel.setState('docked');
        if (activate) {
            panel.parentGroup?.setActive(panel);
            if (panel.parentGroup)
                this.layout.noteActiveGroup(panel.parentGroup);
        }
        else if (previous && previous !== panel && previous.parentGroup) {
            // Background opens must not steal the active tab or group.
            previous.parentGroup.setActive(previous);
            this.layout.noteActiveGroup(previous.parentGroup);
        }
    }
    _reopenPanel(panel) {
        this.closedPanels.delete(panel.id);
        panel.pinned = true;
        panel.setState('docked');
        const region = panel.kind === 'document'
            ? 'center'
            : SIDES.includes(panel.lastRegion)
                ? panel.lastRegion
                : SIDES.includes(panel.position)
                    ? panel.position
                    : 'right';
        this.layout.dockToRegion(panel, region);
        panel.parentGroup?.setActive(panel);
        if (panel.parentGroup)
            this.layout.noteActiveGroup(panel.parentGroup);
        this._setActivePanel(panel);
        if (panel.kind === 'document')
            this.activeDocumentId = panel.id;
        this._render();
        this.emit('panelDocked', { panel, group: panel.parentGroup, region });
        this.emit('panelActivated', { panel });
        if (panel.kind === 'document')
            this.emit('documentOpened', { document: panel, panel });
        this._emitLayoutChanged();
        return true;
    }
    _removeDockedPanelForAutoHide(panel, side) {
        if (panel.parentGroup)
            this.layout.removePanel(panel);
        panel.setState('autohide');
        panel.pinned = false;
        panel.collapsed = true;
        panel.lastRegion = SIDES.includes(side) ? side : 'right';
        this.autoHide.set(panel.id, { panel, side: SIDES.includes(side) ? side : 'right' });
        this.renderer.renderAutoHideBars();
    }
    _removeFromTransientState(panel) {
        if (panel.floatingEntry) {
            this.floatingManager.remove(panel.floatingEntry);
            this.emit('floatingWindowClosed', { panel });
        }
        if (this.autoHide.has(panel.id)) {
            this.autoHide.delete(panel.id);
            if (this._flyoutOpenId === panel.id)
                this._hideAutoHideFlyout(true);
        }
        this.closedPanels.delete(panel.id);
        this._activeFloatingId = null;
    }
    _toolRegion(region) {
        return SIDES.includes(region) ? region : 'right';
    }
    _setActivePanel(panel) {
        for (const candidate of this.panels.values())
            candidate.setActive(false);
        panel.setActive(true);
        if (panel.kind === 'document')
            this.activeDocumentId = panel.id;
        this._activeFloatingId = null;
    }
    _releaseActiveDockedFlags(panel) {
        panel.setActive(false);
        if (this.activeDocumentId === panel.id)
            this._syncActiveDocument();
    }
    _syncActiveDocument() {
        const docs = this.getDocuments();
        const fallback = this.layout.activeDocumentGroup?.activePanel;
        const next = docs.find((doc) => doc.id === this.activeDocumentId && doc.state === 'docked') ??
            (fallback && docs.includes(fallback) ? fallback : null) ??
            docs[0] ??
            null;
        this.activeDocumentId = next?.id ?? null;
        if (next) {
            next.parentGroup?.setActive(next);
            if (next.parentGroup)
                this.layout.noteActiveGroup(next.parentGroup);
            next.setActive(true);
        }
        return next;
    }
    /* ------------------------------------------------------------------ */
    /* Rendering / global events                                           */
    /* ------------------------------------------------------------------ */
    _render() {
        if (this._destroyed)
            return;
        if (this._batchDepth > 0) {
            this._renderPending = true;
            return;
        }
        this.renderer.render();
        this._renderAutoHideActive();
    }
    _renderAutoHideActive() {
        this.renderer.refreshAutoHideActive();
    }
    _emitLayoutChanged() {
        if (this._batchDepth > 0) {
            this._layoutChangedPending = true;
            return;
        }
        this.events.emit('layoutChanged', { layout: this });
    }
    _bindGlobalEvents() {
        this._onDocumentPointerDown = (event) => {
            if (!this._flyoutOpenId)
                return;
            const flyout = this.autoHideFlyout.element;
            if (!flyout)
                return;
            const target = event.target;
            if (flyout.contains(target))
                return;
            if (target.closest?.('.dock-autohide-tab, .dock-menu, .dock-flyout'))
                return;
            this._hideAutoHideFlyout();
        };
        this._onKeyDown = (event) => {
            if (!this.options.closeOnEscape)
                return;
            if (event.key !== 'Escape')
                return;
            if (this.contextMenu.isOpen)
                return;
            if (this.dragDrop.isDragging)
                return;
            if (this._flyoutOpenId) {
                event.preventDefault();
                this._hideAutoHideFlyout();
            }
        };
        document.addEventListener('pointerdown', this._onDocumentPointerDown, true);
        document.addEventListener('keydown', this._onKeyDown);
        if (typeof ResizeObserver !== 'undefined') {
            this._resizeObserver = new ResizeObserver(() => {
                this.floatingManager?.clampAll();
            });
            this._resizeObserver.observe(this.renderer.workspace);
        }
    }
    _defaultFloatBounds() {
        const rect = this.renderer.getWorkspaceRect();
        const offset = this.floatingManager.entries.size * 26;
        return {
            x: (rect?.left ?? 40) + 90 + offset,
            y: (rect?.top ?? 40) + 70 + offset,
            width: 390,
            height: 290,
        };
    }
    /* ------------------------------------------------------------------ */
    /* Teardown                                                            */
    /* ------------------------------------------------------------------ */
    /** Remove every listener, window, timer and DOM node created by the manager. */
    destroy() {
        if (this._destroyed)
            return;
        this._destroyed = true;
        clearTimeout(this._autoHideOpenTimer);
        clearTimeout(this._autoHideCloseTimer);
        this.contextMenu.destroy();
        this.dragDrop.destroy();
        this.resizeManager.destroy();
        this.floatingManager.destroy();
        this.autoHideFlyout.destroy();
        this.guide.destroy();
        this.themeManager.destroy();
        this._resizeObserver?.disconnect();
        document.removeEventListener('pointerdown', this._onDocumentPointerDown, true);
        document.removeEventListener('keydown', this._onKeyDown);
        for (const panel of this.panels.values())
            this._releaseContent(panel);
        this.renderer.destroy();
        this.events.removeAllListeners();
        this.panels.clear();
        this.autoHide.clear();
        this.closedPanels.clear();
        this._contentCache.clear();
        this.container = null;
    }
}
function cssEscape(value) {
    if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function')
        return CSS.escape(value);
    return String(value).replace(/["\\]/g, '\\$&');
}
//# sourceMappingURL=DockManager.js.map