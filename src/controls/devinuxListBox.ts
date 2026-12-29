// Devinux UI Toolkit - ListBox Component
import { devinux, d, devinuxEvents } from '../base/devinux.js';

/**
 * DEVINUX COMPONENT INSTRUCTIONS
 *
 * Latest Changes:
 * - Added the ListBox component with single and multi selection modes.
 * - Added a checkbox/radio indicator per item.
 * - Added pagination with page numbers, first/prev/next/last and a page-size selector.
 * - Added local and AJAX filtering through a search box above the list.
 * - Added an AJAX data source (url or fetcher) with debounced search, request
 *   cancellation, a loading state and error handling.
 * - Added per-item disabled state, icons, descriptions, RTL and keyboard navigation.
 *
 * Requirements:
 * - Keep devinuxListBoxOption defaults so the component works without options.
 * - Keep the selection stable across pages and across filter changes.
 * - Remote mode must work with a URL, a custom `fetcher`, or `params`/`responseMapper`.
 * - Keep every internal helper private and keep the class member order of the toolkit.
 */

// ============================================================================
// Types
// ============================================================================

export type ListBoxMode = 'single' | 'multi';

export interface ListBoxItem {
  label: string;
  value: string;
  disabled?: boolean;
  icon?: string;
  description?: string;
}

export interface ListBoxPage {
  current: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface ListBoxFetchContext {
  query: string;
  page: number;
  pageSize: number;
  signal: AbortSignal;
}

export type ListBoxFetcher = (context: ListBoxFetchContext) => Promise<ListBoxItem[] | { items: ListBoxItem[]; total?: number }>;

export interface ListBoxLoadMeta {
  items: ListBoxItem[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  query: string;
  duration: number;
}

export type ListBoxLogger = (level: 'debug' | 'info' | 'warn' | 'error', message: string, data?: unknown) => void;

// ============================================================================
// Option class
// ============================================================================

export class devinuxListBoxOption {
  // Data
  public items: ListBoxItem[] = [];
  public selectedValues: string[] = [];

  // Behaviour
  public mode: ListBoxMode = 'single';
  public showCheckbox: boolean = true;
  public isPaginational: boolean = true;
  public isFilterable: boolean = false;
  public pageSize: number = 5;
  public pageSizeOptions: number[] = [5, 10, 20, 50];
  public disabled: boolean = false;

  // Appearance
  public rtl: boolean = false;
  public dir: 'ltr' | 'rtl' | 'auto' = 'auto';
  public className: string = '';
  public style: Record<string, string> = {};
  public ariaLabel: string = 'List box';

  // AJAX data source
  public ajax: boolean = false;
  public url: string = '';
  public method: 'GET' | 'POST' = 'GET';
  public fetcher: ListBoxFetcher | null = null;
  public headers: Record<string, string> = {};
  public params: Record<string, string | number | boolean> = {};
  public credentials: RequestCredentials = 'same-origin';
  public responseMapper?: (data: unknown) => ListBoxItem[] | { items: ListBoxItem[]; total?: number };
  public queryParam: string = 'q';
  public pageParam: string = 'page';
  public pageSizeParam: string = 'pageSize';
  public debounce: number = 250;

  // Texts
  public emptyText: string = 'No items';
  public noMatchText: string = 'No matching items';
  public loadingText: string = 'Loading...';
  public errorText: string = 'Could not load the items';
  public filterPlaceholder: string = 'Search...';
  public pageLabel: string = 'Page';
  public ofLabel: string = 'of';
  public itemsLabel: string = 'items';
  public firstText: string = 'First';
  public prevText: string = 'Prev';
  public nextText: string = 'Next';
  public lastText: string = 'Last';

  // Logger
  public logger?: ListBoxLogger;

