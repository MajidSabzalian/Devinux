import { LayoutNode } from './LayoutNode.js';
/**
 * A leaf container showing one or more tabbed panels.
 *
 * Tool groups use kind "tool"; the center workspace uses kind "document".
 * A group is deliberately independent from the DOM.
 */
export declare class PanelGroup extends LayoutNode {
    constructor({ id, kind, region, panels, activePanelId }?: {
        activePanelId?: null | undefined;
        kind?: string | undefined;
        panels?: never[] | undefined;
        region?: string | undefined;
    });
    get activePanel(): any;
    get isEmpty(): boolean;
    get hasDocumentPanels(): any;
    addPanel(panel: any, index?: any): any;
    removePanel(panel: any): any;
    setActive(panelOrId: any): any;
    indexOf(panel: any): any;
    getMinWidth(): number;
    getMinHeight(): number;
    getMaxWidth(): number;
    getMaxHeight(): number;
    /** True when this group is safe to remove from the tree. */
    canPrune(): boolean;
}
