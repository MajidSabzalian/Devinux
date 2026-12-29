// Devinux UI Toolkit - CheckBoxList Component
import { devinux, d, devinuxEvents } from '../base/devinux.js';

export interface CheckBoxListItem {
  label: string;
  value: string;
  checked?: boolean;
  disabled?: boolean;
}

export class devinuxCheckBoxListOption {
  public items: CheckBoxListItem[] = [];
  public selectedValues: string[] = [];
  public disabled: boolean = false;
  public inline: boolean = false;
  public rtl: boolean = false;
  public dir: 'ltr' | 'rtl' | 'auto' = 'auto';
  public className: string = '';
  public style: Record<string, string> = {};
  public onChange?: (values: string[]) => void;
  public onItemClick?: (value: string, checked: boolean, e: MouseEvent) => void;
  public onItemChange?: (value: string, checked: boolean, e: Event) => void;
}

export class devinuxCheckBoxList extends devinux {
  // Options
  public option: devinuxCheckBoxListOption = new devinuxCheckBoxListOption();

  // Properties
  private containerElement: HTMLElement | null = null;
  private checkboxes: Map<string, HTMLInputElement> = new Map();

  // Constructor
  public constructor(option?: Partial<devinuxCheckBoxListOption>) {
    super('checkboxlist');

    if (option) {
      Object.assign(this.option, option);
    }

    this.collectCheckedValues();
  }

  // Setters & Getters
  public setItems(items: CheckBoxListItem[]): this {
    this.option.items = items;
    this.syncSelectedValues();
    this.renderItems();
    return this;
  }

  public getItems(): CheckBoxListItem[] {
    return this.option.items;
  }

  public setSelectedValues(values: string[]): this {
    this.option.selectedValues = [...values];
    this.syncItemsChecked();
    this.syncCheckboxes();
    this.trigger(devinuxEvents.change, { values: this.getSelectedValues() });
    this.option.onChange?.(this.getSelectedValues());
    return this;
  }

