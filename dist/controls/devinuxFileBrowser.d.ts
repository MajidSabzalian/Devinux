import { devinux, d } from '../base/devinux.js';
/**
 * DEVINUX COMPONENT INSTRUCTIONS
 *
 * Latest Changes:
 * - Created the FileBrowser component (devinuxFileBrowser), a Windows-Explorer
 *   style control: toolbar with breadcrumb + back/forward/up, tree sidebar with
 *   AJAX lazy loading, item grid/list with icons, multi-select and a picker
 *   mode for file dialogs.
 * - Upload queue: drag & drop files onto the browser or use "Insert file",
 *   per-file progress bars, cancel, retry and error states via `uploader`.
 * - Operations: new folder / new file with name prompt, rename, delete, move
 *   (drag & drop + cut/paste + API), open (files) and navigate (folders).
 * - Selection: single, multi (ctrl/shift/rubber band), checkbox mode and a
 *   picker mode that resolves to chosen file(s) with Accept filtering.
 * - Custom file-type icons: `fileTypes` maps extensions to icons and labels.
 * - Review fixes: inline `children` trees, REST `url` requests (GET query or
 *   POST JSON with an `action` field), recursive delete and local copy/cut/
 *   paste, folder-targeted create, visible-order selection, keyboard
 *   navigation, abortable lazy loads, drag & drop size validation, and a
 *   drop overlay that stays hidden without the site-wide [hidden] rule.
 *
 * Requirements:
 * - Keep devinuxFileBrowserOption defaults so the component works without
 *   options (a local in-memory provider is used when no `url`/`provider`).
 * - Keep the public API and the class member order of the toolkit:
 *   Options -> Properties -> Constructor -> Setters/Getters -> Public methods
 *   -> render() -> sample() -> Protected methods -> Private methods.
 * - All server interaction goes through `option.provider` (custom) or the
 *   REST-style `url` endpoints; the local provider keeps state in memory.
 * - Keep internal helpers private and insert all user text with textContent.
 * - Files and folder names are rendered as text only - never innerHTML.
 */
