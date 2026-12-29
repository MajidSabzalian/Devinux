import { devinux, d } from '../base/devinux.js';
/**
 * DEVINUX COMPONENT INSTRUCTIONS
 *
 * Latest Changes:
 * - Added the Slider component with configurable items, bullets, arrows and autoplay.
 * - Added the four movement directions: left, right, up and down.
 * - Added the two transition positions: relative (slide) and absolute (stacked fade).
 * - Added the Timeout/Interval settings, hover pause and a timer progress bar.
 * - Added image items, captions and content items; the height follows the content by default.
 * - Slides keep their flex layout slot and the transform only moves them to the
 *   slot around the active slide, so every direction renders one slide at a time.
 * - The content of an image item floats over the picture, and its caption is a gradient overlay.
 *
 * Requirements:
 * - Keep devinuxSliderOption defaults so the component works without options.
 * - The item size must follow its content unless `height` is set.
 * - Autoplay timing is driven by a JavaScript timer so it also advances when the progress bar is hidden;
 *   the progress bar mirrors the same countdown.
 * - Keep the track LTR so the layout slot of a slide is predictable; apply RTL on the media.
 * - Keep every internal helper private and keep the class member order of the toolkit.
 */
export type SliderDirection = 'left' | 'right' | 'up' | 'down';
export type SliderPosition = 'relative' | 'absolute';
export type SliderBulletPosition = 'top' | 'bottom' | 'start' | 'end';
export type SliderBulletShape = 'dot' | 'bar' | 'number';
export type SliderContent = string | HTMLElement | d;
export interface SliderItem {
    id?: string;
    image?: string;
    alt?: string;
    title?: string;
    caption?: string;
    content?: SliderContent;
    href?: string;
    target?: '_self' | '_blank' | '_parent' | '_top';
    rel?: string;
}
export declare class devinuxSliderOption {
    items: SliderItem[];
    activeIndex: number;
    direction: SliderDirection;
    position: SliderPosition;
    loop: boolean;
    duration: number;
    height: string | number;
    imageFit: 'cover' | 'contain';
    arrows: boolean;
    bullets: boolean;
    bulletPosition: SliderBulletPosition;
    bulletShape: SliderBulletShape;
    bulletClickable: boolean;
    autoplay: boolean;
    interval: number;
    timeout: number;
    pauseOnHover: boolean;
    progress: boolean;
    progressPosition: 'top' | 'bottom';
    radius: string | number;
    rtl: boolean;
    dir: 'ltr' | 'rtl' | 'auto';
    ariaLabel: string;
    className: string;
    style: Record<string, string>;
    prevText: string;
    nextText: string;
    bulletText: string;
    onChange?: (item: SliderItem, index: number) => void;
    onNext?: (item: SliderItem, index: number) => void;
    onPrev?: (item: SliderItem, index: number) => void;
    onPlay?: () => void;
    onPause?: () => void;
    onItemClick?: (item: SliderItem, index: number, e: MouseEvent) => void;
}
export declare class devinuxSlider extends devinux {
    option: devinuxSliderOption;
    private rootElement;
    private trackElement;
    private bulletsElement;
    private progressElement;
    private progressBarElement;
    private prevArrow;
    private nextArrow;
    private slideElements;
    private bulletElements;
    private activeIndex;
    private userPaused;
    private hoverPaused;
    private progressStarted;
    private timeoutTimer;
    private autoplayTimer;
    private advanceDeadline;
    private advanceRemaining;
    constructor(option?: Partial<devinuxSliderOption>);
    setItems(items: SliderItem[]): this;
    getItems(): SliderItem[];
    setActiveIndex(index: number): this;
    getActiveIndex(): number;
    getActiveItem(): SliderItem | undefined;
    setDirection(direction: SliderDirection): this;
    getDirection(): SliderDirection;
    setPosition(position: SliderPosition): this;
    getPosition(): SliderPosition;
    setInterval(interval: number): this;
    getInterval(): number;
    setTimeout(timeout: number): this;
    getTimeout(): number;
    setAutoplay(autoplay: boolean): this;
    getAutoplay(): boolean;
    setArrows(arrows: boolean): this;
    setBullets(bullets: boolean): this;
    setRtl(rtl: boolean): this;
    getRtl(): boolean;
    next(): this;
    prev(): this;
    goTo(index: number, restart?: boolean): this;
    play(): this;
    pause(): this;
    isPlaying(): boolean;
    addItem(item: SliderItem): this;
    removeItem(target: number | string): this;
    refresh(): void;
    render(): d;
    sample(): d;
    protected bindEvents(): void;
    private buildViewport;
    private buildSlides;
    private fillSlide;
    private fillContent;
    private buildArrow;
    private arrowIcon;
    private updateArrowIcons;
    private buildBullets;
    private rebuildBullets;
    private buildProgress;
    private applyDirection;
    private applyPosition;
    private applyControls;
    private applyMetrics;
    private toCssSize;
    private refreshRtl;
    private updateSlides;
    /**
     * Slides keep the layout slot they get from the flex track, so the transform
     * only moves them to the slot they should occupy around the active slide.
     * Subtracting the layout index keeps every idle slide parked outside the
     * viewport while the whole strip travels together.
     */
    private slideTransform;
    private isVertical;
    private isReverse;
    private updateBullets;
    private canAutoplay;
    private startAutoplayAfterBuild;
    private startAutoplay;
    private stopAutoplay;
    /**
     * Starts a fresh countdown for the active slide and restarts the timer bar.
     * The JavaScript timer drives the slider, so autoplay also works when the
     * progress bar is hidden.
     */
    private restartCycle;
    private scheduleAdvance;
    private pauseCycle;
    private resumeCycle;
    private restartProgress;
    private resumeProgress;
    private stopProgress;
    private shouldPauseProgress;
    private updateProgressVisibility;
    private clearTimeoutTimer;
    private clearAutoplayTimer;
    private handleClick;
    private handleMouseEnter;
    private handleMouseLeave;
    destroy(): void;
    static create(option?: Partial<devinuxSliderOption>): devinuxSlider;
    static image(option?: Partial<devinuxSliderOption>): devinuxSlider;
}
