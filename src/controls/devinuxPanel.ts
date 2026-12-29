// Devinux UI Toolkit - Panel Component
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

interface PanelBarRefs {
  bar: HTMLElement;
  thumb: HTMLElement;
}

export class devinuxPanelOption {
  /** Initial content: HTML string, element, d() wrapper or array of them. */
  public content: PanelContent = null;

  /** Enable vertical scrolling. */
  public isVertical: boolean = true;
  /** Enable horizontal scrolling. */
  public isHorizontal: boolean = false;
  /** Show a bar only when its axis overflows; false keeps the bar visible with a full thumb. */
  public auto: boolean = true;
  /** Fade the bars out when the pointer leaves and scrolling stops. */
  public autoHide: boolean = true;
  /** Idle time in ms before an auto-hidden bar fades out. */
  public hideDelay: number = 1200;
  /** Animate thumb movement, fade and sizing. */
  public smooth: boolean = true;
  /** Animation duration in ms (thumb movement and fade). */
  public duration: number = 240;

  /** `inline` reserves a gutter for the bar; `outline` floats an outlined thumb over content. */
  public appearance: PanelAppearance = 'inline';
  /** Thickness of the scrollbar in px. */
  public size: number = 10;
  /** Distance between the scrollbar and the panel edge in px. */
  public gap: number = 3;
  /** Thumb corner radius; numbers are px, strings accept any CSS length. */
  public thumbRadius: number | string = 999;
  /** Minimum thumb length in px. */
  public minThumbSize: number = 28;
  /** Thumb color; empty uses the theme default. */
  public thumbColor: string = '';
  /** Thumb color on hover/drag; empty uses the theme default. */
  public thumbHoverColor: string = '';
  /** Track background color; empty uses the theme default. */
  public trackColor: string = '';

  /** Panel width; numbers are px. */
  public width: string | number = '100%';
  /** Panel height; numbers are px. `auto` hugs the content up to maxHeight. */
  public height: string | number = 'auto';
  /** Maximum panel height; empty = unlimited. */
  public maxHeight: string | number = '';
  /** Panel corner radius; numbers are px. */
  public cornerRadius: string | number = 12;

  /** Right-to-left layout: flips the vertical scrollbar to the left edge. */
  public rtl: boolean = false;
  /** Explicit text direction; `auto` inherits from the page. */
  public dir: 'ltr' | 'rtl' | 'auto' = 'auto';
  /** Accessible label applied to the panel root. */
  public ariaLabel: string = '';
  /** Extra class(es) applied to the panel root. */
  public className: string = '';
  /** Inline CSS custom properties applied to the panel root. */
  public style: Record<string, string> = {};

  // Events
  onScroll?: (info: PanelScrollInfo) => void;
  onReachStart?: (axis: 'vertical' | 'horizontal') => void;
  onReachEnd?: (axis: 'vertical' | 'horizontal') => void;
  onResize?: (info: PanelResizeInfo) => void;
}

export class devinuxPanel extends devinux {
  // Options
  public option: devinuxPanelOption = new devinuxPanelOption();

  // Properties
  private rootElement: HTMLElement | null = null;
  private viewportElement: HTMLElement | null = null;
  private contentElement: HTMLElement | null = null;
  private vBar: HTMLElement | null = null;
  private vThumb: HTMLElement | null = null;
  private hBar: HTMLElement | null = null;
  private hThumb: HTMLElement | null = null;
  private resizeObserver: ResizeObserver | null = null;

  private hideTimer: number | null = null;
  private updateFrame: number | null = null;
  private hovering: boolean = false;
  private draggingAxis: 'vertical' | 'horizontal' | null = null;
  private dragPointerId: number | null = null;
  private dragStartPointer: number = 0;
  private dragStartScroll: number = 0;
  private dragThumbSize: number = 0;
  private dragTrackSize: number = 0;

  private revealedOnce: boolean = false;
  private edgesReady: boolean = false;
  private lastEdges = { yStart: true, yEnd: false, xStart: true, xEnd: false };
  private resizedOnce: boolean = false;
  private lastWidth: number = 0;
  private lastHeight: number = 0;

  // Constructor
  public constructor(option?: Partial<devinuxPanelOption>) {
    super('panel');

    if (option) {
      Object.assign(this.option, option);
    }
  }

  // Static Factories
  public static create(option?: Partial<devinuxPanelOption>): devinuxPanel {
    return new devinuxPanel(option);
  }

