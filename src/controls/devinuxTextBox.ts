// Devinux UI Toolkit - TextBox Component
import { devinux, d, devinuxEvents } from '../base/devinux.js';

export type TextBoxType = 'text' | 'email' | 'password' | 'number' | 'tel' | 'url' | 'search';

export class devinuxTextBoxOption {
  type: TextBoxType = 'text';
  value: string = '';
  placeholder: string = '';
  disabled: boolean = false;
  readonly: boolean = false;
  maxLength: number | null = null;
  pattern: string = '';
  autofocus: boolean = false;
  required: boolean = false;
  rtl: boolean = false;
  dir: 'ltr' | 'rtl' | 'auto' = 'auto';
  className: string = '';
  style: Record<string, string> = {};
  onInput?: (e: Event) => void;
  onChange?: (e: Event) => void;
  onFocus?: (e: FocusEvent) => void;
  onBlur?: (e: FocusEvent) => void;
  onKeyDown?: (e: KeyboardEvent) => void;
  onKeyUp?: (e: KeyboardEvent) => void;
}

export class devinuxTextBox extends devinux {
  public option: devinuxTextBoxOption = new devinuxTextBoxOption();
  private inputElement: HTMLInputElement | null = null;

  constructor(option?: Partial<devinuxTextBoxOption>) {
    super('textbox');
    if (option) {
      Object.assign(this.option, option);
    }
  }

  // Type
  public setType(type: TextBoxType): this {
    this.option.type = type;
    this.refreshType();
    return this;
  }

  public getType(): TextBoxType {
    return this.option.type;
  }

  // Value
  public setValue(value: string): this {
    this.option.value = value;
    this.refreshValue();
    return this;
  }

  public getValue(): string {
    return this.option.value;
  }

  // Placeholder
  public setPlaceholder(value: string): this {
    this.option.placeholder = value;
    this.refreshPlaceholder();
    return this;
  }

  public getPlaceholder(): string {
    return this.option.placeholder;
  }

  // Disabled
  public setDisabled(disabled: boolean): this {
    this.option.disabled = disabled;
    this.refreshDisabled();
    return this;
  }

  public getDisabled(): boolean {
    return this.option.disabled;
  }

  // Readonly
  public setReadonly(readonly: boolean): this {
    this.option.readonly = readonly;
    this.refreshReadonly();
    return this;
  }

  public getReadonly(): boolean {
    return this.option.readonly;
  }

  // MaxLength
  public setMaxLength(value: number | null): this {
    this.option.maxLength = value;
    this.refreshMaxLength();
    return this;
  }

  public getMaxLength(): number | null {
    return this.option.maxLength;
  }

  // Pattern
  public setPattern(value: string): this {
    this.option.pattern = value;
    this.refreshPattern();
    return this;
  }

  public getPattern(): string {
    return this.option.pattern;
  }

  // Autofocus
  public setAutofocus(value: boolean): this {
    this.option.autofocus = value;
    this.refreshAutofocus();
    return this;
  }

  public getAutofocus(): boolean {
    return this.option.autofocus;
  }

  // Required
  public setRequired(value: boolean): this {
    this.option.required = value;
    this.refreshRequired();
    return this;
  }

  public getRequired(): boolean {
    return this.option.required;
  }

  // RTL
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
  public focus(): this {
    this.inputElement?.focus();
    return this;
  }

  public blur(): this {
    this.inputElement?.blur();
    return this;
  }

  public select(): this {
    this.inputElement?.select();
    return this;
  }

  public clear(): this {
    this.setValue('');
    return this;
  }

  public setSelectionRange(start: number, end: number): this {
    this.inputElement?.setSelectionRange(start, end);
    return this;
  }

  public getSelectionStart(): number | null {
    return this.inputElement ? this.inputElement.selectionStart : null;
  }

  public getSelectionEnd(): number | null {
    return this.inputElement ? this.inputElement.selectionEnd : null;
  }

