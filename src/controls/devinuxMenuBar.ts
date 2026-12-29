// Devinux UI Toolkit - MenuBar Component
import { devinux, d, devinuxEvents } from '../base/devinux.js';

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

// ============================================================================
// Types
// ============================================================================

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

/** Runtime node kept for every rendered trigger plus its panel. */
interface MenuBarNode {
  id: string;
  item: MenuBarItem;
  path: string[];
  depth: number;
  wrapper: HTMLElement;
  trigger: HTMLButtonElement;
  panel: HTMLElement | null;
}

interface MenuBarTreeEntry {
  item: MenuBarItem;
  path: string[];
  depth: number;
}

interface MenuBarShortcut {
  ctrl: boolean;
  shift: boolean;
  alt: boolean;
  meta: boolean;
  key: string;
}

// ============================================================================
// Option class
// ============================================================================

export class devinuxMenuBarOption {
  // Data
  public items: MenuBarItem[] = [];

  // Behaviour
  public disabled: boolean = false;
  public openOnHover: boolean = true;
  public shortcuts: boolean = true;
  public globalShortcuts: boolean = false;

  // Appearance
  public rtl: boolean = false;
  public dir: 'ltr' | 'rtl' | 'auto' = 'auto';
  public className: string = '';
  public style: Record<string, string> = {};
  public ariaLabel: string = 'Menu bar';

  // Events
  public onOpen?: (item: MenuBarItem) => void;
  public onClose?: (item: MenuBarItem | null) => void;
  public onSelect?: (item: MenuBarItem, path: string[]) => void;
  public onItemClick?: (item: MenuBarItem, e: Event) => void;
  public onShortcut?: (item: MenuBarItem, e: KeyboardEvent) => void;
}

// ============================================================================
// Component
// ============================================================================

export class devinuxMenuBar extends devinux {
  // Options
  public option: devinuxMenuBarOption = new devinuxMenuBarOption();

  // Elements
  private rootElement: HTMLElement | null = null;
  private barElement: HTMLElement | null = null;

  // State
  private tree: Map<string, MenuBarTreeEntry> = new Map();
  private nodes: Map<string, MenuBarNode> = new Map();
  private nodeByKey: Map<string, MenuBarNode> = new Map();
  private openPath: MenuBarNode[] = [];

  // Bound document listeners (kept so destroy() can remove them)
  private documentMouseDown = (event: MouseEvent): void => this.handleDocumentMouseDown(event);
  private documentKeyDown = (event: KeyboardEvent): void => this.handleShortcut(event);
  private windowReposition = (): void => this.repositionOpenPanels();

  // Constructor
  public constructor(option?: Partial<devinuxMenuBarOption>) {
    super('menubar');

    if (option) {
      Object.assign(this.option, option);
    }
  }

  // Setters & Getters
  public setItems(items: MenuBarItem[]): this {
    this.option.items = items;
    this.rebuild();
    return this;
  }

  public getItems(): MenuBarItem[] {
    return this.option.items;
  }

  public setDisabled(disabled: boolean): this {
    this.option.disabled = disabled;
    this.refreshDisabled();
    return this;
  }

  public getDisabled(): boolean {
    return this.option.disabled;
  }

  public setOpenOnHover(open: boolean): this {
    this.option.openOnHover = open;
    return this;
  }

  public getOpenOnHover(): boolean {
    return this.option.openOnHover;
  }

  public setShortcuts(enabled: boolean): this {
    this.option.shortcuts = enabled;
    return this;
  }

  public getShortcuts(): boolean {
    return this.option.shortcuts;
  }

  public setRtl(rtl: boolean): this {
    this.option.rtl = rtl;
    this.option.dir = rtl ? 'rtl' : 'ltr';
    this.refreshRtl();
    return this;
  }

  public getRtl(): boolean {
    return this.option.rtl;
  }