  public static vertical(option?: Partial<devinuxPanelOption>): devinuxPanel {
    return new devinuxPanel({ ...option, isVertical: true, isHorizontal: false });
  }

  public static horizontal(option?: Partial<devinuxPanelOption>): devinuxPanel {
    return new devinuxPanel({ ...option, isVertical: false, isHorizontal: true });
  }

  public static both(option?: Partial<devinuxPanelOption>): devinuxPanel {
    return new devinuxPanel({ ...option, isVertical: true, isHorizontal: true });
  }

  public static auto(option?: Partial<devinuxPanelOption>): devinuxPanel {
    return new devinuxPanel({
      ...option,
      isVertical: true,
      isHorizontal: true,
      auto: true,
      autoHide: true
    });
  }

  // Setters & Getters
  public setContent(content: PanelContent): this {
    this.option.content = content;
    this.renderContent();
    return this;
  }

  public getContent(): PanelContent {
    return this.option.content;
  }

  public setIsVertical(enabled: boolean): this {
    this.option.isVertical = enabled;
    this.applyOptions();
    return this;
  }

  public getIsVertical(): boolean {
    return this.option.isVertical;
  }

  public setIsHorizontal(enabled: boolean): this {
    this.option.isHorizontal = enabled;
    this.applyOptions();
    return this;
  }

  public getIsHorizontal(): boolean {
    return this.option.isHorizontal;
  }

  public setAxis(mode: PanelAxisMode): this {
    this.option.isVertical = mode === 'vertical' || mode === 'both';
    this.option.isHorizontal = mode === 'horizontal' || mode === 'both';
    this.applyOptions();
    return this;
  }

  public getAxis(): PanelAxisMode {
    if (this.option.isVertical && this.option.isHorizontal) return 'both';
    if (this.option.isVertical) return 'vertical';
    if (this.option.isHorizontal) return 'horizontal';
    return 'none';
  }

  public setAuto(auto: boolean): this {
    this.option.auto = auto;
    this.updateBars();
    return this;
  }

  public getAuto(): boolean {
    return this.option.auto;
  }

  public setAutoHide(autoHide: boolean): this {
    this.option.autoHide = autoHide;
    this.applyOptions();
    return this;
  }

  public getAutoHide(): boolean {
    return this.option.autoHide;
  }

  public setHideDelay(delay: number): this {
    this.option.hideDelay = Math.max(0, delay);
    return this;
  }

  public getHideDelay(): number {
    return this.option.hideDelay;
  }

  public setSmooth(smooth: boolean): this {
    this.option.smooth = smooth;
    this.applyOptions();
    return this;
  }

  public getSmooth(): boolean {
    return this.option.smooth;
  }

  public setDuration(duration: number): this {
    this.option.duration = Math.max(0, duration);
    this.applyOptions();
    return this;
  }

  public getDuration(): number {
    return this.option.duration;
  }

  public setAppearance(appearance: PanelAppearance): this {
    this.option.appearance = appearance;
    this.applyOptions();
    return this;
  }

  public getAppearance(): PanelAppearance {
    return this.option.appearance;
  }

  public setSize(size: number): this {
    this.option.size = Math.max(2, size);
    this.applyOptions();
    return this;
  }

  public getSize(): number {
    return this.option.size;
  }

  public setGap(gap: number): this {
    this.option.gap = Math.max(0, gap);
    this.applyOptions();
    return this;
  }

  public getGap(): number {
    return this.option.gap;
  }

  public setThumbRadius(radius: number | string): this {
    this.option.thumbRadius = radius;
    this.applyOptions();
    return this;
  }

  public getThumbRadius(): number | string {
    return this.option.thumbRadius;
  }

  public setMinThumbSize(size: number): this {
    this.option.minThumbSize = Math.max(8, size);
    this.updateBars();
    return this;
  }

  public getMinThumbSize(): number {
    return this.option.minThumbSize;
  }

  public setThumbColor(color: string): this {
    this.option.thumbColor = color;
    this.applyOptions();
    return this;
  }

  public getThumbColor(): string {
    return this.option.thumbColor;
  }

  public setThumbHoverColor(color: string): this {
    this.option.thumbHoverColor = color;
    this.applyOptions();
    return this;
  }

  public getThumbHoverColor(): string {
    return this.option.thumbHoverColor;
  }

  public setTrackColor(color: string): this {
    this.option.trackColor = color;
    this.applyOptions();
    return this;
  }

