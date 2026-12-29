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
export declare function isDirection(value: any): boolean;
/**
 * Resolve the requested direction against the container's computed style.
 * @param {Element|null|undefined} container
 * @param {'ltr'|'rtl'|'auto'} [requested]
 * @returns {Direction}
 */
export declare function resolveDirection(container: any, requested?: string): string;
/**
 * Swap physical left and right for RTL. Top, bottom and center are unchanged.
 * The operation is its own inverse, so the same helper converts a visual drop
 * side to a logical tree side and back.
 * @param {string} side
 * @param {Direction} direction
 * @returns {string}
 */
export declare function mirrorSide(side: any, direction: any): any;
/**
 * Invert a horizontal pointer delta in RTL. Vertical deltas are unaffected
 * because the vertical axis is not mirrored by `dir="rtl"`.
 * @param {number} delta
 * @param {boolean} horizontal
 * @param {Direction} direction
 * @returns {number}
 */
export declare function orientHorizontalDelta(delta: any, horizontal: any, direction: any): any;
