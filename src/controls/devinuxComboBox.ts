// Devinux UI Toolkit - ComboBox Component
import { devinux, d, devinuxEvents } from '../base/devinux.js';

/**
 * DEVINUX COMPONENT INSTRUCTIONS
 *
 * Latest Changes:
 * - Replaced the native <select> with an accessible combobox (input + listbox panel).
 * - Added local search filtering (`searchable`).
 * - Added remote mode (AJAX) with page based pagination.
 * - Added infinite scroll and an optional "Load more" button.
 * - Added debounced server side search, request cancellation and error handling.
 * - Added keyboard navigation, ARIA states and outside click handling.
 *
 * Requirements:
 * - Keep the public API (setItems, setSelectedValue, addItem, removeItem, focus, ...).
 * - Keep every internal helper private.
 * - Keep devinuxComboBoxOption defaults so the component works without options.
 * - Remote mode must work with a URL, with a custom `fetcher`, or with `params`/`responseMapper`.
 */

export interface ComboBoxItem {
  label: string;
  value: string;
  disabled?: boolean;
}

export interface ComboBoxPage {
  items: ComboBoxItem[];
  total?: number;
  hasMore?: boolean;
}

export interface ComboBoxFetchContext {
  query: string;
  page: number;
  pageSize: number;
  signal: AbortSignal;
}

export type ComboBoxFetcher = (context: ComboBoxFetchContext) => Promise<ComboBoxPage | ComboBoxItem[]>;

export interface ComboBoxLoadMeta {
  items: ComboBoxItem[];
  page: number;
  pageSize: number;
  query: string;
  total?: number;
  hasMore: boolean;
}

export class devinuxComboBoxOption {
  // Data
  items: ComboBoxItem[] = [];
  selectedValue: string = '';
  placeholder: string = 'Select...';

  // State
  disabled: boolean = false;
  required: boolean = false;
  autofocus: boolean = false;
  searchable: boolean = false;

  // Appearance
  size: 'sm' | 'md' | 'lg' = 'md';
  rtl: boolean = false;
  dir: 'ltr' | 'rtl' | 'auto' = 'auto';
  className: string = '';
  style: Record<string, string> = {};
  ariaLabel: string = '';

  // Remote (AJAX)
  remote: boolean = false;
  url: string = '';
  method: 'GET' | 'POST' = 'GET';
  fetcher: ComboBoxFetcher | null = null;
  headers: Record<string, string> = {};
  params: Record<string, string | number | boolean> = {};
  queryParam: string = 'q';
  pageParam: string = 'page';
  pageSizeParam: string = 'pageSize';
  pageSize: number = 20;
  page: number = 1;
  debounce: number = 250;
  infiniteScroll: boolean = true;
  credentials: RequestCredentials = 'same-origin';
  responseMapper: ((data: unknown) => ComboBoxPage) | null = null;

  // Texts
  loadingText: string = 'Loading...';
  emptyText: string = 'No results';
  moreText: string = 'Load more';
  errorText: string = 'Could not load options';

  // Events
  onChange?: (value: string, e: Event) => void;
  onInput?: (e: Event) => void;
  onFocus?: (e: FocusEvent) => void;
  onBlur?: (e: FocusEvent) => void;
  onKeyDown?: (e: KeyboardEvent) => void;
  onSearch?: (query: string) => void;
  onLoad?: (meta: ComboBoxLoadMeta) => void;
  onError?: (error: unknown) => void;
  onOpen?: () => void;
  onClose?: () => void;
}

export class devinuxComboBox extends devinux {
  public option: devinuxComboBoxOption = new devinuxComboBoxOption();

  private inputElement: HTMLInputElement | null = null;
  private panelElement: HTMLElement | null = null;
  private listElement: HTMLElement | null = null;
  private stateElement: HTMLElement | null = null;
  private moreElement: HTMLButtonElement | null = null;

  private openState: boolean = false;

  private readonly onWindowScroll = (): void => {
    if (this.openState) this.positionPanel();
  };

