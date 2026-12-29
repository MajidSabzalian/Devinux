// Devinux UI Toolkit - RadioBox Component
import { devinux, d, devinuxEvents } from '../base/devinux.js';

export class devinuxRadioBoxOption {
  public checked: boolean = false;
  public label: string = '';
  public disabled: boolean = false;
  public value: string = 'on';
  public name: string = '';
  public rtl: boolean = false;
  public dir: 'ltr' | 'rtl' | 'auto' = 'auto';
  public className: string = '';
  public style: Record<string, string> = {};
  public onClick?: (e: MouseEvent) => void;
  public onChange?: (e: Event) => void;
  public onFocus?: (e: FocusEvent) => void;
  public onBlur?: (e: FocusEvent) => void;
  public onKeyDown?: (e: KeyboardEvent) => void;
}

export class devinuxRadioBox extends devinux {
  // Options
  public option: devinuxRadioBoxOption = new devinuxRadioBoxOption();

  // Properties
  private inputElement: HTMLInputElement | null = null;
  private groupSyncHandler: ((event: Event) => void) | null = null;

  // Constructor
  public constructor(option?: Partial<devinuxRadioBoxOption>) {
    super('radiobox');

    if (option) {
      Object.assign(this.option, option);
    }
  }

  // Setters & Getters
  public setChecked(checked: boolean): this {
    this.option.checked = checked;
    this.refreshChecked();
    return this;
  }

  public getChecked(): boolean {
    return this.option.checked;
  }

  public setLabel(value: string): this {
    this.option.label = value;
    this.refreshLabel();
    return this;
  }

  public getLabel(): string {
    return this.option.label;
  }

  public setDisabled(disabled: boolean): this {
    this.option.disabled = disabled;
    this.refreshDisabled();
    return this;
  }

  public getDisabled(): boolean {
    return this.option.disabled;
  }

  public setValue(value: string): this {
    this.option.value = value;
    this.refreshValue();
    return this;
  }

  public getValue(): string {
    return this.option.value;
  }

  public setName(value: string): this {
    this.option.name = value;
    this.refreshName();
    return this;
  }

