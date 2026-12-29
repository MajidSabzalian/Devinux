import { SplitNode } from './SplitNode.js';
import { DockContainer } from '../core/DockContainer.js';
import { DocumentContainer } from '../core/DocumentContainer.js';
declare const REGIONS: string[];
/**
 * Owns the docking tree and every structural mutation.
 *
 * The tree is deliberately not five independent region elements: it is a
 * regular split/group tree. The initial five-region IDE layout is simply the
 * starting tree built by createInitialLayout().
 */
export declare class LayoutEngine {
    #private;
    constructor({ createToolContainer, createDocumentContainer, initialSizes, }?: {
        createDocumentContainer?: ((options: any) => DocumentContainer) | undefined;
        createToolContainer?: ((options: any) => DockContainer) | undefined;
        initialSizes?: {} | undefined;
    });
    createInitialLayout(): SplitNode;
    setTree(root: any, regions: any, body?: null): void;
    getRegionRoot(region: any): any;
    isAttached(node: any): boolean;
    getAllGroups(region?: null): any[];
    getAllPanels(): any[];
    findNodeById(id: any): null;
    findGroupOf(panel: any): any;
    getPreferredGroup(region: any): any;
    noteActiveGroup(group: any): void;
    validatePlacement(panel: any, region: any): void;
    dockToRegion(panel: any, region: any): any;
    /**
     * Dock relative to an existing group.
     * @param {import('../core/DockPanel.js').DockPanel} panel
     * @param {import('./PanelGroup.js').PanelGroup} targetGroup
     * @param {'left'|'right'|'top'|'bottom'|'center'} position
     */
    dockRelative(panel: any, targetGroup: any, position?: string): any;
    movePanelToGroup(panel: any, targetGroup: any, index?: number): any;
    validateGroupForPanel(panel: any, group: any): boolean;
    /** Remove a panel from the tree. Returns the group it came from. */
    removePanel(panel: any, { prune }?: {
        prune?: boolean | undefined;
    }): any;
    /** Reorder a tab within its current group. */
    reorderPanel(panel: any, index: any): boolean;
    normalizeAllRegions(): void;
    /** Update a split's adjacent weights after a pointer resize. */
    setSplitSizes(split: any, sizes: any): void;
    /** Reset a split to equal proportions (used by double-clicking a splitter). */
    equalizeSplit(split: any): void;
    getGroupConstraints(group: any): {
        minWidth: any;
        minHeight: any;
        maxWidth: any;
        maxHeight: any;
    };
    getRegionRootIds(): {};
    /** Reconnect region references after a deserialize. */
    resolveRegions(ids: any): void;
}
export { REGIONS };
