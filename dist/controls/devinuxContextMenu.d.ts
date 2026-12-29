import { devinux, d } from '../base/devinux.js';
/**
 * DEVINUX COMPONENT INSTRUCTIONS
 *
 * Latest Changes:
 * - Added an accessible right-click context menu with nested items.
 * - Added target attachment, viewport-aware positioning, RTL and keyboard navigation.
 * - Added disabled, hidden, checked, icon, description, separator and shortcut support.
 *
 * Requirements:
 * - Keep devinuxContextMenuOption defaults so the component works without options.
 * - Attach the menu with a selector or HTMLElement and keep document interaction safe.
 * - Keep internal helpers private and preserve the public API.
 * - Insert all item text with textContent instead of HTML.
 */
export type ContextMenuItemType = 'item' | 'separator';
export interface ContextMenuItem {
    key?: string;
    title?: string;
    icon?: string;
    description?: string;
    shortcut?: string;
    disabled?: boolean;
    checked?: boolean;
    checkable?: boolean;
    hidden?: boolean;
    visible?: boolean;
    line?: boolean;
    type?: ContextMenuItemType;
    items?: ContextMenuItem[];
    onClick?: (item: ContextMenuItem, event: MouseEvent) => void;
}
export interface ContextMenuOpenMeta {
    x: number;
    y: number;
    target: HTMLElement | null;
}
export declare class devinuxContextMenuOption {
    items: ContextMenuItem[];
    target: HTMLElement | string | null;
    disabled: boolean;
    rtl: boolean;
    dir: 'ltr' | 'rtl' | 'auto';
    className: string;
    style: Record<string, string>;
    ariaLabel: string;
    onOpen?: (meta: ContextMenuOpenMeta) => void;
    onClose?: () => void;
    onSelect?: (item: ContextMenuItem, path: string[]) => void;
}
export declare class devinuxContextMenu extends devinux {
    option: devinuxContextMenuOption;
    private rootElement;
    private targetElement;
    private openMeta;
    private nodes;
    private openPanels;
    private documentMouseDown;
    private documentKeyDown;
    private windowReposition;
    constructor(option?: Partial<devinuxContextMenuOption>);
    setItems(items: ContextMenuItem[]): this;
    getItems(): ContextMenuItem[];
    setDisabled(disabled: boolean): this;
    getDisabled(): boolean;
    setRtl(rtl: boolean): this;
    getRtl(): boolean;
    attachTo(target: HTMLElement | string | null): this;
    detach(): this;
    openAt(x: number, y: number, target?: HTMLElement | null): this;
    open(target?: HTMLElement | null): this;
    close(): this;
    isOpen(): boolean;
    enableItem(key: string, enabled: boolean): this;
    removeItem(key: string): this;
    render(): d;
    refresh(): void;
    protected bindEvents(): void;
    destroy(): void;
    private handleContextMenu;
    private buildRootClasses;
    private resolvedDir;
    private applyDirection;
    private resolveTarget;
    private rebuild;
    private buildPanel;
    private normalizeIcon;
    private showRootPanel;
    private positionPanel;
    private openSubmenu;
    private closeChildPanels;
    private handleItemMouseLeave;
    private handleItemClick;
    private handleItemKeyDown;
    private handleDocumentMouseDown;
    private handleDocumentKeyDown;
    private closePanels;
    private findItem;
    private removeFrom;
    static create(option?: Partial<devinuxContextMenuOption>): devinuxContextMenu;
}
