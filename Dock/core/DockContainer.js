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