  // Public Methods
  public addItem(item: MenuBarItem, parentKey?: string): this {
    const parent = parentKey ? this.nodeByKey.get(parentKey) : null;

    if (parent) {
      parent.item.items = parent.item.items ?? [];
      parent.item.items.push(item);
    } else {
      this.option.items.push(item);
    }

    this.rebuild();
    return this;
  }

  public removeItem(key: string): this {
    if (this.removeFrom(this.option.items, key)) {
      this.rebuild();
    }
    return this;
  }

  public findItem(key: string): MenuBarItem | null {
    return this.findNode(key)?.item ?? null;
  }

  public getItemPath(key: string): string[] {
    return this.findNode(key)?.path ?? [];
  }

  public enableItem(key: string): this {
    return this.setItemDisabled(key, false);
  }

  public disableItem(key: string): this {
    return this.setItemDisabled(key, true);
  }

  public setItemDisabled(key: string, disabled: boolean): this {
    const node = this.findNode(key);
    if (!node) return this;

    node.item.disabled = disabled;
    node.trigger.disabled = disabled;
    node.trigger.setAttribute('aria-disabled', String(disabled));
    node.wrapper.classList.toggle('devinux-menubar__node--disabled', disabled);

    if (disabled) this.closeFrom(node.depth + 1);
    return this;
  }

  public isItemDisabled(key: string): boolean {
    return this.findNode(key)?.item.disabled === true;
  }

  public open(key: string): this {
    const node = this.findNode(key);
    if (!node || this.option.disabled || node.item.disabled) return this;

    this.openNode(node);
    return this;
  }

  public close(): this {
    this.closeAll();
    return this;
  }

  /**
   * Toggle a menu item.
   *
   * `toggle(key)` opens or closes the menu item with that key. The inherited
   * `d.toggle(state?)` overload shows/hides the rendered menu bar root.
   */
  public toggle(key: string): this;
  public toggle(state?: boolean): d;
  public toggle(keyOrState?: string | boolean): this | d {
    if (typeof keyOrState === 'string') {
      const node = this.findNode(keyOrState);
      if (!node) return this;

      if (this.isOpen(node.id) && this.openPath.length === node.depth + 1) {
        return this.close();
      }

      return this.open(keyOrState);
    }

    return super.toggle(keyOrState);
  }

  public isOpen(key?: string): boolean {
    if (key === undefined) return this.openPath.length > 0;

    const node = this.findNode(key);
    return node ? this.openPath.some(open => open.id === node.id) : false;
  }

  public focus(): this {
    const first = this.topNodes()[0];
    first?.trigger.focus();
    return this;
  }

  public refresh(): void {
    this.refreshDisabled();
    this.refreshRtl();
    this.applyOpenState();
  }

  // Render
  public render(): d {
    const rtl = this.isRtl();

    const classes = [
      'devinux-menubar',
      this.option.disabled ? 'devinux-menubar--disabled' : '',
      rtl ? 'devinux-menubar--rtl' : '',
      this.option.className || ''
    ].filter(Boolean).join(' ');

    const html = `
      <div
        id="${this.id}"
        class="${classes}"
        data-type="${this.classid}"
        ${rtl ? 'dir="rtl"' : ''}
        ${this.option.disabled ? 'aria-disabled="true"' : ''}
      >
        <div class="devinux-menubar__bar" role="menubar" aria-label="${this.escapeHtml(this.option.ariaLabel)}">${this.buildBarHtml()}</div>
      </div>
    `;

    const $el = d.fromHtml(html);
    this.$element = $el;
    this.rootElement = $el.get(0) || null;
    this.barElement = this.rootElement?.querySelector('.devinux-menubar__bar') ?? null;

    this.applyStyles(this.rootElement, this.option.style);
    this.indexItems();
    this.cacheNodes();
    this.applyOpenState();
    this.initialize();

    return $el;
  }