  // Events
  public onChange?: (values: string[], items: ListBoxItem[]) => void;
  public onSelect?: (value: string, item: ListBoxItem) => void;
  public onDeselect?: (value: string, item: ListBoxItem) => void;
  public onFilter?: (query: string) => void;
  public onPageChange?: (page: number, pageSize: number, totalPages: number) => void;
  public onItemClick?: (value: string, item: ListBoxItem, e: MouseEvent) => void;
  public onLoad?: (meta: ListBoxLoadMeta) => void;
  public onError?: (error: unknown) => void;
}

// ============================================================================
// Component
// ============================================================================

export class devinuxListBox extends devinux {
  // Options
  public option: devinuxListBoxOption = new devinuxListBoxOption();

  // Elements
  private rootElement: HTMLElement | null = null;
  private listElement: HTMLElement | null = null;
  private pagerElement: HTMLElement | null = null;
  private searchElement: HTMLInputElement | null = null;
  private loaderElement: HTMLElement | null = null;

  // State
  private selectedValues: string[] = [];
  private sourceItems: ListBoxItem[] = [];
  private visibleItems: ListBoxItem[] = [];
  private knownItems: Map<string, ListBoxItem> = new Map();
  private pageState: ListBoxPage = { current: 1, pageSize: 5, total: 0, totalPages: 0 };
  private filterQuery: string = '';
  private loading: boolean = false;
  private loadError: string = '';
  private abortController: AbortController | null = null;
  private requestToken: number = 0;
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private logs: string[] = [];

  // Constructor
  public constructor(option?: Partial<devinuxListBoxOption>) {
    super('listbox');

    if (option) {
      Object.assign(this.option, option);
    }

    if (!this.option.ajax && (this.option.url || this.option.fetcher)) {
      this.option.ajax = true;
    }

    this.pageState.pageSize = this.option.pageSize;
    this.registerItems(this.option.items);
    this.sourceItems = [...this.option.items];
    this.selectedValues = this.normalizeSelection(this.option.selectedValues);
    this.syncLocalPage();
  }

  // Setters & Getters
  public setItems(items: ListBoxItem[]): this {
    this.option.items = items;
    this.registerItems(items);
    this.sourceItems = [...items];
    this.selectedValues = this.normalizeSelection(this.selectedValues);
    this.syncLocalPage();
    this.rebuild();
    return this;
  }

  public getItems(): ListBoxItem[] {
    return [...this.option.items];
  }

  public setSelectedValues(values: string[]): this {
    this.selectedValues = this.normalizeSelection(values);
    this.refreshSelection();
    this.emitChange();
    return this;
  }

  public getSelectedValues(): string[] {
    return [...this.selectedValues];
  }

  public getSelectedItems(): ListBoxItem[] {
    return this.selectedValues
      .map(value => this.knownItems.get(value))
      .filter((item): item is ListBoxItem => !!item);
  }

  public setMode(mode: ListBoxMode): this {
    this.option.mode = mode;

    if (mode === 'single' && this.selectedValues.length > 1) {
      this.selectedValues = [this.selectedValues[0]];
    }

    this.refreshMode();
    this.refreshSelection();
    return this;
  }

  public getMode(): ListBoxMode {
    return this.option.mode;
  }

  public setFilter(query: string): this {
    this.filterQuery = query;
    if (this.searchElement && this.searchElement.value !== query) {
      this.searchElement.value = query;
    }
    this.applyFilter();
    return this;
  }

  public getFilter(): string {
    return this.filterQuery;
  }

  public clearFilter(): this {
    return this.setFilter('');
  }

  public setPage(page: number): this {
    const target = Math.max(1, Math.min(page, this.pageState.totalPages || 1));

    if (target === this.pageState.current) return this;

    this.pageState.current = target;
    this.loadPage();

    this.trigger('pagechange', { page: target, pageSize: this.pageState.pageSize, totalPages: this.pageState.totalPages });
    this.option.onPageChange?.(target, this.pageState.pageSize, this.pageState.totalPages);
    return this;
  }

  public getPage(): ListBoxPage {
    return { ...this.pageState };
  }

  public setPageSize(pageSize: number): this {
    const size = Math.max(1, Math.floor(pageSize));
    this.pageState.pageSize = size;
    this.option.pageSize = size;
    this.pageState.current = 1;
    this.loadPage();
    return this;
  }

