/** Unique id factory for layout nodes. */
export declare function createNodeId(prefix?: string): string;
/**
 * Base class for every node in the docking tree.
 * A node is either a SplitNode or a PanelGroup.
 */
export declare class LayoutNode {
    constructor({ id, region }?: {
        region?: string | undefined;
    });
    /** Walk to the root of the tree. */
    get root(): this;
    isDescendantOf(candidate: any): boolean;
    detach(): this;
    /** Depth-first traversal including this node. */
    walk(visitor: any): void;
}
