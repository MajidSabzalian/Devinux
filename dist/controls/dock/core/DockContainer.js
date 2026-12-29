// @ts-nocheck
// Devinux UI Toolkit - Dock internal module
// Ported from the Dock docking framework; runtime code is kept unchanged and
// intentionally not type-checked here. The public face is devinuxDockManager.
import { PanelGroup } from '../layout/PanelGroup.js';
/**
 * A tabbed group of dockable tool windows.
 * Adds tool-specific behaviour on top of the generic PanelGroup.
 */
export class DockContainer extends PanelGroup {
    constructor(options = {}) {
        super({ ...options, kind: 'tool' });
    }
    /** Tool groups can be unpinned and auto-hidden. */
    hasAutoHideablePanels() {
        return this.panels.some((panel) => panel.autoHideable);
    }
}
//# sourceMappingURL=DockContainer.js.map