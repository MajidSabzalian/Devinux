// @ts-nocheck
// Devinux UI Toolkit - Dock internal module
// Ported from the Dock docking framework; runtime code is kept unchanged and
// intentionally not type-checked here. The public face is devinuxDockManager.
import { createIcon } from './Icons.js';
/** One of the four edge rails that hold unpinned panels. */
export class AutoHideBar {
    constructor(manager, side, element) {
        this.manager = manager;
        this.side = side;
        this.element = element;
        this.element.className = `dock-autohide dock-autohide--${side}`;
        this.element.dataset.side = side;
        this.element.setAttribute('role', 'toolbar');
        this.element.setAttribute('aria-label', `Auto-hidden panels (${manager._visualSide(side)})`);
        this.element.hidden = true;
        this._entries = [];
        this.element.addEventListener('click', (event) => {
            const button = event.target.closest('.dock-autohide-tab');
            if (!button)
                return;
            this.manager._toggleAutoHidePanel(button.dataset.panelId);
        });
        this.element.addEventListener('contextmenu', (event) => {
            const button = event.target.closest('.dock-autohide-tab');
            if (!button)
                return;
            event.preventDefault();
            const panel = this.manager.getPanel(button.dataset.panelId);
            if (panel)
                this.manager._showPanelMenu(panel, event.clientX, event.clientY);
        });
        this.element.addEventListener('pointerover', (event) => {
            const button = event.target.closest('.dock-autohide-tab');
            if (!button)
                return;
            this.manager._cancelAutoHideClose();
            if (this.manager.options.autoHideHover) {
                this.manager._scheduleAutoHideOpen(button.dataset.panelId);
            }
        });
        this.element.addEventListener('pointerout', (event) => {
            const button = event.target.closest('.dock-autohide-tab');
            if (!button || button.contains(event.relatedTarget))
                return;
            this.manager._cancelAutoHideOpen();
        });
    }
    render(entries) {
        this._entries = entries;
        this.element.setAttribute('aria-label', `Auto-hidden panels (${this.manager._visualSide(this.side)})`);
        this.element.replaceChildren();
        this.element.hidden = entries.length === 0;
        this.element.classList.toggle('is-vertical', this.side === 'left' || this.side === 'right');
        for (const { panel } of entries) {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'dock-autohide-tab';
            button.dataset.panelId = panel.id;
            button.title = panel.title;
            button.setAttribute('aria-label', panel.title);
            button.setAttribute('aria-expanded', this.manager._isAutoHideOpen(panel.id) ? 'true' : 'false');
            if (this.manager._isAutoHideOpen(panel.id))
                button.classList.add('is-active');
            button.appendChild(createIcon(panel.icon || 'panel', 15, 'dock-autohide-icon'));
            const label = document.createElement('span');
            label.className = 'dock-autohide-label';
            label.dir = 'auto';
            label.textContent = panel.title;
            button.appendChild(label);
            this.element.appendChild(button);
        }
    }
    refreshActive() {
        for (const button of this.element.querySelectorAll('.dock-autohide-tab')) {
            const active = this.manager._isAutoHideOpen(button.dataset.panelId);
            button.classList.toggle('is-active', active);
            button.setAttribute('aria-expanded', active ? 'true' : 'false');
        }
    }
}
//# sourceMappingURL=AutoHideBar.js.map