export type FileBrowserView = 'grid' | 'list';
export type FileBrowserDir = 'ltr' | 'rtl' | 'auto';
export type FileBrowserMethod = 'GET' | 'POST';
export type FileBrowserSelection = 'single' | 'multi';
export interface FileBrowserEntry {
    /** Unique id inside the browser (path-like or server key). */
    id: string;
    /** Display name, e.g. "report.pdf". */
    name: string;
    /** Directory when true, file when false. */
    folder: boolean;
    /** Parent folder id; null for the virtual root. */
    parentId: string | null;
    /** Size in bytes (files only). */
    size?: number;
    /** ISO date or timestamp of the last modification. */
    modified?: string | number;
    /** Extension without the dot, e.g. "pdf". */
    ext?: string;
    /** Overrides the icon resolved from `fileTypes`. */
    icon?: string;
    /** Arbitrary application payload. */
    data?: unknown;
    /** Marks a folder whose children load through AJAX on first open. */
    lazy?: boolean;
    /** Marks a non-loaded folder that has children (server hint). */
    hasChildren?: boolean;
    /** Inline child entries; indexed recursively in local mode. */
    children?: FileBrowserEntry[];
}
export interface FileBrowserUploadItem {
    /** Unique upload id. */
    id: string;
    /** File name. */
    name: string;
    /** File size in bytes. */
    size: number;
    /** Bytes transferred so far. */
    loaded: number;
    /** 0..100. */
    progress: number;
    /** Target folder id. */
    parentId: string | null;
    status: 'queued' | 'uploading' | 'done' | 'error' | 'canceled';
    error?: string;
    /** Raw File handle for cancel/retry. */
    file?: File;
}
export interface FileBrowserUploaded {
    /** Entry created by the server/local provider for the uploaded file. */
    entry: FileBrowserEntry;
    /** Completed upload item. */
    upload: FileBrowserUploadItem;
}
export interface FileBrowserUploadContext {
    /** The file being uploaded. */
    file: File;
    /** Destination folder id; null for root. */
    parentId: string | null;
    /** Report progress (0..100). */
    onProgress: (percent: number) => void;
    /** AbortSignal fired when the user cancels the upload. */
    signal: AbortSignal;
}
export type FileBrowserUploader = (context: FileBrowserUploadContext) => Promise<FileBrowserEntry | {
    entry?: FileBrowserEntry;
    id?: string;
    name?: string;
    folder?: boolean;
}>;
export interface FileBrowserFetchContext {
    /** Folder whose children are requested; null for the root. */
    parentId: string | null;
    /** Folder path as ids from root down to (and including) the folder. */
    path: string[];
    /** Signal passed to fetch so requests are cancelled safely. */
    signal: AbortSignal;
}
export type FileBrowserProvider = {
    /** Load children of a folder; required for AJAX providers. */
    list?: (context: FileBrowserFetchContext) => Promise<FileBrowserEntry[]>;
    /** Create a folder; return the created entry. */
    createFolder?: (parentId: string | null, name: string) => Promise<FileBrowserEntry>;
    /** Create an empty file; return the created entry. */
    createFile?: (parentId: string | null, name: string) => Promise<FileBrowserEntry>;
    /** Rename an entry; return the updated entry. */
    rename?: (id: string, name: string) => Promise<FileBrowserEntry>;
    /** Delete entries permanently. */
    remove?: (ids: string[]) => Promise<void>;
    /** Move entries into a folder. */
    move?: (ids: string[], targetId: string | null) => Promise<void>;
    /** Duplicate entries into a folder; return created entries when available. */
    copy?: (ids: string[], targetId: string | null) => Promise<FileBrowserEntry[] | void>;
};
export interface FileBrowserFileType {
    /** Extensions without the dot, e.g. ["jpg", "jpeg", "png"]. */
    extensions: string[];
    /** Font Awesome icon name (with or without `fa-` prefix). */
    icon: string;
    /** Optional accent color for the icon (any CSS color). */
    color?: string;
    /** Optional type label, e.g. "Image". */
    label?: string;
}
export interface FileBrowserPickerResult {
    /** Chosen file entries (empty when canceled). */
    files: FileBrowserEntry[];
    /** Chosen folder when `pickFolders` is enabled. */
    folder: FileBrowserEntry | null;
}
export type FileBrowserLogger = (level: 'debug' | 'info' | 'warn' | 'error', message: string, data?: unknown) => void;
export declare class devinuxFileBrowserOption {
    /** Initial folder tree (local mode). */
    items: FileBrowserEntry[];
    /** REST endpoint; requests send an `action` field (`list`, `createFolder`, `createFile`, `rename`, `remove`, `move`, `copy`) as GET query or POST JSON. */
    url: string | null;
    /** HTTP method for REST calls. */
    method: FileBrowserMethod;
    /** Fully custom data provider; takes precedence over `url`. */
    provider: FileBrowserProvider | null;
    /** Extra params merged into every request. */
    params: Record<string, string | number | boolean>;
    /** Custom upload handler; when null uploads are simulated locally. */
    uploader: FileBrowserUploader | null;
    /** Maximum upload size in bytes; 0 = unlimited. */
    maxFileSize: number;
    /** Restrict picked/uploaded files to these extensions (no dot); empty = all. */
    accept: string[];
    /** Show the folder tree sidebar. */
    showTree: boolean;
    /** Show the toolbar (navigation + actions). */
    showToolbar: boolean;
    /** Show the status bar (item count + selection info). */
    showStatusBar: boolean;
    /** Show the upload queue panel. */
    showUploads: boolean;
    /** Initial view mode. */
    view: FileBrowserView;
    /** Selection behaviour. */
    selection: FileBrowserSelection;
    /** Show a checkbox on every item. */
    showCheckboxes: boolean;
    /** Picker mode: clicking Open resolves chosen files and closes. */
    picker: boolean;
    /** Allow choosing folders in picker mode. */
    pickFolders: boolean;
    /** Allow drag & drop uploads from the OS. */
    allowDropUpload: boolean;
    /** Allow moving entries by dragging them onto folders. */
    allowDragMove: boolean;
    /** Show the "New" (create) menu button in the toolbar. */
    allowCreate: boolean;
    /** Show rename/delete/open operations. */
    allowOperations: boolean;
    /** Show hidden (dot-prefixed) entries. */
    showHidden: boolean;
    /** Custom file-type icon mapping, checked before the built-in table. */
    fileTypes: FileBrowserFileType[];
    /** Initial folder id. */
    currentId: string | null;
    /** Height of the browser ("auto" grows with content). */
    height: string;
    /** RTL layout. */
    rtl: boolean;
    /** Direction; 'auto' follows the document. */
    dir: FileBrowserDir;
    /** Enable devinux.logger diagnostics. */
    debug: boolean;
    /** Logger override. */
    logger: FileBrowserLogger | null;
    /** Fired after the item grid renders a new folder. */
    onNavigate?: (folder: FileBrowserEntry | null, entries: FileBrowserEntry[]) => void;
    /** Fired when the selection changes. */
    onSelect?: (selected: FileBrowserEntry[]) => void;
    /** Fired when the selection changes (alias). */
    onChange?: (selected: FileBrowserEntry[]) => void;
    /** Fired when a file is opened (double click / Open button). */
    onOpen?: (entry: FileBrowserEntry) => void;
    /** Fired when a folder is created. */
    onCreateFolder?: (entry: FileBrowserEntry) => void;
    /** Fired when a file is created. */
    onCreateFile?: (entry: FileBrowserEntry) => void;
    /** Fired when an entry is renamed. */
    onRename?: (entry: FileBrowserEntry, previousName: string) => void;
    /** Fired after entries are deleted. */
    onDelete?: (ids: string[]) => void;
    /** Fired after entries are moved. */
    onMove?: (ids: string[], targetId: string | null) => void;
    /** Fired after entries are copied. */
    onCopy?: (entries: FileBrowserEntry[], targetId: string | null) => void;
    /** Fired for every upload progress tick. */
    onUploadProgress?: (item: FileBrowserUploadItem) => void;
    /** Fired when an upload completes. */
    onUploaded?: (result: FileBrowserUploaded) => void;
    /** Fired when an upload fails or is canceled. */
    onUploadError?: (item: FileBrowserUploadItem) => void;
    /** Picker mode: user accepted the selection. */
    onPick?: (result: FileBrowserPickerResult) => void;
}
export declare class devinuxFileBrowser extends devinux {
    option: devinuxFileBrowserOption;
    private rootElement;
    private toolbarElement;
    private breadcrumbElement;
    private bodyElement;
    private treeElement;
    private gridElement;
    private statusElement;
    private uploadsElement;
    private uploadsListElement;
    private dropOverlayElement;
    private emptyElement;
    private entries;
    private childIndex;
    private loadedFolders;
    private lazyFolders;
    private currentId;
    private history;
    private historyIndex;
    private selected;
    private anchorId;
    private cutIds;
    private copiedIds;
    private uploads;
    private uploadSeq;
    private requestToken;
    private controllers;
    private destroyed;
    private contextMenu;
    private toolbarNavButtons;
    private viewToggleElement;
    private activeMenu;
    private menuCloser;
    private dragDepth;
    private focusId;
    constructor(option?: Partial<devinuxFileBrowserOption>);
    setItems(items: FileBrowserEntry[]): this;
    getItems(): FileBrowserEntry[];
    setHeight(height: string): this;
    getHeight(): string;
    setView(view: FileBrowserView): this;
    getView(): FileBrowserView;
    setSelection(selection: FileBrowserSelection): this;
    getSelection(): FileBrowserSelection;
    setCurrent(id: string | null): this;
    getCurrent(): FileBrowserEntry | null;
    getBreadcrumb(): FileBrowserEntry[];
    setAccept(accept: string[]): this;
    getAccept(): string[];
    setPicker(picker: boolean): this;
    isPicker(): boolean;
    setRtl(rtl: boolean): this;
    getRtl(): boolean;
    getSelected(): FileBrowserEntry[];
    setSelected(ids: string[]): this;
    clearSelection(): this;
    selectAll(): this;
    navigate(id: string | null, record?: boolean): this;
    goBack(): this;
    goForward(): this;
    goUp(): this;
    refresh(): this;
    createFolder(parentId?: string | null, name?: string): Promise<FileBrowserEntry | null>;
    createFile(parentId?: string | null, name?: string): Promise<FileBrowserEntry | null>;
    rename(id: string, name?: string): Promise<FileBrowserEntry | null>;
    /**
     * Delete entries.
     *
     * `remove(ids)` deletes the given entries and `remove()` deletes the current
     * selection, matching the documented FileBrowser API. The inherited
     * `d.remove()` (detach the rendered root) stays available through
     * `super.remove()` or `component.get$()?.remove()`.
     */
    remove(): this;
    remove(ids: string[]): Promise<void>;
    /**
     * Delete entries through the provider/url and update the view.
     */
    deleteEntries(ids?: string[]): Promise<void>;
    move(ids: string[], targetId: string | null): Promise<void>;
    copy(ids: string[], targetId?: string | null): Promise<FileBrowserEntry[]>;
    open(id: string): this;
    /** Upload local files into the current folder (the "Insert file" flow). */
    upload(files: FileList | File[]): Promise<void>;
    cancelUpload(uploadId: string): this;
    retryUpload(uploadId: string): this;
    getUploads(): FileBrowserUploadItem[];
    clearFinishedUploads(): this;
    /** Picker mode: resolve the current selection. */
    acceptPick(): FileBrowserPickerResult | null;
    destroy(): void;
    render(): d;
    sample(): d;
    protected bindEvents(): void;
    private buildToolbar;
    private renderBreadcrumb;
    private renderTree;
    private buildTreeNode;
    private renderGrid;
    private buildItem;
    private renderStatus;
    private renderUploads;
    private handleItemClick;
    private handleGridKeyDown;
    private paintSelection;
    private handleDragStart;
    private handleItemDrop;
    private bindDnd;
    private pickLocalFiles;
    private uploadInto;
    private enqueueFiles;
    private rejectUpload;
    private queueUpload;
    private runUpload;
    private simulateUpload;
    private detachUpload;
    private buildCreateMenu;
    private toggleMenu;
    private closeMenus;
    private buildContextMenu;
    private paste;
    private promptName;
    private iconButton;
    private textButton;
    private syncNavButtons;
    private syncViewButton;
    private clearDragFeedback;
    private indexItems;
    private addEntry;
    private detachEntry;
    private visibleEntries;
    private cloneInto;
    private copyName;
    private getChildren;
    private pushChild;
    private removeChild;
    private isDescendant;
    private uniqueId;
    private extOf;
    private fileTypeFor;
    private iconFor;
    private colorFor;
    private describeFile;
    private formatSize;
    private acceptsFile;
    private emitNavigate;
    private fireSelect;
    private log;
    private hasRemote;
    private loadFolder;
    private fetchFolderEntries;
    private extractEntries;
    private extractObject;
    private requestFromUrl;
    private getPathIds;
    private callCreateFolder;
    private callCreateFile;
    private callRename;
    private callRemove;
    private callMove;
    private normaliseCreated;
}
