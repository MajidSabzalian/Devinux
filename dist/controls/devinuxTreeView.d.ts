import { devinux, d } from '../base/devinux.js';
/**
 * DEVINUX COMPONENT INSTRUCTIONS
 *
 * Latest Changes:
 * - Added the TreeView component (devinuxTreeView) for hierarchical data with
 *   expand/collapse, icons, badges, selection, checkboxes and keyboard navigation.
 * - Added an AJAX data source: remote root loading, lazy loaded branches, URL or
 *   custom fetcher, request cancellation, loading/error states, retry and caching.
 * - Added RTL support, disabled nodes, events/callbacks, logging and a rich
 *   public API (expandAll, collapseAll, reload, reloadNode, add/update/remove node).
 *
 * Requirements:
 * - Keep devinuxTreeViewOption defaults so the component works without options.
 * - Keep the public API and the class member order of the toolkit.
 * - Remote mode must work with a URL, a custom `fetcher`, per-node URL/fetcher,
 *   `params` and `responseMapper`.
 * - Keep internal helpers private and insert all node text with textContent.
 */
export type TreeViewMethod = 'GET' | 'POST';
export type TreeViewDir = 'ltr' | 'rtl' | 'auto';
export interface TreeViewNode {
    /** Stable id used by selection, expansion, checkboxes and AJAX. */
    id: string;
    /** Visible label of the node. */
    text: string;
    /** Optional application value. */
    value?: string;
    /** Optional Font Awesome icon name, with or without the `fa-` prefix. */
    icon?: string;
    /** Optional small badge shown next to the label. */
    badge?: string | number;
    /** Initial expanded state for branches. */
    expanded?: boolean;
    /** Initial checked state when `showCheckboxes` is enabled. */
    checked?: boolean;
    /** Disables interaction with this node only. */
    disabled?: boolean;
    /** Marks a branch whose children are loaded through AJAX on first expand. */
    lazy?: boolean;
    /** Alternative way to mark a lazy branch (server hint). */
    hasChildren?: boolean;
    /** Per-node endpoint overriding `option.url` for lazy loading. */
    url?: string;
    /** Extra request parameters merged over `option.params` for this node. */
    params?: Record<string, string | number | boolean>;
    /** Per-node loader overriding `option.fetcher` for lazy loading. */
    fetcher?: TreeViewFetcher;
    /** Arbitrary application data kept with the node. */
    data?: unknown;
    /** Initial children. When omitted, the node is a leaf unless marked lazy. */
    children?: TreeViewNode[];
}
export interface TreeViewFetchContext {
    /** Node whose children are requested; null for the root request. */
    node: TreeViewNode | null;
    /** Id of the parent node; null for the root request. */
    parentId: string | null;
    /** Ancestor ids from the root down to (and including) the node. */
    path: string[];
    /** Signal passed to fetch so requests are cancelled safely. */
    signal: AbortSignal;
    /** Merged request parameters (`option.params` + node params). */
    params: Record<string, string | number | boolean>;
}
export type TreeViewResponse = TreeViewNode[] | {
    nodes?: TreeViewNode[];
    children?: TreeViewNode[];
    items?: TreeViewNode[];
    data?: TreeViewNode[];
};
export type TreeViewFetcher = (context: TreeViewFetchContext) => Promise<TreeViewResponse>;
export interface TreeViewLoadMeta {
    /** Parent id; null when the root was loaded. */
    parentId: string | null;
    /** Parent node; null when the root was loaded. */
    parent: TreeViewNode | null;
    /** Loaded nodes. */
    nodes: TreeViewNode[];
    /** Request duration in milliseconds. */
    duration: number;
}
export type TreeViewLogger = (level: 'debug' | 'info' | 'warn' | 'error', message: string, data?: unknown) => void;
export declare class devinuxTreeViewOption {
    items: TreeViewNode[];
    selectedId: string | null;
    expandedIds: string[];
    checkedIds: string[];
    showIcons: boolean;
    showCheckboxes: boolean;
    cascadeCheck: boolean;
    disabled: boolean;
    rtl: boolean;
    dir: TreeViewDir;
    className: string;
    style: Record<string, string>;
    ariaLabel: string;
    ajax: boolean;
    url: string;
    method: TreeViewMethod;
    fetcher: TreeViewFetcher | null;
    headers: Record<string, string>;
    params: Record<string, string | number | boolean>;
    credentials: RequestCredentials;
    nodeParam: string;
    responseMapper?: (data: unknown, context: TreeViewFetchContext) => TreeViewNode[];
    loadingText: string;
    errorText: string;
    emptyText: string;
    retryText: string;
    expandLabel: string;
    collapseLabel: string;
    logger?: TreeViewLogger;
    onSelect?: (node: TreeViewNode) => void;
    onExpand?: (node: TreeViewNode) => void;
    onCollapse?: (node: TreeViewNode) => void;
    onCheck?: (checkedIds: string[], node: TreeViewNode, checked: boolean) => void;
    onNodeClick?: (node: TreeViewNode, event: MouseEvent) => void;
    onLoad?: (meta: TreeViewLoadMeta) => void;
    onError?: (error: unknown, context: TreeViewFetchContext) => void;
}
export declare class devinuxTreeView extends devinux {
    option: devinuxTreeViewOption;
    private rootElement;
    private treeElement;
    private loaderElement;
    private loaderTextElement;
    private rootNodes;
    private records;
    private checkedNodes;
    private selectedId;
    private focusedId;
    private rootRemote;
    private rootLoaded;
    private rootLoading;
    private rootError;
    private requestToken;
    private controllers;
    private destroyed;
    constructor(option?: Partial<devinuxTreeViewOption>);
    setItems(items: TreeViewNode[]): this;
    getItems(): TreeViewNode[];
    setSelected(id: string | null): this;
    getSelected(): string | null;
    getSelectedNode(): TreeViewNode | null;
    setCheckedIds(ids: string[]): this;
    getCheckedIds(): string[];
    setExpandedIds(ids: string[]): this;
    getExpandedIds(): string[];
    setShowIcons(show: boolean): this;
    getShowIcons(): boolean;
    setShowCheckboxes(show: boolean): this;
    getShowCheckboxes(): boolean;
    setCascadeCheck(cascade: boolean): this;
    getCascadeCheck(): boolean;
    setDisabled(disabled: boolean): this;
    getDisabled(): boolean;
    setRtl(rtl: boolean): this;
    getRtl(): boolean;
    setAjax(ajax: boolean, url?: string): this;
    getAjax(): boolean;
    setUrl(url: string): this;
    getUrl(): string;
    setFetcher(fetcher: TreeViewFetcher | null): this;
    getFetcher(): TreeViewFetcher | null;
    expand(id: string): this;
    collapse(id: string): this;
    /**
     * Toggle a node.
     *
     * `toggle(id)` expands or collapses the node with that id. The inherited
     * `d.toggle(state?)` overload shows/hides the rendered tree root.
     */
    toggle(id: string): this;
    toggle(state?: boolean): d;
    expandAll(): this;
    collapseAll(): this;
    isExpanded(id: string): boolean;
    isChecked(id: string): boolean;
    getNode(id: string): TreeViewNode | null;
    getVisibleIds(): string[];
    addNode(node: TreeViewNode, parentId?: string | null): this;
    updateNode(id: string, patch: Partial<Omit<TreeViewNode, 'id'>>): this;
    removeNode(id: string): this;
    focus(): this;
    blur(): this;
    refresh(): void;
    reload(): this;
    reloadNode(id: string): this;
    render(): d;
    sample(): d;
    protected bindEvents(): void;
    destroy(): void;
    private resolvedDir;
    private buildRootClasses;
    private applyRootState;
    private updateLoader;
    private createRecord;
    private hasLazyMarker;
    private registerChildRecords;
    private removeRecordTree;
    private rebuildLocalRecords;
    private initializeCheckedState;
    private collectCheckedFlags;
    private rootRecords;
    private childRecords;
    private orderedRecords;
    private visibleRecords;
    private isBranch;
    private isDisabledNode;
    private serializeNode;
    private selectRecord;
    private updateSelectionDom;
    private notifyExpand;
    private notifyCollapse;
    private expandRecord;
    private collapseRecord;
    private expandDescendants;
    private toggleCheckFromUser;
    private addDescendantsChecked;
    private removeDescendantsChecked;
    private syncAncestors;
    private syncAllAncestors;
    private checkState;
    private hasCheckedDescendant;
    private normalizeIcon;
    private resolveIcon;
    private buildStatusRow;
    private buildRootMessage;
    private buildRecordElement;
    private toggleRecordFromUser;
    private renderTree;
    private rerender;
    private applyTabIndices;
    private findItemElement;
    private focusRecord;
    private handleFocusIn;
    private handleKeyDown;
    private createContext;
    private createRecordContext;
    private fetchNodes;
    private extractNodes;
    private requestRoot;
    private loadChildren;
    private abortKey;
    private abortAll;
    private isAbortError;
    private writeLog;
    static create(option?: Partial<devinuxTreeViewOption>): devinuxTreeView;
    static remote(url: string, option?: Partial<devinuxTreeViewOption>): devinuxTreeView;
    static rtl(option?: Partial<devinuxTreeViewOption>): devinuxTreeView;
    static checkable(option?: Partial<devinuxTreeViewOption>): devinuxTreeView;
}
