// Devinux UI Toolkit - ComboBox Component
import { devinux, d, devinuxEvents } from '../base/devinux.js';
export class devinuxComboBoxOption {
    // Data
    items = [];
    selectedValue = '';
    placeholder = 'Select...';
    // State
    disabled = false;
    required = false;
    autofocus = false;
    searchable = false;
    // Appearance
    size = 'md';
    rtl = false;
    dir = 'auto';
    className = '';
    style = {};
    ariaLabel = '';
    // Remote (AJAX)
    remote = false;
    url = '';
    method = 'GET';
    fetcher = null;
    headers = {};
    params = {};
    queryParam = 'q';
    pageParam = 'page';
    pageSizeParam = 'pageSize';
    pageSize = 20;
    page = 1;
    debounce = 250;
    infiniteScroll = true;
    credentials = 'same-origin';
    responseMapper = null;
    // Texts
    loadingText = 'Loading...';
    emptyText = 'No results';
    moreText = 'Load more';
    errorText = 'Could not load options';
    // Events
    onChange;
    onInput;
    onFocus;
    onBlur;
    onKeyDown;
    onSearch;
    onLoad;
    onError;
    onOpen;
    onClose;
}
export class devinuxComboBox extends devinux {
    option = new devinuxComboBoxOption();
    inputElement = null;
    panelElement = null;
    listElement = null;
    stateElement = null;
    moreElement = null;
    openState = false;
    onWindowScroll = () => {
        if (this.openState)
            this.positionPanel();
    };
    onWindowResize = () => {
        if (this.openState)
            this.positionPanel();
    };
    activeIndex = -1;
    loadedPage = 0;
    hasMore = false;
    loading = false;
    query = '';
    errorMessage = '';
    requestToken = 0;
    abortController = null;
    debounceTimer = null;
    typeaheadBuffer = '';
    typeaheadTimer = null;
    constructor(option) {
        super('combobox');
        if (option) {
            Object.assign(this.option, option);
        }
        if (!this.option.remote && (this.option.url || this.option.fetcher)) {
            this.option.remote = true;
        }
    }
    // Items
    setItems(items) {
        this.option.items = items;
        this.activeIndex = -1;
        this.renderItems();
        return this;
    }
    getItems() {
        return this.option.items;
    }
    // SelectedValue
    setSelectedValue(value) {
        this.option.selectedValue = value;
        this.query = '';
        this.syncInputValue();
        this.renderItems();
        this.trigger(devinuxEvents.change, { value: this.option.selectedValue });
        this.option.onChange?.(this.option.selectedValue, new Event('change'));
        return this;
    }
    getSelectedValue() {
        return this.option.selectedValue;
    }
    // Placeholder
    setPlaceholder(value) {
        this.option.placeholder = value;
        this.refreshPlaceholder();
        return this;
    }
    getPlaceholder() {
        return this.option.placeholder;
    }
    // Disabled
    setDisabled(disabled) {
        this.option.disabled = disabled;
        this.refreshDisabled();
        return this;
    }
    getDisabled() {
        return this.option.disabled;
    }
    // Required
    setRequired(value) {
        this.option.required = value;
        this.refreshRequired();
        return this;
    }
    getRequired() {
        return this.option.required;
    }
    // Autofocus
    setAutofocus(value) {
        this.option.autofocus = value;
        this.refreshAutofocus();
        return this;
    }
    getAutofocus() {
        return this.option.autofocus;
    }
    // Searchable
    setSearchable(value) {
        this.option.searchable = value;
        this.refreshSearchable();
        return this;
    }
    getSearchable() {
        return this.option.searchable;
    }
    // Size
    setSize(value) {
        this.option.size = value;
        this.refreshSize();
        return this;
    }
    getSize() {
        return this.option.size;
    }
    // RTL
    setRtl(rtl) {
        this.option.rtl = rtl;
        this.option.dir = rtl ? 'rtl' : 'ltr';
        this.refreshRtl();
        return this;
    }
    getRtl() {
        return this.option.rtl;
    }
    // Remote
    setRemote(remote) {
        this.option.remote = remote;
        if (remote) {
            this.refreshSearchable();
            void this.load(1);
        }
        return this;
    }
    getRemote() {
        return this.option.remote;
    }
    // Url
    setUrl(url) {
        this.option.url = url;
        this.option.remote = true;
        this.refreshSearchable();
        return this;
    }
    getUrl() {
        return this.option.url;
    }
    // PageSize
    setPageSize(pageSize) {
        this.option.pageSize = Math.max(1, pageSize);
        return this;
    }
    getPageSize() {
        return this.option.pageSize;
    }
    // Page
    setPage(page) {
        this.option.page = Math.max(1, page);
        void this.load(this.option.page);
        return this;
    }
    getPage() {
        return this.loadedPage || this.option.page;
    }
    // Loading
    isLoading() {
        return this.loading;
    }
    // Items of the current result
    hasMoreItems() {
        return this.hasMore;
    }
    // Public Methods
    addItem(item) {
        this.option.items.push(item);
        this.renderItems();
        return this;
    }
    removeItem(value) {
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
    clearSelection() {
        this.setSelectedValue('');
        return this;
    }
    isSelected(value) {
        return this.option.selectedValue === value;
    }
    isOpen() {
        return this.openState;
    }
    open() {
        return this.showPanel(true);
    }
    close() {
        if (!this.openState)
            return this;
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
    toggle() {
        return this.openState ? this.close() : this.open();
    }
    load(page = 1) {
        if (!this.isRemote())
            return Promise.resolve();
        return this.fetchPage(Math.max(1, page));
    }
    loadMore() {
        if (!this.isRemote() || this.loading || !this.hasMore)
            return Promise.resolve();
        return this.fetchPage(this.loadedPage + 1);
    }
    reload() {
        return this.load(1);
    }
    search(query) {
        this.query = query;
        if (this.inputElement) {
            this.inputElement.value = query;
        }
        this.option.onSearch?.(query);
        if (this.isRemote()) {
            this.loadedPage = 0;
            void this.load(1);
        }
        else {
            this.activeIndex = -1;
            this.renderItems();
        }
        return this;
    }
    focus() {
        this.inputElement?.focus();
        return this;
    }
    blur() {
        this.inputElement?.blur();
        return this;
    }
    isRemote() {
        return this.option.remote || this.option.url !== '' || this.option.fetcher !== null;
    }
    refresh() {
        if (!this.$element)
            return;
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
    render() {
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
    sample() {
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
    isSearchable() {
        return this.option.searchable || this.option.remote;
    }
    showPanel(selectText) {
        if (this.option.disabled || this.openState)
            return this;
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
    getSelectedLabel() {
        const selected = this.option.items.find(item => item.value === this.option.selectedValue);
        return selected ? selected.label : '';
    }
    getVisibleItems() {
        if (!this.query || this.option.remote)
            return this.option.items;
        const query = this.query.toLowerCase();
        return this.option.items.filter(item => item.label.toLowerCase().includes(query));
    }
    buildOptionsHtml() {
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
    renderItems() {
        if (!this.listElement)
            return;
        const scrollTop = this.listElement.scrollTop;
        this.listElement.innerHTML = this.buildOptionsHtml();
        const hasItems = this.getVisibleItems().length > 0;
        this.listElement.hidden = !hasItems;
        this.listElement.scrollTop = scrollTop;
        this.syncInputValue();
        this.updateActiveDescendant();
        this.updateState();
    }
    updateState() {
        if (!this.stateElement || !this.moreElement)
            return;
        let text = '';
        if (this.loading) {
            text = this.option.loadingText;
        }
        else if (this.errorMessage) {
            text = this.errorMessage;
        }
        else if (!this.getVisibleItems().length) {
            text = this.option.emptyText;
        }
        this.stateElement.textContent = text;
        this.stateElement.hidden = text === '';
        const showMore = this.hasMore && !this.loading;
        this.moreElement.hidden = !showMore;
        this.moreElement.textContent = this.option.moreText;
    }
    syncInputValue() {
        if (!this.inputElement)
            return;
        if (this.openState && this.isSearchable())
            return;
        this.inputElement.value = this.getSelectedLabel();
    }
    updateActiveDescendant() {
        if (!this.inputElement)
            return;
        if (this.openState && this.activeIndex >= 0) {
            this.inputElement.setAttribute('aria-activedescendant', `${this.id}-option-${this.activeIndex}`);
        }
        else {
            this.inputElement.removeAttribute('aria-activedescendant');
        }
    }
    setActive(index) {
        const items = this.getVisibleItems();
        if (!items.length) {
            this.activeIndex = -1;
        }
        else {
            this.activeIndex = Math.max(0, Math.min(index, items.length - 1));
        }
        this.renderItems();
        this.scrollActiveIntoView();
    }
    moveActive(delta) {
        const items = this.getVisibleItems();
        if (!items.length)
            return;
        let index = this.activeIndex;
        for (let step = 0; step < items.length; step++) {
            index = (index + delta + items.length) % items.length;
            if (!items[index].disabled)
                break;
        }
        this.setActive(index);
    }
    positionPanel() {
        const root = this.element;
        const panel = this.panelElement;
        if (!root || !panel)
            return;
        const rect = root.getBoundingClientRect();
        const panelHeight = panel.offsetHeight;
        const gap = 4;
        const margin = 6;
        // Viewport target coordinates
        const targetLeft = Math.max(margin, Math.min(rect.left, window.innerWidth - rect.width - margin));
        const targetWidth = Math.round(rect.width);
        const below = window.innerHeight - rect.bottom >= panelHeight + gap ||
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
            if (Math.abs(dx) < 1 && Math.abs(dy) < 1)
                break;
            const currentLeft = parseFloat(panel.style.left) || 0;
            const currentTop = parseFloat(panel.style.top) || 0;
            panel.style.left = Math.round(currentLeft + dx) + 'px';
            panel.style.top = Math.round(currentTop + dy) + 'px';
        }
    }
    scrollActiveIntoView() {
        const list = this.listElement;
        if (!list || this.activeIndex < 0)
            return;
        const option = list.children[this.activeIndex];
        if (!option)
            return;
        const listRect = list.getBoundingClientRect();
        const optionRect = option.getBoundingClientRect();
        if (optionRect.top < listRect.top) {
            list.scrollTop -= listRect.top - optionRect.top;
        }
        else if (optionRect.bottom > listRect.bottom) {
            list.scrollTop += optionRect.bottom - listRect.bottom;
        }
    }
    selectActive() {
        const item = this.getVisibleItems()[this.activeIndex];
        if (item)
            this.selectItem(item);
    }
    selectItem(item, e) {
        if (item.disabled)
            return;
        this.option.selectedValue = item.value;
        this.close();
        this.renderItems();
        this.trigger(devinuxEvents.change, { value: item.value, item, event: e });
        this.option.onChange?.(item.value, e ?? new Event('change'));
    }
    typeahead(char) {
        this.typeaheadBuffer += char.toLowerCase();
        if (this.typeaheadTimer) {
            clearTimeout(this.typeaheadTimer);
        }
        this.typeaheadTimer = setTimeout(() => {
            this.typeaheadBuffer = '';
        }, 600);
        const match = this.getVisibleItems().findIndex(item => !item.disabled && item.label.toLowerCase().startsWith(this.typeaheadBuffer));
        if (match < 0)
            return;
        if (!this.openState) {
            this.open();
        }
        this.setActive(match);
    }
    scheduleSearch() {
        if (this.debounceTimer) {
            clearTimeout(this.debounceTimer);
        }
        this.debounceTimer = setTimeout(() => {
            this.debounceTimer = null;
            void this.load(1);
        }, Math.max(0, this.option.debounce));
    }
    async fetchPage(page) {
        const token = ++this.requestToken;
        const query = this.query;
        this.abortController?.abort();
        const controller = new AbortController();
        this.abortController = controller;
        this.errorMessage = '';
        this.setLoading(true);
        try {
            const payload = await this.requestPage(page, query, controller.signal);
            if (token !== this.requestToken)
                return;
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
        }
        catch (error) {
            if (error?.name === 'AbortError' || token !== this.requestToken)
                return;
            this.hasMore = false;
            this.option.onError?.(error);
            this.errorMessage = this.option.errorText;
        }
        finally {
            if (token === this.requestToken) {
                this.setLoading(false);
            }
        }
    }
    async requestPage(page, query, signal) {
        const pageSize = Math.max(1, this.option.pageSize);
        if (this.option.fetcher) {
            return this.option.fetcher({ query, page, pageSize, signal });
        }
        if (!this.option.url)
            return [];
        const params = {};
        Object.keys(this.option.params).forEach(key => {
            params[key] = String(this.option.params[key]);
        });
        params[this.option.pageParam] = String(page);
        params[this.option.pageSizeParam] = String(pageSize);
        if (query) {
            params[this.option.queryParam] = query;
        }
        const headers = { Accept: 'application/json', ...this.option.headers };
        const init = {
            method: this.option.method,
            headers,
            signal,
            credentials: this.option.credentials
        };
        let url = this.option.url;
        if (this.option.method === 'POST') {
            headers['Content-Type'] = headers['Content-Type'] || 'application/json';
            init.body = JSON.stringify(params);
        }
        else {
            const target = new URL(url, document.baseURI);
            Object.keys(params).forEach(key => target.searchParams.set(key, params[key]));
            url = target.toString();
        }
        const response = await fetch(url, init);
        if (!response.ok) {
            throw new Error(`ComboBox request failed with status ${response.status}`);
        }
        const data = await response.json();
        return this.option.responseMapper ? this.option.responseMapper(data) : this.normalizePage(data, page);
    }
    normalizePage(payload, page = 1) {
        const pageSize = Math.max(1, this.option.pageSize);
        if (Array.isArray(payload)) {
            const items = payload.map(item => this.normalizeItem(item));
            return { items, hasMore: items.length >= pageSize };
        }
        const source = (payload ?? {});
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
    normalizeItem(raw) {
        if (typeof raw === 'string') {
            return { label: raw, value: raw };
        }
        const item = (raw ?? {});
        const labelSource = item.label ?? item.name ?? item.title ?? item.text ?? item.value ?? '';
        const valueSource = item.value ?? item.id ?? item.key ?? labelSource;
        return {
            label: String(labelSource),
            value: String(valueSource),
            disabled: item.disabled === true
        };
    }
    setLoading(value) {
        this.loading = value;
        if (value) {
            this.$element?.addClass('devinux-combobox--loading');
        }
        else {
            this.$element?.removeClass('devinux-combobox--loading');
        }
        this.updateState();
    }
    handleKeyDown(e) {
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
    handleInput(e) {
        this.trigger(devinuxEvents.input, { value: this.inputElement?.value ?? '', event: e });
        this.option.onInput?.(e);
        if (!this.isSearchable())
            return;
        if (!this.openState) {
            this.showPanel(false);
        }
        this.query = this.inputElement?.value ?? '';
        this.activeIndex = -1;
        this.option.onSearch?.(this.query);
        if (this.isRemote()) {
            this.scheduleSearch();
        }
        else {
            this.renderItems();
        }
    }
    handleListClick(e) {
        const target = e.target;
        const option = target?.closest('.devinux-combobox__option');
        if (!option)
            return;
        const index = Number(option.dataset.index ?? '-1');
        const item = this.getVisibleItems()[index];
        if (item)
            this.selectItem(item, e);
    }
    handleListScroll() {
        if (!this.option.infiniteScroll || !this.hasMore || this.loading)
            return;
        const list = this.listElement;
        if (!list)
            return;
        const distance = list.scrollHeight - list.clientHeight - list.scrollTop;
        if (distance < 24)
            void this.loadMore();
    }
    handleFocusOut(e) {
        const next = e.relatedTarget;
        if (next && this.element?.contains(next))
            return;
        this.close();
    }
    refreshPlaceholder() {
        if (!this.inputElement)
            return;
        this.inputElement.setAttribute('placeholder', this.option.placeholder);
        this.inputElement.setAttribute('aria-label', this.option.ariaLabel || this.option.placeholder || 'Options');
    }
    refreshDisabled() {
        if (!this.$element || !this.inputElement)
            return;
        if (this.option.disabled) {
            this.$element.addClass('devinux-combobox--disabled');
            this.inputElement.disabled = true;
            this.inputElement.setAttribute('aria-disabled', 'true');
            this.close();
        }
        else {
            this.$element.removeClass('devinux-combobox--disabled');
            this.inputElement.disabled = false;
            this.inputElement.setAttribute('aria-disabled', 'false');
        }
    }
    refreshRequired() {
        if (!this.$element || !this.inputElement)
            return;
        if (this.option.required) {
            this.$element.addClass('devinux-combobox--required');
            this.inputElement.setAttribute('required', 'required');
            this.inputElement.setAttribute('aria-required', 'true');
        }
        else {
            this.$element.removeClass('devinux-combobox--required');
            this.inputElement.removeAttribute('required');
            this.inputElement.setAttribute('aria-required', 'false');
        }
    }
    refreshAutofocus() {
        if (!this.inputElement)
            return;
        if (this.option.autofocus) {
            this.inputElement.setAttribute('autofocus', 'autofocus');
        }
        else {
            this.inputElement.removeAttribute('autofocus');
        }
    }
    refreshSearchable() {
        if (!this.$element || !this.inputElement)
            return;
        const searchable = this.isSearchable();
        if (searchable) {
            this.$element.addClass('devinux-combobox--searchable');
            this.inputElement.removeAttribute('readonly');
        }
        else {
            this.$element.removeClass('devinux-combobox--searchable');
            this.inputElement.setAttribute('readonly', 'readonly');
        }
    }
    refreshSize() {
        if (!this.$element)
            return;
        const sizes = ['sm', 'md', 'lg'];
        sizes.forEach(size => this.$element.removeClass(`devinux-combobox--${size}`));
        this.$element.addClass(`devinux-combobox--${this.option.size}`);
    }
    refreshRtl() {
        if (!this.$element)
            return;
        const rtl = this.option.rtl || this.option.dir === 'rtl';
        if (rtl) {
            this.$element.addClass('devinux-combobox--rtl');
            this.element?.setAttribute('dir', 'rtl');
        }
        else {
            this.$element.removeClass('devinux-combobox--rtl');
            this.element?.removeAttribute('dir');
        }
    }
    bindEvents() {
        this.inputElement = this.element?.querySelector('.devinux-combobox__input') ?? null;
        this.panelElement = this.element?.querySelector('.devinux-combobox__panel') ?? null;
        this.listElement = this.element?.querySelector('.devinux-combobox__list') ?? null;
        this.stateElement = this.element?.querySelector('.devinux-combobox__state') ?? null;
        this.moreElement = this.element?.querySelector('.devinux-combobox__more') ?? null;
        if (!this.inputElement || !this.element)
            return;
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
    destroy() {
        if (this.debounceTimer)
            clearTimeout(this.debounceTimer);
        if (this.typeaheadTimer)
            clearTimeout(this.typeaheadTimer);
        this.abortController?.abort();
        super.destroy();
    }
    // Static factory methods
    static create(option) {
        return new devinuxComboBox(option);
    }
    static disabled(option) {
        return new devinuxComboBox({ ...new devinuxComboBoxOption(), ...option, disabled: true });
    }
    static searchable(option) {
        return new devinuxComboBox({ ...new devinuxComboBoxOption(), ...option, searchable: true });
    }
    static remote(option) {
        return new devinuxComboBox({ ...new devinuxComboBoxOption(), ...option, remote: true });
    }
}
//# sourceMappingURL=devinuxComboBox.js.map