  private readonly onWindowResize = (): void => {
    if (this.openState) this.positionPanel();
  };
  private activeIndex: number = -1;
  private loadedPage: number = 0;
  private hasMore: boolean = false;
  private loading: boolean = false;
  private query: string = '';
  private errorMessage: string = '';
  private requestToken: number = 0;
  private abortController: AbortController | null = null;
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private typeaheadBuffer: string = '';
  private typeaheadTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(option?: Partial<devinuxComboBoxOption>) {
    super('combobox');

    if (option) {
      Object.assign(this.option, option);
    }

    if (!this.option.remote && (this.option.url || this.option.fetcher)) {
      this.option.remote = true;
    }
  }

  // Items
  public setItems(items: ComboBoxItem[]): this {
    this.option.items = items;
    this.activeIndex = -1;
    this.renderItems();
    return this;
  }

  public getItems(): ComboBoxItem[] {
    return this.option.items;
  }

  // SelectedValue
  public setSelectedValue(value: string): this {
    this.option.selectedValue = value;
    this.query = '';
    this.syncInputValue();
    this.renderItems();
    this.trigger(devinuxEvents.change, { value: this.option.selectedValue });
    this.option.onChange?.(this.option.selectedValue, new Event('change'));
    return this;
  }

  public getSelectedValue(): string {
    return this.option.selectedValue;
  }

  // Placeholder
  public setPlaceholder(value: string): this {
    this.option.placeholder = value;
    this.refreshPlaceholder();
    return this;
  }

  public getPlaceholder(): string {
    return this.option.placeholder;
  }

  // Disabled
  public setDisabled(disabled: boolean): this {
    this.option.disabled = disabled;
    this.refreshDisabled();
    return this;
  }

  public getDisabled(): boolean {
    return this.option.disabled;
  }

  // Required
  public setRequired(value: boolean): this {
    this.option.required = value;
    this.refreshRequired();
    return this;
  }

  public getRequired(): boolean {
    return this.option.required;
  }

  // Autofocus
  public setAutofocus(value: boolean): this {
    this.option.autofocus = value;
    this.refreshAutofocus();
    return this;
  }

  public getAutofocus(): boolean {
    return this.option.autofocus;
  }

  // Searchable
  public setSearchable(value: boolean): this {
    this.option.searchable = value;
    this.refreshSearchable();
    return this;
  }

  public getSearchable(): boolean {
    return this.option.searchable;
  }

  // Size
  public setSize(value: 'sm' | 'md' | 'lg'): this {
    this.option.size = value;
    this.refreshSize();
    return this;
  }

  public getSize(): 'sm' | 'md' | 'lg' {
    return this.option.size;
  }

  // RTL
  public setRtl(rtl: boolean): this {
    this.option.rtl = rtl;
    this.option.dir = rtl ? 'rtl' : 'ltr';
    this.refreshRtl();
    return this;
  }

  public getRtl(): boolean {
    return this.option.rtl;
  }

  // Remote
  public setRemote(remote: boolean): this {
    this.option.remote = remote;

    if (remote) {
      this.refreshSearchable();
      void this.load(1);
    }

    return this;
  }

  public getRemote(): boolean {
    return this.option.remote;
  }

  // Url
  public setUrl(url: string): this {
    this.option.url = url;
    this.option.remote = true;
    this.refreshSearchable();
    return this;
  }

  public getUrl(): string {
    return this.option.url;
  }

  // PageSize
  public setPageSize(pageSize: number): this {
    this.option.pageSize = Math.max(1, pageSize);
    return this;
  }

  public getPageSize(): number {
    return this.option.pageSize;
  }

  // Page
  public setPage(page: number): this {
    this.option.page = Math.max(1, page);
    void this.load(this.option.page);
    return this;
  }

  public getPage(): number {
    return this.loadedPage || this.option.page;
  }

  // Loading
  public isLoading(): boolean {
    return this.loading;
  }

  // Items of the current result
  public hasMoreItems(): boolean {
    return this.hasMore;
  }

  // Public Methods
  public addItem(item: ComboBoxItem): this {
    this.option.items.push(item);
    this.renderItems();
    return this;
  }

  public removeItem(value: string): this {
    this.option.items = this.option.items.filter(i => i.value !== value);

    if (this.option.selectedValue === value) {
      this.option.selectedValue = '';
      this.syncInputValue();
    }

    this.renderItems();
    this.trigger(devinuxEvents.change, { value: this.option.selectedValue });
    this.option.onChange?.(this.option.selectedValue, new Event('change'));
    return this;
  }

