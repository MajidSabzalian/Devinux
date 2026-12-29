// Devinux UI Toolkit - Button Component
import { devinux, d, devinuxEvents } from '../base/devinux.js';

export type ButtonVariant = 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' | 'outline' | 'ghost' | 'link';
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type ButtonType = 'button' | 'submit' | 'reset';

export class devinuxButtonOption {
  public variant: ButtonVariant = 'primary';
  public size: ButtonSize = 'md';
  public type: ButtonType = 'button';
  public label: string = '';
  public icon: string = '';
  public iconPosition: 'start' | 'end' = 'start';
  public disabled: boolean = false;
  public loading: boolean = false;
  public fullWidth: boolean = false;
  public href: string = '';
  public target: '_blank' | '_self' | '_parent' | '_top' = '_self';
  public rel: string = '';
  public ariaLabel: string = '';
  public rtl: boolean = false;
  public dir: 'ltr' | 'rtl' | 'auto' = 'auto';
  public className: string = '';
  public style: Record<string, string> = {};
  public onClick?: (e: MouseEvent) => void;
  public onMouseDown?: (e: MouseEvent) => void;
  public onFocus?: (e: FocusEvent) => void;
  public onBlur?: (e: FocusEvent) => void;
  public onKeyDown?: (e: KeyboardEvent) => void;
}

export class devinuxButton extends devinux {
  // Options
  public option: devinuxButtonOption = new devinuxButtonOption();

  // Properties
  private buttonElement: HTMLButtonElement | HTMLAnchorElement | null = null;

  // Constructor
  public constructor(option?: Partial<devinuxButtonOption>) {
    super('button');

    if (option) {
      Object.assign(this.option, option);
    }
  }

  // Setters & Getters
  public setVariant(variant: ButtonVariant): this {
    this.option.variant = variant;
    this.refreshVariant();
    return this;
  }

  public getVariant(): ButtonVariant {
    return this.option.variant;
  }

  public setSize(size: ButtonSize): this {
    this.option.size = size;
    this.refreshSize();
    return this;
  }

  public getSize(): ButtonSize {
    return this.option.size;
  }

  public setType(type: ButtonType): this {
    this.option.type = type;
    this.refreshType();
    return this;
  }

  public getType(): ButtonType {
    return this.option.type;
  }

  public setLabel(label: string): this {
    this.option.label = label;
    this.refreshLabel();
    return this;
  }

  public getLabel(): string {
    return this.option.label;
  }

  public setIcon(icon: string, position?: 'start' | 'end'): this {
    this.option.icon = icon;
    if (position) {
      this.option.iconPosition = position;
    }
    this.refreshIcon();
    return this;
  }

  public getIcon(): string {
    return this.option.icon;
  }

  public setIconPosition(position: 'start' | 'end'): this {
    this.option.iconPosition = position;
    this.refreshIcon();
    return this;
  }

  public getIconPosition(): 'start' | 'end' {
    return this.option.iconPosition;
  }

  public setDisabled(disabled: boolean): this {
    this.option.disabled = disabled;
    this.refreshDisabled();
    return this;
  }

  public getDisabled(): boolean {
    return this.option.disabled;
  }

  public setLoading(loading: boolean): this {
    this.option.loading = loading;
    this.refreshLoading();
    return this;
  }

  public getLoading(): boolean {
    return this.option.loading;
  }

  public setFullWidth(fullWidth: boolean): this {
    this.option.fullWidth = fullWidth;
    this.refreshFullWidth();
    return this;
  }

  public getFullWidth(): boolean {
    return this.option.fullWidth;
  }

  public setHref(href: string, target?: devinuxButtonOption['target'], rel?: string): this {
    this.option.href = href;
    this.option.target = target || '_self';
    this.option.rel = rel || (target === '_blank' ? 'noopener noreferrer' : '');
    this.refreshHref();
    return this;
  }

