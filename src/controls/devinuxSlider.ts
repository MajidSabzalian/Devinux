// Devinux UI Toolkit - Slider Component
import { devinux, d, devinuxEvents } from '../base/devinux.js';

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

export class devinuxSliderOption {
  // Data
  items: SliderItem[] = [];
  activeIndex: number = 0;

  // Movement
  direction: SliderDirection = 'left';
  position: SliderPosition = 'relative';
  loop: boolean = true;
  duration: number = 450;

  // Sizing
  height: string | number = 'auto';
  imageFit: 'cover' | 'contain' = 'cover';

  // Controls
  arrows: boolean = true;
  bullets: boolean = true;
  bulletPosition: SliderBulletPosition = 'bottom';
  bulletShape: SliderBulletShape = 'dot';
  bulletClickable: boolean = true;

  // Autoplay
  autoplay: boolean = true;
  interval: number = 5000;
  timeout: number = 0;
  pauseOnHover: boolean = true;
  progress: boolean = true;
  progressPosition: 'top' | 'bottom' = 'bottom';

  // Appearance
  radius: string | number = 12;
  rtl: boolean = false;
  dir: 'ltr' | 'rtl' | 'auto' = 'auto';
  ariaLabel: string = 'Slider';
  className: string = '';
  style: Record<string, string> = {};

  // Texts
  prevText: string = 'Previous slide';
  nextText: string = 'Next slide';
  bulletText: string = 'Go to slide';

  // Events
  onChange?: (item: SliderItem, index: number) => void;
  onNext?: (item: SliderItem, index: number) => void;
  onPrev?: (item: SliderItem, index: number) => void;
  onPlay?: () => void;
  onPause?: () => void;
  onItemClick?: (item: SliderItem, index: number, e: MouseEvent) => void;
}

export class devinuxSlider extends devinux {
  // Options
  public option: devinuxSliderOption = new devinuxSliderOption();

  // Properties
  private rootElement: HTMLElement | null = null;
  private trackElement: HTMLElement | null = null;
  private bulletsElement: HTMLElement | null = null;
  private progressElement: HTMLElement | null = null;
  private progressBarElement: HTMLElement | null = null;
  private prevArrow: HTMLButtonElement | null = null;
  private nextArrow: HTMLButtonElement | null = null;
  private slideElements: HTMLElement[] = [];
  private bulletElements: HTMLButtonElement[] = [];
  private activeIndex: number = 0;
  private userPaused: boolean = false;
  private hoverPaused: boolean = false;
  private progressStarted: boolean = false;
  private timeoutTimer: number | null = null;
  private autoplayTimer: number | null = null;
  private advanceDeadline: number = 0;
  private advanceRemaining: number = 0;

  // Constructor
  public constructor(option?: Partial<devinuxSliderOption>) {
    super('slider');

    if (option) {
      Object.assign(this.option, option);
    }
  }

  // Setters & Getters
  public setItems(items: SliderItem[]): this {
    this.option.items = items;
    this.activeIndex = Math.min(Math.max(this.activeIndex, 0), Math.max(0, items.length - 1));
    this.option.activeIndex = this.activeIndex;

    if (!this.rootElement) return this;

    this.buildSlides();
    this.rebuildBullets();
    this.updateSlides();
    this.updateBullets();
    this.startAutoplay();
    return this;
  }

  public getItems(): SliderItem[] {
    return this.option.items;
  }

  public setActiveIndex(index: number): this {
    return this.goTo(index);
  }

  public getActiveIndex(): number {
    return this.activeIndex;
  }

  public getActiveItem(): SliderItem | undefined {
    return this.option.items[this.activeIndex];
  }

  public setDirection(direction: SliderDirection): this {
    this.option.direction = direction;
    this.applyDirection();
    this.updateArrowIcons();
    this.updateSlides();
    return this;
  }

  public getDirection(): SliderDirection {
    return this.option.direction;
  }

  public setPosition(position: SliderPosition): this {
    this.option.position = position;
    this.applyPosition();
    this.updateSlides();
    return this;
  }

  public getPosition(): SliderPosition {
    return this.option.position;
  }

  public setInterval(interval: number): this {
    this.option.interval = Math.max(300, interval);

    if (this.progressStarted) {
      this.restartCycle();
    }

    return this;
  }

  public getInterval(): number {
    return this.option.interval;
  }

  public setTimeout(timeout: number): this {
    this.option.timeout = Math.max(0, timeout);
    return this;
  }

  public getTimeout(): number {
    return this.option.timeout;
  }

  public setAutoplay(autoplay: boolean): this {
    this.option.autoplay = autoplay;

    if (autoplay) {
      this.startAutoplay();
    } else {
      this.stopAutoplay();
    }

    return this;
  }

