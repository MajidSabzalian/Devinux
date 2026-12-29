// Devinux UI Toolkit - DockManager Component
import { devinux, d } from '../base/devinux.js';
import { devinuxPage, type PageContent } from './devinuxPage.js';
import { DockManager } from './dock/core/DockManager.js';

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

// ============================================================================
// Types
// ============================================================================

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

// ============================================================================
// Option class
// ============================================================================

export class devinuxDockManagerOption {
  // Panels
  public panels: devinuxDockPanelConfig[] = [];

  // Appearance
  public theme: DevinuxDockTheme = 'light';
  public direction: DevinuxDockDirection = 'auto';
  public rtl: boolean = false;
  public height: string = '34rem';
  public className: string = '';
  public style: Record<string, string> = {};
  public ariaLabel: string = 'Dock manager';

  // Behaviour
  public allowFloating: boolean = true;
  public allowAutoHide: boolean = true;
  public allowNestedDocking: boolean = true;
  public allowDocumentSplitting: boolean = true;
  public autoHideHover: boolean = true;
  public autoHideAutoClose: boolean = false;
  public autoHideHoverDelay: number = 240;
  public autoHideCloseDelay: number = 350;
  public animations: boolean = true;
  public animationDuration: number = 180;
  public flyoutSize: number = 330;
  public flyoutHeight: number = 280;
  public closeOnEscape: boolean = true;

  // Events
  public onBeforeClose?: (info: DevinuxDockCloseInfo) => boolean | void;
  public onPanelActivated?: (info: DevinuxDockPanelInfo) => void;
  public onDocumentActivated?: (info: DevinuxDockPanelInfo) => void;
  public onLayoutChanged?: () => void;
  public onError?: (error: unknown, message: string) => void;
}

// ============================================================================
// Component
// ============================================================================

export class devinuxDockManager extends devinux {
  // Options
  public option: devinuxDockManagerOption = new devinuxDockManagerOption();

  // Elements
  private rootElement: HTMLElement | null = null;

  // Engine
  private manager: DockManager | null = null;
  private initialized: boolean = false;

  // Panels
  private pendingPanels: devinuxDockPanelConfig[] = [];
  private pages: Map<string, devinuxPage> = new Map();
  private ownedPages: Set<devinuxPage> = new Set();

  // Events
  private queuedEvents: Array<[string, DockEventHandler]> = [];

  // Constructor
  public constructor(option?: Partial<devinuxDockManagerOption>) {
    super('dockmanager');

    if (option) {
      Object.assign(this.option, option);
    }
  }

  // Setters & Getters
  public setTheme(theme: DevinuxDockTheme): this {
    this.option.theme = theme;
    this.manager?.setTheme(theme);
    return this;
  }

  public getTheme(): DevinuxDockTheme {
    return this.option.theme;
  }

  public setDirection(direction: DevinuxDockDirection): this {
    this.option.direction = direction;
    this.manager?.setDirection(direction);
    return this;
  }

  public getDirection(): 'ltr' | 'rtl' {
    return this.manager ? this.manager.getDirection() : this.option.rtl ? 'rtl' : 'ltr';
  }

  public setRtl(rtl: boolean): this {
    this.option.rtl = rtl;
    if (this.manager) {
      this.manager.setDirection(rtl ? 'rtl' : 'ltr');
    }
    return this;
  }

  public getRtl(): boolean {
    return this.option.rtl;
  }

  public setPanels(panels: devinuxDockPanelConfig[]): this {
    if (this.initialized) {
      throw new Error('devinuxDockManager: setPanels() must be called before render().');
    }
    this.option.panels = panels.slice();
    this.pendingPanels = panels.slice();
    return this;
  }

  public getPanels(): DevinuxDockPanelInfo[] {
    if (!this.manager) {
      return this.pendingPanels.map(config => this.toPanelInfo(config));
    }
    const infos: DevinuxDockPanelInfo[] = [];
    for (const panel of this.listEnginePanels()) {
      infos.push(this.toPanelInfo(panel));
    }
    return infos;
  }

  public getPage(id: string): devinuxPage | null {
    return this.pages.get(id) ?? null;
  }

  public getPanel(id: string): DevinuxDockPanelInfo | null {
    if (!this.manager) return null;
    const panel = this.manager.getPanel(id);
    if (!panel) return null;
    return this.toPanelInfo(panel);
  }

  public getContainer(): HTMLElement | null {
    return this.rootElement;
  }

  // Public methods
  public addPanel(config: devinuxDockPanelConfig): this {
    const resolved = this.normalisePanel(config, false);

    if (!this.manager) {
      this.pendingPanels.push(resolved);
      this.option.panels.push(resolved);
      return this;
    }

    this.registerPanel(resolved);
    return this;
  }

