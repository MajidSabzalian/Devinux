import { devinux, d } from '../base/devinux.js';
import { devinuxPage, type PageContent } from './devinuxPage.js';
/**
 * DEVINUX COMPONENT INSTRUCTIONS
 *
 * Latest Changes:
 * - Added the DockManager component (devinuxDockManager) around the Dock docking
 *   framework: dockable tool panels on any edge, tabbed document workspace in
 *   the center, splitter resizing, drag & drop docking with overlay guides,
 *   floating windows, auto-hide rails and layout persistence.
 * - Every panel introduced to the dock must be a devinuxPage instance; the dock
 *   renders the page element as the panel body and reads the tab title/icon
 *   from the page when no explicit values are given.
 * - Added RTL and LTR direction handling, light/dark/auto themes and the
 *   toolkit option-class / member-order conventions.
 *
 * Requirements:
 * - Keep devinuxDockManagerOption defaults so the component works without options.
 * - Panels must always be devinuxPage instances; raw content is wrapped into a
 *   portal devinuxPage automatically so the invariant never breaks.
 * - The class controls the DockManager engine internally; only the documented
 *   public API is exposed and all internal helpers stay private.
 * - Keep the class member order of the toolkit (options, constructor,
 *   setters/getters, public methods, render, sample, private helpers, statics).
 */