  public getAutoplay(): boolean {
    return this.option.autoplay;
  }

  public setArrows(arrows: boolean): this {
    this.option.arrows = arrows;
    if (this.prevArrow) this.prevArrow.hidden = !arrows;
    if (this.nextArrow) this.nextArrow.hidden = !arrows;
    this.applyControls();
    return this;
  }

  public setBullets(bullets: boolean): this {
    this.option.bullets = bullets;
    if (this.bulletsElement) this.bulletsElement.hidden = !bullets;
    this.applyControls();
    return this;
  }

  public setRtl(rtl: boolean): this {
    this.option.rtl = rtl;
    this.option.dir = rtl ? 'rtl' : 'ltr';
    this.refreshRtl();
    return this;
  }

  public getRtl(): boolean {
    return this.option.rtl;
  }

  // Public Methods
  public next(): this {
    const count = this.option.items.length;
    if (count === 0) return this;

    let target = this.activeIndex + 1;

    if (target >= count) {
      if (!this.option.loop) return this;
      target = 0;
    }

    this.option.onNext?.(this.option.items[target], target);
    this.trigger('next', { index: target });
    return this.goTo(target);
  }

  public prev(): this {
    const count = this.option.items.length;
    if (count === 0) return this;

    let target = this.activeIndex - 1;

    if (target < 0) {
      if (!this.option.loop) return this;
      target = count - 1;
    }

    this.option.onPrev?.(this.option.items[target], target);
    this.trigger('prev', { index: target });
    return this.goTo(target);
  }

