// Devinux UI Toolkit - Page Component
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

export class devinuxPageOption {
  // Content
  title: string = '';
  icon: string = '';
  content: PageContent = null;

  // Mount
  mode: PageMode = 'portal';
  target: PageTarget = 'body';

  // Size
  width: string | number = 720;
  height: string | number = 'auto';
  minWidth: string | number = '18rem';
  maxWidth: string | number = '100%';
  minHeight: string | number = '0';
  maxHeight: string | number = '100%';
  radius: string | number = 12;

  // Window controls
  closeable: boolean = true;
  minimizable: boolean = true;
  maximizable: boolean = true;
  fullscreenable: boolean = true;
  draggable: boolean = true;
  closeOnBackdrop: boolean = true;
  closeOnEscape: boolean = true;
  lockScroll: boolean = true;

  // Footer
  footer: boolean = true;
  footerAlign: PageFooterAlign = 'end';
  buttons: PageButton[] = [];

  // Appearance
  rtl: boolean = false;
  dir: 'ltr' | 'rtl' | 'auto' = 'auto';
  ariaLabel: string = '';
  className: string = '';
  style: Record<string, string> = {};

  // Events
  onOpen?: () => void;
  onClose?: () => void;
  onBeforeClose?: () => boolean | void;
  onMinimize?: () => void;
  onMaximize?: () => void;
  onRestore?: () => void;
  onFullscreen?: (active: boolean) => void;
  onBackdrop?: (e: MouseEvent) => void;
}

// Body scroll is shared by every open modal; the last one restores the page.
let scrollLockCount = 0;
let previousBodyOverflow = '';