  public clearSelection(): this {
    this.setSelectedValue('');
    return this;
  }

  public isSelected(value: string): boolean {
    return this.option.selectedValue === value;
  }

  public isOpen(): boolean {
    return this.openState;
  }

  public open(): this {
    return this.showPanel(true);
  }

  public close(): this {
    if (!this.openState) return this;

    this.openState = false;
    this.query = '';
    this.activeIndex = -1;
    this.$element?.removeClass('devinux-combobox--open');

    if (this.panelElement) {
      this.panelElement.hidden = true;
    }

    document.removeEventListener('scroll', this.onWindowScroll, true);
    window.removeEventListener('resize', this.onWindowResize);

    this.inputElement?.setAttribute('aria-expanded', 'false');
    this.inputElement?.removeAttribute('aria-activedescendant');
    this.syncInputValue();
    this.renderItems();
    this.option.onClose?.();
    this.trigger('close');
    return this;
  }

  public toggle(): this {
    return this.openState ? this.close() : this.open();
  }

  public load(page: number = 1): Promise<void> {
    if (!this.isRemote()) return Promise.resolve();
    return this.fetchPage(Math.max(1, page));
  }

  public loadMore(): Promise<void> {
    if (!this.isRemote() || this.loading || !this.hasMore) return Promise.resolve();
    return this.fetchPage(this.loadedPage + 1);
  }

  public reload(): Promise<void> {
    return this.load(1);
  }

  public search(query: string): this {
    this.query = query;

    if (this.inputElement) {
      this.inputElement.value = query;
    }

    this.option.onSearch?.(query);

    if (this.isRemote()) {
      this.loadedPage = 0;
      void this.load(1);
    } else {
      this.activeIndex = -1;
      this.renderItems();
    }

    return this;
  }

  public focus(): this {
    this.inputElement?.focus();
    return this;
  }

  public blur(): this {
    this.inputElement?.blur();
    return this;
  }

  public isRemote(): boolean {
    return this.option.remote || this.option.url !== '' || this.option.fetcher !== null;
  }

  public refresh(): void {
    if (!this.$element) return;

    this.refreshPlaceholder();
    this.refreshDisabled();
    this.refreshRequired();
    this.refreshAutofocus();
    this.refreshSearchable();
    this.refreshSize();
    this.refreshRtl();
    this.renderItems();
  }

  // Render
  public render(): d {
    const rtl = this.option.rtl || this.option.dir === 'rtl';
    const disabled = this.option.disabled;
    const required = this.option.required;
    const autofocus = this.option.autofocus;
    const size = this.option.size || 'md';
    const searchable = this.isSearchable();
    const accessibleName = this.option.ariaLabel || this.option.placeholder || 'Options';

    const classes = [
      'devinux-combobox',
      `devinux-combobox--${size}`,
      disabled ? 'devinux-combobox--disabled' : '',
      required ? 'devinux-combobox--required' : '',
      rtl ? 'devinux-combobox--rtl' : '',
      searchable ? 'devinux-combobox--searchable' : '',
      this.option.remote ? 'devinux-combobox--remote' : '',
      this.option.className || ''
    ].filter(Boolean).join(' ');

    const listboxId = `${this.id}-listbox`;
    const panelId = `${this.id}-panel`;

    const html = `
      <div id="${this.id}" class="${classes}" data-type="${this.classid}" ${rtl ? 'dir="rtl"' : ''}>
        <input
          id="${this.id}-input"
          class="devinux-combobox__input"
          type="text"
          role="combobox"
          autocomplete="off"
          spellcheck="false"
          aria-expanded="false"
          aria-haspopup="listbox"
          aria-autocomplete="list"
          aria-controls="${listboxId}"
          aria-label="${this.escapeHtml(accessibleName)}"
          aria-required="${required}"
          aria-disabled="${disabled}"
          placeholder="${this.escapeHtml(this.option.placeholder)}"
          value="${this.escapeHtml(this.getSelectedLabel())}"
          ${searchable ? '' : 'readonly'}
          ${disabled ? 'disabled' : ''}
          ${required ? 'required' : ''}
        >
        <span class="devinux-combobox__arrow" aria-hidden="true"></span>
        <div class="devinux-combobox__panel" id="${panelId}" hidden>
          <ul
            id="${listboxId}"
            class="devinux-combobox__list"
            role="listbox"
            aria-label="${this.escapeHtml(accessibleName)}"
            tabindex="-1"
            hidden
          ></ul>
          <div class="devinux-combobox__state" role="status" aria-live="polite" hidden></div>
          <button class="devinux-combobox__more" type="button" hidden>${this.escapeHtml(this.option.moreText)}</button>
        </div>
      </div>
    `;

    const $el = d.fromHtml(html);
    this.$element = $el;
    this.element = $el.get(0) || null;
    this.applyStyles(this.element, this.option.style);
    this.initialize();
    this.renderItems();

    if (autofocus) {
      this.inputElement?.focus();
    }

    if (this.option.remote) {
      void this.load(this.option.page);
    }

    return $el;
  }

