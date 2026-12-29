import { devinux, d } from '../base/devinux.js';
import { devinuxPage, devinuxPageOption, type PageContent } from './devinuxPage.js';
/**
 * DEVINUX COMPONENT INSTRUCTIONS
 *
 * Latest Changes:
 * - Added the TabControl component with an accessible tablist and tabpanels.
 * - Every tab panel is rendered through a devinuxPage (portal mode by default).
 * - Added lazy page creation, keep alive panels and per-tab page options.
 * - Added keyboard navigation (arrows, Home, End), RTL support and sizes.
 * - Added addItem/removeItem/select/getPage helpers.
 *
 * Requirements:
 * - Tab content must always be displayed through devinuxPage; never render raw content directly.
 * - A devinuxPage instance can be passed as item.content and is used as is (not destroyed by the control).
 * - Keep devinuxTabControlOption defaults so the component works without options.
 * - Keep every internal helper private and keep the class member order of the toolkit.
 */
export type TabControlSize = 'sm' | 'md' | 'lg';
export interface TabControlItem {
    id?: string;
    label: string;
    icon?: string;
    content?: PageContent | devinuxPage;
    disabled?: boolean;
    page?: Partial<devinuxPageOption>;
}
export declare class devinuxTabControlOption {
    items: TabControlItem[];
    activeId: string;
    activeIndex: number;
    lazy: boolean;
    keepAlive: boolean;
    page: Partial<devinuxPageOption>;
    size: TabControlSize;
    fill: boolean;
    rtl: boolean;
    dir: 'ltr' | 'rtl' | 'auto';
    ariaLabel: string;
    className: string;
    style: Record<string, string>;
    scrollPrevContent: string;
    scrollNextContent: string;
    scrollPrevLabel: string;
    scrollNextLabel: string;
    onChange?: (item: TabControlItem, index: number) => void;
    onTabClick?: (item: TabControlItem, index: number, e: MouseEvent) => void;
    onPageReady?: (page: devinuxPage, item: TabControlItem, index: number) => void;
}
export declare class devinuxTabControl extends devinux {
    option: devinuxTabControlOption;
    private rootElement;
    private navElement;
    private navViewportElement;
    private navPrevButton;
    private navNextButton;
    private panelsElement;
    private records;
    private keys;
    private keyCounter;
    constructor(option?: Partial<devinuxTabControlOption>);
    setItems(items: TabControlItem[]): this;
    getItems(): TabControlItem[];
    setActiveIndex(index: number): this;
    getActiveIndex(): number;
    getActiveItem(): TabControlItem | undefined;
    setSize(size: TabControlSize): this;
    getSize(): TabControlSize;
    setFill(fill: boolean): this;
    getFill(): boolean;
    setRtl(rtl: boolean): this;
    getRtl(): boolean;
    addItem(item: TabControlItem): this;
    removeItem(target: number | string): this;
    select(target: number | string, emit?: boolean): this;
    getPage(target?: number | string): devinuxPage | null;
    getPages(): devinuxPage[];
    refresh(): void;
    render(): d;
    sample(): d;
    protected bindEvents(): void;
    private getKey;
    private syncRecords;
    private normalizeActiveIndex;
    private findIndex;
    private buildStructure;
    private buildTab;
    private buildPanel;
    private syncTabs;
    private syncPanels;
    private activatePanel;
    private attachPage;
    private ensurePage;
    private handleTabClick;
    private handleTabKeyDown;
    private refreshSize;
    private refreshFill;
    private refreshRtl;
    private rebuild;
    private destroyRecord;
    destroy(): void;
    private onNavResize;
    private scrollTabs;
    private updateNavScrollControls;
    static create(option?: Partial<devinuxTabControlOption>): devinuxTabControl;
    static rtl(option?: Partial<devinuxTabControlOption>): devinuxTabControl;
}
