/**
 * Renders and manages a horizontal ide-style tab strip.
 * Handles activation, close, pin/unpin, overflow, keyboard navigation and
 * starting pointer drags. All mutating operations go through DockManager.
 */
export declare class TabBar {
    #private;
    constructor({ manager, group }: {
        group: any;
        manager: any;
    });
    get rtl(): boolean;
    render(): HTMLDivElement;
    destroy(): void;
}
