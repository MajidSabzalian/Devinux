import { LayoutNode } from './LayoutNode.js';
/**
 * A resizable split container.
 *
 * direction "horizontal" arranges children left-to-right (vertical splitter),
 * "vertical" arranges children top-to-bottom (horizontal splitter).
 * Size values are proportional flex weights, never hardcoded pixels.
 */
export declare class SplitNode extends LayoutNode {
    constructor({ id, direction, region, children, sizes }?: {
        children?: never[] | undefined;
        direction?: string | undefined;
        region?: string | undefined;
        sizes?: never[] | undefined;
    });
    addChild(node: any, size?: number, index?: any): this;
    removeChild(node: any): boolean;
    replaceChild(oldNode: any, newNode: any): this;
    setChildSize(node: any, size: any): void;
    normalizeSizes(): this;
    /** Minimum width of this subtree. */
    getMinWidth(): any;
    getMinHeight(): any;
    getMaxWidth(): any;
    getMaxHeight(): any;
}