  public addPanels(configs: devinuxDockPanelConfig[]): this {
    configs.forEach(config => this.addPanel(config));
    return this;
  }

  public openDocument(config: devinuxDockPanelConfig | devinuxPage): devinuxPage {
    let resolved: devinuxDockPanelConfig;

    if (config instanceof devinuxPage) {
      resolved = this.normalisePanel({
        id: config.id,
        page: config,
        kind: 'document',
        position: 'center'
      }, false);
    } else {
      resolved = this.normalisePanel(
        { kind: 'document', position: 'center', ...config },
        false
      );
    }

    if (!this.manager) {
      this.pendingPanels.push(resolved);
      this.option.panels.push(resolved);
      return resolved.page;
    }

    const isRegistered = this.pages.has(resolved.id);
    if (isRegistered) {
      this.manager.openDocument(resolved);
      return resolved.page;
    }

    this.registerPanel(resolved);
    this.triggerDocumentOpened(resolved);
    return resolved.page;
  }

  public closePanel(id: string, options?: { force?: boolean }): boolean {
    if (!this.manager) return false;
    return this.manager.closePanel(id, options) === true;
  }

  public showPanel(id: string): boolean {
    if (!this.manager) return false;
    return this.manager.showPanel(id) === true;
  }

  public hidePanel(id: string): boolean {
    if (!this.manager) return false;
    return this.manager.hidePanel(id) === true;
  }

  public activatePanel(id: string): boolean {
    if (!this.manager) return false;
    return this.manager.activatePanel(id) === true;
  }

  public dockPanel(
    id: string,
    target: string = 'right',
    position: 'left' | 'right' | 'top' | 'bottom' | 'center' = 'center'
  ): boolean {
    if (!this.manager) return false;
    return this.manager.dockPanel(id, target, position) === true;
  }

  public floatPanel(id: string, bounds?: { x: number; y: number; width: number; height: number }): boolean {
    if (!this.manager) return false;
    return (this.manager as any).floatPanel(id, bounds ?? null) === true;
  }

  public pinPanel(id: string): boolean {
    if (!this.manager) return false;
    return this.manager.pinPanel(id) === true;
  }

  public unpinPanel(id: string): boolean {
    if (!this.manager) return false;
    return this.manager.unpinPanel(id) === true;
  }

  public expandPanel(id: string): boolean {
    if (!this.manager) return false;
    return this.manager.expandPanel(id) === true;
  }

  public collapsePanel(id: string): boolean {
    if (!this.manager) return false;
    return this.manager.collapsePanel(id) === true;
  }

  public splitDocument(id: string, side: 'left' | 'right' | 'top' | 'bottom' = 'right'): boolean {
    if (!this.manager) return false;
    return this.manager.splitDocument(id, side) === true;
  }

  public setDocumentDirty(id: string, dirty: boolean): boolean {
    if (!this.manager) return false;
    return this.manager.setDocumentDirty(id, dirty) === true;
  }

  public getDocuments(): devinuxPage[] {
    if (!this.manager) return [];
    const docs = this.manager.getDocuments() as unknown[];
    return docs.map((document: any) => document?.page).filter(Boolean) as devinuxPage[];
  }

  public getActiveDocument(): devinuxPage | null {
    if (!this.manager) return null;
    const document = this.manager.getActiveDocument();
    return document?.page ?? null;
  }

  public saveLayout(): string {
    if (!this.manager) return '';
    return this.manager.saveLayout();
  }

  public getLayout(): unknown {
    if (!this.manager) return null;
    return this.manager.getLayout();
  }

  public restoreLayout(value: unknown): boolean {
    if (!this.manager) return false;
    return this.manager.restoreLayout(value) === true;
  }

  public resetLayout(): this {
    this.manager?.resetLayout();
    return this;
  }

  public refresh(): this {
    this.manager?._render();
    return this;
  }

  // Events
  /**
   * Subscribe to a Dock event.
   *
   * `on(event, handler)` listens to a Dock event (single payload object). The
   * inherited jQuery-style `d.on` signatures — `on(event, selector, handler)`
   * and `on({ event: handler })` — bind DOM listeners on the rendered root.
   */
  public on(event: string, handler: DockEventHandler): this;
  public on(event: string, selector: string, handler: EventListener): this;
  public on(events: Record<string, EventListener>): this;
  public on(
    eventOrMap: string | Record<string, EventListener>,
    selectorOrHandler?: string | DockEventHandler,
    maybeHandler?: EventListener
  ): this {
    if (typeof eventOrMap === 'string' && typeof selectorOrHandler === 'function') {
      if (this.manager) {
        this.manager.on(eventOrMap, selectorOrHandler);
      } else {
        this.queuedEvents.push([eventOrMap, selectorOrHandler]);
      }
      return this;
    }

    super.on(eventOrMap as any, selectorOrHandler as any, maybeHandler as any);
    return this;
  }

