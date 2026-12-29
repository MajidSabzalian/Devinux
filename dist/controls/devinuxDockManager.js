// Devinux UI Toolkit - DockManager Component
import { devinux, d } from '../base/devinux.js';
import { devinuxPage } from './devinuxPage.js';
import { DockManager } from './dock/core/DockManager.js';
// ============================================================================
// Option class
// ============================================================================
export class devinuxDockManagerOption {
    // Panels
    panels = [];
    // Appearance
    theme = 'light';
    direction = 'auto';
    rtl = false;
    height = '34rem';
    className = '';
    style = {};
    ariaLabel = 'Dock manager';
    // Behaviour
    allowFloating = true;
    allowAutoHide = true;
    allowNestedDocking = true;
    allowDocumentSplitting = true;
    autoHideHover = true;
    autoHideAutoClose = false;
    autoHideHoverDelay = 240;
    autoHideCloseDelay = 350;
    animations = true;
    animationDuration = 180;
    flyoutSize = 330;
    flyoutHeight = 280;
    closeOnEscape = true;
    // Events
    onBeforeClose;
    onPanelActivated;
    onDocumentActivated;
    onLayoutChanged;
    onError;
}
// ============================================================================
// Component
// ============================================================================
export class devinuxDockManager extends devinux {
    // Options
    option = new devinuxDockManagerOption();
    // Elements
    rootElement = null;
    // Engine
    manager = null;
    initialized = false;
    // Panels
    pendingPanels = [];
    pages = new Map();
    ownedPages = new Set();
    // Events
    queuedEvents = [];
    // Constructor
    constructor(option) {
        super('dockmanager');
        if (option) {
            Object.assign(this.option, option);
        }
    }
    // Setters & Getters
    setTheme(theme) {
        this.option.theme = theme;
        this.manager?.setTheme(theme);
        return this;
    }
    getTheme() {
        return this.option.theme;
    }
    setDirection(direction) {
        this.option.direction = direction;
        this.manager?.setDirection(direction);
        return this;
    }
    getDirection() {
        return this.manager ? this.manager.getDirection() : this.option.rtl ? 'rtl' : 'ltr';
    }
    setRtl(rtl) {
        this.option.rtl = rtl;
        if (this.manager) {
            this.manager.setDirection(rtl ? 'rtl' : 'ltr');
        }
        return this;
    }
    getRtl() {
        return this.option.rtl;
    }
    setPanels(panels) {
        if (this.initialized) {
            throw new Error('devinuxDockManager: setPanels() must be called before render().');
        }
        this.option.panels = panels.slice();
        this.pendingPanels = panels.slice();
        return this;
    }
    getPanels() {
        if (!this.manager) {
            return this.pendingPanels.map(config => this.toPanelInfo(config));
        }
        const infos = [];
        for (const panel of this.listEnginePanels()) {
            infos.push(this.toPanelInfo(panel));
        }
        return infos;
    }
    getPage(id) {
        return this.pages.get(id) ?? null;
    }
    getPanel(id) {
        if (!this.manager)
            return null;
        const panel = this.manager.getPanel(id);
        if (!panel)
            return null;
        return this.toPanelInfo(panel);
    }
    getContainer() {
        return this.rootElement;
    }
    // Public methods
    addPanel(config) {
        const resolved = this.normalisePanel(config, false);
        if (!this.manager) {
            this.pendingPanels.push(resolved);
            this.option.panels.push(resolved);
            return this;
        }
        this.registerPanel(resolved);
        return this;
    }
    addPanels(configs) {
        configs.forEach(config => this.addPanel(config));
        return this;
    }
    openDocument(config) {
        let resolved;
        if (config instanceof devinuxPage) {
            resolved = this.normalisePanel({
                id: config.id,
                page: config,
                kind: 'document',
                position: 'center'
            }, false);
        }
        else {
            resolved = this.normalisePanel({ kind: 'document', position: 'center', ...config }, false);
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
    closePanel(id, options) {
        if (!this.manager)
            return false;
        return this.manager.closePanel(id, options) === true;
    }
    showPanel(id) {
        if (!this.manager)
            return false;
        return this.manager.showPanel(id) === true;
    }
    hidePanel(id) {
        if (!this.manager)
            return false;
        return this.manager.hidePanel(id) === true;
    }
    activatePanel(id) {
        if (!this.manager)
            return false;
        return this.manager.activatePanel(id) === true;
    }
    dockPanel(id, target = 'right', position = 'center') {
        if (!this.manager)
            return false;
        return this.manager.dockPanel(id, target, position) === true;
    }
    floatPanel(id, bounds) {
        if (!this.manager)
            return false;
        return this.manager.floatPanel(id, bounds ?? null) === true;
    }
    pinPanel(id) {
        if (!this.manager)
            return false;
        return this.manager.pinPanel(id) === true;
    }
    unpinPanel(id) {
        if (!this.manager)
            return false;
        return this.manager.unpinPanel(id) === true;
    }
    expandPanel(id) {
        if (!this.manager)
            return false;
        return this.manager.expandPanel(id) === true;
    }
    collapsePanel(id) {
        if (!this.manager)
            return false;
        return this.manager.collapsePanel(id) === true;
    }
    splitDocument(id, side = 'right') {
        if (!this.manager)
            return false;
        return this.manager.splitDocument(id, side) === true;
    }
    setDocumentDirty(id, dirty) {
        if (!this.manager)
            return false;
        return this.manager.setDocumentDirty(id, dirty) === true;
    }
    getDocuments() {
        if (!this.manager)
            return [];
        const docs = this.manager.getDocuments();
        return docs.map((document) => document?.page).filter(Boolean);
    }
    getActiveDocument() {
        if (!this.manager)
            return null;
        const document = this.manager.getActiveDocument();
        return document?.page ?? null;
    }
    saveLayout() {
        if (!this.manager)
            return '';
        return this.manager.saveLayout();
    }
    getLayout() {
        if (!this.manager)
            return null;
        return this.manager.getLayout();
    }
    restoreLayout(value) {
        if (!this.manager)
            return false;
        return this.manager.restoreLayout(value) === true;
    }
    resetLayout() {
        this.manager?.resetLayout();
        return this;
    }
    refresh() {
        this.manager?._render();
        return this;
    }
    on(eventOrMap, selectorOrHandler, maybeHandler) {
        if (typeof eventOrMap === 'string' && typeof selectorOrHandler === 'function') {
            if (this.manager) {
                this.manager.on(eventOrMap, selectorOrHandler);
            }
            else {
                this.queuedEvents.push([eventOrMap, selectorOrHandler]);
            }
            return this;
        }
        super.on(eventOrMap, selectorOrHandler, maybeHandler);
        return this;
    }
    once(event, handler) {
        const wrapped = (payload) => {
            handler(payload);
            this.off(event, wrapped);
        };
        if (this.manager) {
            this.manager.once(event, handler);
        }
        else {
            this.queuedEvents.push([event, wrapped]);
        }
        return this;
    }
    off(events, selectorOrHandler, maybeHandler) {
        if (!events) {
            super.off();
            return this;
        }
        if (typeof selectorOrHandler === 'string') {
            super.off(events, selectorOrHandler, maybeHandler);
            return this;
        }
        if (this.manager) {
            if (selectorOrHandler) {
                this.manager.off(events, selectorOrHandler);
            }
            else {
                this.manager.off(events);
            }
        }
        else {
            this.queuedEvents = this.queuedEvents.filter(([name, queued]) => name !== events && queued !== selectorOrHandler);
        }
        return this;
    }
    // Render
    render() {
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
            onBeforeClose: (panel) => this.handleBeforeClose(panel)
        });
        this.wireOptionsEvents();
        this.replayQueuedEvents();
        this.initialized = true;
        this.initialize();
        this.addPanels(this.option.panels);
        return this.$element;
    }
    // Sample
    sample() {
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
    bindEvents() {
        // The engine manages its own listeners inside the dock root.
    }
    destroy() {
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
    buildRootClasses() {
        return ['devinux-dockmanager', this.option.className || ''].filter(Boolean).join(' ');
    }
    normalisePanel(config, owned) {
        if (!config || typeof config.id !== 'string' || !config.id) {
            throw new TypeError('devinuxDockManager: every panel needs a non-empty id.');
        }
        let page = config.page;
        if (page instanceof devinuxPage) {
            if (!config.title && page.getTitle())
                config.title = page.getTitle();
            if (!config.icon && page.getIcon())
                config.icon = page.getIcon();
        }
        else if (config.content !== undefined) {
            page = new devinuxPage({
                title: config.title || config.id,
                icon: config.icon || '',
                content: config.content,
                width: '100%',
                height: '100%'
            });
            this.ownedPages.add(page);
        }
        else {
            throw new TypeError('devinuxDockManager: every panel must provide a devinuxPage instance (config.page).');
        }
        return { ...config, page: page };
    }
    registerPanel(config) {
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
    toPanelInfo(panel) {
        return {
            id: panel?.id ?? '',
            title: panel?.title ?? '',
            icon: panel?.icon ?? '',
            kind: panel?.kind === 'document' ? 'document' : 'tool',
            position: panel?.position ?? 'right',
            page: panel?.page ?? this.pages.get(panel?.id) ?? null
        };
    }
    listEnginePanels() {
        const engine = this.manager;
        if (!engine || !engine.panels || typeof engine.panels.values !== 'function')
            return [];
        return [...engine.panels.values()];
    }
    handleBeforeClose(panel) {
        return this.option.onBeforeClose?.({
            id: panel?.id ?? '',
            title: panel?.title ?? '',
            kind: panel?.kind === 'document' ? 'document' : 'tool',
            position: panel?.position ?? ''
        });
    }
    wireOptionsEvents() {
        if (!this.manager)
            return;
        this.manager.on('panelActivated', (payload) => {
            const info = this.toPanelInfo(payload?.panel);
            this.option.onPanelActivated?.(info);
        });
        this.manager.on('documentActivated', (payload) => {
            const info = this.toPanelInfo(payload?.document ?? payload?.panel);
            this.option.onDocumentActivated?.(info);
        });
        this.manager.on('layoutChanged', () => {
            this.option.onLayoutChanged?.();
        });
        this.manager.on('error', (payload) => {
            this.option.onError?.(payload?.error, payload?.message ?? '');
        });
    }
    replayQueuedEvents() {
        if (!this.manager)
            return;
        const queued = this.queuedEvents;
        this.queuedEvents = [];
        queued.forEach(([event, handler]) => this.manager.on(event, handler));
    }
    triggerDocumentOpened(config) {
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
    static create(option) {
        return new devinuxDockManager(option);
    }
    static rtl(option) {
        return new devinuxDockManager({ ...option, rtl: true });
    }
}
//# sourceMappingURL=devinuxDockManager.js.map