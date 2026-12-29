// Devinux UI Toolkit - ListBox Component
import { devinux, d, devinuxEvents } from '../base/devinux.js';
// ============================================================================
// Option class
// ============================================================================
export class devinuxListBoxOption {
    // Data
    items = [];
    selectedValues = [];
    // Behaviour
    mode = 'single';
    showCheckbox = true;
    isPaginational = true;
    isFilterable = false;
    pageSize = 5;
    pageSizeOptions = [5, 10, 20, 50];
    disabled = false;
    // Appearance
    rtl = false;
    dir = 'auto';
    className = '';
    style = {};
    ariaLabel = 'List box';
    // AJAX data source
    ajax = false;
    url = '';
    method = 'GET';
    fetcher = null;
    headers = {};
    params = {};
    credentials = 'same-origin';
    responseMapper;
    queryParam = 'q';
    pageParam = 'page';
    pageSizeParam = 'pageSize';
    debounce = 250;
    // Texts
    emptyText = 'No items';
    noMatchText = 'No matching items';
    loadingText = 'Loading...';
    errorText = 'Could not load the items';
    filterPlaceholder = 'Search...';
    pageLabel = 'Page';
    ofLabel = 'of';
    itemsLabel = 'items';
    firstText = 'First';
    prevText = 'Prev';
    nextText = 'Next';
    lastText = 'Last';
    // Logger
    logger;
    // Events
    onChange;
    onSelect;
    onDeselect;
    onFilter;
    onPageChange;
    onItemClick;
    onLoad;
    onError;
}
// ============================================================================
// Component
// ============================================================================
export class devinuxListBox extends devinux {
    // Options
    option = new devinuxListBoxOption();
    // Elements
    rootElement = null;
    listElement = null;
    pagerElement = null;
    searchElement = null;
    loaderElement = null;
    // State
    selectedValues = [];
    sourceItems = [];
    visibleItems = [];
    knownItems = new Map();
    pageState = { current: 1, pageSize: 5, total: 0, totalPages: 0 };
    filterQuery = '';
    loading = false;
    loadError = '';
    abortController = null;
    requestToken = 0;
    debounceTimer = null;
    logs = [];
    // Constructor
    constructor(option) {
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
    setItems(items) {
        this.option.items = items;
        this.registerItems(items);
        this.sourceItems = [...items];
        this.selectedValues = this.normalizeSelection(this.selectedValues);
        this.syncLocalPage();
        this.rebuild();
        return this;
    }
    getItems() {
        return [...this.option.items];
    }
    setSelectedValues(values) {
        this.selectedValues = this.normalizeSelection(values);
        this.refreshSelection();
        this.emitChange();
        return this;
    }
    getSelectedValues() {
        return [...this.selectedValues];
    }
    getSelectedItems() {
        return this.selectedValues
            .map(value => this.knownItems.get(value))
            .filter((item) => !!item);
    }
    setMode(mode) {
        this.option.mode = mode;
        if (mode === 'single' && this.selectedValues.length > 1) {
            this.selectedValues = [this.selectedValues[0]];
        }
        this.refreshMode();
        this.refreshSelection();
        return this;
    }
    getMode() {
        return this.option.mode;
    }
    setFilter(query) {
        this.filterQuery = query;
        if (this.searchElement && this.searchElement.value !== query) {
            this.searchElement.value = query;
        }
        this.applyFilter();
        return this;
    }
    getFilter() {
        return this.filterQuery;
    }
    clearFilter() {
        return this.setFilter('');
    }
    setPage(page) {
        const target = Math.max(1, Math.min(page, this.pageState.totalPages || 1));
        if (target === this.pageState.current)
            return this;
        this.pageState.current = target;
        this.loadPage();
        this.trigger('pagechange', { page: target, pageSize: this.pageState.pageSize, totalPages: this.pageState.totalPages });
        this.option.onPageChange?.(target, this.pageState.pageSize, this.pageState.totalPages);
        return this;
    }
    getPage() {
        return { ...this.pageState };
    }
    setPageSize(pageSize) {
        const size = Math.max(1, Math.floor(pageSize));
        this.pageState.pageSize = size;
        this.option.pageSize = size;
        this.pageState.current = 1;
        this.loadPage();
        return this;
    }
    getPageSize() {
        return this.pageState.pageSize;
    }
    setShowCheckbox(show) {
        this.option.showCheckbox = show;
        this.rebuild();
        return this;
    }
    getShowCheckbox() {
        return this.option.showCheckbox;
    }
    setPaginational(paginational) {
        this.option.isPaginational = paginational;
        this.pageState.current = 1;
        this.syncLocalPage();
        this.rebuild();
        return this;
    }
    getPaginational() {
        return this.option.isPaginational;
    }
    setFilterable(filterable) {
        this.option.isFilterable = filterable;
        this.rebuildShell();
        return this;
    }
    getFilterable() {
        return this.option.isFilterable;
    }
    setDisabled(disabled) {
        this.option.disabled = disabled;
        this.refreshDisabled();
        return this;
    }
    getDisabled() {
        return this.option.disabled;
    }
    setRtl(rtl) {
        this.option.rtl = rtl;
        this.option.dir = rtl ? 'rtl' : 'ltr';
        this.refreshRtl();
        return this;
    }
    getRtl() {
        return this.option.rtl;
    }
    // Public Methods
    reload() {
        if (this.isRemote()) {
            this.requestItems();
            return this;
        }
        this.syncLocalPage();
        this.renderList();
        this.renderPager();
        return this;
    }
    selectValue(value) {
        const item = this.knownItems.get(value);
        if (item && this.isItemDisabled(item))
            return this;
        if (this.option.mode === 'single') {
            if (this.selectedValues.length === 1 && this.selectedValues[0] === value)
                return this;
            this.selectedValues = [value];
        }
        else {
            if (this.selectedValues.includes(value))
                return this;
            this.selectedValues.push(value);
        }
        this.afterSelect(value, item);
        return this;
    }
    deselectValue(value) {
        if (!this.selectedValues.includes(value))
            return this;
        this.selectedValues = this.selectedValues.filter(itemValue => itemValue !== value);
        this.afterDeselect(value, this.knownItems.get(value));
        return this;
    }
    toggleValue(value) {
        if (this.isSelected(value)) {
            if (this.option.mode === 'single')
                return this;
            return this.deselectValue(value);
        }
        return this.selectValue(value);
    }
    clearSelection() {
        if (this.selectedValues.length === 0)
            return this;
        this.selectedValues = [];
        this.refreshSelection();
        this.emitChange();
        return this;
    }
    selectAll() {
        if (this.option.mode === 'single')
            return this;
        const values = this.visibleItems.filter(item => !this.isItemDisabled(item)).map(item => item.value);
        if (values.length === 0)
            return this;
        if (values.every(value => this.selectedValues.includes(value)))
            return this;
        values.forEach(value => {
            if (!this.selectedValues.includes(value))
                this.selectedValues.push(value);
        });
        this.refreshSelection();
        this.emitChange();
        return this;
    }
    isSelected(value) {
        return this.selectedValues.includes(value);
    }
    getLogs() {
        return [...this.logs];
    }
    clearLogs() {
        this.logs = [];
        return this;
    }
    focus() {
        (this.searchElement ?? this.listElement)?.focus();
        return this;
    }
    blur() {
        const active = document.activeElement;
        if (active && this.rootElement?.contains(active)) {
            active.blur();
        }
        return this;
    }
    refresh() {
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
    render() {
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
        }
        else {
            this.syncLocalPage();
            this.renderList();
            this.renderPager();
        }
        this.initialize();
        return $el;
    }
    // Sample
    sample() {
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
    isRemote() {
        return !!this.option.fetcher || !!this.option.url;
    }
    registerItems(items) {
        items.forEach(item => this.knownItems.set(item.value, item));
    }
    findItem(value) {
        return this.knownItems.get(value);
    }
    isItemDisabled(item) {
        return this.option.disabled || item.disabled === true;
    }
    normalizeSelection(values) {
        const unique = [...new Set(values)].filter(value => {
            const item = this.knownItems.get(value);
            if (!item)
                return this.isRemote();
            return !this.isItemDisabled(item);
        });
        return this.option.mode === 'single' ? unique.slice(0, 1) : unique;
    }
    // Shell ------------------------------------------------------------------
    buildShellHtml() {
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
    buildSearchHtml() {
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
    cacheElements() {
        this.listElement = this.rootElement?.querySelector('.devinux-listbox__list') ?? null;
        this.pagerElement = this.rootElement?.querySelector('.devinux-listbox__pager') ?? null;
        this.searchElement = this.rootElement?.querySelector('.devinux-listbox__search-input') ?? null;
        this.loaderElement = this.rootElement?.querySelector('.devinux-listbox__loader') ?? null;
    }
    bindShellEvents() {
        this.listElement?.addEventListener('keydown', event => this.handleKeyDown(event));
        this.searchElement?.addEventListener('input', this.handleSearchInput);
    }
    rebuildShell() {
        if (!this.rootElement)
            return;
        this.rootElement.innerHTML = this.buildShellHtml();
        this.cacheElements();
        this.bindShellEvents();
        this.refreshDisabled();
        this.renderList();
        this.renderPager();
    }
    rebuild() {
        if (!this.rootElement)
            return;
        this.refreshMode();
        this.refreshDisabled();
        this.refreshRtl();
        this.renderList();
        this.renderPager();
    }
    // Filtering --------------------------------------------------------------
    handleSearchInput = (event) => {
        const value = event.target.value;
        this.filterQuery = value;
        if (this.debounceTimer)
            clearTimeout(this.debounceTimer);
        if (this.isRemote()) {
            this.debounceTimer = setTimeout(() => this.applyFilter(), Math.max(0, this.option.debounce));
            return;
        }
        this.applyFilter();
    };
    applyFilter() {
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
    localFiltered() {
        const query = this.filterQuery.trim().toLowerCase();
        if (!query)
            return this.sourceItems;
        return this.sourceItems.filter(item => item.label.toLowerCase().includes(query) ||
            item.value.toLowerCase().includes(query) ||
            (item.description ?? '').toLowerCase().includes(query));
    }
    // Paging -----------------------------------------------------------------
    syncLocalPage() {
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
    loadPage() {
        if (this.isRemote()) {
            this.requestItems();
            return;
        }
        this.syncLocalPage();
        this.renderList();
        this.renderPager();
    }
    // Remote -----------------------------------------------------------------
    requestItems() {
        if (!this.isRemote())
            return;
        this.abortController?.abort();
        const controller = new AbortController();
        this.abortController = controller;
        this.requestToken += 1;
        const token = this.requestToken;
        this.setLoading(true);
        this.loadError = '';
        const start = Date.now();
        const context = {
            query: this.filterQuery,
            page: this.pageState.current,
            pageSize: this.pageState.pageSize,
            signal: controller.signal
        };
        const run = async () => {
            try {
                const payload = await this.fetchPayload(context);
                const mapped = (this.option.responseMapper ? this.option.responseMapper(payload) : payload);
                const items = Array.isArray(mapped) ? mapped : (mapped?.items ?? []);
                const total = this.resolveTotal(mapped, items, context);
                const totalPages = Math.max(1, Math.ceil(total / this.pageState.pageSize));
                if (token !== this.requestToken)
                    return;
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
            }
            catch (error) {
                if (token !== this.requestToken)
                    return;
                if (error?.name === 'AbortError')
                    return;
                this.setLoading(false);
                this.loadError = this.option.errorText;
                this.writeLog('error', `Load failed: ${error}`);
                this.option.onError?.(error);
                this.renderList();
            }
            finally {
                if (token === this.requestToken)
                    this.setLoading(false);
            }
        };
        void run();
    }
    async fetchPayload(context) {
        if (this.option.fetcher) {
            return this.option.fetcher(context);
        }
        const params = new URLSearchParams();
        params.set(this.option.pageParam, String(context.page));
        params.set(this.option.pageSizeParam, String(context.pageSize));
        if (context.query)
            params.set(this.option.queryParam, context.query);
        Object.entries(this.option.params).forEach(([key, value]) => params.set(key, String(value)));
        const url = this.option.method === 'GET' ? `${this.option.url}?${params.toString()}` : this.option.url;
        const init = {
            method: this.option.method,
            headers: this.option.headers,
            credentials: this.option.credentials,
            signal: context.signal
        };
        if (this.option.method === 'POST') {
            init.body = params.toString();
        }
        const response = await fetch(url, init);
        if (!response.ok)
            throw new Error(`HTTP ${response.status}`);
        return response.json();
    }
    resolveTotal(mapped, items, context) {
        if (Array.isArray(mapped)) {
            return items.length === context.pageSize ? context.page * context.pageSize + 1 : (context.page - 1) * context.pageSize + items.length;
        }
        return typeof mapped?.total === 'number' ? mapped.total : items.length;
    }
    setLoading(value) {
        this.loading = value;
        if (this.loaderElement) {
            this.loaderElement.hidden = !value;
            this.loaderElement.textContent = value ? this.option.loadingText : '';
        }
        this.rootElement?.classList.toggle('devinux-listbox--loading', value);
    }
    // Rendering --------------------------------------------------------------
    renderList() {
        if (!this.listElement)
            return;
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
        this.visibleItems.forEach(item => this.listElement.appendChild(this.buildItem(item)));
    }
    buildMessage(text, className) {
        const message = document.createElement('div');
        message.className = className;
        message.textContent = text;
        return message;
    }
    buildItem(item) {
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
    renderPager() {
        if (!this.pagerElement)
            return;
        this.pagerElement.innerHTML = '';
        if (!this.option.isPaginational || this.pageState.totalPages <= 1) {
            this.pagerElement.hidden = true;
            return;
        }
        this.pagerElement.hidden = false;
        const { current, pageSize, total, totalPages } = this.pageState;
        const nav = document.createElement('div');
        nav.className = 'devinux-listbox__pager-nav';
        const buildButton = (label, page, disabled, modifier) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = `devinux-listbox__page-btn devinux-listbox__page-btn--${modifier}`;
            button.textContent = label;
            button.disabled = disabled;
            if (!disabled)
                button.addEventListener('click', () => this.setPage(page));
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
    pageNumbers(current, totalPages) {
        if (totalPages <= 7) {
            return Array.from({ length: totalPages }, (_, index) => index + 1);
        }
        const pages = [1];
        const start = Math.max(2, current - 1);
        const end = Math.min(totalPages - 1, current + 1);
        if (start > 2)
            pages.push('...');
        for (let page = start; page <= end; page += 1)
            pages.push(page);
        if (end < totalPages - 1)
            pages.push('...');
        pages.push(totalPages);
        return pages;
    }
    // Refresh helpers --------------------------------------------------------
    refreshSelection() {
        if (!this.listElement)
            return;
        this.listElement.querySelectorAll('.devinux-listbox__item').forEach(row => {
            const selected = this.isSelected(row.dataset.value ?? '');
            row.classList.toggle('devinux-listbox__item--selected', selected);
            row.setAttribute('aria-selected', String(selected));
        });
    }
    refreshMode() {
        if (!this.rootElement || !this.listElement)
            return;
        const multi = this.option.mode === 'multi';
        this.rootElement.classList.toggle('devinux-listbox--multi', multi);
        this.rootElement.classList.toggle('devinux-listbox--single', !multi);
        this.listElement.setAttribute('aria-multiselectable', String(multi));
    }
    refreshDisabled() {
        if (!this.rootElement)
            return;
        this.rootElement.classList.toggle('devinux-listbox--disabled', this.option.disabled);
        this.rootElement.setAttribute('aria-disabled', String(this.option.disabled));
        if (this.searchElement)
            this.searchElement.disabled = this.option.disabled;
        this.listElement?.querySelectorAll('.devinux-listbox__item').forEach(row => {
            const item = this.findItem(row.dataset.value ?? '');
            const disabled = !item || this.isItemDisabled(item);
            row.classList.toggle('devinux-listbox__item--disabled', disabled);
            row.setAttribute('aria-disabled', String(disabled));
        });
    }
    refreshRtl() {
        if (!this.rootElement)
            return;
        const rtl = this.option.rtl || this.option.dir === 'rtl';
        this.rootElement.classList.toggle('devinux-listbox--rtl', rtl);
        this.rootElement.setAttribute('dir', rtl ? 'rtl' : 'ltr');
    }
    // Interaction ------------------------------------------------------------
    handleItemClick(item, event) {
        if (this.isItemDisabled(item)) {
            event.preventDefault();
            return;
        }
        this.trigger(devinuxEvents.click, { value: item.value, item, event });
        this.option.onItemClick?.(item.value, item, event);
        this.toggleValue(item.value);
    }
    handleKeyDown(event) {
        const rows = Array.from(this.listElement?.querySelectorAll('.devinux-listbox__item') ?? []);
        if (rows.length === 0)
            return;
        const active = document.activeElement;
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
    afterSelect(value, item) {
        this.refreshSelection();
        this.trigger(devinuxEvents.select, { value, item, values: this.getSelectedValues() });
        if (item)
            this.option.onSelect?.(value, item);
        this.emitChange();
    }
    afterDeselect(value, item) {
        this.refreshSelection();
        this.trigger('deselect', { value, item, values: this.getSelectedValues() });
        if (item)
            this.option.onDeselect?.(value, item);
        this.emitChange();
    }
    emitChange() {
        const values = this.getSelectedValues();
        const items = this.getSelectedItems();
        this.trigger(devinuxEvents.change, { values, items });
        this.option.onChange?.(values, items);
    }
    // Logger -----------------------------------------------------------------
    pushLog(message) {
        this.logs.push(`[${new Date().toISOString().slice(11, 19)}] ${message}`);
    }
    writeLog(level, message, data) {
        this.pushLog(message);
        this.option.logger?.(level, message, data);
    }
    // Static factory methods
    static create(option) {
        return new devinuxListBox(option);
    }
    static multi(option) {
        return new devinuxListBox({ ...option, mode: 'multi' });
    }
    static single(option) {
        return new devinuxListBox({ ...option, mode: 'single' });
    }
    static remote(option) {
        return new devinuxListBox({ ...option, ajax: true, isFilterable: true });
    }
}
//# sourceMappingURL=devinuxListBox.js.map