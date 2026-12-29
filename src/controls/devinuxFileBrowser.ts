// Devinux UI Toolkit - FileBrowser Component
// Windows-Explorer-like file browser with AJAX lazy loading, upload queue,
// drag & drop, selection modes, context menu actions and custom file icons.

import { devinux, d } from '../base/devinux.js';
import { devinuxContextMenu, type ContextMenuItem } from './devinuxContextMenu.js';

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

// ============================================================================
// Types
// ============================================================================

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

export type FileBrowserLogger = (
  level: 'debug' | 'info' | 'warn' | 'error',
  message: string,
  data?: unknown
) => void;

interface UploadController {
  item: FileBrowserUploadItem;
  controller: AbortController;
  row: HTMLElement | null;
  bar: HTMLElement | null;
}

interface InternalProvider {
  children: Map<string | null, FileBrowserEntry[]>;
  byId: Map<string, FileBrowserEntry>;
  seeded: Set<string | null>;
}

// ============================================================================
// Option
// ============================================================================

export class devinuxFileBrowserOption {
  /** Initial folder tree (local mode). */
  public items: FileBrowserEntry[] = [];
  /** REST endpoint; requests send an `action` field (`list`, `createFolder`, `createFile`, `rename`, `remove`, `move`, `copy`) as GET query or POST JSON. */
  public url: string | null = null;
  /** HTTP method for REST calls. */
  public method: FileBrowserMethod = 'GET';
  /** Fully custom data provider; takes precedence over `url`. */
  public provider: FileBrowserProvider | null = null;
  /** Extra params merged into every request. */
  public params: Record<string, string | number | boolean> = {};
  /** Custom upload handler; when null uploads are simulated locally. */
  public uploader: FileBrowserUploader | null = null;
  /** Maximum upload size in bytes; 0 = unlimited. */
  public maxFileSize: number = 0;
  /** Restrict picked/uploaded files to these extensions (no dot); empty = all. */
  public accept: string[] = [];
  /** Show the folder tree sidebar. */
  public showTree: boolean = true;
  /** Show the toolbar (navigation + actions). */
  public showToolbar: boolean = true;
  /** Show the status bar (item count + selection info). */
  public showStatusBar: boolean = true;
  /** Show the upload queue panel. */
  public showUploads: boolean = true;
  /** Initial view mode. */
  public view: FileBrowserView = 'grid';
  /** Selection behaviour. */
  public selection: FileBrowserSelection = 'multi';
  /** Show a checkbox on every item. */
  public showCheckboxes: boolean = false;
  /** Picker mode: clicking Open resolves chosen files and closes. */
  public picker: boolean = false;
  /** Allow choosing folders in picker mode. */
  public pickFolders: boolean = false;
  /** Allow drag & drop uploads from the OS. */
  public allowDropUpload: boolean = true;
  /** Allow moving entries by dragging them onto folders. */
  public allowDragMove: boolean = true;
  /** Show the "New" (create) menu button in the toolbar. */
  public allowCreate: boolean = true;
  /** Show rename/delete/open operations. */
  public allowOperations: boolean = true;
  /** Show hidden (dot-prefixed) entries. */
  public showHidden: boolean = false;
  /** Custom file-type icon mapping, checked before the built-in table. */
  public fileTypes: FileBrowserFileType[] = [];
  /** Initial folder id. */
  public currentId: string | null = null;
  /** Height of the browser ("auto" grows with content). */
  public height: string = '26rem';
  /** RTL layout. */
  public rtl: boolean = false;
  /** Direction; 'auto' follows the document. */
  public dir: FileBrowserDir = 'auto';
  /** Enable devinux.logger diagnostics. */
  public debug: boolean = false;
  /** Logger override. */
  public logger: FileBrowserLogger | null = null;

  // Events
  /** Fired after the item grid renders a new folder. */
  public onNavigate?: (folder: FileBrowserEntry | null, entries: FileBrowserEntry[]) => void;
  /** Fired when the selection changes. */
  public onSelect?: (selected: FileBrowserEntry[]) => void;
  /** Fired when the selection changes (alias). */
  public onChange?: (selected: FileBrowserEntry[]) => void;
  /** Fired when a file is opened (double click / Open button). */
  public onOpen?: (entry: FileBrowserEntry) => void;
  /** Fired when a folder is created. */
  public onCreateFolder?: (entry: FileBrowserEntry) => void;
  /** Fired when a file is created. */
  public onCreateFile?: (entry: FileBrowserEntry) => void;
  /** Fired when an entry is renamed. */
  public onRename?: (entry: FileBrowserEntry, previousName: string) => void;
  /** Fired after entries are deleted. */
  public onDelete?: (ids: string[]) => void;
  /** Fired after entries are moved. */
  public onMove?: (ids: string[], targetId: string | null) => void;
  /** Fired after entries are copied. */
  public onCopy?: (entries: FileBrowserEntry[], targetId: string | null) => void;
  /** Fired for every upload progress tick. */
  public onUploadProgress?: (item: FileBrowserUploadItem) => void;
  /** Fired when an upload completes. */
  public onUploaded?: (result: FileBrowserUploaded) => void;
  /** Fired when an upload fails or is canceled. */
  public onUploadError?: (item: FileBrowserUploadItem) => void;
  /** Picker mode: user accepted the selection. */
  public onPick?: (result: FileBrowserPickerResult) => void;
}

// ============================================================================
// Component
// ============================================================================

export class devinuxFileBrowser extends devinux {
  // Options
  public option: devinuxFileBrowserOption = new devinuxFileBrowserOption();

  // Elements
  private rootElement: HTMLElement | null = null;
  private toolbarElement: HTMLElement | null = null;
  private breadcrumbElement: HTMLElement | null = null;
  private bodyElement: HTMLElement | null = null;
  private treeElement: HTMLElement | null = null;
  private gridElement: HTMLElement | null = null;
  private statusElement: HTMLElement | null = null;
  private uploadsElement: HTMLElement | null = null;
  private uploadsListElement: HTMLElement | null = null;
  private dropOverlayElement: HTMLElement | null = null;
  private emptyElement: HTMLElement | null = null;

  // State
  private entries: Map<string, FileBrowserEntry> = new Map();
  private childIndex: Map<string | null, string[]> = new Map();
  private loadedFolders: Set<string | null> = new Set();
  private lazyFolders: Set<string> = new Set();
  private currentId: string | null = null;
  private history: Array<string | null> = [];
  private historyIndex: number = -1;
  private selected: Set<string> = new Set();
  private anchorId: string | null = null;
  private cutIds: Set<string> = new Set();
  private copiedIds: Set<string> = new Set();
  private uploads: Map<string, UploadController> = new Map();
  private uploadSeq: number = 0;
  private requestToken: number = 0;
  private controllers: Map<string, AbortController> = new Map();
  private destroyed: boolean = false;
  private contextMenu: devinuxContextMenu | null = null;
  private toolbarNavButtons: { back: HTMLButtonElement; forward: HTMLButtonElement; up: HTMLButtonElement } | null = null;
  private viewToggleElement: HTMLButtonElement | null = null;
  private activeMenu: HTMLElement | null = null;
  private menuCloser: ((event: MouseEvent) => void) | null = null;
  private dragDepth: number = 0;
  private focusId: string | null = null;

  public constructor(option?: Partial<devinuxFileBrowserOption>) {
    super('filebrowser');

    if (option) {
      Object.assign(this.option, option);
    }

    if (this.option.method !== 'POST') {
      this.option.method = 'GET';
    }

    if (this.option.dir !== 'ltr' && this.option.dir !== 'rtl') {
      this.option.dir = 'auto';
    }

    this.option.accept = this.option.accept
      .map(value => String(value).replace(/^\./, '').toLowerCase())
      .filter(Boolean);

    this.indexItems(this.option.items, null);
    this.currentId = this.option.currentId;
    this.history = [this.currentId];
    this.historyIndex = 0;
  }

  // ==========================================================================
  // Setters & Getters
  // ==========================================================================

  public setItems(items: FileBrowserEntry[]): this {
    this.uploads.forEach(controller => controller.controller.abort());
    this.uploads.clear();
    this.controllers.forEach(controller => controller.abort());
    this.controllers.clear();
    this.requestToken += 1;
    this.focusId = null;
    this.entries.clear();
    this.childIndex.clear();
    this.loadedFolders.clear();
    this.lazyFolders.clear();
    this.selected.clear();
    this.cutIds.clear();
    this.copiedIds.clear();
    this.anchorId = null;
    this.currentId = null;
    this.history = [];
    this.historyIndex = -1;
    this.indexItems(items, null);
    this.navigate(null, true);
    return this;
  }

  public getItems(): FileBrowserEntry[] {
    return this.getChildren(null);
  }

  public setHeight(height: string): this {
    this.option.height = height;
    if (this.rootElement) {
      this.rootElement.style.height = height;
    }
    return this;
  }

  public getHeight(): string {
    return this.option.height;
  }

  public setView(view: FileBrowserView): this {
    this.option.view = view === 'list' ? 'list' : 'grid';
    if (this.gridElement) {
      this.gridElement.classList.toggle('devinux-filebrowser__grid--list', this.option.view === 'list');
    }
    this.syncViewButton();
    this.renderStatus();
    return this;
  }

  public getView(): FileBrowserView {
    return this.option.view;
  }

  public setSelection(selection: FileBrowserSelection): this {
    this.option.selection = selection === 'single' ? 'single' : 'multi';
    if (this.selected.size > 1 && this.option.selection === 'single') {
      const first = this.selected.values().next().value as string;
      this.selected.clear();
      this.selected.add(first);
      this.renderGrid();
      this.fireSelect();
    }
    return this;
  }

