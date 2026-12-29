/**
 * Visual Studio style docking guides.
 *
 * Shows a five-way compass over a target group (tab + four split directions),
 * thin outer targets for the main container, and a tab insertion caret.
 */
export declare class DockingGuide {
    #private;
    constructor(layer: any, workspace: any);
    /** Start a drag and show the dimmed outer targets. */
    begin(layoutRect: any): void;
    /** Highlight a five-way group target. rect is relative to the workspace. */
    showGroup(rect: any, side: any): void;
    /** Highlight an outer docking region. */
    showEdge(region: any, layoutRect?: any): void;
    /** Show a tab insertion caret (workspace coordinates). */
    showTabInsertion(x: any, top: any, height: any): void;
    clear(): void;
    destroy(): void;
}
