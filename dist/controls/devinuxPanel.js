// Devinux UI Toolkit - Panel Component
import { devinux, d } from '../base/devinux.js';
export class devinuxPanelOption {
    /** Initial content: HTML string, element, d() wrapper or array of them. */
    content = null;
    /** Enable vertical scrolling. */
    isVertical = true;
    /** Enable horizontal scrolling. */
    isHorizontal = false;
    /** Show a bar only when its axis overflows; false keeps the bar visible with a full thumb. */
    auto = true;
    /** Fade the bars out when the pointer leaves and scrolling stops. */
    autoHide = true;
    /** Idle time in ms before an auto-hidden bar fades out. */
    hideDelay = 1200;
    /** Animate thumb movement, fade and sizing. */
    smooth = true;
    /** Animation duration in ms (thumb movement and fade). */
    duration = 240;
    /** `inline` reserves a gutter for the bar; `outline` floats an outlined thumb over content. */
    appearance = 'inline';
    /** Thickness of the scrollbar in px. */
    size = 10;
    /** Distance between the scrollbar and the panel edge in px. */
    gap = 3;
    /** Thumb corner radius; numbers are px, strings accept any CSS length. */
    thumbRadius = 999;
    /** Minimum thumb length in px. */
    minThumbSize = 28;
    /** Thumb color; empty uses the theme default. */
    thumbColor = '';
    /** Thumb color on hover/drag; empty uses the theme default. */
    thumbHoverColor = '';
    /** Track background color; empty uses the theme default. */
    trackColor = '';
    /** Panel width; numbers are px. */
    width = '100%';
    /** Panel height; numbers are px. `auto` hugs the content up to maxHeight. */
    height = 'auto';
    /** Maximum panel height; empty = unlimited. */
    maxHeight = '';
    /** Panel corner radius; numbers are px. */
    cornerRadius = 12;
    /** Right-to-left layout: flips the vertical scrollbar to the left edge. */
    rtl = false;
    /** Explicit text direction; `auto` inherits from the page. */
    dir = 'auto';
    /** Accessible label applied to the panel root. */
    ariaLabel = '';
    /** Extra class(es) applied to the panel root. */
    className = '';
    /** Inline CSS custom properties applied to the panel root. */
    style = {};
    // Events
    onScroll;
    onReachStart;
    onReachEnd;
    onResize;
}
export class devinuxPanel extends devinux {
    // Options
    option = new devinuxPanelOption();
    // Properties
    rootElement = null;
    viewportElement = null;
    contentElement = null;
    vBar = null;
    vThumb = null;
    hBar = null;
    hThumb = null;
    resizeObserver = null;
    hideTimer = null;
    updateFrame = null;
    hovering = false;
    draggingAxis = null;
    dragPointerId = null;
    dragStartPointer = 0;
    dragStartScroll = 0;
    dragThumbSize = 0;
    dragTrackSize = 0;
    revealedOnce = false;
    edgesReady = false;
    lastEdges = { yStart: true, yEnd: false, xStart: true, xEnd: false };
    resizedOnce = false;
    lastWidth = 0;
    lastHeight = 0;
    // Constructor
    constructor(option) {
        super('panel');
        if (option) {
            Object.assign(this.option, option);
        }
    }
    // Static Factories
    static create(option) {
        return new devinuxPanel(option);
    }
    static vertical(option) {
        return new devinuxPanel({ ...option, isVertical: true, isHorizontal: false });
    }
    static horizontal(option) {
        return new devinuxPanel({ ...option, isVertical: false, isHorizontal: true });
    }
    static both(option) {
        return new devinuxPanel({ ...option, isVertical: true, isHorizontal: true });
    }
    static auto(option) {
        return new devinuxPanel({
            ...option,
            isVertical: true,
            isHorizontal: true,
            auto: true,
            autoHide: true
        });
    }
    // Setters & Getters
    setContent(content) {
        this.option.content = content;
        this.renderContent();
        return this;
    }
    getContent() {
        return this.option.content;
    }
    setIsVertical(enabled) {
        this.option.isVertical = enabled;
        this.applyOptions();
        return this;
    }
    getIsVertical() {
        return this.option.isVertical;
    }
    setIsHorizontal(enabled) {
        this.option.isHorizontal = enabled;
        this.applyOptions();
        return this;
    }
    getIsHorizontal() {
        return this.option.isHorizontal;
    }
    setAxis(mode) {
        this.option.isVertical = mode === 'vertical' || mode === 'both';
        this.option.isHorizontal = mode === 'horizontal' || mode === 'both';
        this.applyOptions();
        return this;
    }
    getAxis() {
        if (this.option.isVertical && this.option.isHorizontal)
            return 'both';
        if (this.option.isVertical)
            return 'vertical';
        if (this.option.isHorizontal)
            return 'horizontal';
        return 'none';
    }
    setAuto(auto) {
        this.option.auto = auto;
        this.updateBars();
        return this;
    }
    getAuto() {
        return this.option.auto;
    }
    setAutoHide(autoHide) {
        this.option.autoHide = autoHide;
        this.applyOptions();
        return this;
    }
    getAutoHide() {
        return this.option.autoHide;
    }
    setHideDelay(delay) {
        this.option.hideDelay = Math.max(0, delay);
        return this;
    }
    getHideDelay() {
        return this.option.hideDelay;
    }
    setSmooth(smooth) {
        this.option.smooth = smooth;
        this.applyOptions();
        return this;
    }
    getSmooth() {
        return this.option.smooth;
    }
    setDuration(duration) {
        this.option.duration = Math.max(0, duration);
        this.applyOptions();
        return this;
    }
    getDuration() {
        return this.option.duration;
    }
    setAppearance(appearance) {
        this.option.appearance = appearance;
        this.applyOptions();
        return this;
    }
    getAppearance() {
        return this.option.appearance;
    }
    setSize(size) {
        this.option.size = Math.max(2, size);
        this.applyOptions();
        return this;
    }
    getSize() {
        return this.option.size;
    }
    setGap(gap) {
        this.option.gap = Math.max(0, gap);
        this.applyOptions();
        return this;
    }
    getGap() {
        return this.option.gap;
    }
    setThumbRadius(radius) {
        this.option.thumbRadius = radius;
        this.applyOptions();
        return this;
    }
    getThumbRadius() {
        return this.option.thumbRadius;
    }
    setMinThumbSize(size) {
        this.option.minThumbSize = Math.max(8, size);
        this.updateBars();
        return this;
    }
    getMinThumbSize() {
        return this.option.minThumbSize;
    }
    setThumbColor(color) {
        this.option.thumbColor = color;
        this.applyOptions();
        return this;
    }
    getThumbColor() {
        return this.option.thumbColor;
    }
    setThumbHoverColor(color) {
        this.option.thumbHoverColor = color;
        this.applyOptions();
        return this;
    }
    getThumbHoverColor() {
        return this.option.thumbHoverColor;
    }
    setTrackColor(color) {
        this.option.trackColor = color;
        this.applyOptions();
        return this;
    }
    getTrackColor() {
        return this.option.trackColor;
    }
    setWidth(width) {
        this.option.width = width;
        this.applyOptions();
        return this;
    }
    getWidth() {
        return this.option.width;
    }
    setHeight(height) {
        this.option.height = height;
        this.applyOptions();
        return this;
    }
    getHeight() {
        return this.option.height;
    }
    setMaxHeight(maxHeight) {
        this.option.maxHeight = maxHeight;
        this.applyOptions();
        return this;
    }
    getMaxHeight() {
        return this.option.maxHeight;
    }
    setCornerRadius(radius) {
        this.option.cornerRadius = radius;
        this.applyOptions();
        return this;
    }
    getCornerRadius() {
        return this.option.cornerRadius;
    }
    setRtl(rtl) {
        this.option.rtl = rtl;
        this.applyOptions();
        return this;
    }
    getRtl() {
        return this.option.rtl;
    }
    append(...contents) {
        if (!this.contentElement)
            return this;
        if (contents.length > 1) {
            const wrap = new d(this.contentElement);
            wrap.append(...contents);
            this.scheduleUpdate();
            return wrap;
        }
        this.mountContent(this.contentElement, contents[0]);
        this.scheduleUpdate();
        return this;
    }
    scrollTo(top, left, smooth = this.option.smooth) {
        const viewport = this.viewportElement;
        if (!viewport)
            return this;
        viewport.scrollTo({
            top,
            left: left ?? viewport.scrollLeft,
            behavior: smooth ? 'smooth' : 'auto'
        });
        return this;
    }
    scrollBy(top, left = 0, smooth = this.option.smooth) {
        const viewport = this.viewportElement;
        if (!viewport)
            return this;
        viewport.scrollBy({
            top,
            left,
            behavior: smooth ? 'smooth' : 'auto'
        });
        return this;
    }
    scrollToTop(smooth = this.option.smooth) {
        const viewport = this.viewportElement;
        return this.scrollTo(0, viewport?.scrollLeft ?? 0, smooth);
    }
    scrollToBottom(smooth = this.option.smooth) {
        const viewport = this.viewportElement;
        if (!viewport)
            return this;
        return this.scrollTo(Math.max(0, viewport.scrollHeight - viewport.clientHeight), viewport.scrollLeft, smooth);
    }
    scrollToStart(smooth = this.option.smooth) {
        return this.scrollTo(0, 0, smooth);
    }
    scrollToEnd(smooth = this.option.smooth) {
        const viewport = this.viewportElement;
        if (!viewport)
            return this;
        const maxX = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
        const endX = this.isRtl() ? -maxX : maxX;
        return this.scrollTo(Math.max(0, viewport.scrollHeight - viewport.clientHeight), endX, smooth);
    }
    update() {
        this.updateBars();
    }
    refresh() {
        this.updateBars();
    }
    getScrollInfo() {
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
    getContentElement() {
        return this.contentElement;
    }
    getViewportElement() {
        return this.viewportElement;
    }
    // Render
    render() {
        if (this.rootElement)
            return this.$element;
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
        const measureAfterMount = () => this.scheduleUpdate();
        window.requestAnimationFrame(measureAfterMount);
        window.requestAnimationFrame(() => window.requestAnimationFrame(measureAfterMount));
        window.setTimeout(measureAfterMount, 0);
        window.setTimeout(measureAfterMount, 80);
        return this.$element;
    }
    // Sample
    sample() {
        const lines = Array.from({ length: 24 }, (_, index) => {
            return `<p style="margin: 0 0 0.6rem;">Panel content line ${index + 1} - scroll to reveal the rest of this sample.</p>`;
        }).join('');
        return new devinuxPanel({
            height: 220,
            content: `<div style="padding: 0.75rem;">${lines}</div>`
        }).render();
    }
    // Protected Methods
    bindEvents() {
        const root = this.rootElement;
        const viewport = this.viewportElement;
        if (!root || !viewport)
            return;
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
    absorbTarget(source) {
        if (this.option.content !== null && this.option.content !== undefined)
            return;
        if (!this.contentElement || source.childNodes.length === 0)
            return;
        while (source.firstChild) {
            this.contentElement.appendChild(source.firstChild);
        }
        this.scheduleUpdate();
    }
    // Private Methods
    onRootPointerEnter = () => {
        this.hovering = true;
        this.reveal();
    };
    onRootPointerLeave = () => {
        this.hovering = false;
        this.scheduleHide();
    };
    onRootFocusIn = () => {
        this.reveal();
    };
    onRootFocusOut = () => {
        this.scheduleHide();
    };
    onViewportScroll = () => {
        this.updateBars();
        const info = this.getScrollInfo();
        this.fireEdgeEvents(info);
        this.trigger('scroll', info);
        this.option.onScroll?.(info);
        if (this.option.autoHide) {
            this.reveal();
        }
    };
    onVerticalBarPointerDown = (event) => {
        this.handleBarPointerDown('vertical', event);
    };
    onHorizontalBarPointerDown = (event) => {
        this.handleBarPointerDown('horizontal', event);
    };
    onVerticalThumbPointerDown = (event) => {
        this.startDrag('vertical', event);
    };
    onHorizontalThumbPointerDown = (event) => {
        this.startDrag('horizontal', event);
    };
    onVerticalThumbPointerMove = (event) => {
        this.moveDrag('vertical', event);
    };
    onHorizontalThumbPointerMove = (event) => {
        this.moveDrag('horizontal', event);
    };
    onVerticalThumbPointerUp = (event) => {
        this.endDrag('vertical', event.pointerId);
    };
    onHorizontalThumbPointerUp = (event) => {
        this.endDrag('horizontal', event.pointerId);
    };
    createBar(axis) {
        const bar = document.createElement('div');
        bar.className = `devinux-panel__bar devinux-panel__bar--${axis}`;
        bar.hidden = true;
        bar.setAttribute('aria-hidden', 'true');
        const thumb = document.createElement('div');
        thumb.className = 'devinux-panel__thumb';
        bar.appendChild(thumb);
        return { bar, thumb };
    }
    mountContent(target, content) {
        if (content === null || content === undefined)
            return;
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
            if (node)
                target.appendChild(node);
            return;
        }
        if (content instanceof Node) {
            target.appendChild(content);
            return;
        }
        Array.from(content).forEach(node => {
            if (node instanceof Node)
                target.appendChild(node);
        });
    }
    renderContent() {
        const content = this.contentElement;
        if (!content)
            return;
        content.innerHTML = '';
        this.mountContent(content, this.option.content);
        this.scheduleUpdate();
    }
    observe() {
        if (typeof ResizeObserver === 'undefined')
            return;
        this.resizeObserver = new ResizeObserver(() => this.scheduleUpdate());
        if (this.rootElement)
            this.resizeObserver.observe(this.rootElement);
        if (this.viewportElement)
            this.resizeObserver.observe(this.viewportElement);
        if (this.contentElement)
            this.resizeObserver.observe(this.contentElement);
    }
    scheduleUpdate() {
        if (this.updateFrame !== null)
            return;
        this.updateFrame = window.requestAnimationFrame(() => {
            this.updateFrame = null;
            this.updateBars();
        });
    }
    clearHideTimer() {
        if (this.hideTimer !== null) {
            window.clearTimeout(this.hideTimer);
            this.hideTimer = null;
        }
    }
    reveal() {
        const root = this.rootElement;
        if (!root)
            return;
        this.clearHideTimer();
        if (!this.hasVisibleBars())
            return;
        root.classList.add('is-visible');
        this.scheduleHide();
    }
    scheduleHide() {
        if (!this.option.autoHide)
            return;
        this.clearHideTimer();
        const delay = Number.isFinite(this.option.hideDelay) ? Math.max(0, this.option.hideDelay) : 1200;
        this.hideTimer = window.setTimeout(() => {
            this.hideTimer = null;
            const root = this.rootElement;
            if (!root)
                return;
            if (this.hovering || this.draggingAxis || root.contains(document.activeElement))
                return;
            root.classList.remove('is-visible');
        }, delay);
    }
    hasVisibleBars() {
        const vertical = !!this.vBar && !this.vBar.hidden;
        const horizontal = !!this.hBar && !this.hBar.hidden;
        return vertical || horizontal;
    }
    applyOptions() {
        const root = this.rootElement;
        if (!root)
            return;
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
        }
        else if (this.option.dir === 'ltr') {
            root.dir = 'ltr';
        }
        else {
            root.removeAttribute('dir');
        }
        if (this.option.ariaLabel) {
            root.setAttribute('aria-label', this.option.ariaLabel);
        }
        else {
            root.removeAttribute('aria-label');
        }
        this.updateBars();
    }
    setCssVariable(root, name, value) {
        const text = this.toCssSize(value);
        if (text) {
            root.style.setProperty(name, text);
        }
        else {
            root.style.removeProperty(name);
        }
    }
    toCssSize(value) {
        if (value === null || value === undefined || value === '')
            return '';
        if (typeof value === 'number')
            return `${value}px`;
        return value;
    }
    isRtl() {
        if (this.option.rtl)
            return true;
        if (this.option.dir === 'ltr')
            return false;
        if (this.option.dir === 'rtl')
            return true;
        const root = this.rootElement;
        return !!root && window.getComputedStyle(root).direction === 'rtl';
    }
    updateBars() {
        const root = this.rootElement;
        const viewport = this.viewportElement;
        if (!root || !viewport)
            return;
        const maxY = Math.max(0, viewport.scrollHeight - viewport.clientHeight);
        const maxX = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
        const showVertical = this.option.isVertical && (this.option.auto ? maxY > 1 : true);
        const showHorizontal = this.option.isHorizontal && (this.option.auto ? maxX > 1 : true);
        if (this.vBar)
            this.vBar.hidden = !showVertical;
        if (this.hBar)
            this.hBar.hidden = !showHorizontal;
        if (showVertical)
            this.layoutThumb('vertical');
        if (showHorizontal)
            this.layoutThumb('horizontal');
        const hasBars = showVertical || showHorizontal;
        if (hasBars && !this.option.autoHide) {
            root.classList.add('is-visible');
        }
        else if (!hasBars) {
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
    emitResize(viewport) {
        const width = viewport.clientWidth;
        const height = viewport.clientHeight;
        if (this.lastWidth === width && this.lastHeight === height)
            return;
        const first = !this.resizedOnce;
        this.resizedOnce = true;
        this.lastWidth = width;
        this.lastHeight = height;
        if (first)
            return;
        const info = { width, height };
        this.trigger('resize', info);
        this.option.onResize?.(info);
    }
    layoutThumb(axis) {
        const viewport = this.viewportElement;
        const bar = axis === 'vertical' ? this.vBar : this.hBar;
        const thumb = axis === 'vertical' ? this.vThumb : this.hThumb;
        if (!viewport || !bar || !thumb)
            return;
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
            }
            else {
                const progress = Math.min(1, Math.max(0, Math.abs(viewport.scrollLeft) / maxScroll));
                offset = free * (this.isRtl() ? 1 - progress : progress);
            }
        }
        if (axis === 'vertical') {
            thumb.style.height = `${thumbSize}px`;
            thumb.style.transform = `translate3d(0, ${offset}px, 0)`;
        }
        else {
            thumb.style.width = `${thumbSize}px`;
            thumb.style.transform = `translate3d(${offset}px, 0, 0)`;
        }
    }
    fireEdgeEvents(info) {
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
    handleBarPointerDown(axis, event) {
        if (event.pointerType === 'mouse' && event.button !== 0)
            return;
        const target = event.target;
        if (target?.closest('.devinux-panel__thumb'))
            return;
        const viewport = this.viewportElement;
        const bar = axis === 'vertical' ? this.vBar : this.hBar;
        const thumb = axis === 'vertical' ? this.vThumb : this.hThumb;
        if (!viewport || !bar || !thumb)
            return;
        const thumbRect = thumb.getBoundingClientRect();
        const center = axis === 'vertical'
            ? thumbRect.top + thumbRect.height / 2
            : thumbRect.left + thumbRect.width / 2;
        const pointer = axis === 'vertical' ? event.clientY : event.clientX;
        const direction = pointer < center ? -1 : 1;
        const page = axis === 'vertical' ? viewport.clientHeight : viewport.clientWidth;
        const behavior = this.option.smooth ? 'smooth' : 'auto';
        event.preventDefault();
        if (axis === 'vertical') {
            viewport.scrollBy({ top: direction * page, behavior });
        }
        else {
            viewport.scrollBy({ left: direction * page, behavior });
        }
        this.reveal();
    }
    startDrag(axis, event) {
        if (event.pointerType === 'mouse' && event.button !== 0)
            return;
        const viewport = this.viewportElement;
        const bar = axis === 'vertical' ? this.vBar : this.hBar;
        const thumb = axis === 'vertical' ? this.vThumb : this.hThumb;
        if (!viewport || !bar || !thumb)
            return;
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
        }
        catch {
            // Pointer capture is optional for older browsers.
        }
        this.clearHideTimer();
        this.rootElement?.classList.add('is-dragging', 'is-visible');
    }
    moveDrag(axis, event) {
        if (this.draggingAxis !== axis || this.dragPointerId !== event.pointerId)
            return;
        const viewport = this.viewportElement;
        if (!viewport)
            return;
        const current = axis === 'vertical' ? event.clientY : event.clientX;
        const free = Math.max(1, this.dragTrackSize - this.dragThumbSize);
        const maxScroll = axis === 'vertical'
            ? Math.max(0, viewport.scrollHeight - viewport.clientHeight)
            : Math.max(0, viewport.scrollWidth - viewport.clientWidth);
        const delta = ((current - this.dragStartPointer) / free) * maxScroll;
        if (axis === 'vertical') {
            viewport.scrollTop = this.dragStartScroll + delta;
        }
        else {
            viewport.scrollLeft = this.dragStartScroll + delta;
        }
    }
    endDrag(axis, pointerId) {
        if (this.draggingAxis !== axis || this.dragPointerId !== pointerId)
            return;
        const thumb = axis === 'vertical' ? this.vThumb : this.hThumb;
        this.draggingAxis = null;
        this.dragPointerId = null;
        if (thumb) {
            try {
                if (thumb.hasPointerCapture(pointerId)) {
                    thumb.releasePointerCapture(pointerId);
                }
            }
            catch {
                // Ignore browsers without pointer capture support.
            }
        }
        this.rootElement?.classList.remove('is-dragging');
        this.updateBars();
        this.scheduleHide();
    }
    // Destroy
    destroy() {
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
//# sourceMappingURL=devinuxPanel.js.map