import { DockPanel } from './DockPanel.js';
/**
 * The public entry point for the docking framework.
 *
 * @example
 * const dock = new DockManager({ container: '#workspace', theme: 'dark' });
 * dock.registerPanel({ id: 'explorer', title: 'Solution Explorer', icon: 'folder', position: 'left', content: el });
 * dock.openDocument({ id: 'readme', title: 'README.md', content: docEl });
 */
export declare class DockManager {
    constructor(options?: {});
    /** Subscribe to a docking event. Returns an unsubscribe function. */
    on(eventName: any, handler: any): any;
    /** Subscribe once. */
    once(eventName: any, handler: any): any;
    /** Unsubscribe. */
    off(eventName: any, handler: any): void;
    /** @internal */
    emit(eventName: any, payload: any): void;
    /**
     * Register and display a tool panel.
     * @param {object} config panel descriptor; see DockPanel.
     * @returns {DockPanel}
     */
    registerPanel(config: any): DockPanel;
    /** Remove a panel permanently and release its content. */
    unregisterPanel(id: any): boolean;
    /** Get a registered panel by id (including closed panels). */
    getPanel(id: any): any;
    /**
     * Close a panel. It remains registered and can be reopened with showPanel().
     * @param {string} id
     * @param {{force?: boolean}} [options]
     */
    closePanel(id: any, { force }?: {
        force?: boolean | undefined;
    }): boolean;
    /** Show a closed panel, reveal an auto-hidden one, or activate a docked one. */
    showPanel(id: any): boolean;
    /**
     * Hide a panel. Tool windows collapse to their auto-hide rail; documents are
     * closed (and can be reopened by id).
     */
    hidePanel(id: any): boolean;
    /** Activate a panel and make it visible. */
    activatePanel(id: any): boolean;
    /**
     * Dock a panel to a region or next to another panel.
     * @param {string} id
     * @param {string} target region name or a panel id
     * @param {'left'|'right'|'top'|'bottom'|'center'} [position]
     */
    dockPanel(id: any, target?: string, position?: string): boolean;
    /** Float a tool panel as an independent window. */
    floatPanel(id: any, bounds?: null): boolean;
    /** Pin a panel back into its last docked region. */
    pinPanel(id: any): boolean;
    /** Unpin a tool panel and collapse it to the corresponding edge rail. */
    unpinPanel(id: any): boolean;
    /** Temporarily open an auto-hidden panel. */
    expandPanel(id: any): boolean;
    /** Collapse the auto-hide flyout for a panel. */
    collapsePanel(id: any): boolean;
    /** Mark a document dirty or clean without re-rendering its content. */
    setDocumentDirty(id: any, dirty: any): boolean;
    /** Split a document group, moving the active document into a new group. */
    splitDocument(id: any, side?: string): boolean;
    /** Open a document in the center workspace. */
    openDocument(config: any): any;
    /** Close a document. */
    closeDocument(id: any, options: any): boolean;
    /** Activate a document by id. */
    activateDocument(id: any): boolean;
    /** All open document panels, in tab order. */
    getDocuments(): any;
    /** The active document panel or null. */
    getActiveDocument(): any;
    /** Set "light", "dark" or "auto". */
    setTheme(theme: any): void;
    getTheme(): any;
    /** Return "ltr" or "rtl" for the resolved layout direction. */
    getDirection(): any;
    /**
     * Set the layout direction: "ltr", "rtl" or "auto".
     * "auto" follows the computed direction of the container.
     */
    setDirection(direction?: string): string;
    /** Return the complete, content-free layout as a plain object. */
    getLayout(): any;
    /** Return the layout as a JSON string. */
    saveLayout(): string;
    /** Restore a layout object or JSON string. Invalid input leaves the current layout untouched. */
    restoreLayout(value: any): boolean;
    /** Alias for restoreLayout. */
    setLayout(layout: any): boolean;
    /** Rebuild a sensible default arrangement from each panel's home position. */
    resetLayout(): void;
    /** Run multiple registrations/operations with a single render. */
    batch(callback: any): any;
    /** @internal */
    _beginItemDrag(event: any, panel: any, group: any, tabEl: any): void;
    /** @internal */
    _isCompatible(panel: any, group: any): any;
    /**
     * Convert a visual left/right target (from pointer hit-testing) to the
     * logical side used by the layout tree. In RTL the first tree child is
     * rendered on the right, so visual and logical horizontal sides are swapped.
     * @internal
     */
    _logicalSide(side: any): any;
    /** Convert a logical left/right side to the side shown on screen. @internal */
    _visualSide(side: any): any;
    /** @internal Apply a completed drag/drop target. */
    _applyDrop(panel: any, target: any, { sourceGroup }?: {
        sourceGroup?: null | undefined;
    }): boolean;
    /** @internal Dock a floating entry back into the main container. */
    _dockFloatingEntry(entry: any, target?: null): boolean;
    /** @internal */
    _onFloatingMoved(): void;
    /** @internal */
    _setActiveFloating(panel: any): void;
    /** @internal */
    _commitSplitSizes(split: any, sizes: any): void;
    /** @internal */
    _equalizeSplit(split: any): void;
    /** @internal */
    _onDragStarted(panel: any): void;
    /** @internal */
    _onDragEnded(): void;
    /** @internal */
    _getAutoHideEntries(): any[];
    /** @internal */
    _isAutoHideOpen(panelId: any): boolean;
    /** @internal */
    _toggleAutoHidePanel(panelId: any): void;
    /** @internal */
    _openAutoHideFlyout(panelId: any, { activate }?: {
        activate?: boolean | undefined;
    }): boolean;
    /** @internal */
    _hideAutoHideFlyout(immediate?: boolean): void;
    /** @internal */
    _onAutoHideFlyoutOpened(panel: any): void;
    /** @internal */
    _onAutoHideFlyoutClosed(panel: any): void;
    /** @internal */
    _scheduleAutoHideOpen(panelId: any): void;
    /** @internal */
    _cancelAutoHideOpen(): void;
    /** @internal */
    _scheduleAutoHideClose(): void;
    /** @internal */
    _cancelAutoHideClose(): void;
    /** @internal */
    _showPanelMenu(panel: any, x: any, y: any): void;
    /** @internal */
    _showGroupMenu(group: any, x: any, y: any): void;
    _closeOthers(panel: any): void;
    /** @internal */
    _mountPanelContent(container: any, panel: any): any;
    _resolveContent(panel: any): any;
    _createMissingContent(panel: any): HTMLDivElement;
    _releaseContent(panel: any): void;
    _refreshTabDirty(panel: any): void;
    _restorePanel(descriptor: any): any;
    _addDocumentToLayout(panel: any, activate?: boolean): void;
    _reopenPanel(panel: any): boolean;
    _removeDockedPanelForAutoHide(panel: any, side: any): void;
    _removeFromTransientState(panel: any): void;
    _toolRegion(region: any): any;
    _setActivePanel(panel: any): void;
    _releaseActiveDockedFlags(panel: any): void;
    _syncActiveDocument(): any;
    _render(): void;
    _renderAutoHideActive(): void;
    _emitLayoutChanged(): void;
    _bindGlobalEvents(): void;
    _defaultFloatBounds(): {
        x: any;
        y: any;
        width: number;
        height: number;
    };
    /** Remove every listener, window, timer and DOM node created by the manager. */
    destroy(): void;
}