  public getSelection(): FileBrowserSelection {
    return this.option.selection;
  }

  public setCurrent(id: string | null): this {
    this.navigate(id, true);
    return this;
  }

  public getCurrent(): FileBrowserEntry | null {
    return this.currentId ? this.entries.get(this.currentId) ?? null : null;
  }

  public getBreadcrumb(): FileBrowserEntry[] {
    const path: FileBrowserEntry[] = [];
    let id = this.currentId;
    while (id) {
      const entry = this.entries.get(id);
      if (!entry) break;
      path.unshift(entry);
      id = entry.parentId;
    }
    return path;
  }

  public setAccept(accept: string[]): this {
    this.option.accept = accept.map(value => value.replace(/^\./, '').toLowerCase());
    return this;
  }

  public getAccept(): string[] {
    return [...this.option.accept];
  }

  public setPicker(picker: boolean): this {
    this.option.picker = picker;
    return this;
  }

  public isPicker(): boolean {
    return this.option.picker;
  }

  public setRtl(rtl: boolean): this {
    this.option.rtl = rtl;
    if (this.rootElement) {
      this.rootElement.classList.toggle('devinux-filebrowser--rtl', rtl);
      this.rootElement.setAttribute('dir', rtl ? 'rtl' : 'ltr');
    }
    this.contextMenu?.setRtl(rtl);
    return this;
  }

  public getRtl(): boolean {
    return this.option.rtl;
  }

  // ==========================================================================
  // Public methods
  // ==========================================================================

  public getSelected(): FileBrowserEntry[] {
    const result: FileBrowserEntry[] = [];
    this.selected.forEach(id => {
      const entry = this.entries.get(id);
      if (entry) result.push(entry);
    });
    return result;
  }

  public setSelected(ids: string[]): this {
    this.selected.clear();
    ids.forEach(id => {
      if (this.entries.has(id)) this.selected.add(id);
    });
    if (this.option.selection === 'single' && this.selected.size > 1) {
      const first = this.selected.values().next().value as string;
      this.selected.clear();
      this.selected.add(first);
    }
    this.renderGrid();
    this.fireSelect();
    return this;
  }

  public clearSelection(): this {
    this.selected.clear();
    this.renderGrid();
    this.fireSelect();
    return this;
  }

  public selectAll(): this {
    if (this.option.selection !== 'multi') return this;
    this.visibleEntries().forEach(entry => this.selected.add(entry.id));
    this.renderGrid();
    this.fireSelect();
    return this;
  }

  public navigate(id: string | null, record: boolean = true): this {
    if (id !== null) {
      const target = this.entries.get(id);
      if (!target || !target.folder) return this;
    }

    if (record && (this.historyIndex < 0 || this.history[this.historyIndex] !== id)) {
      this.history = this.history.slice(0, this.historyIndex + 1);
      this.history.push(id);
      this.historyIndex = this.history.length - 1;
    }

    const hadSelection = this.selected.size > 0;
    this.currentId = id;
    this.selected.clear();
    this.anchorId = null;
    this.focusId = null;

    this.renderBreadcrumb();
    this.renderTree();
    this.renderGrid();
    if (hadSelection) this.fireSelect();

    if (this.rootElement) {
      if (!this.loadedFolders.has(id)) {
        if (this.hasRemote()) {
          this.loadFolder(id);
          return this;
        }
        this.loadedFolders.add(id);
      }
      this.emitNavigate();
    } else if (!this.hasRemote()) {
      this.loadedFolders.add(id);
    }

    return this;
  }

  public goBack(): this {
    if (this.historyIndex > 0) {
      this.historyIndex -= 1;
      this.navigate(this.history[this.historyIndex], false);
    }
    return this;
  }

  public goForward(): this {
    if (this.historyIndex < this.history.length - 1) {
      this.historyIndex += 1;
      this.navigate(this.history[this.historyIndex], false);
    }
    return this;
  }

  public goUp(): this {
    const current = this.getCurrent();
    this.navigate(current ? current.parentId : null, true);
    return this;
  }

  public refresh(): this {
    if (!this.rootElement) return this;
    if (this.hasRemote()) {
      this.loadFolder(this.currentId, true);
      return this;
    }
    this.loadedFolders.add(this.currentId);
    this.renderBreadcrumb();
    this.renderTree();
    this.renderGrid();
    this.emitNavigate();
    return this;
  }

  public async createFolder(parentId?: string | null, name?: string): Promise<FileBrowserEntry | null> {
    const target = parentId === undefined ? this.currentId : parentId;
    if (target !== null) {
      const parent = this.entries.get(target);
      if (!parent || !parent.folder) return null;
    }

    const folderName = (name ?? this.promptName('New folder', 'folder'))?.trim();
    if (!folderName) return null;

    try {
      const created = await this.callCreateFolder(target, folderName);
      const entry: FileBrowserEntry = {
        ...created,
        id: created.id || this.uniqueId(folderName),
        name: created.name || folderName,
        folder: true,
        parentId: target,
        hasChildren: false
      };
      delete entry.children;
      this.addEntry(entry);
      this.loadedFolders.add(entry.id);
      if (this.currentId === target) this.renderGrid();
      this.renderTree();
      this.option.onCreateFolder?.(entry);
      this.trigger('createfolder', { entry });
      this.log('info', 'folder created', entry);
      return entry;
    } catch (error) {
      this.log('error', 'create folder failed', error);
      return null;
    }
  }

  public async createFile(parentId?: string | null, name?: string): Promise<FileBrowserEntry | null> {
    const target = parentId === undefined ? this.currentId : parentId;
    if (target !== null) {
      const parent = this.entries.get(target);
      if (!parent || !parent.folder) return null;
    }

    const fileName = (name ?? this.promptName('New file', 'file'))?.trim();
    if (!fileName) return null;

    try {
      const created = await this.callCreateFile(target, fileName);
      const entry: FileBrowserEntry = {
        ...created,
        id: created.id || this.uniqueId(fileName),
        name: created.name || fileName,
        folder: false,
        parentId: target,
        size: created.size ?? 0,
        modified: created.modified ?? Date.now(),
        ext: this.extOf(created.name || fileName)
      };
      delete entry.children;
      this.addEntry(entry);
      if (this.currentId === target) this.renderGrid();
      this.renderTree();
      this.option.onCreateFile?.(entry);
      this.trigger('createfile', { entry });
      this.log('info', 'file created', entry);
      return entry;
    } catch (error) {
      this.log('error', 'create file failed', error);
      return null;
    }
  }

  public async rename(id: string, name?: string): Promise<FileBrowserEntry | null> {
    const entry = this.entries.get(id);
    if (!entry || !this.option.allowOperations) return null;

    const nextName = (name ?? this.promptName('Rename', 'rename', entry.name))?.trim();
    if (!nextName || nextName === entry.name) return null;

    try {
      const updated = await this.callRename(id, nextName);
      const current = this.entries.get(id);
      if (!current) return null;
      const previous = current.name;
      const finalName = (updated?.name || nextName).trim();
      current.name = finalName;
      current.ext = this.extOf(finalName);
      if (updated?.icon) current.icon = updated.icon;
      if (this.currentId === current.parentId) this.renderGrid();
      this.renderBreadcrumb();
      this.renderTree();
      this.option.onRename?.(current, previous);
      this.trigger('rename', { entry: current, previousName: previous });
      return current;
    } catch (error) {
      this.log('error', 'rename failed', error);
      return null;
    }
  }

  /**
   * Delete entries.
   *
   * `remove(ids)` deletes the given entries and `remove()` deletes the current
   * selection, matching the documented FileBrowser API. The inherited
   * `d.remove()` (detach the rendered root) stays available through
   * `super.remove()` or `component.get$()?.remove()`.
   */
  public remove(): this;
  public remove(ids: string[]): Promise<void>;
  public remove(ids?: string[]): this | Promise<void> {
    if (!ids) {
      void this.deleteEntries();
      return this;
    }
    return this.deleteEntries(ids);
  }

  /**
   * Delete entries through the provider/url and update the view.
   */
  public async deleteEntries(ids?: string[]): Promise<void> {
    if (!this.option.allowOperations) return;
    const target = (ids ?? [...this.selected]).filter(id => this.entries.has(id));
    if (!target.length) return;

    const currentEntry = this.currentId ? this.entries.get(this.currentId) : null;
    const removingCurrent = !!this.currentId && target.includes(this.currentId);
    const fallbackParent = currentEntry ? currentEntry.parentId : null;

    try {
      await this.callRemove(target);
      target.forEach(id => this.detachEntry(id));
      if (removingCurrent) {
        this.navigate(fallbackParent, false);
      } else {
        this.renderGrid();
        if (this.rootElement) {
          this.renderTree();
          this.renderBreadcrumb();
        }
        this.fireSelect();
      }
      this.option.onDelete?.(target);
      this.trigger('delete', { ids: target });
    } catch (error) {
      this.log('error', 'delete failed', error);
    }
  }