  // Sample
  public sample(): d {
    return new devinuxMenuBar({
      items: [
        {
          title: 'File',
          icon: 'fa-file',
          items: [
            { key: 'new', title: 'New', icon: 'fa-file-circle-plus', description: 'Create a document', shortcut: 'Ctrl+N' },
            { key: 'open', title: 'Open', icon: 'fa-folder-open', description: 'Open a file', shortcut: 'Ctrl+O' },
            { line: true },
            { key: 'quit', title: 'Exit', icon: 'fa-right-from-bracket', shortcut: 'Alt+F4' }
          ]
        },
        { title: 'Edit', icon: 'fa-pen', items: [{ title: 'Undo', shortcut: 'Ctrl+Z' }] },
        { title: 'Help', icon: 'fa-circle-question', items: [{ title: 'About' }] }
      ]
    }).render();
  }

  // Private Methods
  private isRtl(): boolean {
    return this.option.rtl || this.option.dir === 'rtl';
  }

  private isSeparator(item: MenuBarItem): boolean {
    return item.line === true || item.type === 'separator';
  }

  private visibleItems(items: MenuBarItem[]): MenuBarItem[] {
    return items.filter(item => item.visible !== false);
  }

  private childItems(item: MenuBarItem): MenuBarItem[] {
    return this.visibleItems(item.items ?? []);
  }

  // Tree & nodes ------------------------------------------------------------
  private indexItems(items: MenuBarItem[] = this.option.items, parentId: string = 'mb', depth: number = 0, path: string[] = []): void {
    this.visibleItems(items).forEach((item, index) => {
      const id = `${parentId}-${index}`;
      if (this.isSeparator(item)) return;

      const nodePath = [...path, item.title ?? ''];
      this.tree.set(id, { item, path: nodePath, depth });
      this.indexItems(item.items ?? [], id, depth + 1, nodePath);
    });
  }

  private cacheNodes(): void {
    this.nodes.clear();
    this.nodeByKey.clear();

    this.rootElement?.querySelectorAll<HTMLElement>('[data-key]').forEach(wrapper => {
      const id = wrapper.dataset.key ?? '';
      const entry = this.tree.get(id);
      if (!entry) return;

      const trigger = wrapper.querySelector<HTMLButtonElement>('.devinux-menubar__entry, .devinux-menubar__item');
      if (!trigger) return;

      const panel = wrapper.querySelector<HTMLElement>(':scope > .devinux-menubar__panel');
      const node: MenuBarNode = { id, item: entry.item, path: entry.path, depth: entry.depth, wrapper, trigger, panel };

      this.nodes.set(id, node);
      if (entry.item.key) this.nodeByKey.set(entry.item.key, node);
      this.bindNodeEvents(node);
    });
  }

  private findNode(key: string): MenuBarNode | null {
    return this.nodeByKey.get(key) ?? this.nodes.get(key) ?? null;
  }

  private parentOf(node: MenuBarNode): MenuBarNode | null {
    const index = node.id.lastIndexOf('-');
    if (index <= 0) return null;
    return this.nodes.get(node.id.substring(0, index)) ?? null;
  }

  private ancestorsOf(node: MenuBarNode): MenuBarNode[] {
    const chain: MenuBarNode[] = [];
    let parent = this.parentOf(node);

    while (parent) {
      chain.unshift(parent);
      parent = this.parentOf(parent);
    }

    return chain;
  }

  private topNodes(): MenuBarNode[] {
    return Array.from(this.nodes.values()).filter(node => node.depth === 0);
  }

  private siblingTriggers(node: MenuBarNode): HTMLButtonElement[] {
    const container = node.depth === 0 ? this.barElement : this.parentOf(node)?.panel;
    if (!container) return [];

    return Array.from(container.querySelectorAll<HTMLElement>(':scope > .devinux-menubar__node'))
      .map(wrapper => wrapper.querySelector<HTMLButtonElement>('.devinux-menubar__entry, .devinux-menubar__item'))
      .filter((trigger): trigger is HTMLButtonElement => !!trigger && !trigger.disabled);
  }

