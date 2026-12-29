import { devinux, d } from '../base/devinux.js';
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
export type ListBoxFetcher = (context: ListBoxFetchContext) => Promise<ListBoxItem[] | {
    items: ListBoxItem[];
    total?: number;
}>;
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
export declare class devinuxListBoxOption {
    items: ListBoxItem[];
    selectedValues: string[];
    mode: ListBoxMode;
    showCheckbox: boolean;
    isPaginational: boolean;
    isFilterable: boolean;
    pageSize: number;
    pageSizeOptions: number[];
    disabled: boolean;
    rtl: boolean;
    dir: 'ltr' | 'rtl' | 'auto';
    className: string;
    style: Record<string, string>;
    ariaLabel: string;
    ajax: boolean;
    url: string;
    method: 'GET' | 'POST';
    fetcher: ListBoxFetcher | null;
    headers: Record<string, string>;
    params: Record<string, string | number | boolean>;
    credentials: RequestCredentials;
    responseMapper?: (data: unknown) => ListBoxItem[] | {
        items: ListBoxItem[];
        total?: number;
    };
    queryParam: string;
    pageParam: string;
    pageSizeParam: string;
    debounce: number;
    emptyText: string;
    noMatchText: string;
    loadingText: string;
    errorText: string;
    filterPlaceholder: string;
    pageLabel: string;
    ofLabel: string;
    itemsLabel: string;
    firstText: string;
    prevText: string;
    nextText: string;
    lastText: string;
    logger?: ListBoxLogger;
    onChange?: (values: string[], items: ListBoxItem[]) => void;
    onSelect?: (value: string, item: ListBoxItem) => void;
    onDeselect?: (value: string, item: ListBoxItem) => void;
    onFilter?: (query: string) => void;
    onPageChange?: (page: number, pageSize: number, totalPages: number) => void;
    onItemClick?: (value: string, item: ListBoxItem, e: MouseEvent) => void;
    onLoad?: (meta: ListBoxLoadMeta) => void;
    onError?: (error: unknown) => void;
}
export declare class devinuxListBox extends devinux {
    option: devinuxListBoxOption;
    private rootElement;
    private listElement;
    private pagerElement;
    private searchElement;
    private loaderElement;
    private selectedValues;
    private sourceItems;
    private visibleItems;
    private knownItems;
    private pageState;
    private filterQuery;
    private loading;
    private loadError;
    private abortController;
    private requestToken;
    private debounceTimer;
    private logs;
    constructor(option?: Partial<devinuxListBoxOption>);
    setItems(items: ListBoxItem[]): this;
    getItems(): ListBoxItem[];
    setSelectedValues(values: string[]): this;
    getSelectedValues(): string[];
    getSelectedItems(): ListBoxItem[];
    setMode(mode: ListBoxMode): this;
    getMode(): ListBoxMode;
    setFilter(query: string): this;
    getFilter(): string;
    clearFilter(): this;
    setPage(page: number): this;
    getPage(): ListBoxPage;
    setPageSize(pageSize: number): this;
    getPageSize(): number;
    setShowCheckbox(show: boolean): this;
    getShowCheckbox(): boolean;
    setPaginational(paginational: boolean): this;
    getPaginational(): boolean;
    setFilterable(filterable: boolean): this;
    getFilterable(): boolean;
    setDisabled(disabled: boolean): this;
    getDisabled(): boolean;
    setRtl(rtl: boolean): this;
    getRtl(): boolean;
    reload(): this;
    selectValue(value: string): this;
    deselectValue(value: string): this;
    toggleValue(value: string): this;
    clearSelection(): this;
    selectAll(): this;
    isSelected(value: string): boolean;
    getLogs(): string[];
    clearLogs(): this;
    focus(): this;
    blur(): this;
    refresh(): void;
    render(): d;
    sample(): d;
    private isRemote;
    private registerItems;
    private findItem;
    private isItemDisabled;
    private normalizeSelection;
    private buildShellHtml;
    private buildSearchHtml;
    private cacheElements;
    private bindShellEvents;
    private rebuildShell;
    private rebuild;
    private handleSearchInput;
    private applyFilter;
    private localFiltered;
    private syncLocalPage;
    private loadPage;
    private requestItems;
    private fetchPayload;
    private resolveTotal;
    private setLoading;
    private renderList;
    private buildMessage;
    private buildItem;
    private renderPager;
    private pageNumbers;
    private refreshSelection;
    private refreshMode;
    private refreshDisabled;
    private refreshRtl;
    private handleItemClick;
    private handleKeyDown;
    private afterSelect;
    private afterDeselect;
    private emitChange;
    private pushLog;
    private writeLog;
    static create(option?: Partial<devinuxListBoxOption>): devinuxListBox;
    static multi(option?: Partial<devinuxListBoxOption>): devinuxListBox;
    static single(option?: Partial<devinuxListBoxOption>): devinuxListBox;
    static remote(option?: Partial<devinuxListBoxOption>): devinuxListBox;
}
