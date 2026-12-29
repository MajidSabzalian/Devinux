/**
 * Accessible, singleton context menu used by tabs, floating windows and
 * toolbars. It is positioned in viewport coordinates and clamped on screen.
 */
export declare class ContextMenu {
    #private;
    constructor(host: any);
    get isOpen(): boolean;
    /**
     * @param {Array<object>} items
     * @param {number} x
     * @param {number} y
     */
    show(items: any, x: any, y: any): void;
    hide(): void;
    destroy(): void;
}
