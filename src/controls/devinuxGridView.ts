// Devinux UI Toolkit - GridView Component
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

// ============================================================================
// Types
// ============================================================================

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

export type GridViewFetcher = (context: GridViewFetchContext) => Promise<{ rows: any[]; total?: number } | any[]>;

export type GridViewLogger = (level: 'debug' | 'info' | 'warn' | 'error', message: string, data?: unknown) => void;

// ============================================================================
// Column class
// ============================================================================

export class devinuxGridViewColumn implements GridViewColumnDef {
  public key: string = '';
  public header?: string | ((column: GridViewColumnDef) => string);
  public footer?: string | ((rows: any[], column: GridViewColumnDef, allRows: any[]) => any);
  public group?: string;
  public type: GridViewColumnType = 'string';
  public value?: (row: any) => any;
  public formatter?: (value: any, row: any, column: GridViewColumnDef) => any;
  public parent?: (row: any) => any;
  public href?: (row: any) => string;
  public badges?: Record<string, string>;
  public sortable: boolean = true;
  public filterable: boolean = true;
  public filterPlaceholder: string = '';
  public treeview: boolean = false;
  public fixed: GridViewFixed = 'none';
  public fill: boolean = false;
  public width?: string | number;
  public minWidth?: string | number;
  public maxWidth?: string | number;
  public align: GridViewAlign = 'left';
  public icon: string = '';
  public max: number = 100;
  public className: string = '';
  public style: Record<string, string> = {};
  public visible: boolean = true;

  public constructor(partial?: Partial<GridViewColumnDef>) {
    if (partial) {
      Object.assign(this, partial);
    }
  }
}

// ============================================================================
// Option class
// ============================================================================

export class devinuxGridViewOption {
  // Data
  public columns: GridViewColumnDef[] = [];
  public rows: any[] = [];
  public rowKey: string = 'id';
  public parentKey: string = 'parentId';
  public valueFormatterAll?: (value: any, row: any, column: GridViewColumnDef) => any;

  // Appearance
  public position: GridViewPosition = 'relative';
  public isHeader: boolean = true;
  public isFooter: boolean = true;
  public showCheckbox: boolean = false;
  public showRowNumbers: boolean = false;
  public striped: boolean = true;
  public hover: boolean = true;
  public compact: boolean = false;
  public radius: string | number = 8;
  public rtl: boolean = false;
  public dir: 'ltr' | 'rtl' | 'auto' = 'auto';
  public className: string = '';
  public style: Record<string, string> = {};
  public ariaLabel: string = 'Data grid';

  // Behaviour
  public isSortable: boolean = true;
  public isFilterable: boolean = true;
  public isPaginational: boolean = true;
  public isColumnGrouping: boolean = true;
  public isColumnReordering: boolean = false;
  public isMultiSelect: boolean = false;
  public allowTree: boolean = false;
  public groupKey: string = '';
  public pageSize: number = 20;
  public pageSizeOptions: number[] = [10, 20, 50, 100];
  public emptyText: string = 'No records';
  public loadingText: string = 'Loading...';
  public noMatchText: string = 'No matching records';
  public errorText: string = 'Could not load the data';

  // AJAX
  public ajax: boolean = false;
  public url: string = '';
  public method: 'GET' | 'POST' = 'GET';
  public fetcher: GridViewFetcher | null = null;
  public headers: Record<string, string> = {};
  public params: Record<string, string | number | boolean> = {};
  public credentials: RequestCredentials = 'same-origin';
  public responseMapper?: (data: unknown) => { rows: any[]; total?: number } | any[];
  public debounce: number = 250;

  // Texts
  public firstText: string = 'First';
  public prevText: string = 'Prev';
  public nextText: string = 'Next';
  public lastText: string = 'Last';
  public pageLabel: string = 'Page';
  public ofLabel: string = 'of';
  public itemsLabel: string = 'items';
  public filterPlaceholder: string = 'Search...';
  public sortAscLabel: string = 'Sort ascending';
  public sortDescLabel: string = 'Sort descending';
  public expandText: string = 'Expand';
  public collapseText: string = 'Collapse';

  // Logger
  public logger?: GridViewLogger;

  // Events
  public onRowClick?: (row: any, index: number, e: MouseEvent) => void;
  public onRowDoubleClick?: (row: any, index: number, e: MouseEvent) => void;
  public onRowSelect?: (row: any, selected: boolean) => void;
  public onSort?: (key: string | null, direction: GridViewSortDirection, meta: GridViewLoadMeta) => void;
  public onFilter?: (filters: Record<string, string>, meta: GridViewLoadMeta) => void;
  public onPageChange?: (page: number, pageSize: number, meta: GridViewLoadMeta) => void;
  public onGroupChange?: (key: string | null, meta: GridViewLoadMeta) => void;
  public onTreeToggle?: (row: any, expanded: boolean, meta: GridViewLoadMeta) => void;
  public onColumnReorder?: (from: number, to: number, columns: GridViewColumnDef[]) => void;
  public onCellRender?: (value: any, row: any, column: GridViewColumnDef, cell: HTMLElement) => void;
  public onLoad?: (meta: GridViewLoadMeta) => void;
  public onError?: (error: unknown) => void;
}

export class devinuxGridView extends devinux {
  // Options
  public option: devinuxGridViewOption = new devinuxGridViewOption();

  // Elements
  private rootElement: HTMLElement | null = null;
  private wrapElement: HTMLElement | null = null;
  private tableElement: HTMLElement | null = null;
  private theadElement: HTMLElement | null = null;
  private tbodyElement: HTMLElement | null = null;
  private tfootElement: HTMLElement | null = null;
  private toolbarElement: HTMLElement | null = null;
  private pagerElement: HTMLElement | null = null;
  private loaderElement: HTMLElement | null = null;
  private emptyElement: HTMLElement | null = null;
  private filterInputElement: HTMLInputElement | null = null;

  // State
  private columns: devinuxGridViewColumn[] = [];
  private sourceRows: any[] = [];
  private treeRows: GridViewRow[] = [];
  private pageRows: GridViewRow[] = [];
  private pageGroups: { key: string; rows: GridViewRow[] }[] = [];
  private pageState: GridViewPage = { current: 1, pageSize: 20, total: 0, totalPages: 0 };
  private sortKey: string | null = null;
  private sortDir: GridViewSortDirection = null;
  private globalFilter: string = '';
  private columnFilters: Record<string, string> = {};
  private groupKey: string | null = null;
  private collapsedIds: Set<string | number> = new Set();
  private selectedIds: Set<string | number> = new Set();
  private loading: boolean = false;
  private abortController: AbortController | null = null;
  private requestToken: number = 0;
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private columnFilterTimers: Map<string, ReturnType<typeof setTimeout>> = new Map();
  private logs: string[] = [];

  // Constructor
  public constructor(option?: Partial<devinuxGridViewOption>) {
    super('gridview');

    if (option) {
      Object.assign(this.option, option);
    }

    if (this.option.groupKey) {
      this.groupKey = this.option.groupKey;
    }

    this.pageState.pageSize = this.option.pageSize;
  }

