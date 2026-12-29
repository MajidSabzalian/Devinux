// Devinux UI Toolkit - ContextMenu Component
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

interface ContextMenuNode {
  item: ContextMenuItem;
  path: string[];
  button: HTMLButtonElement | null;
  panel: HTMLElement | null;
}

export class devinuxContextMenuOption {
  public items: ContextMenuItem[] = [];
  public target: HTMLElement | string | null = null;
  public disabled: boolean = false;
  public rtl: boolean = false;
  public dir: 'ltr' | 'rtl' | 'auto' = 'auto';
  public className: string = '';
  public style: Record<string, string> = {};
  public ariaLabel: string = 'Context menu';
  public onOpen?: (meta: ContextMenuOpenMeta) => void;
  public onClose?: () => void;
  public onSelect?: (item: ContextMenuItem, path: string[]) => void;
}

export class devinuxContextMenu extends devinux {
  public option: devinuxContextMenuOption = new devinuxContextMenuOption();

  private rootElement: HTMLElement | null = null;
  private targetElement: HTMLElement | null = null;
  private openMeta: ContextMenuOpenMeta | null = null;
  private nodes: Map<string, ContextMenuNode> = new Map();
  private openPanels: HTMLElement[] = [];
  private documentMouseDown = (event: MouseEvent): void => this.handleDocumentMouseDown(event);
  private documentKeyDown = (event: KeyboardEvent): void => this.handleDocumentKeyDown(event);
  private windowReposition = (): void => {
    if (this.isOpen()) this.positionPanel(this.rootElement);
  };

  public constructor(option?: Partial<devinuxContextMenuOption>) {
    super('contextmenu');
    if (option) Object.assign(this.option, option);
  }

  // Setters & Getters
  public setItems(items: ContextMenuItem[]): this {
    this.option.items = items;
    if (this.rootElement) this.rebuild();
    return this;
  }

  public getItems(): ContextMenuItem[] {
    return this.option.items;

  }

  public setDisabled(disabled: boolean): this {
    this.option.disabled = disabled;
    if (disabled) this.close();
    return this;
  }

  public getDisabled(): boolean {
    return this.option.disabled;

  }

  public setRtl(rtl: boolean): this {
    this.option.rtl = rtl;
    this.applyDirection();
    return this;
  }

  public getRtl(): boolean {
    return this.option.rtl;

  }

  public attachTo(target: HTMLElement | string | null): this {
    this.detach();
    this.option.target = target;
    this.resolveTarget();
    return this;
  }

  public detach(): this {
    this.targetElement?.removeEventListener('contextmenu', this.handleContextMenu);
    this.targetElement = null;
    return this;
  }

  // Public methods
  public openAt(x: number, y: number, target: HTMLElement | null = null): this {
    if (this.option.disabled) return this;
    this.openMeta = { x, y, target };
    this.showRootPanel(x, y, target);
    this.option.onOpen?.(this.openMeta);
    this.trigger('open', this.openMeta);
    return this;
  }

  public open(target: HTMLElement | null = null): this {
    if (!target) target = this.targetElement;
    if (!target) return this;
    const rect = target.getBoundingClientRect();
    return this.openAt(rect.left + rect.width / 2, rect.top + rect.height / 2, target);
  }

  public close(): this {
    if (!this.rootElement) return this;
    const wasOpen = this.isOpen();
    this.closePanels();
    this.openMeta = null;
    if (wasOpen) {
      this.option.onClose?.();
      this.trigger('close');
    }
    return this;
  }

  public isOpen(): boolean {
    return !!this.rootElement && !this.rootElement.hidden;

  }

  public enableItem(key: string, enabled: boolean): this {
    this.findItem(this.option.items, key, item => {
      item.disabled = !enabled;
    });
    this.rebuild();
    return this;
  }

  public removeItem(key: string): this {
    this.removeFrom(this.option.items, key);
    this.rebuild();
    return this;
  }

  // Render
  public render(): d {
    if (this.rootElement) return new d(this.rootElement);

    const panel = document.createElement('div');
    panel.id = this.id;
    panel.className = this.buildRootClasses();
    panel.setAttribute('role', 'menu');
    panel.setAttribute('aria-label', this.option.ariaLabel);
    panel.hidden = true;
    document.body.appendChild(panel);
    this.rootElement = panel;
    this.element = panel;
    this.$element = new d(panel);
    this.applyStyles(panel, this.option.style);
    this.applyDirection();
    this.rebuild();
    this.initialize();
    this.resolveTarget();
    return this.$element;
  }

  public refresh(): void {
    this.rebuild();

  }

  protected bindEvents(): void {
    document.addEventListener('mousedown', this.documentMouseDown);
    document.addEventListener('keydown', this.documentKeyDown);
    window.addEventListener('resize', this.windowReposition);
    window.addEventListener('scroll', this.windowReposition, true);
  }

