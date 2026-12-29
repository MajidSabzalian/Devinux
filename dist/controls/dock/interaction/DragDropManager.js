// @ts-nocheck
// Devinux UI Toolkit - Dock internal module
// Ported from the Dock docking framework; runtime code is kept unchanged and
// intentionally not type-checked here. The public face is devinuxDockManager.
const DRAG_THRESHOLD = 4;
const EDGE_INSET = 30;
/**
 * Pointer-driven panel/tab dragging and drop-target resolution.
 *
 * A custom pointer loop (instead of HTML5 drag and drop) gives us reliable
 * pointer capture, Escape cancellation, cross-container dragging and precise
 * docking guides.
 */
export class DragDropManager {
    constructor(manager, guide) {
        this.manager = manager;
        this.guide = guide;
        this.source = null;
        this.started = false;
        this.target = null;
        this.external = null;
        this._suppressClicksUntil = 0;
        this._onPointerMove = this.#onPointerMove.bind(this);
        this._onPointerUp = this.#onPointerUp.bind(this);
        this._onPointerCancel = this.#onPointerCancel.bind(this);
        this._onKeyDown = this.#onKeyDown.bind(this);
        this._onClickCapture = (event) => {
            if (performance.now() < this._suppressClicksUntil) {
                event.preventDefault();
                event.stopPropagation();
            }
        };
        document.addEventListener('click', this._onClickCapture, true);
    }
    get isDragging() {
        return Boolean(this.source && this.started);
    }
    /** Begin a drag from a tab or panel header. */
    begin(event, panel, sourceGroup, sourceEl) {
        if (event.button !== 0 || this.source)
            return;
        this.source = {
            panel,
            group: sourceGroup,
            element: sourceEl,
            pointerId: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
        };
        this.started = false;
        this.target = null;
        try {
            sourceEl.setPointerCapture?.(event.pointerId);
        }
        catch {
            /* ignore */
        }
        window.addEventListener('pointermove', this._onPointerMove, true);
        window.addEventListener('pointerup', this._onPointerUp, true);
        window.addEventListener('pointercancel', this._onPointerCancel, true);
        window.addEventListener('keydown', this._onKeyDown, true);
    }
    #onPointerMove(event) {
        const source = this.source;
        if (!source)
            return;
        const dx = event.clientX - source.startX;
        const dy = event.clientY - source.startY;
        if (!this.started) {
            if (Math.hypot(dx, dy) < DRAG_THRESHOLD)
                return;
            this.started = true;
            this.#startVisuals();
        }
        event.preventDefault();
        this.#update(event.clientX, event.clientY);
    }
    #startVisuals() {
        const { panel, element } = this.source;
        document.body.classList.add('dock-dragging');
        element?.classList.add('is-drag-source');
        this.manager.contextMenu.hide();
        this.manager._hideAutoHideFlyout?.();
        this.guide.begin(this.#layoutRectRelative());
        this.manager.renderer.showDragGhost(panel, this.source.startX, this.source.startY);
        this.manager._onDragStarted?.(panel);
    }
    #update(x, y) {
        const source = this.source;
        if (!source)
            return;
        const target = this.#resolve(x, y, source.panel);
        this.target = target;
        this.manager.renderer.updateDragGhost(x, y, {
            floating: target?.kind === 'outside' && source.panel.floatable && this.manager.options.allowFloating,
            invalid: !target || target.kind === 'invalid',
        });
        this.#showGuide(target);
    }
    #resolve(x, y, panel) {
        const workspace = this.manager.renderer.getWorkspaceRect();
        if (!workspace)
            return { kind: 'outside' };
        const inWorkspace = x >= workspace.left && x <= workspace.right && y >= workspace.top && y <= workspace.bottom;
        if (!inWorkspace)
            return { kind: 'outside' };
        const tabBars = this.manager.renderer.getTabBarRects();
        const rtl = this.manager.direction === 'rtl';
        for (const tabBar of tabBars) {
            if (!this.manager._isCompatible(panel, tabBar.group))
                continue;
            const r = tabBar.rect.absolute;
            if (x < r.left || x > r.right || y < r.top || y > r.bottom)
                continue;
            let index = tabBar.tabsAbsolute.length;
            for (let i = 0; i < tabBar.tabsAbsolute.length; i += 1) {
                const tab = tabBar.tabsAbsolute[i];
                const midpoint = tab.left + tab.width / 2;
                if (rtl ? x > midpoint : x < midpoint) {
                    index = i;
                    break;
                }
            }
            return { kind: 'tab', group: tabBar.group, index, tabBar };
        }
        const layout = this.manager.renderer.getLayoutRect();
        if (!layout)
            return { kind: 'invalid' };
        const inLayout = x >= layout.left && x <= layout.right && y >= layout.top && y <= layout.bottom;
        if (inLayout && panel.kind === 'tool') {
            if (x - layout.left <= EDGE_INSET)
                return { kind: 'edge', region: 'left' };
            if (layout.right - x <= EDGE_INSET)
                return { kind: 'edge', region: 'right' };
            if (y - layout.top <= EDGE_INSET)
                return { kind: 'edge', region: 'top' };
            if (layout.bottom - y <= EDGE_INSET)
                return { kind: 'edge', region: 'bottom' };
        }
        const groups = this.manager.renderer
            .getGroupRects()
            .filter((entry) => this.manager._isCompatible(panel, entry.group))
            .sort((a, b) => a.rect.width * a.rect.height - b.rect.width * b.rect.height);
        for (const entry of groups) {
            const r = entry.rect.absolute;
            if (x < r.left || x > r.right || y < r.top || y > r.bottom)
                continue;
            const nx = (x - r.left) / Math.max(1, r.width);
            const ny = (y - r.top) / Math.max(1, r.height);
            const center = nx > 0.28 && nx < 0.72 && ny > 0.28 && ny < 0.72;
            if (center)
                return { kind: 'group', group: entry.group, side: 'center', rect: entry.rect };
            const distances = {
                left: nx,
                right: 1 - nx,
                top: ny,
                bottom: 1 - ny,
            };
            const side = Object.entries(distances).sort((a, b) => a[1] - b[1])[0][0];
            if (!panel.allowsRegion(entry.group.region))
                return { kind: 'invalid' };
            return { kind: 'group', group: entry.group, side, rect: entry.rect };
        }
        return { kind: 'invalid' };
    }
    #showGuide(target) {
        if (!target || target.kind === 'outside' || target.kind === 'invalid') {
            this.guide.begin(this.#layoutRectRelative());
            return;
        }
        if (target.kind === 'edge') {
            this.guide.showEdge(target.region, this.#layoutRectRelative());
            return;
        }
        if (target.kind === 'tab') {
            const workspace = this.manager.renderer.getWorkspaceRect();
            if (!workspace)
                return;
            const bar = target.tabBar;
            const tabs = bar.tabsAbsolute;
            const rtl = this.manager.direction === 'rtl';
            let x = rtl ? bar.rect.absolute.right - 4 : bar.rect.absolute.left + 4;
            if (tabs.length) {
                if (target.index >= tabs.length) {
                    x = rtl ? tabs[tabs.length - 1].left - 4 : tabs[tabs.length - 1].right + 4;
                }
                else if (target.index > 0) {
                    x = rtl ? tabs[target.index].right : tabs[target.index].left;
                }
                else {
                    x = rtl ? tabs[0].right + 2 : tabs[0].left - 2;
                }
            }
            this.guide.showTabInsertion(x - workspace.left, bar.rect.absolute.top - workspace.top, bar.rect.absolute.height);
            return;
        }
        if (target.kind === 'group') {
            this.guide.showGroup(target.rect, target.side);
        }
    }
    #layoutRectRelative() {
        const workspace = this.manager.renderer.getWorkspaceRect();
        const layout = this.manager.renderer.getLayoutRect();
        if (!workspace || !layout)
            return null;
        return {
            left: layout.left - workspace.left,
            top: layout.top - workspace.top,
            width: layout.width,
            height: layout.height,
        };
    }
    #onPointerUp(event) {
        const source = this.source;
        if (!source)
            return;
        const started = this.started;
        const target = this.target;
        const clientX = event.clientX;
        const clientY = event.clientY;
        this.#cleanup();
        if (!started)
            return;
        this._suppressClicksUntil = performance.now() + 250;
        if (target && (target.kind === 'tab' || target.kind === 'group' || target.kind === 'edge')) {
            this.manager._applyDrop(source.panel, target, { sourceGroup: source.group });
        }
        else if (target?.kind === 'outside' && source.panel.floatable && this.manager.options.allowFloating) {
            const bounds = {
                x: Math.max(8, Math.min(window.innerWidth - 320, clientX - 90)),
                y: Math.max(8, Math.min(window.innerHeight - 180, clientY - 18)),
                width: 360,
                height: 280,
            };
            this.manager.floatPanel(source.panel.id, bounds);
        }
    }
    #onPointerCancel() {
        this.#cleanup();
    }
    #onKeyDown(event) {
        if (event.key === 'Escape' && this.source) {
            event.preventDefault();
            this.#cleanup();
        }
    }
    #cleanup() {
        const source = this.source;
        document.body.classList.remove('dock-dragging');
        source?.element?.classList.remove('is-drag-source');
        if (source?.element?.hasPointerCapture?.(source.pointerId)) {
            try {
                source.element.releasePointerCapture(source.pointerId);
            }
            catch {
                /* ignore */
            }
        }
        window.removeEventListener('pointermove', this._onPointerMove, true);
        window.removeEventListener('pointerup', this._onPointerUp, true);
        window.removeEventListener('pointercancel', this._onPointerCancel, true);
        window.removeEventListener('keydown', this._onKeyDown, true);
        this.guide.clear();
        this.manager.renderer.hideDragGhost();
        this.source = null;
        this.started = false;
        this.target = null;
        this.manager._onDragEnded?.();
    }
    /* ------------------------------------------------------------------ */
    /* Floating window docking preview                                     */
    /* ------------------------------------------------------------------ */
    previewExternal(panel, x, y) {
        if (!this.external) {
            this.external = { panel };
            this.guide.begin(this.#layoutRectRelative());
        }
        const target = this.#resolve(x, y, panel);
        this.target = target;
        this.#showGuide(target);
        return target;
    }
    endExternal() {
        const target = this.target;
        this.guide.clear();
        this.external = null;
        this.target = null;
        return target;
    }
    cancelExternal() {
        this.guide.clear();
        this.external = null;
        this.target = null;
    }
    destroy() {
        this.#cleanup();
        document.removeEventListener('click', this._onClickCapture, true);
        this.manager = null;
        this.guide = null;
    }
}
//# sourceMappingURL=DragDropManager.js.map