  public getTrackColor(): string {
    return this.option.trackColor;
  }

  public setWidth(width: string | number): this {
    this.option.width = width;
    this.applyOptions();
    return this;
  }

  public getWidth(): string | number {
    return this.option.width;
  }

  public setHeight(height: string | number): this {
    this.option.height = height;
    this.applyOptions();
    return this;
  }

  public getHeight(): string | number {
    return this.option.height;
  }

  public setMaxHeight(maxHeight: string | number): this {
    this.option.maxHeight = maxHeight;
    this.applyOptions();
    return this;
  }

  public getMaxHeight(): string | number {
    return this.option.maxHeight;
  }

  public setCornerRadius(radius: string | number): this {
    this.option.cornerRadius = radius;
    this.applyOptions();
    return this;
  }

  public getCornerRadius(): string | number {
    return this.option.cornerRadius;
  }

  public setRtl(rtl: boolean): this {
    this.option.rtl = rtl;
    this.applyOptions();
    return this;
  }

  public getRtl(): boolean {
    return this.option.rtl;
  }

  // Public Methods
  /**
   * Append content to the panel body.
   *
   * `append(content)` is the documented Panel API. The inherited
   * `d.append(...contents)` overload appends nested content into the panel body
   * as well and returns the `d` wrapper; the returned `this` of the Panel
   * overload keeps the fluent component chain.
   */
  public append(content: PanelContent): this;
  public append(...contents: dContent[]): d;
  public append(...contents: any[]): this | d {
    if (!this.contentElement) return this;

    if (contents.length > 1) {
      const wrap = new d(this.contentElement);
      wrap.append(...(contents as dContent[]));
      this.scheduleUpdate();
      return wrap;
    }

    this.mountContent(this.contentElement, contents[0] as PanelContent);
    this.scheduleUpdate();
    return this;
  }

  public scrollTo(top: number, left?: number, smooth: boolean = this.option.smooth): this {
    const viewport = this.viewportElement;
    if (!viewport) return this;

    viewport.scrollTo({
      top,
      left: left ?? viewport.scrollLeft,
      behavior: smooth ? 'smooth' : 'auto'
    });
    return this;
  }

  public scrollBy(top: number, left: number = 0, smooth: boolean = this.option.smooth): this {
    const viewport = this.viewportElement;
    if (!viewport) return this;

    viewport.scrollBy({
      top,
      left,
      behavior: smooth ? 'smooth' : 'auto'
    });
    return this;
  }

  public scrollToTop(smooth: boolean = this.option.smooth): this {
    const viewport = this.viewportElement;
    return this.scrollTo(0, viewport?.scrollLeft ?? 0, smooth);
  }

  public scrollToBottom(smooth: boolean = this.option.smooth): this {
    const viewport = this.viewportElement;
    if (!viewport) return this;

    return this.scrollTo(Math.max(0, viewport.scrollHeight - viewport.clientHeight), viewport.scrollLeft, smooth);
  }

  public scrollToStart(smooth: boolean = this.option.smooth): this {
    return this.scrollTo(0, 0, smooth);
  }

  public scrollToEnd(smooth: boolean = this.option.smooth): this {
    const viewport = this.viewportElement;
    if (!viewport) return this;

    const maxX = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
    const endX = this.isRtl() ? -maxX : maxX;
    return this.scrollTo(Math.max(0, viewport.scrollHeight - viewport.clientHeight), endX, smooth);
  }

  public update(): void {
    this.updateBars();
  }

  public refresh(): void {
    this.updateBars();
  }

  public getScrollInfo(): PanelScrollInfo {
    const viewport = this.viewportElement;
    if (!viewport) {
      return {
        scrollTop: 0,
        scrollLeft: 0,
        scrollHeight: 0,
        scrollWidth: 0,
        clientHeight: 0,
        clientWidth: 0,
        progressY: 0,
        progressX: 0,
        atStartY: true,
        atEndY: true,
        atStartX: true,
        atEndX: true
      };
    }

    const scrollTop = Math.max(0, viewport.scrollTop);
    const scrollLeft = this.isRtl() ? Math.abs(viewport.scrollLeft) : Math.max(0, viewport.scrollLeft);
    const maxY = Math.max(0, viewport.scrollHeight - viewport.clientHeight);
    const maxX = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
    const progressY = maxY > 0 ? Math.min(1, Math.max(0, scrollTop / maxY)) : 0;
    const progressX = maxX > 0 ? Math.min(1, Math.max(0, scrollLeft / maxX)) : 0;

    return {
      scrollTop,
      scrollLeft,
      scrollHeight: viewport.scrollHeight,
      scrollWidth: viewport.scrollWidth,
      clientHeight: viewport.clientHeight,
      clientWidth: viewport.clientWidth,
      progressY,
      progressX,
      atStartY: progressY <= 0.001,
      atEndY: progressY >= 0.999,
      atStartX: progressX <= 0.001,
      atEndX: progressX >= 0.999
    };
  }

