// Devinux UI Toolkit - RadioBox Component
import { devinux, d, devinuxEvents } from '../base/devinux.js';
export class devinuxRadioBoxOption {
    checked = false;
    label = '';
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
export class devinuxRadioBox extends devinux {
    // Options
    option = new devinuxRadioBoxOption();
    // Properties
    inputElement = null;
    groupSyncHandler = null;
    // Constructor
    constructor(option) {
        super('radiobox');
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
        this.refreshDisabled();
        this.refreshValue();
        this.refreshName();
        this.refreshRtl();
    }
    destroy() {
        if (this.groupSyncHandler) {
            document.removeEventListener('change', this.groupSyncHandler);
            this.groupSyncHandler = null;
        }
        super.destroy();
    }
    // Render
    render() {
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
    sample() {
        return new devinuxRadioBox({
            label: 'Option A',
            value: 'a'
        }).render();
    }
    // Private Methods
    refreshChecked() {
        if (!this.$element)
            return;
        if (this.option.checked) {
            this.$element.addClass('devinux-radiobox--checked');
            this.inputElement?.setAttribute('checked', 'checked');
        }
        else {
            this.$element.removeClass('devinux-radiobox--checked');
            this.inputElement?.removeAttribute('checked');
        }
        if (this.inputElement) {
            this.inputElement.checked = this.option.checked;
        }
        this.inputElement?.setAttribute('aria-checked', String(this.option.checked));
    }
    refreshLabel() {
        if (!this.$element)
            return;
        const text = this.$element.find('.devinux-radiobox__text').get(0);
        if (text) {
            text.textContent = this.option.label;
        }
    }
    refreshDisabled() {
        if (!this.$element)
            return;
        if (this.option.disabled) {
            this.$element.addClass('devinux-radiobox--disabled');
            this.inputElement?.setAttribute('disabled', 'disabled');
            this.inputElement?.setAttribute('aria-disabled', 'true');
        }
        else {
            this.$element.removeClass('devinux-radiobox--disabled');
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
            this.$element.addClass('devinux-radiobox--rtl');
            this.$element.find('.devinux-radiobox__label').addClass('devinux-radiobox__label--rtl');
            this.inputElement?.setAttribute('dir', 'rtl');
        }
        else {
            this.$element.removeClass('devinux-radiobox--rtl');
            this.$element.find('.devinux-radiobox__label').removeClass('devinux-radiobox__label--rtl');
            this.inputElement?.removeAttribute('dir');
        }
    }
    bindEvents() {
        this.inputElement = this.$element?.find('.devinux-radiobox__input').get(0);
        if (!this.inputElement)
            return;
        this.inputElement.addEventListener('click', (event) => {
            const e = event;
            if (this.option.disabled) {
                e.preventDefault();
                e.stopPropagation();
                return;
            }
            this.trigger(devinuxEvents.click, { checked: this.inputElement.checked, value: this.option.value, event: e });
            this.option.onClick?.(e);
        });
        this.$element?.on('change', (event) => {
            if (!this.inputElement)
                return;
            this.option.checked = this.inputElement.checked;
            this.refreshChecked();
            this.trigger(devinuxEvents.change, { checked: this.option.checked, value: this.option.value, event });
            this.option.onChange?.(event);
        });
        this.inputElement.addEventListener('focus', (event) => {
            const e = event;
            this.$element?.addClass('devinux-radiobox--focused');
            this.trigger(devinuxEvents.focus, { event: e });
            this.option.onFocus?.(e);
        });
        this.inputElement.addEventListener('blur', (event) => {
            const e = event;
            this.$element?.removeClass('devinux-radiobox--focused');
            this.trigger(devinuxEvents.blur, { event: e });
            this.option.onBlur?.(e);
        });
        this.$element?.on('keydown', (event) => {
            const e = event;
            if (!this.option.disabled && e.key === 'Enter') {
                e.preventDefault();
                this.check();
                this.trigger(devinuxEvents.click, { checked: true, value: this.option.value, event: e });
                this.option.onClick?.(e);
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
    bindGroupSync() {
        if (this.groupSyncHandler)
            return;
        this.groupSyncHandler = (event) => {
            const target = event.target;
            if (!target || target === this.inputElement)
                return;
            if (!this.option.name || target.name !== this.option.name)
                return;
            if (!this.inputElement)
                return;
            this.option.checked = this.inputElement.checked;
            this.refreshChecked();
        };
        document.addEventListener('change', this.groupSyncHandler);
    }
    // Static factory methods
    static create(option) {
        return new devinuxRadioBox(option);
    }
    static checked(option) {
        return new devinuxRadioBox({ ...option, checked: true });
    }
    static unchecked(option) {
        return new devinuxRadioBox({ ...option, checked: false });
    }
    static disabled(option) {
        return new devinuxRadioBox({ ...option, disabled: true });
    }
}
//# sourceMappingURL=devinuxRadioBox.js.map