  public destroy(): void {
    this.detach();
    this.close();
    document.removeEventListener('mousedown', this.documentMouseDown);
    document.removeEventListener('keydown', this.documentKeyDown);
    window.removeEventListener('resize', this.windowReposition);
    window.removeEventListener('scroll', this.windowReposition, true);
    this.rootElement?.remove();
    this.rootElement = null;
    super.destroy();
  }

  // Private methods
  private handleContextMenu = (event: MouseEvent): void => {
    event.preventDefault();
    event.stopPropagation();
    const target = event.target instanceof HTMLElement ? event.target : null;
    this.openAt(event.clientX, event.clientY, target);
  };

  private buildRootClasses(): string {
    const rtl = this.resolvedDir() === 'rtl';
    return [
      'devinux-contextmenu',
      rtl ? 'devinux-contextmenu--rtl' : '',
      this.option.disabled ? 'devinux-contextmenu--disabled' : '',
      this.option.className || ''
    ].filter(Boolean).join(' ');
  }

  private resolvedDir(): 'ltr' | 'rtl' | null {
    if (this.option.rtl) return 'rtl';
    if (this.option.dir === 'ltr' || this.option.dir === 'rtl') return this.option.dir;
    return null;
  }

  private applyDirection(): void {
    if (!this.rootElement) return;
    const rtl = this.resolvedDir() === 'rtl';
    this.rootElement.classList.toggle('devinux-contextmenu--rtl', rtl);
    if (rtl) this.rootElement.setAttribute('dir', 'rtl');
    else if (this.resolvedDir() === 'ltr') this.rootElement.setAttribute('dir', 'ltr');
    else this.rootElement.removeAttribute('dir');
  }

  private resolveTarget(): void {
    if (!this.option.target) return;
    if (typeof this.option.target === 'string') {
      this.targetElement = document.querySelector<HTMLElement>(this.option.target);
    } else {
      this.targetElement = this.option.target;
    }
    this.targetElement?.addEventListener('contextmenu', this.handleContextMenu);
  }

  private rebuild(): void {
    if (!this.rootElement) return;
    this.nodes.clear();
    this.rootElement.replaceChildren();
    this.openPanels = [this.rootElement];
    this.buildPanel(this.rootElement, this.option.items, []);
  }

  private buildPanel(panel: HTMLElement, items: ContextMenuItem[], path: string[]): void {
    items.forEach((item, index) => {
      if (item.hidden === true || item.visible === false) return;
      if (item.line === true || item.type === 'separator') {
        const separator = document.createElement('div');
        separator.className = 'devinux-contextmenu__separator';
        separator.setAttribute('role', 'separator');
        panel.appendChild(separator);
        return;
      }

      const key = item.key || `item-${path.join('-')}-${index}`;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'devinux-contextmenu__item';
      button.setAttribute('role', 'menuitem');
      button.dataset.key = key;
      if (item.disabled) button.disabled = true;

      if (item.checkable) {
        const check = document.createElement('span');
        check.className = 'devinux-contextmenu__check';
        check.setAttribute('aria-hidden', 'true');
        check.textContent = item.checked ? '✓' : '';
        button.appendChild(check);
      } else if (item.icon) {
        const icon = document.createElement('span');
        icon.className = 'devinux-contextmenu__icon';
        const i = document.createElement('i');
        i.className = `fa ${this.normalizeIcon(item.icon)}`;
        icon.appendChild(i);
        button.appendChild(icon);
      } else {
        const spacer = document.createElement('span');
        spacer.className = 'devinux-contextmenu__icon';
        button.appendChild(spacer);
      }

      const label = document.createElement('span');
      label.className = 'devinux-contextmenu__label';
      const title = document.createElement('span');
      title.className = 'devinux-contextmenu__title';
      title.textContent = item.title || '';
      label.appendChild(title);
      if (item.description) {
        const description = document.createElement('span');
        description.className = 'devinux-contextmenu__description';
        description.textContent = item.description;
        label.appendChild(description);
      }
      button.appendChild(label);

      if (item.shortcut) {
        const shortcut = document.createElement('span');
        shortcut.className = 'devinux-contextmenu__shortcut';
        shortcut.textContent = item.shortcut;
        button.appendChild(shortcut);
      }

      if (item.items?.length) {
        const arrow = document.createElement('span');
        arrow.className = 'devinux-contextmenu__arrow';
        arrow.setAttribute('aria-hidden', 'true');
        arrow.textContent = this.resolvedDir() === 'rtl' ? '‹' : '›';
        button.appendChild(arrow);
        button.setAttribute('aria-haspopup', 'menu');
      }

      button.addEventListener('mouseenter', () => this.openSubmenu(button, item, [...path, item.title || key]));
      button.addEventListener('mouseleave', event => this.handleItemMouseLeave(button, event));
      button.addEventListener('click', event => this.handleItemClick(button, item, [...path, item.title || key], event));
      button.addEventListener('keydown', event => this.handleItemKeyDown(button, event));
      panel.appendChild(button);
      this.nodes.set(key, { item, path: [...path, item.title || key], button, panel });
    });
  }