  public getContentElement(): HTMLElement | null {
    return this.contentElement;
  }

  public getViewportElement(): HTMLElement | null {
    return this.viewportElement;
  }

  // Render
  public render(): d {
    if (this.rootElement) return this.$element!;

    const root = document.createElement('div');
    root.id = this.id;
    root.className = 'devinux-panel';
    root.dataset.type = this.classid;

    if (this.option.className) {
      this.option.className
        .split(/\s+/)
        .filter(Boolean)
        .forEach(name => root.classList.add(name));
    }

    const viewport = document.createElement('div');
    viewport.className = 'devinux-panel__viewport';
    viewport.tabIndex = 0;

    const content = document.createElement('div');
    content.className = 'devinux-panel__content';
    viewport.appendChild(content);

    const vertical = this.createBar('vertical');
    const horizontal = this.createBar('horizontal');
    root.append(viewport, vertical.bar, horizontal.bar);

    this.rootElement = root;
    this.viewportElement = viewport;
    this.contentElement = content;
    this.vBar = vertical.bar;
    this.vThumb = vertical.thumb;
    this.hBar = horizontal.bar;
    this.hThumb = horizontal.thumb;
    this.$element = new d(root);

    this.renderContent();
    this.applyOptions();
    this.applyStyles(root, this.option.style);
    this.initialize();
    this.observe();

    // The panel can be rendered while its parent is hidden or before a modal
    // finishes mounting. Measure again over the first layout frames so custom
    // bars reflect the real overflow without requiring a click or scroll.
    const measureAfterMount = (): void => this.scheduleUpdate();
    window.requestAnimationFrame(measureAfterMount);
    window.requestAnimationFrame(() => window.requestAnimationFrame(measureAfterMount));
    window.setTimeout(measureAfterMount, 0);
    window.setTimeout(measureAfterMount, 80);
    return this.$element;
  }

  // Sample
  public sample(): d {
    const lines = Array.from({ length: 24 }, (_, index) => {
      return `<p style="margin: 0 0 0.6rem;">Panel content line ${index + 1} - scroll to reveal the rest of this sample.</p>`;
    }).join('');

    return new devinuxPanel({
      height: 220,
      content: `<div style="padding: 0.75rem;">${lines}</div>`
    }).render();
  }

  // Protected Methods
  protected bindEvents(): void {
    const root = this.rootElement;
    const viewport = this.viewportElement;
    if (!root || !viewport) return;

    root.addEventListener('pointerenter', this.onRootPointerEnter);
    root.addEventListener('pointerleave', this.onRootPointerLeave);
    root.addEventListener('focusin', this.onRootFocusIn);
    root.addEventListener('focusout', this.onRootFocusOut);
    viewport.addEventListener('scroll', this.onViewportScroll, { passive: true });

    if (this.vBar && this.vThumb) {
      this.vBar.addEventListener('pointerdown', this.onVerticalBarPointerDown);
      this.vThumb.addEventListener('pointerdown', this.onVerticalThumbPointerDown);
      this.vThumb.addEventListener('pointermove', this.onVerticalThumbPointerMove);
      this.vThumb.addEventListener('pointerup', this.onVerticalThumbPointerUp);
      this.vThumb.addEventListener('pointercancel', this.onVerticalThumbPointerUp);
      this.vThumb.addEventListener('lostpointercapture', this.onVerticalThumbPointerUp);
    }

    if (this.hBar && this.hThumb) {
      this.hBar.addEventListener('pointerdown', this.onHorizontalBarPointerDown);
      this.hThumb.addEventListener('pointerdown', this.onHorizontalThumbPointerDown);
      this.hThumb.addEventListener('pointermove', this.onHorizontalThumbPointerMove);
      this.hThumb.addEventListener('pointerup', this.onHorizontalThumbPointerUp);
      this.hThumb.addEventListener('pointercancel', this.onHorizontalThumbPointerUp);
      this.hThumb.addEventListener('lostpointercapture', this.onHorizontalThumbPointerUp);
    }
  }

