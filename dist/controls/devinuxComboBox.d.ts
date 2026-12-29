import { devinux, d } from '../base/devinux.js';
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
export declare class devinuxComboBoxOption {
    items: ComboBoxItem[];
    selectedValue: string;
    placeholder: string;
    disabled: boolean;
    required: boolean;
    autofocus: boolean;
    searchable: boolean;
    size: 'sm' | 'md' | 'lg';
    rtl: boolean;
    dir: 'ltr' | 'rtl' | 'auto';
    className: string;
    style: Record<string, string>;
    ariaLabel: string;
    remote: boolean;
    url: string;
    method: 'GET' | 'POST';
    fetcher: ComboBoxFetcher | null;
    headers: Record<string, string>;
    params: Record<string, string | number | boolean>;
    queryParam: string;
    pageParam: string;
    pageSizeParam: string;
    pageSize: number;
    page: number;
    debounce: number;
    infiniteScroll: boolean;
    credentials: RequestCredentials;
    responseMapper: ((data: unknown) => ComboBoxPage) | null;
    loadingText: string;
    emptyText: string;
    moreText: string;
    errorText: string;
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
export declare class devinuxComboBox extends devinux {
    option: devinuxComboBoxOption;
    private inputElement;
    private panelElement;
    private listElement;
    private stateElement;
    private moreElement;
    private openState;
    private readonly onWindowScroll;
    private readonly onWindowResize;
    private activeIndex;
    private loadedPage;
    private hasMore;
    private loading;
    private query;
    private errorMessage;
    private requestToken;
    private abortController;
    private debounceTimer;
    private typeaheadBuffer;
    private typeaheadTimer;
    constructor(option?: Partial<devinuxComboBoxOption>);
    setItems(items: ComboBoxItem[]): this;
    getItems(): ComboBoxItem[];
    setSelectedValue(value: string): this;
    getSelectedValue(): string;
    setPlaceholder(value: string): this;
    getPlaceholder(): string;
    setDisabled(disabled: boolean): this;
    getDisabled(): boolean;
    setRequired(value: boolean): this;
    getRequired(): boolean;
    setAutofocus(value: boolean): this;
    getAutofocus(): boolean;
    setSearchable(value: boolean): this;
    getSearchable(): boolean;
    setSize(value: 'sm' | 'md' | 'lg'): this;
    getSize(): 'sm' | 'md' | 'lg';
    setRtl(rtl: boolean): this;
    getRtl(): boolean;
    setRemote(remote: boolean): this;
    getRemote(): boolean;
    setUrl(url: string): this;
    getUrl(): string;
    setPageSize(pageSize: number): this;
    getPageSize(): number;
    setPage(page: number): this;
    getPage(): number;
    isLoading(): boolean;
    hasMoreItems(): boolean;
    addItem(item: ComboBoxItem): this;
    removeItem(value: string): this;
    clearSelection(): this;
    isSelected(value: string): boolean;
    isOpen(): boolean;
    open(): this;
    close(): this;
    toggle(): this;
    load(page?: number): Promise<void>;
    loadMore(): Promise<void>;
    reload(): Promise<void>;
    search(query: string): this;
    focus(): this;
    blur(): this;
    isRemote(): boolean;
    refresh(): void;
    render(): d;
    sample(): d;
    private isSearchable;
    private showPanel;
    private getSelectedLabel;
    private getVisibleItems;
    private buildOptionsHtml;
    private renderItems;
    private updateState;
    private syncInputValue;
    private updateActiveDescendant;
    private setActive;
    private moveActive;
    private positionPanel;
    private scrollActiveIntoView;
    private selectActive;
    private selectItem;
    private typeahead;
    private scheduleSearch;
    private fetchPage;
    private requestPage;
    private normalizePage;
    private normalizeItem;
    private setLoading;
    private handleKeyDown;
    private handleInput;
    private handleListClick;
    private handleListScroll;
    private handleFocusOut;
    private refreshPlaceholder;
    private refreshDisabled;
    private refreshRequired;
    private refreshAutofocus;
    private refreshSearchable;
    private refreshSize;
    private refreshRtl;
    protected bindEvents(): void;
    destroy(): void;
    static create(option?: Partial<devinuxComboBoxOption>): devinuxComboBox;
    static disabled(option?: Partial<devinuxComboBoxOption>): devinuxComboBox;
    static searchable(option?: Partial<devinuxComboBoxOption>): devinuxComboBox;
    static remote(option?: Partial<devinuxComboBoxOption>): devinuxComboBox;
}