  // Setters & Getters
  public setColumns(columns: GridViewColumnDef[]): this {
    this.option.columns = columns;
    this.columns = columns.map(column => new devinuxGridViewColumn(column));
    this.rebuild();
    this.refresh();
    return this;
  }

  public getColumns(): GridViewColumnDef[] {
    return [...this.option.columns];
  }

  public setColumn(key: string, partial: Partial<GridViewColumnDef>): this {
    const index = this.option.columns.findIndex(column => column.key === key);

    if (index < 0) return this;

    this.option.columns[index] = { ...this.option.columns[index], ...partial };
    return this.setColumns(this.option.columns);
  }

  public getColumn(key: string): GridViewColumnDef | undefined {
    return this.option.columns.find(column => column.key === key);
  }

  public setRows(rows: any[]): this {
    this.option.rows = rows;
    this.rebuild();
    this.refresh();
    return this;
  }

  public getRows(): any[] {
    return this.option.rows;
  }

  public addRow(row: any): this {
    this.option.rows.push(row);
    this.rebuild();
    this.refresh();
    return this;
  }

  public removeRow(id: string | number): this {
    this.option.rows = this.option.rows.filter(row => String(row[this.option.rowKey]) !== String(id));
    this.rebuild();
    this.refresh();
    return this;
  }

  public setPage(page: number): this {
    const target = Math.max(1, Math.min(page, this.pageState.totalPages || 1));

    if (target === this.pageState.current) return this;

    this.pageState.current = target;

    if (this.isRemote()) {
      this.reload();
    } else {
      this.refresh();
    }

    this.trigger('pagechange', { page: this.pageState.current, pageSize: this.pageState.pageSize });
    this.option.onPageChange?.(this.pageState.current, this.pageState.pageSize, this.buildLoadMeta(0));
    return this;
  }

  public getPage(): number {
    return this.pageState.current;
  }

  public setPageSize(pageSize: number): this {
    this.option.pageSize = pageSize;
    this.pageState.pageSize = pageSize;
    this.pageState.current = 1;

    if (this.isRemote()) {
      this.reload();
      return this;
    }

    this.rebuild();
    this.refresh();
    return this;
  }

  public getPageSize(): number {
    return this.pageState.pageSize;
  }

  public setSort(key: string | null, direction: GridViewSortDirection = null): this {
    this.sortKey = key;
    this.sortDir = direction;

    if (this.isRemote()) {
      this.pageState.current = 1;
      this.reload();
    } else {
      this.rebuild();
      this.refresh();
    }

    this.trigger('sort', { key, direction, meta: this.buildLoadMeta(0) });
    this.option.onSort?.(key, direction, this.buildLoadMeta(0));
    return this;
  }

  public getSort(): { key: string | null; direction: GridViewSortDirection } {
    return { key: this.sortKey, direction: this.sortDir };
  }

  public setFilter(query: string): this {
    this.globalFilter = query;

    if (this.filterInputElement) {
      this.filterInputElement.value = query;
    }

    if (this.isRemote()) {
      this.pageState.current = 1;
      this.reload();
    } else {
      this.rebuild();
      this.refresh();
    }

    this.trigger('filter', { filters: this.columnFilters, query });
    this.option.onFilter?.(this.columnFilters, this.buildLoadMeta(0));
    return this;
  }

  public getFilter(): string {
    return this.globalFilter;
  }

  public setColumnFilter(key: string, value: string): this {
    if (value) {
      this.columnFilters[key] = value;
    } else {
      delete this.columnFilters[key];
    }

    if (this.isRemote()) {
      this.pageState.current = 1;
      this.reload();
    } else {
      this.rebuild();
      this.refresh();
    }

    this.trigger('filter', { filters: this.columnFilters, query: this.globalFilter });
    this.option.onFilter?.(this.columnFilters, this.buildLoadMeta(0));
    return this;
  }

  public getColumnFilter(key: string): string {
    return this.columnFilters[key] ?? '';
  }

  public getColumnFilters(): Record<string, string> {
    return { ...this.columnFilters };
  }

  public clearFilters(): this {
    this.columnFilters = {};
    return this.setFilter('');
  }

  public setGroup(key: string | null): this {
    this.groupKey = key;

    if (this.isRemote()) {
      this.pageState.current = 1;
      this.reload();
    } else {
      this.rebuild();
      this.refresh();
    }

    this.trigger('groupchange', { key });
    this.option.onGroupChange?.(key, this.buildLoadMeta(0));
    return this;
  }

  public getGroup(): string | null {
    return this.groupKey;
  }

  public setPosition(position: GridViewPosition): this {
    this.option.position = position;
    this.refreshLayout();
    return this;
  }

  public getPosition(): GridViewPosition {
    return this.option.position;
  }

  public setRtl(rtl: boolean): this {
    this.option.rtl = rtl;
    this.refreshRtl();
    return this;
  }

  public getRtl(): boolean {
    return this.option.rtl;
  }

  public setLoading(value: boolean): this {
    this.loading = value;
    this.rootElement?.classList.toggle('devinux-gridview--loading', value);

    if (this.loaderElement) {
      this.loaderElement.textContent = this.option.loadingText;
      this.loaderElement.hidden = !value;
    }

    return this;
  }

  public isLoading(): boolean {
    return this.loading;
  }

  public setValueFormatterAll(formatter?: (value: any, row: any, column: GridViewColumnDef) => any): this {
    this.option.valueFormatterAll = formatter;
    this.refresh();
    return this;
  }

  public getValueFormatterAll(): ((value: any, row: any, column: GridViewColumnDef) => any) | undefined {
    return this.option.valueFormatterAll;
  }

  public setHeader(show: boolean): this {
    if (this.option.isHeader === show) return this;

    this.option.isHeader = show;
    this.rebuildShell();
    return this;
  }

  public setFooter(show: boolean): this {
    if (this.option.isFooter === show) return this;

    this.option.isFooter = show;
    this.rebuildShell();
    return this;
  }

  public setSortable(value: boolean): this {
    this.option.isSortable = value;
    this.refresh();
    return this;
  }

  public setFilterable(value: boolean): this {
    if (this.option.isFilterable === value) return this;

    this.option.isFilterable = value;
    this.rebuildShell();
    return this;
  }

  public setPaginational(value: boolean): this {
    this.option.isPaginational = value;
    this.refresh();
    return this;
  }

  public setColumnGrouping(value: boolean): this {
    this.option.isColumnGrouping = value;
    this.refresh();
    return this;
  }

  public setColumnReordering(value: boolean): this {
    this.option.isColumnReordering = value;
    this.refresh();
    return this;
  }

  public setAllowTree(value: boolean): this {
    this.option.allowTree = value;
    this.rebuild();
    this.refresh();
    return this;
  }

  public setAjax(value: boolean, url: string = ''): this {
    this.option.ajax = value;

    if (url) {
      this.option.url = url;
    }

    this.rebuildShell();
    return this;
  }

  public getSelectedRowIds(): Array<string | number> {
    return [...this.selectedIds];
  }

  public getActiveRowId(): string | number | null {
    const first = this.selectedIds.values().next();
    return first.done ? null : first.value;
  }

  public getPageState(): GridViewPage {
    return { ...this.pageState };
  }