  public once(event: string, handler: DockEventHandler): this {
    const wrapped: DockEventHandler = (payload: any) => {
      handler(payload);
      this.off(event, wrapped as DockEventHandler);
    };
    if (this.manager) {
      this.manager.once(event, handler);
    } else {
      this.queuedEvents.push([event, wrapped]);
    }
    return this;
  }

  /**
   * Unsubscribe from Dock events; the inherited `d.off` signatures still clear
   * DOM listeners registered on the rendered root.
   */
  public off(): this;
  public off(event: string): this;
  public off(event: string, handler: DockEventHandler): this;
  public off(events: string, selector: string, handler?: EventListener): this;
  public off(
    events?: string,
    selectorOrHandler?: string | DockEventHandler,
    maybeHandler?: EventListener
  ): this {
    if (!events) {
      super.off();
      return this;
    }

    if (typeof selectorOrHandler === 'string') {
      super.off(events, selectorOrHandler, maybeHandler as any);
      return this;
    }

    if (this.manager) {
      if (selectorOrHandler) {
        this.manager.off(events, selectorOrHandler);
      } else {
        (this.manager as any).off(events);
      }
    } else {
      this.queuedEvents = this.queuedEvents.filter(
        ([name, queued]) => name !== events && queued !== selectorOrHandler
      );
    }
    return this;
  }

  // Render
  public render(): d {
    if (this.rootElement && this.manager) {
      return new d(this.rootElement);
    }

    const root = document.createElement('div');
    root.id = this.id;
    root.className = this.buildRootClasses();
    root.dataset.type = this.classid;
    root.setAttribute('aria-label', this.option.ariaLabel);
    root.style.height = this.option.height;

    this.rootElement = root;
    this.$element = new d(root);
    this.applyStyles(root, this.option.style);

    this.manager = new DockManager({
      container: root,
      theme: this.option.theme,
      direction: this.option.rtl ? 'rtl' : this.option.direction,
      allowFloating: this.option.allowFloating,
      allowAutoHide: this.option.allowAutoHide,
      allowNestedDocking: this.option.allowNestedDocking,
      allowDocumentSplitting: this.option.allowDocumentSplitting,
      autoHideHover: this.option.autoHideHover,
      autoHideAutoClose: this.option.autoHideAutoClose,
      autoHideHoverDelay: this.option.autoHideHoverDelay,
      autoHideCloseDelay: this.option.autoHideCloseDelay,
      animations: this.option.animations,
      animationDuration: this.option.animationDuration,
      flyoutSize: this.option.flyoutSize,
      flyoutHeight: this.option.flyoutHeight,
      closeOnEscape: this.option.closeOnEscape,
      onBeforeClose: (panel: any) => this.handleBeforeClose(panel)
    });

    this.wireOptionsEvents();
    this.replayQueuedEvents();
    this.initialized = true;

    this.initialize();
    this.addPanels(this.option.panels);

    return this.$element;
  }

  // Sample
  public sample(): d {
    const explorerContent = document.createElement('div');
    explorerContent.style.padding = '1rem';
    explorerContent.textContent = 'Solution Explorer - folders, files and symbols.';

    const propertiesContent = document.createElement('div');
    propertiesContent.style.padding = '1rem';
    propertiesContent.textContent = 'Properties of the active selection.';

    const outputNode = document.createElement('div');
    outputNode.style.padding = '1rem';
    outputNode.textContent = 'Build started... Build succeeded.';

    const readmeNode = document.createElement('div');
    readmeNode.style.padding = '1.2rem';
    readmeNode.textContent =
      'README.md - Devinux UI Toolkit. Drag the tabs or split this document to explore the dock.';

    const explorer = new devinuxPage({ title: 'Solution Explorer', icon: 'folder', content: explorerContent });
    const properties = new devinuxPage({ title: 'Properties', icon: 'sliders', content: propertiesContent });
    const output = new devinuxPage({ title: 'Output', icon: 'terminal', content: outputNode });
    const readme = new devinuxPage({ title: 'README.md', icon: 'file-code', content: readmeNode });

    return new devinuxDockManager({
      height: '32rem',
      panels: [
        { id: 'explorer', page: explorer, position: 'left', active: true },
        { id: 'properties', page: properties, position: 'right' },
        { id: 'output', page: output, position: 'bottom' },
        { id: 'readme', page: readme, kind: 'document' }
      ]
    }).render();
  }