  // Rendering ---------------------------------------------------------------
  private rebuild(): void {
    if (!this.barElement) return;

    this.unmountAllPanels();
    this.openPath = [];
    this.barElement.innerHTML = this.buildBarHtml();
    this.tree.clear();
    this.indexItems();
    this.cacheNodes();
    this.applyOpenState();
    this.refreshDisabled();
  }

  private buildBarHtml(): string {
    return this.visibleItems(this.option.items)
      .map((item, index) => this.buildNodeHtml(`mb-${index}`, item, 0, true))
      .join('');
  }

  private buildNodeHtml(id: string, item: MenuBarItem, depth: number, top: boolean): string {
    if (this.isSeparator(item)) {
      return '<div class="devinux-menubar__separator" role="separator" aria-orientation="horizontal"></div>';
    }

    const children = this.childItems(item);
    const hasChildren = children.length > 0;
    const classes = [
      'devinux-menubar__node',
      top ? 'devinux-menubar__node--top' : 'devinux-menubar__node--sub',
      item.disabled ? 'devinux-menubar__node--disabled' : ''
    ].filter(Boolean).join(' ');

    const panel = hasChildren
      ? `<div class="devinux-menubar__panel${top ? '' : ' devinux-menubar__panel--sub'}" role="menu" dir="${this.isRtl() ? 'rtl' : 'ltr'}" hidden>${children
          .map((child, index) => this.buildNodeHtml(`${id}-${index}`, child, depth + 1, false))
          .join('')}</div>`
      : '';

    return `
      <div class="${classes}" role="none" data-key="${id}">
        ${this.buildTriggerHtml(item, top, hasChildren)}
        ${panel}
      </div>
    `;
  }

  private buildTriggerHtml(item: MenuBarItem, top: boolean, hasChildren: boolean): string {
    const disabled = item.disabled === true;
    const checkable = item.checkable === true;
    const checked = item.checked === true;
    const role = checkable ? 'menuitemcheckbox' : 'menuitem';

    const classes = [
      top ? 'devinux-menubar__entry' : 'devinux-menubar__item',
      disabled ? (top ? 'devinux-menubar__entry--disabled' : 'devinux-menubar__item--disabled') : '',
      checkable && checked ? 'devinux-menubar__item--checked' : ''
    ].filter(Boolean).join(' ');

    const attrs = [
      'type="button"',
      `class="${classes}"`,
      `role="${role}"`,
      'tabindex="-1"',
      hasChildren ? 'aria-haspopup="menu" aria-expanded="false"' : '',
      checkable ? `aria-checked="${checked}"` : '',
      disabled ? 'aria-disabled="true" disabled' : '',
      item.shortcut ? `aria-keyshortcuts="${this.escapeHtml(item.shortcut)}"` : '',
      item.description ? `title="${this.escapeHtml(item.description)}"` : ''
    ].filter(Boolean).join(' ');

    const iconInner = checkable && checked
      ? '<i class="fa fa-check" aria-hidden="true"></i>'
      : item.icon
        ? `<i class="fa ${this.escapeHtml(item.icon)}" aria-hidden="true"></i>`
        : '';

    const icon = `<span class="devinux-menubar__icon" aria-hidden="true">${iconInner}</span>`;

    const label = top
      ? `<span class="devinux-menubar__title">${this.escapeHtml(item.title ?? '')}</span>`
      : `<span class="devinux-menubar__label">
          <span class="devinux-menubar__item-title">${this.escapeHtml(item.title ?? '')}</span>
          ${item.description ? `<span class="devinux-menubar__item-desc">${this.escapeHtml(item.description)}</span>` : ''}
        </span>`;

    const shortcut = !top && item.shortcut
      ? `<span class="devinux-menubar__shortcut" aria-hidden="true">${this.escapeHtml(item.shortcut)}</span>`
      : '';

    const arrow = !top && hasChildren
      ? '<span class="devinux-menubar__arrow fa fa-caret-right" aria-hidden="true"></span>'
      : '';

    return `<button ${attrs}>${icon}${label}${shortcut}${arrow}</button>`;
  }