  // Render
  public render(): d {
    const rtl = this.option.rtl || this.option.dir === 'rtl';
    const type = this.option.type || 'text';
    const maxLengthAttr = this.option.maxLength !== null ? `maxlength="${this.option.maxLength}"` : '';
    const patternAttr = this.option.pattern ? `pattern="${this.escapeHtml(this.option.pattern)}"` : '';

    const classes = [
      'devinux-textbox',
      `devinux-textbox--${type}`,
      this.option.disabled ? 'devinux-textbox--disabled' : '',
      this.option.readonly ? 'devinux-textbox--readonly' : '',
      rtl ? 'devinux-textbox--rtl' : '',
      this.option.required ? 'devinux-textbox--required' : '',
      this.option.className || ''
    ].filter(Boolean).join(' ');

    const attrs = [
      `id="${this.id}"`,
      `class="${classes}"`,
      `data-type="${this.classid}"`,
      `type="${type}"`,
      `value="${this.escapeHtml(this.option.value)}"`,
      this.option.placeholder ? `placeholder="${this.escapeHtml(this.option.placeholder)}"` : '',
      maxLengthAttr,
      patternAttr,
      rtl ? 'dir="rtl"' : '',
      this.option.disabled ? 'disabled' : '',
      this.option.readonly ? 'readonly' : '',
      this.option.autofocus ? 'autofocus' : '',
      this.option.required ? 'required' : '',
      `aria-required="${this.option.required}"`,
      `aria-disabled="${this.option.disabled}"`,
      `aria-readonly="${this.option.readonly}"`
    ].filter(Boolean).join(' ');

    const html = `<input ${attrs} />`;

    const $el = d.fromHtml(html);
    this.$element = $el;
    this.applyStyles(this.$element.get(0) || null, this.option.style);
    this.initialize();
    return $el;
  }

  // Sample
  public sample(): d {
    return new devinuxTextBox({
      type: 'text',
      value: '',
      placeholder: 'Enter text...',
      disabled: false,
      readonly: false,
      maxLength: null,
      pattern: '',
      autofocus: false,
      required: false,
      rtl: false,
      dir: 'auto',
      className: '',
      style: {}
    }).render();
  }

  // Private Methods
  private refreshType(): void {
    if (!this.$element) return;
    this.inputElement?.setAttribute('type', this.option.type);
    this.$element.removeClass('devinux-textbox--text devinux-textbox--email devinux-textbox--password devinux-textbox--number devinux-textbox--tel devinux-textbox--url devinux-textbox--search');
    this.$element.addClass(`devinux-textbox--${this.option.type}`);
  }

  private refreshValue(): void {
    if (!this.$element) return;
    this.inputElement?.setAttribute('value', this.option.value);
    if (this.inputElement) {
      this.inputElement.value = this.option.value;
    }
  }

  private refreshPlaceholder(): void {
    if (!this.$element) return;
    if (this.option.placeholder) {
      this.inputElement?.setAttribute('placeholder', this.option.placeholder);
    } else {
      this.inputElement?.removeAttribute('placeholder');
    }
  }

  private refreshDisabled(): void {
    if (!this.$element) return;
    if (this.option.disabled) {
      this.$element.addClass('devinux-textbox--disabled');
      this.inputElement?.setAttribute('disabled', 'disabled');
      this.inputElement?.setAttribute('aria-disabled', 'true');
    } else {
      this.$element.removeClass('devinux-textbox--disabled');
      this.inputElement?.removeAttribute('disabled');
      this.inputElement?.removeAttribute('aria-disabled');
    }
  }

  private refreshReadonly(): void {
    if (!this.$element) return;
    if (this.option.readonly) {
      this.$element.addClass('devinux-textbox--readonly');
      this.inputElement?.setAttribute('readonly', 'readonly');
      this.inputElement?.setAttribute('aria-readonly', 'true');
    } else {
      this.$element.removeClass('devinux-textbox--readonly');
      this.inputElement?.removeAttribute('readonly');
      this.inputElement?.removeAttribute('aria-readonly');
    }
  }

  private refreshMaxLength(): void {
    if (!this.$element) return;
    if (this.option.maxLength !== null) {
      this.inputElement?.setAttribute('maxlength', String(this.option.maxLength));
    } else {
      this.inputElement?.removeAttribute('maxlength');
    }
  }

  private refreshPattern(): void {
    if (!this.$element) return;
    if (this.option.pattern) {
      this.inputElement?.setAttribute('pattern', this.option.pattern);
    } else {
      this.inputElement?.removeAttribute('pattern');
    }
  }

  private refreshAutofocus(): void {
    if (!this.$element) return;
    if (this.option.autofocus) {
      this.inputElement?.setAttribute('autofocus', 'autofocus');
    } else {
      this.inputElement?.removeAttribute('autofocus');
    }
  }