  protected absorbTarget(source: HTMLElement): void {
    if (this.option.content !== null && this.option.content !== undefined) return;
    if (!this.contentElement || source.childNodes.length === 0) return;

    while (source.firstChild) {
      this.contentElement.appendChild(source.firstChild);
    }

    this.scheduleUpdate();
  }

  // Private Methods
  private readonly onRootPointerEnter = (): void => {
    this.hovering = true;
    this.reveal();
  };

  private readonly onRootPointerLeave = (): void => {
    this.hovering = false;
    this.scheduleHide();
  };

  private readonly onRootFocusIn = (): void => {
    this.reveal();
  };

  private readonly onRootFocusOut = (): void => {
    this.scheduleHide();
  };

  private readonly onViewportScroll = (): void => {
    this.updateBars();
    const info = this.getScrollInfo();
    this.fireEdgeEvents(info);
    this.trigger('scroll', info);
    this.option.onScroll?.(info);

    if (this.option.autoHide) {
      this.reveal();
    }
  };

  private readonly onVerticalBarPointerDown = (event: PointerEvent): void => {
    this.handleBarPointerDown('vertical', event);
  };

  private readonly onHorizontalBarPointerDown = (event: PointerEvent): void => {
    this.handleBarPointerDown('horizontal', event);
  };

  private readonly onVerticalThumbPointerDown = (event: PointerEvent): void => {
    this.startDrag('vertical', event);
  };

  private readonly onHorizontalThumbPointerDown = (event: PointerEvent): void => {
    this.startDrag('horizontal', event);
  };

  private readonly onVerticalThumbPointerMove = (event: PointerEvent): void => {
    this.moveDrag('vertical', event);
  };

  private readonly onHorizontalThumbPointerMove = (event: PointerEvent): void => {
    this.moveDrag('horizontal', event);
  };

  private readonly onVerticalThumbPointerUp = (event: PointerEvent): void => {
    this.endDrag('vertical', event.pointerId);
  };

  private readonly onHorizontalThumbPointerUp = (event: PointerEvent): void => {
    this.endDrag('horizontal', event.pointerId);
  };

  private createBar(axis: 'vertical' | 'horizontal'): PanelBarRefs {
    const bar = document.createElement('div');
    bar.className = `devinux-panel__bar devinux-panel__bar--${axis}`;
    bar.hidden = true;
    bar.setAttribute('aria-hidden', 'true');

    const thumb = document.createElement('div');
    thumb.className = 'devinux-panel__thumb';
    bar.appendChild(thumb);

    return { bar, thumb };
  }

  private mountContent(target: HTMLElement, content: PanelContent): void {
    if (content === null || content === undefined) return;

    if (Array.isArray(content)) {
      content.forEach(item => this.mountContent(target, item));
      return;
    }

    if (typeof content === 'string') {
      target.insertAdjacentHTML('beforeend', content);
      return;
    }

    if (content instanceof d) {
      const node = content.get(0);
      if (node) target.appendChild(node);
      return;
    }

    if (content instanceof Node) {
      target.appendChild(content);
      return;
    }

    Array.from(content as ArrayLike<Node>).forEach(node => {
      if (node instanceof Node) target.appendChild(node);
    });
  }

  private renderContent(): void {
    const content = this.contentElement;
    if (!content) return;

    content.innerHTML = '';
    this.mountContent(content, this.option.content);
    this.scheduleUpdate();
  }

  private observe(): void {
    if (typeof ResizeObserver === 'undefined') return;

    this.resizeObserver = new ResizeObserver(() => this.scheduleUpdate());
    if (this.rootElement) this.resizeObserver.observe(this.rootElement);
    if (this.viewportElement) this.resizeObserver.observe(this.viewportElement);
    if (this.contentElement) this.resizeObserver.observe(this.contentElement);
  }

  private scheduleUpdate(): void {
    if (this.updateFrame !== null) return;

    this.updateFrame = window.requestAnimationFrame(() => {
      this.updateFrame = null;
      this.updateBars();
    });
  }

  private clearHideTimer(): void {
    if (this.hideTimer !== null) {
      window.clearTimeout(this.hideTimer);
      this.hideTimer = null;
    }
  }

  private reveal(): void {
    const root = this.rootElement;
    if (!root) return;

    this.clearHideTimer();
    if (!this.hasVisibleBars()) return;

    root.classList.add('is-visible');
    this.scheduleHide();
  }