function lockBodyScroll(): void {
  if (scrollLockCount === 0) {
    previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  scrollLockCount += 1;
}

function unlockBodyScroll(): void {
  scrollLockCount = Math.max(0, scrollLockCount - 1);
  if (scrollLockCount === 0) {
    document.body.style.overflow = previousBodyOverflow;
  }
}

export class devinuxPage extends devinux {
  // Options
  public option: devinuxPageOption = new devinuxPageOption();

  // Properties
  private pageElement: HTMLElement | null = null;
  private backdropElement: HTMLElement | null = null;
  private headerElement: HTMLElement | null = null;
  private bodyElement: HTMLElement | null = null;
  private footerElement: HTMLElement | null = null;
  private titleElement: HTMLElement | null = null;
  private iconElement: HTMLElement | null = null;
  private actionElements: Partial<Record<'minimize' | 'maximize' | 'fullscreen' | 'close', HTMLButtonElement>> = {};
  private buttons: devinuxButton[] = [];
  private ownedButtons: Set<devinuxButton> = new Set();

  private state: PageState = 'closed';
  private scrollLocked: boolean = false;
  private lastFocused: HTMLElement | null = null;

  private dragging: boolean = false;
  private dragStartX: number = 0;
  private dragStartY: number = 0;
  private dragBaseLeft: number = 0;
  private dragBaseTop: number = 0;
  private dragStartOffsetX: number = 0;
  private dragStartOffsetY: number = 0;
  private dragWidth: number = 0;
  private dragHeight: number = 0;
  private dragOffsetX: number = 0;
  private dragOffsetY: number = 0;

  private readonly onDocumentPointerMove = (e: PointerEvent): void => this.moveDrag(e);
  private readonly onDocumentPointerUp = (): void => this.endDrag();
  private readonly onFullscreenChange = (): void => this.syncFullscreenState();

  // Constructor
  public constructor(option?: Partial<devinuxPageOption>) {
    super('page');

    if (option) {
      Object.assign(this.option, option);
    }
  }

  // Setters & Getters
  public setTitle(title: string): this {
    this.option.title = title;

    if (this.titleElement) {
      this.titleElement.textContent = title;
      this.titleElement.hidden = !title;
    }

    this.applyA11y();
    return this;
  }

  public getTitle(): string {
    return this.option.title;
  }

  public setIcon(icon: string): this {
    this.option.icon = icon;

    if (this.iconElement) {
      this.iconElement.hidden = !icon;
      this.iconElement.innerHTML = icon
        ? `<i class="fa fa-${this.escapeHtml(icon)}" aria-hidden="true"></i>`
        : '';
    }

    return this;
  }

  public getIcon(): string {
    return this.option.icon;
  }

  public setContent(content: PageContent): this {
    this.option.content = content;
    this.renderContent();
    return this;
  }

  public getContent(): PageContent {
    return this.option.content;
  }

  public setSize(width: string | number, height?: string | number): this {
    this.option.width = width;

    if (height !== undefined) {
      this.option.height = height;
    }

    this.applyMetrics();
    return this;
  }

  public getWidth(): string | number {
    return this.option.width;
  }

  public getHeight(): string | number {
    return this.option.height;
  }

  public setRadius(radius: string | number): this {
    this.option.radius = radius;
    this.applyMetrics();
    return this;
  }

  public getRadius(): string | number {
    return this.option.radius;
  }

  public setFooterAlign(align: PageFooterAlign): this {
    this.option.footerAlign = align;

    if (this.footerElement) {
      this.removeFooterAlignClasses();
      this.footerElement.classList.add(`devinux-page__footer--${align}`);
    }

    return this;
  }

  public getFooterAlign(): PageFooterAlign {
    return this.option.footerAlign;
  }

  public getMode(): PageMode {
    return this.option.mode;
  }

  public getState(): PageState {
    return this.state;
  }

  // Public Methods
  public portalTo(target?: PageTarget): this {
    this.option.mode = 'portal';

    if (target !== undefined) {
      this.option.target = target;
    }

    return this.open();
  }

  public modalTo(target?: PageTarget): this {
    this.option.mode = 'modal';

    if (target !== undefined) {
      this.option.target = target;
    }

    return this.open();
  }

  public open(): this {
    const page = this.render().get(0);
    if (!page) return this;

    if (this.state === 'closed') {
      this.lastFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    }

    const target = this.resolveTarget();

    if (this.option.mode === 'modal') {
      const backdrop = this.ensureBackdrop();
      if (page.parentElement !== backdrop) backdrop.appendChild(page);
      if (backdrop.parentElement !== target) target.appendChild(backdrop);
      this.lockScroll();
    } else {
      // Switching back from a modal mount must release the dialog leftovers.
      if (this.backdropElement) {
        this.backdropElement.remove();
        this.backdropElement = null;
      }
      this.unlockScroll();
      if (page.parentElement !== target) target.appendChild(page);
      page.hidden = false;
    }

    this.applyModeClasses();
    this.applyA11y();
    this.state = 'open';
    this.resetDrag();
    this.applyState();

    if (this.option.mode === 'modal') {
      this.focusPage();
    }

    this.trigger('open');
    this.option.onOpen?.();
    return this;
  }

  public close(): this {
    if (this.state === 'closed') return this;
    if (this.option.onBeforeClose?.() === false) return this;

    if (this.state === 'fullscreen') {
      this.exitFullscreen();
    }

    const wasModal = this.option.mode === 'modal';

    this.state = 'closed';
    this.resetDrag();
    this.syncActions();

    if (wasModal) {
      this.backdropElement?.remove();
      this.unlockScroll();
      this.restoreFocus();
    } else if (this.pageElement) {
      this.pageElement.hidden = true;
    }

    this.trigger('close');
    this.option.onClose?.();
    return this;
  }

  public minimize(): this {
    if (!this.option.minimizable || this.state === 'closed' || this.state === 'fullscreen') return this;
    if (this.state === 'minimized') return this.restore();

    this.state = 'minimized';
    this.resetDrag();
    this.applyState();
    this.trigger('minimize');
    this.option.onMinimize?.();
    return this;
  }

  public maximize(): this {
    if (!this.option.maximizable || this.state === 'closed' || this.state === 'fullscreen') return this;
    if (this.state === 'maximized') return this.restore();

    this.state = 'maximized';
    this.resetDrag();
    this.applyState();
    this.trigger('maximize');
    this.option.onMaximize?.();
    return this;
  }

  public restore(): this {
    if (this.state === 'closed' || this.state === 'open') return this;

    if (this.state === 'fullscreen') {
      return this.exitFullscreen();
    }

    this.state = 'open';
    this.applyState();
    this.trigger('restore');
    this.option.onRestore?.();
    return this;
  }

  public fullscreen(): this {
    if (!this.option.fullscreenable || this.state === 'closed') return this;
    if (this.state === 'fullscreen') return this.exitFullscreen();

    const page = this.pageElement;
    if (!page) return this;

    if (typeof page.requestFullscreen !== 'function') {
      return this.maximize();
    }

    page.requestFullscreen().catch(() => {
      if (this.state !== 'fullscreen') {
        this.maximize();
      }
    });

    return this;
  }

  public exitFullscreen(): this {
    if (document.fullscreenElement === this.pageElement && typeof document.exitFullscreen === 'function') {
      document.exitFullscreen().catch(() => undefined);
      return this;
    }

    if (this.state === 'fullscreen') {
      this.state = 'open';
      this.applyState();
    }

    return this;
  }

  public isOpen(): boolean {
    return this.state !== 'closed';
  }

  public addButton(button: PageButton): this {
    this.option.buttons.push(button);
    this.renderFooter();
    return this;
  }

  public setButtons(buttons: PageButton[]): this {
    this.destroyOwnedButtons();
    this.option.buttons = buttons.slice();
    this.renderFooter();
    return this;
  }

  public clearButtons(): this {
    this.destroyOwnedButtons();
    this.option.buttons = [];
    this.buttons = [];

    if (this.footerElement) {
      this.footerElement.innerHTML = '';
    }

    return this;
  }

  public getButtons(): devinuxButton[] {
    return this.buttons.slice();
  }

  // Render
  public render(): d {
    if (this.pageElement) {
      return new d(this.pageElement);
    }

    const page = this.buildPage();

    this.$element = new d(page);
    this.initialize();
    return this.$element;
  }

  // Sample
  public sample(): d {
    return new devinuxPage({
      title: 'Account settings',
      icon: 'user',
      content: '<p style="margin: 0;">Update your profile information and save the changes.</p>',
      buttons: [
        { label: 'Cancel', variant: 'ghost' },
        { label: 'Save', icon: 'check' }
      ]
    }).render();
  }

  // Protected Methods
  protected bindEvents(): void {
    const page = this.pageElement;
    if (!page) return;

    this.headerElement?.addEventListener('pointerdown', (e: PointerEvent) => this.startDrag(e));
    this.headerElement?.addEventListener('click', (e: MouseEvent) => this.handleActionClick(e));
    page.addEventListener('keydown', (e: KeyboardEvent) => this.handleKeyDown(e));
    document.addEventListener('fullscreenchange', this.onFullscreenChange);
  }

  // Private Methods
  private buildPage(): HTMLElement {
    const page = document.createElement('div');
    page.id = this.id;
    page.className = 'devinux-page';
    page.dataset.type = this.classid;
    page.tabIndex = -1;
    page.setAttribute('role', 'region');

    const rtl = this.option.rtl || this.option.dir === 'rtl';
    if (rtl) {
      page.dir = 'rtl';
    } else if (this.option.dir === 'ltr') {
      page.dir = 'ltr';
    }

    this.pageElement = page;
    this.applyModeClasses();
    this.applyMetrics();

    const header = this.buildHeader();
    page.appendChild(header);
    this.headerElement = header;

    const body = document.createElement('div');
    body.className = 'devinux-page__body';
    page.appendChild(body);
    this.bodyElement = body;

    if (this.option.footer) {
      const footer = document.createElement('footer');
      footer.className = `devinux-page__footer devinux-page__footer--${this.option.footerAlign}`;
      page.appendChild(footer);
      this.footerElement = footer;
    }

    if (this.option.className) {
      page.classList.add(this.option.className);
    }

    this.applyStyles(page, this.option.style);
    this.applyA11y();
    this.renderContent();
    this.renderFooter();
    this.applyModeClasses();

    return page;
  }

  private buildHeader(): HTMLElement {
    const header = document.createElement('header');
    header.className = 'devinux-page__header';

    const icon = document.createElement('span');
    icon.className = 'devinux-page__icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.hidden = !this.option.icon;
    icon.innerHTML = this.option.icon
      ? `<i class="fa fa-${this.escapeHtml(this.option.icon)}" aria-hidden="true"></i>`
      : '';
    this.iconElement = icon;

    const title = document.createElement('h2');
    title.className = 'devinux-page__title';
    title.id = `${this.id}-title`;
    title.textContent = this.option.title;
    title.hidden = !this.option.title;
    this.titleElement = title;

    const actions = document.createElement('div');
    actions.className = 'devinux-page__actions';
    actions.appendChild(this.buildAction('minimize', 'window-minimize', 'Minimize'));
    actions.appendChild(this.buildAction('maximize', 'window-maximize', 'Maximize'));
    actions.appendChild(this.buildAction('fullscreen', 'expand', 'Fullscreen'));
    actions.appendChild(this.buildAction('close', 'xmark', 'Close'));

    header.append(icon, title, actions);
    this.syncActions();

    return header;
  }

  private buildAction(
    action: 'minimize' | 'maximize' | 'fullscreen' | 'close',
    icon: string,
    label: string
  ): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'devinux-page__action';
    button.dataset.pageAction = action;
    button.setAttribute('aria-label', label);
    button.title = label;
    button.innerHTML = `<i class="fa fa-${icon}" aria-hidden="true"></i>`;

    this.actionElements[action] = button;
    return button;
  }

  private renderContent(): void {
    const body = this.bodyElement;
    if (!body) return;

    body.innerHTML = '';

    const content = this.option.content;
    if (!content) return;

    if (typeof content === 'string') {
      body.innerHTML = content;
      return;
    }

    if (content instanceof d) {
      content.toArray().forEach(node => body.appendChild(node));
      return;
    }

    body.appendChild(content);
  }

  private renderFooter(): void {
    const footer = this.footerElement;
    if (!footer) return;

    this.buttons = this.option.buttons.map(input => this.toButton(input));
    this.option.buttons = this.buttons.slice();
    footer.innerHTML = '';

    this.buttons.forEach(button => {
      const node = button.render().get(0);
      if (node) footer.appendChild(node);
    });
  }

  private toButton(input: PageButton): devinuxButton {
    if (input instanceof devinuxButton) {
      return input;
    }

    const button = new devinuxButton(input);
    this.ownedButtons.add(button);
    return button;
  }

  private destroyOwnedButtons(): void {
    this.ownedButtons.forEach(button => button.destroy());
    this.ownedButtons.clear();
  }

  private removeFooterAlignClasses(): void {
    if (!this.footerElement) return;

    (['start', 'center', 'end'] as PageFooterAlign[]).forEach(align =>
      this.footerElement!.classList.remove(`devinux-page__footer--${align}`)
    );
  }

  private ensureBackdrop(): HTMLElement {
    if (this.backdropElement) {
      return this.backdropElement;
    }

    const backdrop = document.createElement('div');
    backdrop.className = 'devinux-page-backdrop';
    backdrop.dataset.type = 'page-backdrop';
    backdrop.addEventListener('click', (e: MouseEvent) => {
      if (e.target !== backdrop) return;

      this.option.onBackdrop?.(e);

      if (this.option.closeOnBackdrop) {
        this.close();
      }
    });

    this.backdropElement = backdrop;
    return backdrop;
  }

  private resolveTarget(): HTMLElement {
    const target = this.option.target;

    if (target instanceof HTMLElement) {
      return target;
    }

    const found = target === 'body'
      ? document.body
      : document.querySelector<HTMLElement>(target);

    if (!found) {
      throw new Error(`devinuxPage: target "${target}" was not found.`);
    }

    return found;
  }

  private applyModeClasses(): void {
    const page = this.pageElement;
    if (!page) return;

    const isModal = this.option.mode === 'modal';

    page.classList.toggle('devinux-page--modal', isModal);
    page.classList.toggle('devinux-page--portal', !isModal);
    page.classList.toggle('devinux-page--draggable', isModal && this.option.draggable);

    // Header and footer belong to the modal window, not to a portal mount.
    if (this.headerElement) this.headerElement.hidden = !isModal;
    if (this.footerElement) this.footerElement.hidden = !isModal;
  }

  private applyA11y(): void {
    const page = this.pageElement;
    if (!page) return;

    const isModal = this.option.mode === 'modal';

    page.setAttribute('role', isModal ? 'dialog' : 'region');

    if (isModal) {
      page.setAttribute('aria-modal', 'true');
    } else {
      page.removeAttribute('aria-modal');
    }

    if (isModal && this.option.title) {
      page.setAttribute('aria-labelledby', `${this.id}-title`);
      page.removeAttribute('aria-label');
    } else {
      page.removeAttribute('aria-labelledby');
      page.setAttribute('aria-label', this.option.ariaLabel || this.option.title || 'Page');
    }
  }

  private applyMetrics(): void {
    const page = this.pageElement;
    if (!page) return;

    this.setMetric(page, '--devinux-page-width', this.option.width);
    this.setMetric(page, '--devinux-page-height', this.option.height);
    this.setMetric(page, '--devinux-page-min-width', this.option.minWidth);
    this.setMetric(page, '--devinux-page-max-width', this.option.maxWidth);
    this.setMetric(page, '--devinux-page-min-height', this.option.minHeight);
    this.setMetric(page, '--devinux-page-max-height', this.option.maxHeight);
    this.setMetric(page, '--devinux-page-radius', this.option.radius);
  }

  private setMetric(element: HTMLElement, name: string, value: string | number): void {
    const cssValue = typeof value === 'number' ? `${value}px` : value;

    if (!cssValue) {
      element.style.removeProperty(name);
      return;
    }

    element.style.setProperty(name, cssValue);
  }

  private applyState(): void {
    const page = this.pageElement;
    if (!page) return;

    page.classList.toggle('devinux-page--minimized', this.state === 'minimized');
    page.classList.toggle('devinux-page--maximized', this.state === 'maximized');
    page.classList.toggle('devinux-page--fullscreen', this.state === 'fullscreen');
    page.classList.toggle('devinux-page--open', this.state !== 'closed');

    this.backdropElement?.classList.toggle(
      'devinux-page-backdrop--minimized',
      this.state === 'minimized'
    );

    this.syncActions();
  }

  private syncActions(): void {
    const minimize = this.actionElements.minimize;
    const maximize = this.actionElements.maximize;
    const fullscreen = this.actionElements.fullscreen;
    const close = this.actionElements.close;

    if (minimize) {
      const minimized = this.state === 'minimized';
      minimize.hidden = !this.option.minimizable;
      minimize.dataset.pageAction = minimized ? 'restore' : 'minimize';
      this.setActionIcon(
        minimize,
        minimized ? 'window-restore' : 'window-minimize',
        minimized ? 'Restore' : 'Minimize'
      );
    }

    if (maximize) {
      const maximized = this.state === 'maximized';
      maximize.hidden = !this.option.maximizable;
      maximize.dataset.pageAction = maximized ? 'restore' : 'maximize';
      this.setActionIcon(
        maximize,
        maximized ? 'window-restore' : 'window-maximize',
        maximized ? 'Restore' : 'Maximize'
      );
    }

    if (fullscreen) {
      const isFullscreen = this.state === 'fullscreen';
      fullscreen.hidden = !this.option.fullscreenable;
      this.setActionIcon(
        fullscreen,
        isFullscreen ? 'compress' : 'expand',
        isFullscreen ? 'Exit fullscreen' : 'Fullscreen'
      );
    }

    if (close) {
      close.hidden = !this.option.closeable;
    }
  }

  private setActionIcon(button: HTMLButtonElement, icon: string, label: string): void {
    button.innerHTML = `<i class="fa fa-${icon}" aria-hidden="true"></i>`;
    button.setAttribute('aria-label', label);
    button.title = label;
  }

  private handleActionClick(e: MouseEvent): void {
    const target = e.target as HTMLElement | null;
    const button = target?.closest<HTMLElement>('[data-page-action]');
    if (!button || !this.headerElement?.contains(button)) return;

    switch (button.dataset.pageAction) {
      case 'close':
        this.close();
        break;
      case 'minimize':
        this.minimize();
        break;
      case 'maximize':
        this.maximize();
        break;
      case 'restore':
        this.restore();
        break;
      case 'fullscreen':
        this.fullscreen();
        break;
      default:
        break;
    }
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (
      e.key === 'Escape' &&
      this.option.closeOnEscape &&
      this.option.mode === 'modal' &&
      this.state !== 'closed'
    ) {
      e.stopPropagation();
      this.close();
      return;
    }

    if (e.key !== 'Tab') return;

    const page = this.pageElement;
    if (!page) return;

    const focusables = this.getFocusable(page);
    const active = document.activeElement;

    if (focusables.length === 0) {
      e.preventDefault();
      page.focus({ preventScroll: true });
      return;
    }

    const first = focusables[0];
    const last = focusables[focusables.length - 1];

    if (e.shiftKey && (active === first || active === page)) {
      e.preventDefault();
      last.focus();
      return;
    }

    if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  }

  private getFocusable(root: HTMLElement): HTMLElement[] {
    const selector = [
      'a[href]',
      'button:not([disabled])',
      'input:not([disabled]):not([type="hidden"])',
      'select:not([disabled])',
      'textarea:not([disabled])',
      '[tabindex]:not([tabindex="-1"])'
    ].join(',');

    return Array.from(root.querySelectorAll<HTMLElement>(selector)).filter(
      element => element.offsetParent !== null || element === document.activeElement
    );
  }

  private focusPage(): void {
    const page = this.pageElement;
    if (!page) return;

    const target = page.querySelector<HTMLElement>('[data-autofocus]') || page;
    target.focus({ preventScroll: true });
  }

  private restoreFocus(): void {
    if (this.lastFocused?.isConnected) {
      this.lastFocused.focus({ preventScroll: true });
    }

    this.lastFocused = null;
  }

  private lockScroll(): void {
    if (!this.option.lockScroll || this.scrollLocked) return;

    lockBodyScroll();
    this.scrollLocked = true;
  }

  private unlockScroll(): void {
    if (!this.scrollLocked) return;

    unlockBodyScroll();
    this.scrollLocked = false;
  }

  private startDrag(e: PointerEvent): void {
    if (!this.option.draggable || this.option.mode !== 'modal' || this.state !== 'open') return;
    if (e.button !== 0) return;

    const target = e.target as HTMLElement | null;
    if (target?.closest('[data-page-action]')) return;

    const page = this.pageElement;
    if (!page) return;

    e.preventDefault();

    const rect = page.getBoundingClientRect();

    this.dragging = true;
    this.dragStartX = e.clientX;
    this.dragStartY = e.clientY;
    this.dragStartOffsetX = this.dragOffsetX;
    this.dragStartOffsetY = this.dragOffsetY;
    this.dragWidth = rect.width;
    this.dragHeight = rect.height;
    this.dragBaseLeft = rect.left - this.dragOffsetX;
    this.dragBaseTop = rect.top - this.dragOffsetY;

    page.classList.add('devinux-page--dragging');
    document.addEventListener('pointermove', this.onDocumentPointerMove);
    document.addEventListener('pointerup', this.onDocumentPointerUp);
  }

  private moveDrag(e: PointerEvent): void {
    if (!this.dragging) return;

    const page = this.pageElement;
    if (!page) return;

    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    const minX = -this.dragBaseLeft;
    const maxX = viewportWidth - this.dragWidth - this.dragBaseLeft;
    const minY = -this.dragBaseTop;
    const maxY = viewportHeight - this.dragHeight - this.dragBaseTop;

    // Offsets are absolute from the drag start, never accumulated.
    const nextX = this.dragStartOffsetX + (e.clientX - this.dragStartX);
    const nextY = this.dragStartOffsetY + (e.clientY - this.dragStartY);

    this.dragOffsetX = Math.round(Math.min(Math.max(nextX, minX), Math.max(minX, maxX)));
    this.dragOffsetY = Math.round(Math.min(Math.max(nextY, minY), Math.max(minY, maxY)));

    page.style.transform = `translate3d(${this.dragOffsetX}px, ${this.dragOffsetY}px, 0)`;
  }

  private endDrag(): void {
    if (!this.dragging) return;

    this.dragging = false;
    this.pageElement?.classList.remove('devinux-page--dragging');
    document.removeEventListener('pointermove', this.onDocumentPointerMove);
    document.removeEventListener('pointerup', this.onDocumentPointerUp);
  }

  private resetDrag(): void {
    this.dragging = false;
    this.dragOffsetX = 0;
    this.dragOffsetY = 0;
    this.dragStartOffsetX = 0;
    this.dragStartOffsetY = 0;

    document.removeEventListener('pointermove', this.onDocumentPointerMove);
    document.removeEventListener('pointerup', this.onDocumentPointerUp);

    const page = this.pageElement;
    if (page) {
      page.style.transform = '';
      page.classList.remove('devinux-page--dragging');
    }
  }

  private syncFullscreenState(): void {
    if (!this.pageElement) return;

    if (document.fullscreenElement === this.pageElement) {
      this.state = 'fullscreen';
      this.applyState();
      this.trigger('fullscreen', { active: true });
      this.option.onFullscreen?.(true);
      return;
    }

    if (this.state === 'fullscreen') {
      this.state = 'open';
      this.applyState();
      this.trigger('fullscreen', { active: false });
      this.option.onFullscreen?.(false);
    }
  }

  public destroy(): void {
    this.unlockScroll();
    document.removeEventListener('fullscreenchange', this.onFullscreenChange);
    document.removeEventListener('pointermove', this.onDocumentPointerMove);
    document.removeEventListener('pointerup', this.onDocumentPointerUp);

    this.destroyOwnedButtons();
    this.buttons = [];
    this.backdropElement?.remove();
    this.backdropElement = null;
    this.pageElement = null;
    this.bodyElement = null;
    this.footerElement = null;
    this.headerElement = null;
    this.titleElement = null;
    this.iconElement = null;
    this.actionElements = {};
    this.state = 'closed';

    super.destroy();
  }

  // Static factory methods
  public static modal(option?: Partial<devinuxPageOption>): devinuxPage {
    return new devinuxPage({ ...option, mode: 'modal' });
  }

  public static portal(option?: Partial<devinuxPageOption>): devinuxPage {
    return new devinuxPage({ ...option, mode: 'portal' });
  }
}
