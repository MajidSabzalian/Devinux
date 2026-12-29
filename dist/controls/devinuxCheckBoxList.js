// Devinux UI Toolkit - CheckBoxList Component
import { devinux, d, devinuxEvents } from '../base/devinux.js';
export class devinuxCheckBoxListOption {
    items = [];
    selectedValues = [];
    disabled = false;
    inline = false;
    rtl = false;
    dir = 'auto';
    className = '';
    style = {};
    onChange;
    onItemClick;
    onItemChange;
}
export class devinuxCheckBoxList extends devinux {
    // Options
    option = new devinuxCheckBoxListOption();
    // Properties
    containerElement = null;
    checkboxes = new Map();
    // Constructor
    constructor(option) {
        super('checkboxlist');
        if (option) {
            Object.assign(this.option, option);
        }
        this.collectCheckedValues();
    }
    // Setters & Getters
    setItems(items) {
        this.option.items = items;
        this.syncSelectedValues();
        this.renderItems();
        return this;
    }
    getItems() {
        return this.option.items;
    }
    setSelectedValues(values) {
        this.option.selectedValues = [...values];
        this.syncItemsChecked();
        this.syncCheckboxes();
        this.trigger(devinuxEvents.change, { values: this.getSelectedValues() });
        this.option.onChange?.(this.getSelectedValues());
        return this;
    }
    getSelectedValues() {
        return [...this.option.selectedValues];
    }
    setDisabled(disabled) {
        this.option.disabled = disabled;
        this.refreshDisabled();
        return this;
    }
    getDisabled() {
        return this.option.disabled;
    }
    setInline(inline) {
        this.option.inline = inline;
        this.refreshInline();
        return this;
    }
    getInline() {
        return this.option.inline;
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
    addItem(item) {
        this.option.items.push(item);
        if (item.checked && !this.option.selectedValues.includes(item.value)) {
            this.option.selectedValues.push(item.value);
        }
        item.checked = this.option.selectedValues.includes(item.value);
        this.renderItems();
        return this;
    }
    removeItem(value) {
        this.option.items = this.option.items.filter(item => item.value !== value);
        this.option.selectedValues = this.option.selectedValues.filter(itemValue => itemValue !== value);
        this.renderItems();
        this.trigger(devinuxEvents.change, { values: this.getSelectedValues() });
        this.option.onChange?.(this.getSelectedValues());
        return this;
    }
    clearSelection() {
        this.option.selectedValues = [];
        this.syncItemsChecked();
        this.syncCheckboxes();
        this.trigger(devinuxEvents.change, { values: this.getSelectedValues() });
        this.option.onChange?.(this.getSelectedValues());
        return this;
    }
    selectValue(value) {
        if (!this.option.selectedValues.includes(value)) {
            this.option.selectedValues.push(value);
            this.setItemChecked(value, true);
        }
        this.syncCheckboxes();
        this.trigger(devinuxEvents.change, { values: this.getSelectedValues() });
        this.option.onChange?.(this.getSelectedValues());
        return this;
    }
    deselectValue(value) {
        this.option.selectedValues = this.option.selectedValues.filter(itemValue => itemValue !== value);
        this.setItemChecked(value, false);
        this.syncCheckboxes();
        this.trigger(devinuxEvents.change, { values: this.getSelectedValues() });
        this.option.onChange?.(this.getSelectedValues());
        return this;
    }
    isSelected(value) {
        return this.option.selectedValues.includes(value);
    }
    focus() {
        const first = this.containerElement?.querySelector('input');
        first?.focus();
        return this;
    }
    blur() {
        const active = document.activeElement;
        if (active && this.containerElement?.contains(active)) {
            active.blur();
        }
        return this;
    }
    refresh() {
        if (!this.$element)
            return;
        this.refreshDisabled();
        this.refreshInline();
        this.refreshRtl();
        this.syncItemsChecked();
        this.syncCheckboxes();
    }
    // Render
    render() {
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
    sample() {
        return new devinuxCheckBoxList({
            items: [
                { label: 'Option A', value: 'a', checked: true },
                { label: 'Option B', value: 'b' },
                { label: 'Option C', value: 'c', disabled: true }
            ]
        }).render();
    }
    // Private Methods
    collectCheckedValues() {
        this.option.items.forEach(item => {
            if (item.checked && !this.option.selectedValues.includes(item.value)) {
                this.option.selectedValues.push(item.value);
            }
        });
        this.syncItemsChecked();
    }
    syncSelectedValues() {
        this.option.selectedValues = this.option.items
            .filter(item => item.checked)
            .map(item => item.value);
        this.syncItemsChecked();
    }
    syncItemsChecked() {
        this.option.items.forEach(item => {
            item.checked = this.option.selectedValues.includes(item.value);
        });
    }
    syncCheckboxes() {
        this.checkboxes.forEach((input, value) => {
            input.checked = this.option.selectedValues.includes(value);
        });
    }
    setItemChecked(value, checked) {
        const item = this.option.items.find(item => item.value === value);
        if (item) {
            item.checked = checked;
        }
    }
    buildItemsHtml() {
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
    renderItems() {
        if (!this.$element)
            return;
        this.$element.html(this.buildItemsHtml());
        this.checkboxes.clear();
        this.initializeCheckboxes();
        this.refreshDisabled();
    }
    initializeCheckboxes() {
        if (!this.$element)
            return;
        this.$element.find('.devinux-checkboxlist__input').each((index, input) => {
            const element = input;
            this.checkboxes.set(element.getAttribute('data-value') || '', element);
        });
        this.syncCheckboxes();
        this.bindItemEvents();
    }
    bindItemEvents() {
        if (!this.$element)
            return;
        this.$element.find('.devinux-checkboxlist__input').each((index, input) => {
            const element = input;
            element.addEventListener('click', (event) => {
                const e = event;
                if (element.disabled || this.option.disabled) {
                    e.preventDefault();
                    e.stopPropagation();
                    return;
                }
                const value = element.getAttribute('data-value') || '';
                this.trigger(devinuxEvents.click, { value, checked: element.checked, event: e });
                this.option.onItemClick?.(value, element.checked, e);
            });
            element.addEventListener('change', (event) => {
                const value = element.getAttribute('data-value') || '';
                if (element.checked) {
                    if (!this.option.selectedValues.includes(value)) {
                        this.option.selectedValues.push(value);
                    }
                }
                else {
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
    updateItemClasses(input, checked) {
        const wrapper = input.closest('.devinux-checkboxlist__item');
        wrapper?.classList.toggle('devinux-checkboxlist__item--checked', checked);
        input.classList.toggle('devinux-checkboxlist__input--checked', checked);
        input.setAttribute('aria-checked', String(checked));
    }
    refreshDisabled() {
        if (!this.$element)
            return;
        if (this.option.disabled) {
            this.$element.addClass('devinux-checkboxlist--disabled');
            this.$element.attr('aria-disabled', 'true');
        }
        else {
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
            }
            else {
                input.removeAttribute('disabled');
                input.setAttribute('aria-disabled', 'false');
            }
            wrapper?.classList.toggle('devinux-checkboxlist__item--disabled', itemDisabled);
        });
    }
    refreshInline() {
        if (!this.$element)
            return;
        if (this.option.inline) {
            this.$element.addClass('devinux-checkboxlist--inline');
        }
        else {
            this.$element.removeClass('devinux-checkboxlist--inline');
        }
    }
    refreshRtl() {
        if (!this.$element)
            return;
        const rtl = this.option.rtl || this.option.dir === 'rtl';
        if (rtl) {
            this.$element.addClass('devinux-checkboxlist--rtl');
            this.$element.find('.devinux-checkboxlist__label').addClass('devinux-checkboxlist__label--rtl');
        }
        else {
            this.$element.removeClass('devinux-checkboxlist--rtl');
            this.$element.find('.devinux-checkboxlist__label').removeClass('devinux-checkboxlist__label--rtl');
        }
    }
    // Static factory methods
    static create(option) {
        return new devinuxCheckBoxList(option);
    }
    static inline(option) {
        return new devinuxCheckBoxList({ ...option, inline: true });
    }
    static disabled(option) {
        return new devinuxCheckBoxList({ ...option, disabled: true });
    }
}
//# sourceMappingURL=devinuxCheckBoxList.js.map