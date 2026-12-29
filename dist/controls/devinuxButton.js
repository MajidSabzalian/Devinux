// Devinux UI Toolkit - Button Component
import { devinux, d, devinuxEvents } from '../base/devinux.js';
export class devinuxButtonOption {
    variant = 'primary';
    size = 'md';
    type = 'button';
    label = '';
    icon = '';
    iconPosition = 'start';
    disabled = false;
    loading = false;
    fullWidth = false;
    href = '';
    target = '_self';
    rel = '';
    ariaLabel = '';
    rtl = false;
    dir = 'auto';
    className = '';
    style = {};
    onClick;
    onMouseDown;
    onFocus;
    onBlur;
    onKeyDown;
}
export class devinuxButton extends devinux {
    // Options
    option = new devinuxButtonOption();
    // Properties
    buttonElement = null;
    // Constructor
    constructor(option) {
        super('button');
        if (option) {
            Object.assign(this.option, option);
        }
    }
    // Setters & Getters
    setVariant(variant) {
        this.option.variant = variant;
        this.refreshVariant();
        return this;
    }
    getVariant() {
        return this.option.variant;
    }
    setSize(size) {
        this.option.size = size;
        this.refreshSize();
        return this;
    }
    getSize() {
        return this.option.size;
    }
    setType(type) {
        this.option.type = type;
        this.refreshType();
        return this;
    }
    getType() {
        return this.option.type;
    }
    setLabel(label) {
        this.option.label = label;
        this.refreshLabel();
        return this;
    }
    getLabel() {
        return this.option.label;
    }
    setIcon(icon, position) {
        this.option.icon = icon;
        if (position) {
            this.option.iconPosition = position;
        }
        this.refreshIcon();
        return this;
    }
    getIcon() {
        return this.option.icon;
    }
    setIconPosition(position) {
        this.option.iconPosition = position;
        this.refreshIcon();
        return this;
    }
    getIconPosition() {
        return this.option.iconPosition;
    }
    setDisabled(disabled) {
        this.option.disabled = disabled;
        this.refreshDisabled();
        return this;
    }
    getDisabled() {
        return this.option.disabled;
    }
    setLoading(loading) {
        this.option.loading = loading;
        this.refreshLoading();
        return this;
    }
    getLoading() {
        return this.option.loading;
    }
    setFullWidth(fullWidth) {
        this.option.fullWidth = fullWidth;
        this.refreshFullWidth();
        return this;
    }
    getFullWidth() {
        return this.option.fullWidth;
    }
    setHref(href, target, rel) {
        this.option.href = href;
        this.option.target = target || '_self';
        this.option.rel = rel || (target === '_blank' ? 'noopener noreferrer' : '');
        this.refreshHref();
        return this;
    }
    getHref() {
        return this.option.href;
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
    setOptions(options) {
        Object.assign(this.option, options);
        this.refresh();
        return this;
    }
    focus() {
        this.buttonElement?.focus();
        return this;
    }
    blur() {
        this.buttonElement?.blur();
        return this;
    }
    click() {
        this.buttonElement?.click();
        return this;
    }
    // Render
    render() {
        const rtl = this.option.rtl || this.option.dir === 'rtl';
        const hasIcon = !!this.option.icon;
        const isLink = !!this.option.href;
        const tag = isLink ? 'a' : 'button';
        const classes = [
            'devinux-button',
            `devinux-button--${this.option.variant}`,
            `devinux-button--${this.option.size}`,
            this.option.disabled ? 'devinux-button--disabled' : '',
            this.option.loading ? 'devinux-button--loading' : '',
            this.option.fullWidth ? 'devinux-button--fullwidth' : '',
            hasIcon ? 'devinux-button--has-icon' : '',
            rtl ? 'devinux-button--rtl' : '',
            this.option.className || ''
        ].filter(Boolean).join(' ');
        const attrs = [
            `id="${this.id}"`,
            `class="${classes}"`,
            `data-type="${this.classid}"`,
            rtl ? 'dir="rtl"' : '',
            isLink ? `href="${this.escapeHtml(this.option.href)}"` : `type="${this.option.type}"`,
            isLink && this.option.target ? `target="${this.option.target}"` : '',
            isLink && this.option.rel ? `rel="${this.escapeHtml(this.option.rel)}"` : '',
            isLink ? '' : (this.option.disabled ? 'disabled' : ''),
            this.option.disabled ? 'aria-disabled="true"' : '',
            this.option.loading ? 'aria-busy="true"' : '',
            this.option.loading ? 'aria-live="polite"' : '',
            (this.option.ariaLabel || (this.option.loading && this.option.label)
                ? `aria-label="${this.escapeHtml(this.option.ariaLabel || this.option.label)}"`
                : '')
        ].filter(Boolean).join(' ');
        const spinnerHtml = '<span class="devinux-button__spinner" aria-hidden="true"><i class="fa fa-spinner fa-spin"></i></span>';
        const iconHtml = hasIcon ? this.buildIconHtml() : '';
        const labelHtml = this.option.label
            ? `<span class="devinux-button__label">${this.escapeHtml(this.option.label)}</span>`
            : '';
        const content = this.option.iconPosition === 'end'
            ? `${labelHtml}${iconHtml}`
            : `${iconHtml}${labelHtml}`;
        const html = `<${tag} ${attrs}>${spinnerHtml}${content}</${tag}>`;
        const $el = d.fromHtml(html);
        this.$element = $el;
        this.applyStyles(this.$element.get(0) || null, this.option.style);
        this.initialize();
        return $el;
    }
    // Sample
    sample() {
        return new devinuxButton({
            label: 'Primary Button',
            icon: 'check',
            iconPosition: 'start'
        }).render();
    }
    // Private Methods
    buildIconHtml() {
        const position = this.option.iconPosition;
        return `<i class="fa fa-${this.escapeHtml(this.option.icon)} devinux-button__icon devinux-button__icon--${position}" aria-hidden="true"></i>`;
    }
    refresh() {
        if (!this.$element)
            return;
        this.refreshVariant();
        this.refreshSize();
        this.refreshType();
        this.refreshLabel();
        this.refreshIcon();
        this.refreshDisabled();
        this.refreshLoading();
        this.refreshFullWidth();
        this.refreshHref();
        this.refreshRtl();
    }
    refreshVariant() {
        if (!this.$element)
            return;
        const variants = ['primary', 'secondary', 'success', 'danger', 'warning', 'info', 'outline', 'ghost', 'link'];
        variants.forEach(variant => this.$element.removeClass(`devinux-button--${variant}`));
        this.$element.addClass(`devinux-button--${this.option.variant}`);
    }
    refreshSize() {
        if (!this.$element)
            return;
        const sizes = ['xs', 'sm', 'md', 'lg', 'xl'];
        sizes.forEach(size => this.$element.removeClass(`devinux-button--${size}`));
        this.$element.addClass(`devinux-button--${this.option.size}`);
    }
    refreshType() {
        if (!this.$element || !this.buttonElement || this.buttonElement.tagName === 'A')
            return;
        this.buttonElement.setAttribute('type', this.option.type);
    }
    refreshLabel() {
        if (!this.$element)
            return;
        const label = this.$element.find('.devinux-button__label').get(0);
        if (label) {
            label.textContent = this.option.label;
        }
    }
    refreshIcon() {
        if (!this.$element)
            return;
        this.$element.find('.devinux-button__icon').remove();
        if (!this.option.icon)
            return;
        const iconHtml = this.buildIconHtml();
        const label = this.$element.find('.devinux-button__label').get(0);
        if (label) {
            if (this.option.iconPosition === 'end') {
                label.insertAdjacentHTML('afterend', iconHtml);
            }
            else {
                label.insertAdjacentHTML('beforebegin', iconHtml);
            }
            return;
        }
        const root = this.$element.get(0);
        if (root) {
            root.insertAdjacentHTML(this.option.iconPosition === 'end' ? 'beforeend' : 'afterbegin', iconHtml);
        }
    }
    refreshDisabled() {
        if (!this.$element)
            return;
        if (this.option.disabled) {
            this.$element.addClass('devinux-button--disabled');
            if (this.buttonElement && this.buttonElement.tagName !== 'A') {
                this.buttonElement.setAttribute('disabled', 'disabled');
            }
            this.buttonElement?.setAttribute('aria-disabled', 'true');
        }
        else {
            this.$element.removeClass('devinux-button--disabled');
            if (this.buttonElement && this.buttonElement.tagName !== 'A') {
                this.buttonElement.removeAttribute('disabled');
            }
            this.buttonElement?.removeAttribute('aria-disabled');
        }
    }
    refreshLoading() {
        if (!this.$element)
            return;
        if (this.option.loading) {
            this.$element.addClass('devinux-button--loading');
            this.buttonElement?.setAttribute('aria-busy', 'true');
            this.buttonElement?.setAttribute('aria-live', 'polite');
        }
        else {
            this.$element.removeClass('devinux-button--loading');
            this.buttonElement?.removeAttribute('aria-busy');
            this.buttonElement?.removeAttribute('aria-live');
        }
    }
    refreshFullWidth() {
        if (!this.$element)
            return;
        if (this.option.fullWidth) {
            this.$element.addClass('devinux-button--fullwidth');
        }
        else {
            this.$element.removeClass('devinux-button--fullwidth');
        }
    }
    refreshHref() {
        if (!this.$element || !this.buttonElement)
            return;
        if (this.buttonElement.tagName !== 'A')
            return;
        if (this.option.href) {
            this.buttonElement.setAttribute('href', this.option.href);
            this.buttonElement.setAttribute('target', this.option.target);
            if (this.option.rel) {
                this.buttonElement.setAttribute('rel', this.option.rel);
            }
            else {
                this.buttonElement.removeAttribute('rel');
            }
        }
    }
    refreshRtl() {
        if (!this.$element)
            return;
        const rtl = this.option.rtl || this.option.dir === 'rtl';
        if (rtl) {
            this.$element.addClass('devinux-button--rtl');
            this.buttonElement?.setAttribute('dir', 'rtl');
        }
        else {
            this.$element.removeClass('devinux-button--rtl');
            this.buttonElement?.removeAttribute('dir');
        }
    }
    bindEvents() {
        this.buttonElement = this.$element?.get(0);
        if (!this.buttonElement)
            return;
        this.$element?.on('click', (event) => {
            const e = event;
            if (this.option.disabled || this.option.loading) {
                e.preventDefault();
                e.stopPropagation();
                return;
            }
            this.trigger(devinuxEvents.click, { event: e });
            this.option.onClick?.(e);
        });
        this.$element?.on('mousedown', (event) => {
            const e = event;
            if (this.option.disabled || this.option.loading)
                return;
            this.trigger(devinuxEvents.mousedown, { event: e });
            this.option.onMouseDown?.(e);
        });
        this.$element?.on('focus', (event) => {
            const e = event;
            this.$element?.addClass('devinux-button--focused');
            this.trigger(devinuxEvents.focus, { event: e });
            this.option.onFocus?.(e);
        });
        this.$element?.on('blur', (event) => {
            const e = event;
            this.$element?.removeClass('devinux-button--focused');
            this.trigger(devinuxEvents.blur, { event: e });
            this.option.onBlur?.(e);
        });
        this.$element?.on('keydown', (event) => {
            const e = event;
            this.trigger(devinuxEvents.keydown, { event: e });
            this.option.onKeyDown?.(e);
            if (this.option.disabled || this.option.loading)
                return;
            if (this.buttonElement?.tagName === 'A' && (e.key === 'Enter' || e.key === ' ')) {
                if (e.key === ' ') {
                    e.preventDefault();
                }
                this.buttonElement.click();
            }
        });
    }
    // Static factory methods
    static create(option) {
        return new devinuxButton(option);
    }
    static primary(option) {
        return new devinuxButton({ ...option, variant: 'primary' });
    }
    static secondary(option) {
        return new devinuxButton({ ...option, variant: 'secondary' });
    }
    static success(option) {
        return new devinuxButton({ ...option, variant: 'success' });
    }
    static danger(option) {
        return new devinuxButton({ ...option, variant: 'danger' });
    }
    static warning(option) {
        return new devinuxButton({ ...option, variant: 'warning' });
    }
    static info(option) {
        return new devinuxButton({ ...option, variant: 'info' });
    }
    static outline(option) {
        return new devinuxButton({ ...option, variant: 'outline' });
    }
    static ghost(option) {
        return new devinuxButton({ ...option, variant: 'ghost' });
    }
    static link(option) {
        return new devinuxButton({ ...option, variant: 'link' });
    }
}
//# sourceMappingURL=devinuxButton.js.map