  public async move(ids: string[], targetId: string | null): Promise<void> {
    if (targetId !== null) {
      const target = this.entries.get(targetId);
      if (!target || !target.folder) return;
    }

    const moving = Array.from(new Set(ids)).filter(id => {
      const entry = this.entries.get(id);
      return !!entry && id !== targetId && entry.parentId !== targetId && !this.isDescendant(targetId, id);
    });
    if (!moving.length) return;

    try {
      await this.callMove(moving, targetId);
      moving.forEach(id => {
        const entry = this.entries.get(id);
        if (!entry) return;
        this.removeChild(entry.parentId, id);
        entry.parentId = targetId;
        this.pushChild(targetId, id);
        this.cutIds.delete(id);
      });
      if (!this.rootElement) {
        this.option.onMove?.(moving, targetId);
        this.trigger('move', { ids: moving, targetId });
        return;
      }

      let selectionChanged = false;
      moving.forEach(id => {
        const entry = this.entries.get(id);
        if (entry && entry.parentId !== this.currentId && this.selected.delete(id)) {
          selectionChanged = true;
        }
      });
      if (this.anchorId && !this.selected.has(this.anchorId)) this.anchorId = null;

      this.renderTree();
      this.renderGrid();
      if (selectionChanged) this.fireSelect();
      this.option.onMove?.(moving, targetId);
      this.trigger('move', { ids: moving, targetId });
    } catch (error) {
      this.log('error', 'move failed', error);
    }
  }

  public async copy(ids: string[], targetId: string | null = this.currentId): Promise<FileBrowserEntry[]> {
    if (targetId !== null) {
      const target = this.entries.get(targetId);
      if (!target || !target.folder) return [];
    }

    const sources = Array.from(new Set(ids))
      .map(id => this.entries.get(id))
      .filter((entry): entry is FileBrowserEntry => !!entry)
      .filter(entry => entry.id !== targetId && !this.isDescendant(targetId, entry.id));
    if (!sources.length) return [];

    try {
      let created: FileBrowserEntry[] = [];
      if (this.option.provider?.copy) {
        const result = await this.option.provider.copy(sources.map(entry => entry.id), targetId);
        if (Array.isArray(result)) created = result;
      } else if (this.option.url) {
        const result = await this.requestFromUrl('copy', { ids: sources.map(entry => entry.id), targetId });
        created = this.extractEntries(result);
      } else {
        created = sources.map(source => this.cloneInto(source, targetId));
      }

      if (created.length && (this.option.provider?.copy || this.option.url)) {
        const owned = created.map(entry => {
          const normalized: FileBrowserEntry = { ...entry, parentId: targetId };
          this.addEntry(normalized);
          return normalized;
        });
        created = owned;
      }

      if (this.rootElement) {
        if (!created.length && (this.option.provider?.copy || this.option.url)) {
          this.loadedFolders.delete(targetId);
          if (targetId === this.currentId) this.loadFolder(targetId, true);
        } else {
          this.renderTree();
          this.renderGrid();
        }
      }

      if (created.length) {
        this.option.onCopy?.(created, targetId);
        this.trigger('copy', { entries: created, targetId });
      }
      return created;
    } catch (error) {
      this.log('error', 'copy failed', error);
      return [];
    }
  }

  public open(id: string): this {
    const entry = this.entries.get(id);
    if (!entry) return this;

    if (entry.folder) {
      this.navigate(id, true);
      return this;
    }

    this.option.onOpen?.(entry);
    this.trigger('open', { entry });
    return this;
  }

  /** Upload local files into the current folder (the "Insert file" flow). */
  public upload(files: FileList | File[]): Promise<void> {
    return this.enqueueFiles(files, this.currentId);
  }

  public cancelUpload(uploadId: string): this {
    const controller = this.uploads.get(uploadId);
    if (!controller) return this;
    controller.controller.abort();
    return this;
  }

  public retryUpload(uploadId: string): this {
    const controller = this.uploads.get(uploadId);
    if (!controller || controller.item.status !== 'error' || !controller.item.file) return this;
    const file = controller.item.file;
    const parentId = controller.item.parentId;
    this.detachUpload(uploadId);
    void this.enqueueFiles([file], parentId);
    return this;
  }

  public getUploads(): FileBrowserUploadItem[] {
    return Array.from(this.uploads.values()).map(controller => controller.item);
  }

  public clearFinishedUploads(): this {
    Array.from(this.uploads.entries()).forEach(([id, controller]) => {
      const status = controller.item.status;
      if (status === 'done' || status === 'canceled' || status === 'error') {
        this.detachUpload(id);
      }
    });
    return this;
  }

  /** Picker mode: resolve the current selection. */
  public acceptPick(): FileBrowserPickerResult | null {
    if (!this.option.picker) return null;

    const selected = this.getSelected();
    const files = selected.filter(entry => !entry.folder && this.acceptsFile(entry.name));
    const folder = this.option.pickFolders
      ? selected.find(entry => entry.folder) ?? null
      : null;

    const result: FileBrowserPickerResult = { files, folder };
    this.option.onPick?.(result);
    this.trigger('pick', result);
    return result;
  }

  public destroy(): void {
    this.destroyed = true;
    this.closeMenus();
    this.uploads.forEach(controller => controller.controller.abort());
    this.uploads.clear();
    this.controllers.forEach(controller => controller.abort());
    this.controllers.clear();
    this.entries.clear();
    this.childIndex.clear();
    this.selected.clear();
    this.cutIds.clear();
    this.copiedIds.clear();
    this.contextMenu?.destroy();
    this.contextMenu = null;
    this.rootElement = null;
    this.toolbarElement = null;
    this.breadcrumbElement = null;
    this.bodyElement = null;
    this.treeElement = null;
    this.gridElement = null;
    this.statusElement = null;
    this.uploadsElement = null;
    this.uploadsListElement = null;
    this.dropOverlayElement = null;
    this.emptyElement = null;
    this.toolbarNavButtons = null;
    this.viewToggleElement = null;
    super.destroy();
  }

  // ==========================================================================
  // Render
  // ==========================================================================

  public render(): d {
    if (this.rootElement) {
      return new d(this.rootElement);
    }

    this.destroyed = false;

    const root = document.createElement('div');
    root.id = this.id;
    root.className = 'devinux-filebrowser' + (this.option.rtl ? ' devinux-filebrowser--rtl' : '');
    root.dataset.type = this.classid;
    root.setAttribute('dir', this.option.rtl ? 'rtl' : (this.option.dir === 'rtl' ? 'rtl' : 'ltr'));
    root.style.height = this.option.height;

    if (this.option.showToolbar) root.appendChild(this.buildToolbar());
    if (this.option.showTree) {
      this.bodyElement = document.createElement('div');
      this.bodyElement.className = 'devinux-filebrowser__body';
      root.appendChild(this.bodyElement);
    }

    const main = this.option.showTree ? document.createElement('div') : null;
    if (main) {
      main.className = 'devinux-filebrowser__main';
      this.bodyElement!.appendChild(main);
    }

    this.gridElement = document.createElement('div');
    this.gridElement.className = 'devinux-filebrowser__grid' +
      (this.option.view === 'list' ? ' devinux-filebrowser__grid--list' : '');
    this.gridElement.setAttribute('role', 'listbox');
    this.gridElement.setAttribute('aria-label', 'Files');
    this.gridElement.tabIndex = 0;
    (main ?? root).appendChild(this.gridElement);

    this.emptyElement = document.createElement('div');
    this.emptyElement.className = 'devinux-filebrowser__empty';
    this.emptyElement.hidden = true;
    (main ?? root).appendChild(this.emptyElement);

    if (this.option.showTree) {
      this.treeElement = document.createElement('div');
      this.treeElement.className = 'devinux-filebrowser__tree';
      this.treeElement.setAttribute('role', 'tree');
      this.bodyElement!.prepend(this.treeElement);
    }

    if (this.option.showUploads) {
      const uploads = document.createElement('div');
      uploads.className = 'devinux-filebrowser__uploads';
      uploads.hidden = true;

      const uploadsHead = document.createElement('div');
      uploadsHead.className = 'devinux-filebrowser__uploads-head';
      const uploadsTitle = document.createElement('span');
      uploadsTitle.textContent = 'Uploads';
      const clearBtn = this.iconButton('broom', 'Clear finished', () => this.clearFinishedUploads());
      uploadsHead.append(uploadsTitle, clearBtn);

      this.uploadsListElement = document.createElement('div');
      this.uploadsListElement.className = 'devinux-filebrowser__uploads-list';

      uploads.append(uploadsHead, this.uploadsListElement);
      this.uploadsElement = uploads;
      (main ?? root).appendChild(uploads);
    }

    if (this.option.showStatusBar) {
      this.statusElement = document.createElement('div');
      this.statusElement.className = 'devinux-filebrowser__status';
      root.appendChild(this.statusElement);
    }

    this.dropOverlayElement = document.createElement('div');
    this.dropOverlayElement.className = 'devinux-filebrowser__drop';
    this.dropOverlayElement.hidden = true;
    root.appendChild(this.dropOverlayElement);

    this.rootElement = root;
    this.$element = new d(root);

    this.initialize();

    this.renderBreadcrumb();
    this.renderTree();
    this.renderGrid();
    this.bindDnd();
    this.buildContextMenu();

    if (!this.loadedFolders.has(this.currentId)) {
      const hasCached = (this.childIndex.get(this.currentId)?.length ?? 0) > 0;
      if (this.hasRemote() && !hasCached) {
        this.loadFolder(this.currentId);
      } else {
        this.loadedFolders.add(this.currentId);
      }
    }

    return this.$element;
  }

