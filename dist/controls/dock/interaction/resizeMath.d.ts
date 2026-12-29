/**
 * Pure split-resize math.
 *
 * Split sizes are stored as proportional weights, but a drag works in pixels.
 * The helpers below keep a pair of neighbours inside their min/max constraints
 * without ever leaving the parent: the pair total is fixed, so clamping one
 * side implicitly clamps the other.
 */
/**
 * @typedef {{ minA: number, minB: number, maxA: number, maxB: number }} PairBounds
 * @typedef {{ min: number, max: number }} SideBounds
 */
/**
 * Build the clamps for a neighbouring pair. When the workspace is narrower
 * than the sum of both minimums, minimums cannot be honoured without freezing
 * the splitter, so they are dropped for this pair: the pointer stays free and
 * the pair still exactly fills the parent (content scrolls or clips instead of
 * overflowing).
 *
 * @param {SideBounds} a
 * @param {SideBounds} b
 * @param {number} total
 * @returns {PairBounds}
 */
export declare function pairBounds(a: any, b: any, total: any): {
    minA: number;
    minB: number;
    maxA: number;
    maxB: number;
};
/**
 * Clamp side A so that both A and B stay inside their constraints and the pair
 * never exceeds `total`.
 *
 * @param {number} sizeA
 * @param {number} total
 * @param {PairBounds} bounds
 * @returns {number}
 */
export declare function clampPairSize(sizeA: any, total: any, bounds: any): number;
/**
 * Scale relative weights into flex-grow factors whose sum is exactly `total`.
 *
 * CSS Flexbox only distributes the full free space when the grow factors sum
 * to at least 1; below that it hands out just that fraction of the space. Stored
 * sizes are relative weights that may sum to less than one, so they must be
 * rescaled before being used as flex-grow values.
 *
 * @param {number[]} weights
 * @param {number} [total]
 * @returns {number[]}
 */
export declare function normalizeGrowWeights(weights: any, total?: number): any;
/**
 * Convert the committed pixel split back into proportional weights while
 * preserving the combined weight of the pair.
 *
 * @param {number[]} sizes
 * @param {number} beforeIndex
 * @param {number} afterIndex
 * @param {number} sizeA
 * @param {number} total
 * @returns {number[]}
 */
export declare function commitPairSizes(sizes: any, beforeIndex: any, afterIndex: any, sizeA: any, total: any): any[];
