// @ts-nocheck
// Devinux UI Toolkit - Dock internal module
// Ported from the Dock docking framework; runtime code is kept unchanged and
// intentionally not type-checked here. The public face is devinuxDockManager.
/**
 * Layout direction helpers.
 *
 * Region names and tree order are logical: the first child of a horizontal
 * split is the "left" child and regions keep their left/right identity when a
 * layout is saved. Direction only changes how those logical sides are drawn:
 * with `dir="rtl"` the browser mirrors the grid and flex rows, so the logical
 * left side is rendered on the right edge. Pointer hit-testing works in
 * physical coordinates and is converted with `mirrorSide`.
 */
/** @typedef {'ltr'|'rtl'} Direction */
/** @param {unknown} value @returns {value is Direction} */
export function isDirection(value) {
    return value === 'ltr' || value === 'rtl';
}
/**
 * Resolve the requested direction against the container's computed style.
 * @param {Element|null|undefined} container
 * @param {'ltr'|'rtl'|'auto'} [requested]
 * @returns {Direction}
 */
export function resolveDirection(container, requested = 'auto') {
    if (isDirection(requested))
        return requested;
    if (!container || typeof getComputedStyle !== 'function')
        return 'ltr';
    return getComputedStyle(container).direction === 'rtl' ? 'rtl' : 'ltr';
}
/**
 * Swap physical left and right for RTL. Top, bottom and center are unchanged.
 * The operation is its own inverse, so the same helper converts a visual drop
 * side to a logical tree side and back.
 * @param {string} side
 * @param {Direction} direction
 * @returns {string}
 */
export function mirrorSide(side, direction) {
    if (direction !== 'rtl')
        return side;
    if (side === 'left')
        return 'right';
    if (side === 'right')
        return 'left';
    return side;
}
/**
 * Invert a horizontal pointer delta in RTL. Vertical deltas are unaffected
 * because the vertical axis is not mirrored by `dir="rtl"`.
 * @param {number} delta
 * @param {boolean} horizontal
 * @param {Direction} direction
 * @returns {number}
 */
export function orientHorizontalDelta(delta, horizontal, direction) {
    return horizontal && direction === 'rtl' ? -delta : delta;
}
//# sourceMappingURL=direction.js.map