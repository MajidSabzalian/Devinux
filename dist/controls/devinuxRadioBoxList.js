// Devinux UI Toolkit - RadioBoxList Component
import { devinux, d, devinuxEvents } from '../base/devinux.js';
export class devinuxRadioBoxListOption {
    items = [];
    selectedValue = '';
    disabled = false;
    inline = false;
    name = '';
    rtl = false;
    dir = 'auto';
    className = '';
    style = {};
    onChange;
    onItemClick;
    onItemChange;
}
export class devinuxRadioBoxList extends devinux {
    // Options
    option = new devinuxRadioBoxListOption();
    // Properties
    containerElement = null;
    radios = new Map();
    // Constructor
    constructor(option) {
        super('radioboxlist');
        if (option) {
            Object.assign(this.option, option);
        }
    }
    // Setters & Getters
    setItems(items) {
        this.option.items = items;
        this.renderItems();
        return this;
    }
    getItems() {
        return this.option.items;
    }
    setSelectedValue(value) {
        this.option.selectedValue = value;
        this.syncRadios();
        this.trigger(devinuxEvents.change, { value: this.option.selectedValue });
        this.option.onChange?.(this.option.selectedValue);
        return this;
    }
    getSelectedValue() {
        return this.option.selectedValue;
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
    setName(value) {
        this.option.name = value;
        this.refreshName();
        return this;
    }
    getName() {
        return this.option.name;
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
        this.renderItems();
        return this;
    }
    removeItem(value) {
        this.option.items = this.option.items.filter(item => item.value !== value);
        if (this.option.selectedValue === value) {
            this.option.selectedValue = '';
        }
        this.renderItems();
        this.trigger(devinuxEvents.change, { value: this.option.selectedValue });
        this.option.onChange?.(this.option.selectedValue);
        return this;
    }
    clearSelection() {
        this.option.selectedValue = '';
        this.syncRadios();
        this.trigger(devinuxEvents.change, { value: this.option.selectedValue });
        this.option.onChange?.(this.option.selectedValue);
        return this;
    }
    selectValue(value) {
        this.setSelectedValue(value);
        return this;
    }
    isSelected(value) {
        return this.option.selectedValue === value;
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
        this.refreshName();
        this.refreshRtl();
        this.syncRadios();
    }
    // Render
    render() {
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
    sample() {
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
    syncRadios() {
        this.radios.forEach((input, value) => {
            const checked = this.option.selectedValue === value;
            input.checked = checked;
            this.updateItemClasses(input, checked);
        });
    }
    buildItemsHtml() {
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
    renderItems() {
        if (!this.$element)
            return;
        this.$element.html(this.buildItemsHtml());
        this.radios.clear();
        this.initializeRadios();
        this.refreshDisabled();
    }
    initializeRadios() {
        if (!this.$element)
            return;
        this.$element.find('.devinux-radioboxlist__input').each((index, input) => {
            const element = input;
            this.radios.set(element.getAttribute('data-value') || '', element);
        });
        this.syncRadios();
        this.bindItemEvents();
    }
    bindItemEvents() {
        if (!this.$element)
            return;
        this.$element.find('.devinux-radioboxlist__input').each((index, input) => {
            const element = input;
            element.addEventListener('click', (event) => {
                const e = event;
                if (element.disabled || this.option.disabled) {
                    e.preventDefault();
                    e.stopPropagation();
                    return;
                }
                const value = element.getAttribute('data-value') || '';
                this.trigger(devinuxEvents.click, { value, checked: true, event: e });
                this.option.onItemClick?.(value, e);
            });
            element.addEventListener('change', (event) => {
                const value = element.getAttribute('data-value') || '';
                this.option.selectedValue = value;
                this.syncRadios();
                this.trigger(devinuxEvents.change, { value, checked: true, event });
                this.option.onItemChange?.(value, event);
                this.option.onChange?.(this.option.selectedValue);
            });
        });
    }
    updateItemClasses(input, checked) {
        const wrapper = input.closest('.devinux-radioboxlist__item');
        wrapper?.classList.toggle('devinux-radioboxlist__item--checked', checked);
        input.classList.toggle('devinux-radioboxlist__input--checked', checked);
        input.setAttribute('aria-checked', String(checked));
    }
    refreshDisabled() {
        if (!this.$element)
            return;
        if (this.option.disabled) {
            this.$element.addClass('devinux-radioboxlist--disabled');
            this.$element.attr('aria-disabled', 'true');
        }
        else {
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
            }
            else {
                input.removeAttribute('disabled');
                input.setAttribute('aria-disabled', 'false');
            }
            wrapper?.classList.toggle('devinux-radioboxlist__item--disabled', itemDisabled);
        });
    }
    refreshInline() {
        if (!this.$element)
            return;
        if (this.option.inline) {
            this.$element.addClass('devinux-radioboxlist--inline');
        }
        else {
            this.$element.removeClass('devinux-radioboxlist--inline');
        }
    }
    refreshName() {
        if (!this.$element)
            return;
        this.radios.forEach(input => {
            if (this.option.name) {
                input.setAttribute('name', this.option.name);
            }
            else {
                input.removeAttribute('name');
            }
        });
    }
    refreshRtl() {
        if (!this.$element)
            return;
        const rtl = this.option.rtl || this.option.dir === 'rtl';
        if (rtl) {
            this.$element.addClass('devinux-radioboxlist--rtl');
            this.$element.find('.devinux-radioboxlist__label').addClass('devinux-radioboxlist__label--rtl');
        }
        else {
            this.$element.removeClass('devinux-radioboxlist--rtl');
            this.$element.find('.devinux-radioboxlist__label').removeClass('devinux-radioboxlist__label--rtl');
        }
    }
    // Static factory methods
    static create(option) {
        return new devinuxRadioBoxList(option);
    }
    static inline(option) {
        return new devinuxRadioBoxList({ ...option, inline: true });
    }
    static disabled(option) {
        return new devinuxRadioBoxList({ ...option, disabled: true });
    }
}
//# sourceMappingURL=devinuxRadioBoxList.js.map