  // Sample
  public sample(): d {
    return new devinuxComboBox({
      items: [
        { label: 'Option A', value: 'a' },
        { label: 'Option B', value: 'b' },
        { label: 'Option C', value: 'c', disabled: true }
      ],
      selectedValue: 'a',
      placeholder: 'Select an option...'
    }).render();
  }

  // Private Methods
  private isSearchable(): boolean {
    return this.option.searchable || this.option.remote;
  }

  private showPanel(selectText: boolean): this {
    if (this.option.disabled || this.openState) return this;

    this.openState = true;
    this.$element?.addClass('devinux-combobox--open');

    if (this.panelElement) {
      this.panelElement.hidden = false;
      this.positionPanel();
    }

    document.addEventListener('scroll', this.onWindowScroll, true);
    window.addEventListener('resize', this.onWindowResize);

    this.inputElement?.setAttribute('aria-expanded', 'true');
    this.activeIndex = this.getVisibleItems().findIndex(item => item.value === this.option.selectedValue);
    this.renderItems();
    this.scrollActiveIntoView();

    if (selectText && this.isSearchable()) {
      this.inputElement?.select();
    }

    if (this.option.remote && !this.option.items.length && !this.loading) {
      void this.load(1);
    }

    this.option.onOpen?.();
    this.trigger('open');
    return this;
  }

  private getSelectedLabel(): string {
    const selected = this.option.items.find(item => item.value === this.option.selectedValue);
    return selected ? selected.label : '';
  }

  private getVisibleItems(): ComboBoxItem[] {
    if (!this.query || this.option.remote) return this.option.items;

    const query = this.query.toLowerCase();
    return this.option.items.filter(item => item.label.toLowerCase().includes(query));
  }

  private buildOptionsHtml(): string {
    const items = this.getVisibleItems();
    const selectedValue = this.option.selectedValue;

    return items.map((item, index) => {
      const classes = [
        'devinux-combobox__option',
        index === this.activeIndex ? 'devinux-combobox__option--active' : '',
        item.disabled ? 'devinux-combobox__option--disabled' : ''
      ].filter(Boolean).join(' ');

      return `
        <li
          id="${this.id}-option-${index}"
          class="${classes}"
          role="option"
          data-index="${index}"
          data-value="${this.escapeHtml(item.value)}"
          aria-selected="${item.value === selectedValue}"
          ${item.disabled ? 'aria-disabled="true"' : ''}
        >${this.escapeHtml(item.label)}</li>
      `;
    }).join('');
  }

  private renderItems(): void {
    if (!this.listElement) return;

    const scrollTop = this.listElement.scrollTop;
    this.listElement.innerHTML = this.buildOptionsHtml();

    const hasItems = this.getVisibleItems().length > 0;
    this.listElement.hidden = !hasItems;
    this.listElement.scrollTop = scrollTop;

    this.syncInputValue();
    this.updateActiveDescendant();
    this.updateState();
  }

  private updateState(): void {
    if (!this.stateElement || !this.moreElement) return;

    let text = '';

    if (this.loading) {
      text = this.option.loadingText;
    } else if (this.errorMessage) {
      text = this.errorMessage;
    } else if (!this.getVisibleItems().length) {
      text = this.option.emptyText;
    }

    this.stateElement.textContent = text;
    this.stateElement.hidden = text === '';

    const showMore = this.hasMore && !this.loading;
    this.moreElement.hidden = !showMore;
    this.moreElement.textContent = this.option.moreText;
  }