  public getPageSize(): number {
    return this.pageState.pageSize;
  }

  public setShowCheckbox(show: boolean): this {
    this.option.showCheckbox = show;
    this.rebuild();
    return this;
  }

  public getShowCheckbox(): boolean {
    return this.option.showCheckbox;
  }

  public setPaginational(paginational: boolean): this {
    this.option.isPaginational = paginational;
    this.pageState.current = 1;
    this.syncLocalPage();
    this.rebuild();
    return this;
  }

  public getPaginational(): boolean {
    return this.option.isPaginational;
  }

  public setFilterable(filterable: boolean): this {
    this.option.isFilterable = filterable;
    this.rebuildShell();
    return this;
  }

  public getFilterable(): boolean {
    return this.option.isFilterable;
  }

  public setDisabled(disabled: boolean): this {
    this.option.disabled = disabled;
    this.refreshDisabled();
    return this;
  }

  public getDisabled(): boolean {
    return this.option.disabled;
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
  public reload(): this {
    if (this.isRemote()) {
      this.requestItems();
      return this;
    }

    this.syncLocalPage();
    this.renderList();
    this.renderPager();
    return this;
  }

  public selectValue(value: string): this {
    const item = this.knownItems.get(value);
    if (item && this.isItemDisabled(item)) return this;

    if (this.option.mode === 'single') {
      if (this.selectedValues.length === 1 && this.selectedValues[0] === value) return this;
      this.selectedValues = [value];
    } else {
      if (this.selectedValues.includes(value)) return this;
      this.selectedValues.push(value);
    }

    this.afterSelect(value, item);
    return this;
  }

  public deselectValue(value: string): this {
    if (!this.selectedValues.includes(value)) return this;

    this.selectedValues = this.selectedValues.filter(itemValue => itemValue !== value);
    this.afterDeselect(value, this.knownItems.get(value));
    return this;
  }

  public toggleValue(value: string): this {
    if (this.isSelected(value)) {
      if (this.option.mode === 'single') return this;
      return this.deselectValue(value);
    }

    return this.selectValue(value);
  }

  public clearSelection(): this {
    if (this.selectedValues.length === 0) return this;

    this.selectedValues = [];
    this.refreshSelection();
    this.emitChange();
    return this;
  }

  public selectAll(): this {
    if (this.option.mode === 'single') return this;

    const values = this.visibleItems.filter(item => !this.isItemDisabled(item)).map(item => item.value);
    if (values.length === 0) return this;
    if (values.every(value => this.selectedValues.includes(value))) return this;

    values.forEach(value => {
      if (!this.selectedValues.includes(value)) this.selectedValues.push(value);
    });

    this.refreshSelection();
    this.emitChange();
    return this;
  }

  public isSelected(value: string): boolean {
    return this.selectedValues.includes(value);
  }

  public getLogs(): string[] {
    return [...this.logs];
  }

  public clearLogs(): this {
    this.logs = [];
    return this;
  }

  public focus(): this {
    (this.searchElement ?? this.listElement)?.focus();
    return this;
  }

  public blur(): this {
    const active = document.activeElement as HTMLElement | null;
    if (active && this.rootElement?.contains(active)) {
      active.blur();
    }
    return this;
  }

  public refresh(): void {
    this.refreshMode();
    this.refreshDisabled();
    this.refreshRtl();

    if (this.isRemote()) {
      this.requestItems();
      return;
    }

    this.syncLocalPage();
    this.renderList();
    this.renderPager();
  }

  // Render
  public render(): d {
    const rtl = this.option.rtl || this.option.dir === 'rtl';

    const classes = [
      'devinux-listbox',
      `devinux-listbox--${this.option.mode}`,
      this.option.disabled ? 'devinux-listbox--disabled' : '',
      rtl ? 'devinux-listbox--rtl' : '',
      this.option.className || ''
    ].filter(Boolean).join(' ');

    const html = `
      <div
        id="${this.id}"
        class="${classes}"
        data-type="${this.classid}"
        ${rtl ? 'dir="rtl"' : ''}
        ${this.option.disabled ? 'aria-disabled="true"' : ''}
      >${this.buildShellHtml()}</div>
    `;

    const $el = d.fromHtml(html);
    this.$element = $el;
    this.rootElement = $el.get(0) || null;

    this.applyStyles(this.rootElement, this.option.style);
    this.cacheElements();
    this.bindShellEvents();

    if (this.isRemote()) {
      this.requestItems();
    } else {
      this.syncLocalPage();
      this.renderList();
      this.renderPager();
    }

    this.initialize();
    return $el;
  }

  // Sample
  public sample(): d {
    return new devinuxListBox({
      items: [
        { label: 'Option A', value: 'a' },
        { label: 'Option B', value: 'b' },
        { label: 'Option C', value: 'c', disabled: true }
      ],
      selectedValues: ['a']
    }).render();
  }

  // Private Methods
  private isRemote(): boolean {
    return !!this.option.fetcher || !!this.option.url;
  }

  private registerItems(items: ListBoxItem[]): void {
    items.forEach(item => this.knownItems.set(item.value, item));
  }

  private findItem(value: string): ListBoxItem | undefined {
    return this.knownItems.get(value);
  }

  private isItemDisabled(item: ListBoxItem): boolean {
    return this.option.disabled || item.disabled === true;
  }

  private normalizeSelection(values: string[]): string[] {
    const unique = [...new Set(values)].filter(value => {
      const item = this.knownItems.get(value);
      if (!item) return this.isRemote();
      return !this.isItemDisabled(item);
    });

    return this.option.mode === 'single' ? unique.slice(0, 1) : unique;
  }

  // Shell ------------------------------------------------------------------
  private buildShellHtml(): string {
    const search = this.option.isFilterable ? this.buildSearchHtml() : '';

    return `
      ${search}
      <div class="devinux-listbox__body">
        <div
          class="devinux-listbox__list"
          role="listbox"
          aria-label="${this.escapeHtml(this.option.ariaLabel)}"
          aria-multiselectable="${this.option.mode === 'multi'}"
          tabindex="0"
        ></div>
        <div class="devinux-listbox__loader" hidden></div>
      </div>
      <div class="devinux-listbox__pager" role="presentation" hidden></div>
    `;
  }

  private buildSearchHtml(): string {
    return `
      <div class="devinux-listbox__search">
        <span class="devinux-listbox__search-icon fa fa-magnifying-glass" aria-hidden="true"></span>
        <input
          type="search"
          class="devinux-listbox__search-input"
          placeholder="${this.escapeHtml(this.option.filterPlaceholder)}"
          aria-label="${this.escapeHtml(this.option.filterPlaceholder)}"
          value="${this.escapeHtml(this.filterQuery)}"
          ${this.option.disabled ? 'disabled' : ''}
        />
      </div>
    `;
  }

  private cacheElements(): void {
    this.listElement = this.rootElement?.querySelector('.devinux-listbox__list') ?? null;
    this.pagerElement = this.rootElement?.querySelector('.devinux-listbox__pager') ?? null;
    this.searchElement = this.rootElement?.querySelector('.devinux-listbox__search-input') ?? null;
    this.loaderElement = this.rootElement?.querySelector('.devinux-listbox__loader') ?? null;
  }

  private bindShellEvents(): void {
    this.listElement?.addEventListener('keydown', event => this.handleKeyDown(event));
    this.searchElement?.addEventListener('input', this.handleSearchInput);
  }

  private rebuildShell(): void {
    if (!this.rootElement) return;

    this.rootElement.innerHTML = this.buildShellHtml();
    this.cacheElements();
    this.bindShellEvents();
    this.refreshDisabled();
    this.renderList();
    this.renderPager();
  }

  private rebuild(): void {
    if (!this.rootElement) return;

    this.refreshMode();
    this.refreshDisabled();
    this.refreshRtl();
    this.renderList();
    this.renderPager();
  }

  // Filtering --------------------------------------------------------------
  private handleSearchInput = (event: Event): void => {
    const value = (event.target as HTMLInputElement).value;
    this.filterQuery = value;

    if (this.debounceTimer) clearTimeout(this.debounceTimer);

    if (this.isRemote()) {
      this.debounceTimer = setTimeout(() => this.applyFilter(), Math.max(0, this.option.debounce));
      return;
    }

    this.applyFilter();
  };

  private applyFilter(): void {
    this.pageState.current = 1;
    this.trigger('filter', { query: this.filterQuery });
    this.option.onFilter?.(this.filterQuery);

    if (this.isRemote()) {
      this.requestItems();
      return;
    }

    this.syncLocalPage();
    this.renderList();
    this.renderPager();
  }

  private localFiltered(): ListBoxItem[] {
    const query = this.filterQuery.trim().toLowerCase();
    if (!query) return this.sourceItems;

    return this.sourceItems.filter(item =>
      item.label.toLowerCase().includes(query) ||
      item.value.toLowerCase().includes(query) ||
      (item.description ?? '').toLowerCase().includes(query)
    );
  }

  // Paging -----------------------------------------------------------------
  private syncLocalPage(): void {
    if (this.isRemote()) {
      this.visibleItems = this.sourceItems;
      return;
    }

    const filtered = this.localFiltered();
    const total = filtered.length;
    const totalPages = this.option.isPaginational ? Math.max(1, Math.ceil(total / this.pageState.pageSize)) : 1;

    this.pageState.total = total;
    this.pageState.totalPages = totalPages;
    this.pageState.current = Math.max(1, Math.min(this.pageState.current, totalPages));

    this.visibleItems = this.option.isPaginational
      ? filtered.slice((this.pageState.current - 1) * this.pageState.pageSize, this.pageState.current * this.pageState.pageSize)
      : filtered;
  }

  private loadPage(): void {
    if (this.isRemote()) {
      this.requestItems();
      return;
    }

    this.syncLocalPage();
    this.renderList();
    this.renderPager();
  }

  // Remote -----------------------------------------------------------------
  private requestItems(): void {
    if (!this.isRemote()) return;

    this.abortController?.abort();
    const controller = new AbortController();
    this.abortController = controller;
    this.requestToken += 1;
    const token = this.requestToken;

    this.setLoading(true);
    this.loadError = '';
    const start = Date.now();

    const context: ListBoxFetchContext = {
      query: this.filterQuery,
      page: this.pageState.current,
      pageSize: this.pageState.pageSize,
      signal: controller.signal
    };

    const run = async (): Promise<void> => {
      try {
        const payload = await this.fetchPayload(context);
        const mapped = (this.option.responseMapper ? this.option.responseMapper(payload) : payload) as any;
        const items: ListBoxItem[] = Array.isArray(mapped) ? mapped : (mapped?.items ?? []);
        const total = this.resolveTotal(mapped, items, context);
        const totalPages = Math.max(1, Math.ceil(total / this.pageState.pageSize));

        if (token !== this.requestToken) return;

        this.sourceItems = items;
        this.registerItems(items);
        this.pageState.total = total;
        this.pageState.totalPages = totalPages;
        this.pageState.current = Math.max(1, Math.min(this.pageState.current, totalPages));
        this.visibleItems = items;
        this.loadError = '';

        this.renderList();
        this.renderPager();

        const duration = Date.now() - start;
        this.writeLog('info', `Loaded ${items.length} items in ${duration}ms`);
        this.option.onLoad?.({
          items,
          page: this.pageState.current,
          pageSize: this.pageState.pageSize,
          total,
          totalPages,
          query: this.filterQuery,
          duration
        });
      } catch (error) {
        if (token !== this.requestToken) return;
        if ((error as Error)?.name === 'AbortError') return;

        this.setLoading(false);
        this.loadError = this.option.errorText;
        this.writeLog('error', `Load failed: ${error}`);
        this.option.onError?.(error);
        this.renderList();
      } finally {
        if (token === this.requestToken) this.setLoading(false);
      }
    };

    void run();
  }

  private async fetchPayload(context: ListBoxFetchContext): Promise<unknown> {
    if (this.option.fetcher) {
      return this.option.fetcher(context);
    }

    const params = new URLSearchParams();
    params.set(this.option.pageParam, String(context.page));
    params.set(this.option.pageSizeParam, String(context.pageSize));
    if (context.query) params.set(this.option.queryParam, context.query);
    Object.entries(this.option.params).forEach(([key, value]) => params.set(key, String(value)));

    const url = this.option.method === 'GET' ? `${this.option.url}?${params.toString()}` : this.option.url;
    const init: RequestInit = {
      method: this.option.method,
      headers: this.option.headers,
      credentials: this.option.credentials,
      signal: context.signal
    };

    if (this.option.method === 'POST') {
      init.body = params.toString();
    }

    const response = await fetch(url, init);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
  }

  private resolveTotal(mapped: any, items: ListBoxItem[], context: ListBoxFetchContext): number {
    if (Array.isArray(mapped)) {
      return items.length === context.pageSize ? context.page * context.pageSize + 1 : (context.page - 1) * context.pageSize + items.length;
    }

    return typeof mapped?.total === 'number' ? mapped.total : items.length;
  }

  private setLoading(value: boolean): void {
    this.loading = value;

    if (this.loaderElement) {
      this.loaderElement.hidden = !value;
      this.loaderElement.textContent = value ? this.option.loadingText : '';
    }

    this.rootElement?.classList.toggle('devinux-listbox--loading', value);
  }

  // Rendering --------------------------------------------------------------
  private renderList(): void {
    if (!this.listElement) return;

    this.listElement.innerHTML = '';

    if (this.loading && this.visibleItems.length === 0) {
      return;
    }

    if (this.loadError && this.visibleItems.length === 0) {
      this.listElement.appendChild(this.buildMessage(this.loadError, 'devinux-listbox__error'));
      return;
    }

    if (this.visibleItems.length === 0) {
      const text = this.filterQuery && !this.isRemote() ? this.option.noMatchText : this.option.emptyText;
      this.listElement.appendChild(this.buildMessage(text, 'devinux-listbox__empty'));
      return;
    }

    this.visibleItems.forEach(item => this.listElement!.appendChild(this.buildItem(item)));
  }

  private buildMessage(text: string, className: string): HTMLElement {
    const message = document.createElement('div');
    message.className = className;
    message.textContent = text;
    return message;
  }

  private buildItem(item: ListBoxItem): HTMLElement {
    const row = document.createElement('div');
    row.className = 'devinux-listbox__item';
    row.dataset.value = item.value;
    row.setAttribute('role', 'option');
    row.tabIndex = -1;

    const selected = this.isSelected(item.value);
    row.setAttribute('aria-selected', String(selected));
    row.classList.toggle('devinux-listbox__item--selected', selected);

    if (this.isItemDisabled(item)) {
      row.classList.add('devinux-listbox__item--disabled');
      row.setAttribute('aria-disabled', 'true');
    }

    if (this.option.showCheckbox) {
      const indicator = document.createElement('span');
      indicator.className = 'devinux-listbox__indicator';
      indicator.setAttribute('aria-hidden', 'true');
      row.appendChild(indicator);
    }

    if (item.icon) {
      const icon = document.createElement('span');
      icon.className = `devinux-listbox__icon fa ${item.icon}`;
      icon.setAttribute('aria-hidden', 'true');
      row.appendChild(icon);
    }

    const body = document.createElement('span');
    body.className = 'devinux-listbox__body';

    const label = document.createElement('span');
    label.className = 'devinux-listbox__label';
    label.textContent = item.label;
    body.appendChild(label);

    if (item.description) {
      const description = document.createElement('span');
      description.className = 'devinux-listbox__description';
      description.textContent = item.description;
      body.appendChild(description);
    }

    row.appendChild(body);
    row.addEventListener('click', event => this.handleItemClick(item, event));

    return row;
  }

  private renderPager(): void {
    if (!this.pagerElement) return;

    this.pagerElement.innerHTML = '';

    if (!this.option.isPaginational || this.pageState.totalPages <= 1) {
      this.pagerElement.hidden = true;
      return;
    }

    this.pagerElement.hidden = false;
    const { current, pageSize, total, totalPages } = this.pageState;

    const nav = document.createElement('div');
    nav.className = 'devinux-listbox__pager-nav';

    const buildButton = (label: string, page: number, disabled: boolean, modifier: string): HTMLButtonElement => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `devinux-listbox__page-btn devinux-listbox__page-btn--${modifier}`;
      button.textContent = label;
      button.disabled = disabled;
      if (!disabled) button.addEventListener('click', () => this.setPage(page));
      return button;
    };

    nav.appendChild(buildButton(this.option.firstText, 1, current === 1, 'first'));
    nav.appendChild(buildButton(this.option.prevText, current - 1, current === 1, 'prev'));

    this.pageNumbers(current, totalPages).forEach(page => {
      if (page === '...') {
        const dots = document.createElement('span');
        dots.className = 'devinux-listbox__page-dots';
        dots.textContent = '…';
        nav.appendChild(dots);
        return;
      }

      const button = buildButton(String(page), page, false, 'num');
      if (page === current) {
        button.classList.add('devinux-listbox__page-btn--active');
        button.setAttribute('aria-current', 'page');
      }
      nav.appendChild(button);
    });

    nav.appendChild(buildButton(this.option.nextText, current + 1, current === totalPages, 'next'));
    nav.appendChild(buildButton(this.option.lastText, totalPages, current === totalPages, 'last'));

    const info = document.createElement('span');
    info.className = 'devinux-listbox__pager-info';
    info.textContent = `${this.option.pageLabel} ${current} ${this.option.ofLabel} ${totalPages} · ${total} ${this.option.itemsLabel}`;

    const sizes = document.createElement('select');
    sizes.className = 'devinux-listbox__page-size';
    sizes.setAttribute('aria-label', 'Items per page');

    const sizeList = [...new Set([...this.option.pageSizeOptions, pageSize])].sort((a, b) => a - b);

    sizeList.forEach(size => {
      const option = document.createElement('option');
      option.value = String(size);
      option.textContent = String(size);
      option.selected = size === pageSize;
      sizes.appendChild(option);
    });
    sizes.addEventListener('change', () => this.setPageSize(parseInt(sizes.value, 10)));

    const side = document.createElement('div');
    side.className = 'devinux-listbox__pager-side';
    side.append(info, sizes);

    this.pagerElement.append(nav, side);
  }

