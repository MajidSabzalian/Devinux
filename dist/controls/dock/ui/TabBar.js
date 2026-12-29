// @ts-nocheck
// Devinux UI Toolkit - Dock internal module
// Ported from the Dock docking framework; runtime code is kept unchanged and
// intentionally not type-checked here. The public face is devinuxDockManager.
import { createIcon } from './Icons.js';
/**
 * Renders and manages a horizontal ide-style tab strip.
 * Handles activation, close, pin/unpin, overflow, keyboard navigation and
 * starting pointer drags. All mutating operations go through DockManager.
 */
export class TabBar {
    constructor({ manager, group }) {
        this.manager = manager;
        this.group = group;
        this.element = null;
        this.scrollerElement = null;
        this.tabsElement = null;
        this._resizeObserver = null;
        this._scrollAmount = 140;
        this._tabs = [];
    }
    get rtl() {
        return this.manager.direction === 'rtl';
    }
    render() {
        const isDocument = this.group.kind === 'document';
        const bar = document.createElement('div');
        bar.className = `dock-tabbar${isDocument ? ' dock-tabbar--document' : ''}`;
        bar.dataset.groupId = this.group.id;
        bar.setAttribute('role', 'presentation');
        const scroller = document.createElement('div');
        scroller.className = 'dock-tab-scroll';
        const tabs = document.createElement('div');
        tabs.className = 'dock-tabs';
        tabs.setAttribute('role', 'tablist');
        tabs.setAttribute('aria-label', isDocument ? 'Open documents' : 'Tool windows');
        this._tabs = this.group.panels.map((panel) => this.#createTab(panel));
        tabs.append(...this._tabs);
        scroller.appendChild(tabs);
        const prev = this.#makeScrollButton('prev');
        const next = this.#makeScrollButton('next');
        bar.append(prev, scroller, next);
        const actions = document.createElement('div');
        actions.className = 'dock-tabbar-actions';
        const active = this.group.activePanel;
        if (!isDocument && active) {
            const pin = document.createElement('button');
            pin.type = 'button';
            pin.className = 'dock-icon-button dock-tab-action';
            pin.title = active.pinned ? 'Auto hide panel' : 'Keep panel visible';
            pin.setAttribute('aria-label', pin.title);
            pin.appendChild(createIcon(active.pinned ? 'pin' : 'unpin', 14));
            pin.addEventListener('click', (event) => {
                event.stopPropagation();
                if (active.pinned)
                    this.manager.unpinPanel(active.id);
                else
                    this.manager.pinPanel(active.id);
            });
            actions.appendChild(pin);
        }
        if (isDocument) {
            const splitRight = this.#makeHeaderAction('splitH', this.rtl ? 'Split document group left' : 'Split document group right', () => {
                if (active)
                    this.manager.splitDocument(active.id, 'right');
            });
            const splitDown = this.#makeHeaderAction('splitV', 'Split document group down', () => {
                if (active)
                    this.manager.splitDocument(active.id, 'bottom');
            });
            actions.append(splitRight, splitDown);
        }
        const more = this.#makeHeaderAction('more', 'Tab actions', (event) => {
            this.manager._showGroupMenu(this.group, event.clientX, event.clientY);
        });
        more.classList.add('dock-tab-overflow');
        actions.appendChild(more);
        bar.appendChild(actions);
        this.element = bar;
        this.scrollerElement = scroller;
        this.tabsElement = tabs;
        this.group.tabBarElement = bar;
        scroller.addEventListener('wheel', (event) => {
            if (!event.deltaY)
                return;
            event.preventDefault();
            scroller.scrollLeft += this.rtl ? -event.deltaY : event.deltaY;
            this.#updateOverflow();
        }, { passive: false });
        scroller.addEventListener('scroll', () => this.#updateOverflow(), { passive: true });
        prev.addEventListener('click', () => this.#scrollBy(-this._scrollAmount));
        next.addEventListener('click', () => this.#scrollBy(this._scrollAmount));
        if (typeof ResizeObserver !== 'undefined') {
            this._resizeObserver = new ResizeObserver(() => this.#updateOverflow());
            this._resizeObserver.observe(bar);
            this._resizeObserver.observe(scroller);
        }
        requestAnimationFrame(() => {
            const selected = tabs.querySelector('[aria-selected="true"]');
            selected?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
            this.#updateOverflow();
        });
        return bar;
    }
    #createTab(panel) {
        const active = panel.id === this.group.activePanelId;
        const tab = document.createElement('div');
        tab.className = `dock-tab${active ? ' is-active' : ''}${panel.kind === 'document' ? ' dock-tab--document' : ''}`;
        tab.dataset.panelId = panel.id;
        tab.setAttribute('role', 'tab');
        tab.setAttribute('aria-selected', active ? 'true' : 'false');
        tab.setAttribute('aria-controls', `dock-group-body-${this.group.id}`);
        tab.tabIndex = active ? 0 : -1;
        tab.title = panel.tooltip || panel.title;
        const icon = createIcon(panel.icon || (panel.kind === 'document' ? 'document' : 'panel'), 14, 'dock-tab-icon');
        const title = document.createElement('span');
        title.className = 'dock-tab-title';
        title.dir = 'auto';
        title.textContent = panel.title;
        tab.append(icon, title);
        if (panel.kind === 'document' && panel.dirty) {
            const dirty = document.createElement('span');
            dirty.className = 'dock-tab-dirty';
            dirty.title = 'Unsaved changes';
            dirty.setAttribute('aria-label', 'Unsaved changes');
            tab.appendChild(dirty);
        }
        if (panel.closable) {
            const close = document.createElement('button');
            close.type = 'button';
            close.className = 'dock-tab-close';
            close.title = `Close ${panel.title}`;
            close.setAttribute('aria-label', `Close ${panel.title}`);
            close.appendChild(createIcon('close', 11));
            close.addEventListener('pointerdown', (event) => event.stopPropagation());
            close.addEventListener('click', (event) => {
                event.preventDefault();
                event.stopPropagation();
                this.manager.closePanel(panel.id);
            });
            tab.appendChild(close);
        }
        tab.addEventListener('pointerdown', (event) => {
            if (event.button !== 0)
                return;
            if (event.target.closest('button'))
                return;
            this.manager._beginItemDrag(event, panel, this.group, tab);
        });
        tab.addEventListener('click', () => this.manager.activatePanel(panel.id));
        tab.addEventListener('dblclick', (event) => {
            event.preventDefault();
            if (panel.kind === 'tool' && panel.floatable && this.manager.options.allowFloating) {
                this.manager.floatPanel(panel.id);
            }
        });
        tab.addEventListener('auxclick', (event) => {
            if (event.button === 1 && panel.closable) {
                event.preventDefault();
                this.manager.closePanel(panel.id);
            }
        });
        tab.addEventListener('contextmenu', (event) => {
            event.preventDefault();
            this.manager._showPanelMenu(panel, event.clientX, event.clientY);
        });
        tab.addEventListener('keydown', (event) => this.#onTabKeyDown(event, tab));
        return tab;
    }
    #onTabKeyDown(event, tab) {
        const index = this._tabs.indexOf(tab);
        if (index === -1)
            return;
        if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
            event.preventDefault();
            const forward = this.rtl ? event.key === 'ArrowLeft' : event.key === 'ArrowRight';
            const direction = forward ? 1 : -1;
            const next = this._tabs[(index + direction + this._tabs.length) % this._tabs.length];
            next?.focus();
            const panelId = next?.dataset.panelId;
            if (panelId)
                this.manager.activatePanel(panelId);
            this.#refocusTab(panelId);
        }
        else if (event.key === 'Home' || event.key === 'End') {
            event.preventDefault();
            const target = event.key === 'Home' ? this._tabs[0] : this._tabs[this._tabs.length - 1];
            target?.focus();
            const panelId = target?.dataset.panelId;
            if (panelId)
                this.manager.activatePanel(panelId);
            this.#refocusTab(panelId);
        }
        else if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            if (tab.dataset.panelId)
                this.manager.activatePanel(tab.dataset.panelId);
        }
        else if (event.key === 'Delete') {
            event.preventDefault();
            const panelId = tab.dataset.panelId;
            if (panelId)
                this.manager.closePanel(panelId);
            this.#refocusTab(null);
        }
        else if ((event.key === 'F10' && event.shiftKey) || event.key === 'ContextMenu') {
            event.preventDefault();
            const rect = tab.getBoundingClientRect();
            const panel = this.group.panels.find((item) => item.id === tab.dataset.panelId);
            if (panel)
                this.manager._showPanelMenu(panel, rect.left + 12, rect.bottom);
        }
    }
    /**
     * Rendering replaces the tab strip, so restore keyboard focus to the
     * matching tab (or to the active tab after a close) on the next frame.
     * @param {string|null} panelId
     */
    #refocusTab(panelId) {
        const manager = this.manager;
        const groupId = this.group?.id ?? null;
        requestAnimationFrame(() => {
            const root = manager.renderer?.root;
            if (!root)
                return;
            let target = panelId
                ? [...root.querySelectorAll('.dock-tab')].find((el) => el.dataset.panelId === panelId)
                : null;
            if (!target && groupId) {
                const bar = root.querySelector(`.dock-tabbar[data-group-id="${groupId}"]`);
                target = bar?.querySelector('.dock-tab.is-active') ?? bar?.querySelector('.dock-tab') ?? null;
            }
            target?.focus();
        });
    }
    #makeScrollButton(direction) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = `dock-tab-scroll-button dock-tab-scroll-button--${direction}`;
        button.title = direction === 'prev' ? 'Scroll tabs backward' : 'Scroll tabs forward';
        button.setAttribute('aria-label', button.title);
        button.hidden = true;
        const icon = direction === 'prev'
            ? (this.rtl ? 'chevronRight' : 'chevronLeft')
            : (this.rtl ? 'chevronLeft' : 'chevronRight');
        button.appendChild(createIcon(icon, 12));
        return button;
    }
    #makeHeaderAction(icon, label, onClick) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'dock-icon-button dock-tab-action';
        button.title = label;
        button.setAttribute('aria-label', label);
        button.appendChild(createIcon(icon, 14));
        button.addEventListener('click', (event) => {
            event.stopPropagation();
            onClick(event);
        });
        return button;
    }
    #scrollBy(amount) {
        this.scrollerElement?.scrollBy({ left: this.rtl ? -amount : amount, behavior: 'smooth' });
    }
    #updateOverflow() {
        if (!this.element || !this.tabsElement || !this.scrollerElement)
            return;
        const scroller = this.scrollerElement;
        const overflowing = this.tabsElement.scrollWidth > scroller.clientWidth + 2;
        const offset = Math.abs(scroller.scrollLeft);
        const maxOffset = Math.max(0, this.tabsElement.scrollWidth - scroller.clientWidth);
        const prev = this.element.querySelector('.dock-tab-scroll-button--prev');
        const next = this.element.querySelector('.dock-tab-scroll-button--next');
        if (prev)
            prev.hidden = !overflowing || offset <= 1;
        if (next)
            next.hidden = !overflowing || offset >= maxOffset - 1;
        this.element.classList.toggle('has-overflow', overflowing);
    }
    destroy() {
        this._resizeObserver?.disconnect();
        this._resizeObserver = null;
        this._tabs = [];
        this.element = null;
        this.scrollerElement = null;
        this.tabsElement = null;
        if (this.group)
            this.group.tabBarElement = null;
    }
}
//# sourceMappingURL=TabBar.js.map