  public getName(): string {
    return this.option.name;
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
  public check(): this {
    this.setChecked(true);
    return this;
  }

  public uncheck(): this {
    this.setChecked(false);
    return this;
  }

  public focus(): this {
    this.inputElement?.focus();
    return this;
  }

  public blur(): this {
    this.inputElement?.blur();
    return this;
  }

  public refresh(): void {
    if (!this.$element) return;

    this.refreshChecked();
    this.refreshLabel();
    this.refreshDisabled();
    this.refreshValue();
    this.refreshName();
    this.refreshRtl();
  }

  public destroy(): void {
    if (this.groupSyncHandler) {
      document.removeEventListener('change', this.groupSyncHandler);
      this.groupSyncHandler = null;
    }

    super.destroy();
  }

  // Render
  public render(): d {
    const rtl = this.option.rtl || this.option.dir === 'rtl';
    const checked = this.option.checked;
    const disabled = this.option.disabled;

    const classes = [
      'devinux-radiobox',
      checked ? 'devinux-radiobox--checked' : '',
      disabled ? 'devinux-radiobox--disabled' : '',
      rtl ? 'devinux-radiobox--rtl' : '',
      this.option.className || ''
    ].filter(Boolean).join(' ');

    const labelClasses = [
      'devinux-radiobox__label',
      rtl ? 'devinux-radiobox__label--rtl' : ''
    ].filter(Boolean).join(' ');

    const inputClasses = [
      'devinux-radiobox__input',
      checked ? 'devinux-radiobox__input--checked' : '',
      disabled ? 'devinux-radiobox__input--disabled' : ''
    ].filter(Boolean).join(' ');

    const attrs = [
      `id="${this.id}"`,
      `class="${classes}"`,
      `data-type="${this.classid}"`,
      rtl ? 'dir="rtl"' : ''
    ].filter(Boolean).join(' ');

    const inputAttrs = [
      'type="radio"',
      `id="${this.id}-input"`,
      `class="${inputClasses}"`,
      `value="${this.escapeHtml(this.option.value)}"`,
      this.option.name ? `name="${this.escapeHtml(this.option.name)}"` : '',
      checked ? 'checked' : '',
      disabled ? 'disabled' : '',
      `aria-checked="${checked}"`,
      `aria-disabled="${disabled}"`
    ].filter(Boolean).join(' ');

    const labelAttrs = [
      `for="${this.id}-input"`,
      `class="${labelClasses}"`
    ].filter(Boolean).join(' ');

    const html = `
      <div ${attrs}>
        <input ${inputAttrs} />
        <label ${labelAttrs}>
          <span class="devinux-radiobox__circle" aria-hidden="true"></span>
          <span class="devinux-radiobox__text">${this.escapeHtml(this.option.label)}</span>
        </label>
      </div>
    `;

    const $el = d.fromHtml(html);
    this.$element = $el;
    this.applyStyles(this.$element.get(0) || null, this.option.style);
    this.initialize();
    return $el;
  }

  // Sample
  public sample(): d {
    return new devinuxRadioBox({
      label: 'Option A',
      value: 'a'
    }).render();
  }

  // Private Methods
  private refreshChecked(): void {
    if (!this.$element) return;

    if (this.option.checked) {
      this.$element.addClass('devinux-radiobox--checked');
      this.inputElement?.setAttribute('checked', 'checked');
    } else {
      this.$element.removeClass('devinux-radiobox--checked');
      this.inputElement?.removeAttribute('checked');
    }

    if (this.inputElement) {
      this.inputElement.checked = this.option.checked;
    }

    this.inputElement?.setAttribute('aria-checked', String(this.option.checked));
  }

  private refreshLabel(): void {
    if (!this.$element) return;

    const text = this.$element.find('.devinux-radiobox__text').get(0);
    if (text) {
      text.textContent = this.option.label;
    }
  }

  private refreshDisabled(): void {
    if (!this.$element) return;

    if (this.option.disabled) {
      this.$element.addClass('devinux-radiobox--disabled');
      this.inputElement?.setAttribute('disabled', 'disabled');
      this.inputElement?.setAttribute('aria-disabled', 'true');
    } else {
      this.$element.removeClass('devinux-radiobox--disabled');
      this.inputElement?.removeAttribute('disabled');
      this.inputElement?.setAttribute('aria-disabled', 'false');
    }
  }

  private refreshValue(): void {
    if (!this.$element) return;
    this.inputElement?.setAttribute('value', this.option.value);
  }

  private refreshName(): void {
    if (!this.$element) return;

    if (this.option.name) {
      this.inputElement?.setAttribute('name', this.option.name);
    } else {
      this.inputElement?.removeAttribute('name');
    }
  }

  private refreshRtl(): void {
    if (!this.$element) return;

    const rtl = this.option.rtl || this.option.dir === 'rtl';
    if (rtl) {
      this.$element.addClass('devinux-radiobox--rtl');
      this.$element.find('.devinux-radiobox__label').addClass('devinux-radiobox__label--rtl');
      this.inputElement?.setAttribute('dir', 'rtl');
    } else {
      this.$element.removeClass('devinux-radiobox--rtl');
      this.$element.find('.devinux-radiobox__label').removeClass('devinux-radiobox__label--rtl');
      this.inputElement?.removeAttribute('dir');
    }
  }

  protected bindEvents(): void {
    this.inputElement = this.$element?.find('.devinux-radiobox__input').get(0) as HTMLInputElement | null;

    if (!this.inputElement) return;

    this.inputElement.addEventListener('click', (event: Event) => {
      const e = event as MouseEvent;

      if (this.option.disabled) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }

      this.trigger(devinuxEvents.click, { checked: this.inputElement!.checked, value: this.option.value, event: e });
      this.option.onClick?.(e);
    });

    this.$element?.on('change', (event: Event) => {
      if (!this.inputElement) return;

      this.option.checked = this.inputElement.checked;
      this.refreshChecked();
      this.trigger(devinuxEvents.change, { checked: this.option.checked, value: this.option.value, event });
      this.option.onChange?.(event);
    });

    this.inputElement.addEventListener('focus', (event: Event) => {
      const e = event as FocusEvent;
      this.$element?.addClass('devinux-radiobox--focused');
      this.trigger(devinuxEvents.focus, { event: e });
      this.option.onFocus?.(e);
    });

    this.inputElement.addEventListener('blur', (event: Event) => {
      const e = event as FocusEvent;
      this.$element?.removeClass('devinux-radiobox--focused');
      this.trigger(devinuxEvents.blur, { event: e });
      this.option.onBlur?.(e);
    });

    this.$element?.on('keydown', (event: Event) => {
      const e = event as KeyboardEvent;

      if (!this.option.disabled && e.key === 'Enter') {
        e.preventDefault();
        this.check();
        this.trigger(devinuxEvents.click, { checked: true, value: this.option.value, event: e });
        this.option.onClick?.(e as unknown as MouseEvent);
      }

      this.trigger(devinuxEvents.keydown, { event: e });
      this.option.onKeyDown?.(e);
    });

    this.bindGroupSync();
  }

  /**
   * Radios that share a name form a native group: selecting one unchecks the
   * others. The browser only fires `change` on the newly selected radio, so a
   * document-level listener keeps every instance's state and classes accurate.
   */
  private bindGroupSync(): void {
    if (this.groupSyncHandler) return;

    this.groupSyncHandler = (event: Event) => {
      const target = event.target as HTMLInputElement | null;

      if (!target || target === this.inputElement) return;
      if (!this.option.name || target.name !== this.option.name) return;
      if (!this.inputElement) return;

      this.option.checked = this.inputElement.checked;
      this.refreshChecked();
    };

    document.addEventListener('change', this.groupSyncHandler);
  }

  // Static factory methods
  public static create(option?: Partial<devinuxRadioBoxOption>): devinuxRadioBox {
    return new devinuxRadioBox(option);
  }

  public static checked(option?: Partial<devinuxRadioBoxOption>): devinuxRadioBox {
    return new devinuxRadioBox({ ...option, checked: true });
  }

  public static unchecked(option?: Partial<devinuxRadioBoxOption>): devinuxRadioBox {
    return new devinuxRadioBox({ ...option, checked: false });
  }

  public static disabled(option?: Partial<devinuxRadioBoxOption>): devinuxRadioBox {
    return new devinuxRadioBox({ ...option, disabled: true });
  }
}