  public getSelectedValues(): string[] {
    return [...this.option.selectedValues];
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
  public addItem(item: CheckBoxListItem): this {
    this.option.items.push(item);

    if (item.checked && !this.option.selectedValues.includes(item.value)) {
      this.option.selectedValues.push(item.value);
    }

    item.checked = this.option.selectedValues.includes(item.value);
    this.renderItems();
    return this;
  }

  public removeItem(value: string): this {
    this.option.items = this.option.items.filter(item => item.value !== value);
    this.option.selectedValues = this.option.selectedValues.filter(itemValue => itemValue !== value);
    this.renderItems();
    this.trigger(devinuxEvents.change, { values: this.getSelectedValues() });
    this.option.onChange?.(this.getSelectedValues());
    return this;
  }

  public clearSelection(): this {
    this.option.selectedValues = [];
    this.syncItemsChecked();
    this.syncCheckboxes();
    this.trigger(devinuxEvents.change, { values: this.getSelectedValues() });
    this.option.onChange?.(this.getSelectedValues());
    return this;
  }

  public selectValue(value: string): this {
    if (!this.option.selectedValues.includes(value)) {
      this.option.selectedValues.push(value);
      this.setItemChecked(value, true);
    }

    this.syncCheckboxes();
    this.trigger(devinuxEvents.change, { values: this.getSelectedValues() });
    this.option.onChange?.(this.getSelectedValues());
    return this;
  }

  public deselectValue(value: string): this {
    this.option.selectedValues = this.option.selectedValues.filter(itemValue => itemValue !== value);
    this.setItemChecked(value, false);
    this.syncCheckboxes();
    this.trigger(devinuxEvents.change, { values: this.getSelectedValues() });
    this.option.onChange?.(this.getSelectedValues());
    return this;
  }

  public isSelected(value: string): boolean {
    return this.option.selectedValues.includes(value);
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
    this.refreshRtl();
    this.syncItemsChecked();
    this.syncCheckboxes();
  }

  // Render
  public render(): d {
    const rtl = this.option.rtl || this.option.dir === 'rtl';
    const inline = this.option.inline;
    const disabled = this.option.disabled;

    const classes = [
      'devinux-checkboxlist',
      inline ? 'devinux-checkboxlist--inline' : '',
      disabled ? 'devinux-checkboxlist--disabled' : '',
      rtl ? 'devinux-checkboxlist--rtl' : '',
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
    this.checkboxes.clear();
    this.initializeCheckboxes();
    this.initialize();
    return $el;
  }

  // Sample
  public sample(): d {
    return new devinuxCheckBoxList({
      items: [
        { label: 'Option A', value: 'a', checked: true },
        { label: 'Option B', value: 'b' },
        { label: 'Option C', value: 'c', disabled: true }
      ]
    }).render();
  }

  // Private Methods
  private collectCheckedValues(): void {
    this.option.items.forEach(item => {
      if (item.checked && !this.option.selectedValues.includes(item.value)) {
        this.option.selectedValues.push(item.value);
      }
    });

    this.syncItemsChecked();
  }

  private syncSelectedValues(): void {
    this.option.selectedValues = this.option.items
      .filter(item => item.checked)
      .map(item => item.value);
    this.syncItemsChecked();
  }

  private syncItemsChecked(): void {
    this.option.items.forEach(item => {
      item.checked = this.option.selectedValues.includes(item.value);
    });
  }

  private syncCheckboxes(): void {
    this.checkboxes.forEach((input, value) => {
      input.checked = this.option.selectedValues.includes(value);
    });
  }

  private setItemChecked(value: string, checked: boolean): void {
    const item = this.option.items.find(item => item.value === value);
    if (item) {
      item.checked = checked;
    }
  }

  private buildItemsHtml(): string {
    const rtl = this.option.rtl || this.option.dir === 'rtl';

    return this.option.items.map((item, index) => {
      const itemId = `${this.id}-item-${index}`;
      const checked = this.option.selectedValues.includes(item.value);
      const itemDisabled = item.disabled ?? this.option.disabled;

      const wrapperClasses = [
        'devinux-checkboxlist__item',
        checked ? 'devinux-checkboxlist__item--checked' : '',
        itemDisabled ? 'devinux-checkboxlist__item--disabled' : '',
        rtl ? 'devinux-checkboxlist__item--rtl' : ''
      ].filter(Boolean).join(' ');

      const inputClasses = [
        'devinux-checkboxlist__input',
        checked ? 'devinux-checkboxlist__input--checked' : '',
        itemDisabled ? 'devinux-checkboxlist__input--disabled' : ''
      ].filter(Boolean).join(' ');

      const labelClasses = [
        'devinux-checkboxlist__label',
        rtl ? 'devinux-checkboxlist__label--rtl' : ''
      ].filter(Boolean).join(' ');

      const inputAttrs = [
        'type="checkbox"',
        `id="${itemId}"`,
        `class="${inputClasses}"`,
        `value="${this.escapeHtml(item.value)}"`,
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
            <span class="devinux-checkboxlist__box" aria-hidden="true"></span>
            <span class="devinux-checkboxlist__text">${this.escapeHtml(item.label)}</span>
          </label>
        </div>
      `;
    }).join('');
  }

  private renderItems(): void {
    if (!this.$element) return;

    this.$element.html(this.buildItemsHtml());
    this.checkboxes.clear();
    this.initializeCheckboxes();
    this.refreshDisabled();
  }

  private initializeCheckboxes(): void {
    if (!this.$element) return;

    this.$element.find('.devinux-checkboxlist__input').each((index: number, input: HTMLElement) => {
      const element = input as HTMLInputElement;
      this.checkboxes.set(element.getAttribute('data-value') || '', element);
    });

    this.syncCheckboxes();
    this.bindItemEvents();
  }

  private bindItemEvents(): void {
    if (!this.$element) return;

    this.$element.find('.devinux-checkboxlist__input').each((index: number, input: HTMLElement) => {
      const element = input as HTMLInputElement;

      element.addEventListener('click', (event: Event) => {
        const e = event as MouseEvent;

        if (element.disabled || this.option.disabled) {
          e.preventDefault();
          e.stopPropagation();
          return;
        }

        const value = element.getAttribute('data-value') || '';
        this.trigger(devinuxEvents.click, { value, checked: element.checked, event: e });
        this.option.onItemClick?.(value, element.checked, e);
      });

      element.addEventListener('change', (event: Event) => {
        const value = element.getAttribute('data-value') || '';

        if (element.checked) {
          if (!this.option.selectedValues.includes(value)) {
            this.option.selectedValues.push(value);
          }
        } else {
          this.option.selectedValues = this.option.selectedValues.filter(itemValue => itemValue !== value);
        }

        this.setItemChecked(value, element.checked);
        this.updateItemClasses(element, element.checked);
        this.trigger(devinuxEvents.change, { value, checked: element.checked, values: this.getSelectedValues(), event });
        this.option.onItemChange?.(value, element.checked, event);
        this.option.onChange?.(this.getSelectedValues());
      });
    });
  }

  private updateItemClasses(input: HTMLInputElement, checked: boolean): void {
    const wrapper = input.closest('.devinux-checkboxlist__item');
    wrapper?.classList.toggle('devinux-checkboxlist__item--checked', checked);
    input.classList.toggle('devinux-checkboxlist__input--checked', checked);
    input.setAttribute('aria-checked', String(checked));
  }

  private refreshDisabled(): void {
    if (!this.$element) return;

    if (this.option.disabled) {
      this.$element.addClass('devinux-checkboxlist--disabled');
      this.$element.attr('aria-disabled', 'true');
    } else {
      this.$element.removeClass('devinux-checkboxlist--disabled');
      this.$element.attr('aria-disabled', 'false');
    }

    this.checkboxes.forEach((input, value) => {
      const item = this.option.items.find(item => item.value === value);
      const itemDisabled = item?.disabled ?? this.option.disabled;
      const wrapper = input.closest('.devinux-checkboxlist__item');

      if (itemDisabled) {
        input.setAttribute('disabled', 'disabled');
        input.setAttribute('aria-disabled', 'true');
      } else {
        input.removeAttribute('disabled');
        input.setAttribute('aria-disabled', 'false');
      }

      wrapper?.classList.toggle('devinux-checkboxlist__item--disabled', itemDisabled);
    });
  }

  private refreshInline(): void {
    if (!this.$element) return;

    if (this.option.inline) {
      this.$element.addClass('devinux-checkboxlist--inline');
    } else {
      this.$element.removeClass('devinux-checkboxlist--inline');
    }
  }

  private refreshRtl(): void {
    if (!this.$element) return;

    const rtl = this.option.rtl || this.option.dir === 'rtl';
    if (rtl) {
      this.$element.addClass('devinux-checkboxlist--rtl');
      this.$element.find('.devinux-checkboxlist__label').addClass('devinux-checkboxlist__label--rtl');
    } else {
      this.$element.removeClass('devinux-checkboxlist--rtl');
      this.$element.find('.devinux-checkboxlist__label').removeClass('devinux-checkboxlist__label--rtl');
    }
  }

  // Static factory methods
  public static create(option?: Partial<devinuxCheckBoxListOption>): devinuxCheckBoxList {
    return new devinuxCheckBoxList(option);
  }

  public static inline(option?: Partial<devinuxCheckBoxListOption>): devinuxCheckBoxList {
    return new devinuxCheckBoxList({ ...option, inline: true });
  }

  public static disabled(option?: Partial<devinuxCheckBoxListOption>): devinuxCheckBoxList {
    return new devinuxCheckBoxList({ ...option, disabled: true });
  }
}