  private scheduleHide(): void {
    if (!this.option.autoHide) return;

    this.clearHideTimer();
    const delay = Number.isFinite(this.option.hideDelay) ? Math.max(0, this.option.hideDelay) : 1200;

    this.hideTimer = window.setTimeout(() => {
      this.hideTimer = null;
      const root = this.rootElement;
      if (!root) return;
      if (this.hovering || this.draggingAxis || root.contains(document.activeElement)) return;

      root.classList.remove('is-visible');
    }, delay);
  }

  private hasVisibleBars(): boolean {
    const vertical = !!this.vBar && !this.vBar.hidden;
    const horizontal = !!this.hBar && !this.hBar.hidden;
    return vertical || horizontal;
  }

  private applyOptions(): void {
    const root = this.rootElement;
    if (!root) return;

    root.classList.toggle('devinux-panel--vertical', this.option.isVertical);
    root.classList.toggle('devinux-panel--horizontal', this.option.isHorizontal);
    root.classList.toggle('devinux-panel--inline', this.option.appearance === 'inline');
    root.classList.toggle('devinux-panel--outline', this.option.appearance === 'outline');
    root.classList.toggle('devinux-panel--auto-hide', this.option.autoHide);
    root.classList.toggle('devinux-panel--no-smooth', !this.option.smooth);
    root.classList.toggle('devinux-panel--rtl', this.option.rtl);

    this.setCssVariable(root, '--devinux-panel-size', this.toCssSize(Math.max(2, this.option.size)));
    this.setCssVariable(root, '--devinux-panel-gap', this.toCssSize(Math.max(0, this.option.gap)));
    this.setCssVariable(root, '--devinux-panel-radius', this.toCssSize(this.option.thumbRadius));
    this.setCssVariable(root, '--devinux-panel-duration', `${Math.max(0, this.option.duration)}ms`);
    this.setCssVariable(root, '--devinux-panel-thumb', this.option.thumbColor);
    this.setCssVariable(root, '--devinux-panel-thumb-hover', this.option.thumbHoverColor);
    this.setCssVariable(root, '--devinux-panel-track', this.option.trackColor);

    root.style.width = this.toCssSize(this.option.width);
    root.style.height = this.toCssSize(this.option.height);
    root.style.maxHeight = this.toCssSize(this.option.maxHeight);
    root.style.borderRadius = this.toCssSize(this.option.cornerRadius);

    const rtl = this.option.rtl || this.option.dir === 'rtl';
    if (rtl) {
      root.dir = 'rtl';
    } else if (this.option.dir === 'ltr') {
      root.dir = 'ltr';
    } else {
      root.removeAttribute('dir');
    }

    if (this.option.ariaLabel) {
      root.setAttribute('aria-label', this.option.ariaLabel);
    } else {
      root.removeAttribute('aria-label');
    }

    this.updateBars();
  }

  private setCssVariable(root: HTMLElement, name: string, value: string | number | null | undefined): void {
    const text = this.toCssSize(value);
    if (text) {
      root.style.setProperty(name, text);
    } else {
      root.style.removeProperty(name);
    }
  }

  private toCssSize(value: string | number | null | undefined): string {
    if (value === null || value === undefined || value === '') return '';
    if (typeof value === 'number') return `${value}px`;
    return value;
  }

  private isRtl(): boolean {
    if (this.option.rtl) return true;
    if (this.option.dir === 'ltr') return false;
    if (this.option.dir === 'rtl') return true;

    const root = this.rootElement;
    return !!root && window.getComputedStyle(root).direction === 'rtl';
  }

  private updateBars(): void {
    const root = this.rootElement;
    const viewport = this.viewportElement;
    if (!root || !viewport) return;

    const maxY = Math.max(0, viewport.scrollHeight - viewport.clientHeight);
    const maxX = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
    const showVertical = this.option.isVertical && (this.option.auto ? maxY > 1 : true);
    const showHorizontal = this.option.isHorizontal && (this.option.auto ? maxX > 1 : true);

    if (this.vBar) this.vBar.hidden = !showVertical;
    if (this.hBar) this.hBar.hidden = !showHorizontal;

    if (showVertical) this.layoutThumb('vertical');
    if (showHorizontal) this.layoutThumb('horizontal');

    const hasBars = showVertical || showHorizontal;

    if (hasBars && !this.option.autoHide) {
      root.classList.add('is-visible');
    } else if (!hasBars) {
      root.classList.remove('is-visible');
    }

    if (hasBars && this.option.autoHide && !this.revealedOnce) {
      this.revealedOnce = true;
      this.reveal();
    }

    const info = this.getScrollInfo();
    if (!this.edgesReady) {
      this.edgesReady = true;
      this.lastEdges = {
        yStart: info.atStartY,
        yEnd: info.atEndY,
        xStart: info.atStartX,
        xEnd: info.atEndX
      };
    }

    this.emitResize(viewport);
  }

