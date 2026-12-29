import { devinux, d, dContent } from '../base/devinux.js';
/**
 * DEVINUX COMPONENT INSTRUCTIONS
 *
 * Latest Changes:
 * - Added the Panel component (devinuxPanel): a div-like container with a fully custom scrollbar.
 * - Axis options isVertical and isHorizontal select the scrollable axes; auto shows the bars
 *   only when the content actually overflows (auto: false keeps them visible as a scroll track).
 * - autoHide fades the bars away when idle and smooth animates thumb movement and visibility.
 * - Two appearances: inline reserves a gutter inside the panel and draws a solid thumb;
 *   outline floats over the content with an outlined pill thumb and no reserved space.
 * - Customizable thickness, gap, radius, colors, min thumb size and animation duration.
 * - Supports devinuxPanel.from(selector, option) through the base class; the existing
 *   element's children become the panel content when no explicit content is given.
 *
 * Requirements:
 * - Keep devinuxPanelOption defaults so the component works without options.
 * - Content accepts HTML strings, elements, d() wrappers and arrays of those.
 * - Native scrollbars stay hidden; custom bars support wheel, keyboard, drag and track click.
 * - Keep every internal helper private and keep the class member order of the toolkit.
 */
export type PanelContent = string | HTMLElement | d | PanelContent[] | null | dContent;
export type PanelAppearance = 'inline' | 'outline';
export type PanelAxisMode = 'vertical' | 'horizontal' | 'both' | 'none';
export interface PanelScrollInfo {
    scrollTop: number;
    scrollLeft: number;
    scrollHeight: number;
    scrollWidth: number;
    clientHeight: number;
    clientWidth: number;
    progressY: number;
    progressX: number;
    atStartY: boolean;
    atEndY: boolean;
    atStartX: boolean;
    atEndX: boolean;
}
export interface PanelResizeInfo {
    width: number;
    height: number;
}
export declare class devinuxPanelOption {
    /** Initial content: HTML string, element, d() wrapper or array of them. */
    content: PanelContent;
    /** Enable vertical scrolling. */
    isVertical: boolean;
    /** Enable horizontal scrolling. */
    isHorizontal: boolean;
    /** Show a bar only when its axis overflows; false keeps the bar visible with a full thumb. */
    auto: boolean;
    /** Fade the bars out when the pointer leaves and scrolling stops. */
    autoHide: boolean;
    /** Idle time in ms before an auto-hidden bar fades out. */
    hideDelay: number;
    /** Animate thumb movement, fade and sizing. */
    smooth: boolean;
    /** Animation duration in ms (thumb movement and fade). */
    duration: number;
    /** `inline` reserves a gutter for the bar; `outline` floats an outlined thumb over content. */
    appearance: PanelAppearance;
    /** Thickness of the scrollbar in px. */
    size: number;
    /** Distance between the scrollbar and the panel edge in px. */
    gap: number;
    /** Thumb corner radius; numbers are px, strings accept any CSS length. */
    thumbRadius: number | string;
    /** Minimum thumb length in px. */
    minThumbSize: number;
    /** Thumb color; empty uses the theme default. */
    thumbColor: string;
    /** Thumb color on hover/drag; empty uses the theme default. */
    thumbHoverColor: string;
    /** Track background color; empty uses the theme default. */
    trackColor: string;
    /** Panel width; numbers are px. */
    width: string | number;
    /** Panel height; numbers are px. `auto` hugs the content up to maxHeight. */
    height: string | number;
    /** Maximum panel height; empty = unlimited. */
    maxHeight: string | number;
    /** Panel corner radius; numbers are px. */
    cornerRadius: string | number;
    /** Right-to-left layout: flips the vertical scrollbar to the left edge. */
    rtl: boolean;
    /** Explicit text direction; `auto` inherits from the page. */
    dir: 'ltr' | 'rtl' | 'auto';
    /** Accessible label applied to the panel root. */
    ariaLabel: string;
    /** Extra class(es) applied to the panel root. */
    className: string;
    /** Inline CSS custom properties applied to the panel root. */
    style: Record<string, string>;
    onScroll?: (info: PanelScrollInfo) => void;
    onReachStart?: (axis: 'vertical' | 'horizontal') => void;
    onReachEnd?: (axis: 'vertical' | 'horizontal') => void;
    onResize?: (info: PanelResizeInfo) => void;
}
export declare class devinuxPanel extends devinux {
    option: devinuxPanelOption;
    private rootElement;
    private viewportElement;
    private contentElement;
    private vBar;
    private vThumb;
    private hBar;
    private hThumb;
    private resizeObserver;
    private hideTimer;
    private updateFrame;
    private hovering;
    private draggingAxis;
    private dragPointerId;
    private dragStartPointer;
    private dragStartScroll;
    private dragThumbSize;
    private dragTrackSize;
    private revealedOnce;
    private edgesReady;
    private lastEdges;
    private resizedOnce;
    private lastWidth;
    private lastHeight;
    constructor(option?: Partial<devinuxPanelOption>);
    static create(option?: Partial<devinuxPanelOption>): devinuxPanel;
    static vertical(option?: Partial<devinuxPanelOption>): devinuxPanel;
    static horizontal(option?: Partial<devinuxPanelOption>): devinuxPanel;
    static both(option?: Partial<devinuxPanelOption>): devinuxPanel;
    static auto(option?: Partial<devinuxPanelOption>): devinuxPanel;
    setContent(content: PanelContent): this;
    getContent(): PanelContent;
    setIsVertical(enabled: boolean): this;
    getIsVertical(): boolean;
    setIsHorizontal(enabled: boolean): this;
    getIsHorizontal(): boolean;
    setAxis(mode: PanelAxisMode): this;
    getAxis(): PanelAxisMode;
    setAuto(auto: boolean): this;
    getAuto(): boolean;
    setAutoHide(autoHide: boolean): this;
    getAutoHide(): boolean;
    setHideDelay(delay: number): this;
    getHideDelay(): number;
    setSmooth(smooth: boolean): this;
    getSmooth(): boolean;
    setDuration(duration: number): this;
    getDuration(): number;
    setAppearance(appearance: PanelAppearance): this;
    getAppearance(): PanelAppearance;
    setSize(size: number): this;
    getSize(): number;
    setGap(gap: number): this;
    getGap(): number;
    setThumbRadius(radius: number | string): this;
    getThumbRadius(): number | string;
    setMinThumbSize(size: number): this;
    getMinThumbSize(): number;
    setThumbColor(color: string): this;
    getThumbColor(): string;
    setThumbHoverColor(color: string): this;
    getThumbHoverColor(): string;
    setTrackColor(color: string): this;
    getTrackColor(): string;
    setWidth(width: string | number): this;
    getWidth(): string | number;
    setHeight(height: string | number): this;
    getHeight(): string | number;
    setMaxHeight(maxHeight: string | number): this;
    getMaxHeight(): string | number;
    setCornerRadius(radius: string | number): this;
    getCornerRadius(): string | number;
    setRtl(rtl: boolean): this;
    getRtl(): boolean;
    /**
     * Append content to the panel body.
     *
     * `append(content)` is the documented Panel API. The inherited
     * `d.append(...contents)` overload appends nested content into the panel body
     * as well and returns the `d` wrapper; the returned `this` of the Panel
     * overload keeps the fluent component chain.
     */
    append(content: PanelContent): this;
    append(...contents: dContent[]): d;
    scrollTo(top: number, left?: number, smooth?: boolean): this;
    scrollBy(top: number, left?: number, smooth?: boolean): this;
    scrollToTop(smooth?: boolean): this;
    scrollToBottom(smooth?: boolean): this;
    scrollToStart(smooth?: boolean): this;
    scrollToEnd(smooth?: boolean): this;
    update(): void;
    refresh(): void;
    getScrollInfo(): PanelScrollInfo;
    getContentElement(): HTMLElement | null;
    getViewportElement(): HTMLElement | null;
    render(): d;
    sample(): d;
    protected bindEvents(): void;
    protected absorbTarget(source: HTMLElement): void;
    private readonly onRootPointerEnter;
    private readonly onRootPointerLeave;
    private readonly onRootFocusIn;
    private readonly onRootFocusOut;
    private readonly onViewportScroll;
    private readonly onVerticalBarPointerDown;
    private readonly onHorizontalBarPointerDown;
    private readonly onVerticalThumbPointerDown;
    private readonly onHorizontalThumbPointerDown;
    private readonly onVerticalThumbPointerMove;
    private readonly onHorizontalThumbPointerMove;
    private readonly onVerticalThumbPointerUp;
    private readonly onHorizontalThumbPointerUp;
    private createBar;
    private mountContent;
    private renderContent;
    private observe;
    private scheduleUpdate;
    private clearHideTimer;
    private reveal;
    private scheduleHide;
    private hasVisibleBars;
    private applyOptions;
    private setCssVariable;
    private toCssSize;
    private isRtl;
    private updateBars;
    private emitResize;
    private layoutThumb;
    private fireEdgeEvents;
    private handleBarPointerDown;
    private startDrag;
    private moveDrag;
    private endDrag;
    destroy(): void;
}
