// Devinux UI Toolkit - RadioBoxList Component
import { devinux, d, devinuxEvents } from '../base/devinux.js';

export interface RadioBoxListItem {
  label: string;
  value: string;
  disabled?: boolean;
}

export class devinuxRadioBoxListOption {
  public items: RadioBoxListItem[] = [];
  public selectedValue: string = '';
  public disabled: boolean = false;
  public inline: boolean = false;
  public name: string = '';
  public rtl: boolean = false;
  public dir: 'ltr' | 'rtl' | 'auto' = 'auto';
  public className: string = '';
  public style: Record<string, string> = {};
  public onChange?: (value: string) => void;
  public onItemClick?: (value: string, e: MouseEvent) => void;
  public onItemChange?: (value: string, e: Event) => void;
}

export class devinuxRadioBoxList extends devinux {
  // Options
  public option: devinuxRadioBoxListOption = new devinuxRadioBoxListOption();

  // Properties
  private containerElement: HTMLElement | null = null;
  private radios: Map<string, HTMLInputElement> = new Map();

  // Constructor
  public constructor(option?: Partial<devinuxRadioBoxListOption>) {
    super('radioboxlist');

    if (option) {
      Object.assign(this.option, option);
    }
  }

  // Setters & Getters
  public setItems(items: RadioBoxListItem[]): this {
    this.option.items = items;
    this.renderItems();
    return this;
  }

  public getItems(): RadioBoxListItem[] {
    return this.option.items;
  }

  public setSelectedValue(value: string): this {
    this.option.selectedValue = value;
    this.syncRadios();
    this.trigger(devinuxEvents.change, { value: this.option.selectedValue });
    this.option.onChange?.(this.option.selectedValue);
    return this;
  }

  public getSelectedValue(): string {
    return this.option.selectedValue;
  }

  public setDisabled(disabled: boolean): this {
    this.option.disabled = disabled;
    this.refreshDisabled();
    return this;
  }

  public getDisabled(): boolean {
    return this.option.disabled;
  }

  public setInline(inline: boolean): this {
    this.option.inline = inline;
    this.refreshInline();
    return this;
  }

