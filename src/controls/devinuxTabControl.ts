// Devinux UI Toolkit - TabControl Component
import { devinux, d, devinuxEvents } from '../base/devinux.js';
import { devinuxPage, devinuxPageOption, type PageContent } from './devinuxPage.js';

/**
 * DEVINUX COMPONENT INSTRUCTIONS
 *
 * Latest Changes:
 * - Added the TabControl component with an accessible tablist and tabpanels.
 * - Every tab panel is rendered through a devinuxPage (portal mode by default).
 * - Added lazy page creation, keep alive panels and per-tab page options.
 * - Added keyboard navigation (arrows, Home, End), RTL support and sizes.
 * - Added addItem/removeItem/select/getPage helpers.
 *
 * Requirements:
 * - Tab content must always be displayed through devinuxPage; never render raw content directly.
 * - A devinuxPage instance can be passed as item.content and is used as is (not destroyed by the control).
 * - Keep devinuxTabControlOption defaults so the component works without options.
 * - Keep every internal helper private and keep the class member order of the toolkit.
 */

export type TabControlSize = 'sm' | 'md' | 'lg';

export interface TabControlItem {
  id?: string;
  label: string;
  icon?: string;
  content?: PageContent | devinuxPage;
  disabled?: boolean;
  page?: Partial<devinuxPageOption>;
}

interface TabRecord {
  key: string;
  item: TabControlItem;
  page: devinuxPage | null;
  owned: boolean;
}

export class devinuxTabControlOption {
  // Data
  items: TabControlItem[] = [];
  activeId: string = '';
  activeIndex: number = 0;

  // Behaviour
  lazy: boolean = true;
  keepAlive: boolean = true;

  // Page content
  page: Partial<devinuxPageOption> = {};

  // Appearance
  size: TabControlSize = 'md';
  fill: boolean = false;
  rtl: boolean = false;
  dir: 'ltr' | 'rtl' | 'auto' = 'auto';
  ariaLabel: string = 'Tabs';
  className: string = '';
  style: Record<string, string> = {};
  scrollPrevContent: string = '<i class="fa fa-chevron-left" aria-hidden="true"></i>';
  scrollNextContent: string = '<i class="fa fa-chevron-right" aria-hidden="true"></i>';
  scrollPrevLabel: string = 'Scroll tabs left';
  scrollNextLabel: string = 'Scroll tabs right';

  // Events
  onChange?: (item: TabControlItem, index: number) => void;
  onTabClick?: (item: TabControlItem, index: number, e: MouseEvent) => void;
  onPageReady?: (page: devinuxPage, item: TabControlItem, index: number) => void;
}

export class devinuxTabControl extends devinux {
  // Options
  public option: devinuxTabControlOption = new devinuxTabControlOption();

  // Properties
  private rootElement: HTMLElement | null = null;
  private navElement: HTMLElement | null = null;
  private navViewportElement: HTMLElement | null = null;
  private navPrevButton: HTMLButtonElement | null = null;
  private navNextButton: HTMLButtonElement | null = null;
  private panelsElement: HTMLElement | null = null;
  private records: TabRecord[] = [];
  private keys: WeakMap<TabControlItem, string> = new WeakMap();
  private keyCounter: number = 0;

  // Constructor
  public constructor(option?: Partial<devinuxTabControlOption>) {
    super('tabcontrol');

    if (option) {
      Object.assign(this.option, option);
    }
  }

  // Setters & Getters
  public setItems(items: TabControlItem[]): this {
    this.option.items = items;
    this.syncRecords();
    this.rebuild();
    return this;
  }

  public getItems(): TabControlItem[] {
    return this.option.items;
  }

  public setActiveIndex(index: number): this {
    return this.select(index);
  }

  public getActiveIndex(): number {
    return this.option.activeIndex;
  }

  public getActiveItem(): TabControlItem | undefined {
    return this.option.items[this.option.activeIndex];
  }

  public setSize(size: TabControlSize): this {
    this.option.size = size;
    this.refreshSize();
    return this;
  }