  // Public Methods
  public selectRow(id: string | number, selected: boolean = true): this {
    const wasSelected = this.selectedIds.has(id);

    if (this.option.isMultiSelect) {
      if (selected) {
        this.selectedIds.add(id);
      } else {
        this.selectedIds.delete(id);
      }
    } else {
      this.selectedIds.clear();
      if (selected) this.selectedIds.add(id);
    }

    this.updateSelectionClasses();

    const changed = this.selectedIds.has(id);
    if (changed === wasSelected) return this;

    const row = this.findRow(id);
    this.option.onRowSelect?.(row?.data, changed);
    this.trigger('select', { id, selected: changed });
    return this;
  }

  public clearSelection(): this {
    this.selectedIds.clear();
    this.updateSelectionClasses();
    return this;
  }

  public expandAll(): this {
    this.collapsedIds.clear();
    this.rebuild();
    this.refresh();
    return this;
  }

  public collapseAll(): this {
    this.treeRows.forEach(row => this.collectIds(row, (id) => this.collapsedIds.add(id)));
    this.rebuild();
    this.refresh();
    return this;
  }

  public toggleRow(id: string | number): this {
    if (this.collapsedIds.has(id)) {
      this.collapsedIds.delete(id);
    } else {
      this.collapsedIds.add(id);
    }

    this.rebuild();
    this.refresh();
    return this;
  }

  public reload(): this {
    this.requestRows();
    return this;
  }

  public refresh(): void {
    if (!this.rootElement) return;

    this.refreshLayout();
    this.renderTable();
    this.renderPager();
  }

  // Logger
  public log(message: string): void {
    this.pushLog(message);
    this.option.logger?.('debug', message);
  }

  public getLogs(): string[] {
    return [...this.logs];
  }

  public clearLogs(): void {
    this.logs = [];
  }

  public destroy(): void {
    this.abortController?.abort();

    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
    }

