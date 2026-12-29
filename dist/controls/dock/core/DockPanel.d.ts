declare const REGIONS: Set<string>;
/**
 * A tool window or an editor document.
 *
 * The panel owns metadata only. The actual DOM content is resolved and cached by
 * the DockManager, which keeps serialization independent from live DOM nodes.
 */
export declare class DockPanel {
    #private;
    constructor(config?: {});
    /** Whether this panel may be placed in a region (not a group kind check). */
    allowsRegion(region: any): any;
    /** Whether this panel may be docked into the supplied group. */
    canDockToGroup(group: any): boolean;
    setActive(active: any): void;
    /** Runtime state flags kept in sync by the manager. */
    setState(state: any): void;
    /** Stable, content-free descriptor used by the layout serializer. */
    toDescriptor(): {
        id: any;
        title: any;
        icon: any;
        kind: any;
        tooltip: any;
        minWidth: any;
        minHeight: any;
        maxWidth: any;
        maxHeight: any;
        closable: any;
        floatable: any;
        autoHideable: any;
        allowedPositions: any[];
        pinned: any;
        dirty: any;
        lastRegion: any;
        position: any;
        size: any;
    };
    /** Apply metadata from a serialized descriptor. Content is never touched. */
    applyDescriptor(descriptor: any): void;
}
export { REGIONS };