  // Open state --------------------------------------------------------------
  private applyOpenState(): void {
    const open = new Set(this.openPath.map(node => node.id));

    this.nodes.forEach(node => {
      const isOpen = open.has(node.id);

      if (node.panel) {
        node.panel.hidden = !isOpen;

        // Top level panels are portalled to <body> so `position: fixed` is
        // measured against the viewport even when an ancestor uses transforms.
        if (node.depth === 0) {
          if (isOpen) {
            this.mountPanel(node);
          } else {
            this.unmountPanel(node);
          }
        }
      }

      if (node.trigger.hasAttribute('aria-haspopup')) {
        node.trigger.setAttribute('aria-expanded', String(isOpen));
      }

      node.wrapper.classList.toggle('devinux-menubar__node--open', isOpen);
      node.trigger.classList.toggle('devinux-menubar__entry--active', isOpen && node.depth === 0);
    });

    const anyOpen = this.openPath.length > 0;
    this.rootElement?.classList.toggle('devinux-menubar--open', anyOpen);
    this.barElement?.classList.toggle('devinux-menubar__bar--open', anyOpen);

    this.repositionOpenPanels();
  }

  /**
   * Positions every open panel with `position: fixed` so the menus float above
   * the whole page instead of being clipped by the surrounding layout. Panels
   * are positioned from the outermost menu inwards so nested submenu triggers
   * are measured after their parent panel has already moved.
   */
  private repositionOpenPanels(): void {
    this.openPath.forEach(node => this.positionPanel(node));
  }

  private positionPanel(node: MenuBarNode): void {
    const panel = node.panel;
    if (!panel || panel.hidden) return;

    const triggerRect = node.trigger.getBoundingClientRect();
    const panelRect = panel.getBoundingClientRect();
    const panelWidth = panelRect.width || panel.offsetWidth;
    const panelHeight = panelRect.height || panel.offsetHeight;

    const gap = 4;
    const margin = 8;
    const viewportWidth = document.documentElement.clientWidth || window.innerWidth;
    const viewportHeight = document.documentElement.clientHeight || window.innerHeight;
    const rtl = this.isRtl();

    let left: number;
    let top: number;

    if (node.depth === 0) {
      // Top level menus drop down and align to the trigger edge for the current direction.
      left = rtl ? triggerRect.right - panelWidth : triggerRect.left;
      top = triggerRect.bottom + gap;
    } else {
      // Submenus open to the side: right in LTR, left in RTL.
      left = rtl ? triggerRect.left - panelWidth - gap : triggerRect.right + gap;
      top = triggerRect.top - gap;
    }

    // Flip horizontally when the preferred side would overflow the viewport.
    if (node.depth > 0) {
      const overflowsRight = left + panelWidth > viewportWidth - margin;
      const overflowsLeft = left < margin;

      if (rtl && overflowsLeft) {
        left = triggerRect.right + gap;
      } else if (!rtl && overflowsRight) {
        left = triggerRect.left - panelWidth - gap;
      }
    }

    // Keep the panel horizontally inside the viewport.
    if (panelWidth <= viewportWidth - margin * 2) {
      left = Math.max(margin, Math.min(left, viewportWidth - panelWidth - margin));
    }

    // Flip vertically so the panel stays reachable when it would overflow the bottom.
    // Only submenus are clamped inside the viewport; a top level menu whose trigger
    // is scrolled off screen keeps its natural position instead of jumping to the edge.
    if (top + panelHeight > viewportHeight - margin) {
      const above = triggerRect.top - panelHeight - gap;

      if (above >= margin) {
        top = above;
      } else if (node.depth > 0) {
        top = Math.max(margin, viewportHeight - panelHeight - margin);
      }
    }

    panel.style.top = `${Math.round(top)}px`;
    panel.style.left = `${Math.round(left)}px`;
    panel.style.right = 'auto';
    panel.style.bottom = 'auto';
  }