  // Sample
  public sample(): d {
    const docs: FileBrowserEntry = {
      id: 'docs',
      name: 'Documents',
      folder: true,
      parentId: null,
      hasChildren: true,
      children: [
        { id: 'sample-plan', name: 'plan.docx', folder: false, parentId: 'docs', size: 18200, modified: Date.now() },
        { id: 'sample-budget', name: 'budget.xlsx', folder: false, parentId: 'docs', size: 9400, modified: Date.now() }
      ]
    };
    const imgs: FileBrowserEntry = {
      id: 'imgs',
      name: 'Pictures',
      folder: true,
      parentId: null,
      hasChildren: true,
      children: [
        { id: 'sample-logo', name: 'logo.svg', folder: false, parentId: 'imgs', size: 9421, modified: Date.now() }
      ]
    };
    return new devinuxFileBrowser({
      height: '24rem',
      items: [
        docs,
        imgs,
        { id: 'readme', name: 'README.md', folder: false, parentId: null, size: 2048, modified: Date.now() },
        { id: 'logo', name: 'logo.svg', folder: false, parentId: null, size: 9421, modified: Date.now() }
      ]
    }).render();
  }

  // ==========================================================================
  // Protected methods
  // ==========================================================================

  protected bindEvents(): void {
    this.gridElement?.addEventListener('keydown', event => this.handleGridKeyDown(event as KeyboardEvent));
  }

  // ==========================================================================
  // Private methods - structure
  // ==========================================================================

  private buildToolbar(): HTMLElement {
    const toolbar = document.createElement('div');
    toolbar.className = 'devinux-filebrowser__toolbar';

    const nav = document.createElement('div');
    nav.className = 'devinux-filebrowser__nav';

    const back = this.iconButton('arrow-left', 'Back', () => this.goBack());
    const forward = this.iconButton('arrow-right', 'Forward', () => this.goForward());
    const up = this.iconButton('arrow-up', 'Up', () => this.goUp());
    const refresh = this.iconButton('rotate', 'Refresh', () => this.refresh());
    nav.append(back, forward, up, refresh);
    this.toolbarNavButtons = { back, forward, up };

    const crumb = document.createElement('div');
    crumb.className = 'devinux-filebrowser__breadcrumb';
    nav.appendChild(crumb);
    this.breadcrumbElement = crumb;

    toolbar.appendChild(nav);

    if (this.option.allowCreate || this.option.allowOperations) {
      const actions = document.createElement('div');
      actions.className = 'devinux-filebrowser__actions';

      if (this.option.allowCreate) {
        const newBtn = this.textButton('plus', 'New', () => {
          if (this.activeMenu) {
            this.closeMenus();
            return;
          }
          this.toggleMenu(this.buildCreateMenu(), newBtn);
        });
        newBtn.classList.add('devinux-filebrowser__btn--primary');
        actions.appendChild(newBtn);
      }

      const insertBtn = this.textButton('file-arrow-up', 'Insert file', () => this.pickLocalFiles());
      actions.appendChild(insertBtn);

      if (this.option.allowOperations) {
        const renameBtn = this.textButton('i-cursor', 'Rename', () => {
          const first = this.getSelected()[0];
          if (first) this.rename(first.id);
        });
        const deleteBtn = this.textButton('trash', 'Delete', () => { void this.deleteEntries(); });
        const viewBtn = this.iconButton(this.option.view === 'grid' ? 'list' : 'grip', 'Toggle view', () => {
          this.setView(this.option.view === 'grid' ? 'list' : 'grid');
        });
        this.viewToggleElement = viewBtn;
        actions.append(renameBtn, deleteBtn, viewBtn);
      }

      if (this.option.picker) {
        const acceptBtn = this.textButton('check', 'Open', () => this.acceptPick());
        acceptBtn.classList.add('devinux-filebrowser__btn--primary');
        actions.appendChild(acceptBtn);
      }

      toolbar.appendChild(actions);
    }

    this.toolbarElement = toolbar;
    return toolbar;
  }

  private renderBreadcrumb(): void {
    if (!this.breadcrumbElement) return;
    const crumb = this.breadcrumbElement;
    crumb.textContent = '';

    const home = document.createElement('button');
    home.type = 'button';
    home.className = 'devinux-filebrowser__crumb';
    home.textContent = 'Home';
    home.addEventListener('click', () => this.navigate(null));
    crumb.appendChild(home);

    this.getBreadcrumb().forEach(entry => {
      const sep = document.createElement('i');
      sep.className = 'fa fa-chevron-right devinux-filebrowser__crumb-sep';
      sep.setAttribute('aria-hidden', 'true');
      crumb.appendChild(sep);

      const part = document.createElement('button');
      part.type = 'button';
      part.className = 'devinux-filebrowser__crumb';
      part.textContent = entry.name;
      part.addEventListener('click', () => this.navigate(entry.id));
      crumb.appendChild(part);
    });
  }

  private renderTree(): void {
    if (!this.treeElement) return;
    const tree = this.treeElement;
    tree.textContent = '';

    const branch = (parentId: string | null, depth: number): void => {
      const ids = this.childIndex.get(parentId) || [];
      ids
        .map(id => this.entries.get(id)!)
        .filter(entry => entry.folder)
        .forEach(entry => {
          tree.appendChild(this.buildTreeNode(entry, depth));
          if (entry.id === this.currentId || this.isDescendant(this.currentId, entry.id)) {
            branch(entry.id, depth + 1);
          }
        });
    };

    branch(null, 0);
  }

  private buildTreeNode(entry: FileBrowserEntry, depth: number): HTMLElement {
    const row = document.createElement('div');
    row.className = 'devinux-filebrowser__tree-row' +
      (entry.id === this.currentId ? ' is-active' : '') +
      (this.lazyFolders.has(entry.id) ? ' is-lazy' : '');
    row.style.paddingInlineStart = (depth * 14 + 8) + 'px';
    row.setAttribute('role', 'treeitem');
    row.tabIndex = -1;
    row.dataset.id = entry.id;

    const icon = document.createElement('i');
    icon.className = 'fa fa-folder devinux-filebrowser__tree-icon';
    icon.setAttribute('aria-hidden', 'true');

    const label = document.createElement('span');
    label.className = 'devinux-filebrowser__tree-label';
    label.textContent = entry.name;

    row.append(icon, label);

    if (this.lazyFolders.has(entry.id) || entry.lazy || entry.hasChildren) {
      const caret = document.createElement('i');
      caret.className = 'fa fa-chevron-right devinux-filebrowser__tree-caret';
      caret.setAttribute('aria-hidden', 'true');
      row.appendChild(caret);
    }

    row.addEventListener('click', () => this.navigate(entry.id));
    return row;
  }

  private renderGrid(): void {
    if (!this.gridElement) return;
    const grid = this.gridElement;
    grid.textContent = '';

    const entries = this.visibleEntries();

    this.emptyElement!.hidden = entries.length > 0;
    this.emptyElement!.textContent = entries.length ? '' : 'This folder is empty';

    entries.forEach(entry => grid.appendChild(this.buildItem(entry)));
    this.renderStatus();
    this.syncNavButtons();
  }

  private buildItem(entry: FileBrowserEntry): HTMLElement {
    const selected = this.selected.has(entry.id);
    const item = document.createElement('div');
    item.className = 'devinux-filebrowser__item' +
      (selected ? ' is-selected' : '') +
      (this.cutIds.has(entry.id) ? ' is-cut' : '');
    item.dataset.id = entry.id;
    item.setAttribute('role', 'option');
    item.setAttribute('aria-selected', selected ? 'true' : 'false');
    item.tabIndex = -1;
    item.draggable = this.option.allowDragMove;

    const icon = document.createElement('span');
    icon.className = 'devinux-filebrowser__item-icon';
    const iconName = this.iconFor(entry);
    const iconEl = document.createElement('i');
    iconEl.className = 'fa ' + (iconName.startsWith('fa-') ? iconName : 'fa-' + iconName);
    const color = this.colorFor(entry);
    if (color) icon.style.setProperty('--fb-icon-color', color);
    icon.appendChild(iconEl);

    const label = document.createElement('span');
    label.className = 'devinux-filebrowser__item-name';
    label.textContent = entry.name;
    label.title = entry.name;

    const meta = document.createElement('span');
    meta.className = 'devinux-filebrowser__item-meta';
    meta.textContent = entry.folder ? 'Folder' : this.describeFile(entry);

    if (this.option.showCheckboxes) {
      const check = document.createElement('input');
      check.type = 'checkbox';
      check.className = 'devinux-filebrowser__check';
      check.checked = selected;
      check.setAttribute('aria-label', 'Select ' + entry.name);
      check.addEventListener('click', event => event.stopPropagation());
      check.addEventListener('change', () => {
        if (this.option.selection === 'single') {
          this.selected.clear();
          this.selected.add(entry.id);
          this.anchorId = entry.id;
          this.focusId = entry.id;
          this.paintSelection();
        } else {
          if (check.checked) this.selected.add(entry.id);
          else this.selected.delete(entry.id);
          this.anchorId = entry.id;
          this.focusId = entry.id;
          item.classList.toggle('is-selected', check.checked);
          item.setAttribute('aria-selected', check.checked ? 'true' : 'false');
          this.renderStatus();
        }
        this.fireSelect();
      });
      item.appendChild(check);
    }

    item.append(icon, label, meta);

    item.addEventListener('click', event => this.handleItemClick(event as MouseEvent, entry, item));
    item.addEventListener('dblclick', () => {
      if (entry.folder) this.navigate(entry.id);
      else this.open(entry.id);
    });
    item.addEventListener('contextmenu', event => {
      event.preventDefault();
      if (!this.selected.has(entry.id)) {
        this.handleItemClick({ ctrlKey: false, metaKey: false, shiftKey: false } as MouseEvent, entry, item);
      }
      this.contextMenu?.openAt((event as MouseEvent).clientX, (event as MouseEvent).clientY, item);
    });
    item.addEventListener('dragstart', event => this.handleDragStart(event as DragEvent, entry));
    item.addEventListener('dragend', () => this.clearDragFeedback());

    if (entry.folder) {
      item.addEventListener('dragover', event => {
        if (!this.option.allowDragMove && !this.option.allowDropUpload) return;
        event.preventDefault();
        item.classList.add('is-drop-target');
      });
      item.addEventListener('dragleave', () => item.classList.remove('is-drop-target'));
      item.addEventListener('drop', event => this.handleItemDrop(event as DragEvent, entry));
    }

    return item;
  }

