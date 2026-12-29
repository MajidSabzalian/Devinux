// @ts-nocheck
// Devinux UI Toolkit - Dock internal module
// Ported from the Dock docking framework; runtime code is kept unchanged and
// intentionally not type-checked here. The public face is devinuxDockManager.
/**
 * Public entry point for the Dock Panel framework.
 *
 * @example
 * import { DockManager } from './src/index.js';
 * import './src/styles/index.css';
 */
export { DockManager } from './core/DockManager.js';
export { DockPanel } from './core/DockPanel.js';
export { DockContainer } from './core/DockContainer.js';
export { DocumentContainer } from './core/DocumentContainer.js';
export { EventEmitter } from './core/EventEmitter.js';
export { LayoutEngine } from './layout/LayoutEngine.js';
export { LayoutSerializer, LayoutSerializationError, LAYOUT_VERSION } from './layout/LayoutSerializer.js';
export { LayoutNode } from './layout/LayoutNode.js';
export { SplitNode } from './layout/SplitNode.js';
export { PanelGroup } from './layout/PanelGroup.js';
export { DockRenderer } from './ui/DockRenderer.js';
export { TabBar } from './ui/TabBar.js';
export { AutoHideBar } from './ui/AutoHideBar.js';
export { AutoHideFlyout } from './ui/AutoHideFlyout.js';
export { ContextMenu } from './ui/ContextMenu.js';
export { ThemeManager } from './ui/ThemeManager.js';
export { createIcon, iconSvg, hasIcon } from './ui/Icons.js';
export { DockingGuide } from './interaction/DockingGuide.js';
export { DragDropManager } from './interaction/DragDropManager.js';
export { ResizeManager } from './interaction/ResizeManager.js';
export { FloatingWindowManager } from './interaction/FloatingWindowManager.js';
export const VERSION = '1.0.0';
//# sourceMappingURL=index.js.map