  private refreshRequired(): void {
    if (!this.$element) return;
    if (this.option.required) {
      this.$element.addClass('devinux-textbox--required');
      this.inputElement?.setAttribute('required', 'required');
      this.inputElement?.setAttribute('aria-required', 'true');
    } else {
      this.$element.removeClass('devinux-textbox--required');
      this.inputElement?.removeAttribute('required');
      this.inputElement?.setAttribute('aria-required', 'false');
    }
  }

  private refreshRtl(): void {
    if (!this.$element) return;
    const rtl = this.option.rtl || this.option.dir === 'rtl';
    if (rtl) {
      this.$element.addClass('devinux-textbox--rtl');
      this.inputElement?.setAttribute('dir', 'rtl');
    } else {
      this.$element.removeClass('devinux-textbox--rtl');
      this.inputElement?.removeAttribute('dir');
    }
  }

  protected bindEvents(): void {
    this.inputElement = this.$element?.get(0) as HTMLInputElement | null;
    if (!this.inputElement) return;

    const onInput = (e: Event) => {
      this.option.value = this.inputElement!.value;
      this.trigger(devinuxEvents.input, { value: this.option.value, event: e });
      this.option.onInput?.(e);
    };
    this.$element?.on('input', onInput as EventListener);

    const onChange = (e: Event) => {
      this.trigger(devinuxEvents.change, { value: this.option.value, event: e });
      this.option.onChange?.(e);
    };
    this.$element?.on('change', onChange as EventListener);

    const onFocus = (e: FocusEvent) => {
      this.$element?.addClass('devinux-textbox--focused');
      this.trigger(devinuxEvents.focus, { event: e });
      this.option.onFocus?.(e);
    };
    this.$element?.on('focus', onFocus as EventListener);

    const onBlur = (e: FocusEvent) => {
      this.$element?.removeClass('devinux-textbox--focused');
      this.trigger(devinuxEvents.blur, { event: e });
      this.option.onBlur?.(e);
    };
    this.$element?.on('blur', onBlur as EventListener);

    const onKeyDown = (e: KeyboardEvent) => {
      this.trigger(devinuxEvents.keydown, { event: e });
      this.option.onKeyDown?.(e);
    };
    this.$element?.on('keydown', onKeyDown as EventListener);

    const onKeyUp = (e: KeyboardEvent) => {
      this.trigger(devinuxEvents.keyup, { event: e });
      this.option.onKeyUp?.(e);
    };
    this.$element?.on('keyup', onKeyUp as EventListener);
  }

  public refresh(): void {
    if (this.$element) {
      this.refreshType();
      this.refreshValue();
      this.refreshPlaceholder();
      this.refreshDisabled();
      this.refreshReadonly();
      this.refreshMaxLength();
      this.refreshPattern();
      this.refreshAutofocus();
      this.refreshRequired();
      this.refreshRtl();
    }
  }

  // Static factory methods
  static create(option?: Partial<devinuxTextBoxOption>): devinuxTextBox {
    return new devinuxTextBox(option);
  }

  static text(option?: Partial<devinuxTextBoxOption>): devinuxTextBox {
    return new devinuxTextBox({ ...new devinuxTextBoxOption(), ...option, type: 'text' });
  }

  static email(option?: Partial<devinuxTextBoxOption>): devinuxTextBox {
    return new devinuxTextBox({ ...new devinuxTextBoxOption(), ...option, type: 'email' });
  }

  static password(option?: Partial<devinuxTextBoxOption>): devinuxTextBox {
    return new devinuxTextBox({ ...new devinuxTextBoxOption(), ...option, type: 'password' });
  }

  static number(option?: Partial<devinuxTextBoxOption>): devinuxTextBox {
    return new devinuxTextBox({ ...new devinuxTextBoxOption(), ...option, type: 'number' });
  }

  static tel(option?: Partial<devinuxTextBoxOption>): devinuxTextBox {
    return new devinuxTextBox({ ...new devinuxTextBoxOption(), ...option, type: 'tel' });
  }

  static url(option?: Partial<devinuxTextBoxOption>): devinuxTextBox {
    return new devinuxTextBox({ ...new devinuxTextBoxOption(), ...option, type: 'url' });
  }

  static search(option?: Partial<devinuxTextBoxOption>): devinuxTextBox {
    return new devinuxTextBox({ ...new devinuxTextBoxOption(), ...option, type: 'search' });
  }
}