  private mountPanel(node: MenuBarNode): void {
    if (!node.panel || node.depth !== 0) return;
    if (node.panel.parentElement !== document.body) {
      document.body.appendChild(node.panel);
    }
  }

  private unmountPanel(node: MenuBarNode): void {
    if (!node.panel || node.depth !== 0) return;
    if (node.panel.parentElement === document.body) {
      node.wrapper.appendChild(node.panel);
    }
  }

  private unmountAllPanels(): void {
    this.nodes.forEach(node => this.unmountPanel(node));
  }

  private openNode(node: MenuBarNode): void {
    if (this.option.disabled || node.item.disabled) return;

    this.openPath = [...this.ancestorsOf(node), node];
    this.applyOpenState();
    this.option.onOpen?.(node.item);
    this.trigger('open', { item: node.item, path: node.path });
  }

  private closeFrom(depth: number): void {
    if (!this.openPath.some(node => node.depth >= depth)) return;

    this.openPath = this.openPath.filter(node => node.depth < depth);
    this.applyOpenState();
  }

  private closeAll(): void {
    if (this.openPath.length === 0) return;

    this.openPath = [];
    this.applyOpenState();
    this.option.onClose?.(null);
    this.trigger('close', {});
  }

  // Selection ---------------------------------------------------------------
  private activate(node: MenuBarNode, event: Event): void {
    const item = node.item;
    if (this.option.disabled || item.disabled) return;

    if (item.checkable) {
      item.checked = !item.checked;
      this.refreshChecked(node);
    }

    this.trigger(devinuxEvents.click, { item, path: node.path, event });
    this.option.onItemClick?.(item, event);
    this.option.onSelect?.(item, node.path);
    this.trigger('select', { item, path: node.path });
    item.onClick?.(item, event);

    const top = this.openPath[0];
    this.closeAll();
    top?.trigger.focus();
  }

  private refreshChecked(node: MenuBarNode): void {
    const checked = node.item.checked === true;
    const icon = node.trigger.querySelector('.devinux-menubar__icon');

    if (icon) {
      icon.innerHTML = checked
        ? '<i class="fa fa-check" aria-hidden="true"></i>'
        : node.item.icon
          ? `<i class="fa ${this.escapeHtml(node.item.icon)}" aria-hidden="true"></i>`
          : '';
    }

    if (node.trigger.hasAttribute('role') && node.trigger.getAttribute('role') === 'menuitemcheckbox') {
      node.trigger.setAttribute('aria-checked', String(checked));
    }

    node.trigger.classList.toggle('devinux-menubar__item--checked', checked);
  }

  // Interaction -------------------------------------------------------------
  private bindNodeEvents(node: MenuBarNode): void {
    node.trigger.addEventListener('click', event => this.handleTriggerClick(node, event));
    node.trigger.addEventListener('mouseenter', () => this.handleTriggerEnter(node));
    node.trigger.addEventListener('keydown', event => this.handleTriggerKeyDown(node, event));
  }

  private handleTriggerClick(node: MenuBarNode, event: MouseEvent): void {
    if (this.option.disabled || node.item.disabled) {
      event.preventDefault();
      return;
    }

    if (node.panel) {
      if (node.depth === 0) {
        if (this.isOpen(node.id) && this.openPath.length === 1) {
          this.closeAll();
        } else {
          this.openNode(node);
          this.focusFirst(node);
        }
      } else if (this.isOpen(node.id)) {
        this.closeFrom(node.depth);
      } else {
        this.openNode(node);
        this.focusFirst(node);
      }

      return;
    }

    this.activate(node, event);
  }

  private handleTriggerEnter(node: MenuBarNode): void {
    if (this.option.disabled || node.item.disabled || !this.option.openOnHover) return;

    if (node.depth === 0) {
      // Once any menu is open, moving across the bar switches the open menu.
      if (this.openPath.length > 0 && this.openPath[0].id !== node.id) {
        this.openNode(node);
      }
      return;
    }

    if (node.panel) {
      this.openNode(node);
    } else {
      // Hovering a leaf closes any deeper submenu of the previous sibling.
      this.closeFrom(node.depth + 1);
    }
  }

