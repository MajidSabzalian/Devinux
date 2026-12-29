import { devinux, d } from '../base/devinux.js';
import { devinuxButton, type devinuxButtonOption } from './devinuxButton.js';
/**
 * DEVINUX COMPONENT INSTRUCTIONS
 *
 * Latest Changes:
 * - Added the Page component with two mount modes: portal (inline) and modal.
 * - Header and footer are rendered in modal mode only; portal mounts render content only.
 * - Added the window controls: close, minimize, maximize, restore and fullscreen.
 * - Added configurable width, height, min/max sizes and corner radius.
 * - Added title, icon and a default footer area that accepts devinuxButton instances or options.
 * - Added draggable headers (absolute offsets, clamped to the viewport), backdrop dismissal, Escape handling, focus trapping and scroll locking.
 * - Added devinuxPage.modal() and devinuxPage.portal() factories.
 *
 * Requirements:
 * - Keep devinuxPageOption defaults so the component works without options.
 * - portalTo(target) mounts the page inline in the target, modalTo(target) opens it as a dialog.
 * - Footer buttons must accept both devinuxButton instances and plain button options.
 * - Keep every internal helper private and keep the class member order of the toolkit.
 */
export type PageMode = 'portal' | 'modal';
export type PageState = 'closed' | 'open' | 'minimized' | 'maximized' | 'fullscreen';
export type PageContent = string | HTMLElement | d | null;
export type PageTarget = string | HTMLElement;
export type PageButton = devinuxButton | Partial<devinuxButtonOption>;
export type PageFooterAlign = 'start' | 'center' | 'end';
export declare class devinuxPageOption {
    title: string;
    icon: string;
    content: PageContent;
    mode: PageMode;
    target: PageTarget;
    width: string | number;
    height: string | number;
    minWidth: string | number;
    maxWidth: string | number;
    minHeight: string | number;
    maxHeight: string | number;
    radius: string | number;
    closeable: boolean;
    minimizable: boolean;
    maximizable: boolean;
    fullscreenable: boolean;
    draggable: boolean;
    closeOnBackdrop: boolean;
    closeOnEscape: boolean;
    lockScroll: boolean;
    footer: boolean;
    footerAlign: PageFooterAlign;
    buttons: PageButton[];
    rtl: boolean;
    dir: 'ltr' | 'rtl' | 'auto';
    ariaLabel: string;
    className: string;
    style: Record<string, string>;
    onOpen?: () => void;
    onClose?: () => void;
    onBeforeClose?: () => boolean | void;
    onMinimize?: () => void;
    onMaximize?: () => void;
    onRestore?: () => void;
    onFullscreen?: (active: boolean) => void;
    onBackdrop?: (e: MouseEvent) => void;
}
export declare class devinuxPage extends devinux {
    option: devinuxPageOption;
    private pageElement;
    private backdropElement;
    private headerElement;
    private bodyElement;
    private footerElement;
    private titleElement;
    private iconElement;
    private actionElements;
    private buttons;
    private ownedButtons;
    private state;
    private scrollLocked;
    private lastFocused;
    private dragging;
    private dragStartX;
    private dragStartY;
    private dragBaseLeft;
    private dragBaseTop;
    private dragStartOffsetX;
    private dragStartOffsetY;
    private dragWidth;
    private dragHeight;
    private dragOffsetX;
    private dragOffsetY;
    private readonly onDocumentPointerMove;
    private readonly onDocumentPointerUp;
    private readonly onFullscreenChange;
    constructor(option?: Partial<devinuxPageOption>);
    setTitle(title: string): this;
    getTitle(): string;
    setIcon(icon: string): this;
    getIcon(): string;
    setContent(content: PageContent): this;
    getContent(): PageContent;
    setSize(width: string | number, height?: string | number): this;
    getWidth(): string | number;
    getHeight(): string | number;
    setRadius(radius: string | number): this;
    getRadius(): string | number;
    setFooterAlign(align: PageFooterAlign): this;
    getFooterAlign(): PageFooterAlign;
    getMode(): PageMode;
    getState(): PageState;
    portalTo(target?: PageTarget): this;
    modalTo(target?: PageTarget): this;
    open(): this;
    close(): this;
    minimize(): this;
    maximize(): this;
    restore(): this;
    fullscreen(): this;
    exitFullscreen(): this;
    isOpen(): boolean;
    addButton(button: PageButton): this;
    setButtons(buttons: PageButton[]): this;
    clearButtons(): this;
    getButtons(): devinuxButton[];
    render(): d;
    sample(): d;
    protected bindEvents(): void;
    private buildPage;
    private buildHeader;
    private buildAction;
    private renderContent;
    private renderFooter;
    private toButton;
    private destroyOwnedButtons;
    private removeFooterAlignClasses;
    private ensureBackdrop;
    private resolveTarget;
    private applyModeClasses;
    private applyA11y;
    private applyMetrics;
    private setMetric;
    private applyState;
    private syncActions;
    private setActionIcon;
    private handleActionClick;
    private handleKeyDown;
    private getFocusable;
    private focusPage;
    private restoreFocus;
    private lockScroll;
    private unlockScroll;
    private startDrag;
    private moveDrag;
    private endDrag;
    private resetDrag;
    private syncFullscreenState;
    destroy(): void;
    static modal(option?: Partial<devinuxPageOption>): devinuxPage;
    static portal(option?: Partial<devinuxPageOption>): devinuxPage;
}
