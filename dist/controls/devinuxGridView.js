// Devinux UI Toolkit - GridView Component
import { devinux, d } from '../base/devinux.js';
// ============================================================================
// Column class
// ============================================================================
export class devinuxGridViewColumn {
    key = '';
    header;
    footer;
    group;
    type = 'string';
    value;
    formatter;
    parent;
    href;
    badges;
    sortable = true;
    filterable = true;
    filterPlaceholder = '';
    treeview = false;
    fixed = 'none';
    fill = false;
    width;
    minWidth;
    maxWidth;
    align = 'left';
    icon = '';
    max = 100;
    className = '';
    style = {};
    visible = true;
    constructor(partial) {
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
    columns = [];
    rows = [];
    rowKey = 'id';
    parentKey = 'parentId';
    valueFormatterAll;
    // Appearance
    position = 'relative';
    isHeader = true;
    isFooter = true;
    showCheckbox = false;
    showRowNumbers = false;
    striped = true;
    hover = true;
    compact = false;
    radius = 8;
    rtl = false;
    dir = 'auto';
    className = '';
    style = {};
    ariaLabel = 'Data grid';
    // Behaviour
    isSortable = true;
    isFilterable = true;
    isPaginational = true;
    isColumnGrouping = true;
    isColumnReordering = false;
    isMultiSelect = false;
    allowTree = false;
    groupKey = '';
    pageSize = 20;
    pageSizeOptions = [10, 20, 50, 100];
    emptyText = 'No records';
    loadingText = 'Loading...';
    noMatchText = 'No matching records';
    errorText = 'Could not load the data';
    // AJAX
    ajax = false;
    url = '';
    method = 'GET';
    fetcher = null;
    headers = {};
    params = {};
    credentials = 'same-origin';
    responseMapper;
    debounce = 250;
    // Texts
    firstText = 'First';
    prevText = 'Prev';
    nextText = 'Next';
    lastText = 'Last';
    pageLabel = 'Page';
    ofLabel = 'of';
    itemsLabel = 'items';
    filterPlaceholder = 'Search...';
    sortAscLabel = 'Sort ascending';
    sortDescLabel = 'Sort descending';
    expandText = 'Expand';
    collapseText = 'Collapse';
    // Logger
    logger;
    // Events
    onRowClick;
    onRowDoubleClick;
    onRowSelect;
    onSort;
    onFilter;
    onPageChange;
    onGroupChange;
    onTreeToggle;
    onColumnReorder;
    onCellRender;
    onLoad;
    onError;
}
export class devinuxGridView extends devinux {
    // Options
    option = new devinuxGridViewOption();
    // Elements
    rootElement = null;
    wrapElement = null;
    tableElement = null;
    theadElement = null;
    tbodyElement = null;
    tfootElement = null;
    toolbarElement = null;
    pagerElement = null;
    loaderElement = null;
    emptyElement = null;
    filterInputElement = null;
    // State
    columns = [];
    sourceRows = [];
    treeRows = [];
    pageRows = [];
    pageGroups = [];
    pageState = { current: 1, pageSize: 20, total: 0, totalPages: 0 };
    sortKey = null;
    sortDir = null;
    globalFilter = '';
    columnFilters = {};
    groupKey = null;
    collapsedIds = new Set();
    selectedIds = new Set();
    loading = false;
    abortController = null;
    requestToken = 0;
    debounceTimer = null;
    columnFilterTimers = new Map();
    logs = [];
    // Constructor
    constructor(option) {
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
    setColumns(columns) {
        this.option.columns = columns;
        this.columns = columns.map(column => new devinuxGridViewColumn(column));
        this.rebuild();
        this.refresh();
        return this;
    }
    getColumns() {
        return [...this.option.columns];
    }
    setColumn(key, partial) {
        const index = this.option.columns.findIndex(column => column.key === key);
        if (index < 0)
            return this;
        this.option.columns[index] = { ...this.option.columns[index], ...partial };
        return this.setColumns(this.option.columns);
    }
    getColumn(key) {
        return this.option.columns.find(column => column.key === key);
    }
    setRows(rows) {
        this.option.rows = rows;
        this.rebuild();
        this.refresh();
        return this;
    }
    getRows() {
        return this.option.rows;
    }
    addRow(row) {
        this.option.rows.push(row);
        this.rebuild();
        this.refresh();
        return this;
    }
    removeRow(id) {
        this.option.rows = this.option.rows.filter(row => String(row[this.option.rowKey]) !== String(id));
        this.rebuild();
        this.refresh();
        return this;
    }
    setPage(page) {
        const target = Math.max(1, Math.min(page, this.pageState.totalPages || 1));
        if (target === this.pageState.current)
            return this;
        this.pageState.current = target;
        if (this.isRemote()) {
            this.reload();
        }
        else {
            this.refresh();
        }
        this.trigger('pagechange', { page: this.pageState.current, pageSize: this.pageState.pageSize });
        this.option.onPageChange?.(this.pageState.current, this.pageState.pageSize, this.buildLoadMeta(0));
        return this;
    }
    getPage() {
        return this.pageState.current;
    }
    setPageSize(pageSize) {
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
    getPageSize() {
        return this.pageState.pageSize;
    }
    setSort(key, direction = null) {
        this.sortKey = key;
        this.sortDir = direction;
        if (this.isRemote()) {
            this.pageState.current = 1;
            this.reload();
        }
        else {
            this.rebuild();
            this.refresh();
        }
        this.trigger('sort', { key, direction, meta: this.buildLoadMeta(0) });
        this.option.onSort?.(key, direction, this.buildLoadMeta(0));
        return this;
    }
    getSort() {
        return { key: this.sortKey, direction: this.sortDir };
    }
    setFilter(query) {
        this.globalFilter = query;
        if (this.filterInputElement) {
            this.filterInputElement.value = query;
        }
        if (this.isRemote()) {
            this.pageState.current = 1;
            this.reload();
        }
        else {
            this.rebuild();
            this.refresh();
        }
        this.trigger('filter', { filters: this.columnFilters, query });
        this.option.onFilter?.(this.columnFilters, this.buildLoadMeta(0));
        return this;
    }
    getFilter() {
        return this.globalFilter;
    }
    setColumnFilter(key, value) {
        if (value) {
            this.columnFilters[key] = value;
        }
        else {
            delete this.columnFilters[key];
        }
        if (this.isRemote()) {
            this.pageState.current = 1;
            this.reload();
        }
        else {
            this.rebuild();
            this.refresh();
        }
        this.trigger('filter', { filters: this.columnFilters, query: this.globalFilter });
        this.option.onFilter?.(this.columnFilters, this.buildLoadMeta(0));
        return this;
    }
    getColumnFilter(key) {
        return this.columnFilters[key] ?? '';
    }
    getColumnFilters() {
        return { ...this.columnFilters };
    }
    clearFilters() {
        this.columnFilters = {};
        return this.setFilter('');
    }
    setGroup(key) {
        this.groupKey = key;
        if (this.isRemote()) {
            this.pageState.current = 1;
            this.reload();
        }
        else {
            this.rebuild();
            this.refresh();
        }
        this.trigger('groupchange', { key });
        this.option.onGroupChange?.(key, this.buildLoadMeta(0));
        return this;
    }
    getGroup() {
        return this.groupKey;
    }
    setPosition(position) {
        this.option.position = position;
        this.refreshLayout();
        return this;
    }
    getPosition() {
        return this.option.position;
    }
    setRtl(rtl) {
        this.option.rtl = rtl;
        this.refreshRtl();
        return this;
    }
    getRtl() {
        return this.option.rtl;
    }
    setLoading(value) {
        this.loading = value;
        this.rootElement?.classList.toggle('devinux-gridview--loading', value);
        if (this.loaderElement) {
            this.loaderElement.textContent = this.option.loadingText;
            this.loaderElement.hidden = !value;
        }
        return this;
    }
    isLoading() {
        return this.loading;
    }
    setValueFormatterAll(formatter) {
        this.option.valueFormatterAll = formatter;
        this.refresh();
        return this;
    }
    getValueFormatterAll() {
        return this.option.valueFormatterAll;
    }
    setHeader(show) {
        if (this.option.isHeader === show)
            return this;
        this.option.isHeader = show;
        this.rebuildShell();
        return this;
    }
    setFooter(show) {
        if (this.option.isFooter === show)
            return this;
        this.option.isFooter = show;
        this.rebuildShell();
        return this;
    }
    setSortable(value) {
        this.option.isSortable = value;
        this.refresh();
        return this;
    }
    setFilterable(value) {
        if (this.option.isFilterable === value)
            return this;
        this.option.isFilterable = value;
        this.rebuildShell();
        return this;
    }
    setPaginational(value) {
        this.option.isPaginational = value;
        this.refresh();
        return this;
    }
    setColumnGrouping(value) {
        this.option.isColumnGrouping = value;
        this.refresh();
        return this;
    }
    setColumnReordering(value) {
        this.option.isColumnReordering = value;
        this.refresh();
        return this;
    }
    setAllowTree(value) {
        this.option.allowTree = value;
        this.rebuild();
        this.refresh();
        return this;
    }
    setAjax(value, url = '') {
        this.option.ajax = value;
        if (url) {
            this.option.url = url;
        }
        this.rebuildShell();
        return this;
    }
    getSelectedRowIds() {
        return [...this.selectedIds];
    }
    getActiveRowId() {
        const first = this.selectedIds.values().next();
        return first.done ? null : first.value;
    }
    getPageState() {
        return { ...this.pageState };
    }
    // Public Methods
    selectRow(id, selected = true) {
        const wasSelected = this.selectedIds.has(id);
        if (this.option.isMultiSelect) {
            if (selected) {
                this.selectedIds.add(id);
            }
            else {
                this.selectedIds.delete(id);
            }
        }
        else {
            this.selectedIds.clear();
            if (selected)
                this.selectedIds.add(id);
        }
        this.updateSelectionClasses();
        const changed = this.selectedIds.has(id);
        if (changed === wasSelected)
            return this;
        const row = this.findRow(id);
        this.option.onRowSelect?.(row?.data, changed);
        this.trigger('select', { id, selected: changed });
        return this;
    }
    clearSelection() {
        this.selectedIds.clear();
        this.updateSelectionClasses();
        return this;
    }
    expandAll() {
        this.collapsedIds.clear();
        this.rebuild();
        this.refresh();
        return this;
    }
    collapseAll() {
        this.treeRows.forEach(row => this.collectIds(row, (id) => this.collapsedIds.add(id)));
        this.rebuild();
        this.refresh();
        return this;
    }
    toggleRow(id) {
        if (this.collapsedIds.has(id)) {
            this.collapsedIds.delete(id);
        }
        else {
            this.collapsedIds.add(id);
        }
        this.rebuild();
        this.refresh();
        return this;
    }
    reload() {
        this.requestRows();
        return this;
    }
    refresh() {
        if (!this.rootElement)
            return;
        this.refreshLayout();
        this.renderTable();
        this.renderPager();
    }
    // Logger
    log(message) {
        this.pushLog(message);
        this.option.logger?.('debug', message);
    }
    getLogs() {
        return [...this.logs];
    }
    clearLogs() {
        this.logs = [];
    }
    destroy() {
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
    static create(option) {
        return new devinuxGridView(option);
    }
    static tree(option) {
        const columns = option?.columns ?? [];
        const hasTreeColumn = columns.some(column => column.treeview);
        return new devinuxGridView({
            ...option,
            allowTree: true,
            columns: hasTreeColumn ? columns : columns.map((column, index) => (index === 0 ? { ...column, treeview: true } : column))
        });
    }
    static ajax(url, option) {
        return new devinuxGridView({ ...option, ajax: true, url });
    }
    // Render
    render() {
        if (this.rootElement)
            return new d(this.rootElement);
        const rtl = this.option.rtl || this.option.dir === 'rtl';
        const root = document.createElement('div');
        root.id = this.id;
        root.className = 'devinux-gridview';
        root.dataset.type = this.classid;
        root.setAttribute('role', 'grid');
        root.setAttribute('aria-label', this.option.ariaLabel);
        if (rtl)
            root.dir = 'rtl';
        else if (this.option.dir === 'ltr')
            root.dir = 'ltr';
        if (this.option.className)
            root.classList.add(this.option.className);
        if (this.option.striped)
            root.classList.add('devinux-gridview--striped');
        if (!this.option.hover)
            root.classList.add('devinux-gridview--no-hover');
        if (this.option.compact)
            root.classList.add('devinux-gridview--compact');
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
    sample() {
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
    bindEvents() {
        if (!this.rootElement)
            return;
        if (this.option.isFilterable && this.filterInputElement) {
            this.filterInputElement.addEventListener('input', this.handleGlobalFilter);
        }
    }
    // Private Methods
    rebuildShell() {
        if (!this.rootElement)
            return;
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
    buildShell(root) {
        const wrap = document.createElement('div');
        wrap.className = 'devinux-gridview__wrap';
        root.appendChild(wrap);
        this.wrapElement = wrap;
        this.buildToolbar(wrap);
        this.buildTable(wrap);
        this.buildPager(wrap);
        this.buildStatus(wrap);
    }
    buildToolbar(container) {
        if (!this.option.isFilterable && !this.isRemote())
            return;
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
    buildTable(container) {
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
    buildPager(container) {
        const pager = document.createElement('div');
        pager.className = 'devinux-gridview__pager';
        container.appendChild(pager);
        this.pagerElement = pager;
    }
    buildStatus(container) {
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
    refreshLayout() {
        if (!this.rootElement)
            return;
        this.rootElement.classList.toggle('devinux-gridview--header', this.option.isHeader);
        this.rootElement.classList.toggle('devinux-gridview--footer', this.option.isFooter && this.hasFooter());
        this.rootElement.classList.toggle('devinux-gridview--position-absolute', this.option.position === 'absolute');
        if (this.tableElement) {
            this.tableElement.classList.toggle('devinux-gridview__table--no-header', !this.option.isHeader);
            this.tableElement.classList.toggle('devinux-gridview__table--no-footer', !this.option.isFooter || !this.hasFooter());
            this.applyTableWidth();
        }
    }
    applyTableWidth() {
        if (!this.tableElement)
            return;
        const lead = (this.option.showCheckbox ? 40 : 0) + (this.option.showRowNumbers ? 40 : 0);
        const declared = this.visibleColumns().reduce((sum, column) => sum + this.columnWidth(column), 0);
        if (declared > 0) {
            this.tableElement.style.minWidth = `${declared + lead}px`;
        }
        else {
            this.tableElement.style.removeProperty('min-width');
        }
    }
    columnWidth(column) {
        if (column.width === undefined)
            return 0;
        if (typeof column.width === 'number')
            return column.width;
        const parsed = parseFloat(column.width);
        return isNaN(parsed) ? 0 : parsed;
    }
    refreshRtl() {
        if (!this.rootElement)
            return;
        const rtl = this.option.rtl || this.option.dir === 'rtl';
        this.rootElement.dir = rtl ? 'rtl' : 'ltr';
        this.rootElement.classList.toggle('devinux-gridview--rtl', rtl);
    }
    rebuild() {
        this.sourceRows = this.option.rows;
        this.treeRows = this.buildTree(this.sortRows(this.option.rows));
        if (this.isRemote()) {
            this.buildRemotePage();
            return;
        }
        this.applyFilters();
        this.paginate();
    }
    buildRemotePage() {
        const visible = this.collectVisible(this.treeRows);
        this.pageGroups = [];
        this.pageRows = visible;
        if (!this.groupKey)
            return;
        const gk = this.groupKey;
        const groups = new Map();
        visible.filter(node => node.level === 0 || !this.option.allowTree).forEach(node => {
            const key = String(node.data[gk] ?? '');
            if (!groups.has(key))
                groups.set(key, []);
            groups.get(key).push(...this.collectVisible([node]));
        });
        this.pageGroups = [...groups.entries()].map(([key, rows]) => ({ key, rows }));
        this.pageRows = [];
    }
    sortRows(rows) {
        if (!this.sortKey || !this.sortDir)
            return rows;
        const column = this.columns.find(item => item.key === this.sortKey);
        if (!column)
            return rows;
        const factor = this.sortDir === 'asc' ? 1 : -1;
        return rows
            .map((row, index) => ({ row, index }))
            .sort((a, b) => {
            const compared = this.compareValues(this.sortValue(a.row, column), this.sortValue(b.row, column));
            return compared !== 0 ? compared * factor : a.index - b.index;
        })
            .map(item => item.row);
    }
    sortValue(row, column) {
        if (!column)
            return undefined;
        return column.value ? column.value(row) : row[column.key];
    }
    compareValues(a, b) {
        const aEmpty = a === null || a === undefined || a === '';
        const bEmpty = b === null || b === undefined || b === '';
        if (aEmpty && bEmpty)
            return 0;
        if (aEmpty)
            return 1;
        if (bEmpty)
            return -1;
        if (typeof a === 'number' && typeof b === 'number')
            return a - b;
        const aDate = a instanceof Date ? a.getTime() : NaN;
        const bDate = b instanceof Date ? b.getTime() : NaN;
        if (!isNaN(aDate) && !isNaN(bDate))
            return aDate - bDate;
        return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
    }
    buildTree(rows) {
        const treeColumn = this.columns.find(column => column.treeview);
        if (!this.option.allowTree || !treeColumn) {
            return this.buildFlat(rows);
        }
        const byId = new Map();
        const nodes = rows.map((data, index) => {
            const id = data[this.option.rowKey] ?? data.id ?? index;
            const parentId = treeColumn.parent ? treeColumn.parent(data) : data[this.option.parentKey];
            const node = {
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
        const roots = [];
        nodes.forEach(node => {
            const parent = node.parentId === undefined || node.parentId === null
                ? undefined
                : byId.get(String(node.parentId));
            if (parent && parent !== node) {
                parent.children.push(node);
            }
            else {
                roots.push(node);
            }
        });
        const setLevels = (list, level) => {
            list.forEach(node => {
                node.level = level;
                setLevels(node.children, level + 1);
            });
        };
        setLevels(roots, 0);
        return roots;
    }
    buildFlat(rows) {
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
    applyFilters() {
        const query = this.globalFilter.trim().toLowerCase();
        const activeFilters = Object.entries(this.columnFilters).filter(([, value]) => value !== '');
        const hasFilter = query !== '' || activeFilters.length > 0;
        const mark = (node) => {
            let match = true;
            if (query !== '')
                match = this.matchesQuery(node.data, query);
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
        const keep = (node) => {
            const anyChild = node.children.map(keep).some(Boolean);
            node.hidden = !(node.matched || anyChild) && hasFilter;
            return !node.hidden;
        };
        this.treeRows.forEach(keep);
    }
    paginate() {
        const visible = this.collectVisible(this.treeRows);
        const flat = visible.filter(node => node.level === 0 || !this.option.allowTree);
        if (this.groupKey) {
            const gk = this.groupKey;
            const groups = new Map();
            flat.forEach(node => {
                const key = String(node.data[gk] ?? '');
                if (!groups.has(key))
                    groups.set(key, []);
                groups.get(key).push(...this.collectVisible([node]));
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
    collectVisible(nodes, ancestorsVisible = true, out = []) {
        nodes.forEach(node => {
            const visible = ancestorsVisible && !node.hidden;
            if (visible)
                out.push(node);
            this.collectVisible(node.children, visible && node.expanded, out);
        });
        return out;
    }
    isDescendant(root, node) {
        return root.children.some(child => child === node || this.isDescendant(child, node));
    }
    collectIds(node, visit) {
        visit(node.id);
        node.children.forEach(child => this.collectIds(child, visit));
    }
    findRow(id) {
        let found;
        const walk = (nodes) => {
            nodes.forEach(node => {
                if (String(node.id) === String(id))
                    found = node;
                walk(node.children);
            });
        };
        walk(this.treeRows);
        return found;
    }
    matchesQuery(data, query) {
        return this.columns.some(column => {
            if (!column.visible)
                return false;
            const value = this.sortValue(data, column);
            return value != null && String(value).toLowerCase().includes(query);
        });
    }
    cellValue(data, column) {
        const raw = column.value ? column.value(data) : data[column.key];
        if (column.formatter)
            return column.formatter(raw, data, column);
        if (this.option.valueFormatterAll)
            return this.option.valueFormatterAll(raw, data, column);
        return raw;
    }
    formatValue(value, column, row) {
        if (value === null || value === undefined)
            return '';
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
    columnTitle(column) {
        if (typeof column.header === 'function')
            return column.header(column);
        return column.header ?? column.key;
    }
    columnFooter(column) {
        if (typeof column.footer === 'function') {
            return column.footer(this.sourceRows, column, this.sourceRows);
        }
        return column.footer ?? '';
    }
    hasFooter() {
        return this.visibleColumns().some(column => column.footer !== undefined && column.footer !== '');
    }
    isRemote() {
        return this.option.ajax || !!this.option.fetcher || this.option.url !== '';
    }
    visibleColumns() {
        return this.columns.filter(column => column.visible);
    }
    updateSelectionClasses() {
        const selected = new Set([...this.selectedIds].map(id => String(id)));
        this.tbodyElement?.querySelectorAll('.devinux-gridview__row').forEach(row => {
            const id = row.dataset.id ?? '';
            row.classList.toggle('devinux-gridview__row--selected', selected.has(id));
        });
        this.tbodyElement?.querySelectorAll('.devinux-gridview__cell--lead input[type="checkbox"]').forEach(input => {
            const id = input.closest('.devinux-gridview__row')?.getAttribute('data-id') ?? '';
            input.checked = selected.has(id);
        });
    }
    renderTable() {
        this.renderHead();
        this.renderBody();
        this.renderFooter();
    }
    renderHead() {
        if (!this.theadElement)
            return;
        this.theadElement.innerHTML = '';
        const columns = this.visibleColumns();
        const lead = (this.option.showCheckbox ? 1 : 0) + (this.option.showRowNumbers ? 1 : 0);
        const groups = new Map();
        if (this.option.isColumnGrouping) {
            columns.forEach(column => {
                const name = column.group || '';
                if (!groups.has(name))
                    groups.set(name, { span: 0 });
                groups.get(name).span += 1;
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
    renderColGroup(lead) {
        if (!this.tableElement)
            return;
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
    buildCol(width) {
        const col = document.createElement('col');
        if (width !== undefined)
            col.style.width = typeof width === 'number' ? `${width}px` : width;
        return col;
    }
    buildGroupRow(groups, lead) {
        const row = document.createElement('tr');
        row.className = 'devinux-gridview__group-row';
        this.appendLeadCell(row, lead, true);
        let pendingUnnamed = 0;
        const flushUnnamed = () => {
            if (pendingUnnamed === 0)
                return;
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
    buildHeaderRow(columns, lead, withSelectAll) {
        const row = document.createElement('tr');
        row.className = 'devinux-gridview__header-row';
        this.appendLeadCell(row, lead, withSelectAll);
        columns.forEach(column => {
            const cell = document.createElement('th');
            cell.className = 'devinux-gridview__header-cell';
            cell.dataset.key = column.key;
            if (column.className)
                cell.classList.add(column.className);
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
                if (active)
                    button.classList.add(`devinux-gridview__sort--${this.sortDir}`);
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
    buildFilterRow(lead) {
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
    appendLeadCell(row, lead, withSelectAll) {
        if (lead <= 0)
            return;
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
                }
                else {
                    this.selectedIds.clear();
                }
                this.updateSelectionClasses();
            });
            cell.appendChild(box);
        }
        row.appendChild(cell);
    }
    renderBody() {
        if (!this.tbodyElement)
            return;
        this.tbodyElement.innerHTML = '';
        const grouped = this.pageGroups.length > 0;
        if (this.pageRows.length === 0 && !grouped) {
            this.emptyElement.hidden = false;
            this.emptyElement.textContent = this.globalFilter || Object.keys(this.columnFilters).length > 0
                ? this.option.noMatchText
                : this.option.emptyText;
            return;
        }
        this.emptyElement.hidden = true;
        const offset = (this.pageState.current - 1) * this.pageState.pageSize;
        if (grouped) {
            this.pageGroups.forEach(group => {
                this.tbodyElement.appendChild(this.renderGroupRow(group));
                group.rows.forEach((node, index) => {
                    this.tbodyElement.appendChild(this.renderRow(node, offset + index));
                });
            });
            return;
        }
        this.pageRows.forEach((node, index) => {
            this.tbodyElement.appendChild(this.renderRow(node, offset + index));
        });
    }
    renderGroupRow(group) {
        const row = document.createElement('tr');
        row.className = 'devinux-gridview__group-data-row';
        const cell = document.createElement('td');
        cell.className = 'devinux-gridview__group-data-cell';
        cell.colSpan = Math.max(1, this.visibleColumns().length + (this.option.showCheckbox ? 1 : 0) + (this.option.showRowNumbers ? 1 : 0));
        cell.textContent = typeof group === 'string' ? group : group.key;
        row.appendChild(cell);
        return row;
    }
    renderRow(node, index) {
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
            if (column.className)
                cell.classList.add(column.className);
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
                }
                else {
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
    renderFooter() {
        if (!this.tfootElement || !this.option.isFooter)
            return;
        this.tfootElement.innerHTML = '';
        if (!this.hasFooter())
            return;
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
        nav.className = 'devinux-gridview__pager-nav';
        const buildButton = (label, page, disabled, modifier) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = `devinux-gridview__page-btn devinux-gridview__page-btn--${modifier}`;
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
    applyColumnStyle(cell, column, kind = 'cell') {
        if (column.fixed !== 'none') {
            cell.classList.add(`devinux-gridview__${kind === 'header' ? 'header-cell' : 'cell'}--fixed-${column.fixed}`);
        }
        if (column.fill)
            cell.classList.add(`devinux-gridview__${kind === 'header' ? 'header-cell' : 'cell'}--fill`);
        if (column.width !== undefined)
            cell.style.width = typeof column.width === 'number' ? `${column.width}px` : column.width;
        if (column.minWidth !== undefined)
            cell.style.minWidth = typeof column.minWidth === 'number' ? `${column.minWidth}px` : column.minWidth;
        if (column.maxWidth !== undefined)
            cell.style.maxWidth = typeof column.maxWidth === 'number' ? `${column.maxWidth}px` : column.maxWidth;
        this.applyStyles(cell, column.style);
    }
    nextSort(key) {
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
    requestRows() {
        if (!this.isRemote())
            return;
        this.abortController?.abort();
        const controller = new AbortController();
        this.abortController = controller;
        this.requestToken += 1;
        const token = this.requestToken;
        this.setLoading(true);
        const start = Date.now();
        const context = {
            page: this.pageState.current,
            pageSize: this.pageState.pageSize,
            query: this.globalFilter,
            columnFilters: { ...this.columnFilters },
            sortKey: this.sortKey,
            sortDir: this.sortDir,
            groupKey: this.groupKey,
            signal: controller.signal
        };
        const run = async () => {
            try {
                let payload;
                if (this.option.fetcher) {
                    payload = await this.option.fetcher(context);
                }
                else {
                    const params = new URLSearchParams();
                    params.set('page', String(context.page));
                    params.set('pageSize', String(context.pageSize));
                    if (context.query)
                        params.set('q', context.query);
                    if (context.sortKey)
                        params.set('sort', context.sortKey);
                    if (context.sortDir)
                        params.set('direction', context.sortDir);
                    Object.entries(this.option.params).forEach(([key, value]) => params.set(key, String(value)));
                    Object.entries(context.columnFilters).forEach(([key, value]) => params.set(`filter[${key}]`, value));
                    const url = this.option.method === 'GET' ? `${this.option.url}?${params.toString()}` : this.option.url;
                    const init = {
                        method: this.option.method,
                        headers: this.option.headers,
                        credentials: this.option.credentials,
                        signal: controller.signal
                    };
                    if (this.option.method === 'POST') {
                        init.body = params.toString();
                    }
                    const response = await fetch(url, init);
                    if (!response.ok)
                        throw new Error(`HTTP ${response.status}`);
                    payload = await response.json();
                }
                const mapped = (this.option.responseMapper ? this.option.responseMapper(payload) : payload);
                const rows = Array.isArray(mapped) ? mapped : (mapped?.rows ?? []);
                const total = Array.isArray(mapped) ? rows.length : (mapped?.total ?? rows.length);
                if (token !== this.requestToken)
                    return;
                this.option.rows = rows;
                this.pageState.total = total;
                this.pageState.totalPages = Math.max(1, Math.ceil(total / this.pageState.pageSize));
                this.rebuild();
                this.refresh();
                const ms = Date.now() - start;
                this.log(`Loaded ${rows.length} rows in ${ms}ms`);
                this.option.onLoad?.(this.buildLoadMeta(ms));
            }
            catch (error) {
                if (token !== this.requestToken)
                    return;
                if (error?.name === 'AbortError')
                    return;
                this.writeLog('error', `Load failed: ${error}`);
                this.option.onError?.(error);
                if (this.emptyElement) {
                    this.emptyElement.hidden = false;
                    this.emptyElement.textContent = this.option.errorText;
                }
            }
            finally {
                if (token === this.requestToken)
                    this.setLoading(false);
            }
        };
        void run();
    }
    pushLog(message) {
        this.logs.push(`[${new Date().toISOString().slice(11, 19)}] ${message}`);
    }
    writeLog(level, message, data) {
        this.pushLog(message);
        this.option.logger?.(level, message, data);
    }
    buildLoadMeta(durationMs) {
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
    handleGlobalFilter = (event) => {
        const value = event.target.value;
        if (this.debounceTimer)
            clearTimeout(this.debounceTimer);
        this.debounceTimer = setTimeout(() => {
            this.globalFilter = value;
            this.pageState.current = 1;
            if (this.isRemote()) {
                this.reload();
            }
            else {
                this.rebuild();
                this.refresh();
            }
            this.trigger('filter', { filters: this.columnFilters, query: value });
            this.option.onFilter?.(this.columnFilters, this.buildLoadMeta(0));
        }, this.option.debounce);
    };
    handleColumnFilterInput(key, value) {
        const existing = this.columnFilterTimers.get(key);
        if (existing)
            clearTimeout(existing);
        this.columnFilterTimers.set(key, setTimeout(() => {
            this.setColumnFilter(key, value);
        }, this.option.debounce));
    }
    handleHeaderDragStart = (event) => {
        const cell = event.currentTarget;
        event.dataTransfer?.setData('text/plain', cell.dataset.index ?? '');
        if (event.dataTransfer)
            event.dataTransfer.effectAllowed = 'move';
    };
    handleHeaderDragOver = (event) => {
        event.preventDefault();
        if (event.dataTransfer)
            event.dataTransfer.dropEffect = 'move';
    };
    handleHeaderDrop = (event) => {
        event.preventDefault();
        const toIndex = parseInt(event.currentTarget.dataset.index ?? '', 10);
        const fromIndex = parseInt(event.dataTransfer?.getData('text/plain') ?? '', 10);
        if (isNaN(fromIndex) || isNaN(toIndex) || fromIndex === toIndex)
            return;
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
    handleRowClick(node, index, event) {
        const target = event.target;
        if (target?.closest('button, a, input, select, textarea')) {
            return;
        }
        this.selectRow(node.id, !this.selectedIds.has(node.id) || !this.option.isMultiSelect);
        this.option.onRowClick?.(node.data, index, event);
    }
    handleRowDoubleClick(node, index, event) {
        this.option.onRowDoubleClick?.(node.data, index, event);
    }
    handleTreeToggle(node) {
        if (this.collapsedIds.has(node.id)) {
            this.collapsedIds.delete(node.id);
        }
        else {
            this.collapsedIds.add(node.id);
        }
        this.rebuild();
        this.refresh();
        this.option.onTreeToggle?.(node.data, !this.collapsedIds.has(node.id), this.buildLoadMeta(0));
    }
}
//# sourceMappingURL=devinuxGridView.js.map