  private handleTriggerKeyDown(node: MenuBarNode, event: KeyboardEvent): void {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        if (node.depth > 0) {
          this.focusSibling(node, 1);
        } else if (node.panel) {
          this.openNode(node);
          this.focusFirst(node);
        } else {
          this.activate(node, new MouseEvent('click'));
        }
        break;
      case 'ArrowRight':
        event.preventDefault();
        if (node.depth === 0) {
          this.focusSibling(node, 1);
        } else if (node.panel) {
          this.openNode(node);
          this.focusFirst(node);
        } else {
          this.focusSibling(node, 1);
        }
        break;
      case 'ArrowLeft':
        event.preventDefault();
        this.handleArrowLeft(node);
        break;
      case 'ArrowUp':
        if (node.depth > 0) {
          event.preventDefault();
          this.focusSibling(node, -1);
        }
        break;
      case 'Home':
        if (node.depth > 0) {
          event.preventDefault();
          this.focusSiblingEdge(node, 'first');
        }
        break;
      case 'End':
        if (node.depth > 0) {
          event.preventDefault();
          this.focusSiblingEdge(node, 'last');
        }
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        this.handleTriggerClick(node, new MouseEvent('click'));
        break;
      case 'Escape': {
        event.preventDefault();
        const top = this.openPath[0];
        this.closeAll();
        top?.trigger.focus();
        break;
      }
    }
  }

  private handleArrowLeft(node: MenuBarNode): void {
    if (node.depth === 0) {
      this.focusSibling(node, -1);
      return;
    }

    if (node.panel && this.isOpen(node.id)) {
      this.closeFrom(node.depth + 1);
      return;
    }

    const parent = this.parentOf(node);
    this.closeFrom(parent ? parent.depth : node.depth);
    parent?.trigger.focus();
  }

  private focusFirst(node: MenuBarNode): void {
    const first = node.panel?.querySelector<HTMLButtonElement>(':scope > .devinux-menubar__node > .devinux-menubar__item:not([disabled])');
    first?.focus();
  }

  private focusSibling(node: MenuBarNode, delta: number): void {
    const triggers = this.siblingTriggers(node);
    if (triggers.length === 0) return;

    const index = triggers.indexOf(node.trigger);
    const next = (index + delta + triggers.length) % triggers.length;
    triggers[next].focus();

    if (node.depth === 0 && this.openPath.length > 0) {
      const nextNode = this.findNode(triggers[next].closest<HTMLElement>('[data-key]')?.dataset.key ?? '');
      if (nextNode) this.openNode(nextNode);
    }
  }

  private focusSiblingEdge(node: MenuBarNode, edge: 'first' | 'last'): void {
    const triggers = this.siblingTriggers(node);
    if (triggers.length === 0) return;
    (edge === 'first' ? triggers[0] : triggers[triggers.length - 1]).focus();
  }

  private handleDocumentMouseDown(event: MouseEvent): void {
    const target = event.target as Node | null;
    if (!target) {
      this.closeAll();
      return;
    }

    if (this.rootElement?.contains(target)) return;
    if (this.openPath.some(node => node.panel?.contains(target))) return;

    this.closeAll();
  }

  // Shortcuts ---------------------------------------------------------------
  private parseShortcut(shortcut: string): MenuBarShortcut | null {
    const parts = shortcut.split('+').map(part => part.trim()).filter(Boolean);
    if (parts.length === 0) return null;

    const result: MenuBarShortcut = { ctrl: false, shift: false, alt: false, meta: false, key: '' };

    parts.slice(0, -1).forEach(part => {
      const modifier = part.toLowerCase();
      if (modifier === 'ctrl' || modifier === 'control') result.ctrl = true;
      else if (modifier === 'shift') result.shift = true;
      else if (modifier === 'alt') result.alt = true;
      else if (modifier === 'meta' || modifier === 'cmd' || modifier === 'win' || modifier === '⌘') result.meta = true;
    });

    const key = parts[parts.length - 1];
    result.key = key.length === 1 ? key.toLowerCase() : key;
    return result;
  }

  private matchesShortcut(event: KeyboardEvent, shortcut: MenuBarShortcut): boolean {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;

    return event.ctrlKey === shortcut.ctrl
      && event.shiftKey === shortcut.shift
      && event.altKey === shortcut.alt
      && event.metaKey === shortcut.meta
      && key === shortcut.key;
  }

  private handleShortcut(event: KeyboardEvent): void {
    if (!this.option.shortcuts || this.option.disabled) return;

    const target = event.target as HTMLElement | null;
    if (target && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))) return;

    if (!this.option.globalShortcuts) {
      const active = document.activeElement;
      if (!active || !this.rootElement?.contains(active)) return;
    }

    for (const node of this.nodes.values()) {
      const item = node.item;
      if (!item.shortcut || item.disabled) continue;

      const shortcut = this.parseShortcut(item.shortcut);
      if (!shortcut || !this.matchesShortcut(event, shortcut)) continue;

      event.preventDefault();
      this.option.onShortcut?.(item, event);
      this.trigger('shortcut', { item, path: node.path, event });
      this.activate(node, event);
      return;
    }
  }

  // Refresh helpers ---------------------------------------------------------
  private refreshDisabled(): void {
    if (!this.rootElement) return;

    this.rootElement.classList.toggle('devinux-menubar--disabled', this.option.disabled);
    this.rootElement.setAttribute('aria-disabled', String(this.option.disabled));

    if (this.option.disabled) this.closeAll();
  }

  private refreshRtl(): void {
    if (!this.rootElement) return;

    const rtl = this.isRtl();
    this.rootElement.classList.toggle('devinux-menubar--rtl', rtl);
    this.rootElement.setAttribute('dir', rtl ? 'rtl' : 'ltr');

    // Panels carry their own `dir` so they keep the right direction even when a
    // top level panel is portalled to <body> and leaves the root's inheritance.
    this.nodes.forEach(node => {
      node.panel?.setAttribute('dir', rtl ? 'rtl' : 'ltr');
    });
  }

  private removeFrom(items: MenuBarItem[], key: string): boolean {
    const index = items.findIndex(item => item.key === key);
    if (index >= 0) {
      items.splice(index, 1);
      return true;
    }

    return items.some(item => (item.items ? this.removeFrom(item.items, key) : false));
  }

  // Base hooks --------------------------------------------------------------
  protected bindEvents(): void {
    this.barElement = this.element?.querySelector('.devinux-menubar__bar') ?? null;
    document.addEventListener('mousedown', this.documentMouseDown);
    document.addEventListener('keydown', this.documentKeyDown);
    window.addEventListener('resize', this.windowReposition);
    window.addEventListener('scroll', this.windowReposition, true);
  }

  public destroy(): void {
    document.removeEventListener('mousedown', this.documentMouseDown);
    document.removeEventListener('keydown', this.documentKeyDown);
    window.removeEventListener('resize', this.windowReposition);
    window.removeEventListener('scroll', this.windowReposition, true);
    this.unmountAllPanels();
    this.openPath = [];
    this.nodes.clear();
    this.nodeByKey.clear();
    this.tree.clear();
    super.destroy();
  }

  // Static factory methods
  public static create(option?: Partial<devinuxMenuBarOption>): devinuxMenuBar {
    return new devinuxMenuBar(option);
  }

  public static rtl(option?: Partial<devinuxMenuBarOption>): devinuxMenuBar {
    return new devinuxMenuBar({ ...option, rtl: true });
  }

  public static disabled(option?: Partial<devinuxMenuBarOption>): devinuxMenuBar {
    return new devinuxMenuBar({ ...option, disabled: true });
  }
}
