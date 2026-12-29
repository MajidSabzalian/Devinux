// @ts-nocheck
// Devinux UI Toolkit - Dock internal module
// Ported from the Dock docking framework; runtime code is kept unchanged and
// intentionally not type-checked here. The public face is devinuxDockManager.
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
export function pairBounds(a, b, total) {
    const rawMinA = Math.max(0, a.min);
    const rawMinB = Math.max(0, b.min);
    const fits = rawMinA + rawMinB <= total;
    return {
        minA: fits ? rawMinA : 0,
        minB: fits ? rawMinB : 0,
        maxA: Math.max(0, Math.min(a.max, total)),
        maxB: Math.max(0, Math.min(b.max, total)),
    };
}
/**
 * Clamp side A so that both A and B stay inside their constraints and the pair
 * never exceeds `total`.
 *
 * @param {number} sizeA
 * @param {number} total
 * @param {PairBounds} bounds
 * @returns {number}
 */
export function clampPairSize(sizeA, total, bounds) {
    const { minA, minB, maxA, maxB } = bounds;
    const lower = Math.max(0, Math.min(total, Math.max(minA, total - maxB)));
    const upper = Math.max(lower, Math.min(total, Math.min(maxA, total - minB)));
    return Math.min(Math.max(sizeA, lower), upper);
}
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
export function normalizeGrowWeights(weights, total = 1000) {
    const safe = weights.map((weight) => {
        const number = Number(weight);
        return Number.isFinite(number) && number > 0 ? number : 0;
    });
    const sum = safe.reduce((acc, weight) => acc + weight, 0);
    if (sum <= 0)
        return safe.map(() => (safe.length ? total / safe.length : 0));
    return safe.map((weight) => (weight > 0 ? (weight / sum) * total : 0));
}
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
export function commitPairSizes(sizes, beforeIndex, afterIndex, sizeA, total) {
    const next = [...sizes];
    const combined = (sizes[beforeIndex] ?? 1) + (sizes[afterIndex] ?? 1);
    const ratio = total > 0 ? Math.min(1, Math.max(0, sizeA / total)) : 0.5;
    next[beforeIndex] = ratio * combined;
    next[afterIndex] = (1 - ratio) * combined;
    return next;
}
//# sourceMappingURL=resizeMath.js.map