  public getSize(): TabControlSize {
    return this.option.size;
  }

  public setFill(fill: boolean): this {
    this.option.fill = fill;
    this.refreshFill();
    return this;
  }

  public getFill(): boolean {
    return this.option.fill;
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
  public addItem(item: TabControlItem): this {
    this.option.items.push(item);
    this.syncRecords();
    this.rebuild();
    return this;
  }

  public removeItem(target: number | string): this {
    const index = this.findIndex(target);
    if (index < 0) return this;

    const [removed] = this.option.items.splice(index, 1);

    if (removed) {
      const key = this.getKey(removed);
      const record = this.records.find(entry => entry.key === key);

      if (record) {
        this.destroyRecord(record);
        this.records = this.records.filter(entry => entry !== record);
      }
    }

    if (index < this.option.activeIndex) {
      this.option.activeIndex -= 1;
    }

    this.option.activeIndex = Math.min(this.option.activeIndex, Math.max(0, this.option.items.length - 1));
    this.option.activeId = '';
    this.syncRecords();
    this.rebuild();
    return this;
  }

  public select(target: number | string, emit: boolean = true): this {
    const index = this.findIndex(target);
    if (index < 0) return this;

    const item = this.option.items[index];
    if (item.disabled) return this;

    const changed = index !== this.option.activeIndex;
    const previous = this.records[this.option.activeIndex];

    this.option.activeIndex = index;
    this.option.activeId = item.id || '';

    if (changed && !this.option.keepAlive && previous?.owned) {
      previous.page?.destroy();
      previous.page = null;
    }

    this.syncTabs();
    this.syncPanels();
    this.activatePanel(index);

    if (changed && emit) {
      this.trigger(devinuxEvents.change, { item, index });
      this.option.onChange?.(item, index);
    }

    return this;
  }

  public getPage(target?: number | string): devinuxPage | null {
    if (target === undefined) {
      return this.records[this.option.activeIndex]?.page ?? null;
    }

    const index = this.findIndex(target);
    return index < 0 ? null : this.records[index]?.page ?? null;
  }

  public getPages(): devinuxPage[] {
    return this.records
      .map(record => record.page)
      .filter((page): page is devinuxPage => page !== null);
  }

  public refresh(): void {
    if (!this.$element) return;

    this.syncTabs();
    this.syncPanels();
    this.refreshSize();
    this.refreshFill();
    this.refreshRtl();
  }

  // Render
  public render(): d {
    const rtl = this.option.rtl || this.option.dir === 'rtl';

    const classes = [
      'devinux-tabcontrol',
      `devinux-tabcontrol--${this.option.size}`,
      this.option.fill ? 'devinux-tabcontrol--fill' : '',
      rtl ? 'devinux-tabcontrol--rtl' : '',
      this.option.className || ''
    ].filter(Boolean).join(' ');

    const attrs = [
      `id="${this.id}"`,
      `class="${classes}"`,
      `data-type="${this.classid}"`,
      rtl ? 'dir="rtl"' : '',
      `aria-label="${this.escapeHtml(this.option.ariaLabel)}"`
    ].filter(Boolean).join(' ');

    const $el = d.fromHtml(`<div ${attrs}></div>`);
    this.$element = $el;
    this.rootElement = $el.get(0) || null;
    this.applyStyles(this.rootElement, this.option.style);

    if (!this.rootElement) return $el;

    this.syncRecords();
    this.buildStructure();
    this.initialize();

    return $el;
  }

  // Sample
  public sample(): d {
    return new devinuxTabControl({
      items: [
        { label: 'Overview', icon: 'circle-info', content: '<p style="margin: 0;">Overview content rendered through a Page.</p>' },
        { label: 'Settings', icon: 'gear', content: '<p style="margin: 0;">Settings content rendered through a Page.</p>' },
        { label: 'Disabled', content: '', disabled: true }
      ]
    }).render();
  }

  // Protected Methods
  protected bindEvents(): void {
    if (!this.navElement) return;

    this.navElement.addEventListener('click', (e: MouseEvent) => this.handleTabClick(e));
    this.navElement.addEventListener('keydown', (e: KeyboardEvent) => this.handleTabKeyDown(e));
    this.navElement.addEventListener('scroll', () => this.updateNavScrollControls(), { passive: true });
    this.navPrevButton?.addEventListener('click', () => this.scrollTabs(-1));
    this.navNextButton?.addEventListener('click', () => this.scrollTabs(1));
    window.addEventListener('resize', this.onNavResize);
  }

  // Private Methods
  private getKey(item: TabControlItem): string {
    let key = this.keys.get(item);

    if (!key) {
      key = item.id || `t${++this.keyCounter}`;
      this.keys.set(item, key);
    }

    return key;
  }

  private syncRecords(): void {
    const next: TabRecord[] = [];

    this.option.items.forEach(item => {
      const key = this.getKey(item);
      const existing = this.records.find(record => record.key === key);

      if (existing) {
        existing.item = item;
        next.push(existing);
      } else {
        next.push({ key, item, page: null, owned: false });
      }
    });

    this.records
      .filter(record => !next.includes(record))
      .forEach(record => this.destroyRecord(record));

    this.records = next;
    this.normalizeActiveIndex();
  }

  private normalizeActiveIndex(): void {
    const items = this.option.items;
    if (items.length === 0) {
      this.option.activeIndex = 0;
      this.option.activeId = '';
      return;
    }

    if (this.option.activeId) {
      const byId = items.findIndex(item => item.id === this.option.activeId);
      if (byId >= 0 && !items[byId].disabled) {
        this.option.activeIndex = byId;
        return;
      }
    }

    let index = Math.min(Math.max(this.option.activeIndex, 0), items.length - 1);

    if (items[index].disabled) {
      const nextEnabled = items.findIndex(item => !item.disabled);
      index = nextEnabled >= 0 ? nextEnabled : 0;
    }

    this.option.activeIndex = index;
    this.option.activeId = items[index].id || '';
  }

  private findIndex(target: number | string): number {
    if (typeof target === 'number') {
      return target >= 0 && target < this.option.items.length ? target : -1;
    }

    return this.option.items.findIndex(item => item.id === target);
  }

  private buildStructure(): void {
    const root = this.rootElement;
    if (!root) return;

    root.innerHTML = '';

    const nav = document.createElement('div');
    nav.className = 'devinux-tabcontrol__nav';
    nav.setAttribute('role', 'tablist');
    nav.setAttribute('aria-label', this.option.ariaLabel);

    const navViewport = document.createElement('div');
    navViewport.className = 'devinux-tabcontrol__nav-viewport';
    const previous = document.createElement('button');
    previous.type = 'button';
    previous.className = 'devinux-tabcontrol__scroll devinux-tabcontrol__scroll--prev';
    previous.setAttribute('aria-label', this.option.scrollPrevLabel);
    previous.innerHTML = this.option.scrollPrevContent;
    const next = document.createElement('button');
    next.type = 'button';
    next.className = 'devinux-tabcontrol__scroll devinux-tabcontrol__scroll--next';
    next.setAttribute('aria-label', this.option.scrollNextLabel);
    next.innerHTML = this.option.scrollNextContent;
    navViewport.append(previous, nav, next);

    const panels = document.createElement('div');
    panels.className = 'devinux-tabcontrol__panels';

    this.navElement = nav;
    this.navViewportElement = navViewport;
    this.navPrevButton = previous;
    this.navNextButton = next;
    this.panelsElement = panels;

    this.records.forEach(record => {
      nav.appendChild(this.buildTab(record));
      panels.appendChild(this.buildPanel(record));
    });

    root.append(navViewport, panels);

    this.syncTabs();
    this.syncPanels();
    this.activatePanel(this.option.activeIndex);
    this.updateNavScrollControls();
    window.requestAnimationFrame(() => this.updateNavScrollControls());
    window.setTimeout(() => this.updateNavScrollControls(), 80);
  }

  private buildTab(record: TabRecord): HTMLButtonElement {
    const item = record.item;
    const tab = document.createElement('button');

    tab.type = 'button';
    tab.id = `${this.id}-tab-${record.key}`;
    tab.className = 'devinux-tabcontrol__tab';
    tab.dataset.tabKey = record.key;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', `${this.id}-panel-${record.key}`);
    tab.setAttribute('aria-selected', 'false');
    tab.tabIndex = -1;

    if (item.disabled) {
      tab.disabled = true;
      tab.setAttribute('aria-disabled', 'true');
    }

    if (item.icon) {
      const icon = document.createElement('i');
      icon.className = `fa fa-${item.icon} devinux-tabcontrol__icon`;
      icon.setAttribute('aria-hidden', 'true');
      tab.appendChild(icon);
    }

    const label = document.createElement('span');
    label.className = 'devinux-tabcontrol__label';
    label.textContent = item.label;
    tab.appendChild(label);

    return tab;
  }

  private buildPanel(record: TabRecord): HTMLElement {
    const panel = document.createElement('div');

    panel.id = `${this.id}-panel-${record.key}`;
    panel.className = 'devinux-tabcontrol__panel';
    panel.dataset.tabKey = record.key;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', `${this.id}-tab-${record.key}`);
    panel.tabIndex = 0;
    panel.hidden = true;

    return panel;
  }

  private syncTabs(): void {
    const nav = this.navElement;
    if (!nav) return;

    Array.from(nav.querySelectorAll<HTMLButtonElement>('.devinux-tabcontrol__tab')).forEach(tab => {
      const key = tab.dataset.tabKey;
      const index = this.records.findIndex(record => record.key === key);
      const active = index === this.option.activeIndex;

      tab.classList.toggle('devinux-tabcontrol__tab--active', active);
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
      tab.tabIndex = active ? 0 : -1;
    });
  }

  private syncPanels(): void {
    const panels = this.panelsElement;
    if (!panels) return;

    Array.from(panels.querySelectorAll<HTMLElement>('.devinux-tabcontrol__panel')).forEach(panel => {
      const key = panel.dataset.tabKey;
      const index = this.records.findIndex(record => record.key === key);
      panel.hidden = index !== this.option.activeIndex;
    });
  }

  private activatePanel(index: number): void {
    const record = this.records[index];
    const panels = this.panelsElement;
    if (!record || !panels) return;

    const panel = panels.querySelector<HTMLElement>(`[data-tab-key="${record.key}"]`);
    if (!panel) return;

    this.attachPage(record, panel);
  }

  private attachPage(record: TabRecord, panel: HTMLElement): devinuxPage {
    const page = this.ensurePage(record);
    const element = page.getElement();

    if (page.isOpen() && element) {
      // Already rendered: move it without firing open events again.
      if (element.parentElement !== panel) panel.appendChild(element);
      element.hidden = false;
      return page;
    }

    page.portalTo(panel);
    return page;
  }

  private ensurePage(record: TabRecord): devinuxPage {
    if (record.page) return record.page;

    const item = record.item;

    if (item.content instanceof devinuxPage) {
      record.page = item.content;
      record.owned = false;
    } else {
      record.page = new devinuxPage({
        width: '100%',
        ...this.option.page,
        ...item.page,
        content: item.content ?? ''
      });
      record.owned = true;
    }

    const index = this.records.indexOf(record);
    this.option.onPageReady?.(record.page, item, index);
    this.trigger('pageready', { page: record.page, item, index });

    return record.page;
  }

  private handleTabClick(e: MouseEvent): void {
    const target = e.target as HTMLElement | null;
    const tab = target?.closest<HTMLButtonElement>('.devinux-tabcontrol__tab');
    if (!tab || tab.disabled) return;

    const index = this.records.findIndex(record => record.key === tab.dataset.tabKey);
    if (index < 0) return;

    const item = this.option.items[index];
    this.select(index);
    this.option.onTabClick?.(item, index, e);
  }

  private handleTabKeyDown(e: KeyboardEvent): void {
    const keys = ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'Home', 'End'];
    if (!keys.includes(e.key)) return;

    const count = this.option.items.length;
    if (count === 0) return;

    e.preventDefault();

    const rtl = this.option.rtl || this.option.dir === 'rtl';
    const forward = e.key === 'ArrowDown' || (e.key === 'ArrowRight' && !rtl) || (e.key === 'ArrowLeft' && rtl);
    const backward = e.key === 'ArrowUp' || (e.key === 'ArrowLeft' && !rtl) || (e.key === 'ArrowRight' && rtl);

    let next = this.option.activeIndex;

    if (e.key === 'Home') {
      next = 0;
    } else if (e.key === 'End') {
      next = count - 1;
    } else {
      const step = forward ? 1 : backward ? -1 : 0;
      if (step === 0) return;

      for (let i = 1; i <= count; i += 1) {
        const candidate = ((this.option.activeIndex + step * i) % count + count) % count;
        if (!this.option.items[candidate].disabled) {
          next = candidate;
          break;
        }
      }
    }

    if (this.option.items[next].disabled) return;

    this.select(next);
    this.navElement?.querySelector<HTMLButtonElement>(`[data-tab-key="${this.records[next].key}"]`)?.focus();
  }