  private emitResize(viewport: HTMLElement): void {
    const width = viewport.clientWidth;
    const height = viewport.clientHeight;
    if (this.lastWidth === width && this.lastHeight === height) return;

    const first = !this.resizedOnce;
    this.resizedOnce = true;
    this.lastWidth = width;
    this.lastHeight = height;

    if (first) return;

    const info: PanelResizeInfo = { width, height };
    this.trigger('resize', info);
    this.option.onResize?.(info);
  }

  private layoutThumb(axis: 'vertical' | 'horizontal'): void {
    const viewport = this.viewportElement;
    const bar = axis === 'vertical' ? this.vBar : this.hBar;
    const thumb = axis === 'vertical' ? this.vThumb : this.hThumb;
    if (!viewport || !bar || !thumb) return;

    const track = axis === 'vertical' ? bar.clientHeight : bar.clientWidth;
    const client = axis === 'vertical' ? viewport.clientHeight : viewport.clientWidth;
    const scrollSize = axis === 'vertical' ? viewport.scrollHeight : viewport.scrollWidth;
    const maxScroll = Math.max(0, scrollSize - client);

    const ratio = scrollSize > 0 ? Math.min(1, client / scrollSize) : 1;
    const minThumb = Math.max(8, this.option.minThumbSize);
    const thumbSize = Math.min(track, Math.max(minThumb, track * ratio));
    const free = Math.max(0, track - thumbSize);

    let offset = 0;
    if (maxScroll > 0 && free > 0) {
      if (axis === 'vertical') {
        const progress = Math.min(1, Math.max(0, viewport.scrollTop / maxScroll));
        offset = free * progress;
      } else {
        const progress = Math.min(1, Math.max(0, Math.abs(viewport.scrollLeft) / maxScroll));
        offset = free * (this.isRtl() ? 1 - progress : progress);
      }
    }

    if (axis === 'vertical') {
      thumb.style.height = `${thumbSize}px`;
      thumb.style.transform = `translate3d(0, ${offset}px, 0)`;
    } else {
      thumb.style.width = `${thumbSize}px`;
      thumb.style.transform = `translate3d(${offset}px, 0, 0)`;
    }
  }

  private fireEdgeEvents(info: PanelScrollInfo): void {
    const yScrollable = this.option.isVertical && info.scrollHeight - info.clientHeight > 1;
    const xScrollable = this.option.isHorizontal && info.scrollWidth - info.clientWidth > 1;

    const yStart = yScrollable && info.atStartY;
    const yEnd = yScrollable && info.atEndY;
    const xStart = xScrollable && info.atStartX;
    const xEnd = xScrollable && info.atEndX;

    if (yScrollable) {
      if (yStart && !this.lastEdges.yStart) {
        this.trigger('reachStart', 'vertical');
        this.option.onReachStart?.('vertical');
      }
      if (yEnd && !this.lastEdges.yEnd) {
        this.trigger('reachEnd', 'vertical');
        this.option.onReachEnd?.('vertical');
      }
    }

    if (xScrollable) {
      if (xStart && !this.lastEdges.xStart) {
        this.trigger('reachStart', 'horizontal');
        this.option.onReachStart?.('horizontal');
      }
      if (xEnd && !this.lastEdges.xEnd) {
        this.trigger('reachEnd', 'horizontal');
        this.option.onReachEnd?.('horizontal');
      }
    }

    this.lastEdges = {
      yStart: yScrollable ? yStart : this.lastEdges.yStart,
      yEnd: yScrollable ? yEnd : this.lastEdges.yEnd,
      xStart: xScrollable ? xStart : this.lastEdges.xStart,
      xEnd: xScrollable ? xEnd : this.lastEdges.xEnd
    };
  }

