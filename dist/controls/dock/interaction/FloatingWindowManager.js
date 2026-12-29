// @ts-nocheck
// Devinux UI Toolkit - Dock internal module
// Ported from the Dock docking framework; runtime code is kept unchanged and
// intentionally not type-checked here. The public face is devinuxDockManager.
import { createIcon } from '../ui/Icons.js';
/**
 * Creates and manages independent, resizable floating panel windows.
 * Windows are DOM elements inside the dock root (position: fixed) rather than
 * native OS windows, which keeps them inside the browser viewport and allows
 * dragging them back onto docking guides.
 */
export class FloatingWindowManager {
    constructor(manager, layer) {
        this.manager = manager;
        this.layer = layer;
        this.entries = new Map();
        this._zIndex = 1000;
        this._drag = null;
        this._resize = null;
        this._onPointerMove = this.#onPointerMove.bind(this);
        this._onPointerUp = this.#onPointerUp.bind(this);
        this._onPointerCancel = this.#onPointerCancel.bind(this);
        this._onWindowResize = () => this.clampAll();
        window.addEventListener('resize', this._onWindowResize);
    }
    get records() {
        return [...this.entries.values()];
    }
    find(panelId) {
        return this.entries.get(panelId) ?? null;
    }
    /**
     * @param {{panel: import('../core/DockPanel.js').DockPanel, bounds?: object, minimized?: boolean, maximized?: boolean}} record
     */
    create(record) {
        if (!record?.panel)
            throw new Error('Floating window requires a panel.');
        const existing = this.entries.get(record.panel.id);
        if (existing) {
            this.bringToFront(existing);
            return existing;
        }
        const panel = record.panel;
        const bounds = this.#clampBounds({
            x: record.bounds?.x ?? 80,
            y: record.bounds?.y ?? 80,
            width: Math.max(260, record.bounds?.width ?? 380),
            height: Math.max(160, record.bounds?.height ?? 300),
        });
        const entry = {
            panel,
            bounds,
            normalBounds: { ...bounds },
            minimized: false,
            maximized: false,
            element: null,
            zIndex: ++this._zIndex,
        };
        const el = document.createElement('div');
        el.className = 'dock-float';
        el.dataset.panelId = panel.id;
        el.setAttribute('role', 'dialog');
        el.setAttribute('aria-label', panel.title);
        el.style.left = `${bounds.x}px`;
        el.style.top = `${bounds.y}px`;
        el.style.width = `${bounds.width}px`;
        el.style.height = `${bounds.height}px`;
        el.style.zIndex = String(entry.zIndex);
        el.style.minWidth = `${Math.max(220, panel.minWidth)}px`;
        el.style.minHeight = `${Math.max(120, panel.minHeight + 34)}px`;
        if (Number.isFinite(panel.maxWidth))
            el.style.maxWidth = `${panel.maxWidth}px`;
        if (Number.isFinite(panel.maxHeight))
            el.style.maxHeight = `${panel.maxHeight + 34}px`;
        const titlebar = document.createElement('div');
        titlebar.className = 'dock-float-titlebar';
        titlebar.append(createIcon(panel.icon || 'panel', 15, 'dock-float-icon'));
        const title = document.createElement('span');
        title.className = 'dock-float-title';
        title.textContent = panel.title;
        titlebar.appendChild(title);
        const actions = document.createElement('div');
        actions.className = 'dock-float-actions';
        actions.append(this.#actionButton('pin', 'Dock panel', () => this.manager._dockFloatingEntry(entry)), this.#actionButton('minimize', 'Minimize', () => this.toggleMinimize(entry)), this.#actionButton('maximize', 'Maximize', () => this.toggleMaximize(entry)), this.#actionButton('close', 'Close panel', () => this.manager.closePanel(panel.id)));
        titlebar.appendChild(actions);
        const body = document.createElement('div');
        body.className = 'dock-float-body';
        const content = document.createElement('div');
        content.className = 'dock-panel-content';
        content.dataset.panelId = panel.id;
        this.manager._mountPanelContent(content, panel);
        body.appendChild(content);
        el.append(titlebar, body);
        this.#addResizeHandles(el);
        this.layer.appendChild(el);
        entry.element = el;
        panel.floatingEntry = entry;
        this.entries.set(panel.id, entry);
        titlebar.addEventListener('pointerdown', (event) => this.#startMove(event, entry));
        titlebar.addEventListener('dblclick', (event) => {
            if (event.target.closest('button'))
                return;
            this.toggleMaximize(entry);
        });
        titlebar.addEventListener('contextmenu', (event) => {
            if (event.target.closest('button'))
                return;
            event.preventDefault();
            this.manager._showPanelMenu(panel, event.clientX, event.clientY);
        });
        for (const button of el.querySelectorAll('.dock-float-resize-handle')) {
            button.addEventListener('pointerdown', (event) => this.#startResize(event, entry, button.dataset.dir));
        }
        el.addEventListener('pointerdown', () => this.bringToFront(entry), true);
        if (record.minimized)
            this.toggleMinimize(entry, true);
        if (record.maximized)
            this.toggleMaximize(entry, true);
        this.bringToFront(entry);
        return entry;
    }
    #actionButton(icon, label, action) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'dock-icon-button dock-float-action';
        button.title = label;
        button.setAttribute('aria-label', label);
        button.appendChild(createIcon(icon, 12));
        button.addEventListener('pointerdown', (event) => event.stopPropagation());
        button.addEventListener('click', (event) => {
            event.stopPropagation();
            action();
        });
        return button;
    }
    #addResizeHandles(el) {
        for (const dir of ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw']) {
            const handle = document.createElement('div');
            handle.className = `dock-float-resize-handle dock-float-resize-handle--${dir}`;
            handle.dataset.dir = dir;
            el.appendChild(handle);
        }
    }
    #startMove(event, entry) {
        if (event.button !== 0 || event.target.closest('button'))
            return;
        event.preventDefault();
        this.bringToFront(entry);
        if (entry.maximized)
            this.toggleMaximize(entry, false);
        if (entry.minimized) {
            // A minimized window can still be moved.
        }
        this._drag = {
            entry,
            pointerId: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            startLeft: entry.bounds.x,
            startTop: entry.bounds.y,
            moved: false,
        };
        entry.element.classList.add('is-moving');
        try {
            event.currentTarget.setPointerCapture?.(event.pointerId);
        }
        catch {
            /* ignore */
        }
        window.addEventListener('pointermove', this._onPointerMove, true);
        window.addEventListener('pointerup', this._onPointerUp, true);
        window.addEventListener('pointercancel', this._onPointerCancel, true);
    }
    #startResize(event, entry, dir) {
        if (event.button !== 0)
            return;
        event.preventDefault();
        event.stopPropagation();
        this.bringToFront(entry);
        if (entry.maximized)
            this.toggleMaximize(entry, false);
        this._resize = {
            entry,
            dir,
            pointerId: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            start: { ...entry.bounds },
            moved: false,
        };
        entry.element.classList.add('is-resizing');
        window.addEventListener('pointermove', this._onPointerMove, true);
        window.addEventListener('pointerup', this._onPointerUp, true);
        window.addEventListener('pointercancel', this._onPointerCancel, true);
    }
    #onPointerMove(event) {
        if (this._drag) {
            const drag = this._drag;
            const dx = event.clientX - drag.startX;
            const dy = event.clientY - drag.startY;
            if (Math.abs(dx) + Math.abs(dy) > 2)
                drag.moved = true;
            const next = this.#clampBounds({
                x: drag.startLeft + dx,
                y: drag.startTop + dy,
                width: drag.entry.bounds.width,
                height: drag.entry.bounds.height,
            }, true);
            drag.entry.bounds.x = next.x;
            drag.entry.bounds.y = next.y;
            this.#applyBounds(drag.entry);
            const target = this.manager.dragDrop.previewExternal(drag.entry.panel, event.clientX, event.clientY);
            drag.entry.element.classList.toggle('is-docking', Boolean(target && target.kind !== 'outside' && target.kind !== 'invalid'));
            return;
        }
        if (this._resize) {
            const state = this._resize;
            const dx = event.clientX - state.startX;
            const dy = event.clientY - state.startY;
            state.moved = true;
            let { x, y, width, height } = state.start;
            if (state.dir.includes('e'))
                width = state.start.width + dx;
            if (state.dir.includes('s'))
                height = state.start.height + dy;
            if (state.dir.includes('w')) {
                width = state.start.width - dx;
                x = state.start.x + dx;
            }
            if (state.dir.includes('n')) {
                height = state.start.height - dy;
                y = state.start.y + dy;
            }
            const minWidth = Math.max(220, state.entry.panel.minWidth);
            const minHeight = Math.max(120, state.entry.panel.minHeight + 34);
            if (width < minWidth) {
                if (state.dir.includes('w'))
                    x -= minWidth - width;
                width = minWidth;
            }
            if (height < minHeight) {
                if (state.dir.includes('n'))
                    y -= minHeight - height;
                height = minHeight;
            }
            const clamped = this.#clampBounds({ x, y, width, height }, false);
            state.entry.bounds = { ...clamped };
            this.#applyBounds(state.entry);
        }
    }
    #onPointerUp() {
        if (this._drag) {
            const drag = this._drag;
            const target = this.manager.dragDrop.endExternal();
            drag.entry.element.classList.remove('is-moving', 'is-docking');
            this._drag = null;
            this.#removePointerListeners();
            if (drag.moved) {
                if (target && target.kind !== 'outside' && target.kind !== 'invalid') {
                    this.manager._dockFloatingEntry(drag.entry, target);
                }
                else {
                    this.manager._onFloatingMoved(drag.entry);
                }
            }
            return;
        }
        if (this._resize) {
            const state = this._resize;
            state.entry.element.classList.remove('is-resizing');
            this._resize = null;
            this.#removePointerListeners();
            if (state.moved)
                this.manager._onFloatingMoved(state.entry);
        }
    }
    #onPointerCancel() {
        if (this._drag) {
            this._drag.entry.element.classList.remove('is-moving', 'is-docking');
            this.manager.dragDrop.cancelExternal();
        }
        if (this._resize) {
            this._resize.entry.element.classList.remove('is-resizing');
        }
        this._drag = null;
        this._resize = null;
        this.#removePointerListeners();
    }
    #removePointerListeners() {
        window.removeEventListener('pointermove', this._onPointerMove, true);
        window.removeEventListener('pointerup', this._onPointerUp, true);
        window.removeEventListener('pointercancel', this._onPointerCancel, true);
    }
    #applyBounds(entry) {
        const el = entry.element;
        if (!el)
            return;
        el.style.left = `${entry.bounds.x}px`;
        el.style.top = `${entry.bounds.y}px`;
        el.style.width = `${entry.bounds.width}px`;
        el.style.height = `${entry.bounds.height}px`;
    }
    #clampBounds(bounds, dragging = false) {
        const viewportW = window.innerWidth;
        const viewportH = window.innerHeight;
        const width = Math.min(Math.max(200, bounds.width), viewportW - 8);
        const height = Math.min(Math.max(100, bounds.height), viewportH - 8);
        let x = bounds.x;
        let y = bounds.y;
        const visible = dragging ? 60 : 12;
        x = Math.min(Math.max(-(width - visible), x), viewportW - visible);
        y = Math.min(Math.max(0, y), viewportH - 30);
        return { x: Math.round(x), y: Math.round(y), width: Math.round(width), height: Math.round(height) };
    }
    bringToFront(entry) {
        if (!entry?.element)
            return;
        entry.zIndex = ++this._zIndex;
        entry.element.style.zIndex = String(entry.zIndex);
        for (const other of this.entries.values()) {
            other.element?.classList.toggle('is-active', other === entry);
        }
        this.manager._setActiveFloating(entry.panel);
    }
    toggleMinimize(entry, force) {
        if (!entry)
            return;
        const next = typeof force === 'boolean' ? force : !entry.minimized;
        if (next === entry.minimized)
            return;
        entry.minimized = next;
        entry.element?.classList.toggle('is-minimized', next);
        if (next) {
            entry.normalBounds = { ...entry.bounds };
            entry.bounds.height = 34;
            this.#applyBounds(entry);
        }
        else {
            entry.bounds = { ...entry.normalBounds };
            this.#applyBounds(entry);
        }
        if (!force)
            this.manager._onFloatingMoved(entry);
    }
    toggleMaximize(entry, force) {
        if (!entry)
            return;
        const next = typeof force === 'boolean' ? force : !entry.maximized;
        if (next === entry.maximized)
            return;
        entry.maximized = next;
        entry.element?.classList.toggle('is-maximized', next);
        if (next) {
            entry.normalBounds = { ...entry.bounds };
            entry.bounds = { x: 8, y: 8, width: window.innerWidth - 16, height: window.innerHeight - 16 };
        }
        else {
            entry.bounds = { ...entry.normalBounds };
            if (entry.minimized)
                entry.bounds.height = 34;
        }
        this.#applyBounds(entry);
        if (!force)
            this.manager._onFloatingMoved(entry);
    }
    clampAll() {
        for (const entry of this.entries.values()) {
            if (entry.maximized) {
                entry.bounds = { x: 8, y: 8, width: window.innerWidth - 16, height: window.innerHeight - 16 };
                this.#applyBounds(entry);
            }
            else {
                entry.bounds = this.#clampBounds(entry.bounds);
                this.#applyBounds(entry);
            }
        }
    }
    remove(entry) {
        if (!entry)
            return;
        entry.element?.remove();
        entry.element = null;
        entry.panel.floatingEntry = null;
        this.entries.delete(entry.panel.id);
        if (this._drag?.entry === entry) {
            this._drag = null;
            this.#removePointerListeners();
        }
        if (this._resize?.entry === entry) {
            this._resize = null;
            this.#removePointerListeners();
        }
    }
    removePanel(panelId) {
        const entry = this.entries.get(panelId);
        if (entry)
            this.remove(entry);
    }
    snapshot() {
        return [...this.entries.values()].map((entry) => ({
            panel: entry.panel,
            bounds: { ...entry.bounds },
            minimized: entry.minimized,
            maximized: entry.maximized,
        }));
    }
    destroyAll() {
        for (const entry of [...this.entries.values()])
            this.remove(entry);
    }
    destroy() {
        this.destroyAll();
        window.removeEventListener('resize', this._onWindowResize);
        this._onWindowResize = null;
        this.layer = null;
        this.manager = null;
    }
}
//# sourceMappingURL=FloatingWindowManager.js.map