  private renderStatus(): void {
    if (!this.statusElement) return;
    const entries = this.visibleEntries();
    const total = entries.length;
    const selected = entries.filter(entry => this.selected.has(entry.id)).length;
    this.statusElement.textContent = '';
    const text = document.createElement('span');
    text.textContent = total + ' item' + (total === 1 ? '' : 's') +
      (selected ? ' · ' + selected + ' selected' : '');
    this.statusElement.appendChild(text);

    const viewTag = document.createElement('span');
    viewTag.className = 'devinux-filebrowser__status-view';
    viewTag.textContent = this.option.view === 'grid' ? 'Icons' : 'Details';
    this.statusElement.appendChild(viewTag);
  }

  private renderUploads(): void {
    if (!this.uploadsElement || !this.uploadsListElement) return;
    this.uploadsElement.hidden = this.uploads.size === 0;
    const list = this.uploadsListElement;
    list.textContent = '';

    this.uploads.forEach(controller => {
      const item = controller.item;
      const row = document.createElement('div');
      row.className = 'devinux-filebrowser__upload' + (item.status === 'error' ? ' is-error' : '');

      const icon = document.createElement('i');
      icon.className = 'fa ' + (item.status === 'done' ? 'fa-circle-check' : item.status === 'error' ? 'fa-circle-exclamation' : 'fa-file-arrow-up');

      const info = document.createElement('div');
      info.className = 'devinux-filebrowser__upload-info';

      const name = document.createElement('span');
      name.className = 'devinux-filebrowser__upload-name';
      name.textContent = item.name;

      const track = document.createElement('div');
      track.className = 'devinux-filebrowser__upload-track';
      const bar = document.createElement('div');
      bar.className = 'devinux-filebrowser__upload-bar';
      bar.style.width = item.progress + '%';
      track.appendChild(bar);

      info.append(name, track);

      if (item.error) {
        const error = document.createElement('span');
        error.className = 'devinux-filebrowser__upload-error';
        error.textContent = item.error;
        info.appendChild(error);
        name.title = item.error;
        row.title = item.error;
      }

      row.append(icon, info);

      if (item.status === 'uploading' || item.status === 'queued') {
        const cancel = this.iconButton('xmark', 'Cancel', () => this.cancelUpload(item.id));
        cancel.classList.add('devinux-filebrowser__upload-action');
        row.appendChild(cancel);
      } else if (item.status === 'error') {
        const retry = this.iconButton('rotate', 'Retry', () => this.retryUpload(item.id));
        retry.classList.add('devinux-filebrowser__upload-action');
        row.appendChild(retry);
      }

      controller.row = row;
      controller.bar = bar;
      list.appendChild(row);
    });
  }

  // ==========================================================================
  // Private methods - interaction
  // ==========================================================================

  private handleItemClick(event: MouseEvent, entry: FileBrowserEntry, item: HTMLElement): void {
    const multi = this.option.selection === 'multi';
    const ctrl = event.ctrlKey || event.metaKey;
    const shift = event.shiftKey;

    if (!multi) {
      this.selected.clear();
      this.selected.add(entry.id);
      this.anchorId = entry.id;
    } else if (shift && this.anchorId) {
      const ids = this.visibleEntries().map(visible => visible.id);
      const from = ids.indexOf(this.anchorId);
      const to = ids.indexOf(entry.id);
      if (from >= 0 && to >= 0) {
        if (!ctrl) this.selected.clear();
        const [lo, hi] = from < to ? [from, to] : [to, from];
        for (let i = lo; i <= hi; i++) this.selected.add(ids[i]);
      } else {
        this.selected.clear();
        this.selected.add(entry.id);
        this.anchorId = entry.id;
      }
    } else if (ctrl) {
      if (this.selected.has(entry.id)) this.selected.delete(entry.id);
      else this.selected.add(entry.id);
      this.anchorId = entry.id;
    } else {
      this.selected.clear();
      this.selected.add(entry.id);
      this.anchorId = entry.id;
    }

    if (multi) this.anchorId = this.anchorId ?? entry.id;
    this.focusId = entry.id;
    this.paintSelection();
    this.fireSelect();
    if (this.gridElement) this.gridElement.focus({ preventScroll: true });
  }

  private handleGridKeyDown(event: KeyboardEvent): void {
    const entries = this.visibleEntries();
    if (!entries.length) return;
    const ids = entries.map(entry => entry.id);
    let active = this.focusId ? ids.indexOf(this.focusId) : -1;
    if (active < 0 && this.anchorId) active = ids.indexOf(this.anchorId);
    if (active < 0) {
      ids.forEach((id, index) => {
        if (this.selected.has(id)) active = index;
      });
    }

    const moveTo = (index: number, extend: boolean): void => {
      const clamped = Math.max(0, Math.min(ids.length - 1, index));
      const id = ids[clamped];
      if (extend && this.option.selection === 'multi' && this.anchorId && ids.includes(this.anchorId)) {
        const from = ids.indexOf(this.anchorId);
        if (!event.ctrlKey && !event.metaKey) this.selected.clear();
        const [lo, hi] = from < clamped ? [from, clamped] : [clamped, from];
        for (let i = lo; i <= hi; i++) this.selected.add(ids[i]);
      } else {
        this.selected.clear();
        this.selected.add(id);
        this.anchorId = id;
      }
      this.focusId = id;
      this.paintSelection();
      this.fireSelect();
      const element = Array.from(this.gridElement?.children || [])
        .find(child => (child as HTMLElement).dataset.id === id) as HTMLElement | undefined;
      element?.scrollIntoView({ block: 'nearest' });
    };

    const key = event.key;
    if (key === 'ArrowDown' || key === 'ArrowRight') {
      event.preventDefault();
      moveTo(active < 0 ? 0 : active + 1, event.shiftKey);
      return;
    }
    if (key === 'ArrowUp' || key === 'ArrowLeft') {
      event.preventDefault();
      moveTo(active < 0 ? ids.length - 1 : active - 1, event.shiftKey);
      return;
    }
    if (key === 'Home') {
      event.preventDefault();
      moveTo(0, event.shiftKey);
      return;
    }
    if (key === 'End') {
      event.preventDefault();
      moveTo(ids.length - 1, event.shiftKey);
      return;
    }
    if (key === 'Enter') {
      event.preventDefault();
      const first = this.getSelected()[0];
      if (first) this.open(first.id);
      return;
    }
    if (key === 'Delete') {
      event.preventDefault();
      void this.deleteEntries();
      return;
    }
    if (key === 'F2') {
      event.preventDefault();
      const first = this.getSelected()[0];
      if (first) void this.rename(first.id);
      return;
    }
    if (key === 'Escape') {
      if (this.selected.size) {
        event.preventDefault();
        this.clearSelection();
      }
      return;
    }
    if ((event.ctrlKey || event.metaKey) && key.toLowerCase() === 'a') {
      event.preventDefault();
      this.selectAll();
    }
  }

  private paintSelection(): void {
    if (!this.gridElement) return;
    (Array.from(this.gridElement.children) as HTMLElement[]).forEach(child => {
      const id = child.dataset.id;
      const on = id ? this.selected.has(id) : false;
      child.classList.toggle('is-selected', on);
      child.setAttribute('aria-selected', on ? 'true' : 'false');
      const check = child.querySelector('.devinux-filebrowser__check') as HTMLInputElement | null;
      if (check) check.checked = on;
    });
    this.renderStatus();
  }

  private handleDragStart(event: DragEvent, entry: FileBrowserEntry): void {
    if (!this.option.allowDragMove) return;
    if (!this.selected.has(entry.id)) {
      this.selected.clear();
      this.selected.add(entry.id);
      this.paintSelection();
    }
    const ids = [...this.selected];
    event.dataTransfer?.setData('application/x-devinux-entries', ids.join(','));
    event.dataTransfer?.setData('text/plain', ids.join(','));
    if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
  }

  private handleItemDrop(event: DragEvent, folder: FileBrowserEntry): void {
    event.preventDefault();
    event.stopPropagation();
    this.clearDragFeedback();
    this.dragDepth = 0;
    if (this.dropOverlayElement) this.dropOverlayElement.hidden = true;

    const raw = event.dataTransfer?.getData('application/x-devinux-entries');
    if (raw) {
      const ids = raw.split(',').filter(Boolean);
      this.move(ids, folder.id);
      return;
    }

    if (event.dataTransfer?.files?.length && this.option.allowDropUpload) {
      this.uploadInto(event.dataTransfer.files, folder.id);
    }
  }

