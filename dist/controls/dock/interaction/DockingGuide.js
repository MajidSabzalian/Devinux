// @ts-nocheck
// Devinux UI Toolkit - Dock internal module
// Ported from the Dock docking framework; runtime code is kept unchanged and
// intentionally not type-checked here. The public face is devinuxDockManager.
import { createIcon } from '../ui/Icons.js';
const SIDE_ICONS = {
    left: 'arrowLeft',
    right: 'arrowRight',
    top: 'arrowUp',
    bottom: 'arrowDown',
};
/**
 * Visual Studio style docking guides.
 *
 * Shows a five-way compass over a target group (tab + four split directions),
 * thin outer targets for the main container, and a tab insertion caret.
 */
export class DockingGuide {
    constructor(layer, workspace) {
        this.layer = layer;
        this.workspace = workspace;
        this.layoutRect = null;
        this.selected = null;
        this.#build();
    }
    #build() {
        const group = document.createElement('div');
        group.className = 'dock-guide-group';
        group.hidden = true;
        for (const side of ['left', 'right', 'top', 'bottom', 'center']) {
            const zone = document.createElement('div');
            zone.className = `dock-guide-zone dock-guide-zone--${side}`;
            zone.dataset.side = side;
            zone.title =
                side === 'center'
                    ? 'Dock as tab'
                    : `Dock ${side === 'left' ? 'to the left' : side === 'right' ? 'to the right' : side === 'top' ? 'above' : 'below'}`;
            zone.appendChild(createIcon(side === 'center' ? 'dockTab' : SIDE_ICONS[side], side === 'center' ? 22 : 18));
            group.appendChild(zone);
        }
        const edges = document.createElement('div');
        edges.className = 'dock-guide-edges';
        edges.hidden = true;
        for (const side of ['top', 'left', 'right', 'bottom']) {
            const edge = document.createElement('div');
            edge.className = `dock-guide-edge dock-guide-edge--${side}`;
            edge.dataset.side = side;
            edge.appendChild(createIcon(SIDE_ICONS[side], 16));
            edge.appendChild(document.createTextNode(` Dock ${side[0].toUpperCase()}${side.slice(1)}`));
            edges.appendChild(edge);
        }
        const tabLine = document.createElement('div');
        tabLine.className = 'dock-guide-tabinsert';
        tabLine.hidden = true;
        this.groupEl = group;
        this.edgesEl = edges;
        this.tabLineEl = tabLine;
        this.layer.append(edges, group, tabLine);
    }
    /** Start a drag and show the dimmed outer targets. */
    begin(layoutRect) {
        this.layoutRect = layoutRect;
        this.#positionEdges(layoutRect);
        this.edgesEl.hidden = false;
        this.edgesEl.classList.remove('is-active');
        this.groupEl.hidden = true;
        this.tabLineEl.hidden = true;
        this.selected = null;
    }
    /** Highlight a five-way group target. rect is relative to the workspace. */
    showGroup(rect, side) {
        const group = this.groupEl;
        group.hidden = false;
        this.tabLineEl.hidden = true;
        this.selected = side;
        const w = rect.width;
        const h = rect.height;
        const edgeX = Math.round(w * 0.26);
        const edgeY = Math.round(h * 0.26);
        const zones = {
            left: { left: 0, top: 0, width: edgeX, height: h },
            right: { left: w - edgeX, top: 0, width: edgeX, height: h },
            top: { left: edgeX, top: 0, width: w - edgeX * 2, height: edgeY },
            bottom: { left: edgeX, top: h - edgeY, width: w - edgeX * 2, height: edgeY },
            center: { left: edgeX, top: edgeY, width: w - edgeX * 2, height: h - edgeY * 2 },
        };
        group.style.left = `${rect.left}px`;
        group.style.top = `${rect.top}px`;
        group.style.width = `${w}px`;
        group.style.height = `${h}px`;
        for (const [name, box] of Object.entries(zones)) {
            const el = group.querySelector(`[data-side="${name}"]`);
            el.style.left = `${box.left}px`;
            el.style.top = `${box.top}px`;
            el.style.width = `${box.width}px`;
            el.style.height = `${box.height}px`;
            el.classList.toggle('is-selected', name === side);
        }
        this.edgesEl.classList.add('is-dimmed');
        this.edgesEl.classList.remove('is-active');
        for (const edge of this.edgesEl.children)
            edge.classList.remove('is-selected');
    }
    /** Highlight an outer docking region. */
    showEdge(region, layoutRect = this.layoutRect) {
        if (layoutRect)
            this.layoutRect = layoutRect;
        this.groupEl.hidden = true;
        this.tabLineEl.hidden = true;
        this.edgesEl.hidden = false;
        this.edgesEl.classList.remove('is-dimmed');
        this.edgesEl.classList.add('is-active');
        this.selected = region;
        this.#positionEdges(this.layoutRect);
        for (const edge of this.edgesEl.children) {
            edge.classList.toggle('is-selected', edge.dataset.side === region);
        }
    }
    /** Show a tab insertion caret (workspace coordinates). */
    showTabInsertion(x, top, height) {
        this.groupEl.hidden = true;
        this.edgesEl.hidden = false;
        this.edgesEl.classList.add('is-dimmed');
        for (const edge of this.edgesEl.children)
            edge.classList.remove('is-selected');
        this.tabLineEl.hidden = false;
        this.tabLineEl.style.left = `${Math.round(x)}px`;
        this.tabLineEl.style.top = `${Math.round(top)}px`;
        this.tabLineEl.style.height = `${Math.round(height)}px`;
        this.selected = 'tab';
    }
    #positionEdges(rect) {
        if (!rect)
            return;
        const size = 26;
        const left = this.edgesEl.querySelector('[data-side="left"]');
        const right = this.edgesEl.querySelector('[data-side="right"]');
        const top = this.edgesEl.querySelector('[data-side="top"]');
        const bottom = this.edgesEl.querySelector('[data-side="bottom"]');
        left.style.cssText = `left:${rect.left}px;top:${rect.top}px;width:${size}px;height:${rect.height}px;`;
        right.style.cssText = `left:${rect.left + rect.width - size}px;top:${rect.top}px;width:${size}px;height:${rect.height}px;`;
        top.style.cssText = `left:${rect.left + size}px;top:${rect.top}px;width:${rect.width - size * 2}px;height:${size}px;`;
        bottom.style.cssText = `left:${rect.left + size}px;top:${rect.top + rect.height - size}px;width:${rect.width - size * 2}px;height:${size}px;`;
    }
    clear() {
        this.groupEl.hidden = true;
        this.edgesEl.hidden = true;
        this.tabLineEl.hidden = true;
        this.edgesEl.classList.remove('is-active', 'is-dimmed');
        this.selected = null;
    }
    destroy() {
        this.clear();
        this.groupEl.remove();
        this.edgesEl.remove();
        this.tabLineEl.remove();
        this.layer = null;
        this.workspace = null;
    }
}
//# sourceMappingURL=DockingGuide.js.map