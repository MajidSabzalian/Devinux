// @ts-nocheck
// Devinux UI Toolkit - Dock internal module
// Ported from the Dock docking framework; runtime code is kept unchanged and
// intentionally not type-checked here. The public face is devinuxDockManager.
let nodeSequence = 0;
/** Unique id factory for layout nodes. */
export function createNodeId(prefix = 'node') {
    return `${prefix}-${++nodeSequence}`;
}
/**
 * Base class for every node in the docking tree.
 * A node is either a SplitNode or a PanelGroup.
 */
export class LayoutNode {
    constructor({ id, region = 'none' } = {}) {
        this.id = id || createNodeId('node');
        this.type = 'node';
        /** @type {LayoutNode|null} */
        this.parent = null;
        this.region = region;
    }
    /** Walk to the root of the tree. */
    get root() {
        let node = this;
        while (node.parent)
            node = node.parent;
        return node;
    }
    isDescendantOf(candidate) {
        let node = this.parent;
        while (node) {
            if (node === candidate)
                return true;
            node = node.parent;
        }
        return false;
    }
    detach() {
        if (this.parent)
            this.parent.removeChild(this);
        return this;
    }
    /** Depth-first traversal including this node. */
    walk(visitor) {
        visitor(this);
        if (this.type === 'split') {
            for (const child of this.children)
                child.walk(visitor);
        }
    }
}
//# sourceMappingURL=LayoutNode.js.map