  private pageNumbers(current: number, totalPages: number): Array<number | '...'> {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, index) => index + 1);
    }

    const pages: Array<number | '...'> = [1];
    const start = Math.max(2, current - 1);
    const end = Math.min(totalPages - 1, current + 1);
    if (start > 2) pages.push('...');
    for (let page = start; page <= end; page += 1) pages.push(page);
    if (end < totalPages - 1) pages.push('...');
    pages.push(totalPages);
    return pages;
  }

  // Refresh helpers --------------------------------------------------------
  private refreshSelection(): void {
    if (!this.listElement) return;

    this.listElement.querySelectorAll<HTMLElement>('.devinux-listbox__item').forEach(row => {
      const selected = this.isSelected(row.dataset.value ?? '');
      row.classList.toggle('devinux-listbox__item--selected', selected);
      row.setAttribute('aria-selected', String(selected));
    });
  }

  private refreshMode(): void {
    if (!this.rootElement || !this.listElement) return;

    const multi = this.option.mode === 'multi';
    this.rootElement.classList.toggle('devinux-listbox--multi', multi);
    this.rootElement.classList.toggle('devinux-listbox--single', !multi);
    this.listElement.setAttribute('aria-multiselectable', String(multi));
  }

  private refreshDisabled(): void {
    if (!this.rootElement) return;

    this.rootElement.classList.toggle('devinux-listbox--disabled', this.option.disabled);
    this.rootElement.setAttribute('aria-disabled', String(this.option.disabled));

    if (this.searchElement) this.searchElement.disabled = this.option.disabled;

    this.listElement?.querySelectorAll<HTMLElement>('.devinux-listbox__item').forEach(row => {
      const item = this.findItem(row.dataset.value ?? '');
      const disabled = !item || this.isItemDisabled(item);
      row.classList.toggle('devinux-listbox__item--disabled', disabled);
      row.setAttribute('aria-disabled', String(disabled));
    });
  }

  private refreshRtl(): void {
    if (!this.rootElement) return;

    const rtl = this.option.rtl || this.option.dir === 'rtl';
    this.rootElement.classList.toggle('devinux-listbox--rtl', rtl);
    this.rootElement.setAttribute('dir', rtl ? 'rtl' : 'ltr');
  }

  // Interaction ------------------------------------------------------------
  private handleItemClick(item: ListBoxItem, event: MouseEvent): void {
    if (this.isItemDisabled(item)) {
      event.preventDefault();
      return;
    }

    this.trigger(devinuxEvents.click, { value: item.value, item, event });
    this.option.onItemClick?.(item.value, item, event);
    this.toggleValue(item.value);
  }

  private handleKeyDown(event: KeyboardEvent): void {
    const rows = Array.from(this.listElement?.querySelectorAll<HTMLElement>('.devinux-listbox__item') ?? []);
    if (rows.length === 0) return;

    const active = document.activeElement as HTMLElement | null;
    const currentIndex = active ? rows.indexOf(active) : -1;

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const direction = event.key === 'ArrowDown' ? 1 : -1;
      const next = currentIndex < 0
        ? (direction > 0 ? 0 : rows.length - 1)
        : Math.min(rows.length - 1, Math.max(0, currentIndex + direction));
      rows[next].focus();
      return;
    }

    if ((event.key === 'Enter' || event.key === ' ') && currentIndex >= 0) {
      event.preventDefault();
      rows[currentIndex].click();
    }
  }

  private afterSelect(value: string, item?: ListBoxItem): void {
    this.refreshSelection();
    this.trigger(devinuxEvents.select, { value, item, values: this.getSelectedValues() });
    if (item) this.option.onSelect?.(value, item);
    this.emitChange();
  }

  private afterDeselect(value: string, item?: ListBoxItem): void {
    this.refreshSelection();
    this.trigger('deselect', { value, item, values: this.getSelectedValues() });
    if (item) this.option.onDeselect?.(value, item);
    this.emitChange();
  }

  private emitChange(): void {
    const values = this.getSelectedValues();
    const items = this.getSelectedItems();
    this.trigger(devinuxEvents.change, { values, items });
    this.option.onChange?.(values, items);
  }

  // Logger -----------------------------------------------------------------
  private pushLog(message: string): void {
    this.logs.push(`[${new Date().toISOString().slice(11, 19)}] ${message}`);
  }

  private writeLog(level: 'debug' | 'info' | 'warn' | 'error', message: string, data?: unknown): void {
    this.pushLog(message);
    this.option.logger?.(level, message, data);
  }

  // Static factory methods
  public static create(option?: Partial<devinuxListBoxOption>): devinuxListBox {
    return new devinuxListBox(option);
  }

  public static multi(option?: Partial<devinuxListBoxOption>): devinuxListBox {
    return new devinuxListBox({ ...option, mode: 'multi' });
  }

  public static single(option?: Partial<devinuxListBoxOption>): devinuxListBox {
    return new devinuxListBox({ ...option, mode: 'single' });
  }

  public static remote(option?: Partial<devinuxListBoxOption>): devinuxListBox {
    return new devinuxListBox({ ...option, ajax: true, isFilterable: true });
  }
}