  public getHref(): string {
    return this.option.href;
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
  public setOptions(options: Partial<devinuxButtonOption>): this {
    Object.assign(this.option, options);
    this.refresh();
    return this;
  }

  public focus(): this {
    this.buttonElement?.focus();
    return this;
  }

  public blur(): this {
    this.buttonElement?.blur();
    return this;
  }

  public click(): this {
    this.buttonElement?.click();
    return this;
  }

  // Render
  public render(): d {
    const rtl = this.option.rtl || this.option.dir === 'rtl';
    const hasIcon = !!this.option.icon;
    const isLink = !!this.option.href;
    const tag = isLink ? 'a' : 'button';

    const classes = [
      'devinux-button',
      `devinux-button--${this.option.variant}`,
      `devinux-button--${this.option.size}`,
      this.option.disabled ? 'devinux-button--disabled' : '',
      this.option.loading ? 'devinux-button--loading' : '',
      this.option.fullWidth ? 'devinux-button--fullwidth' : '',
      hasIcon ? 'devinux-button--has-icon' : '',
      rtl ? 'devinux-button--rtl' : '',
      this.option.className || ''
    ].filter(Boolean).join(' ');

    const attrs = [
      `id="${this.id}"`,
      `class="${classes}"`,
      `data-type="${this.classid}"`,
      rtl ? 'dir="rtl"' : '',
      isLink ? `href="${this.escapeHtml(this.option.href)}"` : `type="${this.option.type}"`,
      isLink && this.option.target ? `target="${this.option.target}"` : '',
      isLink && this.option.rel ? `rel="${this.escapeHtml(this.option.rel)}"` : '',
      isLink ? '' : (this.option.disabled ? 'disabled' : ''),
      this.option.disabled ? 'aria-disabled="true"' : '',
      this.option.loading ? 'aria-busy="true"' : '',
      this.option.loading ? 'aria-live="polite"' : '',
      (this.option.ariaLabel || (this.option.loading && this.option.label)
        ? `aria-label="${this.escapeHtml(this.option.ariaLabel || this.option.label)}"`
        : '')
    ].filter(Boolean).join(' ');

    const spinnerHtml = '<span class="devinux-button__spinner" aria-hidden="true"><i class="fa fa-spinner fa-spin"></i></span>';
    const iconHtml = hasIcon ? this.buildIconHtml() : '';
    const labelHtml = this.option.label
      ? `<span class="devinux-button__label">${this.escapeHtml(this.option.label)}</span>`
      : '';

    const content = this.option.iconPosition === 'end'
      ? `${labelHtml}${iconHtml}`
      : `${iconHtml}${labelHtml}`;

    const html = `<${tag} ${attrs}>${spinnerHtml}${content}</${tag}>`;

    const $el = d.fromHtml(html);
    this.$element = $el;
    this.applyStyles(this.$element.get(0) || null, this.option.style);
    this.initialize();
    return $el;
  }

  // Sample
  public sample(): d {
    return new devinuxButton({
      label: 'Primary Button',
      icon: 'check',
      iconPosition: 'start'
    }).render();
  }

  // Private Methods
  private buildIconHtml(): string {
    const position = this.option.iconPosition;
    return `<i class="fa fa-${this.escapeHtml(this.option.icon)} devinux-button__icon devinux-button__icon--${position}" aria-hidden="true"></i>`;
  }

  private refresh(): void {
    if (!this.$element) return;

    this.refreshVariant();
    this.refreshSize();
    this.refreshType();
    this.refreshLabel();
    this.refreshIcon();
    this.refreshDisabled();
    this.refreshLoading();
    this.refreshFullWidth();
    this.refreshHref();
    this.refreshRtl();
  }

  private refreshVariant(): void {
    if (!this.$element) return;

    const variants: ButtonVariant[] = ['primary', 'secondary', 'success', 'danger', 'warning', 'info', 'outline', 'ghost', 'link'];
    variants.forEach(variant => this.$element!.removeClass(`devinux-button--${variant}`));
    this.$element.addClass(`devinux-button--${this.option.variant}`);
  }

  private refreshSize(): void {
    if (!this.$element) return;

    const sizes: ButtonSize[] = ['xs', 'sm', 'md', 'lg', 'xl'];
    sizes.forEach(size => this.$element!.removeClass(`devinux-button--${size}`));
    this.$element.addClass(`devinux-button--${this.option.size}`);
  }

  private refreshType(): void {
    if (!this.$element || !this.buttonElement || this.buttonElement.tagName === 'A') return;
    this.buttonElement.setAttribute('type', this.option.type);
  }

  private refreshLabel(): void {
    if (!this.$element) return;

    const label = this.$element.find('.devinux-button__label').get(0);
    if (label) {
      label.textContent = this.option.label;
    }
  }

  private refreshIcon(): void {
    if (!this.$element) return;

    this.$element.find('.devinux-button__icon').remove();

    if (!this.option.icon) return;

    const iconHtml = this.buildIconHtml();
    const label = this.$element.find('.devinux-button__label').get(0);

    if (label) {
      if (this.option.iconPosition === 'end') {
        label.insertAdjacentHTML('afterend', iconHtml);
      } else {
        label.insertAdjacentHTML('beforebegin', iconHtml);
      }
      return;
    }

    const root = this.$element.get(0);
    if (root) {
      root.insertAdjacentHTML(this.option.iconPosition === 'end' ? 'beforeend' : 'afterbegin', iconHtml);
    }
  }

  private refreshDisabled(): void {
    if (!this.$element) return;

    if (this.option.disabled) {
      this.$element.addClass('devinux-button--disabled');
      if (this.buttonElement && this.buttonElement.tagName !== 'A') {
        this.buttonElement.setAttribute('disabled', 'disabled');
      }
      this.buttonElement?.setAttribute('aria-disabled', 'true');
    } else {
      this.$element.removeClass('devinux-button--disabled');
      if (this.buttonElement && this.buttonElement.tagName !== 'A') {
        this.buttonElement.removeAttribute('disabled');
      }
      this.buttonElement?.removeAttribute('aria-disabled');
    }
  }

  private refreshLoading(): void {
    if (!this.$element) return;

    if (this.option.loading) {
      this.$element.addClass('devinux-button--loading');
      this.buttonElement?.setAttribute('aria-busy', 'true');
      this.buttonElement?.setAttribute('aria-live', 'polite');
    } else {
      this.$element.removeClass('devinux-button--loading');
      this.buttonElement?.removeAttribute('aria-busy');
      this.buttonElement?.removeAttribute('aria-live');
    }
  }

  private refreshFullWidth(): void {
    if (!this.$element) return;

    if (this.option.fullWidth) {
      this.$element.addClass('devinux-button--fullwidth');
    } else {
      this.$element.removeClass('devinux-button--fullwidth');
    }
  }

  private refreshHref(): void {
    if (!this.$element || !this.buttonElement) return;
    if (this.buttonElement.tagName !== 'A') return;

    if (this.option.href) {
      this.buttonElement.setAttribute('href', this.option.href);
      this.buttonElement.setAttribute('target', this.option.target);
      if (this.option.rel) {
        this.buttonElement.setAttribute('rel', this.option.rel);
      } else {
        this.buttonElement.removeAttribute('rel');
      }
    }
  }

  private refreshRtl(): void {
    if (!this.$element) return;

    const rtl = this.option.rtl || this.option.dir === 'rtl';
    if (rtl) {
      this.$element.addClass('devinux-button--rtl');
      this.buttonElement?.setAttribute('dir', 'rtl');
    } else {
      this.$element.removeClass('devinux-button--rtl');
      this.buttonElement?.removeAttribute('dir');
    }
  }

  protected bindEvents(): void {
    this.buttonElement = this.$element?.get(0) as HTMLButtonElement | HTMLAnchorElement | null;
    if (!this.buttonElement) return;

    this.$element?.on('click', (event: Event) => {
      const e = event as MouseEvent;

      if (this.option.disabled || this.option.loading) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }

      this.trigger(devinuxEvents.click, { event: e });
      this.option.onClick?.(e);
    });

    this.$element?.on('mousedown', (event: Event) => {
      const e = event as MouseEvent;
      if (this.option.disabled || this.option.loading) return;

      this.trigger(devinuxEvents.mousedown, { event: e });
      this.option.onMouseDown?.(e);
    });

    this.$element?.on('focus', (event: Event) => {
      const e = event as FocusEvent;
      this.$element?.addClass('devinux-button--focused');
      this.trigger(devinuxEvents.focus, { event: e });
      this.option.onFocus?.(e);
    });

    this.$element?.on('blur', (event: Event) => {
      const e = event as FocusEvent;
      this.$element?.removeClass('devinux-button--focused');
      this.trigger(devinuxEvents.blur, { event: e });
      this.option.onBlur?.(e);
    });

    this.$element?.on('keydown', (event: Event) => {
      const e = event as KeyboardEvent;
      this.trigger(devinuxEvents.keydown, { event: e });
      this.option.onKeyDown?.(e);

      if (this.option.disabled || this.option.loading) return;

      if (this.buttonElement?.tagName === 'A' && (e.key === 'Enter' || e.key === ' ')) {
        if (e.key === ' ') {
          e.preventDefault();
        }
        this.buttonElement.click();
      }
    });
  }

