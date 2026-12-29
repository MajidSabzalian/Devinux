// @ts-nocheck
// Devinux UI Toolkit - Dock internal module
// Ported from the Dock docking framework; runtime code is kept unchanged and
// intentionally not type-checked here. The public face is devinuxDockManager.
import { orientHorizontalDelta } from '../core/direction.js';
import { clampPairSize, commitPairSizes, pairBounds } from './resizeMath.js';
/**
 * Pointer + keyboard resizing for split nodes.
 *
 * During a drag only inline flex-basis values are changed. The tree is updated
 * once on pointer-up, which keeps interaction smooth and avoids layout churn.
 */
export class ResizeManager {
    constructor(manager) {
        this.manager = manager;
        this.active = null;
        this._onPointerMove = this.#onPointerMove.bind(this);
        this._onPointerUp = this.#onPointerUp.bind(this);
        this._onPointerCancel = this.#onPointerCancel.bind(this);
    }
    /** Bind a rendered splitter element created by DockRenderer. */
    attach(splitter, { split, beforeIndex, afterIndex, beforeEl, afterEl }) {
        if (!splitter || !split || !beforeEl || !afterEl)
            return;
        const orientation = split.direction === 'horizontal' ? 'vertical' : 'horizontal';
        splitter.setAttribute('role', 'separator');
        splitter.setAttribute('aria-orientation', orientation);
        splitter.setAttribute('aria-label', 'Resize panels');
        splitter.tabIndex = 0;
        splitter.title = 'Drag to resize. Double-click to equalize.';
        splitter.addEventListener('pointerdown', (event) => {
            if (event.button !== 0)
                return;
            event.preventDefault();
            event.stopPropagation();
            this.#start(event, splitter, split, beforeIndex, afterIndex, beforeEl, afterEl);
        });
        splitter.addEventListener('keydown', (event) => {
            this.#onKeyDown(event, splitter, split, beforeIndex, afterIndex, beforeEl, afterEl);
        });
        splitter.addEventListener('dblclick', (event) => {
            event.preventDefault();
            event.stopPropagation();
            this.manager._equalizeSplit(split);
        });
        this.#updateAria(splitter, split, beforeEl, afterEl);
    }
    #start(event, splitter, split, beforeIndex, afterIndex, beforeEl, afterEl) {
        this.cancel();
        const horizontal = split.direction === 'horizontal';
        const rectA = beforeEl.getBoundingClientRect();
        const rectB = afterEl.getBoundingClientRect();
        const startA = horizontal ? rectA.width : rectA.height;
        const startB = horizontal ? rectB.width : rectB.height;
        const total = startA + startB;
        if (total <= 0)
            return;
        const bounds = this.#bounds(split, beforeIndex, afterIndex, horizontal, total);
        const originalA = beforeEl.style.flex;
        const originalB = afterEl.style.flex;
        // Freeze every other sibling to its current pixel size for the duration of
        // the drag. Otherwise the untouched siblings keep their grow weights, and
        // when those weights sum to less than one the browser distributes only a
        // fraction of the free space, collapsing the first/last panel mid-drag.
        const frozen = [];
        const parent = beforeEl.parentElement;
        if (parent) {
            for (const el of parent.children) {
                if (el === beforeEl || el === afterEl || el.classList.contains('dock-splitter'))
                    continue;
                const rect = el.getBoundingClientRect();
                frozen.push({ el, flex: el.style.flex, size: horizontal ? rect.width : rect.height });
            }
            for (const item of frozen)
                item.el.style.flex = `0 0 ${item.size}px`;
        }
        this.active = {
            splitter,
            split,
            beforeIndex,
            afterIndex,
            beforeEl,
            afterEl,
            horizontal,
            pointerId: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            startA,
            startB,
            total,
            bounds,
            originalA,
            originalB,
            frozen,
            moved: false,
        };
        try {
            splitter.setPointerCapture(event.pointerId);
        }
        catch {
            /* pointer capture is best effort */
        }
        splitter.classList.add('is-active');
        document.body.classList.add(horizontal ? 'dock-resize-x' : 'dock-resize-y');
        window.addEventListener('pointermove', this._onPointerMove, true);
        window.addEventListener('pointerup', this._onPointerUp, true);
        window.addEventListener('pointercancel', this._onPointerCancel, true);
    }
    #onPointerMove(event) {
        const state = this.active;
        if (!state)
            return;
        event.preventDefault();
        const rawDelta = state.horizontal ? event.clientX - state.startX : event.clientY - state.startY;
        // In RTL the first (DOM) child is visually on the right, so a pointer move
        // to the right must shrink it rather than grow it.
        const delta = orientHorizontalDelta(rawDelta, state.horizontal, this.manager.direction);
        const sizeA = clampPairSize(state.startA + delta, state.total, state.bounds);
        const sizeB = state.total - sizeA;
        if (Math.abs(sizeA - state.startA) < 0.5)
            return;
        state.moved = true;
        state.lastA = sizeA;
        state.lastB = sizeB;
        state.beforeEl.style.flex = `0 0 ${sizeA}px`;
        state.afterEl.style.flex = `0 0 ${sizeB}px`;
    }
    #onPointerUp() {
        const state = this.active;
        if (!state)
            return;
        const { beforeEl, afterEl, originalA, originalB, frozen, split, beforeIndex, afterIndex, moved } = state;
        this.#cleanupVisual(state);
        this.active = null;
        beforeEl.style.flex = originalA;
        afterEl.style.flex = originalB;
        for (const item of frozen)
            item.el.style.flex = item.flex;
        if (!moved)
            return;
        const total = (state.lastA ?? state.startA) + (state.lastB ?? state.startB);
        if (total <= 0)
            return;
        const newSizes = commitPairSizes(split.sizes, beforeIndex, afterIndex, state.lastA ?? state.startA, total);
        this.manager._commitSplitSizes(split, newSizes);
    }
    #onPointerCancel() {
        const state = this.active;
        if (!state)
            return;
        state.beforeEl.style.flex = state.originalA;
        state.afterEl.style.flex = state.originalB;
        for (const item of state.frozen)
            item.el.style.flex = item.flex;
        this.#cleanupVisual(state);
        this.active = null;
    }
    #cleanupVisual(state) {
        state.splitter.classList.remove('is-active');
        document.body.classList.remove('dock-resize-x', 'dock-resize-y');
        window.removeEventListener('pointermove', this._onPointerMove, true);
        window.removeEventListener('pointerup', this._onPointerUp, true);
        window.removeEventListener('pointercancel', this._onPointerCancel, true);
        try {
            state.splitter.releasePointerCapture?.(state.pointerId);
        }
        catch {
            /* ignore */
        }
    }
    #onKeyDown(event, splitter, split, beforeIndex, afterIndex, beforeEl, afterEl) {
        // The renderer replaces splitters after every committed resize, so a stale
        // element must never drive another calculation (its rects are all zero).
        if (!splitter.isConnected)
            return;
        const horizontal = split.direction === 'horizontal';
        const negative = horizontal ? 'ArrowLeft' : 'ArrowUp';
        const positive = horizontal ? 'ArrowRight' : 'ArrowDown';
        let delta = 0;
        if (event.key === negative)
            delta = -16;
        else if (event.key === positive)
            delta = 16;
        else if (event.key === 'Home' || event.key === 'End') {
            event.preventDefault();
            this.manager._equalizeSplit(split);
            this.#refocus(split.id);
            return;
        }
        else {
            return;
        }
        event.preventDefault();
        event.stopPropagation();
        const rectA = beforeEl.getBoundingClientRect();
        const rectB = afterEl.getBoundingClientRect();
        const sizeA = horizontal ? rectA.width : rectA.height;
        const sizeB = horizontal ? rectB.width : rectB.height;
        const total = sizeA + sizeB;
        if (total <= 0)
            return;
        const oriented = orientHorizontalDelta(delta, horizontal, this.manager.direction);
        const bounds = this.#bounds(split, beforeIndex, afterIndex, horizontal, total);
        const nextA = clampPairSize(sizeA + oriented, total, bounds);
        const newSizes = commitPairSizes(split.sizes, beforeIndex, afterIndex, nextA, total);
        this.manager._commitSplitSizes(split, newSizes);
        this.#refocus(split.id);
    }
    /** Keep keyboard focus on the splitter after a full re-render. */
    #refocus(splitId) {
        const next = this.manager.renderer.root?.querySelector(`.dock-splitter[data-split-id="${splitId}"]`);
        next?.focus({ preventScroll: true });
    }
    #bounds(split, beforeIndex, afterIndex, horizontal, total) {
        const a = this.#readSide(split.children[beforeIndex], horizontal);
        const b = this.#readSide(split.children[afterIndex], horizontal);
        return pairBounds(a, b, total);
    }
    #readSide(node, horizontal) {
        const min = Number(node?.[horizontal ? 'getMinWidth' : 'getMinHeight']?.() ?? 0);
        const max = Number(node?.[horizontal ? 'getMaxWidth' : 'getMaxHeight']?.() ?? Infinity);
        return {
            min: Number.isFinite(min) ? Math.max(0, min) : 0,
            max: Number.isFinite(max) ? Math.max(0, max) : Infinity,
        };
    }
    #updateAria(splitter, split, beforeEl, afterEl) {
        const horizontal = split.direction === 'horizontal';
        const rectA = beforeEl.getBoundingClientRect();
        const rectB = afterEl.getBoundingClientRect();
        const a = horizontal ? rectA.width : rectA.height;
        const b = horizontal ? rectB.width : rectB.height;
        const total = a + b;
        const percent = total > 0 ? Math.round((a / total) * 100) : 50;
        splitter.setAttribute('aria-valuemin', '0');
        splitter.setAttribute('aria-valuemax', '100');
        splitter.setAttribute('aria-valuenow', String(percent));
    }
    cancel() {
        if (this.active)
            this.#onPointerCancel();
    }
    destroy() {
        this.cancel();
        this.manager = null;
    }
}
//# sourceMappingURL=ResizeManager.js.map