export type DevinuxDockTheme = 'light' | 'dark' | 'auto';
export type DevinuxDockDirection = 'ltr' | 'rtl' | 'auto';
export type DevinuxDockPosition = 'top' | 'left' | 'right' | 'bottom' | 'center';
export interface devinuxDockPanelConfig {
    /** Stable id used by the layout, persistence and the public API. */
    id: string;
    /** The panel body. Every panel must carry a devinuxPage instance. */
    page: devinuxPage;
    /** Raw content fallback; wrapped into a portal devinuxPage automatically. */
    content?: PageContent;
    /** Tab title; falls back to the page title. */
    title?: string;
    /** Tab icon; falls back to the page icon. */
    icon?: string;
    /** Tooltip shown on the tab. */
    tooltip?: string;
    /** Defaults to 'tool'; documents are hosted in the center workspace. */
    kind?: 'tool' | 'document';
    /** Home position for tool panels. Defaults to 'right'. */
    position?: DevinuxDockPosition;
    /** Shows the panel/dock as an independent floating window right away. */
    floating?: boolean;
    /** Activate this panel when the dock is created. */
    active?: boolean;
    /** Whether the panel is pinned (default true). */
    pinned?: boolean;
    /** Whether the tab shows a close button (default true). */
    closable?: boolean;
    /** Whether a tool panel can float (default true). */
    floatable?: boolean;
    /** Whether a tool panel can collapse to an auto-hide rail (default true). */
    autoHideable?: boolean;
    /** Restrict the edges this panel may be docked to. */
    allowedPositions?: string[];
    /** Preferred size when first docked (pixels). */
    size?: number;
    /** Minimum docked size (pixels). */
    minWidth?: number;
    /** Minimum docked height (pixels). */
    minHeight?: number;
    /** Marks an unsaved document. */
    dirty?: boolean;
}
export interface DevinuxDockCloseInfo {
    id: string;
    title: string;
    kind: 'tool' | 'document';
    position: string;
}
export interface DevinuxDockPanelInfo {
    id: string;
    title: string;
    icon: string;
    kind: 'tool' | 'document';
    position: string;
    page: devinuxPage;
}
type DockEventHandler = (payload: any) => void;
export declare class devinuxDockManagerOption {
    panels: devinuxDockPanelConfig[];
    theme: DevinuxDockTheme;
    direction: DevinuxDockDirection;
    rtl: boolean;
    height: string;
    className: string;
    style: Record<string, string>;
    ariaLabel: string;
    allowFloating: boolean;
    allowAutoHide: boolean;
    allowNestedDocking: boolean;
    allowDocumentSplitting: boolean;
    autoHideHover: boolean;
    autoHideAutoClose: boolean;
    autoHideHoverDelay: number;
    autoHideCloseDelay: number;
    animations: boolean;
    animationDuration: number;
    flyoutSize: number;
    flyoutHeight: number;
    closeOnEscape: boolean;
    onBeforeClose?: (info: DevinuxDockCloseInfo) => boolean | void;
    onPanelActivated?: (info: DevinuxDockPanelInfo) => void;
    onDocumentActivated?: (info: DevinuxDockPanelInfo) => void;
    onLayoutChanged?: () => void;
    onError?: (error: unknown, message: string) => void;
}
export declare class devinuxDockManager extends devinux {
    option: devinuxDockManagerOption;
    private rootElement;
    private manager;
    private initialized;
    private pendingPanels;
    private pages;
    private ownedPages;
    private queuedEvents;
    constructor(option?: Partial<devinuxDockManagerOption>);
    setTheme(theme: DevinuxDockTheme): this;
    getTheme(): DevinuxDockTheme;
    setDirection(direction: DevinuxDockDirection): this;
    getDirection(): 'ltr' | 'rtl';
    setRtl(rtl: boolean): this;
    getRtl(): boolean;
    setPanels(panels: devinuxDockPanelConfig[]): this;
    getPanels(): DevinuxDockPanelInfo[];
    getPage(id: string): devinuxPage | null;
    getPanel(id: string): DevinuxDockPanelInfo | null;
    getContainer(): HTMLElement | null;
    addPanel(config: devinuxDockPanelConfig): this;
    addPanels(configs: devinuxDockPanelConfig[]): this;
    openDocument(config: devinuxDockPanelConfig | devinuxPage): devinuxPage;
    closePanel(id: string, options?: {
        force?: boolean;
    }): boolean;
    showPanel(id: string): boolean;
    hidePanel(id: string): boolean;
    activatePanel(id: string): boolean;
    dockPanel(id: string, target?: string, position?: 'left' | 'right' | 'top' | 'bottom' | 'center'): boolean;
    floatPanel(id: string, bounds?: {
        x: number;
        y: number;
        width: number;
        height: number;
    }): boolean;
    pinPanel(id: string): boolean;
    unpinPanel(id: string): boolean;
    expandPanel(id: string): boolean;
    collapsePanel(id: string): boolean;
    splitDocument(id: string, side?: 'left' | 'right' | 'top' | 'bottom'): boolean;
    setDocumentDirty(id: string, dirty: boolean): boolean;
    getDocuments(): devinuxPage[];
    getActiveDocument(): devinuxPage | null;
    saveLayout(): string;
    getLayout(): unknown;
    restoreLayout(value: unknown): boolean;
    resetLayout(): this;
    refresh(): this;
    /**
     * Subscribe to a Dock event.
     *
     * `on(event, handler)` listens to a Dock event (single payload object). The
     * inherited jQuery-style `d.on` signatures — `on(event, selector, handler)`
     * and `on({ event: handler })` — bind DOM listeners on the rendered root.
     */
    on(event: string, handler: DockEventHandler): this;
    on(event: string, selector: string, handler: EventListener): this;
    on(events: Record<string, EventListener>): this;
    once(event: string, handler: DockEventHandler): this;
    /**
     * Unsubscribe from Dock events; the inherited `d.off` signatures still clear
     * DOM listeners registered on the rendered root.
     */
    off(): this;
    off(event: string): this;
    off(event: string, handler: DockEventHandler): this;
    off(events: string, selector: string, handler?: EventListener): this;
    render(): d;
    sample(): d;
    protected bindEvents(): void;
    destroy(): void;
    private buildRootClasses;
    private normalisePanel;
    private registerPanel;
    private toPanelInfo;
    private listEnginePanels;
    private handleBeforeClose;
    private wireOptionsEvents;
    private replayQueuedEvents;
    private triggerDocumentOpened;
    static create(option?: Partial<devinuxDockManagerOption>): devinuxDockManager;
    static rtl(option?: Partial<devinuxDockManagerOption>): devinuxDockManager;
}
export {};
