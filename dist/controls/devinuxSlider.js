// Devinux UI Toolkit - Slider Component
import { devinux, d, devinuxEvents } from '../base/devinux.js';
export class devinuxSliderOption {
    // Data
    items = [];
    activeIndex = 0;
    // Movement
    direction = 'left';
    position = 'relative';
    loop = true;
    duration = 450;
    // Sizing
    height = 'auto';
    imageFit = 'cover';
    // Controls
    arrows = true;
    bullets = true;
    bulletPosition = 'bottom';
    bulletShape = 'dot';
    bulletClickable = true;
    // Autoplay
    autoplay = true;
    interval = 5000;
    timeout = 0;
    pauseOnHover = true;
    progress = true;
    progressPosition = 'bottom';
    // Appearance
    radius = 12;
    rtl = false;
    dir = 'auto';
    ariaLabel = 'Slider';
    className = '';
    style = {};
    // Texts
    prevText = 'Previous slide';
    nextText = 'Next slide';
    bulletText = 'Go to slide';
    // Events
    onChange;
    onNext;
    onPrev;
    onPlay;
    onPause;
    onItemClick;
}
export class devinuxSlider extends devinux {
    // Options
    option = new devinuxSliderOption();
    // Properties
    rootElement = null;
    trackElement = null;
    bulletsElement = null;
    progressElement = null;
    progressBarElement = null;
    prevArrow = null;
    nextArrow = null;
    slideElements = [];
    bulletElements = [];
    activeIndex = 0;
    userPaused = false;
    hoverPaused = false;
    progressStarted = false;
    timeoutTimer = null;
    autoplayTimer = null;
    advanceDeadline = 0;
    advanceRemaining = 0;
    // Constructor
    constructor(option) {
        super('slider');
        if (option) {
            Object.assign(this.option, option);
        }
    }
    // Setters & Getters
    setItems(items) {
        this.option.items = items;
        this.activeIndex = Math.min(Math.max(this.activeIndex, 0), Math.max(0, items.length - 1));
        this.option.activeIndex = this.activeIndex;
        if (!this.rootElement)
            return this;
        this.buildSlides();
        this.rebuildBullets();
        this.updateSlides();
        this.updateBullets();
        this.startAutoplay();
        return this;
    }
    getItems() {
        return this.option.items;
    }
    setActiveIndex(index) {
        return this.goTo(index);
    }
    getActiveIndex() {
        return this.activeIndex;
    }
    getActiveItem() {
        return this.option.items[this.activeIndex];
    }
    setDirection(direction) {
        this.option.direction = direction;
        this.applyDirection();
        this.updateArrowIcons();
        this.updateSlides();
        return this;
    }
    getDirection() {
        return this.option.direction;
    }
    setPosition(position) {
        this.option.position = position;
        this.applyPosition();
        this.updateSlides();
        return this;
    }
    getPosition() {
        return this.option.position;
    }
    setInterval(interval) {
        this.option.interval = Math.max(300, interval);
        if (this.progressStarted) {
            this.restartCycle();
        }
        return this;
    }
    getInterval() {
        return this.option.interval;
    }
    setTimeout(timeout) {
        this.option.timeout = Math.max(0, timeout);
        return this;
    }
    getTimeout() {
        return this.option.timeout;
    }
    setAutoplay(autoplay) {
        this.option.autoplay = autoplay;
        if (autoplay) {
            this.startAutoplay();
        }
        else {
            this.stopAutoplay();
        }
        return this;
    }
    getAutoplay() {
        return this.option.autoplay;
    }
    setArrows(arrows) {
        this.option.arrows = arrows;
        if (this.prevArrow)
            this.prevArrow.hidden = !arrows;
        if (this.nextArrow)
            this.nextArrow.hidden = !arrows;
        this.applyControls();
        return this;
    }
    setBullets(bullets) {
        this.option.bullets = bullets;
        if (this.bulletsElement)
            this.bulletsElement.hidden = !bullets;
        this.applyControls();
        return this;
    }
    setRtl(rtl) {
        this.option.rtl = rtl;
        this.option.dir = rtl ? 'rtl' : 'ltr';
        this.refreshRtl();
        return this;
    }
    getRtl() {
        return this.option.rtl;
    }
    // Public Methods
    next() {
        const count = this.option.items.length;
        if (count === 0)
            return this;
        let target = this.activeIndex + 1;
        if (target >= count) {
            if (!this.option.loop)
                return this;
            target = 0;
        }
        this.option.onNext?.(this.option.items[target], target);
        this.trigger('next', { index: target });
        return this.goTo(target);
    }
    prev() {
        const count = this.option.items.length;
        if (count === 0)
            return this;
        let target = this.activeIndex - 1;
        if (target < 0) {
            if (!this.option.loop)
                return this;
            target = count - 1;
        }
        this.option.onPrev?.(this.option.items[target], target);
        this.trigger('prev', { index: target });
        return this.goTo(target);
    }
    goTo(index, restart = true) {
        const count = this.option.items.length;
        if (count === 0)
            return this;
        const target = Math.min(Math.max(index, 0), count - 1);
        const changed = target !== this.activeIndex;
        this.activeIndex = target;
        this.option.activeIndex = target;
        this.updateSlides();
        this.updateBullets();
        if (restart) {
            this.restartCycle();
        }
        if (changed) {
            this.trigger(devinuxEvents.change, { item: this.option.items[target], index: target });
            this.option.onChange?.(this.option.items[target], target);
        }
        return this;
    }
    play() {
        if (!this.userPaused)
            return this;
        this.userPaused = false;
        if (!this.canAutoplay())
            return this;
        if (!this.progressStarted) {
            this.startAutoplay();
        }
        else {
            this.resumeCycle();
        }
        this.trigger('play');
        this.option.onPlay?.();
        return this;
    }
    pause() {
        if (this.userPaused)
            return this;
        this.userPaused = true;
        this.clearTimeoutTimer();
        this.pauseCycle();
        this.trigger('pause');
        this.option.onPause?.();
        return this;
    }
    isPlaying() {
        return this.canAutoplay() && !this.userPaused && !(this.hoverPaused && this.option.pauseOnHover);
    }
    addItem(item) {
        this.option.items.push(item);
        return this.setItems(this.option.items);
    }
    removeItem(target) {
        const index = typeof target === 'number'
            ? target
            : this.option.items.findIndex(item => item.id === target);
        if (index < 0 || index >= this.option.items.length)
            return this;
        this.option.items.splice(index, 1);
        if (index < this.activeIndex) {
            this.activeIndex -= 1;
        }
        this.activeIndex = Math.min(this.activeIndex, Math.max(0, this.option.items.length - 1));
        return this.setItems(this.option.items);
    }
    refresh() {
        if (!this.rootElement)
            return;
        this.applyDirection();
        this.applyPosition();
        this.applyControls();
        this.applyMetrics();
        this.refreshRtl();
        this.updateArrowIcons();
        this.updateSlides();
        this.updateBullets();
    }
    // Render
    render() {
        if (this.rootElement)
            return new d(this.rootElement);
        const rtl = this.option.rtl || this.option.dir === 'rtl';
        const root = document.createElement('div');
        root.id = this.id;
        root.className = 'devinux-slider';
        root.dataset.type = this.classid;
        root.setAttribute('role', 'region');
        root.setAttribute('aria-roledescription', 'carousel');
        root.setAttribute('aria-label', this.option.ariaLabel);
        if (rtl) {
            root.dir = 'rtl';
        }
        else if (this.option.dir === 'ltr') {
            root.dir = 'ltr';
        }
        if (this.option.className) {
            root.classList.add(this.option.className);
        }
        this.rootElement = root;
        this.$element = new d(root);
        this.applyStyles(root, this.option.style);
        this.applyMetrics();
        this.applyDirection();
        this.applyPosition();
        this.applyControls();
        this.refreshRtl();
        this.buildViewport(root);
        this.initialize();
        this.goTo(this.option.activeIndex, false);
        this.startAutoplayAfterBuild();
        return this.$element;
    }
    // Sample
    sample() {
        return new devinuxSlider({
            items: [
                { title: 'First slide', caption: 'Content sized by the slide', content: '<p style="margin: 0;">Slide one</p>' },
                { title: 'Second slide', caption: 'Bullets and arrows', content: '<p style="margin: 0;">Slide two</p>' },
                { title: 'Third slide', caption: 'Autoplay with progress', content: '<p style="margin: 0;">Slide three</p>' }
            ]
        }).render();
    }
    // Protected Methods
    bindEvents() {
        const root = this.rootElement;
        if (!root)
            return;
        root.addEventListener('click', this.handleClick);
        root.addEventListener('mouseenter', this.handleMouseEnter);
        root.addEventListener('mouseleave', this.handleMouseLeave);
    }
    // Private Methods
    buildViewport(root) {
        const viewport = document.createElement('div');
        viewport.className = 'devinux-slider__viewport';
        root.appendChild(viewport);
        const track = document.createElement('div');
        track.className = 'devinux-slider__track';
        viewport.appendChild(track);
        this.trackElement = track;
        this.buildSlides();
        if (this.option.arrows) {
            const arrows = document.createElement('div');
            arrows.className = 'devinux-slider__arrows';
            this.prevArrow = this.buildArrow('prev');
            this.nextArrow = this.buildArrow('next');
            arrows.append(this.prevArrow, this.nextArrow);
            viewport.appendChild(arrows);
        }
        if (this.option.bullets) {
            this.bulletsElement = this.buildBullets();
            viewport.appendChild(this.bulletsElement);
        }
        this.progressElement = this.buildProgress();
        viewport.appendChild(this.progressElement);
    }
    buildSlides() {
        const track = this.trackElement;
        if (!track)
            return;
        track.innerHTML = '';
        this.slideElements = this.option.items.map((item, index) => {
            const slide = document.createElement('div');
            slide.className = 'devinux-slider__slide';
            slide.dataset.index = String(index);
            slide.setAttribute('role', 'group');
            slide.setAttribute('aria-roledescription', 'slide');
            slide.setAttribute('aria-label', `${index + 1} / ${this.option.items.length}`);
            this.fillSlide(slide, item, index);
            track.appendChild(slide);
            return slide;
        });
    }
    fillSlide(slide, item, index) {
        const media = document.createElement('div');
        media.className = 'devinux-slider__media';
        if (item.image) {
            const image = document.createElement('img');
            image.className = 'devinux-slider__image';
            image.src = item.image;
            image.alt = item.alt ?? item.title ?? '';
            image.loading = 'lazy';
            image.draggable = false;
            media.appendChild(image);
        }
        if (item.content !== undefined && item.content !== null) {
            const content = document.createElement('div');
            content.className = item.image
                ? 'devinux-slider__content devinux-slider__content--overlay'
                : 'devinux-slider__content';
            this.fillContent(content, item.content);
            media.appendChild(content);
        }
        if (item.title || item.caption) {
            const caption = document.createElement('div');
            caption.className = `devinux-slider__caption devinux-slider__caption--${item.image ? 'overlay' : 'stacked'}`;
            if (item.title) {
                const title = document.createElement('strong');
                title.className = 'devinux-slider__title';
                title.textContent = item.title;
                caption.appendChild(title);
            }
            if (item.caption) {
                const text = document.createElement('span');
                text.className = 'devinux-slider__caption-text';
                text.textContent = item.caption;
                caption.appendChild(text);
            }
            media.appendChild(caption);
        }
        if (item.href) {
            const link = document.createElement('a');
            link.className = 'devinux-slider__link';
            link.href = item.href;
            link.target = item.target ?? '_self';
            if (item.rel)
                link.rel = item.rel;
            link.dataset.index = String(index);
            link.appendChild(media);
            slide.appendChild(link);
        }
        else {
            slide.appendChild(media);
        }
    }
    fillContent(container, content) {
        if (typeof content === 'string') {
            container.innerHTML = content;
            return;
        }
        if (content instanceof d) {
            content.toArray().forEach(node => container.appendChild(node));
            return;
        }
        if (content instanceof HTMLElement) {
            container.appendChild(content);
        }
    }
    buildArrow(kind) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = `devinux-slider__arrow devinux-slider__arrow--${kind}`;
        button.dataset.sliderAction = kind;
        button.setAttribute('aria-label', kind === 'prev' ? this.option.prevText : this.option.nextText);
        button.innerHTML = `<i class="fa fa-${this.arrowIcon(kind)}" aria-hidden="true"></i>`;
        return button;
    }
    arrowIcon(kind) {
        const horizontal = this.option.direction === 'left' || this.option.direction === 'right';
        const forward = kind === 'next';
        if (horizontal) {
            const pointsRight = (this.option.direction === 'left' && forward) || (this.option.direction === 'right' && !forward);
            return pointsRight ? 'chevron-right' : 'chevron-left';
        }
        const pointsDown = (this.option.direction === 'up' && forward) || (this.option.direction === 'down' && !forward);
        return pointsDown ? 'chevron-down' : 'chevron-up';
    }
    updateArrowIcons() {
        if (this.prevArrow) {
            this.prevArrow.innerHTML = `<i class="fa fa-${this.arrowIcon('prev')}" aria-hidden="true"></i>`;
        }
        if (this.nextArrow) {
            this.nextArrow.innerHTML = `<i class="fa fa-${this.arrowIcon('next')}" aria-hidden="true"></i>`;
        }
    }
    buildBullets() {
        const bullets = document.createElement('div');
        bullets.className = [
            'devinux-slider__bullets',
            `devinux-slider__bullets--${this.option.bulletPosition}`,
            `devinux-slider__bullets--${this.option.bulletShape}`
        ].join(' ');
        bullets.setAttribute('role', 'group');
        bullets.setAttribute('aria-label', 'Slides');
        this.bulletElements = this.option.items.map((item, index) => {
            const bullet = document.createElement('button');
            bullet.type = 'button';
            bullet.className = 'devinux-slider__bullet';
            bullet.dataset.sliderAction = 'bullet';
            bullet.dataset.index = String(index);
            bullet.setAttribute('aria-label', `${this.option.bulletText} ${index + 1}`);
            bullet.disabled = !this.option.bulletClickable;
            if (this.option.bulletShape === 'number') {
                bullet.textContent = String(index + 1);
            }
            bullets.appendChild(bullet);
            return bullet;
        });
        return bullets;
    }
    rebuildBullets() {
        if (!this.bulletsElement || !this.bulletsElement.parentElement)
            return;
        const parent = this.bulletsElement.parentElement;
        const fresh = this.buildBullets();
        parent.replaceChild(fresh, this.bulletsElement);
        this.bulletsElement = fresh;
        this.updateBullets();
    }
    buildProgress() {
        const progress = document.createElement('div');
        progress.className = `devinux-slider__progress devinux-slider__progress--${this.option.progressPosition}`;
        progress.setAttribute('aria-hidden', 'true');
        const bar = document.createElement('span');
        bar.className = 'devinux-slider__progress-bar';
        progress.appendChild(bar);
        this.progressBarElement = bar;
        return progress;
    }
    applyDirection() {
        const root = this.rootElement;
        if (!root)
            return;
        const vertical = this.isVertical();
        root.classList.toggle('devinux-slider--horizontal', !vertical);
        root.classList.toggle('devinux-slider--vertical', vertical);
        root.dataset.direction = this.option.direction;
    }
    applyPosition() {
        const root = this.rootElement;
        if (!root)
            return;
        root.classList.toggle('devinux-slider--relative', this.option.position === 'relative');
        root.classList.toggle('devinux-slider--absolute', this.option.position === 'absolute');
    }
    applyControls() {
        const root = this.rootElement;
        if (!root)
            return;
        root.classList.toggle('devinux-slider--no-arrows', !this.option.arrows);
        root.classList.toggle('devinux-slider--no-bullets', !this.option.bullets);
    }
    applyMetrics() {
        const root = this.rootElement;
        if (!root)
            return;
        root.style.setProperty('--devinux-slider-height', this.toCssSize(this.option.height, 'auto'));
        root.style.setProperty('--devinux-slider-radius', this.toCssSize(this.option.radius));
        root.style.setProperty('--devinux-slider-duration', `${Math.max(0, this.option.duration)}ms`);
        root.style.setProperty('--devinux-slider-fit', this.option.imageFit);
    }
    toCssSize(value, fallback = '') {
        if (typeof value === 'number')
            return `${value}px`;
        return value || fallback;
    }
    refreshRtl() {
        const root = this.rootElement;
        if (!root)
            return;
        const rtl = this.option.rtl || this.option.dir === 'rtl';
        root.classList.toggle('devinux-slider--rtl', rtl);
        if (rtl) {
            root.setAttribute('dir', 'rtl');
        }
        else if (this.option.dir === 'ltr') {
            root.setAttribute('dir', 'ltr');
        }
        else {
            root.removeAttribute('dir');
        }
    }
    updateSlides() {
        const active = this.activeIndex;
        const vertical = this.isVertical();
        this.slideElements.forEach((slide, index) => {
            const isActive = index === active;
            slide.classList.toggle('devinux-slider__slide--active', isActive);
            slide.setAttribute('aria-hidden', isActive ? 'false' : 'true');
            slide.style.zIndex = isActive ? '2' : '1';
            slide.style.pointerEvents = isActive ? '' : 'none';
            if (this.option.position === 'absolute') {
                slide.style.transform = '';
                slide.style.opacity = isActive ? '1' : '0';
                return;
            }
            slide.style.opacity = '';
            slide.style.transform = this.slideTransform(index, active, vertical);
        });
    }
    /**
     * Slides keep the layout slot they get from the flex track, so the transform
     * only moves them to the slot they should occupy around the active slide.
     * Subtracting the layout index keeps every idle slide parked outside the
     * viewport while the whole strip travels together.
     */
    slideTransform(index, active, vertical) {
        const slot = this.isReverse() ? active - index : index - active;
        const delta = (slot - index) * 100;
        return vertical
            ? `translate3d(0, ${delta}%, 0)`
            : `translate3d(${delta}%, 0, 0)`;
    }
    isVertical() {
        return this.option.direction === 'up' || this.option.direction === 'down';
    }
    isReverse() {
        return this.option.direction === 'right' || this.option.direction === 'down';
    }
    updateBullets() {
        this.bulletElements.forEach((bullet, index) => {
            const active = index === this.activeIndex;
            bullet.classList.toggle('devinux-slider__bullet--active', active);
            if (active) {
                bullet.setAttribute('aria-current', 'true');
            }
            else {
                bullet.removeAttribute('aria-current');
            }
        });
    }
    canAutoplay() {
        return this.option.autoplay && this.option.items.length > 1;
    }
    startAutoplayAfterBuild() {
        this.updateProgressVisibility();
        this.startAutoplay();
    }
    startAutoplay() {
        this.updateProgressVisibility();
        this.clearTimeoutTimer();
        this.clearAutoplayTimer();
        if (!this.canAutoplay()) {
            this.progressStarted = false;
            this.stopProgress();
            return;
        }
        // `timeout` delays the very first countdown, then every cycle uses `interval`.
        this.progressStarted = true;
        if (this.option.timeout > 0) {
            this.stopProgress();
            this.timeoutTimer = window.setTimeout(() => {
                this.timeoutTimer = null;
                this.restartCycle();
            }, this.option.timeout);
            return;
        }
        this.restartCycle();
    }
    stopAutoplay() {
        this.clearTimeoutTimer();
        this.clearAutoplayTimer();
        this.progressStarted = false;
        this.updateProgressVisibility();
        this.stopProgress();
    }
    /**
     * Starts a fresh countdown for the active slide and restarts the timer bar.
     * The JavaScript timer drives the slider, so autoplay also works when the
     * progress bar is hidden.
     */
    restartCycle() {
        if (!this.canAutoplay()) {
            this.stopProgress();
            return;
        }
        if (this.shouldPauseProgress()) {
            this.pauseCycle();
            return;
        }
        const duration = Math.max(300, this.option.interval);
        this.scheduleAdvance(duration);
        this.restartProgress(duration);
    }
    scheduleAdvance(delay) {
        this.clearAutoplayTimer();
        this.advanceRemaining = delay;
        this.advanceDeadline = Date.now() + delay;
        this.autoplayTimer = window.setTimeout(() => {
            this.autoplayTimer = null;
            this.advanceRemaining = 0;
            this.next();
        }, delay);
    }
    pauseCycle() {
        if (this.autoplayTimer !== null) {
            this.advanceRemaining = Math.max(0, this.advanceDeadline - Date.now());
            this.clearAutoplayTimer();
        }
        if (this.progressBarElement) {
            this.progressBarElement.style.animationPlayState = 'paused';
        }
    }
    resumeCycle() {
        if (!this.canAutoplay() || this.shouldPauseProgress())
            return;
        const duration = Math.max(300, this.option.interval);
        const remaining = this.advanceRemaining > 0 ? this.advanceRemaining : duration;
        this.scheduleAdvance(remaining);
        this.resumeProgress(duration, remaining);
    }
    restartProgress(duration) {
        const bar = this.progressBarElement;
        if (!bar)
            return;
        bar.style.animation = 'none';
        void bar.offsetWidth;
        bar.style.animationDelay = '0ms';
        bar.style.animation = `devinux-slider-progress ${duration}ms linear forwards`;
        bar.style.animationPlayState = 'running';
    }
    resumeProgress(duration, remaining) {
        const bar = this.progressBarElement;
        if (!bar)
            return;
        const elapsed = Math.max(0, duration - Math.min(remaining, duration));
        bar.style.animation = 'none';
        void bar.offsetWidth;
        bar.style.animationDelay = `-${elapsed}ms`;
        bar.style.animation = `devinux-slider-progress ${duration}ms linear forwards`;
        bar.style.animationPlayState = 'running';
    }
    stopProgress() {
        const bar = this.progressBarElement;
        if (!bar)
            return;
        bar.style.animation = 'none';
    }
    shouldPauseProgress() {
        return this.userPaused || (this.hoverPaused && this.option.pauseOnHover);
    }
    updateProgressVisibility() {
        const visible = this.option.progress && this.canAutoplay();
        this.progressElement?.classList.toggle('devinux-slider__progress--hidden', !visible);
    }
    clearTimeoutTimer() {
        if (this.timeoutTimer !== null) {
            window.clearTimeout(this.timeoutTimer);
            this.timeoutTimer = null;
        }
    }
    clearAutoplayTimer() {
        if (this.autoplayTimer !== null) {
            window.clearTimeout(this.autoplayTimer);
            this.autoplayTimer = null;
        }
    }
    handleClick = (e) => {
        const target = e.target;
        const actionElement = target?.closest('[data-slider-action]');
        if (actionElement) {
            const action = actionElement.dataset.sliderAction;
            if (action === 'prev')
                this.prev();
            if (action === 'next')
                this.next();
            if (action === 'bullet') {
                const index = Number(actionElement.dataset.index ?? '-1');
                if (index >= 0)
                    this.goTo(index);
            }
            return;
        }
        const link = target?.closest('.devinux-slider__link');
        if (!link)
            return;
        const index = Number(link.dataset.index ?? '-1');
        const item = this.option.items[index];
        if (item) {
            this.option.onItemClick?.(item, index, e);
        }
    };
    handleMouseEnter = () => {
        this.hoverPaused = true;
        if (!this.option.pauseOnHover)
            return;
        this.clearTimeoutTimer();
        this.pauseCycle();
        if (this.canAutoplay() && !this.userPaused) {
            this.trigger('pause');
            this.option.onPause?.();
        }
    };
    handleMouseLeave = () => {
        this.hoverPaused = false;
        if (!this.option.pauseOnHover || this.userPaused || !this.canAutoplay())
            return;
        this.resumeCycle();
        this.trigger('play');
        this.option.onPlay?.();
    };
    destroy() {
        this.clearTimeoutTimer();
        this.clearAutoplayTimer();
        this.slideElements = [];
        this.bulletElements = [];
        this.rootElement = null;
        this.trackElement = null;
        this.bulletsElement = null;
        this.progressElement = null;
        this.progressBarElement = null;
        this.prevArrow = null;
        this.nextArrow = null;
        super.destroy();
    }
    // Static factory methods
    static create(option) {
        return new devinuxSlider(option);
    }
    static image(option) {
        return new devinuxSlider({ ...option, imageFit: 'cover' });
    }
}
//# sourceMappingURL=devinuxSlider.js.map