  private normalizeIcon(name: string): string {
    const clean = name.trim();
    if (!clean) return '';
    return clean.startsWith('fa-') ? clean : `fa-${clean}`;
  }

  private showRootPanel(x: number, y: number, target: HTMLElement | null): void {
    if (!this.rootElement) this.render();
    this.closePanels();
    this.openPanels = [this.rootElement!];
    this.rootElement!.hidden = false;
    this.positionPanel(this.rootElement, x, y);
    this.rootElement!.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();
  }

  private positionPanel(panel: HTMLElement | null, x?: number, y?: number): void {
    if (!panel) return;
    const rect = panel.getBoundingClientRect();
    const viewportWidth = document.documentElement.clientWidth;
    const viewportHeight = document.documentElement.clientHeight;
    const left = x ?? 0;
    const top = y ?? 0;
    panel.style.left = `${Math.max(8, Math.min(left, viewportWidth - rect.width - 8))}px`;
    panel.style.top = `${Math.max(8, Math.min(top, viewportHeight - rect.height - 8))}px`;
  }

  private openSubmenu(button: HTMLButtonElement, item: ContextMenuItem, path: string[]): void {
    if (!item.items?.length || item.disabled) return;
    this.closeChildPanels(button);
    const panel = document.createElement('div');
    panel.className = 'devinux-contextmenu devinux-contextmenu__panel';
    panel.setAttribute('role', 'menu');
    panel.setAttribute('dir', this.resolvedDir() || (this.option.dir === 'auto' ? 'ltr' : this.option.dir));
    panel.hidden = false;
    document.body.appendChild(panel);
    this.buildPanel(panel, item.items, path);
    this.openPanels.push(panel);
    const rect = button.getBoundingClientRect();
    const panelRect = panel.getBoundingClientRect();
    const rightSpace = window.innerWidth - rect.right;
    const left = this.resolvedDir() === 'rtl' || rightSpace < panelRect.width
      ? rect.left - panelRect.width
      : rect.right;
    panel.style.left = `${Math.max(8, left)}px`;
    panel.style.top = `${Math.max(8, Math.min(rect.top, window.innerHeight - panelRect.height - 8))}px`;
  }

  private closeChildPanels(button: HTMLButtonElement): void {
    const parentIndex = this.openPanels.indexOf(button.closest('.devinux-contextmenu') as HTMLElement);
    if (parentIndex < 0) return;
    this.openPanels.slice(parentIndex + 1).forEach(panel => panel.remove());
    this.openPanels = this.openPanels.slice(0, parentIndex + 1);
  }

  private handleItemMouseLeave(button: HTMLButtonElement, event: MouseEvent): void {
    const target = event.relatedTarget;
    if (target instanceof HTMLElement && target.closest('.devinux-contextmenu')) return;
    const panel = button.closest('.devinux-contextmenu');
    if (panel && panel !== this.rootElement) return;
  }

  private handleItemClick(
    button: HTMLButtonElement,
    item: ContextMenuItem,
    path: string[],
    event: MouseEvent
  ): void {
    if (item.disabled) return;
    if (item.items?.length) return;

    if (item.checkable) {
      item.checked = !item.checked;
      this.rebuild();
    }

    item.onClick?.(item, event);
    this.option.onSelect?.(item, path);
    this.trigger('select', { item, path });
    this.close();
  }

  private handleItemKeyDown(button: HTMLButtonElement, event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      this.close();
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const items = Array.from(button.parentElement?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') || []);
      const index = items.indexOf(button);
      const next = event.key === 'ArrowDown'
        ? (index + 1) % items.length
        : (index - 1 + items.length) % items.length;
      items[next]?.focus();
    }
  }

  private handleDocumentMouseDown(event: MouseEvent): void {
    if (!this.isOpen()) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest('.devinux-contextmenu')) return;
    this.close();
  }

  private handleDocumentKeyDown(event: KeyboardEvent): void {
    if (event.key !== 'Escape' || !this.isOpen()) return;
    event.preventDefault();
    this.close();
  }

  private closePanels(): void {
    this.openPanels.forEach((panel, index) => {
      if (index === 0) {
        panel.hidden = true;
      } else {
        panel.remove();
      }
    });
    this.openPanels = [];
  }

  private findItem(
    items: ContextMenuItem[],
    key: string,
    callback: (item: ContextMenuItem) => void
  ): boolean {
    for (const item of items) {
      if (item.key === key) {
        callback(item);
        return true;
      }
      if (item.items && this.findItem(item.items, key, callback)) return true;
    }
    return false;
  }

  private removeFrom(items: ContextMenuItem[], key: string): boolean {
    const index = items.findIndex(item => item.key === key);
    if (index >= 0) {
      items.splice(index, 1);
      return true;
    }
    return items.some(item => item.items ? this.removeFrom(item.items, key) : false);
  }

  // Static factory methods
  public static create(option?: Partial<devinuxContextMenuOption>): devinuxContextMenu {
    return new devinuxContextMenu(option);
  }
}