  // Static factory methods
  public static create(option?: Partial<devinuxButtonOption>): devinuxButton {
    return new devinuxButton(option);
  }

  public static primary(option?: Partial<devinuxButtonOption>): devinuxButton {
    return new devinuxButton({ ...option, variant: 'primary' });
  }

  public static secondary(option?: Partial<devinuxButtonOption>): devinuxButton {
    return new devinuxButton({ ...option, variant: 'secondary' });
  }

  public static success(option?: Partial<devinuxButtonOption>): devinuxButton {
    return new devinuxButton({ ...option, variant: 'success' });
  }

  public static danger(option?: Partial<devinuxButtonOption>): devinuxButton {
    return new devinuxButton({ ...option, variant: 'danger' });
  }

  public static warning(option?: Partial<devinuxButtonOption>): devinuxButton {
    return new devinuxButton({ ...option, variant: 'warning' });
  }

  public static info(option?: Partial<devinuxButtonOption>): devinuxButton {
    return new devinuxButton({ ...option, variant: 'info' });
  }

  public static outline(option?: Partial<devinuxButtonOption>): devinuxButton {
    return new devinuxButton({ ...option, variant: 'outline' });
  }

  public static ghost(option?: Partial<devinuxButtonOption>): devinuxButton {
    return new devinuxButton({ ...option, variant: 'ghost' });
  }

  public static link(option?: Partial<devinuxButtonOption>): devinuxButton {
    return new devinuxButton({ ...option, variant: 'link' });
  }
}