  private refreshSize(): void {
    if (!this.$element) return;

    (['sm', 'md', 'lg'] as TabControlSize[]).forEach(size =>
      this.$element!.removeClass(`devinux-tabcontrol--${size}`)
    );
    this.$element.addClass(`devinux-tabcontrol--${this.option.size}`);
  }

  private refreshFill(): void {
    if (!this.$element) return;

    if (this.option.fill) {
      this.$element.addClass('devinux-tabcontrol--fill');
    } else {
      this.$element.removeClass('devinux-tabcontrol--fill');
    }
  }

  private refreshRtl(): void {
    if (!this.$element) return;

    const rtl = this.option.rtl || this.option.dir === 'rtl';
    if (rtl) {
      this.$element.addClass('devinux-tabcontrol--rtl');
      this.$element.attr('dir', 'rtl');
    } else {
      this.$element.removeClass('devinux-tabcontrol--rtl');
      this.$element.attr('dir', 'ltr');
    }
  }

  private rebuild(): void {
    if (!this.$element || !this.rootElement) return;

    this.buildStructure();
    this.refreshSize();
    this.refreshFill();
    this.refreshRtl();
  }

  private destroyRecord(record: TabRecord): void {
    if (record.owned) {
      record.page?.destroy();
    }

    record.page = null;
  }