  private handleBarPointerDown(axis: 'vertical' | 'horizontal', event: PointerEvent): void {
    if (event.pointerType === 'mouse' && event.button !== 0) return;

    const target = event.target as HTMLElement | null;
    if (target?.closest('.devinux-panel__thumb')) return;

    const viewport = this.viewportElement;
    const bar = axis === 'vertical' ? this.vBar : this.hBar;
    const thumb = axis === 'vertical' ? this.vThumb : this.hThumb;
    if (!viewport || !bar || !thumb) return;

    const thumbRect = thumb.getBoundingClientRect();
    const center = axis === 'vertical'
      ? thumbRect.top + thumbRect.height / 2
      : thumbRect.left + thumbRect.width / 2;
    const pointer = axis === 'vertical' ? event.clientY : event.clientX;
    const direction = pointer < center ? -1 : 1;
    const page = axis === 'vertical' ? viewport.clientHeight : viewport.clientWidth;
    const behavior: ScrollBehavior = this.option.smooth ? 'smooth' : 'auto';

    event.preventDefault();
    if (axis === 'vertical') {
      viewport.scrollBy({ top: direction * page, behavior });
    } else {
      viewport.scrollBy({ left: direction * page, behavior });
    }
    this.reveal();
  }

  private startDrag(axis: 'vertical' | 'horizontal', event: PointerEvent): void {
    if (event.pointerType === 'mouse' && event.button !== 0) return;

    const viewport = this.viewportElement;
    const bar = axis === 'vertical' ? this.vBar : this.hBar;
    const thumb = axis === 'vertical' ? this.vThumb : this.hThumb;
    if (!viewport || !bar || !thumb) return;

    event.preventDefault();
    event.stopPropagation();

    this.draggingAxis = axis;
    this.dragPointerId = event.pointerId;
    this.dragStartPointer = axis === 'vertical' ? event.clientY : event.clientX;
    this.dragStartScroll = axis === 'vertical' ? viewport.scrollTop : viewport.scrollLeft;
    this.dragThumbSize = axis === 'vertical' ? thumb.offsetHeight : thumb.offsetWidth;
    this.dragTrackSize = axis === 'vertical' ? bar.clientHeight : bar.clientWidth;

    try {
      thumb.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture is optional for older browsers.
    }

    this.clearHideTimer();
    this.rootElement?.classList.add('is-dragging', 'is-visible');
  }

  private moveDrag(axis: 'vertical' | 'horizontal', event: PointerEvent): void {
    if (this.draggingAxis !== axis || this.dragPointerId !== event.pointerId) return;

    const viewport = this.viewportElement;
    if (!viewport) return;

    const current = axis === 'vertical' ? event.clientY : event.clientX;
    const free = Math.max(1, this.dragTrackSize - this.dragThumbSize);
    const maxScroll = axis === 'vertical'
      ? Math.max(0, viewport.scrollHeight - viewport.clientHeight)
      : Math.max(0, viewport.scrollWidth - viewport.clientWidth);
    const delta = ((current - this.dragStartPointer) / free) * maxScroll;

    if (axis === 'vertical') {
      viewport.scrollTop = this.dragStartScroll + delta;
    } else {
      viewport.scrollLeft = this.dragStartScroll + delta;
    }
  }

  private endDrag(axis: 'vertical' | 'horizontal', pointerId: number): void {
    if (this.draggingAxis !== axis || this.dragPointerId !== pointerId) return;

    const thumb = axis === 'vertical' ? this.vThumb : this.hThumb;
    this.draggingAxis = null;
    this.dragPointerId = null;

    if (thumb) {
      try {
        if (thumb.hasPointerCapture(pointerId)) {
          thumb.releasePointerCapture(pointerId);
        }
      } catch {
        // Ignore browsers without pointer capture support.
      }
    }

    this.rootElement?.classList.remove('is-dragging');
    this.updateBars();
    this.scheduleHide();
  }

  // Destroy
  public destroy(): void {
    this.clearHideTimer();

    if (this.updateFrame !== null) {
      window.cancelAnimationFrame(this.updateFrame);
      this.updateFrame = null;
    }

    this.resizeObserver?.disconnect();
    this.resizeObserver = null;

    this.rootElement = null;
    this.viewportElement = null;
    this.contentElement = null;
    this.vBar = null;
    this.vThumb = null;
    this.hBar = null;
    this.hThumb = null;
    this.draggingAxis = null;
    this.dragPointerId = null;
    this.hovering = false;
    this.revealedOnce = false;
    this.edgesReady = false;
    this.resizedOnce = false;
    this.lastWidth = 0;
    this.lastHeight = 0;

    super.destroy();
  }
}
