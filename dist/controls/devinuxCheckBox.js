// Devinux UI Toolkit - CheckBox Component
import { devinux, d, devinuxEvents } from '../base/devinux.js';
export class devinuxCheckBoxOption {
    checked = false;
    label = '';
    indeterminate = false;
    disabled = false;
    value = 'on';
    name = '';
    rtl = false;
    dir = 'auto';
    className = '';
    style = {};
    onClick;
    onChange;
    onFocus;
    onBlur;
    onKeyDown;
}
export class devinuxCheckBox extends devinux {
    // Options
    option = new devinuxCheckBoxOption();
    // Properties
    inputElement = null;
    // Constructor
    constructor(option) {
        super('checkbox');
        if (option) {
            Object.assign(this.option, option);
        }
    }
    // Setters & Getters
    setChecked(checked) {
        this.option.checked = checked;
        this.refreshChecked();
        return this;
    }
    getChecked() {
        return this.option.checked;
    }
    setLabel(value) {
        this.option.label = value;
        this.refreshLabel();
        return this;
    }
    getLabel() {
        return this.option.label;
    }
    setIndeterminate(indeterminate) {
        this.option.indeterminate = indeterminate;
        this.refreshIndeterminate();
        return this;
    }
    getIndeterminate() {
        return this.option.indeterminate;
    }
    setDisabled(disabled) {
        this.option.disabled = disabled;
        this.refreshDisabled();
        return this;
    }
    getDisabled() {
        return this.option.disabled;
    }
    setValue(value) {
        this.option.value = value;
        this.refreshValue();
        return this;
    }
    getValue() {
        return this.option.value;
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
    toggle() {
        this.setChecked(!this.option.checked);
        return this;
    }
    check() {
        this.setChecked(true);
        return this;
    }
    uncheck() {
        this.setChecked(false);
        return this;
    }
    focus() {
        this.inputElement?.focus();
        return this;
    }
    blur() {
        this.inputElement?.blur();
        return this;
    }
    refresh() {
        if (!this.$element)
            return;
        this.refreshChecked();
        this.refreshLabel();
        this.refreshIndeterminate();
        this.refreshDisabled();
        this.refreshValue();
        this.refreshName();
        this.refreshRtl();
    }
    // Render
    render() {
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
    sample() {
        return new devinuxCheckBox({
            label: 'I agree to the terms'
        }).render();
    }
    // Private Methods
    refreshChecked() {
        if (!this.$element)
            return;
        if (this.option.checked) {
            this.$element.addClass('devinux-checkbox--checked');
            this.inputElement?.setAttribute('checked', 'checked');
        }
        else {
            this.$element.removeClass('devinux-checkbox--checked');
            this.inputElement?.removeAttribute('checked');
        }
        this.inputElement?.setAttribute('aria-checked', this.option.checked ? 'true' : this.option.indeterminate ? 'mixed' : 'false');
        if (this.inputElement) {
            this.inputElement.checked = this.option.checked;
            this.inputElement.indeterminate = this.option.indeterminate;
        }
    }
    refreshLabel() {
        if (!this.$element)
            return;
        const text = this.$element.find('.devinux-checkbox__text').get(0);
        if (text) {
            text.textContent = this.option.label;
        }
    }
    refreshIndeterminate() {
        if (!this.$element)
            return;
        if (this.option.indeterminate) {
            this.$element.addClass('devinux-checkbox--indeterminate');
            this.inputElement?.setAttribute('aria-checked', 'mixed');
        }
        else {
            this.$element.removeClass('devinux-checkbox--indeterminate');
            this.inputElement?.setAttribute('aria-checked', this.option.checked ? 'true' : 'false');
        }
        if (this.inputElement) {
            this.inputElement.indeterminate = this.option.indeterminate;
        }
    }
    refreshDisabled() {
        if (!this.$element)
            return;
        if (this.option.disabled) {
            this.$element.addClass('devinux-checkbox--disabled');
            this.inputElement?.setAttribute('disabled', 'disabled');
            this.inputElement?.setAttribute('aria-disabled', 'true');
        }
        else {
            this.$element.removeClass('devinux-checkbox--disabled');
            this.inputElement?.removeAttribute('disabled');
            this.inputElement?.setAttribute('aria-disabled', 'false');
        }
    }
    refreshValue() {
        if (!this.$element)
            return;
        this.inputElement?.setAttribute('value', this.option.value);
    }
    refreshName() {
        if (!this.$element)
            return;
        if (this.option.name) {
            this.inputElement?.setAttribute('name', this.option.name);
        }
        else {
            this.inputElement?.removeAttribute('name');
        }
    }
    refreshRtl() {
        if (!this.$element)
            return;
        const rtl = this.option.rtl || this.option.dir === 'rtl';
        if (rtl) {
            this.$element.addClass('devinux-checkbox--rtl');
            this.$element.find('.devinux-checkbox__label').addClass('devinux-checkbox__label--rtl');
            this.inputElement?.setAttribute('dir', 'rtl');
        }
        else {
            this.$element.removeClass('devinux-checkbox--rtl');
            this.$element.find('.devinux-checkbox__label').removeClass('devinux-checkbox__label--rtl');
            this.inputElement?.removeAttribute('dir');
        }
    }
    bindEvents() {
        this.inputElement = this.$element?.find('.devinux-checkbox__input').get(0);
        if (!this.inputElement)
            return;
        this.inputElement.addEventListener('click', (event) => {
            const e = event;
            if (this.option.disabled) {
                e.preventDefault();
                e.stopPropagation();
                return;
            }
            this.trigger(devinuxEvents.click, { checked: this.inputElement.checked, event: e });
            this.option.onClick?.(e);
        });
        this.$element?.on('change', (event) => {
            if (!this.inputElement)
                return;
            this.option.checked = this.inputElement.checked;
            this.option.indeterminate = this.inputElement.indeterminate;
            this.refreshChecked();
            this.refreshIndeterminate();
            this.trigger(devinuxEvents.change, { checked: this.option.checked, indeterminate: this.option.indeterminate, event });
            this.option.onChange?.(event);
        });
        this.inputElement.addEventListener('focus', (event) => {
            const e = event;
            this.$element?.addClass('devinux-checkbox--focused');
            this.trigger(devinuxEvents.focus, { event: e });
            this.option.onFocus?.(e);
        });
        this.inputElement.addEventListener('blur', (event) => {
            const e = event;
            this.$element?.removeClass('devinux-checkbox--focused');
            this.trigger(devinuxEvents.blur, { event: e });
            this.option.onBlur?.(e);
        });
        this.$element?.on('keydown', (event) => {
            const e = event;
            if (!this.option.disabled && e.key === 'Enter') {
                e.preventDefault();
                this.toggle();
                this.trigger(devinuxEvents.click, { checked: this.option.checked, event: e });
                this.option.onClick?.(e);
            }
            this.trigger(devinuxEvents.keydown, { event: e });
            this.option.onKeyDown?.(e);
        });
    }
    // Static factory methods
    static create(option) {
        return new devinuxCheckBox(option);
    }
    static checked(option) {
        return new devinuxCheckBox({ ...option, checked: true });
    }
    static unchecked(option) {
        return new devinuxCheckBox({ ...option, checked: false });
    }
    static disabled(option) {
        return new devinuxCheckBox({ ...option, disabled: true });
    }
}
//# sourceMappingURL=devinuxCheckBox.js.map