  private bindDnd(): void {
    if (!this.rootElement) return;

    const root = this.rootElement;

    root.addEventListener('dragenter', event => {
      if (!this.option.allowDropUpload || !event.dataTransfer?.types?.includes('Files')) return;
      event.preventDefault();
      this.dragDepth += 1;
      if (this.dropOverlayElement) this.dropOverlayElement.hidden = false;
    });

    root.addEventListener('dragover', event => {
      if (!this.option.allowDropUpload) return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
    });

    root.addEventListener('dragleave', () => {
      this.dragDepth = Math.max(0, this.dragDepth - 1);
      if (this.dragDepth === 0 && this.dropOverlayElement) this.dropOverlayElement.hidden = true;
    });

    root.addEventListener('drop', event => {
      event.preventDefault();
      this.dragDepth = 0;
      if (this.dropOverlayElement) this.dropOverlayElement.hidden = true;
      const files = event.dataTransfer?.files;
      if (files?.length && this.option.allowDropUpload) {
        this.uploadInto(files, this.currentId);
      }
    });

    // Click on empty area clears the selection.
    this.gridElement?.addEventListener('mousedown', event => {
      if (event.target === this.gridElement) {
        this.selected.clear();
        this.paintSelection();
        this.fireSelect();
      }
    });
  }

  private pickLocalFiles(): void {
    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = true;
    if (this.option.accept.length) {
      input.accept = this.option.accept.map(ext => '.' + ext).join(',');
    }
    input.addEventListener('change', () => {
      if (input.files?.length) void this.upload(input.files);
    });
    input.click();
  }

  private uploadInto(files: FileList, parentId: string | null): void {
    void this.enqueueFiles(files, parentId);
  }

  private enqueueFiles(files: FileList | File[], parentId: string | null): Promise<void> {
    const list = Array.from(files as ArrayLike<File>);
    const tasks: Promise<void>[] = [];
    list.forEach(file => {
      if (!this.acceptsFile(file.name)) {
        this.rejectUpload(file, parentId, 'File type not allowed');
        this.log('warn', 'file rejected by accept filter', file.name);
        return;
      }
      if (this.option.maxFileSize > 0 && file.size > this.option.maxFileSize) {
        this.rejectUpload(file, parentId, 'File is too large');
        this.log('warn', 'file rejected: too large', file.name);
        return;
      }
      tasks.push(this.queueUpload(file, parentId));
    });
    return Promise.all(tasks).then(() => undefined);
  }

  private rejectUpload(file: File, parentId: string | null, reason: string): void {
    const id = 'upload-' + (++this.uploadSeq);
    const item: FileBrowserUploadItem = {
      id,
      name: file.name,
      size: file.size,
      loaded: 0,
      progress: 0,
      parentId,
      status: 'error',
      error: reason,
      file
    };
    this.uploads.set(id, { item, controller: new AbortController(), row: null, bar: null });
    this.renderUploads();
    this.option.onUploadError?.(item);
    this.trigger('uploaderror', item);
  }

  private queueUpload(file: File, parentId: string | null): Promise<void> {
    const id = 'upload-' + (++this.uploadSeq);
    const item: FileBrowserUploadItem = {
      id,
      name: file.name,
      size: file.size,
      loaded: 0,
      progress: 0,
      parentId,
      status: 'queued',
      file
    };
    const controller = new AbortController();
    const record: UploadController = { item, controller, row: null, bar: null };
    this.uploads.set(id, record);
    this.renderUploads();
    return this.runUpload(record);
  }

  private async runUpload(controller: UploadController): Promise<void> {
    const item = controller.item;
    item.status = 'uploading';
    this.renderUploads();

    try {
      const created = this.option.uploader
        ? await this.option.uploader({
            file: item.file!,
            parentId: item.parentId,
            signal: controller.controller.signal,
            onProgress: percent => {
              if (controller.controller.signal.aborted) return;
              item.progress = Math.max(0, Math.min(100, percent));
              item.loaded = Math.round(item.size * item.progress / 100);
              if (controller.bar) controller.bar.style.width = item.progress + '%';
              this.option.onUploadProgress?.(item);
              this.trigger('uploadprogress', item);
            }
          })
        : await this.simulateUpload(item, controller.controller.signal);

      if (controller.controller.signal.aborted) {
        throw new DOMException('Aborted', 'AbortError');
      }
      if (this.destroyed) return;

      const normalized = this.normaliseCreated(created, item);
      normalized.parentId = item.parentId;
      normalized.folder = false;
      normalized.name = normalized.name || item.name;
      normalized.size = normalized.size ?? item.size;
      normalized.ext = normalized.ext || this.extOf(normalized.name);
      normalized.id = normalized.id || this.uniqueId(normalized.name);
      delete normalized.children;

      this.addEntry(normalized);
      item.status = 'done';
      item.error = undefined;
      item.progress = 100;
      item.loaded = item.size;
      this.renderUploads();
      if (this.rootElement) {
        this.renderTree();
        if (this.currentId === normalized.parentId) this.renderGrid();
      }
      this.option.onUploaded?.({ entry: normalized, upload: item });
      this.trigger('uploaded', { entry: normalized, upload: item });
    } catch (error) {
      if (this.destroyed) return;
      const aborted = controller.controller.signal.aborted;
      item.status = aborted ? 'canceled' : 'error';
      item.error = aborted ? undefined : String((error as Error)?.message || error);
      this.renderUploads();
      this.option.onUploadError?.(item);
      this.trigger('uploaderror', item);
      this.log('warn', 'upload failed', item.name);
    }
  }

  private async simulateUpload(item: FileBrowserUploadItem, signal: AbortSignal): Promise<FileBrowserEntry> {
    // Local mode: fake progress so the UI flow is testable without a server.
    for (let percent = 0; percent <= 100; percent += 20) {
      if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
      await new Promise(resolve => setTimeout(resolve, 120));
      if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
      item.progress = percent;
      item.loaded = Math.round(item.size * percent / 100);
      const controller = this.uploads.get(item.id);
      if (controller?.bar) controller.bar.style.width = percent + '%';
      this.option.onUploadProgress?.(item);
      this.trigger('uploadprogress', item);
    }

    const name = item.name;
    return {
      id: this.uniqueId(name),
      name,
      folder: false,
      parentId: item.parentId,
      size: item.size,
      modified: Date.now(),
      ext: this.extOf(name)
    };
  }

  private detachUpload(id: string): void {
    const controller = this.uploads.get(id);
    controller?.controller.abort();
    this.uploads.delete(id);
    this.renderUploads();
  }

  private buildCreateMenu(): HTMLElement {
    const menu = document.createElement('div');
    menu.className = 'devinux-filebrowser__menu';

    const addItem = (icon: string, label: string, action: () => void): void => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'devinux-filebrowser__menu-item';
      const i = document.createElement('i');
      i.className = 'fa fa-' + icon;
      i.setAttribute('aria-hidden', 'true');
      const text = document.createElement('span');
      text.textContent = label;
      button.append(i, text);
      button.addEventListener('click', () => {
        this.closeMenus();
        action();
      });
      menu.appendChild(button);
    };

