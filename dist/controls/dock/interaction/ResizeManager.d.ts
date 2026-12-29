/**
 * Pointer + keyboard resizing for split nodes.
 *
 * During a drag only inline flex-basis values are changed. The tree is updated
 * once on pointer-up, which keeps interaction smooth and avoids layout churn.
 */
export declare class ResizeManager {
    #private;
    constructor(manager: any);
    /** Bind a rendered splitter element created by DockRenderer. */
    attach(splitter: any, { split, beforeIndex, afterIndex, beforeEl, afterEl }: {
        afterEl: any;
        afterIndex: any;
        beforeEl: any;
        beforeIndex: any;
        split: any;
    }): void;
    cancel(): void;
    destroy(): void;
}
