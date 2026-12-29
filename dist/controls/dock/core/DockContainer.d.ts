import { PanelGroup } from '../layout/PanelGroup.js';
/**
 * A tabbed group of dockable tool windows.
 * Adds tool-specific behaviour on top of the generic PanelGroup.
 */
export declare class DockContainer extends PanelGroup {
    constructor(options?: {});
    /** Tool groups can be unpinned and auto-hidden. */
    hasAutoHideablePanels(): any;
}
