import { devinux, d } from '../base/devinux.js';
/**
 * DEVINUX COMPONENT INSTRUCTIONS
 *
 * Latest Changes:
 * - Added the GridView component with columns, rows, header/footer and AJAX support.
 * - Added grouping on columns with colspan and row grouping over a group key.
 * - Added local and AJAX filtering, sorting, paging and tree view.
 * - Added column value formatting via a column formatter and valueFormatterAll.
 * - Added fixed columns (vertical / horizontal / both) and fill-width columns.
 * - Added reorderable columns by drag, a per-column filter row, loading state, logger and events.
 *
 * Requirements:
 * - Keep devinuxGridViewOption defaults so the component works without options.
 * - Keep the item size driven by the content unless a width is set.
 * - Keep every internal helper private and keep the class member order of the toolkit.
 */
export type GridViewColumnType = 'string' | 'number' | 'boolean' | 'date' | 'icon' | 'badge' | 'link' | 'image' | 'avatar' | 'progress' | 'rating' | 'html';
export type GridViewFixed = 'none' | 'vertical' | 'horizontal' | 'both';
export type GridViewPosition = 'relative' | 'absolute';
export type GridViewSortDirection = 'asc' | 'desc' | null;
export type GridViewAlign = 'left' | 'center' | 'right';
export interface GridViewPage {
    current: number;
    pageSize: number;
    total: number;
    totalPages: number;
}
export interface GridViewColumnDef {
    key: string;
    header?: string | ((column: GridViewColumnDef) => string);
    footer?: string | ((rows: any[], column: GridViewColumnDef, allRows: any[]) => any);
    group?: string;
    type?: GridViewColumnType;
    value?: (row: any) => any;
    formatter?: (value: any, row: any, column: GridViewColumnDef) => any;
    parent?: (row: any) => any;
    href?: (row: any) => string;
    badges?: Record<string, string>;
    sortable?: boolean;
    filterable?: boolean;
    filterPlaceholder?: string;
    treeview?: boolean;
    fixed?: GridViewFixed;
    fill?: boolean;
    width?: string | number;
    minWidth?: string | number;
    maxWidth?: string | number;
    align?: GridViewAlign;
    icon?: string;
    max?: number;
    className?: string;
    style?: Record<string, string>;
    visible?: boolean;
}
export interface GridViewRow {
    id: string | number;
    data: any;
    level: number;
    parentId?: string | number;
    children: GridViewRow[];
    expanded: boolean;
    matched: boolean;
    hidden: boolean;
}
export interface GridViewLoadMeta {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
    query: string;
    columnFilters: Record<string, string>;
    sortKey: string | null;
    sortDir: GridViewSortDirection;
    groupKey: string | null;
    duration: number;
}
export interface GridViewFetchContext {
    page: number;
    pageSize: number;
    query: string;
    columnFilters: Record<string, string>;
    sortKey: string | null;
    sortDir: GridViewSortDirection;
    groupKey: string | null;
    signal: AbortSignal;
}
export type GridViewFetcher = (context: GridViewFetchContext) => Promise<{
    rows: any[];
    total?: number;
} | any[]>;
export type GridViewLogger = (level: 'debug' | 'info' | 'warn' | 'error', message: string, data?: unknown) => void;
export declare class devinuxGridViewColumn implements GridViewColumnDef {
    key: string;
    header?: string | ((column: GridViewColumnDef) => string);
    footer?: string | ((rows: any[], column: GridViewColumnDef, allRows: any[]) => any);
    group?: string;
    type: GridViewColumnType;
    value?: (row: any) => any;
    formatter?: (value: any, row: any, column: GridViewColumnDef) => any;
    parent?: (row: any) => any;
    href?: (row: any) => string;
    badges?: Record<string, string>;
    sortable: boolean;
    filterable: boolean;
    filterPlaceholder: string;
    treeview: boolean;
    fixed: GridViewFixed;
    fill: boolean;
    width?: string | number;
    minWidth?: string | number;
    maxWidth?: string | number;
    align: GridViewAlign;
    icon: string;
    max: number;
    className: string;
    style: Record<string, string>;
    visible: boolean;
    constructor(partial?: Partial<GridViewColumnDef>);
}
export declare class devinuxGridViewOption {
    columns: GridViewColumnDef[];
    rows: any[];
    rowKey: string;
    parentKey: string;
    valueFormatterAll?: (value: any, row: any, column: GridViewColumnDef) => any;
    position: GridViewPosition;
    isHeader: boolean;
    isFooter: boolean;
    showCheckbox: boolean;
    showRowNumbers: boolean;
    striped: boolean;
    hover: boolean;
    compact: boolean;
    radius: string | number;
    rtl: boolean;
    dir: 'ltr' | 'rtl' | 'auto';
    className: string;
    style: Record<string, string>;
    ariaLabel: string;
    isSortable: boolean;
    isFilterable: boolean;
    isPaginational: boolean;
    isColumnGrouping: boolean;
    isColumnReordering: boolean;
    isMultiSelect: boolean;
    allowTree: boolean;
    groupKey: string;
    pageSize: number;
    pageSizeOptions: number[];
    emptyText: string;
    loadingText: string;
    noMatchText: string;
    errorText: string;
    ajax: boolean;
    url: string;
    method: 'GET' | 'POST';
    fetcher: GridViewFetcher | null;
    headers: Record<string, string>;
    params: Record<string, string | number | boolean>;
    credentials: RequestCredentials;
    responseMapper?: (data: unknown) => {
        rows: any[];
        total?: number;
    } | any[];
    debounce: number;
    firstText: string;
    prevText: string;
    nextText: string;
    lastText: string;
    pageLabel: string;
    ofLabel: string;
    itemsLabel: string;
    filterPlaceholder: string;
    sortAscLabel: string;
    sortDescLabel: string;
    expandText: string;
    collapseText: string;
    logger?: GridViewLogger;
    onRowClick?: (row: any, index: number, e: MouseEvent) => void;
    onRowDoubleClick?: (row: any, index: number, e: MouseEvent) => void;
    onRowSelect?: (row: any, selected: boolean) => void;
    onSort?: (key: string | null, direction: GridViewSortDirection, meta: GridViewLoadMeta) => void;
    onFilter?: (filters: Record<string, string>, meta: GridViewLoadMeta) => void;
    onPageChange?: (page: number, pageSize: number, meta: GridViewLoadMeta) => void;
    onGroupChange?: (key: string | null, meta: GridViewLoadMeta) => void;
    onTreeToggle?: (row: any, expanded: boolean, meta: GridViewLoadMeta) => void;
    onColumnReorder?: (from: number, to: number, columns: GridViewColumnDef[]) => void;
    onCellRender?: (value: any, row: any, column: GridViewColumnDef, cell: HTMLElement) => void;
    onLoad?: (meta: GridViewLoadMeta) => void;
    onError?: (error: unknown) => void;
}
export declare class devinuxGridView extends devinux {
    option: devinuxGridViewOption;
    private rootElement;
    private wrapElement;
    private tableElement;
    private theadElement;
    private tbodyElement;
    private tfootElement;
    private toolbarElement;
    private pagerElement;
    private loaderElement;
    private emptyElement;
    private filterInputElement;
    private columns;
    private sourceRows;
    private treeRows;
    private pageRows;
    private pageGroups;
    private pageState;
    private sortKey;
    private sortDir;
    private globalFilter;
    private columnFilters;
    private groupKey;
    private collapsedIds;
    private selectedIds;
    private loading;
    private abortController;
    private requestToken;
    private debounceTimer;
    private columnFilterTimers;
    private logs;
    constructor(option?: Partial<devinuxGridViewOption>);
    setColumns(columns: GridViewColumnDef[]): this;
    getColumns(): GridViewColumnDef[];
    setColumn(key: string, partial: Partial<GridViewColumnDef>): this;
    getColumn(key: string): GridViewColumnDef | undefined;
    setRows(rows: any[]): this;
    getRows(): any[];
    addRow(row: any): this;
    removeRow(id: string | number): this;
    setPage(page: number): this;
    getPage(): number;
    setPageSize(pageSize: number): this;
    getPageSize(): number;
    setSort(key: string | null, direction?: GridViewSortDirection): this;
    getSort(): {
        key: string | null;
        direction: GridViewSortDirection;
    };
    setFilter(query: string): this;
    getFilter(): string;
    setColumnFilter(key: string, value: string): this;
    getColumnFilter(key: string): string;
    getColumnFilters(): Record<string, string>;
    clearFilters(): this;
    setGroup(key: string | null): this;
    getGroup(): string | null;
    setPosition(position: GridViewPosition): this;
    getPosition(): GridViewPosition;
    setRtl(rtl: boolean): this;
    getRtl(): boolean;
    setLoading(value: boolean): this;
    isLoading(): boolean;
    setValueFormatterAll(formatter?: (value: any, row: any, column: GridViewColumnDef) => any): this;
    getValueFormatterAll(): ((value: any, row: any, column: GridViewColumnDef) => any) | undefined;
    setHeader(show: boolean): this;
    setFooter(show: boolean): this;
    setSortable(value: boolean): this;
    setFilterable(value: boolean): this;
    setPaginational(value: boolean): this;
    setColumnGrouping(value: boolean): this;
    setColumnReordering(value: boolean): this;
    setAllowTree(value: boolean): this;
    setAjax(value: boolean, url?: string): this;
    getSelectedRowIds(): Array<string | number>;
    getActiveRowId(): string | number | null;
    getPageState(): GridViewPage;
    selectRow(id: string | number, selected?: boolean): this;
    clearSelection(): this;
    expandAll(): this;
    collapseAll(): this;
    toggleRow(id: string | number): this;
    reload(): this;
    refresh(): void;
    log(message: string): void;
    getLogs(): string[];
    clearLogs(): void;
    destroy(): void;
    static create(option?: Partial<devinuxGridViewOption>): devinuxGridView;
    static tree(option?: Partial<devinuxGridViewOption>): devinuxGridView;
    static ajax(url: string, option?: Partial<devinuxGridViewOption>): devinuxGridView;
    render(): d;
    sample(): d;
    protected bindEvents(): void;
    private rebuildShell;
    private buildShell;
    private buildToolbar;
    private buildTable;
    private buildPager;
    private buildStatus;
    private refreshLayout;
    private applyTableWidth;
    private columnWidth;
    private refreshRtl;
    private rebuild;
    private buildRemotePage;
    private sortRows;
    private sortValue;
    private compareValues;
    private buildTree;
    private buildFlat;
    private applyFilters;
    private paginate;
    private collectVisible;
    private isDescendant;
    private collectIds;
    private findRow;
    private matchesQuery;
    private cellValue;
    private formatValue;
    private columnTitle;
    private columnFooter;
    private hasFooter;
    private isRemote;
    private visibleColumns;
    private updateSelectionClasses;
    private renderTable;
    private renderHead;
    private renderColGroup;
    private buildCol;
    private buildGroupRow;
    private buildHeaderRow;
    private buildFilterRow;
    private appendLeadCell;
    private renderBody;
    private renderGroupRow;
    private renderRow;
    private renderFooter;
    private renderPager;
    private pageNumbers;
    private applyColumnStyle;
    private nextSort;
    private requestRows;
    private pushLog;
    private writeLog;
    private buildLoadMeta;
    private handleGlobalFilter;
    private handleColumnFilterInput;
    private handleHeaderDragStart;
    private handleHeaderDragOver;
    private handleHeaderDrop;
    private handleRowClick;
    private handleRowDoubleClick;
    private handleTreeToggle;
}
