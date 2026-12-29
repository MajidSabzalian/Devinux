/**
 * Pointer-driven panel/tab dragging and drop-target resolution.
 *
 * A custom pointer loop (instead of HTML5 drag and drop) gives us reliable
 * pointer capture, Escape cancellation, cross-container dragging and precise
 * docking guides.
 */
export declare class DragDropManager {
    #private;
    constructor(manager: any, guide: any);
    get isDragging(): boolean;
    /** Begin a drag from a tab or panel header. */
    begin(event: any, panel: any, sourceGroup: any, sourceEl: any): void;
    previewExternal(panel: any, x: any, y: any): {
        kind: string;
        index?: undefined;
        tabBar?: undefined;
        region?: undefined;
        group?: undefined;
        side?: undefined;
        rect?: undefined;
    } | {
        kind: string;
        group: any;
        index: any;
        tabBar: any;
        region?: undefined;
        side?: undefined;
        rect?: undefined;
    } | {
        index?: undefined;
        tabBar?: undefined;
        kind: string;
        region: string;
        group?: undefined;
        side?: undefined;
        rect?: undefined;
    } | {
        index?: undefined;
        tabBar?: undefined;
        region?: undefined;
        kind: string;
        group: any;
        side: string;
        rect: any;
    };
    endExternal(): any;
    cancelExternal(): void;
    destroy(): void;
}