    this.columnFilterTimers.forEach(timer => clearTimeout(timer));
    this.columnFilterTimers.clear();
    this.logs = [];
    super.destroy();
  }

  // Static factories
  public static create(option?: Partial<devinuxGridViewOption>): devinuxGridView {
    return new devinuxGridView(option);
  }

  public static tree(option?: Partial<devinuxGridViewOption>): devinuxGridView {
    const columns = option?.columns ?? [];
    const hasTreeColumn = columns.some(column => column.treeview);

    return new devinuxGridView({
      ...option,
      allowTree: true,
      columns: hasTreeColumn ? columns : columns.map((column, index) => (index === 0 ? { ...column, treeview: true } : column))
    });
  }

  public static ajax(url: string, option?: Partial<devinuxGridViewOption>): devinuxGridView {
    return new devinuxGridView({ ...option, ajax: true, url });
  }

  // Render
  public render(): d {
    if (this.rootElement) return new d(this.rootElement);

    const rtl = this.option.rtl || this.option.dir === 'rtl';
    const root = document.createElement('div');

    root.id = this.id;
    root.className = 'devinux-gridview';
    root.dataset.type = this.classid;
    root.setAttribute('role', 'grid');
    root.setAttribute('aria-label', this.option.ariaLabel);

    if (rtl) root.dir = 'rtl';
    else if (this.option.dir === 'ltr') root.dir = 'ltr';

    if (this.option.className) root.classList.add(this.option.className);

    if (this.option.striped) root.classList.add('devinux-gridview--striped');
    if (!this.option.hover) root.classList.add('devinux-gridview--no-hover');
    if (this.option.compact) root.classList.add('devinux-gridview--compact');

    if (this.option.radius !== undefined) {
      root.style.setProperty('border-radius', typeof this.option.radius === 'number' ? `${this.option.radius}px` : this.option.radius);
    }

    this.rootElement = root;
    this.$element = new d(root);

    this.applyStyles(root, this.option.style);

    this.columns = this.option.columns.map(column => new devinuxGridViewColumn(column));
    this.buildShell(root);
    this.initialize();

    this.rebuild();
    this.refresh();

    if (this.isRemote()) {
      this.requestRows();
    }

    return this.$element;
  }

  // Sample
  public sample(): d {
    return new devinuxGridView({
      columns: [
        { key: 'name', header: 'Name', sortable: true, filterable: true, fill: true },
        { key: 'price', header: 'Price', type: 'number', align: 'right', sortable: true, filterable: true },
        { key: 'status', header: 'Status', align: 'center' }
      ],
      rows: [
        { id: 1, name: 'Laptop', price: 1200, status: 'active' },
        { id: 2, name: 'Mouse', price: 25, status: 'active' },
        { id: 3, name: 'Keyboard', price: 75, status: 'inactive' }
      ],
      pageSize: 10
    }).render();
  }

  // Protected Methods
  protected bindEvents(): void {
    if (!this.rootElement) return;

    if (this.option.isFilterable && this.filterInputElement) {
      this.filterInputElement.addEventListener('input', this.handleGlobalFilter);
    }
  }

  // Private Methods
  private rebuildShell(): void {
    if (!this.rootElement) return;

    this.rootElement.innerHTML = '';
    this.wrapElement = null;
    this.tableElement = null;
    this.theadElement = null;
    this.tbodyElement = null;
    this.tfootElement = null;
    this.toolbarElement = null;
    this.pagerElement = null;
    this.loaderElement = null;
    this.emptyElement = null;
    this.filterInputElement = null;

    this.buildShell(this.rootElement);
    this.bindEvents();
    this.rebuild();
    this.refresh();
  }

  private buildShell(root: HTMLElement): void {
    const wrap = document.createElement('div');
    wrap.className = 'devinux-gridview__wrap';
    root.appendChild(wrap);
    this.wrapElement = wrap;

    this.buildToolbar(wrap);
    this.buildTable(wrap);
    this.buildPager(wrap);
    this.buildStatus(wrap);
  }

  private buildToolbar(container: HTMLElement): void {
    if (!this.option.isFilterable && !this.isRemote()) return;

    const toolbar = document.createElement('div');
    toolbar.className = 'devinux-gridview__toolbar';
    container.appendChild(toolbar);
    this.toolbarElement = toolbar;

    if (this.option.isFilterable) {
      const input = document.createElement('input');
      input.type = 'search';
      input.className = 'devinux-gridview__filter-input';
      input.placeholder = this.option.filterPlaceholder;
      input.autocomplete = 'off';
      input.setAttribute('aria-label', this.option.filterPlaceholder);
      toolbar.appendChild(input);
      this.filterInputElement = input;
    }

    if (this.isRemote()) {
      const actions = document.createElement('div');
      actions.className = 'devinux-gridview__toolbar-actions';

      const refresh = document.createElement('button');
      refresh.type = 'button';
      refresh.className = 'devinux-gridview__refresh';
      refresh.innerHTML = '<span class="devinux-gridview__refresh-icon" aria-hidden="true"></span>';
      refresh.title = 'Reload';
      refresh.setAttribute('aria-label', 'Reload');
      refresh.addEventListener('click', () => this.reload());
      actions.appendChild(refresh);
      toolbar.appendChild(actions);
    }
  }

  private buildTable(container: HTMLElement): void {
    const tableWrap = document.createElement('div');
    tableWrap.className = 'devinux-gridview__table-wrap';
    container.appendChild(tableWrap);

    const table = document.createElement('table');
    table.className = 'devinux-gridview__table';
    tableWrap.appendChild(table);
    this.tableElement = table;

    if (this.option.isHeader) {
      const thead = document.createElement('thead');
      thead.className = 'devinux-gridview__thead';
      table.appendChild(thead);
      this.theadElement = thead;
    }

    const tbody = document.createElement('tbody');
    tbody.className = 'devinux-gridview__tbody';
    table.appendChild(tbody);
    this.tbodyElement = tbody;

    if (this.option.isFooter) {
      const tfoot = document.createElement('tfoot');
      tfoot.className = 'devinux-gridview__tfoot';
      table.appendChild(tfoot);
      this.tfootElement = tfoot;
    }
  }

  private buildPager(container: HTMLElement): void {
    const pager = document.createElement('div');
    pager.className = 'devinux-gridview__pager';
    container.appendChild(pager);
    this.pagerElement = pager;
  }

  private buildStatus(container: HTMLElement): void {
    const loader = document.createElement('div');
    loader.className = 'devinux-gridview__loader';
    loader.hidden = true;
    loader.textContent = this.option.loadingText;
    container.appendChild(loader);
    this.loaderElement = loader;

    const empty = document.createElement('div');
    empty.className = 'devinux-gridview__empty';
    empty.hidden = true;
    empty.textContent = this.option.emptyText;
    container.appendChild(empty);
    this.emptyElement = empty;
  }

  private refreshLayout(): void {
    if (!this.rootElement) return;

    this.rootElement.classList.toggle('devinux-gridview--header', this.option.isHeader);
    this.rootElement.classList.toggle('devinux-gridview--footer', this.option.isFooter && this.hasFooter());
    this.rootElement.classList.toggle('devinux-gridview--position-absolute', this.option.position === 'absolute');

    if (this.tableElement) {
      this.tableElement.classList.toggle('devinux-gridview__table--no-header', !this.option.isHeader);
      this.tableElement.classList.toggle('devinux-gridview__table--no-footer', !this.option.isFooter || !this.hasFooter());
      this.applyTableWidth();
    }
  }

  private applyTableWidth(): void {
    if (!this.tableElement) return;

    const lead = (this.option.showCheckbox ? 40 : 0) + (this.option.showRowNumbers ? 40 : 0);
    const declared = this.visibleColumns().reduce((sum, column) => sum + this.columnWidth(column), 0);

    if (declared > 0) {
      this.tableElement.style.minWidth = `${declared + lead}px`;
    } else {
      this.tableElement.style.removeProperty('min-width');
    }
  }

  private columnWidth(column: devinuxGridViewColumn): number {
    if (column.width === undefined) return 0;
    if (typeof column.width === 'number') return column.width;

    const parsed = parseFloat(column.width);
    return isNaN(parsed) ? 0 : parsed;
  }

  private refreshRtl(): void {
    if (!this.rootElement) return;

    const rtl = this.option.rtl || this.option.dir === 'rtl';
    this.rootElement.dir = rtl ? 'rtl' : 'ltr';
    this.rootElement.classList.toggle('devinux-gridview--rtl', rtl);
  }

  private rebuild(): void {
    this.sourceRows = this.option.rows;
    this.treeRows = this.buildTree(this.sortRows(this.option.rows));

    if (this.isRemote()) {
      this.buildRemotePage();
      return;
    }

    this.applyFilters();
    this.paginate();
  }

  private buildRemotePage(): void {
    const visible = this.collectVisible(this.treeRows);
    this.pageGroups = [];
    this.pageRows = visible;

    if (!this.groupKey) return;

    const gk = this.groupKey;
    const groups = new Map<string, GridViewRow[]>();

    visible.filter(node => node.level === 0 || !this.option.allowTree).forEach(node => {
      const key = String(node.data[gk] ?? '');
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(...this.collectVisible([node]));
    });

    this.pageGroups = [...groups.entries()].map(([key, rows]) => ({ key, rows }));
    this.pageRows = [];
  }

  private sortRows(rows: any[]): any[] {
    if (!this.sortKey || !this.sortDir) return rows;

    const column = this.columns.find(item => item.key === this.sortKey);
    if (!column) return rows;

    const factor = this.sortDir === 'asc' ? 1 : -1;

    return rows
      .map((row, index) => ({ row, index }))
      .sort((a, b) => {
        const compared = this.compareValues(this.sortValue(a.row, column), this.sortValue(b.row, column));
        return compared !== 0 ? compared * factor : a.index - b.index;
      })
      .map(item => item.row);
  }

  private sortValue(row: any, column?: devinuxGridViewColumn): any {
    if (!column) return undefined;
    return column.value ? column.value(row) : row[column.key];
  }

  private compareValues(a: any, b: any): number {
    const aEmpty = a === null || a === undefined || a === '';
    const bEmpty = b === null || b === undefined || b === '';

    if (aEmpty && bEmpty) return 0;
    if (aEmpty) return 1;
    if (bEmpty) return -1;

    if (typeof a === 'number' && typeof b === 'number') return a - b;

    const aDate = a instanceof Date ? a.getTime() : NaN;
    const bDate = b instanceof Date ? b.getTime() : NaN;
    if (!isNaN(aDate) && !isNaN(bDate)) return aDate - bDate;

    return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
  }

  private buildTree(rows: any[]): GridViewRow[] {
    const treeColumn = this.columns.find(column => column.treeview);

    if (!this.option.allowTree || !treeColumn) {
      return this.buildFlat(rows);
    }

    const byId = new Map<string, GridViewRow>();
    const nodes: GridViewRow[] = rows.map((data, index) => {
      const id = data[this.option.rowKey] ?? data.id ?? index;
      const parentId = treeColumn.parent ? treeColumn.parent(data) : data[this.option.parentKey];
      const node: GridViewRow = {
        id,
        data,
        level: 0,
        parentId,
        children: [],
        expanded: !this.collapsedIds.has(id),
        matched: true,
        hidden: false
      };
      byId.set(String(id), node);
      return node;
    });

    const roots: GridViewRow[] = [];
    nodes.forEach(node => {
      const parent = node.parentId === undefined || node.parentId === null
        ? undefined
        : byId.get(String(node.parentId));
      if (parent && parent !== node) {
        parent.children.push(node);
      } else {
        roots.push(node);
      }
    });

    const setLevels = (list: GridViewRow[], level: number): void => {
      list.forEach(node => {
        node.level = level;
        setLevels(node.children, level + 1);
      });
    };
    setLevels(roots, 0);

    return roots;
  }

  private buildFlat(rows: any[]): GridViewRow[] {
    return rows.map((data, index) => ({
      id: data[this.option.rowKey] ?? data.id ?? index,
      data,
      level: 0,
      children: [],
      expanded: true,
      matched: true,
      hidden: false
    }));
  }

  private applyFilters(): void {
    const query = this.globalFilter.trim().toLowerCase();
    const activeFilters = Object.entries(this.columnFilters).filter(([, value]) => value !== '');
    const hasFilter = query !== '' || activeFilters.length > 0;

    const mark = (node: GridViewRow): void => {
      let match = true;

      if (query !== '') match = this.matchesQuery(node.data, query);

      if (match) {
        for (const [key, value] of activeFilters) {
          const column = this.columns.find(item => item.key === key);
          const text = String(this.sortValue(node.data, column) ?? '').toLowerCase();
          if (!text.includes(value.toLowerCase())) {
            match = false;
            break;
          }
        }
      }

      node.matched = match;
      node.children.forEach(mark);
    };
    this.treeRows.forEach(mark);

    const keep = (node: GridViewRow): boolean => {
      const anyChild = node.children.map(keep).some(Boolean);
      node.hidden = !(node.matched || anyChild) && hasFilter;
      return !node.hidden;
    };
    this.treeRows.forEach(keep);
  }

  private paginate(): void {
    const visible = this.collectVisible(this.treeRows);
    const flat = visible.filter(node => node.level === 0 || !this.option.allowTree);

    if (this.groupKey) {
      const gk = this.groupKey;
      const groups = new Map<string, GridViewRow[]>();

      flat.forEach(node => {
        const key = String(node.data[gk] ?? '');
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key)!.push(...this.collectVisible([node]));
      });

      const all = [...groups.entries()].map(([key, rows]) => ({ key, rows }));
      const totalPages = Math.max(1, Math.ceil(all.length / this.pageState.pageSize));

      this.pageState.total = all.length;
      this.pageState.totalPages = totalPages;
      this.pageState.current = Math.min(Math.max(this.pageState.current, 1), totalPages);
      const start = (this.pageState.current - 1) * this.pageState.pageSize;
      this.pageGroups = all.slice(start, start + this.pageState.pageSize);
      this.pageRows = [];
      return;
    }

    const totalPages = Math.max(1, Math.ceil(flat.length / this.pageState.pageSize));
    this.pageState.total = flat.length;
    this.pageState.totalPages = totalPages;
    this.pageState.current = Math.min(Math.max(this.pageState.current, 1), totalPages);

    const start = (this.pageState.current - 1) * this.pageState.pageSize;
    const roots = flat.slice(start, start + this.pageState.pageSize);
    this.pageRows = roots.length > 0
      ? this.collectVisible(roots, true, []).filter(node => node.level === 0 || roots.some(root => this.isDescendant(root, node)))
      : [];

    if (roots.length > 0 && this.pageRows.length === 0) {
      this.pageRows = roots;
    }

    this.pageGroups = [];
  }

  private collectVisible(nodes: GridViewRow[], ancestorsVisible: boolean = true, out: GridViewRow[] = []): GridViewRow[] {
    nodes.forEach(node => {
      const visible = ancestorsVisible && !node.hidden;
      if (visible) out.push(node);
      this.collectVisible(node.children, visible && node.expanded, out);
    });
    return out;
  }

  private isDescendant(root: GridViewRow, node: GridViewRow): boolean {
    return root.children.some(child => child === node || this.isDescendant(child, node));
  }

  private collectIds(node: GridViewRow, visit: (id: string | number) => void): void {
    visit(node.id);
    node.children.forEach(child => this.collectIds(child, visit));
  }

  private findRow(id: string | number): GridViewRow | undefined {
    let found: GridViewRow | undefined;
    const walk = (nodes: GridViewRow[]): void => {
      nodes.forEach(node => {
        if (String(node.id) === String(id)) found = node;
        walk(node.children);
      });
    };
    walk(this.treeRows);
    return found;
  }

  private matchesQuery(data: any, query: string): boolean {
    return this.columns.some(column => {
      if (!column.visible) return false;
      const value = this.sortValue(data, column);
      return value != null && String(value).toLowerCase().includes(query);
    });
  }

  private cellValue(data: any, column: devinuxGridViewColumn): any {
    const raw = column.value ? column.value(data) : data[column.key];

    if (column.formatter) return column.formatter(raw, data, column);
    if (this.option.valueFormatterAll) return this.option.valueFormatterAll(raw, data, column);

    return raw;
  }

  private formatValue(value: any, column: devinuxGridViewColumn, row: any): string {
    if (value === null || value === undefined) return '';

    switch (column.type) {
      case 'html':
        return String(value);
      case 'icon':
        return `<i class="fa fa-${this.escapeHtml(String(column.icon || value))}" aria-hidden="true"></i>`;
      case 'image':
        return `<img class="devinux-gridview__image" src="${this.escapeHtml(String(value))}" alt="" loading="lazy">`;
      case 'avatar':
        return `<img class="devinux-gridview__avatar" src="${this.escapeHtml(String(value))}" alt="" loading="lazy">`;
      case 'progress': {
        const max = column.max > 0 ? column.max : 100;
        const percent = Math.max(0, Math.min(100, (Number(value) / max) * 100));
        return `<span class="devinux-gridview__progress" role="progressbar" aria-valuenow="${Math.round(percent)}" aria-valuemin="0" aria-valuemax="100"><span class="devinux-gridview__progress-bar" style="width:${percent.toFixed(1)}%"></span></span>`;
      }
      case 'rating': {
        const max = column.max > 0 ? column.max : 5;
        const score = Math.max(0, Math.min(max, Number(value) || 0));
        const stars = Array.from({ length: max }, (_, index) => {
          const filled = index < Math.round(score);
          return `<span class="devinux-gridview__star${filled ? ' devinux-gridview__star--on' : ''}" aria-hidden="true">★</span>`;
        }).join('');
        return `<span class="devinux-gridview__rating" role="img" aria-label="${score} / ${max}">${stars}</span>`;
      }
      case 'link': {
        const href = column.href ? column.href(row) : String(value);
        return `<a class="devinux-gridview__link" href="${this.escapeHtml(href)}">${this.escapeHtml(String(value))}</a>`;
      }
      case 'badge': {
        const variant = column.badges?.[String(value)] ?? '';
        const cls = variant ? ` devinux-gridview__badge--${this.escapeHtml(variant)}` : '';
        return `<span class="devinux-gridview__badge${cls}">${this.escapeHtml(String(value))}</span>`;
      }
      case 'boolean':
        return `<span class="devinux-gridview__boolean devinux-gridview__boolean--${value ? 'true' : 'false'}">${value ? '✓' : '✕'}</span>`;
      case 'date': {
        const date = new Date(value);
        return isNaN(date.getTime()) ? this.escapeHtml(String(value)) : this.escapeHtml(date.toLocaleDateString());
      }
      default:
        return this.escapeHtml(String(value));
    }
  }

  private columnTitle(column: devinuxGridViewColumn): string {
    if (typeof column.header === 'function') return column.header(column);
    return column.header ?? column.key;
  }

  private columnFooter(column: devinuxGridViewColumn): any {
    if (typeof column.footer === 'function') {
      return column.footer(this.sourceRows, column, this.sourceRows);
    }
    return column.footer ?? '';
  }

  private hasFooter(): boolean {
    return this.visibleColumns().some(column => column.footer !== undefined && column.footer !== '');
  }

  private isRemote(): boolean {
    return this.option.ajax || !!this.option.fetcher || this.option.url !== '';
  }

  private visibleColumns(): devinuxGridViewColumn[] {
    return this.columns.filter(column => column.visible);
  }

  private updateSelectionClasses(): void {
    const selected = new Set([...this.selectedIds].map(id => String(id)));

    this.tbodyElement?.querySelectorAll('.devinux-gridview__row').forEach(row => {
      const id = (row as HTMLElement).dataset.id ?? '';
      (row as HTMLElement).classList.toggle('devinux-gridview__row--selected', selected.has(id));
    });

    this.tbodyElement?.querySelectorAll('.devinux-gridview__cell--lead input[type="checkbox"]').forEach(input => {
      const id = (input as HTMLElement).closest('.devinux-gridview__row')?.getAttribute('data-id') ?? '';
      (input as HTMLInputElement).checked = selected.has(id);
    });
  }

  private renderTable(): void {
    this.renderHead();
    this.renderBody();
    this.renderFooter();
  }

  private renderHead(): void {
    if (!this.theadElement) return;

    this.theadElement.innerHTML = '';
    const columns = this.visibleColumns();
    const lead = (this.option.showCheckbox ? 1 : 0) + (this.option.showRowNumbers ? 1 : 0);
    const groups = new Map<string, { span: number }>();

    if (this.option.isColumnGrouping) {
      columns.forEach(column => {
        const name = column.group || '';
        if (!groups.has(name)) groups.set(name, { span: 0 });
        groups.get(name)!.span += 1;
      });
    }

    const hasGroupRow = this.option.isColumnGrouping && [...groups.keys()].some(key => key !== '');

    this.renderColGroup(lead);

    if (hasGroupRow) {
      this.theadElement.appendChild(this.buildGroupRow(groups, lead));
    }

    this.theadElement.appendChild(this.buildHeaderRow(columns, lead, !hasGroupRow));

    if (this.option.isFilterable) {
      this.theadElement.appendChild(this.buildFilterRow(lead));
    }
  }

  private renderColGroup(lead: number): void {
    if (!this.tableElement) return;

    this.tableElement.querySelector('colgroup')?.remove();

    const group = document.createElement('colgroup');

    for (let index = 0; index < lead; index += 1) {
      group.appendChild(this.buildCol(40));
    }

    this.visibleColumns().forEach(column => {
      group.appendChild(this.buildCol(column.fill ? undefined : column.width));
    });

    this.tableElement.insertBefore(group, this.tableElement.firstChild);
  }

  private buildCol(width?: string | number): HTMLTableColElement {
    const col = document.createElement('col');
    if (width !== undefined) col.style.width = typeof width === 'number' ? `${width}px` : width;
    return col;
  }

  private buildGroupRow(groups: Map<string, { span: number }>, lead: number): HTMLTableRowElement {
    const row = document.createElement('tr');
    row.className = 'devinux-gridview__group-row';
    this.appendLeadCell(row, lead, true);

    let pendingUnnamed = 0;
    const flushUnnamed = (): void => {
      if (pendingUnnamed === 0) return;
      const cell = document.createElement('th');
      cell.colSpan = pendingUnnamed;
      cell.className = 'devinux-gridview__header-cell devinux-gridview__header-cell--group';
      row.appendChild(cell);
      pendingUnnamed = 0;
    };

    [...groups.entries()].forEach(([name, info]) => {
      if (name === '') {
        pendingUnnamed += info.span;
        return;
      }
      flushUnnamed();
      const cell = document.createElement('th');
      cell.colSpan = info.span;
      cell.className = 'devinux-gridview__group-cell';
      cell.textContent = name;
      row.appendChild(cell);
    });
    flushUnnamed();

    return row;
  }

  private buildHeaderRow(columns: devinuxGridViewColumn[], lead: number, withSelectAll: boolean): HTMLTableRowElement {
    const row = document.createElement('tr');
    row.className = 'devinux-gridview__header-row';
    this.appendLeadCell(row, lead, withSelectAll);

    columns.forEach(column => {
      const cell = document.createElement('th');
      cell.className = 'devinux-gridview__header-cell';
      cell.dataset.key = column.key;
      if (column.className) cell.classList.add(column.className);
      this.applyColumnStyle(cell, column, 'header');
      cell.style.textAlign = column.align;

      if (this.option.isColumnReordering) {
        cell.draggable = true;
        cell.dataset.index = String(this.columns.indexOf(column));
        cell.addEventListener('dragstart', this.handleHeaderDragStart);
        cell.addEventListener('dragover', this.handleHeaderDragOver);
        cell.addEventListener('drop', this.handleHeaderDrop);
      }

      const inner = document.createElement('div');
      inner.className = 'devinux-gridview__header-inner';
      inner.classList.toggle('devinux-gridview__header-inner--end', column.align === 'right');

      const label = document.createElement('span');
      label.className = 'devinux-gridview__header-label';
      label.textContent = this.columnTitle(column);
      inner.appendChild(label);

      if (column.sortable && this.option.isSortable) {
        const active = this.sortKey === column.key;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'devinux-gridview__sort';
        button.classList.toggle('devinux-gridview__sort--active', active);
        if (active) button.classList.add(`devinux-gridview__sort--${this.sortDir}`);
        button.setAttribute('aria-label', active && this.sortDir === 'asc' ? this.option.sortDescLabel : this.option.sortAscLabel);
        button.innerHTML = '<span class="devinux-gridview__sort-icon" aria-hidden="true"></span>';
        button.addEventListener('click', () => this.nextSort(column.key));
        inner.appendChild(button);
      }

      cell.appendChild(inner);
      row.appendChild(cell);
    });

    return row;
  }

  private buildFilterRow(lead: number): HTMLTableRowElement {
    const row = document.createElement('tr');
    row.className = 'devinux-gridview__filter-row';
    this.appendLeadCell(row, lead, false);

    this.visibleColumns().forEach(column => {
      const cell = document.createElement('th');
      cell.className = 'devinux-gridview__filter-cell';
      cell.dataset.key = column.key;

      if (column.filterable) {
        const input = document.createElement('input');
        input.type = 'search';
        input.className = 'devinux-gridview__column-filter-input';
        input.value = this.columnFilters[column.key] ?? '';
        input.placeholder = column.filterPlaceholder || column.key;
        input.setAttribute('aria-label', `${this.columnTitle(column)} filter`);
        input.addEventListener('input', () => this.handleColumnFilterInput(column.key, input.value));
        cell.appendChild(input);
      }
      row.appendChild(cell);
    });

    return row;
  }

  private appendLeadCell(row: HTMLTableRowElement, lead: number, withSelectAll: boolean): void {
    if (lead <= 0) return;

    const cell = document.createElement('th');
    cell.className = 'devinux-gridview__header-cell devinux-gridview__header-cell--lead';
    cell.colSpan = lead;

    if (withSelectAll && this.option.showCheckbox) {
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.className = 'devinux-gridview__select-all';
      box.setAttribute('aria-label', 'Select all rows');
      box.addEventListener('change', () => {
        if (box.checked) {
          this.pageRows.forEach(node => this.selectedIds.add(node.id));
          this.pageGroups.forEach(group => group.rows.forEach(node => this.selectedIds.add(node.id)));
        } else {
          this.selectedIds.clear();
        }
        this.updateSelectionClasses();
      });
      cell.appendChild(box);
    }
    row.appendChild(cell);
  }

  private renderBody(): void {
    if (!this.tbodyElement) return;

    this.tbodyElement.innerHTML = '';
    const grouped = this.pageGroups.length > 0;

    if (this.pageRows.length === 0 && !grouped) {
      this.emptyElement!.hidden = false;
      this.emptyElement!.textContent = this.globalFilter || Object.keys(this.columnFilters).length > 0
        ? this.option.noMatchText
        : this.option.emptyText;
      return;
    }

    this.emptyElement!.hidden = true;
    const offset = (this.pageState.current - 1) * this.pageState.pageSize;

    if (grouped) {
      this.pageGroups.forEach(group => {
        this.tbodyElement!.appendChild(this.renderGroupRow(group));
        group.rows.forEach((node, index) => {
          this.tbodyElement!.appendChild(this.renderRow(node, offset + index));
        });
      });
      return;
    }

    this.pageRows.forEach((node, index) => {
      this.tbodyElement!.appendChild(this.renderRow(node, offset + index));
    });
  }

  private renderGroupRow(group: { key: string; rows: GridViewRow[] } | string): HTMLTableRowElement {
    const row = document.createElement('tr');
    row.className = 'devinux-gridview__group-data-row';

    const cell = document.createElement('td');
    cell.className = 'devinux-gridview__group-data-cell';
    cell.colSpan = Math.max(1, this.visibleColumns().length + (this.option.showCheckbox ? 1 : 0) + (this.option.showRowNumbers ? 1 : 0));
    cell.textContent = typeof group === 'string' ? group : group.key;
    row.appendChild(cell);
    return row;
  }

  private renderRow(node: GridViewRow, index: number): HTMLTableRowElement {
    const row = document.createElement('tr');
    row.className = 'devinux-gridview__row';
    row.dataset.id = String(node.id);
    row.dataset.index = String(index);
    row.classList.toggle('devinux-gridview__row--child', node.level > 0);
    row.classList.toggle('devinux-gridview__row--selected', this.selectedIds.has(node.id));

    if (this.option.showCheckbox) {
      const cell = document.createElement('td');
      cell.className = 'devinux-gridview__cell devinux-gridview__cell--lead';
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.checked = this.selectedIds.has(node.id);
      box.setAttribute('aria-label', 'Select row');
      box.addEventListener('change', () => this.selectRow(node.id, box.checked));
      cell.appendChild(box);
      row.appendChild(cell);
    }

    if (this.option.showRowNumbers) {
      const cell = document.createElement('td');
      cell.className = 'devinux-gridview__cell devinux-gridview__cell--lead';
      cell.textContent = String(index + 1);
      row.appendChild(cell);
    }

    this.visibleColumns().forEach(column => {
      const cell = document.createElement('td');
      cell.className = 'devinux-gridview__cell';
      cell.dataset.key = column.key;
      if (column.className) cell.classList.add(column.className);
      this.applyColumnStyle(cell, column);
      cell.style.textAlign = column.align;

      const value = this.cellValue(node.data, column);
      const content = document.createElement('div');
      content.className = 'devinux-gridview__cell-content';

      if (column.treeview) {
        content.style.paddingInlineStart = `${node.level * 18}px`;

        if (node.children.length > 0) {
          const toggle = document.createElement('button');
          toggle.type = 'button';
          toggle.className = 'devinux-gridview__tree';
          toggle.classList.toggle('devinux-gridview__tree--open', node.expanded);
          toggle.setAttribute('aria-label', node.expanded ? this.option.collapseText : this.option.expandText);
          toggle.innerHTML = '<span class="devinux-gridview__tree-icon" aria-hidden="true"></span>';
          toggle.addEventListener('click', event => {
            event.stopPropagation();
            this.handleTreeToggle(node);
          });
          content.appendChild(toggle);
        } else {
          const spacer = document.createElement('span');
          spacer.className = 'devinux-gridview__tree-spacer';
          content.appendChild(spacer);
        }
      }

      const text = document.createElement('span');
      text.className = 'devinux-gridview__cell-value';
      text.innerHTML = this.formatValue(value, column, node.data);
      content.appendChild(text);

      cell.appendChild(content);
      this.option.onCellRender?.(value, node.data, column, cell);
      row.appendChild(cell);
    });

    row.addEventListener('click', event => this.handleRowClick(node, index, event));
    row.addEventListener('dblclick', event => this.handleRowDoubleClick(node, index, event));
    return row;
  }

  private renderFooter(): void {
    if (!this.tfootElement || !this.option.isFooter) return;

    this.tfootElement.innerHTML = '';

    if (!this.hasFooter()) return;

    const row = document.createElement('tr');
    row.className = 'devinux-gridview__footer-row';
    this.appendLeadCell(row, (this.option.showCheckbox ? 1 : 0) + (this.option.showRowNumbers ? 1 : 0), false);

    this.visibleColumns().forEach(column => {
      const cell = document.createElement('td');
      cell.className = 'devinux-gridview__cell devinux-gridview__cell--footer';
      cell.dataset.key = column.key;
      cell.style.textAlign = column.align;

      const value = this.columnFooter(column);
      if (value !== null && value !== undefined && value !== '') {
        const text = document.createElement('span');
        text.className = 'devinux-gridview__footer-value';
        text.textContent = typeof value === 'object' ? JSON.stringify(value) : String(value);
        cell.appendChild(text);
      }
      row.appendChild(cell);
    });
    this.tfootElement.appendChild(row);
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
    nav.className = 'devinux-gridview__pager-nav';

    const buildButton = (label: string, page: number, disabled: boolean, modifier: string): HTMLButtonElement => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `devinux-gridview__page-btn devinux-gridview__page-btn--${modifier}`;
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
        dots.className = 'devinux-gridview__page-dots';
        dots.textContent = '…';
        nav.appendChild(dots);
        return;
      }

      const button = buildButton(String(page), page, false, 'num');
      if (page === current) {
        button.classList.add('devinux-gridview__page-btn--active');
        button.setAttribute('aria-current', 'page');
      }
      nav.appendChild(button);
    });

    nav.appendChild(buildButton(this.option.nextText, current + 1, current === totalPages, 'next'));
    nav.appendChild(buildButton(this.option.lastText, totalPages, current === totalPages, 'last'));

    const info = document.createElement('span');
    info.className = 'devinux-gridview__pager-info';
    info.textContent = `${this.option.pageLabel} ${current} ${this.option.ofLabel} ${totalPages} · ${total} ${this.option.itemsLabel}`;

    const sizes = document.createElement('select');
    sizes.className = 'devinux-gridview__page-size';
    sizes.setAttribute('aria-label', 'Rows per page');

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
    side.className = 'devinux-gridview__pager-side';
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

  private applyColumnStyle(cell: HTMLElement, column: devinuxGridViewColumn, kind: 'cell' | 'header' = 'cell'): void {
    if (column.fixed !== 'none') {
      cell.classList.add(`devinux-gridview__${kind === 'header' ? 'header-cell' : 'cell'}--fixed-${column.fixed}`);
    }
    if (column.fill) cell.classList.add(`devinux-gridview__${kind === 'header' ? 'header-cell' : 'cell'}--fill`);
    if (column.width !== undefined) cell.style.width = typeof column.width === 'number' ? `${column.width}px` : column.width;
    if (column.minWidth !== undefined) cell.style.minWidth = typeof column.minWidth === 'number' ? `${column.minWidth}px` : column.minWidth;
    if (column.maxWidth !== undefined) cell.style.maxWidth = typeof column.maxWidth === 'number' ? `${column.maxWidth}px` : column.maxWidth;
    this.applyStyles(cell, column.style);
  }

  private nextSort(key: string): void {
    if (this.sortKey !== key) {
      this.setSort(key, 'asc');
      return;
    }
    if (this.sortDir === 'asc') {
      this.setSort(key, 'desc');
      return;
    }
    this.setSort(key, null);
  }

  private requestRows(): void {
    if (!this.isRemote()) return;

    this.abortController?.abort();
    const controller = new AbortController();
    this.abortController = controller;
    this.requestToken += 1;
    const token = this.requestToken;

    this.setLoading(true);
    const start = Date.now();

    const context: GridViewFetchContext = {
      page: this.pageState.current,
      pageSize: this.pageState.pageSize,
      query: this.globalFilter,
      columnFilters: { ...this.columnFilters },
      sortKey: this.sortKey,
      sortDir: this.sortDir,
      groupKey: this.groupKey,
      signal: controller.signal
    };

    const run = async (): Promise<void> => {
      try {
        let payload: unknown;

        if (this.option.fetcher) {
          payload = await this.option.fetcher(context);
        } else {
          const params = new URLSearchParams();
          params.set('page', String(context.page));
          params.set('pageSize', String(context.pageSize));
          if (context.query) params.set('q', context.query);
          if (context.sortKey) params.set('sort', context.sortKey);
          if (context.sortDir) params.set('direction', context.sortDir);
          Object.entries(this.option.params).forEach(([key, value]) => params.set(key, String(value)));
          Object.entries(context.columnFilters).forEach(([key, value]) => params.set(`filter[${key}]`, value));

          const url = this.option.method === 'GET' ? `${this.option.url}?${params.toString()}` : this.option.url;
          const init: RequestInit = {
            method: this.option.method,
            headers: this.option.headers,
            credentials: this.option.credentials,
            signal: controller.signal
          };

          if (this.option.method === 'POST') {
            init.body = params.toString();
          }

          const response = await fetch(url, init);
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          payload = await response.json();
        }

        const mapped = (this.option.responseMapper ? this.option.responseMapper(payload) : payload) as any;
        const rows: any[] = Array.isArray(mapped) ? mapped : (mapped?.rows ?? []);
        const total: number = Array.isArray(mapped) ? rows.length : (mapped?.total ?? rows.length);

        if (token !== this.requestToken) return;

        this.option.rows = rows;
        this.pageState.total = total;
        this.pageState.totalPages = Math.max(1, Math.ceil(total / this.pageState.pageSize));
        this.rebuild();
        this.refresh();

        const ms = Date.now() - start;
        this.log(`Loaded ${rows.length} rows in ${ms}ms`);
        this.option.onLoad?.(this.buildLoadMeta(ms));
      } catch (error) {
        if (token !== this.requestToken) return;
        if ((error as Error)?.name === 'AbortError') return;

        this.writeLog('error', `Load failed: ${error}`);
        this.option.onError?.(error);

        if (this.emptyElement) {
          this.emptyElement.hidden = false;
          this.emptyElement.textContent = this.option.errorText;
        }
      } finally {
        if (token === this.requestToken) this.setLoading(false);
      }
    };

    void run();
  }

  private pushLog(message: string): void {
    this.logs.push(`[${new Date().toISOString().slice(11, 19)}] ${message}`);
  }

  private writeLog(level: 'debug' | 'info' | 'warn' | 'error', message: string, data?: unknown): void {
    this.pushLog(message);
    this.option.logger?.(level, message, data);
  }

  private buildLoadMeta(durationMs: number): GridViewLoadMeta {
    return {
      page: this.pageState.current,
      pageSize: this.pageState.pageSize,
      total: this.pageState.total,
      totalPages: this.pageState.totalPages,
      query: this.globalFilter,
      columnFilters: { ...this.columnFilters },
      sortKey: this.sortKey,
      sortDir: this.sortDir,
      groupKey: this.groupKey,
      duration: durationMs
    };
  }

  private handleGlobalFilter = (event: Event): void => {
    const value = (event.target as HTMLInputElement).value;

    if (this.debounceTimer) clearTimeout(this.debounceTimer);

    this.debounceTimer = setTimeout(() => {
      this.globalFilter = value;
      this.pageState.current = 1;

      if (this.isRemote()) {
        this.reload();
      } else {
        this.rebuild();
        this.refresh();
      }

      this.trigger('filter', { filters: this.columnFilters, query: value });
      this.option.onFilter?.(this.columnFilters, this.buildLoadMeta(0));
    }, this.option.debounce);
  };

  private handleColumnFilterInput(key: string, value: string): void {
    const existing = this.columnFilterTimers.get(key);
    if (existing) clearTimeout(existing);

    this.columnFilterTimers.set(key, setTimeout(() => {
      this.setColumnFilter(key, value);
    }, this.option.debounce));
  }

  private handleHeaderDragStart = (event: DragEvent): void => {
    const cell = event.currentTarget as HTMLElement;
    event.dataTransfer?.setData('text/plain', cell.dataset.index ?? '');
    if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
  };

  private handleHeaderDragOver = (event: DragEvent): void => {
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
  };

  private handleHeaderDrop = (event: DragEvent): void => {
    event.preventDefault();
    const toIndex = parseInt((event.currentTarget as HTMLElement).dataset.index ?? '', 10);
    const fromIndex = parseInt(event.dataTransfer?.getData('text/plain') ?? '', 10);

    if (isNaN(fromIndex) || isNaN(toIndex) || fromIndex === toIndex) return;

    const columns = [...this.option.columns];
    const [moved] = columns.splice(fromIndex, 1);
    columns.splice(toIndex, 0, moved);
    this.option.columns = columns;
    this.columns = columns.map(column => new devinuxGridViewColumn(column));

    this.option.onColumnReorder?.(fromIndex, toIndex, columns);
    this.trigger('columnreorder', { from: fromIndex, to: toIndex });
    this.rebuild();
    this.refresh();
  };

  private handleRowClick(node: GridViewRow, index: number, event: MouseEvent): void {
    const target = event.target as HTMLElement | null;

    if (target?.closest('button, a, input, select, textarea')) {
      return;
    }

    this.selectRow(node.id, !this.selectedIds.has(node.id) || !this.option.isMultiSelect);
    this.option.onRowClick?.(node.data, index, event);
  }

  private handleRowDoubleClick(node: GridViewRow, index: number, event: MouseEvent): void {
    this.option.onRowDoubleClick?.(node.data, index, event);
  }

  private handleTreeToggle(node: GridViewRow): void {
    if (this.collapsedIds.has(node.id)) {
      this.collapsedIds.delete(node.id);
    } else {
      this.collapsedIds.add(node.id);
    }

    this.rebuild();
    this.refresh();
    this.option.onTreeToggle?.(node.data, !this.collapsedIds.has(node.id), this.buildLoadMeta(0));
  }
}



