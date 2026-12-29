/**
 * Builds the docking DOM from the layout tree.
 *
 * The renderer never owns model state. It is intentionally disposable: a full
 * render is safe because panel content elements live in the manager's cache and
 * are moved (never cloned) between wrappers.
 */
export declare class DockRenderer {
    #private;
    constructor(manager: any);
    mount(container: any): this;
    render(): void;
    renderAutoHideBars(): void;
    refreshAutoHideActive(): void;
    getLayoutRect(): any;
    getWorkspaceRect(): any;
    getGroupRects(): {
        group: any;
        element: any;
        rect: {
            left: number;
            top: number;
            width: any;
            height: any;
            absolute: any;
        };
    }[];
    getTabBarRects(): {
        group: any;
        element: any;
        rect: {
            left: number;
            top: number;
            width: any;
            height: any;
            absolute: any;
        };
        tabsAbsolute: {
            id: any;
            left: any;
            right: any;
            width: any;
        }[];
    }[];
    showDragGhost(panel: any, x: any, y: any): void;
    updateDragGhost(x: any, y: any, { floating, invalid }?: {
        floating?: boolean | undefined;
        invalid?: boolean | undefined;
    }): void;
    hideDragGhost(): void;
    destroy(): void;
}