    addItem('folder-plus', 'Folder', () => { void this.createFolder(); });
    addItem('file-medical', 'File', () => { void this.createFile(); });
    return menu;
  }

  private toggleMenu(menu: HTMLElement, anchor: HTMLElement): void {
    this.closeMenus();
    const rect = anchor.getBoundingClientRect();
    menu.style.position = 'fixed';
    menu.style.top = rect.bottom + 4 + 'px';
    menu.style.insetInlineEnd = String(Math.max(8, window.innerWidth - rect.right));
    document.body.appendChild(menu);
    this.activeMenu = menu;
    const closer = (event: MouseEvent): void => {
      const target = event.target as Node | null;
      if (target && (menu.contains(target) || anchor.contains(target))) return;
      this.closeMenus();
    };
    this.menuCloser = closer;
    document.addEventListener('click', closer, true);
  }

  private closeMenus(): void {
    if (this.menuCloser) {
      document.removeEventListener('click', this.menuCloser, true);
      this.menuCloser = null;
    }
    if (this.activeMenu) {
      this.activeMenu.remove();
      this.activeMenu = null;
    }
  }

  private buildContextMenu(): void {
    const items: ContextMenuItem[] = [
      { key: 'open', title: 'Open', icon: 'folder-open', onClick: () => {
        const first = this.getSelected()[0];
        if (first) this.open(first.id);
      } }
    ];

    if (this.option.allowCreate) {
      items.push(
        { key: 'line1', line: true },
        { key: 'newfolder', title: 'New folder', icon: 'folder-plus', onClick: () => { void this.createFolder(); } },
        { key: 'newfile', title: 'New file', icon: 'file-medical', onClick: () => { void this.createFile(); } }
      );
    }

    items.push({ key: 'insert', title: 'Insert file...', icon: 'file-arrow-up', onClick: () => this.pickLocalFiles() });

    if (this.option.allowOperations) {
      items.push(
        { key: 'line2', line: true },
        { key: 'rename', title: 'Rename', icon: 'i-cursor', onClick: () => {
          const first = this.getSelected()[0];
          if (first) void this.rename(first.id);
        } },
        { key: 'cut', title: 'Cut', icon: 'scissors', onClick: () => {
          if (!this.selected.size) return;
          this.cutIds = new Set(this.selected);
          this.copiedIds.clear();
          this.renderGrid();
        } },
        { key: 'copy', title: 'Copy', icon: 'copy', onClick: () => {
          if (!this.selected.size) return;
          this.copiedIds = new Set(this.selected);
          this.cutIds.clear();
          this.renderGrid();
        } },
        { key: 'paste', title: 'Paste', icon: 'paste', onClick: () => this.paste() },
        { key: 'line3', line: true },
        { key: 'delete', title: 'Delete', icon: 'trash', onClick: () => { void this.deleteEntries(); } }
      );
    }

    this.contextMenu = new devinuxContextMenu({ rtl: this.option.rtl, items });
  }

  private paste(): void {
    if (!this.option.allowOperations) return;
    if (this.cutIds.size) {
      void this.move([...this.cutIds], this.currentId);
      return;
    }
    if (this.copiedIds.size) {
      void this.copy([...this.copiedIds], this.currentId);
    }
  }

  private promptName(title: string, kind: 'folder' | 'file' | 'rename', current?: string): string | null {
    const seed = current ?? (kind === 'folder' ? 'New folder' : kind === 'file' ? 'New file.txt' : '');
    const result = window.prompt(title, seed);
    return result && result.trim() ? result.trim() : null;
  }

  private iconButton(icon: string, title: string, onClick: () => void): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'devinux-filebrowser__iconbtn';
    button.title = title;
    button.setAttribute('aria-label', title);
    const i = document.createElement('i');
    i.className = 'fa fa-' + icon;
    i.setAttribute('aria-hidden', 'true');
    button.appendChild(i);
    button.addEventListener('click', onClick);
    return button;
  }

  private textButton(icon: string, label: string, onClick: (event: MouseEvent) => void): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'devinux-filebrowser__btn';
    const i = document.createElement('i');
    i.className = 'fa fa-' + icon;
    i.setAttribute('aria-hidden', 'true');
    const span = document.createElement('span');
    span.textContent = label;
    button.append(i, span);
    button.addEventListener('click', event => onClick(event));
    return button;
  }

  private syncNavButtons(): void {
    if (!this.toolbarNavButtons) return;
    this.toolbarNavButtons.back.disabled = this.historyIndex <= 0;
    this.toolbarNavButtons.forward.disabled = this.historyIndex >= this.history.length - 1;
    this.toolbarNavButtons.up.disabled = this.currentId === null;
  }

  private syncViewButton(): void {
    if (!this.viewToggleElement) return;
    const showList = this.option.view === 'grid';
    const icon = this.viewToggleElement.querySelector('i');
    if (icon) icon.className = 'fa fa-' + (showList ? 'list' : 'grip');
    const label = showList ? 'Switch to details view' : 'Switch to icon view';
    this.viewToggleElement.title = label;
    this.viewToggleElement.setAttribute('aria-label', label);
  }

  private clearDragFeedback(): void {
    this.rootElement?.querySelectorAll('.is-drop-target').forEach(el => el.classList.remove('is-drop-target'));
  }

  // ==========================================================================
  // Private methods - data
  // ==========================================================================

  private indexItems(items: FileBrowserEntry[], parentId: string | null): void {
    items.forEach(entry => {
      const owned: FileBrowserEntry = { ...entry, parentId: entry.parentId ?? parentId };
      delete owned.children;
      this.entries.set(owned.id, owned);
      this.pushChild(owned.parentId, owned.id);
      if (owned.lazy || owned.hasChildren) this.lazyFolders.add(owned.id);
      if (Array.isArray(entry.children)) {
        this.indexItems(entry.children, owned.id);
        this.loadedFolders.add(owned.id);
      }
    });
  }

  private addEntry(entry: FileBrowserEntry): void {
    const owned: FileBrowserEntry = { ...entry, parentId: entry.parentId ?? null };
    this.entries.set(owned.id, owned);
    this.pushChild(owned.parentId, owned.id);
  }

  private detachEntry(id: string): void {
    const entry = this.entries.get(id);
    if (!entry) return;
    this.removeChild(entry.parentId, id);

    const pending: string[] = [id];
    while (pending.length) {
      const current = pending.pop() as string;
      (this.childIndex.get(current) || []).forEach(childId => pending.push(childId));
      this.childIndex.delete(current);
      this.entries.delete(current);
      this.selected.delete(current);
      this.cutIds.delete(current);
      this.copiedIds.delete(current);
      this.lazyFolders.delete(current);
      this.loadedFolders.delete(current);
    }
  }

  private visibleEntries(): FileBrowserEntry[] {
    return (this.childIndex.get(this.currentId) || [])
      .map(id => this.entries.get(id))
      .filter((entry): entry is FileBrowserEntry => !!entry)
      .filter(entry => this.option.showHidden || !entry.name.startsWith('.'))
      .sort((a, b) => {
        if (a.folder !== b.folder) return a.folder ? -1 : 1;
        return a.name.localeCompare(b.name);
      });
  }

  private cloneInto(source: FileBrowserEntry, targetId: string | null): FileBrowserEntry {
    const name = this.copyName(source.name, source.folder, targetId);
    const clone: FileBrowserEntry = {
      ...source,
      id: this.uniqueId(name),
      name,
      parentId: targetId,
      ext: source.folder ? undefined : this.extOf(name)
    };
    delete clone.children;
    this.addEntry(clone);
    if (source.folder) {
      this.loadedFolders.add(clone.id);
      (this.childIndex.get(source.id) || []).slice().forEach(childId => {
        const child = this.entries.get(childId);
        if (child) this.cloneInto(child, clone.id);
      });
    }
    return clone;
  }

  private copyName(original: string, isFolder: boolean, targetId: string | null): string {
    const taken = new Set(this.getChildren(targetId).map(entry => entry.name.toLowerCase()));
    if (!taken.has(original.toLowerCase())) return original;

    const dot = isFolder ? -1 : original.lastIndexOf('.');
    const base = dot > 0 ? original.slice(0, dot) : original;
    const ext = dot > 0 ? original.slice(dot) : '';
    let candidate = base + ' (copy)' + ext;
    let counter = 2;
    while (taken.has(candidate.toLowerCase())) {
      candidate = base + ' (copy ' + counter + ')' + ext;
      counter += 1;
    }
    return candidate;
  }

  private getChildren(parentId: string | null): FileBrowserEntry[] {
    return (this.childIndex.get(parentId) || [])
      .map(id => this.entries.get(id))
      .filter((entry): entry is FileBrowserEntry => !!entry);
  }

  private pushChild(parentId: string | null, id: string): void {
    const list = this.childIndex.get(parentId) || [];
    if (!list.includes(id)) list.push(id);
    this.childIndex.set(parentId, list);
  }

  private removeChild(parentId: string | null, id: string): void {
    const list = this.childIndex.get(parentId);
    if (!list) return;
    const index = list.indexOf(id);
    if (index >= 0) list.splice(index, 1);
  }

  private isDescendant(candidateId: string | null, ancestorId: string): boolean {
    if (!candidateId) return false;
    let id: string | null = candidateId;
    while (id) {
      if (id === ancestorId) return true;
      id = this.entries.get(id)?.parentId ?? null;
    }
    return false;
  }

  private uniqueId(seed: string): string {
    const base = seed.replace(/[^a-z0-9-_]+/gi, '-').toLowerCase() || 'item';
    let id = base;
    let counter = 1;
    while (this.entries.has(id)) {
      id = base + '-' + (++counter);
    }
    return id;
  }

  private extOf(name: string): string {
    const dot = name.lastIndexOf('.');
    return dot > 0 ? name.slice(dot + 1).toLowerCase() : '';
  }

  private fileTypeFor(ext: string): FileBrowserFileType | null {
    const normalized = ext.replace(/^\./, '').toLowerCase();
    if (!normalized) return null;
    return this.option.fileTypes.find(type =>
      type.extensions.some(value => value.replace(/^\./, '').toLowerCase() === normalized)
    ) || null;
  }

  private iconFor(entry: FileBrowserEntry): string {
    if (entry.icon) return entry.icon;
    if (entry.folder) return 'folder';
    const ext = (entry.ext || this.extOf(entry.name)).toLowerCase();
    const type = this.fileTypeFor(ext);
    if (type) return type.icon;

    const builtin: Record<string, string> = {
      jpg: 'file-image',
      jpeg: 'file-image',
      png: 'file-image',
      gif: 'file-image',
      bmp: 'file-image',
      webp: 'file-image',
      svg: 'file-image',
      ico: 'file-image',
      pdf: 'file-pdf',
      doc: 'file-word',
      docx: 'file-word',
      rtf: 'file-word',
      xls: 'file-excel',
      xlsx: 'file-excel',
      ppt: 'file-powerpoint',
      pptx: 'file-powerpoint',
      zip: 'file-zipper',
      rar: 'file-zipper',
      '7z': 'file-zipper',
      gz: 'file-zipper',
      tar: 'file-zipper',
      txt: 'file-lines',
      md: 'file-lines',
      log: 'file-lines',
      csv: 'file-csv',
      js: 'file-code',
      jsx: 'file-code',
      ts: 'file-code',
      tsx: 'file-code',
      json: 'file-code',
      html: 'file-code',
      htm: 'file-code',
      css: 'file-code',
      xml: 'file-code',
      yml: 'file-code',
      yaml: 'file-code',
      py: 'file-code',
      java: 'file-code',
      cs: 'file-code',
      php: 'file-code',
      sh: 'file-code',
      mp3: 'file-audio',
      wav: 'file-audio',
      ogg: 'file-audio',
      flac: 'file-audio',
      mp4: 'file-video',
      mov: 'file-video',
      webm: 'file-video',
      mkv: 'file-video',
      avi: 'file-video',
      exe: 'file',
      msi: 'file'
    };
    return builtin[ext] || 'file';
  }

  private colorFor(entry: FileBrowserEntry): string | null {
    if (entry.folder) return null;
    const ext = (entry.ext || this.extOf(entry.name)).toLowerCase();
    return this.fileTypeFor(ext)?.color ?? null;
  }

  private describeFile(entry: FileBrowserEntry): string {
    const size = this.formatSize(entry.size);
    const ext = (entry.ext || this.extOf(entry.name)).toLowerCase();
    const label = this.fileTypeFor(ext)?.label || '';
    return [size, label].filter(Boolean).join(' · ');
  }

  private formatSize(size?: number): string {
    if (size === undefined || size === null) return '';
    if (size < 1024) return size + ' B';
    if (size < 1024 * 1024) return (size / 1024).toFixed(1) + ' KB';
    if (size < 1024 * 1024 * 1024) return (size / (1024 * 1024)).toFixed(1) + ' MB';
    return (size / (1024 * 1024 * 1024)).toFixed(1) + ' GB';
  }

  private acceptsFile(name: string): boolean {
    if (!this.option.accept.length) return true;
    return this.option.accept.includes(this.extOf(name));
  }

  private emitNavigate(): void {
    const folder = this.getCurrent();
    const entries = this.getChildren(this.currentId);
    this.option.onNavigate?.(folder, entries);
    this.trigger('navigate', { folder, entries });
  }

  private fireSelect(): void {
    const selected = this.getSelected();
    this.option.onSelect?.(selected);
    this.option.onChange?.(selected);
    this.trigger('select', selected);
  }

  private log(level: 'debug' | 'info' | 'warn' | 'error', message: string, data?: unknown): void {
    if (!this.option.debug) return;
    const payload = '[' + this.classid + '] ' + message;
    if (this.option.logger) {
      this.option.logger(level, payload, data);
      return;
    }
    if (level === 'error') console.error(payload, data);
    else if (level === 'warn') console.warn(payload, data);
    else console.log(payload, data);
  }

  // ==========================================================================
  // Private methods - provider calls
  // ==========================================================================

  private hasRemote(): boolean {
    return !!(this.option.provider?.list || this.option.url);
  }

  private loadFolder(folderId: string | null, force: boolean = false): void {
    if (this.loadedFolders.has(folderId) && !force) return;
    const wasLoaded = this.loadedFolders.has(folderId);
    this.loadedFolders.add(folderId);

    const previous = this.controllers.get('list');
    previous?.abort();
    const token = ++this.requestToken;
    const controller = new AbortController();
    this.controllers.set('list', controller);

    const run = this.fetchFolderEntries(folderId, controller.signal);

    run.then(entries => {
      if (this.destroyed || controller.signal.aborted || token !== this.requestToken) return;
      const fetched = Array.isArray(entries) ? entries : [];
      const fetchedIds = new Set(fetched.map(entry => entry.id));
      (this.childIndex.get(folderId) || []).slice().forEach(id => {
        if (!fetchedIds.has(id)) this.detachEntry(id);
      });
      fetched.forEach(entry => {
        const owned: FileBrowserEntry = { ...entry, parentId: folderId };
        delete owned.children;
        this.entries.set(owned.id, owned);
        this.pushChild(folderId, owned.id);
        if (owned.lazy || owned.hasChildren) this.lazyFolders.add(owned.id);
      });
      if (folderId === this.currentId) {
        this.renderBreadcrumb();
        this.renderTree();
        this.renderGrid();
        this.emitNavigate();
      } else if (this.rootElement) {
        this.renderTree();
      }
    }).catch(error => {
      if (this.destroyed || controller.signal.aborted || token !== this.requestToken) return;
      if (!wasLoaded) this.loadedFolders.delete(folderId);
      this.log('warn', 'list failed', error);
      if (folderId === this.currentId) {
        if (this.rootElement) {
          this.renderBreadcrumb();
          this.renderTree();
          this.renderGrid();
        }
        this.emitNavigate();
      }
    }).finally(() => {
      if (this.controllers.get('list') === controller) this.controllers.delete('list');
    });
  }

  private fetchFolderEntries(folderId: string | null, signal: AbortSignal): Promise<FileBrowserEntry[]> {
    try {
      if (this.option.provider?.list) {
        return Promise.resolve(this.option.provider.list({
          parentId: folderId,
          path: this.getPathIds(folderId),
          signal
        }));
      }
      if (this.option.url) {
        return this.requestFromUrl('list', {
          parentId: folderId,
          path: this.getPathIds(folderId)
        }, signal).then(data => this.extractEntries(data));
      }
      return Promise.resolve(this.getChildren(folderId));
    } catch (error) {
      return Promise.reject(error);
    }
  }

  private extractEntries(data: unknown): FileBrowserEntry[] {
    if (Array.isArray(data)) return data as FileBrowserEntry[];
    if (data && typeof data === 'object') {
      const record = data as { entries?: unknown; items?: unknown; data?: unknown };
      if (Array.isArray(record.entries)) return record.entries as FileBrowserEntry[];
      if (Array.isArray(record.items)) return record.items as FileBrowserEntry[];
      if (Array.isArray(record.data)) return record.data as FileBrowserEntry[];
    }
    return [];
  }

  private extractObject(data: unknown): Partial<FileBrowserEntry> | null {
    if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
    const record = data as { entry?: unknown };
    if (record.entry && typeof record.entry === 'object' && !Array.isArray(record.entry)) {
      return record.entry as Partial<FileBrowserEntry>;
    }
    return data as Partial<FileBrowserEntry>;
  }

  private async requestFromUrl(action: string, payload: Record<string, unknown>, signal?: AbortSignal): Promise<unknown> {
    if (!this.option.url) return null;
    const url = new URL(this.option.url, window.location.href);
    const data: Record<string, unknown> = { ...this.option.params, ...payload, action };
    const init: RequestInit = {
      method: this.option.method,
      headers: { Accept: 'application/json' },
      signal
    };

    if (this.option.method === 'POST') {
      init.headers = { Accept: 'application/json', 'Content-Type': 'application/json' };
      init.body = JSON.stringify(data);
    } else {
      Object.keys(data).forEach(key => {
        const value = data[key];
        if (value === undefined || value === null) return;
        url.searchParams.set(key, typeof value === 'object' ? JSON.stringify(value) : String(value));
      });
    }

    const response = await fetch(url.toString(), init);
    if (!response.ok) {
      throw new Error('Request failed: ' + response.status + ' ' + response.statusText);
    }
    const text = await response.text();
    if (!text) return null;
    try {
      return JSON.parse(text);
    } catch {
      return text;
    }
  }

  private getPathIds(folderId: string | null): string[] {
    const path: string[] = [];
    const seen = new Set<string>();
    let id = folderId;
    while (id && !seen.has(id)) {
      seen.add(id);
      path.unshift(id);
      id = this.entries.get(id)?.parentId ?? null;
    }
    return path;
  }

  private async callCreateFolder(parentId: string | null, name: string): Promise<FileBrowserEntry> {
    if (this.option.provider?.createFolder) {
      return this.option.provider.createFolder(parentId, name);
    }
    if (this.option.url) {
      const data = this.extractObject(await this.requestFromUrl('createFolder', { parentId, name }));
      return { id: '', name, folder: true, parentId, ...(data ?? {}) };
    }
    return {
      id: this.uniqueId(name),
      name,
      folder: true,
      parentId,
      hasChildren: false
    };
  }

  private async callCreateFile(parentId: string | null, name: string): Promise<FileBrowserEntry> {
    if (this.option.provider?.createFile) {
      return this.option.provider.createFile(parentId, name);
    }
    if (this.option.url) {
      const data = this.extractObject(await this.requestFromUrl('createFile', { parentId, name }));
      return {
        id: '',
        name,
        folder: false,
        parentId,
        size: 0,
        modified: Date.now(),
        ext: this.extOf(name),
        ...(data ?? {})
      };
    }
    return {
      id: this.uniqueId(name),
      name,
      folder: false,
      parentId,
      size: 0,
      modified: Date.now(),
      ext: this.extOf(name)
    };
  }

  private async callRename(id: string, name: string): Promise<FileBrowserEntry> {
    const entry = this.entries.get(id);
    const fallback: FileBrowserEntry = entry
      ? { ...entry, name }
      : { id, name, folder: false, parentId: null };
    if (this.option.provider?.rename) {
      return this.option.provider.rename(id, name);
    }
    if (this.option.url) {
      const data = this.extractObject(await this.requestFromUrl('rename', { id, name }));
      return { ...fallback, ...(data ?? {}), name: data?.name || name };
    }
    return fallback;
  }

  private async callRemove(ids: string[]): Promise<void> {
    if (this.option.provider?.remove) {
      return this.option.provider.remove(ids);
    }
    if (this.option.url) {
      await this.requestFromUrl('remove', { ids });
    }
  }

  private async callMove(ids: string[], targetId: string | null): Promise<void> {
    if (this.option.provider?.move) {
      return this.option.provider.move(ids, targetId);
    }
    if (this.option.url) {
      await this.requestFromUrl('move', { ids, targetId });
    }
  }

  private normaliseCreated(created: FileBrowserEntry | { entry?: FileBrowserEntry; id?: string; name?: string; folder?: boolean }, item: FileBrowserUploadItem): FileBrowserEntry {
    if (created && typeof created === 'object' && 'entry' in created && created.entry) {
      return { ...created.entry };
    }
    const raw = (created && typeof created === 'object' ? created : {}) as { id?: string; name?: string; folder?: boolean; parentId?: string | null; size?: number; modified?: string | number; ext?: string };
    return {
      id: raw.id ?? this.uniqueId(item.name),
      name: raw.name ?? item.name,
      folder: false,
      parentId: item.parentId,
      size: raw.size ?? item.size,
      modified: raw.modified,
      ext: raw.ext ?? this.extOf(raw.name ?? item.name)
    };
  }

}
