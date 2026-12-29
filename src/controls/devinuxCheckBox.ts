// Devinux UI Toolkit - CheckBox Component
import { devinux, d, devinuxEvents } from '../base/devinux.js';

export class devinuxCheckBoxOption {
  public checked: boolean = false;
  public label: string = '';
  public indeterminate: boolean = false;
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

export class devinuxCheckBox extends devinux {
  // Options
  public option: devinuxCheckBoxOption = new devinuxCheckBoxOption();

  // Properties
  private inputElement: HTMLInputElement | null = null;

  // Constructor
  public constructor(option?: Partial<devinuxCheckBoxOption>) {
    super('checkbox');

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

  public setIndeterminate(indeterminate: boolean): this {
    this.option.indeterminate = indeterminate;
    this.refreshIndeterminate();
    return this;
  }

  public getIndeterminate(): boolean {
    return this.option.indeterminate;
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
  public toggle(): this {
    this.setChecked(!this.option.checked);
    return this;
  }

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
    this.refreshIndeterminate();
    this.refreshDisabled();
    this.refreshValue();
    this.refreshName();
    this.refreshRtl();
  }

  // Render
  public render(): d {
    const rtl = this.option.rtl || this.option.dir === 'rtl';
    const checked = this.option.checked;
    const indeterminate = this.option.indeterminate;
    const disabled = this.option.disabled;

    const classes = [
      'devinux-checkbox',
      checked ? 'devinux-checkbox--checked' : '',
      indeterminate ? 'devinux-checkbox--indeterminate' : '',
      disabled ? 'devinux-checkbox--disabled' : '',
      rtl ? 'devinux-checkbox--rtl' : '',
      this.option.className || ''
    ].filter(Boolean).join(' ');

    const labelClasses = [
      'devinux-checkbox__label',
      rtl ? 'devinux-checkbox__label--rtl' : ''
    ].filter(Boolean).join(' ');

    const inputClasses = [
      'devinux-checkbox__input',
      checked ? 'devinux-checkbox__input--checked' : '',
      indeterminate ? 'devinux-checkbox__input--indeterminate' : '',
      disabled ? 'devinux-checkbox__input--disabled' : ''
    ].filter(Boolean).join(' ');

    const attrs = [
      `id="${this.id}"`,
      `class="${classes}"`,
      `data-type="${this.classid}"`,
      rtl ? 'dir="rtl"' : ''
    ].filter(Boolean).join(' ');

    const inputAttrs = [
      'type="checkbox"',
      `id="${this.id}-input"`,
      `class="${inputClasses}"`,
      `value="${this.escapeHtml(this.option.value)}"`,
      this.option.name ? `name="${this.escapeHtml(this.option.name)}"` : '',
      checked ? 'checked' : '',
      disabled ? 'disabled' : '',
      `aria-checked="${checked ? 'true' : indeterminate ? 'mixed' : 'false'}"`,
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
          <span class="devinux-checkbox__box" aria-hidden="true"></span>
          <span class="devinux-checkbox__text">${this.escapeHtml(this.option.label)}</span>
        </label>
      </div>
    `;

    const $el = d.fromHtml(html);
    this.$element = $el;
    this.applyStyles(this.$element.get(0) || null, this.option.style);
    this.initialize();
    this.refreshIndeterminate();
    return $el;
  }

  // Sample
  public sample(): d {
    return new devinuxCheckBox({
      label: 'I agree to the terms'
    }).render();
  }

  // Private Methods
  private refreshChecked(): void {
    if (!this.$element) return;

    if (this.option.checked) {
      this.$element.addClass('devinux-checkbox--checked');
      this.inputElement?.setAttribute('checked', 'checked');
    } else {
      this.$element.removeClass('devinux-checkbox--checked');
      this.inputElement?.removeAttribute('checked');
    }

    this.inputElement?.setAttribute('aria-checked', this.option.checked ? 'true' : this.option.indeterminate ? 'mixed' : 'false');

    if (this.inputElement) {
      this.inputElement.checked = this.option.checked;
      this.inputElement.indeterminate = this.option.indeterminate;
    }
  }

  private refreshLabel(): void {
    if (!this.$element) return;

    const text = this.$element.find('.devinux-checkbox__text').get(0);
    if (text) {
      text.textContent = this.option.label;
    }
  }

  private refreshIndeterminate(): void {
    if (!this.$element) return;

    if (this.option.indeterminate) {
      this.$element.addClass('devinux-checkbox--indeterminate');
      this.inputElement?.setAttribute('aria-checked', 'mixed');
    } else {
      this.$element.removeClass('devinux-checkbox--indeterminate');
      this.inputElement?.setAttribute('aria-checked', this.option.checked ? 'true' : 'false');
    }

    if (this.inputElement) {
      this.inputElement.indeterminate = this.option.indeterminate;
    }
  }

  private refreshDisabled(): void {
    if (!this.$element) return;

    if (this.option.disabled) {
      this.$element.addClass('devinux-checkbox--disabled');
      this.inputElement?.setAttribute('disabled', 'disabled');
      this.inputElement?.setAttribute('aria-disabled', 'true');
    } else {
      this.$element.removeClass('devinux-checkbox--disabled');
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
      this.$element.addClass('devinux-checkbox--rtl');
      this.$element.find('.devinux-checkbox__label').addClass('devinux-checkbox__label--rtl');
      this.inputElement?.setAttribute('dir', 'rtl');
    } else {
      this.$element.removeClass('devinux-checkbox--rtl');
      this.$element.find('.devinux-checkbox__label').removeClass('devinux-checkbox__label--rtl');
      this.inputElement?.removeAttribute('dir');
    }
  }

  protected bindEvents(): void {
    this.inputElement = this.$element?.find('.devinux-checkbox__input').get(0) as HTMLInputElement | null;

    if (!this.inputElement) return;

    this.inputElement.addEventListener('click', (event: Event) => {
      const e = event as MouseEvent;

      if (this.option.disabled) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }

      this.trigger(devinuxEvents.click, { checked: this.inputElement!.checked, event: e });
      this.option.onClick?.(e);
    });

    this.$element?.on('change', (event: Event) => {
      if (!this.inputElement) return;

      this.option.checked = this.inputElement.checked;
      this.option.indeterminate = this.inputElement.indeterminate;
      this.refreshChecked();
      this.refreshIndeterminate();
      this.trigger(devinuxEvents.change, { checked: this.option.checked, indeterminate: this.option.indeterminate, event });
      this.option.onChange?.(event);
    });

    this.inputElement.addEventListener('focus', (event: Event) => {
      const e = event as FocusEvent;
      this.$element?.addClass('devinux-checkbox--focused');
      this.trigger(devinuxEvents.focus, { event: e });
      this.option.onFocus?.(e);
    });

    this.inputElement.addEventListener('blur', (event: Event) => {
      const e = event as FocusEvent;
      this.$element?.removeClass('devinux-checkbox--focused');
      this.trigger(devinuxEvents.blur, { event: e });
      this.option.onBlur?.(e);
    });

    this.$element?.on('keydown', (event: Event) => {
      const e = event as KeyboardEvent;

      if (!this.option.disabled && e.key === 'Enter') {
        e.preventDefault();
        this.toggle();
        this.trigger(devinuxEvents.click, { checked: this.option.checked, event: e });
        this.option.onClick?.(e as unknown as MouseEvent);
      }

      this.trigger(devinuxEvents.keydown, { event: e });
      this.option.onKeyDown?.(e);
    });
  }

  // Static factory methods
  public static create(option?: Partial<devinuxCheckBoxOption>): devinuxCheckBox {
    return new devinuxCheckBox(option);
  }

  public static checked(option?: Partial<devinuxCheckBoxOption>): devinuxCheckBox {
    return new devinuxCheckBox({ ...option, checked: true });
  }

  public static unchecked(option?: Partial<devinuxCheckBoxOption>): devinuxCheckBox {
    return new devinuxCheckBox({ ...option, checked: false });
  }

  public static disabled(option?: Partial<devinuxCheckBoxOption>): devinuxCheckBox {
    return new devinuxCheckBox({ ...option, disabled: true });
  }
}
