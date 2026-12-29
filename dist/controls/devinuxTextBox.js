// Devinux UI Toolkit - TextBox Component
import { devinux, d, devinuxEvents } from '../base/devinux.js';
export class devinuxTextBoxOption {
    type = 'text';
    value = '';
    placeholder = '';
    disabled = false;
    readonly = false;
    maxLength = null;
    pattern = '';
    autofocus = false;
    required = false;
    rtl = false;
    dir = 'auto';
    className = '';
    style = {};
    onInput;
    onChange;
    onFocus;
    onBlur;
    onKeyDown;
    onKeyUp;
}
export class devinuxTextBox extends devinux {
    option = new devinuxTextBoxOption();
    inputElement = null;
    constructor(option) {
        super('textbox');
        if (option) {
            Object.assign(this.option, option);
        }
    }
    // Type
    setType(type) {
        this.option.type = type;
        this.refreshType();
        return this;
    }
    getType() {
        return this.option.type;
    }
    // Value
    setValue(value) {
        this.option.value = value;
        this.refreshValue();
        return this;
    }
    getValue() {
        return this.option.value;
    }
    // Placeholder
    setPlaceholder(value) {
        this.option.placeholder = value;
        this.refreshPlaceholder();
        return this;
    }
    getPlaceholder() {
        return this.option.placeholder;
    }
    // Disabled
    setDisabled(disabled) {
        this.option.disabled = disabled;
        this.refreshDisabled();
        return this;
    }
    getDisabled() {
        return this.option.disabled;
    }
    // Readonly
    setReadonly(readonly) {
        this.option.readonly = readonly;
        this.refreshReadonly();
        return this;
    }
    getReadonly() {
        return this.option.readonly;
    }
    // MaxLength
    setMaxLength(value) {
        this.option.maxLength = value;
        this.refreshMaxLength();
        return this;
    }
    getMaxLength() {
        return this.option.maxLength;
    }
    // Pattern
    setPattern(value) {
        this.option.pattern = value;
        this.refreshPattern();
        return this;
    }
    getPattern() {
        return this.option.pattern;
    }
    // Autofocus
    setAutofocus(value) {
        this.option.autofocus = value;
        this.refreshAutofocus();
        return this;
    }
    getAutofocus() {
        return this.option.autofocus;
    }
    // Required
    setRequired(value) {
        this.option.required = value;
        this.refreshRequired();
        return this;
    }
    getRequired() {
        return this.option.required;
    }
    // RTL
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
    focus() {
        this.inputElement?.focus();
        return this;
    }
    blur() {
        this.inputElement?.blur();
        return this;
    }
    select() {
        this.inputElement?.select();
        return this;
    }
    clear() {
        this.setValue('');
        return this;
    }
    setSelectionRange(start, end) {
        this.inputElement?.setSelectionRange(start, end);
        return this;
    }
    getSelectionStart() {
        return this.inputElement ? this.inputElement.selectionStart : null;
    }
    getSelectionEnd() {
        return this.inputElement ? this.inputElement.selectionEnd : null;
    }
    // Render
    render() {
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
    sample() {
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
    refreshType() {
        if (!this.$element)
            return;
        this.inputElement?.setAttribute('type', this.option.type);
        this.$element.removeClass('devinux-textbox--text devinux-textbox--email devinux-textbox--password devinux-textbox--number devinux-textbox--tel devinux-textbox--url devinux-textbox--search');
        this.$element.addClass(`devinux-textbox--${this.option.type}`);
    }
    refreshValue() {
        if (!this.$element)
            return;
        this.inputElement?.setAttribute('value', this.option.value);
        if (this.inputElement) {
            this.inputElement.value = this.option.value;
        }
    }
    refreshPlaceholder() {
        if (!this.$element)
            return;
        if (this.option.placeholder) {
            this.inputElement?.setAttribute('placeholder', this.option.placeholder);
        }
        else {
            this.inputElement?.removeAttribute('placeholder');
        }
    }
    refreshDisabled() {
        if (!this.$element)
            return;
        if (this.option.disabled) {
            this.$element.addClass('devinux-textbox--disabled');
            this.inputElement?.setAttribute('disabled', 'disabled');
            this.inputElement?.setAttribute('aria-disabled', 'true');
        }
        else {
            this.$element.removeClass('devinux-textbox--disabled');
            this.inputElement?.removeAttribute('disabled');
            this.inputElement?.removeAttribute('aria-disabled');
        }
    }
    refreshReadonly() {
        if (!this.$element)
            return;
        if (this.option.readonly) {
            this.$element.addClass('devinux-textbox--readonly');
            this.inputElement?.setAttribute('readonly', 'readonly');
            this.inputElement?.setAttribute('aria-readonly', 'true');
        }
        else {
            this.$element.removeClass('devinux-textbox--readonly');
            this.inputElement?.removeAttribute('readonly');
            this.inputElement?.removeAttribute('aria-readonly');
        }
    }
    refreshMaxLength() {
        if (!this.$element)
            return;
        if (this.option.maxLength !== null) {
            this.inputElement?.setAttribute('maxlength', String(this.option.maxLength));
        }
        else {
            this.inputElement?.removeAttribute('maxlength');
        }
    }
    refreshPattern() {
        if (!this.$element)
            return;
        if (this.option.pattern) {
            this.inputElement?.setAttribute('pattern', this.option.pattern);
        }
        else {
            this.inputElement?.removeAttribute('pattern');
        }
    }
    refreshAutofocus() {
        if (!this.$element)
            return;
        if (this.option.autofocus) {
            this.inputElement?.setAttribute('autofocus', 'autofocus');
        }
        else {
            this.inputElement?.removeAttribute('autofocus');
        }
    }
    refreshRequired() {
        if (!this.$element)
            return;
        if (this.option.required) {
            this.$element.addClass('devinux-textbox--required');
            this.inputElement?.setAttribute('required', 'required');
            this.inputElement?.setAttribute('aria-required', 'true');
        }
        else {
            this.$element.removeClass('devinux-textbox--required');
            this.inputElement?.removeAttribute('required');
            this.inputElement?.setAttribute('aria-required', 'false');
        }
    }
    refreshRtl() {
        if (!this.$element)
            return;
        const rtl = this.option.rtl || this.option.dir === 'rtl';
        if (rtl) {
            this.$element.addClass('devinux-textbox--rtl');
            this.inputElement?.setAttribute('dir', 'rtl');
        }
        else {
            this.$element.removeClass('devinux-textbox--rtl');
            this.inputElement?.removeAttribute('dir');
        }
    }
    bindEvents() {
        this.inputElement = this.$element?.get(0);
        if (!this.inputElement)
            return;
        const onInput = (e) => {
            this.option.value = this.inputElement.value;
            this.trigger(devinuxEvents.input, { value: this.option.value, event: e });
            this.option.onInput?.(e);
        };
        this.$element?.on('input', onInput);
        const onChange = (e) => {
            this.trigger(devinuxEvents.change, { value: this.option.value, event: e });
            this.option.onChange?.(e);
        };
        this.$element?.on('change', onChange);
        const onFocus = (e) => {
            this.$element?.addClass('devinux-textbox--focused');
            this.trigger(devinuxEvents.focus, { event: e });
            this.option.onFocus?.(e);
        };
        this.$element?.on('focus', onFocus);
        const onBlur = (e) => {
            this.$element?.removeClass('devinux-textbox--focused');
            this.trigger(devinuxEvents.blur, { event: e });
            this.option.onBlur?.(e);
        };
        this.$element?.on('blur', onBlur);
        const onKeyDown = (e) => {
            this.trigger(devinuxEvents.keydown, { event: e });
            this.option.onKeyDown?.(e);
        };
        this.$element?.on('keydown', onKeyDown);
        const onKeyUp = (e) => {
            this.trigger(devinuxEvents.keyup, { event: e });
            this.option.onKeyUp?.(e);
        };
        this.$element?.on('keyup', onKeyUp);
    }
    refresh() {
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
    static create(option) {
        return new devinuxTextBox(option);
    }
    static text(option) {
        return new devinuxTextBox({ ...new devinuxTextBoxOption(), ...option, type: 'text' });
    }
    static email(option) {
        return new devinuxTextBox({ ...new devinuxTextBoxOption(), ...option, type: 'email' });
    }
    static password(option) {
        return new devinuxTextBox({ ...new devinuxTextBoxOption(), ...option, type: 'password' });
    }
    static number(option) {
        return new devinuxTextBox({ ...new devinuxTextBoxOption(), ...option, type: 'number' });
    }
    static tel(option) {
        return new devinuxTextBox({ ...new devinuxTextBoxOption(), ...option, type: 'tel' });
    }
    static url(option) {
        return new devinuxTextBox({ ...new devinuxTextBoxOption(), ...option, type: 'url' });
    }
    static search(option) {
        return new devinuxTextBox({ ...new devinuxTextBoxOption(), ...option, type: 'search' });
    }
}
//# sourceMappingURL=devinuxTextBox.js.map