  public destroy(): void {
    this.records.forEach(record => this.destroyRecord(record));
    this.records = [];
    this.keys = new WeakMap();

    this.rootElement = null;
    this.navElement = null;
    this.navViewportElement = null;
    this.navPrevButton = null;
    this.navNextButton = null;
    window.removeEventListener('resize', this.onNavResize);
    this.panelsElement = null;

    super.destroy();
  }

  private onNavResize = (): void => {
    this.updateNavScrollControls();
  };

  private scrollTabs(direction: -1 | 1): void {
    if (!this.navElement) return;
    this.navElement.scrollBy({
      left: direction * Math.max(160, this.navElement.clientWidth * 0.7),
      behavior: 'smooth'
    });
  }

  private updateNavScrollControls(): void {
    const nav = this.navElement;
    const viewport = this.navViewportElement;
    if (!nav || !viewport) return;

    const overflow = nav.scrollWidth > nav.clientWidth + 1;
    viewport.classList.toggle('is-overflowing', overflow);
    if (this.navPrevButton) this.navPrevButton.disabled = !overflow || nav.scrollLeft <= 1;
    if (this.navNextButton) this.navNextButton.disabled = !overflow || nav.scrollLeft + nav.clientWidth >= nav.scrollWidth - 1;
  }

  // Static factory methods
  public static create(option?: Partial<devinuxTabControlOption>): devinuxTabControl {
    return new devinuxTabControl(option);
  }

  public static rtl(option?: Partial<devinuxTabControlOption>): devinuxTabControl {
    return new devinuxTabControl({ ...option, rtl: true });
  }
}
