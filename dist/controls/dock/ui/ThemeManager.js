// @ts-nocheck
// Devinux UI Toolkit - Dock internal module
// Ported from the Dock docking framework; runtime code is kept unchanged and
// intentionally not type-checked here. The public face is devinuxDockManager.
/**
 * Applies light/dark class names to the dock root and follows the OS theme
 * when requested. All colors live in CSS custom properties.
 */
export class ThemeManager {
    constructor(theme = 'light') {
        this.root = null;
        this.theme = 'light';
        this._media = null;
        this._mediaListener = null;
        this._onChange = null;
        this.set(theme);
    }
    set(theme) {
        this.theme = theme === 'dark' || theme === 'auto' ? theme : 'light';
        this.#detachMedia();
        if (this.theme === 'auto' && typeof window.matchMedia === 'function') {
            this._media = window.matchMedia('(prefers-color-scheme: dark)');
            this._mediaListener = () => this.#applyResolved();
            this._media.addEventListener?.('change', this._mediaListener);
        }
        this.#applyResolved();
    }
    attach(root, onChange) {
        this.root = root;
        this._onChange = onChange;
        this.#applyResolved();
    }
    get resolved() {
        if (this.theme === 'auto') {
            return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches
                ? 'dark'
                : 'light';
        }
        return this.theme;
    }
    #applyResolved() {
        if (!this.root)
            return;
        const resolved = this.resolved;
        this.root.classList.remove('dock-theme-light', 'dock-theme-dark');
        this.root.classList.add(`dock-theme-${resolved}`);
        this.root.dataset.theme = resolved;
        this._onChange?.(resolved, this.theme);
    }
    #detachMedia() {
        if (this._media && this._mediaListener) {
            this._media.removeEventListener?.('change', this._mediaListener);
        }
        this._media = null;
        this._mediaListener = null;
    }
    destroy() {
        this.#detachMedia();
        this.root = null;
        this._onChange = null;
    }
}
//# sourceMappingURL=ThemeManager.js.map