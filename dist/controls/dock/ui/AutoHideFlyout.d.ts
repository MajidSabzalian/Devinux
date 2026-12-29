/** Animated flyout used by auto-hidden panels. */
export declare class AutoHideFlyout {
    #private;
    constructor(manager: any, host: any);
    get panelId(): any;
    open(panel: any, side: any): void;
    close(immediate?: boolean): void;
    destroy(): void;
}