  // Protected methods
  protected bindEvents(): void {
    // The engine manages its own listeners inside the dock root.
  }

  public destroy(): void {
    this.manager?.destroy();
    this.manager = null;
    this.initialized = false;

    for (const page of this.ownedPages) {
      page.destroy();
    }
    this.ownedPages.clear();
    this.pages.clear();
    this.pendingPanels = [];
    this.queuedEvents = [];
    this.rootElement = null;

    super.destroy();
  }

  // Private methods
  private buildRootClasses(): string {
    return ['devinux-dockmanager', this.option.className || ''].filter(Boolean).join(' ');
  }

  private normalisePanel(config: devinuxDockPanelConfig, owned: boolean): devinuxDockPanelConfig {
    if (!config || typeof config.id !== 'string' || !config.id) {
      throw new TypeError('devinuxDockManager: every panel needs a non-empty id.');
    }

    let page = config.page;

    if (page instanceof devinuxPage) {
      if (!config.title && page.getTitle()) config.title = page.getTitle();
      if (!config.icon && page.getIcon()) config.icon = page.getIcon();
    } else if (config.content !== undefined) {
      page = new devinuxPage({
        title: config.title || config.id,
        icon: config.icon || '',
        content: config.content,
        width: '100%',
        height: '100%'
      });
      this.ownedPages.add(page);
    } else {
      throw new TypeError(
        'devinuxDockManager: every panel must provide a devinuxPage instance (config.page).'
      );
    }

    return { ...config, page: page as devinuxPage };
  }

  private registerPanel(config: devinuxDockPanelConfig): void {
    const page = config.page;
    this.pages.set(config.id, page);

    if (this.manager) {
      this.manager.registerPanel({
        id: config.id,
        title: config.title,
        icon: config.icon,
        tooltip: config.tooltip,
        kind: config.kind,
        position: config.position,
        floating: config.floating,
        pinned: config.pinned,
        closable: config.closable,
        floatable: config.floatable,
        autoHideable: config.autoHideable,
        allowedPositions: config.allowedPositions,
        size: config.size,
        minWidth: config.minWidth,
        minHeight: config.minHeight,
        dirty: config.dirty,
        active: config.active,
        page
      });
    }
  }

  private toPanelInfo(panel: any): DevinuxDockPanelInfo {
    return {
      id: panel?.id ?? '',
      title: panel?.title ?? '',
      icon: panel?.icon ?? '',
      kind: panel?.kind === 'document' ? 'document' : 'tool',
      position: panel?.position ?? 'right',
      page: panel?.page ?? this.pages.get(panel?.id) ?? (null as unknown as devinuxPage)
    };
  }

  private listEnginePanels(): any[] {
    const engine = this.manager as any;
    if (!engine || !engine.panels || typeof engine.panels.values !== 'function') return [];
    return [...engine.panels.values()];
  }

  private handleBeforeClose(panel: any): boolean | void {
    return this.option.onBeforeClose?.({
      id: panel?.id ?? '',
      title: panel?.title ?? '',
      kind: panel?.kind === 'document' ? 'document' : 'tool',
      position: panel?.position ?? ''
    });
  }

  private wireOptionsEvents(): void {
    if (!this.manager) return;

    this.manager.on('panelActivated', (payload: any) => {
      const info = this.toPanelInfo(payload?.panel);
      this.option.onPanelActivated?.(info);
    });
    this.manager.on('documentActivated', (payload: any) => {
      const info = this.toPanelInfo(payload?.document ?? payload?.panel);
      this.option.onDocumentActivated?.(info);
    });
    this.manager.on('layoutChanged', () => {
      this.option.onLayoutChanged?.();
    });
    this.manager.on('error', (payload: any) => {
      this.option.onError?.(payload?.error, payload?.message ?? '');
    });
  }

  private replayQueuedEvents(): void {
    if (!this.manager) return;
    const queued = this.queuedEvents;
    this.queuedEvents = [];
    queued.forEach(([event, handler]) => this.manager!.on(event, handler));
  }

  private triggerDocumentOpened(config: devinuxDockPanelConfig): void {
    this.option.onDocumentActivated?.({
      id: config.id,
      title: config.title || '',
      icon: config.icon || '',
      kind: 'document',
      position: 'center',
      page: config.page
    });
  }

  // Static factory methods
  public static create(option?: Partial<devinuxDockManagerOption>): devinuxDockManager {
    return new devinuxDockManager(option);
  }

  public static rtl(option?: Partial<devinuxDockManagerOption>): devinuxDockManager {
    return new devinuxDockManager({ ...option, rtl: true });
  }
}