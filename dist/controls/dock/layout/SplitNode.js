// @ts-nocheck
// Devinux UI Toolkit - Dock internal module
// Ported from the Dock docking framework; runtime code is kept unchanged and
// intentionally not type-checked here. The public face is devinuxDockManager.
import { LayoutNode, createNodeId } from './LayoutNode.js';
/**
 * A resizable split container.
 *
 * direction "horizontal" arranges children left-to-right (vertical splitter),
 * "vertical" arranges children top-to-bottom (horizontal splitter).
 * Size values are proportional flex weights, never hardcoded pixels.
 */
export class SplitNode extends LayoutNode {
    constructor({ id, direction = 'horizontal', region = 'none', children = [], sizes = [] } = {}) {
        super({ id: id || createNodeId('split'), region });
        this.type = 'split';
        if (direction !== 'horizontal' && direction !== 'vertical') {
            throw new TypeError(`Invalid split direction "${direction}".`);
        }
        this.direction = direction;
        /** @type {LayoutNode[]} */
        this.children = [];
        this.sizes = [];
        /** Structural splits are the fixed root/body scaffolding. */
        this.isStructural = false;
        children.forEach((child, index) => this.addChild(child, sizes[index] ?? 1));
    }
    addChild(node, size = 1, index = this.children.length) {
        if (!node)
            throw new TypeError('Cannot add an empty node.');
        if (node === this || node.isDescendantOf(this)) {
            throw new Error('Cannot insert a node into one of its own descendants.');
        }
        if (node.parent && node.parent !== this)
            node.parent.removeChild(node);
        const safeIndex = Math.max(0, Math.min(index, this.children.length));
        if (node.parent === this) {
            const existing = this.children.indexOf(node);
            if (existing !== -1) {
                this.children.splice(existing, 1);
                this.sizes.splice(existing, 1);
                if (existing < safeIndex)
                    index = safeIndex - 1;
                else
                    index = safeIndex;
            }
        }
        this.children.splice(index, 0, node);
        this.sizes.splice(index, 0, positive(size));
        node.parent = this;
        if (!node.region || node.region === 'none')
            node.region = this.region;
        return this;
    }
    removeChild(node) {
        const index = this.children.indexOf(node);
        if (index === -1)
            return false;
        this.children.splice(index, 1);
        this.sizes.splice(index, 1);
        node.parent = null;
        return true;
    }
    replaceChild(oldNode, newNode) {
        const index = this.children.indexOf(oldNode);
        if (index === -1)
            throw new Error('Node is not a child of this split.');
        if (newNode === oldNode)
            return this;
        const size = this.sizes[index];
        if (newNode.parent)
            newNode.parent.removeChild(newNode);
        this.children[index] = newNode;
        this.sizes[index] = size;
        oldNode.parent = null;
        newNode.parent = this;
        if (!newNode.region || newNode.region === 'none')
            newNode.region = this.region;
        return this;
    }
    setChildSize(node, size) {
        const index = this.children.indexOf(node);
        if (index === -1)
            return;
        this.sizes[index] = positive(size);
    }
    normalizeSizes() {
        let total = 0;
        for (let i = 0; i < this.sizes.length; i += 1) {
            const value = positive(this.sizes[i]);
            this.sizes[i] = value;
            total += value;
        }
        if (total <= 0) {
            const fallback = this.children.length || 1;
            this.sizes = this.children.map(() => 1 / fallback);
        }
        return this;
    }
    /** Minimum width of this subtree. */
    getMinWidth() {
        if (!this.children.length)
            return 0;
        if (this.direction === 'horizontal') {
            return this.children.reduce((sum, child) => sum + child.getMinWidth(), 0);
        }
        return Math.max(...this.children.map((child) => child.getMinWidth()));
    }
    getMinHeight() {
        if (!this.children.length)
            return 0;
        if (this.direction === 'vertical') {
            return this.children.reduce((sum, child) => sum + child.getMinHeight(), 0);
        }
        return Math.max(...this.children.map((child) => child.getMinHeight()));
    }
    getMaxWidth() {
        if (!this.children.length)
            return Infinity;
        if (this.direction === 'horizontal') {
            return this.children.reduce((sum, child) => sum + child.getMaxWidth(), 0);
        }
        return Math.min(...this.children.map((child) => child.getMaxWidth()));
    }
    getMaxHeight() {
        if (!this.children.length)
            return Infinity;
        if (this.direction === 'vertical') {
            return this.children.reduce((sum, child) => sum + child.getMaxHeight(), 0);
        }
        return Math.min(...this.children.map((child) => child.getMaxHeight()));
    }
}
function positive(value) {
    const number = Number(value);
    return Number.isFinite(number) && number > 0 ? number : 0.01;
}
//# sourceMappingURL=SplitNode.js.map