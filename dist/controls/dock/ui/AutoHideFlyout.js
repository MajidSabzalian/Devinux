// @ts-nocheck
// Devinux UI Toolkit - Dock internal module
// Ported from the Dock docking framework; runtime code is kept unchanged and
// intentionally not type-checked here. The public face is devinuxDockManager.
import { createIcon } from './Icons.js';
/** Animated flyout used by auto-hidden panels. */
export class AutoHideFlyout {
    constructor(manager, host) {
        this.manager = manager;
        this.host = host;
        this.element = null;
        this.panel = null;
        this.side = null;
        this._closeTimer = null;
        this._removeTimer = null;
        this._onPointerEnter = () => this.manager._cancelAutoHideClose();
        this._onPointerLeave = () => this.manager._scheduleAutoHideClose();
    }
    get panelId() {
        return this.panel?.id ?? null;
    }
    open(panel, side) {
        if (!panel)
            return;
        if (this.panel?.id === panel.id && this.element?.isConnected)
            return;
        this.close(true);
        const el = document.createElement('aside');
        el.className = `dock-flyout dock-flyout--${side}`;
        el.setAttribute('role', 'dialog');
        el.setAttribute('aria-label', panel.title);
        el.style.setProperty('--dock-flyout-duration', `${this.manager.options.animationDuration}ms`);
        const header = document.createElement('div');
        header.className = 'dock-flyout-header';
        const icon = createIcon(panel.icon || 'panel', 15, 'dock-flyout-icon');
        const title = document.createElement('span');
        title.className = 'dock-flyout-title';
        title.dir = 'auto';
        title.textContent = panel.title;
        const actions = document.createElement('div');
        actions.className = 'dock-flyout-actions';
        const pin = this.#action('pin', 'Pin panel', () => this.manager.pinPanel(panel.id));
        const floatButton = this.#action('float', 'Float panel', () => this.manager.floatPanel(panel.id));
        if (!panel.floatable || !this.manager.options.allowFloating)
            floatButton.hidden = true;
        const more = this.#action('more', 'More actions', (event) => {
            this.manager._showPanelMenu(panel, event.clientX, event.clientY);
        });
        const collapse = this.#action('close', 'Hide flyout', () => this.manager._hideAutoHideFlyout());
        actions.append(pin, floatButton, more, collapse);
        header.append(icon, title, actions);
        const body = document.createElement('div');
        body.className = 'dock-flyout-body';
        this.manager._mountPanelContent(body, panel);
        el.append(header, body);
        el.addEventListener('pointerenter', this._onPointerEnter);
        el.addEventListener('pointerleave', this._onPointerLeave);
        el.addEventListener('pointerdown', (event) => event.stopPropagation());
        this.host.appendChild(el);
        this.element = el;
        this.panel = panel;
        this.side = side;
        requestAnimationFrame(() => {
            if (this.element !== el)
                return;
            el.classList.add('is-open');
            this.manager._onAutoHideFlyoutOpened(panel, side);
        });
    }
    #action(icon, label, onClick) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'dock-icon-button dock-flyout-action';
        button.title = label;
        button.setAttribute('aria-label', label);
        button.appendChild(createIcon(icon, 13));
        button.addEventListener('click', (event) => {
            event.stopPropagation();
            onClick(event);
        });
        return button;
    }
    close(immediate = false) {
        clearTimeout(this._closeTimer);
        clearTimeout(this._removeTimer);
        const el = this.element;
        const panel = this.panel;
        this.element = null;
        this.panel = null;
        this.side = null;
        if (!el)
            return;
        this.manager._onAutoHideFlyoutClosed(panel);
        el.classList.remove('is-open');
        if (immediate || !this.manager.options.animations) {
            el.remove();
            return;
        }
        this._removeTimer = window.setTimeout(() => el.remove(), this.manager.options.animationDuration + 40);
    }
    destroy() {
        this.close(true);
        this.host = null;
        this.manager = null;
    }
}
//# sourceMappingURL=AutoHideFlyout.js.map