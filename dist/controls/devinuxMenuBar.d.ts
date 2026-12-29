import { devinux, d } from '../base/devinux.js';
/**
 * DEVINUX COMPONENT INSTRUCTIONS
 *
 * Latest Changes:
 * - Added the MenuBar component (devinuxMenuBar) modelled after the Windows Forms menu strip.
 * - Added an icon area and a label area (title + description) for every menu item.
 * - Added keyboard shortcuts that are shown next to the title and can be bound to fire the item.
 * - Added enable/disable state for the whole bar and for single items.
 * - Added separator lines between items (line/type: 'separator').
 * - Added nested (multi level) submenus opened on hover or click.
 * - Added RTL support for the bar and for the submenu direction.
 * - Added checked/checkable items, keyboard navigation and outside click handling.
 * - Panels now use `position: fixed` and are positioned by script so menus float
 *   above the whole page and open in the correct direction for LTR and RTL.
 * - Open panels are repositioned on window resize and scroll.
 *
 * Requirements:
 * - Keep devinuxMenuBarOption defaults so the component works without options.
 * - Keep the public API (setItems, addItem, removeItem, open, close, enableItem, ...).
 * - Support items, separators, nested menus, shortcuts, icons, descriptions and RTL.
 * - Keep every internal helper private and keep the class member order of the toolkit.
 */
export type MenuBarItemType = 'item' | 'separator';
export interface MenuBarItem {
    /** Stable identifier used by the public API (open, enableItem, removeItem, ...). */
    key?: string;
    /** Label shown in the label area. */
    title?: string;
    /** Font Awesome icon name shown in the icon area. */
    icon?: string;
    /** Secondary text shown under the title (and used as the hover tooltip). */
    description?: string;
    /** Keyboard shortcut, for example 'Ctrl+B' or 'Alt+F4'. */
    shortcut?: string;
    /** Disables the item when true. */
    disabled?: boolean;
    /** Renders a check mark when true (requires `checkable`). */
    checked?: boolean;
    /** When true the item toggles between checked and unchecked. */
    checkable?: boolean;
    /** Hides the item when false. */
    visible?: boolean;
    /** Renders a separator line when true. */
    line?: boolean;
    /** Item kind; 'separator' is the same as `line: true`. */
    type?: MenuBarItemType;
    /** Nested menu items. */
    items?: MenuBarItem[];
    /** Item click handler. */
    onClick?: (item: MenuBarItem, e: Event) => void;
}
export declare class devinuxMenuBarOption {
    items: MenuBarItem[];
    disabled: boolean;
    openOnHover: boolean;
    shortcuts: boolean;
    globalShortcuts: boolean;
    rtl: boolean;
    dir: 'ltr' | 'rtl' | 'auto';
    className: string;
    style: Record<string, string>;
    ariaLabel: string;
    onOpen?: (item: MenuBarItem) => void;
    onClose?: (item: MenuBarItem | null) => void;
    onSelect?: (item: MenuBarItem, path: string[]) => void;
    onItemClick?: (item: MenuBarItem, e: Event) => void;
    onShortcut?: (item: MenuBarItem, e: KeyboardEvent) => void;
}
export declare class devinuxMenuBar extends devinux {
    option: devinuxMenuBarOption;
    private rootElement;
    private barElement;
    private tree;
    private nodes;
    private nodeByKey;
    private openPath;
    private documentMouseDown;
    private documentKeyDown;
    private windowReposition;
    constructor(option?: Partial<devinuxMenuBarOption>);
    setItems(items: MenuBarItem[]): this;
    getItems(): MenuBarItem[];
    setDisabled(disabled: boolean): this;
    getDisabled(): boolean;
    setOpenOnHover(open: boolean): this;
    getOpenOnHover(): boolean;
    setShortcuts(enabled: boolean): this;
    getShortcuts(): boolean;
    setRtl(rtl: boolean): this;
    getRtl(): boolean;
    addItem(item: MenuBarItem, parentKey?: string): this;
    removeItem(key: string): this;
    findItem(key: string): MenuBarItem | null;
    getItemPath(key: string): string[];
    enableItem(key: string): this;
    disableItem(key: string): this;
    setItemDisabled(key: string, disabled: boolean): this;
    isItemDisabled(key: string): boolean;
    open(key: string): this;
    close(): this;
    /**
     * Toggle a menu item.
     *
     * `toggle(key)` opens or closes the menu item with that key. The inherited
     * `d.toggle(state?)` overload shows/hides the rendered menu bar root.
     */
    toggle(key: string): this;
    toggle(state?: boolean): d;
    isOpen(key?: string): boolean;
    focus(): this;
    refresh(): void;
    render(): d;
    sample(): d;
    private isRtl;
    private isSeparator;
    private visibleItems;
    private childItems;
    private indexItems;
    private cacheNodes;
    private findNode;
    private parentOf;
    private ancestorsOf;
    private topNodes;
    private siblingTriggers;
    private rebuild;
    private buildBarHtml;
    private buildNodeHtml;
    private buildTriggerHtml;
    private applyOpenState;
    /**
     * Positions every open panel with `position: fixed` so the menus float above
     * the whole page instead of being clipped by the surrounding layout. Panels
     * are positioned from the outermost menu inwards so nested submenu triggers
     * are measured after their parent panel has already moved.
     */
    private repositionOpenPanels;
    private positionPanel;
    private mountPanel;
    private unmountPanel;
    private unmountAllPanels;
    private openNode;
    private closeFrom;
    private closeAll;
    private activate;
    private refreshChecked;
    private bindNodeEvents;
    private handleTriggerClick;
    private handleTriggerEnter;
    private handleTriggerKeyDown;
    private handleArrowLeft;
    private focusFirst;
    private focusSibling;
    private focusSiblingEdge;
    private handleDocumentMouseDown;
    private parseShortcut;
    private matchesShortcut;
    private handleShortcut;
    private refreshDisabled;
    private refreshRtl;
    private removeFrom;
    protected bindEvents(): void;
    destroy(): void;
    static create(option?: Partial<devinuxMenuBarOption>): devinuxMenuBar;
    static rtl(option?: Partial<devinuxMenuBarOption>): devinuxMenuBar;
    static disabled(option?: Partial<devinuxMenuBarOption>): devinuxMenuBar;
}
