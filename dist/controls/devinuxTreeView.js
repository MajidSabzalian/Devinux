// Devinux UI Toolkit - TreeView Component
import { devinux, d } from '../base/devinux.js';
const TREEVIEW_ROOT_KEY = '__root__';
// ============================================================================
// Option class
// ============================================================================
export class devinuxTreeViewOption {
    // Data
    items = [];
    selectedId = null;
    expandedIds = [];
    checkedIds = [];
    // Behaviour
    showIcons = true;
    showCheckboxes = false;
    cascadeCheck = true;
    disabled = false;
    // Appearance
    rtl = false;
    dir = 'auto';
    className = '';
    style = {};
    ariaLabel = 'Tree';
    // AJAX data source
    ajax = false;
    url = '';
    method = 'GET';
    fetcher = null;
    headers = {};
    params = {};
    credentials = 'same-origin';
    nodeParam = 'parentId';
    responseMapper;
    // Texts
    loadingText = 'Loading...';
    errorText = 'Could not load the data';
    emptyText = 'No items';
    retryText = 'Retry';
    expandLabel = 'Expand';
    collapseLabel = 'Collapse';
    // Logger
    logger;
    // Events
    onSelect;
    onExpand;
    onCollapse;
    onCheck;
    onNodeClick;
    onLoad;
    onError;
}
// ============================================================================
// Component
// ============================================================================
export class devinuxTreeView extends devinux {
    // Options
    option = new devinuxTreeViewOption();
    // Elements
    rootElement = null;
    treeElement = null;
    loaderElement = null;
    loaderTextElement = null;
    // State
    rootNodes = [];
    records = new Map();
    checkedNodes = new Set();
    selectedId = null;
    focusedId = null;
    rootRemote = false;
    rootLoaded = false;
    rootLoading = false;
    rootError = '';
    requestToken = 0;
    controllers = new Map();
    destroyed = false;
    // Constructor
    constructor(option) {
        super('treeview');
        if (option) {
            Object.assign(this.option, option);
        }
        if (this.option.method !== 'POST') {
            this.option.method = 'GET';
        }
        if (this.option.dir !== 'ltr' && this.option.dir !== 'rtl') {
            this.option.dir = 'auto';
        }
        this.rootNodes = [...this.option.items];
        this.rootRemote =
            this.option.ajax ||
                (this.rootNodes.length === 0 && (!!this.option.url || !!this.option.fetcher));
        this.rootLoaded = !this.rootRemote;
        this.selectedId = this.option.selectedId;
        this.rootNodes.forEach(node => this.createRecord(node, null, 0, []));
        this.initializeCheckedState();
    }
    // Setters & Getters
    setItems(items) {
        this.abortAll();
        this.requestToken += 1;
        this.option.ajax = false;
        this.rootRemote = false;
        this.rootNodes = [...items];
        this.option.items = this.rootNodes;
        this.rootLoaded = true;
        this.rootLoading = false;
        this.rootError = '';
        this.rebuildLocalRecords();
        if (this.rootElement) {
            this.applyRootState();
            this.rerender();
        }
        return this;
    }
    getItems() {
        return this.rootNodes
            .map(node => this.serializeNode(node))
            .filter((node) => !!node);
    }
    setSelected(id) {
        if (id === null || id === undefined) {
            this.selectedId = null;
            this.option.selectedId = null;
            this.updateSelectionDom();
            return this;
        }
        const record = this.records.get(id);
        if (!record || this.isDisabledNode(record)) {
            return this;
        }
        this.selectRecord(record, true);
        return this;
    }
    getSelected() {
        return this.selectedId;
    }
    getSelectedNode() {
        if (!this.selectedId)
            return null;
        return this.records.get(this.selectedId)?.node ?? null;
    }
    setCheckedIds(ids) {
        this.checkedNodes = new Set(ids.filter(id => this.records.has(id)));
        if (this.option.cascadeCheck) {
            this.orderedRecords().forEach(record => {
                if (this.checkedNodes.has(record.node.id)) {
                    this.addDescendantsChecked(record);
                }
            });
            this.syncAllAncestors();
        }
        if (this.rootElement) {
            this.rerender();
        }
        return this;
    }
    getCheckedIds() {
        return this.orderedRecords()
            .filter(record => this.checkedNodes.has(record.node.id))
            .map(record => record.node.id);
    }
    setExpandedIds(ids) {
        const expanded = new Set(ids);
        this.orderedRecords().forEach(record => {
            if (this.isBranch(record)) {
                record.expanded = expanded.has(record.node.id);
            }
        });
        if (this.rootElement) {
            this.rerender();
        }
        return this;
    }
    getExpandedIds() {
        return this.orderedRecords()
            .filter(record => record.expanded && this.isBranch(record))
            .map(record => record.node.id);
    }
    setShowIcons(show) {
        this.option.showIcons = show;
        if (this.rootElement)
            this.rerender();
        return this;
    }
    getShowIcons() {
        return this.option.showIcons;
    }
    setShowCheckboxes(show) {
        this.option.showCheckboxes = show;
        if (this.rootElement)
            this.rerender();
        return this;
    }
    getShowCheckboxes() {
        return this.option.showCheckboxes;
    }
    setCascadeCheck(cascade) {
        this.option.cascadeCheck = cascade;
        if (cascade) {
            this.orderedRecords().forEach(record => {
                if (this.checkedNodes.has(record.node.id)) {
                    this.addDescendantsChecked(record);
                }
            });
            this.syncAllAncestors();
        }
        if (this.rootElement)
            this.rerender();
        return this;
    }
    getCascadeCheck() {
        return this.option.cascadeCheck;
    }
    setDisabled(disabled) {
        this.option.disabled = disabled;
        this.refresh();
        return this;
    }
    getDisabled() {
        return this.option.disabled;
    }
    setRtl(rtl) {
        this.option.rtl = rtl;
        this.refresh();
        return this;
    }
    getRtl() {
        return this.option.rtl;
    }
    setAjax(ajax, url = '') {
        this.option.ajax = ajax;
        if (url) {
            this.option.url = url;
        }
        this.rootRemote = ajax;
        this.rootLoaded = !ajax;
        if (this.rootElement) {
            this.reload();
        }
        return this;
    }
    getAjax() {
        return this.rootRemote;
    }
    setUrl(url) {
        this.option.url = url;
        if (this.rootRemote) {
            this.rootLoaded = false;
            if (this.rootElement)
                this.reload();
        }
        return this;
    }
    getUrl() {
        return this.option.url;
    }
    setFetcher(fetcher) {
        this.option.fetcher = fetcher;
        if (this.rootRemote) {
            this.rootLoaded = false;
            if (this.rootElement)
                this.reload();
        }
        return this;
    }
    getFetcher() {
        return this.option.fetcher;
    }
    // Public methods
    expand(id) {
        const record = this.records.get(id);
        if (record)
            this.expandRecord(record);
        return this;
    }
    collapse(id) {
        const record = this.records.get(id);
        if (record)
            this.collapseRecord(record);
        return this;
    }
    toggle(idOrState) {
        if (typeof idOrState !== 'string') {
            return super.toggle(idOrState);
        }
        const record = this.records.get(idOrState);
        if (!record)
            return this;
        if (record.expanded) {
            this.collapseRecord(record);
        }
        else {
            this.expandRecord(record);
        }
        return this;
    }
    expandAll() {
        let changed = false;
        const pending = [];
        this.orderedRecords().forEach(record => {
            if (!this.isBranch(record))
                return;
            if (!record.expanded) {
                record.expanded = true;
                changed = true;
                this.notifyExpand(record);
            }
            if (record.lazy && !record.childrenLoaded && !record.loading) {
                pending.push(record);
            }
        });
        if (pending.length > 0) {
            pending.forEach(record => this.loadChildren(record, { expandDescendants: true }));
        }
        else if (changed) {
            this.rerender();
        }
        return this;
    }
    collapseAll() {
        let changed = false;
        this.orderedRecords().forEach(record => {
            if (!this.isBranch(record))
                return;
            if (record.expanded) {
                record.expanded = false;
                changed = true;
                this.notifyCollapse(record);
            }
            if (record.lazy && record.loading) {
                this.abortKey(record.node.id);
                record.requestToken += 1;
                record.loading = false;
                record.error = null;
            }
        });
        if (changed)
            this.rerender();
        return this;
    }
    isExpanded(id) {
        const record = this.records.get(id);
        return !!record && record.expanded;
    }
    isChecked(id) {
        return this.checkedNodes.has(id);
    }
    getNode(id) {
        return this.records.get(id)?.node ?? null;
    }
    getVisibleIds() {
        return this.visibleRecords().map(record => record.node.id);
    }
    addNode(node, parentId = null) {
        if (!parentId) {
            this.rootNodes.push(node);
            this.option.items = this.rootNodes;
            this.createRecord(node, null, 0, []);
        }
        else {
            const parent = this.records.get(parentId);
            if (!parent)
                return this;
            if (!parent.childrenLoaded) {
                parent.children = [];
                parent.childrenLoaded = true;
                parent.lazy = false;
            }
            parent.children.push(node);
            parent.hasChildren = true;
            parent.expanded = true;
            this.createRecord(node, parent.node.id, parent.depth + 1, [...parent.path, parent.node.id]);
            this.collectCheckedFlags(this.records.get(node.id));
            if (this.option.cascadeCheck) {
                if (this.checkedNodes.has(parent.node.id)) {
                    this.addDescendantsChecked(parent);
                }
                else {
                    this.syncAncestors(parent.node.id);
                }
            }
        }
        const record = this.records.get(node.id);
        if (record)
            this.collectCheckedFlags(record);
        if (this.rootElement)
            this.rerender();
        return this;
    }
    updateNode(id, patch) {
        const record = this.records.get(id);
        if (!record)
            return this;
        Object.assign(record.node, patch, { id });
        if ('children' in patch) {
            if (record.childrenLoaded) {
                record.children.forEach(child => this.removeRecordTree(child.id));
            }
            record.children = Array.isArray(patch.children) ? [...patch.children] : [];
            record.childrenLoaded = true;
            record.lazy = false;
            record.hasChildren = record.children.length > 0;
            record.error = null;
            this.registerChildRecords(record);
            this.childRecords(record).forEach(child => this.collectCheckedFlags(child));
            if (this.option.cascadeCheck) {
                if (this.checkedNodes.has(record.node.id)) {
                    this.addDescendantsChecked(record);
                }
                else {
                    this.syncAncestors(record.node.id);
                }
            }
        }
        else if (!record.childrenLoaded) {
            record.hasChildren = this.hasLazyMarker(record.node);
            record.lazy = record.hasChildren;
        }
        if (typeof patch.expanded === 'boolean' && this.isBranch(record)) {
            record.expanded = patch.expanded && !record.loading;
        }
        if (this.selectedId === id && patch.disabled === true) {
            this.selectedId = null;
            this.option.selectedId = null;
        }
        if (this.rootElement)
            this.rerender();
        return this;
    }
    removeNode(id) {
        const record = this.records.get(id);
        if (!record)
            return this;
        if (record.parentId) {
            const parent = this.records.get(record.parentId);
            if (parent) {
                parent.children = parent.children.filter(child => child.id !== id);
                parent.hasChildren = parent.children.length > 0;
                if (!parent.hasChildren)
                    parent.expanded = false;
            }
        }
        else {
            this.rootNodes = this.rootNodes.filter(node => node.id !== id);
            this.option.items = this.rootNodes;
        }
        this.removeRecordTree(id);
        if (this.option.cascadeCheck && record.parentId) {
            this.syncAncestors(record.parentId);
        }
        if (this.selectedId && !this.records.has(this.selectedId)) {
            this.selectedId = null;
            this.option.selectedId = null;
        }
        if (this.focusedId && !this.records.has(this.focusedId)) {
            this.focusedId = null;
        }
        if (this.rootElement)
            this.rerender();
        return this;
    }
    focus() {
        const visible = this.visibleRecords();
        if (visible.length === 0)
            return this;
        let target = visible.find(record => record.node.id === this.focusedId);
        if (!target)
            target = visible.find(record => record.node.id === this.selectedId);
        if (!target)
            target = visible[0];
        this.focusRecord(target.node.id, 'item');
        return this;
    }
    blur() {
        const active = document.activeElement;
        if (active && this.treeElement?.contains(active)) {
            active.blur();
        }
        return this;
    }
    refresh() {
        if (!this.rootElement)
            return;
        this.applyRootState();
        if (this.rootRemote && !this.rootLoaded && !this.rootLoading) {
            this.requestRoot();
            return;
        }
        this.rerender();
    }
    reload() {
        this.abortAll();
        this.requestToken += 1;
        this.rootLoading = false;
        this.rootError = '';
        this.focusedId = null;
        if (this.rootRemote) {
            this.rootLoaded = false;
            this.records.clear();
            this.checkedNodes.clear();
            if (this.rootElement) {
                this.applyRootState();
                this.updateLoader();
                this.renderTree();
                this.requestRoot();
            }
            return this;
        }
        this.rootNodes = [...this.option.items];
        this.rootLoaded = true;
        this.rebuildLocalRecords();
        if (this.rootElement) {
            this.applyRootState();
            this.rerender();
        }
        return this;
    }
    reloadNode(id) {
        const record = this.records.get(id);
        if (!record || !this.isBranch(record))
            return this;
        const hasSource = !!(record.node.fetcher ||
            record.node.url ||
            this.option.fetcher ||
            this.option.url);
        if (!hasSource) {
            return this;
        }
        record.expanded = true;
        this.loadChildren(record, { force: true });
        return this;
    }
    // Render
    render() {
        if (this.rootElement) {
            return new d(this.rootElement);
        }
        this.destroyed = false;
        const root = document.createElement('div');
        root.id = this.id;
        root.className = this.buildRootClasses();
        root.dataset.type = this.classid;
        const tree = document.createElement('div');
        tree.className = 'devinux-treeview__tree';
        tree.setAttribute('role', 'tree');
        tree.setAttribute('aria-label', this.option.ariaLabel);
        const loader = document.createElement('div');
        loader.className = 'devinux-treeview__loader';
        loader.hidden = true;
        const spinner = document.createElement('span');
        spinner.className = 'devinux-treeview__spinner';
        spinner.setAttribute('aria-hidden', 'true');
        const loaderText = document.createElement('span');
        loaderText.className = 'devinux-treeview__loader-text';
        loader.append(spinner, loaderText);
        root.append(tree, loader);
        this.rootElement = root;
        this.treeElement = tree;
        this.loaderElement = loader;
        this.loaderTextElement = loaderText;
        this.$element = new d(root);
        this.applyStyles(root, this.option.style);
        this.initialize();
        this.applyRootState();
        if (this.rootRemote && !this.rootLoaded && !this.rootLoading) {
            this.applyRootState();
            this.updateLoader();
            this.renderTree();
            this.requestRoot();
        }
        else {
            this.renderTree();
            this.updateLoader();
        }
        return this.$element;
    }
    // Sample
    sample() {
        return new devinuxTreeView({
            items: [
                {
                    id: 'src',
                    text: 'src',
                    expanded: true,
                    children: [
                        {
                            id: 'controls',
                            text: 'controls',
                            expanded: true,
                            children: [
                                { id: 'button', text: 'devinuxButton.ts', icon: 'hand-pointer' },
                                { id: 'treeview', text: 'devinuxTreeView.ts', icon: 'sitemap' }
                            ]
                        },
                        {
                            id: 'styles',
                            text: 'styles',
                            icon: 'palette',
                            children: [
                                { id: 'default-scss', text: 'default.scss', icon: 'file-code' },
                                { id: 'default-css', text: 'default.css', icon: 'file-code' }
                            ]
                        }
                    ]
                },
                { id: 'package', text: 'package.json', icon: 'file-code' },
                { id: 'readme', text: 'README.md', icon: 'file-lines' }
            ],
            expandedIds: ['src', 'controls'],
            selectedId: 'button'
        }).render();
    }
    // Protected methods
    bindEvents() {
        if (!this.treeElement)
            return;
        this.treeElement.addEventListener('keydown', this.handleKeyDown);
        this.treeElement.addEventListener('focusin', this.handleFocusIn);
    }
    destroy() {
        this.destroyed = true;
        this.abortAll();
        this.controllers.clear();
        this.records.clear();
        this.checkedNodes.clear();
        this.rootNodes = [];
        this.rootElement = null;
        this.treeElement = null;
        this.loaderElement = null;
        this.loaderTextElement = null;
        super.destroy();
    }
    // Private methods
    resolvedDir() {
        if (this.option.rtl)
            return 'rtl';
        if (this.option.dir === 'ltr' || this.option.dir === 'rtl')
            return this.option.dir;
        return null;
    }
    buildRootClasses() {
        const rtl = this.resolvedDir() === 'rtl';
        return [
            'devinux-treeview',
            rtl ? 'devinux-treeview--rtl' : '',
            this.option.disabled ? 'devinux-treeview--disabled' : '',
            this.rootLoading ? 'devinux-treeview--loading' : '',
            this.option.className || ''
        ]
            .filter(Boolean)
            .join(' ');
    }
    applyRootState() {
        if (!this.rootElement)
            return;
        const rtl = this.resolvedDir() === 'rtl';
        this.rootElement.classList.toggle('devinux-treeview--rtl', rtl);
        this.rootElement.classList.toggle('devinux-treeview--disabled', this.option.disabled);
        this.rootElement.classList.toggle('devinux-treeview--loading', this.rootLoading);
        const dir = this.resolvedDir();
        if (dir) {
            this.rootElement.setAttribute('dir', dir);
        }
        else {
            this.rootElement.removeAttribute('dir');
        }
        if (this.treeElement) {
            this.treeElement.setAttribute('aria-label', this.option.ariaLabel);
            if (this.option.disabled) {
                this.treeElement.setAttribute('aria-disabled', 'true');
            }
            else {
                this.treeElement.removeAttribute('aria-disabled');
            }
        }
    }
    updateLoader() {
        if (!this.loaderElement)
            return;
        this.loaderElement.hidden = !this.rootLoading;
        if (this.loaderTextElement) {
            this.loaderTextElement.textContent = this.rootLoading ? this.option.loadingText : '';
        }
        this.rootElement?.classList.toggle('devinux-treeview--loading', this.rootLoading);
    }
    createRecord(node, parentId, depth, path) {
        const children = Array.isArray(node.children) ? [...node.children] : [];
        const childrenLoaded = Array.isArray(node.children);
        const hasLazy = this.hasLazyMarker(node);
        const hasChildren = childrenLoaded ? children.length > 0 : hasLazy;
        const expanded = hasChildren && (node.expanded === true || this.option.expandedIds.includes(node.id));
        const record = {
            node,
            parentId,
            depth,
            path,
            children,
            childrenLoaded,
            expanded,
            loading: false,
            error: null,
            requestToken: 0,
            hasChildren,
            lazy: !childrenLoaded && hasLazy
        };
        this.records.set(node.id, record);
        if (childrenLoaded) {
            children.forEach(child => this.createRecord(child, node.id, depth + 1, [...path, node.id]));
        }
        return record;
    }
    hasLazyMarker(node) {
        return node.lazy === true || node.hasChildren === true || !!node.url || !!node.fetcher;
    }
    registerChildRecords(record) {
        const childPath = [...record.path, record.node.id];
        record.children.forEach(child => this.createRecord(child, record.node.id, record.depth + 1, childPath));
    }
    removeRecordTree(id) {
        const record = this.records.get(id);
        if (!record)
            return;
        record.children.forEach(child => this.removeRecordTree(child.id));
        this.records.delete(id);
        this.checkedNodes.delete(id);
    }
    rebuildLocalRecords() {
        this.records.clear();
        this.checkedNodes.clear();
        this.rootNodes.forEach(node => this.createRecord(node, null, 0, []));
        this.initializeCheckedState();
        if (this.selectedId && !this.records.has(this.selectedId)) {
            this.selectedId = null;
            this.option.selectedId = null;
        }
        if (this.focusedId && !this.records.has(this.focusedId)) {
            this.focusedId = null;
        }
    }
    initializeCheckedState() {
        this.checkedNodes = new Set(this.option.checkedIds.filter(id => this.records.has(id)));
        this.rootRecords().forEach(record => this.collectCheckedFlags(record));
        if (this.option.cascadeCheck) {
            this.orderedRecords().forEach(record => {
                if (this.checkedNodes.has(record.node.id)) {
                    this.addDescendantsChecked(record);
                }
            });
            this.syncAllAncestors();
        }
    }
    collectCheckedFlags(record) {
        if (record.node.checked === true) {
            this.checkedNodes.add(record.node.id);
        }
        record.children.forEach(child => {
            const childRecord = this.records.get(child.id);
            if (childRecord)
                this.collectCheckedFlags(childRecord);
        });
    }
    rootRecords() {
        return this.rootNodes
            .map(node => this.records.get(node.id))
            .filter((record) => !!record);
    }
    childRecords(record) {
        return record.children
            .map(child => this.records.get(child.id))
            .filter((child) => !!child);
    }
    orderedRecords() {
        const result = [];
        const visit = (record) => {
            result.push(record);
            record.children.forEach(child => {
                const childRecord = this.records.get(child.id);
                if (childRecord)
                    visit(childRecord);
            });
        };
        this.rootRecords().forEach(visit);
        return result;
    }
    visibleRecords() {
        const result = [];
        const visit = (record) => {
            result.push(record);
            if (!record.expanded || !record.childrenLoaded)
                return;
            record.children.forEach(child => {
                const childRecord = this.records.get(child.id);
                if (childRecord)
                    visit(childRecord);
            });
        };
        this.rootRecords().forEach(visit);
        return result;
    }
    isBranch(record) {
        return record.childrenLoaded ? record.children.length > 0 : record.hasChildren;
    }
    isDisabledNode(record) {
        return this.option.disabled || record.node.disabled === true;
    }
    serializeNode(node) {
        const record = this.records.get(node.id);
        if (!record)
            return null;
        const copy = { ...node };
        if (record.childrenLoaded) {
            copy.children = record.children
                .map(child => this.serializeNode(child))
                .filter((child) => !!child);
        }
        else {
            delete copy.children;
        }
        return copy;
    }
    selectRecord(record, fireEvent) {
        if (this.isDisabledNode(record))
            return;
        const changed = this.selectedId !== record.node.id;
        this.selectedId = record.node.id;
        this.option.selectedId = record.node.id;
        this.updateSelectionDom();
        if (fireEvent && changed) {
            this.option.onSelect?.(record.node);
            this.trigger('select', record.node);
        }
    }
    updateSelectionDom() {
        if (!this.treeElement)
            return;
        this.treeElement
            .querySelectorAll('.devinux-treeview__item')
            .forEach(item => {
            const selected = item.dataset.id === this.selectedId;
            item.classList.toggle('devinux-treeview__item--selected', selected);
            item.setAttribute('aria-selected', selected ? 'true' : 'false');
        });
    }
    notifyExpand(record) {
        this.option.onExpand?.(record.node);
        this.trigger('expand', record.node);
    }
    notifyCollapse(record) {
        this.option.onCollapse?.(record.node);
        this.trigger('collapse', record.node);
    }
    expandRecord(record) {
        if (!this.isBranch(record) || record.expanded)
            return;
        record.expanded = true;
        this.notifyExpand(record);
        if (record.lazy && !record.childrenLoaded) {
            this.loadChildren(record);
        }
        else {
            this.rerender();
        }
    }
    collapseRecord(record) {
        if (!record.expanded)
            return;
        record.expanded = false;
        if (record.lazy && record.loading) {
            this.abortKey(record.node.id);
            record.requestToken += 1;
            record.loading = false;
            record.error = null;
        }
        this.notifyCollapse(record);
        this.rerender();
    }
    expandDescendants(record) {
        const pending = [];
        const visit = (parent) => {
            this.childRecords(parent).forEach(child => {
                if (!this.isBranch(child))
                    return;
                if (!child.expanded) {
                    child.expanded = true;
                    this.notifyExpand(child);
                }
                if (child.lazy && !child.childrenLoaded) {
                    if (!child.loading)
                        pending.push(child);
                }
                else {
                    visit(child);
                }
            });
        };
        visit(record);
        pending.forEach(child => this.loadChildren(child, { expandDescendants: true }));
    }
    toggleCheckFromUser(record, checked) {
        if (this.isDisabledNode(record))
            return;
        if (checked) {
            this.checkedNodes.add(record.node.id);
        }
        else {
            this.checkedNodes.delete(record.node.id);
        }
        if (this.option.cascadeCheck) {
            if (checked) {
                this.addDescendantsChecked(record);
            }
            else {
                this.removeDescendantsChecked(record);
            }
            this.syncAncestors(record.parentId);
        }
        const ids = this.getCheckedIds();
        this.option.onCheck?.(ids, record.node, checked);
        this.trigger('check', { checkedIds: ids, node: record.node, checked });
        this.rerender();
    }
    addDescendantsChecked(record) {
        this.childRecords(record).forEach(child => {
            this.checkedNodes.add(child.node.id);
            this.addDescendantsChecked(child);
        });
    }
    removeDescendantsChecked(record) {
        this.childRecords(record).forEach(child => {
            this.checkedNodes.delete(child.node.id);
            this.removeDescendantsChecked(child);
        });
    }
    syncAncestors(parentId) {
        let current = parentId ? this.records.get(parentId) ?? null : null;
        while (current) {
            const children = this.childRecords(current);
            if (this.option.cascadeCheck && children.length > 0) {
                if (children.every(child => this.checkedNodes.has(child.node.id))) {
                    this.checkedNodes.add(current.node.id);
                }
                else {
                    this.checkedNodes.delete(current.node.id);
                }
            }
            current = current.parentId ? this.records.get(current.parentId) ?? null : null;
        }
    }
    syncAllAncestors() {
        const records = this.orderedRecords();
        for (let index = records.length - 1; index >= 0; index -= 1) {
            const record = records[index];
            const children = this.childRecords(record);
            if (children.length > 0) {
                if (children.every(child => this.checkedNodes.has(child.node.id))) {
                    this.checkedNodes.add(record.node.id);
                }
                else {
                    this.checkedNodes.delete(record.node.id);
                }
            }
        }
    }
    checkState(record) {
        if (this.checkedNodes.has(record.node.id))
            return 'true';
        if (this.option.cascadeCheck && this.hasCheckedDescendant(record)) {
            return 'mixed';
        }
        return 'false';
    }
    hasCheckedDescendant(record) {
        return this.childRecords(record).some(child => this.checkedNodes.has(child.node.id) || this.hasCheckedDescendant(child));
    }
    normalizeIcon(icon) {
        if (!icon)
            return '';
        const token = icon.trim().split(/\s+/).pop() || '';
        const name = token.replace(/^fa-/, '').replace(/^fa$/, '');
        return /^[a-z0-9-]+$/i.test(name) ? name : '';
    }
    resolveIcon(node, branch, expanded) {
        const custom = this.normalizeIcon(node.icon || '');
        if (custom)
            return custom;
        if (branch)
            return expanded ? 'folder-open' : 'folder';
        return 'file';
    }
    buildStatusRow(depth, text, loading, record) {
        const status = document.createElement('div');
        status.className = loading
            ? 'devinux-treeview__status'
            : 'devinux-treeview__status devinux-treeview__status--error';
        status.style.setProperty('--treeview-depth', String(depth));
        if (loading) {
            const spinner = document.createElement('span');
            spinner.className = 'devinux-treeview__spinner';
            spinner.setAttribute('aria-hidden', 'true');
            status.appendChild(spinner);
        }
        const label = document.createElement('span');
        label.className = 'devinux-treeview__status-text';
        label.textContent = text;
        status.appendChild(label);
        if (record) {
            const retry = document.createElement('button');
            retry.type = 'button';
            retry.className = 'devinux-treeview__retry';
            retry.textContent = this.option.retryText;
            retry.addEventListener('click', event => {
                event.stopPropagation();
                this.reloadNode(record.node.id);
            });
            status.appendChild(retry);
        }
        return status;
    }
    buildRootMessage(text, isError) {
        const message = document.createElement('div');
        message.className = isError
            ? 'devinux-treeview__message devinux-treeview__message--error'
            : 'devinux-treeview__message';
        const label = document.createElement('span');
        label.textContent = text;
        message.appendChild(label);
        if (isError) {
            const retry = document.createElement('button');
            retry.type = 'button';
            retry.className = 'devinux-treeview__retry';
            retry.textContent = this.option.retryText;
            retry.addEventListener('click', () => this.reload());
            message.appendChild(retry);
        }
        return message;
    }
    buildRecordElement(record) {
        const node = record.node;
        const branch = this.isBranch(record);
        const disabled = this.isDisabledNode(record);
        const selected = this.selectedId === node.id;
        const item = document.createElement('div');
        item.className = 'devinux-treeview__item';
        item.dataset.id = node.id;
        item.setAttribute('role', 'treeitem');
        item.setAttribute('aria-level', String(record.depth + 1));
        item.setAttribute('aria-selected', selected ? 'true' : 'false');
        item.tabIndex = -1;
        if (branch) {
            item.setAttribute('aria-expanded', record.expanded ? 'true' : 'false');
        }
        if (disabled) {
            item.setAttribute('aria-disabled', 'true');
        }
        if (this.option.showCheckboxes) {
            item.setAttribute('aria-checked', this.checkState(record));
        }
        if (selected)
            item.classList.add('devinux-treeview__item--selected');
        if (disabled)
            item.classList.add('devinux-treeview__item--disabled');
        if (branch && record.expanded)
            item.classList.add('devinux-treeview__item--expanded');
        if (record.loading)
            item.classList.add('devinux-treeview__item--loading');
        const row = document.createElement('div');
        row.className = 'devinux-treeview__row';
        row.style.setProperty('--treeview-depth', String(record.depth));
        if (branch) {
            const toggle = document.createElement('button');
            toggle.type = 'button';
            toggle.className = 'devinux-treeview__toggle';
            toggle.tabIndex = -1;
            const actionLabel = record.expanded ? this.option.collapseLabel : this.option.expandLabel;
            toggle.setAttribute('aria-label', `${actionLabel} ${node.text}`);
            const icon = document.createElement('i');
            icon.setAttribute('aria-hidden', 'true');
            if (record.loading) {
                icon.className = 'fa fa-spinner fa-spin';
            }
            else {
                icon.className = 'fa fa-chevron-right devinux-treeview__chevron';
            }
            toggle.appendChild(icon);
            toggle.addEventListener('click', event => {
                event.stopPropagation();
                if (this.isDisabledNode(record))
                    return;
                this.toggleRecordFromUser(record);
            });
            row.appendChild(toggle);
        }
        else {
            const spacer = document.createElement('span');
            spacer.className = 'devinux-treeview__toggle-spacer';
            spacer.setAttribute('aria-hidden', 'true');
            row.appendChild(spacer);
        }
        if (this.option.showCheckboxes) {
            const checkbox = document.createElement('span');
            checkbox.className = 'devinux-treeview__checkbox';
            checkbox.setAttribute('aria-hidden', 'true');
            const state = this.checkState(record);
            const icon = document.createElement('i');
            if (state === 'mixed') {
                checkbox.classList.add('devinux-treeview__checkbox--mixed');
                icon.className = 'fa fa-minus';
            }
            else if (state === 'true') {
                checkbox.classList.add('devinux-treeview__checkbox--checked');
                icon.className = 'fa fa-check';
            }
            if (icon.className) {
                icon.setAttribute('aria-hidden', 'true');
                checkbox.appendChild(icon);
            }
            checkbox.addEventListener('click', event => {
                event.stopPropagation();
                if (this.isDisabledNode(record))
                    return;
                this.toggleCheckFromUser(record, state !== 'true');
            });
            row.appendChild(checkbox);
        }
        if (this.option.showIcons) {
            const iconWrap = document.createElement('span');
            iconWrap.className = 'devinux-treeview__icon';
            iconWrap.setAttribute('aria-hidden', 'true');
            const icon = document.createElement('i');
            icon.className = `fa fa-${this.resolveIcon(node, branch, record.expanded)}`;
            iconWrap.appendChild(icon);
            row.appendChild(iconWrap);
        }
        const content = document.createElement('span');
        content.className = 'devinux-treeview__content';
        const label = document.createElement('span');
        label.className = 'devinux-treeview__label';
        label.textContent = node.text;
        content.appendChild(label);
        if (node.badge !== undefined && node.badge !== null && String(node.badge) !== '') {
            const badge = document.createElement('span');
            badge.className = 'devinux-treeview__badge';
            badge.textContent = String(node.badge);
            content.appendChild(badge);
        }
        row.appendChild(content);
        row.addEventListener('click', event => {
            if (this.isDisabledNode(record))
                return;
            this.option.onNodeClick?.(node, event);
            this.trigger('nodeclick', { node, event });
            this.selectRecord(record, true);
            this.focusRecord(record.node.id, 'item');
        });
        row.addEventListener('dblclick', event => {
            if (!this.isBranch(record) || this.isDisabledNode(record))
                return;
            const target = event.target;
            if (target?.closest('.devinux-treeview__toggle, .devinux-treeview__checkbox'))
                return;
            this.toggleRecordFromUser(record);
        });
        item.appendChild(row);
        if (branch && record.expanded) {
            const group = document.createElement('div');
            group.className = 'devinux-treeview__group';
            group.setAttribute('role', 'group');
            if (record.loading) {
                group.appendChild(this.buildStatusRow(record.depth + 1, this.option.loadingText, true, null));
            }
            else if (record.error) {
                group.appendChild(this.buildStatusRow(record.depth + 1, record.error, false, record));
            }
            else {
                this.childRecords(record).forEach(child => group.appendChild(this.buildRecordElement(child)));
            }
            if (group.childNodes.length > 0) {
                item.appendChild(group);
            }
        }
        return item;
    }
    toggleRecordFromUser(record) {
        if (record.expanded) {
            this.collapseRecord(record);
        }
        else {
            this.expandRecord(record);
        }
    }
    renderTree() {
        if (!this.treeElement)
            return;
        this.treeElement.innerHTML = '';
        if (this.rootError) {
            this.treeElement.appendChild(this.buildRootMessage(this.rootError, true));
            this.applyTabIndices();
            return;
        }
        const rootRecords = this.rootRecords();
        if (rootRecords.length === 0) {
            if (!this.rootLoading) {
                this.treeElement.appendChild(this.buildRootMessage(this.option.emptyText, false));
            }
            this.applyTabIndices();
            return;
        }
        rootRecords.forEach(record => {
            this.treeElement.appendChild(this.buildRecordElement(record));
        });
        this.applyTabIndices();
    }
    rerender() {
        const active = document.activeElement;
        const hadFocus = !!this.treeElement && !!active && this.treeElement.contains(active);
        const activeItem = active?.closest?.('.devinux-treeview__item');
        const activeId = activeItem?.dataset.id ?? this.focusedId;
        const part = active?.classList.contains('devinux-treeview__toggle')
            ? 'toggle'
            : active?.classList.contains('devinux-treeview__checkbox')
                ? 'checkbox'
                : 'item';
        this.renderTree();
        this.updateLoader();
        if (hadFocus && activeId && this.records.has(activeId)) {
            this.focusRecord(activeId, part, true);
        }
    }
    applyTabIndices() {
        if (!this.treeElement)
            return;
        const items = Array.from(this.treeElement.querySelectorAll('.devinux-treeview__item'));
        if (items.length === 0) {
            return;
        }
        const visibleIds = this.getVisibleIds();
        if (!this.focusedId || !visibleIds.includes(this.focusedId)) {
            if (this.selectedId && visibleIds.includes(this.selectedId)) {
                this.focusedId = this.selectedId;
            }
            else {
                this.focusedId = visibleIds[0] ?? null;
            }
        }
        items.forEach(item => {
            const isTarget = item.dataset.id === this.focusedId;
            item.tabIndex = isTarget ? 0 : -1;
        });
    }
    findItemElement(id) {
        if (!this.treeElement)
            return null;
        return (Array.from(this.treeElement.querySelectorAll('.devinux-treeview__item')).find(item => item.dataset.id === id) ?? null);
    }
    focusRecord(id, part = 'item', preventScroll = false) {
        if (!this.treeElement || !this.records.has(id))
            return;
        const item = this.findItemElement(id);
        if (!item)
            return;
        this.focusedId = id;
        this.applyTabIndices();
        let target = item;
        if (part === 'toggle') {
            const toggle = item.querySelector(':scope > .devinux-treeview__row > .devinux-treeview__toggle');
            if (toggle)
                target = toggle;
        }
        target.focus({ preventScroll });
    }
    handleFocusIn = (event) => {
        const target = event.target;
        const item = target?.closest?.('.devinux-treeview__item');
        const id = item?.dataset.id;
        if (!id || !this.records.has(id))
            return;
        this.focusedId = id;
        this.applyTabIndices();
    };
    handleKeyDown = (event) => {
        if (event.altKey || event.ctrlKey || event.metaKey)
            return;
        const visible = this.visibleRecords();
        if (visible.length === 0)
            return;
        let index = visible.findIndex(record => record.node.id === this.focusedId);
        if (index < 0)
            index = 0;
        const record = visible[index];
        if (!record)
            return;
        const rtl = this.resolvedDir() === 'rtl';
        const expandKey = rtl ? 'ArrowLeft' : 'ArrowRight';
        const collapseKey = rtl ? 'ArrowRight' : 'ArrowLeft';
        if (event.key === 'ArrowDown') {
            event.preventDefault();
            const next = visible[Math.min(visible.length - 1, index + 1)];
            if (next)
                this.focusRecord(next.node.id, 'item');
            return;
        }
        if (event.key === 'ArrowUp') {
            event.preventDefault();
            const prev = visible[Math.max(0, index - 1)];
            if (prev)
                this.focusRecord(prev.node.id, 'item');
            return;
        }
        if (event.key === 'Home') {
            event.preventDefault();
            this.focusRecord(visible[0].node.id, 'item');
            return;
        }
        if (event.key === 'End') {
            event.preventDefault();
            this.focusRecord(visible[visible.length - 1].node.id, 'item');
            return;
        }
        if (event.key === expandKey) {
            if (!this.isBranch(record))
                return;
            event.preventDefault();
            if (!record.expanded) {
                if (!this.isDisabledNode(record))
                    this.expandRecord(record);
            }
            else {
                const firstChild = this.visibleRecords().find(item => item.parentId === record.node.id);
                if (firstChild)
                    this.focusRecord(firstChild.node.id, 'item');
            }
            return;
        }
        if (event.key === collapseKey) {
            event.preventDefault();
            if (this.isBranch(record) && record.expanded) {
                if (!this.isDisabledNode(record))
                    this.collapseRecord(record);
            }
            else if (record.parentId && this.records.has(record.parentId)) {
                this.focusRecord(record.parentId, 'item');
            }
            return;
        }
        if (event.key === 'Enter') {
            event.preventDefault();
            if (!this.isDisabledNode(record)) {
                this.selectRecord(record, true);
            }
            return;
        }
        if (event.key === ' ') {
            event.preventDefault();
            if (this.isDisabledNode(record))
                return;
            if (this.option.showCheckboxes) {
                this.toggleCheckFromUser(record, this.checkState(record) !== 'true');
            }
            else if (this.isBranch(record)) {
                this.toggleRecordFromUser(record);
            }
            else {
                this.selectRecord(record, true);
            }
        }
    };
    // Remote (AJAX)
    createContext(node, path, signal) {
        const params = {
            ...this.option.params,
            ...(node?.params ?? {})
        };
        return {
            node,
            parentId: node ? node.id : null,
            path: node ? [...path, node.id] : [],
            signal,
            params
        };
    }
    createRecordContext(record, signal) {
        return this.createContext(record.node, record.path, signal);
    }
    async fetchNodes(context) {
        let payload;
        if (context.node?.fetcher) {
            payload = await context.node.fetcher(context);
        }
        else if (this.option.fetcher) {
            payload = await this.option.fetcher(context);
        }
        else {
            const url = context.node?.url || this.option.url;
            if (!url) {
                throw new Error('No AJAX source configured for TreeView');
            }
            const query = new URLSearchParams();
            Object.entries(context.params).forEach(([key, value]) => {
                query.set(key, String(value));
            });
            if (context.parentId !== null) {
                query.set(this.option.nodeParam, context.parentId);
            }
            const qs = query.toString();
            let target = url;
            const init = {
                method: this.option.method,
                headers: this.option.headers,
                credentials: this.option.credentials,
                signal: context.signal
            };
            if (this.option.method === 'POST') {
                if (!Object.keys(this.option.headers).some(key => key.toLowerCase() === 'content-type')) {
                    init.headers = {
                        ...this.option.headers,
                        'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8'
                    };
                }
                init.body = qs;
            }
            else if (qs) {
                target = `${url}${url.includes('?') ? '&' : '?'}${qs}`;
            }
            const response = await fetch(target, init);
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            payload = await response.json();
        }
        const mapped = this.option.responseMapper
            ? this.option.responseMapper(payload, context)
            : payload;
        return this.extractNodes(mapped);
    }
    extractNodes(data) {
        if (data === undefined || data === null)
            return [];
        if (Array.isArray(data))
            return data;
        if (typeof data === 'object') {
            const source = data;
            for (const key of ['nodes', 'children', 'items', 'data']) {
                if (Array.isArray(source[key])) {
                    return source[key];
                }
            }
        }
        throw new Error('Invalid TreeView response');
    }
    requestRoot() {
        if (this.destroyed)
            return;
        if (!this.option.url && !this.option.fetcher) {
            const controller = new AbortController();
            const context = this.createContext(null, [], controller.signal);
            const error = new Error('No AJAX source configured for TreeView');
            this.rootLoading = false;
            this.rootLoaded = false;
            this.rootError = this.option.errorText;
            this.writeLog('error', error.message);
            this.option.onError?.(error, context);
            this.trigger('error', { error, context });
            if (this.rootElement) {
                this.applyRootState();
                this.updateLoader();
                this.renderTree();
            }
            return;
        }
        this.abortKey(TREEVIEW_ROOT_KEY);
        const controller = new AbortController();
        this.controllers.set(TREEVIEW_ROOT_KEY, controller);
        this.requestToken += 1;
        const token = this.requestToken;
        this.rootLoading = true;
        this.rootError = '';
        this.rootLoaded = false;
        if (this.rootElement) {
            this.applyRootState();
            this.updateLoader();
            this.renderTree();
        }
        const context = this.createContext(null, [], controller.signal);
        const start = Date.now();
        void (async () => {
            let nodes;
            try {
                nodes = await this.fetchNodes(context);
            }
            catch (error) {
                if (this.destroyed ||
                    token !== this.requestToken ||
                    controller.signal.aborted ||
                    this.isAbortError(error)) {
                    return;
                }
                this.controllers.delete(TREEVIEW_ROOT_KEY);
                this.rootLoading = false;
                this.rootLoaded = false;
                this.rootError = this.option.errorText;
                this.writeLog('error', `Root load failed: ${error}`);
                this.option.onError?.(error, context);
                this.trigger('error', { error, context });
                if (this.rootElement) {
                    this.applyRootState();
                    this.updateLoader();
                    this.renderTree();
                }
                return;
            }
            if (this.destroyed || token !== this.requestToken || controller.signal.aborted) {
                return;
            }
            this.controllers.delete(TREEVIEW_ROOT_KEY);
            this.rootLoading = false;
            this.rootError = '';
            this.rootLoaded = true;
            this.rootNodes = nodes;
            this.option.items = nodes;
            this.records.clear();
            this.checkedNodes.clear();
            nodes.forEach(node => this.createRecord(node, null, 0, []));
            this.initializeCheckedState();
            if (this.selectedId && !this.records.has(this.selectedId)) {
                this.selectedId = null;
                this.option.selectedId = null;
            }
            if (this.focusedId && !this.records.has(this.focusedId)) {
                this.focusedId = null;
            }
            const meta = {
                parentId: null,
                parent: null,
                nodes,
                duration: Date.now() - start
            };
            if (this.rootElement) {
                this.applyRootState();
                this.rerender();
            }
            this.option.onLoad?.(meta);
            this.trigger('load', meta);
            this.writeLog('info', `Loaded ${nodes.length} root nodes in ${meta.duration}ms`);
        })();
    }
    loadChildren(record, options = {}) {
        if (!this.isBranch(record) || this.destroyed)
            return;
        if (record.loading && !options.force)
            return;
        if (record.childrenLoaded && !options.force)
            return;
        this.abortKey(record.node.id);
        const controller = new AbortController();
        this.controllers.set(record.node.id, controller);
        const token = record.requestToken + 1;
        record.requestToken = token;
        record.loading = true;
        record.error = null;
        this.rerender();
        const context = this.createRecordContext(record, controller.signal);
        const start = Date.now();
        void (async () => {
            let nodes;
            try {
                nodes = await this.fetchNodes(context);
            }
            catch (error) {
                if (this.destroyed ||
                    token !== record.requestToken ||
                    controller.signal.aborted ||
                    this.isAbortError(error)) {
                    return;
                }
                this.controllers.delete(record.node.id);
                record.loading = false;
                record.error = this.option.errorText;
                this.writeLog('error', `Load failed for ${record.node.id}: ${error}`);
                this.option.onError?.(error, context);
                this.trigger('error', { error, context });
                this.rerender();
                return;
            }
            if (this.destroyed || token !== record.requestToken || controller.signal.aborted) {
                return;
            }
            this.controllers.delete(record.node.id);
            record.loading = false;
            record.error = null;
            if (record.childrenLoaded) {
                record.children.forEach(child => this.removeRecordTree(child.id));
            }
            record.children = nodes;
            record.childrenLoaded = true;
            record.lazy = false;
            record.hasChildren = nodes.length > 0;
            record.expanded = nodes.length > 0;
            this.registerChildRecords(record);
            this.childRecords(record).forEach(child => this.collectCheckedFlags(child));
            if (this.option.cascadeCheck) {
                if (this.checkedNodes.has(record.node.id)) {
                    this.addDescendantsChecked(record);
                }
                else {
                    this.syncAncestors(record.node.id);
                }
            }
            if (options.expandDescendants) {
                this.expandDescendants(record);
            }
            this.rerender();
            const meta = {
                parentId: record.node.id,
                parent: record.node,
                nodes,
                duration: Date.now() - start
            };
            this.option.onLoad?.(meta);
            this.trigger('load', meta);
            this.writeLog('info', `Loaded ${nodes.length} children for ${record.node.id} in ${meta.duration}ms`);
        })();
    }
    abortKey(key) {
        const controller = this.controllers.get(key);
        if (controller) {
            controller.abort();
            this.controllers.delete(key);
        }
    }
    abortAll() {
        this.controllers.forEach(controller => controller.abort());
        this.controllers.clear();
    }
    isAbortError(error) {
        return error?.name === 'AbortError';
    }
    writeLog(level, message, data) {
        this.option.logger?.(level, message, data);
    }
    // Static factory methods
    static create(option) {
        return new devinuxTreeView(option);
    }
    static remote(url, option) {
        return new devinuxTreeView({ ...option, ajax: true, url });
    }
    static rtl(option) {
        return new devinuxTreeView({ ...option, rtl: true });
    }
    static checkable(option) {
        return new devinuxTreeView({ ...option, showCheckboxes: true });
    }
}
//# sourceMappingURL=devinuxTreeView.js.map