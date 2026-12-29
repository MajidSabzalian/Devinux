// @ts-nocheck
// Devinux UI Toolkit - Dock internal module
// Ported from the Dock docking framework; runtime code is kept unchanged and
// intentionally not type-checked here. The public face is devinuxDockManager.
import { LayoutNode, createNodeId } from './LayoutNode.js';
/**
 * A leaf container showing one or more tabbed panels.
 *
 * Tool groups use kind "tool"; the center workspace uses kind "document".
 * A group is deliberately independent from the DOM.
 */
export class PanelGroup extends LayoutNode {
    constructor({ id, kind = 'tool', region = 'right', panels = [], activePanelId = null } = {}) {
        super({ id: id || createNodeId('group'), region });
        this.type = 'group';
        this.kind = kind === 'document' ? 'document' : 'tool';
        /** @type {import('../core/DockPanel.js').DockPanel[]} */
        this.panels = [];
        this.activePanelId = null;
        this.activePanelId = activePanelId;
        this.panels = [];
        for (const panel of panels)
            this.addPanel(panel);
        if (activePanelId && this.panels.some((panel) => panel.id === activePanelId)) {
            this.activePanelId = activePanelId;
        }
        else {
            this.activePanelId = this.panels[0]?.id ?? null;
        }
        /** @type {HTMLElement|null} populated by the renderer */
        this.element = null;
        /** @type {HTMLElement|null} tab bar element for drag hit-testing */
        this.tabBarElement = null;
    }
    get activePanel() {
        if (!this.activePanelId)
            return this.panels[0] ?? null;
        return this.panels.find((panel) => panel.id === this.activePanelId) ?? this.panels[0] ?? null;
    }
    get isEmpty() {
        return this.panels.length === 0;
    }
    get hasDocumentPanels() {
        return this.panels.length > 0 && this.panels.every((panel) => panel.kind === 'document');
    }
    addPanel(panel, index = this.panels.length) {
        if (!panel)
            throw new TypeError('Cannot add an empty panel.');
        if (this.kind === 'document' && panel.kind !== 'document') {
            throw new Error('Tool panels cannot be added to a document group.');
        }
        if (this.kind === 'tool' && panel.kind === 'document') {
            throw new Error('Documents cannot be added to a tool group.');
        }
        const existing = this.panels.indexOf(panel);
        if (existing !== -1) {
            this.panels.splice(existing, 1);
            if (existing < index)
                index -= 1;
        }
        if (panel.parentGroup && panel.parentGroup !== this) {
            panel.parentGroup.removePanel(panel);
        }
        const safeIndex = Math.max(0, Math.min(index, this.panels.length));
        this.panels.splice(safeIndex, 0, panel);
        panel.parentGroup = this;
        panel.lastRegion = this.region === 'center' ? 'center' : this.region;
        if (!this.activePanelId)
            this.activePanelId = panel.id;
        return panel;
    }
    removePanel(panel) {
        const index = this.panels.indexOf(panel);
        if (index === -1)
            return -1;
        this.panels.splice(index, 1);
        if (panel.parentGroup === this)
            panel.parentGroup = null;
        if (this.activePanelId === panel.id) {
            const next = this.panels[Math.min(index, this.panels.length - 1)] ?? null;
            this.activePanelId = next?.id ?? null;
        }
        return index;
    }
    setActive(panelOrId) {
        const id = typeof panelOrId === 'string' ? panelOrId : panelOrId?.id;
        if (!id)
            return null;
        if (!this.panels.some((panel) => panel.id === id))
            return null;
        this.activePanelId = id;
        return this.panels.find((panel) => panel.id === id) ?? null;
    }
    indexOf(panel) {
        return this.panels.indexOf(panel);
    }
    getMinWidth() {
        if (!this.panels.length)
            return this.kind === 'document' ? 240 : 140;
        return Math.max(this.kind === 'document' ? 240 : 140, ...this.panels.map((panel) => panel.minWidth));
    }
    getMinHeight() {
        if (!this.panels.length)
            return this.kind === 'document' ? 140 : 90;
        return Math.max(this.kind === 'document' ? 140 : 90, ...this.panels.map((panel) => panel.minHeight));
    }
    getMaxWidth() {
        if (!this.panels.length)
            return Infinity;
        return Math.min(...this.panels.map((panel) => panel.maxWidth));
    }
    getMaxHeight() {
        if (!this.panels.length)
            return Infinity;
        return Math.min(...this.panels.map((panel) => panel.maxHeight));
    }
    /** True when this group is safe to remove from the tree. */
    canPrune() {
        return this.kind === 'tool' && this.panels.length === 0;
    }
}
//# sourceMappingURL=PanelGroup.js.map