  private syncInputValue(): void {
    if (!this.inputElement) return;
    if (this.openState && this.isSearchable()) return;

    this.inputElement.value = this.getSelectedLabel();
  }

  private updateActiveDescendant(): void {
    if (!this.inputElement) return;

    if (this.openState && this.activeIndex >= 0) {
      this.inputElement.setAttribute('aria-activedescendant', `${this.id}-option-${this.activeIndex}`);
    } else {
      this.inputElement.removeAttribute('aria-activedescendant');
    }
  }

  private setActive(index: number): void {
    const items = this.getVisibleItems();

    if (!items.length) {
      this.activeIndex = -1;
    } else {
      this.activeIndex = Math.max(0, Math.min(index, items.length - 1));
    }

    this.renderItems();
    this.scrollActiveIntoView();
  }

  private moveActive(delta: number): void {
    const items = this.getVisibleItems();
    if (!items.length) return;

    let index = this.activeIndex;

    for (let step = 0; step < items.length; step++) {
      index = (index + delta + items.length) % items.length;

      if (!items[index].disabled) break;
    }

    this.setActive(index);
  }

  private positionPanel(): void {
    const root = this.element;
    const panel = this.panelElement;
    if (!root || !panel) return;

    const rect = root.getBoundingClientRect();
    const panelHeight = panel.offsetHeight;
    const gap = 4;
    const margin = 6;

    // Viewport target coordinates
    const targetLeft = Math.max(margin, Math.min(rect.left, window.innerWidth - rect.width - margin));
    const targetWidth = Math.round(rect.width);

    const below =
      window.innerHeight - rect.bottom >= panelHeight + gap ||
      rect.top < panelHeight + gap;
    const targetTop = below
      ? rect.bottom + gap
      : Math.max(margin, rect.top - panelHeight - gap);

    panel.classList.toggle('devinux-combobox__panel--above', !below);
    panel.style.width = targetWidth + 'px';
    panel.style.left = targetLeft + 'px';
    panel.style.top = targetTop + 'px';
    panel.style.bottom = 'auto';

    // A transformed ancestor turns position:fixed into "positioned" relative to
    // that ancestor (it becomes the containing block). Measure the real viewport
    // rect and nudge the numeric offsets until the panel converges on the target.
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const actual = panel.getBoundingClientRect();
      const dx = Math.round(targetLeft - actual.left);
      const dy = Math.round(targetTop - actual.top);
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) break;
      const currentLeft = parseFloat(panel.style.left) || 0;
      const currentTop = parseFloat(panel.style.top) || 0;
      panel.style.left = Math.round(currentLeft + dx) + 'px';
      panel.style.top = Math.round(currentTop + dy) + 'px';
    }
  }


  private scrollActiveIntoView(): void {
    const list = this.listElement;

    if (!list || this.activeIndex < 0) return;

    const option = list.children[this.activeIndex] as HTMLElement | undefined;
    if (!option) return;

    const listRect = list.getBoundingClientRect();
    const optionRect = option.getBoundingClientRect();

    if (optionRect.top < listRect.top) {
      list.scrollTop -= listRect.top - optionRect.top;
    } else if (optionRect.bottom > listRect.bottom) {
      list.scrollTop += optionRect.bottom - listRect.bottom;
    }
  }

  private selectActive(): void {
    const item = this.getVisibleItems()[this.activeIndex];
    if (item) this.selectItem(item);
  }

  private selectItem(item: ComboBoxItem, e?: Event): void {
    if (item.disabled) return;

    this.option.selectedValue = item.value;
    this.close();
    this.renderItems();
    this.trigger(devinuxEvents.change, { value: item.value, item, event: e });
    this.option.onChange?.(item.value, e ?? new Event('change'));
  }

  private typeahead(char: string): void {
    this.typeaheadBuffer += char.toLowerCase();

    if (this.typeaheadTimer) {
      clearTimeout(this.typeaheadTimer);
    }

    this.typeaheadTimer = setTimeout(() => {
      this.typeaheadBuffer = '';
    }, 600);

    const match = this.getVisibleItems().findIndex(
      item => !item.disabled && item.label.toLowerCase().startsWith(this.typeaheadBuffer)
    );

    if (match < 0) return;

    if (!this.openState) {
      this.open();
    }

    this.setActive(match);
  }

  private scheduleSearch(): void {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
    }

    this.debounceTimer = setTimeout(() => {
      this.debounceTimer = null;
      void this.load(1);
    }, Math.max(0, this.option.debounce));
  }

  private async fetchPage(page: number): Promise<void> {
    const token = ++this.requestToken;
    const query = this.query;

    this.abortController?.abort();
    const controller = new AbortController();
    this.abortController = controller;
    this.errorMessage = '';
    this.setLoading(true);

    try {
      const payload = await this.requestPage(page, query, controller.signal);
      if (token !== this.requestToken) return;

      const normalized = this.normalizePage(payload, page);
      this.option.items = page <= 1 ? normalized.items : [...this.option.items, ...normalized.items];
      this.loadedPage = page;
      this.hasMore = normalized.hasMore === true;

      if (page <= 1) {
        this.activeIndex = this.option.items.findIndex(item => item.value === this.option.selectedValue);
      }

      this.renderItems();
      this.option.onLoad?.({
        items: normalized.items,
        page,
        pageSize: this.option.pageSize,
        query,
        total: normalized.total,
        hasMore: this.hasMore
      });
    } catch (error) {
      if ((error as Error)?.name === 'AbortError' || token !== this.requestToken) return;

      this.hasMore = false;
      this.option.onError?.(error);
      this.errorMessage = this.option.errorText;
    } finally {
      if (token === this.requestToken) {
        this.setLoading(false);
      }
    }
  }

  private async requestPage(
    page: number,
    query: string,
    signal: AbortSignal
  ): Promise<ComboBoxPage | ComboBoxItem[]> {
    const pageSize = Math.max(1, this.option.pageSize);

    if (this.option.fetcher) {
      return this.option.fetcher({ query, page, pageSize, signal });
    }

    if (!this.option.url) return [];

    const params: Record<string, string> = {};
    Object.keys(this.option.params).forEach(key => {
      params[key] = String(this.option.params[key]);
    });
    params[this.option.pageParam] = String(page);
    params[this.option.pageSizeParam] = String(pageSize);

    if (query) {
      params[this.option.queryParam] = query;
    }

    const headers: Record<string, string> = { Accept: 'application/json', ...this.option.headers };
    const init: RequestInit = {
      method: this.option.method,
      headers,
      signal,
      credentials: this.option.credentials
    };

    let url = this.option.url;

    if (this.option.method === 'POST') {
      headers['Content-Type'] = headers['Content-Type'] || 'application/json';
      init.body = JSON.stringify(params);
    } else {
      const target = new URL(url, document.baseURI);
      Object.keys(params).forEach(key => target.searchParams.set(key, params[key]));
      url = target.toString();
    }

    const response = await fetch(url, init);

    if (!response.ok) {
      throw new Error(`ComboBox request failed with status ${response.status}`);
    }

    const data: unknown = await response.json();
    return this.option.responseMapper ? this.option.responseMapper(data) : this.normalizePage(data, page);
  }

  private normalizePage(payload: unknown, page: number = 1): ComboBoxPage {
    const pageSize = Math.max(1, this.option.pageSize);

    if (Array.isArray(payload)) {
      const items = payload.map(item => this.normalizeItem(item));
      return { items, hasMore: items.length >= pageSize };
    }

    const source = (payload ?? {}) as Record<string, unknown>;
    const list = source.items ?? source.data ?? source.results ?? source.rows ?? source.options;
    const items = Array.isArray(list) ? list.map(item => this.normalizeItem(item)) : [];

    const totalSource = source.total ?? source.count ?? source.totalCount;
    const total = typeof totalSource === 'number' ? totalSource : undefined;

    const moreSource = source.hasMore ?? source.more;
    const explicit = typeof moreSource === 'boolean' ? moreSource : undefined;

    const hasMore = explicit !== undefined
      ? explicit
      : total !== undefined
        ? page * pageSize < total
        : items.length >= pageSize;

    return { items, total, hasMore };
  }

  private normalizeItem(raw: unknown): ComboBoxItem {
    if (typeof raw === 'string') {
      return { label: raw, value: raw };
    }

    const item = (raw ?? {}) as Record<string, unknown>;
    const labelSource = item.label ?? item.name ?? item.title ?? item.text ?? item.value ?? '';
    const valueSource = item.value ?? item.id ?? item.key ?? labelSource;

    return {
      label: String(labelSource),
      value: String(valueSource),
      disabled: item.disabled === true
    };
  }

  private setLoading(value: boolean): void {
    this.loading = value;

    if (value) {
      this.$element?.addClass('devinux-combobox--loading');
    } else {
      this.$element?.removeClass('devinux-combobox--loading');
    }

    this.updateState();
  }

  private handleKeyDown(e: KeyboardEvent): void {
    const searchable = this.isSearchable();

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        this.openState ? this.moveActive(1) : this.open();
        break;
      case 'ArrowUp':
        e.preventDefault();
        this.openState ? this.moveActive(-1) : this.open();
        break;
      case 'Home':
        if (this.openState) {
          e.preventDefault();
          this.setActive(0);
        }
        break;
      case 'End':
        if (this.openState) {
          e.preventDefault();
          this.setActive(this.getVisibleItems().length - 1);
        }
        break;
      case 'Enter':
        if (this.openState) {
          e.preventDefault();
          this.selectActive();
        }
        break;
      case 'Escape':
        if (this.openState) {
          e.preventDefault();
          this.close();
        }
        break;
      case 'Tab':
        this.close();
        break;
      case ' ':
        if (!searchable) {
          e.preventDefault();
          this.toggle();
        }
        break;
      default:
        if (!searchable && e.key.length === 1) {
          this.typeahead(e.key);
        }
    }

    this.trigger(devinuxEvents.keydown, { event: e });
    this.option.onKeyDown?.(e);
  }

  private handleInput(e: Event): void {
    this.trigger(devinuxEvents.input, { value: this.inputElement?.value ?? '', event: e });
    this.option.onInput?.(e);

    if (!this.isSearchable()) return;

    if (!this.openState) {
      this.showPanel(false);
    }

    this.query = this.inputElement?.value ?? '';
    this.activeIndex = -1;
    this.option.onSearch?.(this.query);

    if (this.isRemote()) {
      this.scheduleSearch();
    } else {
      this.renderItems();
    }
  }

  private handleListClick(e: MouseEvent): void {
    const target = e.target as HTMLElement | null;
    const option = target?.closest<HTMLElement>('.devinux-combobox__option');
    if (!option) return;

    const index = Number(option.dataset.index ?? '-1');
    const item = this.getVisibleItems()[index];
    if (item) this.selectItem(item, e);
  }

  private handleListScroll(): void {
    if (!this.option.infiniteScroll || !this.hasMore || this.loading) return;

    const list = this.listElement;
    if (!list) return;

    const distance = list.scrollHeight - list.clientHeight - list.scrollTop;
    if (distance < 24) void this.loadMore();
  }

  private handleFocusOut(e: FocusEvent): void {
    const next = e.relatedTarget as Node | null;
    if (next && this.element?.contains(next)) return;

    this.close();
  }

  private refreshPlaceholder(): void {
    if (!this.inputElement) return;
    this.inputElement.setAttribute('placeholder', this.option.placeholder);
    this.inputElement.setAttribute('aria-label', this.option.ariaLabel || this.option.placeholder || 'Options');
  }

  private refreshDisabled(): void {
    if (!this.$element || !this.inputElement) return;

    if (this.option.disabled) {
      this.$element.addClass('devinux-combobox--disabled');
      this.inputElement.disabled = true;
      this.inputElement.setAttribute('aria-disabled', 'true');
      this.close();
    } else {
      this.$element.removeClass('devinux-combobox--disabled');
      this.inputElement.disabled = false;
      this.inputElement.setAttribute('aria-disabled', 'false');
    }
  }

  private refreshRequired(): void {
    if (!this.$element || !this.inputElement) return;

    if (this.option.required) {
      this.$element.addClass('devinux-combobox--required');
      this.inputElement.setAttribute('required', 'required');
      this.inputElement.setAttribute('aria-required', 'true');
    } else {
      this.$element.removeClass('devinux-combobox--required');
      this.inputElement.removeAttribute('required');
      this.inputElement.setAttribute('aria-required', 'false');
    }
  }

  private refreshAutofocus(): void {
    if (!this.inputElement) return;

    if (this.option.autofocus) {
      this.inputElement.setAttribute('autofocus', 'autofocus');
    } else {
      this.inputElement.removeAttribute('autofocus');
    }
  }

  private refreshSearchable(): void {
    if (!this.$element || !this.inputElement) return;

    const searchable = this.isSearchable();

    if (searchable) {
      this.$element.addClass('devinux-combobox--searchable');
      this.inputElement.removeAttribute('readonly');
    } else {
      this.$element.removeClass('devinux-combobox--searchable');
      this.inputElement.setAttribute('readonly', 'readonly');
    }
  }

  private refreshSize(): void {
    if (!this.$element) return;

    const sizes: ('sm' | 'md' | 'lg')[] = ['sm', 'md', 'lg'];
    sizes.forEach(size => this.$element!.removeClass(`devinux-combobox--${size}`));
    this.$element.addClass(`devinux-combobox--${this.option.size}`);
  }

  private refreshRtl(): void {
    if (!this.$element) return;

    const rtl = this.option.rtl || this.option.dir === 'rtl';

    if (rtl) {
      this.$element.addClass('devinux-combobox--rtl');
      this.element?.setAttribute('dir', 'rtl');
    } else {
      this.$element.removeClass('devinux-combobox--rtl');
      this.element?.removeAttribute('dir');
    }
  }

  protected bindEvents(): void {
    this.inputElement = this.element?.querySelector<HTMLInputElement>('.devinux-combobox__input') ?? null;
    this.panelElement = this.element?.querySelector<HTMLElement>('.devinux-combobox__panel') ?? null;
    this.listElement = this.element?.querySelector<HTMLElement>('.devinux-combobox__list') ?? null;
    this.stateElement = this.element?.querySelector<HTMLElement>('.devinux-combobox__state') ?? null;
    this.moreElement = this.element?.querySelector<HTMLButtonElement>('.devinux-combobox__more') ?? null;

    if (!this.inputElement || !this.element) return;

    this.inputElement.addEventListener('keydown', e => this.handleKeyDown(e));
    this.inputElement.addEventListener('input', e => this.handleInput(e));
    this.inputElement.addEventListener('click', () => this.open());
    this.inputElement.addEventListener('focus', e => {
      this.$element?.addClass('devinux-combobox--focused');
      this.trigger(devinuxEvents.focus, { event: e });
      this.option.onFocus?.(e);
    });
    this.inputElement.addEventListener('blur', e => {
      this.$element?.removeClass('devinux-combobox--focused');
      this.trigger(devinuxEvents.blur, { event: e });
      this.option.onBlur?.(e);
    });

    this.element.addEventListener('focusout', e => this.handleFocusOut(e));

    this.panelElement?.addEventListener('mousedown', e => e.preventDefault());
    this.listElement?.addEventListener('click', e => this.handleListClick(e));
    this.listElement?.addEventListener('scroll', () => this.handleListScroll());
    this.moreElement?.addEventListener('click', () => void this.loadMore());
  }

  public destroy(): void {
    if (this.debounceTimer) clearTimeout(this.debounceTimer);
    if (this.typeaheadTimer) clearTimeout(this.typeaheadTimer);
    this.abortController?.abort();
    super.destroy();
  }

  // Static factory methods
  static create(option?: Partial<devinuxComboBoxOption>): devinuxComboBox {
    return new devinuxComboBox(option);
  }

  static disabled(option?: Partial<devinuxComboBoxOption>): devinuxComboBox {
    return new devinuxComboBox({ ...new devinuxComboBoxOption(), ...option, disabled: true });
  }

  static searchable(option?: Partial<devinuxComboBoxOption>): devinuxComboBox {
    return new devinuxComboBox({ ...new devinuxComboBoxOption(), ...option, searchable: true });
  }

  static remote(option?: Partial<devinuxComboBoxOption>): devinuxComboBox {
    return new devinuxComboBox({ ...new devinuxComboBoxOption(), ...option, remote: true });
  }
}