  public goTo(index: number, restart: boolean = true): this {
    const count = this.option.items.length;
    if (count === 0) return this;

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

  public play(): this {
    if (!this.userPaused) return this;

    this.userPaused = false;

    if (!this.canAutoplay()) return this;

    if (!this.progressStarted) {
      this.startAutoplay();
    } else {
      this.resumeCycle();
    }

    this.trigger('play');
    this.option.onPlay?.();
    return this;
  }

  public pause(): this {
    if (this.userPaused) return this;

    this.userPaused = true;
    this.clearTimeoutTimer();
    this.pauseCycle();

    this.trigger('pause');
    this.option.onPause?.();
    return this;
  }

  public isPlaying(): boolean {
    return this.canAutoplay() && !this.userPaused && !(this.hoverPaused && this.option.pauseOnHover);
  }

  public addItem(item: SliderItem): this {
    this.option.items.push(item);
    return this.setItems(this.option.items);
  }

  public removeItem(target: number | string): this {
    const index = typeof target === 'number'
      ? target
      : this.option.items.findIndex(item => item.id === target);

    if (index < 0 || index >= this.option.items.length) return this;

    this.option.items.splice(index, 1);

    if (index < this.activeIndex) {
      this.activeIndex -= 1;
    }

    this.activeIndex = Math.min(this.activeIndex, Math.max(0, this.option.items.length - 1));
    return this.setItems(this.option.items);
  }

  public refresh(): void {
    if (!this.rootElement) return;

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
  public render(): d {
    if (this.rootElement) return new d(this.rootElement);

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
    } else if (this.option.dir === 'ltr') {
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
  public sample(): d {
    return new devinuxSlider({
      items: [
        { title: 'First slide', caption: 'Content sized by the slide', content: '<p style="margin: 0;">Slide one</p>' },
        { title: 'Second slide', caption: 'Bullets and arrows', content: '<p style="margin: 0;">Slide two</p>' },
        { title: 'Third slide', caption: 'Autoplay with progress', content: '<p style="margin: 0;">Slide three</p>' }
      ]
    }).render();
  }

  // Protected Methods
  protected bindEvents(): void {
    const root = this.rootElement;
    if (!root) return;

    root.addEventListener('click', this.handleClick);
    root.addEventListener('mouseenter', this.handleMouseEnter);
    root.addEventListener('mouseleave', this.handleMouseLeave);
  }

  // Private Methods
  private buildViewport(root: HTMLElement): void {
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

  private buildSlides(): void {
    const track = this.trackElement;
    if (!track) return;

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

  private fillSlide(slide: HTMLElement, item: SliderItem, index: number): void {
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
      if (item.rel) link.rel = item.rel;
      link.dataset.index = String(index);
      link.appendChild(media);
      slide.appendChild(link);
    } else {
      slide.appendChild(media);
    }
  }

  private fillContent(container: HTMLElement, content: SliderContent): void {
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

  private buildArrow(kind: 'prev' | 'next'): HTMLButtonElement {
    const button = document.createElement('button');

    button.type = 'button';
    button.className = `devinux-slider__arrow devinux-slider__arrow--${kind}`;
    button.dataset.sliderAction = kind;
    button.setAttribute('aria-label', kind === 'prev' ? this.option.prevText : this.option.nextText);
    button.innerHTML = `<i class="fa fa-${this.arrowIcon(kind)}" aria-hidden="true"></i>`;

    return button;
  }

  private arrowIcon(kind: 'prev' | 'next'): string {
    const horizontal = this.option.direction === 'left' || this.option.direction === 'right';
    const forward = kind === 'next';

    if (horizontal) {
      const pointsRight = (this.option.direction === 'left' && forward) || (this.option.direction === 'right' && !forward);
      return pointsRight ? 'chevron-right' : 'chevron-left';
    }

    const pointsDown = (this.option.direction === 'up' && forward) || (this.option.direction === 'down' && !forward);
    return pointsDown ? 'chevron-down' : 'chevron-up';
  }

  private updateArrowIcons(): void {
    if (this.prevArrow) {
      this.prevArrow.innerHTML = `<i class="fa fa-${this.arrowIcon('prev')}" aria-hidden="true"></i>`;
    }

    if (this.nextArrow) {
      this.nextArrow.innerHTML = `<i class="fa fa-${this.arrowIcon('next')}" aria-hidden="true"></i>`;
    }
  }

  private buildBullets(): HTMLElement {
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

  private rebuildBullets(): void {
    if (!this.bulletsElement || !this.bulletsElement.parentElement) return;

    const parent = this.bulletsElement.parentElement;
    const fresh = this.buildBullets();

    parent.replaceChild(fresh, this.bulletsElement);
    this.bulletsElement = fresh;
    this.updateBullets();
  }

  private buildProgress(): HTMLElement {
    const progress = document.createElement('div');

    progress.className = `devinux-slider__progress devinux-slider__progress--${this.option.progressPosition}`;
    progress.setAttribute('aria-hidden', 'true');

    const bar = document.createElement('span');
    bar.className = 'devinux-slider__progress-bar';
    progress.appendChild(bar);

    this.progressBarElement = bar;
    return progress;
  }

  private applyDirection(): void {
    const root = this.rootElement;
    if (!root) return;

    const vertical = this.isVertical();

    root.classList.toggle('devinux-slider--horizontal', !vertical);
    root.classList.toggle('devinux-slider--vertical', vertical);
    root.dataset.direction = this.option.direction;
  }

  private applyPosition(): void {
    const root = this.rootElement;
    if (!root) return;

    root.classList.toggle('devinux-slider--relative', this.option.position === 'relative');
    root.classList.toggle('devinux-slider--absolute', this.option.position === 'absolute');
  }

  private applyControls(): void {
    const root = this.rootElement;
    if (!root) return;

    root.classList.toggle('devinux-slider--no-arrows', !this.option.arrows);
    root.classList.toggle('devinux-slider--no-bullets', !this.option.bullets);
  }

  private applyMetrics(): void {
    const root = this.rootElement;
    if (!root) return;

    root.style.setProperty('--devinux-slider-height', this.toCssSize(this.option.height, 'auto'));
    root.style.setProperty('--devinux-slider-radius', this.toCssSize(this.option.radius));
    root.style.setProperty('--devinux-slider-duration', `${Math.max(0, this.option.duration)}ms`);
    root.style.setProperty('--devinux-slider-fit', this.option.imageFit);
  }

  private toCssSize(value: string | number, fallback: string = ''): string {
    if (typeof value === 'number') return `${value}px`;
    return value || fallback;
  }

  private refreshRtl(): void {
    const root = this.rootElement;
    if (!root) return;

    const rtl = this.option.rtl || this.option.dir === 'rtl';
    root.classList.toggle('devinux-slider--rtl', rtl);

    if (rtl) {
      root.setAttribute('dir', 'rtl');
    } else if (this.option.dir === 'ltr') {
      root.setAttribute('dir', 'ltr');
    } else {
      root.removeAttribute('dir');
    }
  }

  private updateSlides(): void {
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
  private slideTransform(index: number, active: number, vertical: boolean): string {
    const slot = this.isReverse() ? active - index : index - active;
    const delta = (slot - index) * 100;

    return vertical
      ? `translate3d(0, ${delta}%, 0)`
      : `translate3d(${delta}%, 0, 0)`;
  }

  private isVertical(): boolean {
    return this.option.direction === 'up' || this.option.direction === 'down';
  }

  private isReverse(): boolean {
    return this.option.direction === 'right' || this.option.direction === 'down';
  }

  private updateBullets(): void {
    this.bulletElements.forEach((bullet, index) => {
      const active = index === this.activeIndex;

      bullet.classList.toggle('devinux-slider__bullet--active', active);

      if (active) {
        bullet.setAttribute('aria-current', 'true');
      } else {
        bullet.removeAttribute('aria-current');
      }
    });
  }

  private canAutoplay(): boolean {
    return this.option.autoplay && this.option.items.length > 1;
  }

  private startAutoplayAfterBuild(): void {
    this.updateProgressVisibility();
    this.startAutoplay();
  }

  private startAutoplay(): void {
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

  private stopAutoplay(): void {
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
  private restartCycle(): void {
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

  private scheduleAdvance(delay: number): void {
    this.clearAutoplayTimer();

    this.advanceRemaining = delay;
    this.advanceDeadline = Date.now() + delay;

    this.autoplayTimer = window.setTimeout(() => {
      this.autoplayTimer = null;
      this.advanceRemaining = 0;
      this.next();
    }, delay);
  }

  private pauseCycle(): void {
    if (this.autoplayTimer !== null) {
      this.advanceRemaining = Math.max(0, this.advanceDeadline - Date.now());
      this.clearAutoplayTimer();
    }

    if (this.progressBarElement) {
      this.progressBarElement.style.animationPlayState = 'paused';
    }
  }

  private resumeCycle(): void {
    if (!this.canAutoplay() || this.shouldPauseProgress()) return;

    const duration = Math.max(300, this.option.interval);
    const remaining = this.advanceRemaining > 0 ? this.advanceRemaining : duration;

    this.scheduleAdvance(remaining);
    this.resumeProgress(duration, remaining);
  }

  private restartProgress(duration: number): void {
    const bar = this.progressBarElement;
    if (!bar) return;

    bar.style.animation = 'none';
    void bar.offsetWidth;
    bar.style.animationDelay = '0ms';
    bar.style.animation = `devinux-slider-progress ${duration}ms linear forwards`;
    bar.style.animationPlayState = 'running';
  }

  private resumeProgress(duration: number, remaining: number): void {
    const bar = this.progressBarElement;
    if (!bar) return;

    const elapsed = Math.max(0, duration - Math.min(remaining, duration));

    bar.style.animation = 'none';
    void bar.offsetWidth;
    bar.style.animationDelay = `-${elapsed}ms`;
    bar.style.animation = `devinux-slider-progress ${duration}ms linear forwards`;
    bar.style.animationPlayState = 'running';
  }

  private stopProgress(): void {
    const bar = this.progressBarElement;
    if (!bar) return;

    bar.style.animation = 'none';
  }

  private shouldPauseProgress(): boolean {
    return this.userPaused || (this.hoverPaused && this.option.pauseOnHover);
  }

  private updateProgressVisibility(): void {
    const visible = this.option.progress && this.canAutoplay();
    this.progressElement?.classList.toggle('devinux-slider__progress--hidden', !visible);
  }

  private clearTimeoutTimer(): void {
    if (this.timeoutTimer !== null) {
      window.clearTimeout(this.timeoutTimer);
      this.timeoutTimer = null;
    }
  }

  private clearAutoplayTimer(): void {
    if (this.autoplayTimer !== null) {
      window.clearTimeout(this.autoplayTimer);
      this.autoplayTimer = null;
    }
  }

  private handleClick = (e: MouseEvent): void => {
    const target = e.target as HTMLElement | null;
    const actionElement = target?.closest<HTMLElement>('[data-slider-action]');

    if (actionElement) {
      const action = actionElement.dataset.sliderAction;

      if (action === 'prev') this.prev();
      if (action === 'next') this.next();

      if (action === 'bullet') {
        const index = Number(actionElement.dataset.index ?? '-1');
        if (index >= 0) this.goTo(index);
      }

      return;
    }

    const link = target?.closest<HTMLElement>('.devinux-slider__link');
    if (!link) return;

    const index = Number(link.dataset.index ?? '-1');
    const item = this.option.items[index];

    if (item) {
      this.option.onItemClick?.(item, index, e);
    }
  };

  private handleMouseEnter = (): void => {
    this.hoverPaused = true;

    if (!this.option.pauseOnHover) return;

    this.clearTimeoutTimer();
    this.pauseCycle();

    if (this.canAutoplay() && !this.userPaused) {
      this.trigger('pause');
      this.option.onPause?.();
    }
  };

  private handleMouseLeave = (): void => {
    this.hoverPaused = false;

    if (!this.option.pauseOnHover || this.userPaused || !this.canAutoplay()) return;

    this.resumeCycle();

    this.trigger('play');
    this.option.onPlay?.();
  };

  public destroy(): void {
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
  public static create(option?: Partial<devinuxSliderOption>): devinuxSlider {
    return new devinuxSlider(option);
  }

  public static image(option?: Partial<devinuxSliderOption>): devinuxSlider {
    return new devinuxSlider({ ...option, imageFit: 'cover' });
  }
}
