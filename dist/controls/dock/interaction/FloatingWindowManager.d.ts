/**
 * Creates and manages independent, resizable floating panel windows.
 * Windows are DOM elements inside the dock root (position: fixed) rather than
 * native OS windows, which keeps them inside the browser viewport and allows
 * dragging them back onto docking guides.
 */
export declare class FloatingWindowManager {
    #private;
    constructor(manager: any, layer: any);
    get records(): any[];
    find(panelId: any): any;
    /**
     * @param {{panel: import('../core/DockPanel.js').DockPanel, bounds?: object, minimized?: boolean, maximized?: boolean}} record
     */
    create(record: any): any;
    bringToFront(entry: any): void;
    toggleMinimize(entry: any, force: any): void;
    toggleMaximize(entry: any, force: any): void;
    clampAll(): void;
    remove(entry: any): void;
    removePanel(panelId: any): void;
    snapshot(): {
        panel: any;
        bounds: any;
        minimized: any;
        maximized: any;
    }[];
    destroyAll(): void;
    destroy(): void;
}