  public getInline(): boolean {
    return this.option.inline;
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
  public addItem(item: RadioBoxListItem): this {
    this.option.items.push(item);
    this.renderItems();
    return this;
  }

  public removeItem(value: string): this {
    this.option.items = this.option.items.filter(item => item.value !== value);

    if (this.option.selectedValue === value) {
      this.option.selectedValue = '';
    }

    this.renderItems();
    this.trigger(devinuxEvents.change, { value: this.option.selectedValue });
    this.option.onChange?.(this.option.selectedValue);
    return this;
  }

  public clearSelection(): this {
    this.option.selectedValue = '';
    this.syncRadios();
    this.trigger(devinuxEvents.change, { value: this.option.selectedValue });
    this.option.onChange?.(this.option.selectedValue);
    return this;
  }

  public selectValue(value: string): this {
    this.setSelectedValue(value);
    return this;
  }

  public isSelected(value: string): boolean {
    return this.option.selectedValue === value;
  }

  public focus(): this {
    const first = this.containerElement?.querySelector('input');
    first?.focus();
    return this;
  }

  public blur(): this {
    const active = document.activeElement as HTMLElement | null;
    if (active && this.containerElement?.contains(active)) {
      active.blur();
    }
    return this;
  }

  public refresh(): void {
    if (!this.$element) return;

    this.refreshDisabled();
    this.refreshInline();
    this.refreshName();
    this.refreshRtl();
    this.syncRadios();
  }

  // Render
  public render(): d {
    const rtl = this.option.rtl || this.option.dir === 'rtl';
    const inline = this.option.inline;
    const disabled = this.option.disabled;

    const classes = [
      'devinux-radioboxlist',
      inline ? 'devinux-radioboxlist--inline' : '',
      disabled ? 'devinux-radioboxlist--disabled' : '',
      rtl ? 'devinux-radioboxlist--rtl' : '',
      this.option.className || ''
    ].filter(Boolean).join(' ');

    const attrs = [
      `id="${this.id}"`,
      `class="${classes}"`,
      `data-type="${this.classid}"`,
      rtl ? 'dir="rtl"' : '',
      disabled ? 'aria-disabled="true"' : ''
    ].filter(Boolean).join(' ');

    const html = `<div ${attrs}>${this.buildItemsHtml()}</div>`;

    const $el = d.fromHtml(html);
    this.$element = $el;
    this.containerElement = this.$element.get(0) || null;
    this.applyStyles(this.containerElement, this.option.style);
    this.radios.clear();
    this.initializeRadios();
    this.initialize();
    return $el;
  }

  // Sample
  public sample(): d {
    return new devinuxRadioBoxList({
      items: [
        { label: 'Option A', value: 'a' },
        { label: 'Option B', value: 'b' },
        { label: 'Option C', value: 'c', disabled: true }
      ],
      selectedValue: 'a'
    }).render();
  }

  // Private Methods
  private syncRadios(): void {
    this.radios.forEach((input, value) => {
      const checked = this.option.selectedValue === value;
      input.checked = checked;
      this.updateItemClasses(input, checked);
    });
  }

  private buildItemsHtml(): string {
    const rtl = this.option.rtl || this.option.dir === 'rtl';

    return this.option.items.map((item, index) => {
      const itemId = `${this.id}-item-${index}`;
      const checked = this.option.selectedValue === item.value;
      const itemDisabled = item.disabled ?? this.option.disabled;

      const wrapperClasses = [
        'devinux-radioboxlist__item',
        checked ? 'devinux-radioboxlist__item--checked' : '',
        itemDisabled ? 'devinux-radioboxlist__item--disabled' : '',
        rtl ? 'devinux-radioboxlist__item--rtl' : ''
      ].filter(Boolean).join(' ');

      const inputClasses = [
        'devinux-radioboxlist__input',
        checked ? 'devinux-radioboxlist__input--checked' : '',
        itemDisabled ? 'devinux-radioboxlist__input--disabled' : ''
      ].filter(Boolean).join(' ');

      const labelClasses = [
        'devinux-radioboxlist__label',
        rtl ? 'devinux-radioboxlist__label--rtl' : ''
      ].filter(Boolean).join(' ');

      const inputAttrs = [
        'type="radio"',
        `id="${itemId}"`,
        `class="${inputClasses}"`,
        `value="${this.escapeHtml(item.value)}"`,
        this.option.name ? `name="${this.escapeHtml(this.option.name)}"` : '',
        checked ? 'checked' : '',
        itemDisabled ? 'disabled' : '',
        `data-value="${this.escapeHtml(item.value)}"`,
        `aria-checked="${checked}"`,
        `aria-disabled="${itemDisabled}"`
      ].filter(Boolean).join(' ');

      const labelAttrs = [
        `for="${itemId}"`,
        `class="${labelClasses}"`
      ].filter(Boolean).join(' ');

      return `
        <div class="${wrapperClasses}">
          <input ${inputAttrs} />
          <label ${labelAttrs}>
            <span class="devinux-radioboxlist__circle" aria-hidden="true"></span>
            <span class="devinux-radioboxlist__text">${this.escapeHtml(item.label)}</span>
          </label>
        </div>
      `;
    }).join('');
  }

  private renderItems(): void {
    if (!this.$element) return;

    this.$element.html(this.buildItemsHtml());
    this.radios.clear();
    this.initializeRadios();
    this.refreshDisabled();
  }

  private initializeRadios(): void {
    if (!this.$element) return;

    this.$element.find('.devinux-radioboxlist__input').each((index: number, input: HTMLElement) => {
      const element = input as HTMLInputElement;
      this.radios.set(element.getAttribute('data-value') || '', element);
    });

    this.syncRadios();
    this.bindItemEvents();
  }

  private bindItemEvents(): void {
    if (!this.$element) return;

    this.$element.find('.devinux-radioboxlist__input').each((index: number, input: HTMLElement) => {
      const element = input as HTMLInputElement;

      element.addEventListener('click', (event: Event) => {
        const e = event as MouseEvent;

        if (element.disabled || this.option.disabled) {
          e.preventDefault();
          e.stopPropagation();
          return;
        }

        const value = element.getAttribute('data-value') || '';
        this.trigger(devinuxEvents.click, { value, checked: true, event: e });
        this.option.onItemClick?.(value, e);
      });

      element.addEventListener('change', (event: Event) => {
        const value = element.getAttribute('data-value') || '';

        this.option.selectedValue = value;
        this.syncRadios();
        this.trigger(devinuxEvents.change, { value, checked: true, event });
        this.option.onItemChange?.(value, event);
        this.option.onChange?.(this.option.selectedValue);
      });
    });
  }

  private updateItemClasses(input: HTMLInputElement, checked: boolean): void {
    const wrapper = input.closest('.devinux-radioboxlist__item');
    wrapper?.classList.toggle('devinux-radioboxlist__item--checked', checked);
    input.classList.toggle('devinux-radioboxlist__input--checked', checked);
    input.setAttribute('aria-checked', String(checked));
  }

  private refreshDisabled(): void {
    if (!this.$element) return;

    if (this.option.disabled) {
      this.$element.addClass('devinux-radioboxlist--disabled');
      this.$element.attr('aria-disabled', 'true');
    } else {
      this.$element.removeClass('devinux-radioboxlist--disabled');
      this.$element.attr('aria-disabled', 'false');
    }

    this.radios.forEach((input, value) => {
      const item = this.option.items.find(item => item.value === value);
      const itemDisabled = item?.disabled ?? this.option.disabled;
      const wrapper = input.closest('.devinux-radioboxlist__item');

      if (itemDisabled) {
        input.setAttribute('disabled', 'disabled');
        input.setAttribute('aria-disabled', 'true');
      } else {
        input.removeAttribute('disabled');
        input.setAttribute('aria-disabled', 'false');
      }

      wrapper?.classList.toggle('devinux-radioboxlist__item--disabled', itemDisabled);
    });
  }

  private refreshInline(): void {
    if (!this.$element) return;

    if (this.option.inline) {
      this.$element.addClass('devinux-radioboxlist--inline');
    } else {
      this.$element.removeClass('devinux-radioboxlist--inline');
    }
  }

  private refreshName(): void {
    if (!this.$element) return;

    this.radios.forEach(input => {
      if (this.option.name) {
        input.setAttribute('name', this.option.name);
      } else {
        input.removeAttribute('name');
      }
    });
  }

  private refreshRtl(): void {
    if (!this.$element) return;

    const rtl = this.option.rtl || this.option.dir === 'rtl';
    if (rtl) {
      this.$element.addClass('devinux-radioboxlist--rtl');
      this.$element.find('.devinux-radioboxlist__label').addClass('devinux-radioboxlist__label--rtl');
    } else {
      this.$element.removeClass('devinux-radioboxlist--rtl');
      this.$element.find('.devinux-radioboxlist__label').removeClass('devinux-radioboxlist__label--rtl');
    }
  }

  // Static factory methods
  public static create(option?: Partial<devinuxRadioBoxListOption>): devinuxRadioBoxList {
    return new devinuxRadioBoxList(option);
  }

  public static inline(option?: Partial<devinuxRadioBoxListOption>): devinuxRadioBoxList {
    return new devinuxRadioBoxList({ ...option, inline: true });
  }

  public static disabled(option?: Partial<devinuxRadioBoxListOption>): devinuxRadioBoxList {
    return new devinuxRadioBoxList({ ...option, disabled: true });
  }
}
