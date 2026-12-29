// @ts-nocheck
// Devinux UI Toolkit - Dock internal module
// Ported from the Dock docking framework; runtime code is kept unchanged and
// intentionally not type-checked here. The public face is devinuxDockManager.
import { createIcon } from './Icons.js';
/**
 * Accessible, singleton context menu used by tabs, floating windows and
 * toolbars. It is positioned in viewport coordinates and clamped on screen.
 */
export class ContextMenu {
    constructor(host) {
        this.host = host;
        this.element = null;
        this.items = [];
        this.anchor = null;
        this._onDocumentPointerDown = this.#onDocumentPointerDown.bind(this);
        this._onKeyDown = this.#onKeyDown.bind(this);
        this._onScroll = () => this.hide();
    }
    get isOpen() {
        return Boolean(this.element);
    }
    /**
     * @param {Array<object>} items
     * @param {number} x
     * @param {number} y
     */
    show(items, x, y) {
        this.hide();
        if (!items?.length)
            return;
        this.items = items;
        this.anchor = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        const menu = document.createElement('div');
        menu.className = 'dock-menu';
        menu.setAttribute('role', 'menu');
        menu.setAttribute('aria-label', 'Panel actions');
        menu.tabIndex = -1;
        for (const item of items) {
            if (item.separator) {
                const sep = document.createElement('div');
                sep.className = 'dock-menu-separator';
                sep.setAttribute('role', 'separator');
                menu.appendChild(sep);
                continue;
            }
            const button = document.createElement('button');
            button.type = 'button';
            button.className = `dock-menu-item${item.danger ? ' is-danger' : ''}`;
            button.setAttribute('role', 'menuitem');
            button.disabled = Boolean(item.disabled);
            if (item.disabled)
                button.classList.add('is-disabled');
            if (item.checked)
                button.classList.add('is-checked');
            const icon = createIcon(item.icon || '', 14, 'dock-menu-icon');
            if (!item.icon)
                icon.style.visibility = 'hidden';
            const label = document.createElement('span');
            label.className = 'dock-menu-label';
            label.textContent = item.label;
            button.append(icon, label);
            if (item.shortcut) {
                const shortcut = document.createElement('span');
                shortcut.className = 'dock-menu-shortcut';
                shortcut.textContent = item.shortcut;
                button.appendChild(shortcut);
            }
            if (item.checked) {
                const check = createIcon('check', 12, 'dock-menu-check');
                button.appendChild(check);
            }
            button.addEventListener('click', (event) => {
                event.preventDefault();
                event.stopPropagation();
                if (item.disabled)
                    return;
                this.hide();
                item.action?.();
            });
            menu.appendChild(button);
        }
        this.host.appendChild(menu);
        this.element = menu;
        const width = menu.offsetWidth;
        const height = menu.offsetHeight;
        const margin = 8;
        const left = Math.max(margin, Math.min(x, window.innerWidth - width - margin));
        const top = Math.max(margin, Math.min(y, window.innerHeight - height - margin));
        menu.style.left = `${left}px`;
        menu.style.top = `${top}px`;
        menu.querySelector('.dock-menu-item:not([disabled])')?.focus({ preventScroll: true });
        requestAnimationFrame(() => {
            if (!this.element)
                return;
            document.addEventListener('pointerdown', this._onDocumentPointerDown, true);
            document.addEventListener('keydown', this._onKeyDown, true);
            window.addEventListener('scroll', this._onScroll, true);
        });
    }
    hide() {
        if (!this.element)
            return;
        this.element.remove();
        this.element = null;
        this.items = [];
        document.removeEventListener('pointerdown', this._onDocumentPointerDown, true);
        document.removeEventListener('keydown', this._onKeyDown, true);
        window.removeEventListener('scroll', this._onScroll, true);
        this.anchor?.focus?.({ preventScroll: true });
        this.anchor = null;
    }
    #onDocumentPointerDown(event) {
        if (!this.element)
            return;
        if (this.element.contains(event.target))
            return;
        this.hide();
    }
    #onKeyDown(event) {
        if (!this.element)
            return;
        const focusable = [...this.element.querySelectorAll('.dock-menu-item:not([disabled])')];
        const index = focusable.indexOf(document.activeElement);
        if (event.key === 'Escape') {
            event.preventDefault();
            this.hide();
        }
        else if (event.key === 'ArrowDown') {
            event.preventDefault();
            focusable[(index + 1 + focusable.length) % focusable.length]?.focus();
        }
        else if (event.key === 'ArrowUp') {
            event.preventDefault();
            focusable[(index - 1 + focusable.length) % focusable.length]?.focus();
        }
        else if (event.key === 'Home') {
            event.preventDefault();
            focusable[0]?.focus();
        }
        else if (event.key === 'End') {
            event.preventDefault();
            focusable[focusable.length - 1]?.focus();
        }
        else if (event.key === 'Tab') {
            this.hide();
        }
    }
    destroy() {
        this.hide();
        this.host = null;
    }
}
//# sourceMappingURL=ContextMenu.js.map