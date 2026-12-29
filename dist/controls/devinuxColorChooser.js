// Devinux UI Toolkit - ColorChooser Component
import { devinux, d } from '../base/devinux.js';
import { devinuxTabControl } from './devinuxTabControl.js';
export class devinuxColorChooserOption {
    value = '';
    size = 'medium';
    display = 'simple';
    nativePicker = true;
    disabled = false;
    readonly = false;
    rtl = false;
    dir = 'auto';
    className = '';
    style = {};
    ariaLabel = 'Color chooser';
    onChange;
    onOpen;
    onClose;
}
export class devinuxColorChooser extends devinux {
    option = new devinuxColorChooserOption();
    static sharedDropdown = null;
    static sharedOwner = null;
    static sharedOutsideHandler = null;
    static historyStorageKey = 'devinux:colorchooser:history';
    tabControl = null;
    dropdownElement = null;
    openState = false;
    repositionHandler = null;
    history = [];
    static paletteColors = [
        '#ff0000', '#ff8000', '#ffff00', '#80ff00', '#00ff00', '#00ff80', '#00ffff', '#0080ff',
        '#0000ff', '#8000ff', '#ff00ff', '#ff0080', '#800000', '#804000', '#808000', '#408000',
        '#008000', '#008040', '#008080', '#004080', '#000080', '#400080', '#800080', '#800040',
        '#000000', '#404040', '#808080', '#bfbfbf', '#ffffff', '#f4cccc', '#d9ead3', '#cfe2f3'
    ];
    colorState = { r: 13, g: 110, b: 253, a: 1, hue: 210 };
    constructor(option) {
        super('colorchooser');
        if (option)
            Object.assign(this.option, option);
        this.syncBuilderFromValue(this.option.value);
        this.history = this.loadHistory();
    }
    // Setters & Getters
    setValue(value) {
        this.option.value = value;
        this.syncBuilderFromValue(value);
        this.applyBuilderColor(this.getActiveDropdown(), false);
        this.syncTriggerUi();
        return this;
    }
    getValue() {
        return this.toRgba();
    }
    getHex() {
        return this.toHex();
    }
    getAlpha() {
        return this.colorState.a;
    }
    setAlpha(alpha) {
        this.colorState.a = Math.max(0, Math.min(1, Number.isFinite(alpha) ? alpha : 1));
        this.applyBuilderColor(this.getActiveDropdown(), false);
        this.syncTriggerUi();
        return this;
    }
    // Public Methods
    open() {
        this.openDropdown(this.getTrigger());
        return this;
    }
    close() {
        this.closeDropdown();
        return this;
    }
    toggle() {
        if (this.openState)
            this.closeDropdown();
        else
            this.openDropdown(this.getTrigger());
        return this;
    }
    isOpen() {
        return this.openState;
    }
    refresh() {
        this.syncBuilderFromValue(this.option.value);
        this.applyBuilderColor(this.getActiveDropdown(), false);
        this.syncTriggerUi();
    }
    destroy() {
        this.closeDropdown();
        if (this.repositionHandler) {
            window.removeEventListener('resize', this.repositionHandler);
            window.removeEventListener('scroll', this.repositionHandler, true);
            this.repositionHandler = null;
        }
        if (devinuxColorChooser.sharedOwner === this)
            devinuxColorChooser.sharedOwner = null;
        super.destroy();
    }
    // Render
    render() {
        const root = document.createElement('div');
        root.id = this.id;
        root.dataset.type = this.classid;
        root.className = [
            'devinux-colorchooser',
            `devinux-colorchooser--${this.option.size}`,
            this.option.rtl || this.option.dir === 'rtl' ? 'devinux-colorchooser--rtl' : '',
            this.option.disabled ? 'devinux-colorchooser--disabled' : '',
            this.option.readonly ? 'devinux-colorchooser--readonly' : '',
            this.option.className
        ].filter(Boolean).join(' ');
        if (this.option.rtl || this.option.dir === 'rtl')
            root.dir = 'rtl';
        else if (this.option.dir === 'ltr')
            root.dir = 'ltr';
        root.setAttribute('aria-label', this.option.ariaLabel);
        this.applyStyles(root, this.option.style);
        const trigger = document.createElement('button');
        trigger.type = 'button';
        trigger.className = 'devinux-colorchooser__trigger';
        trigger.setAttribute('aria-haspopup', 'dialog');
        trigger.setAttribute('aria-expanded', 'false');
        trigger.setAttribute('aria-label', this.option.ariaLabel);
        trigger.disabled = this.option.disabled;
        trigger.dataset.display = this.option.display;
        if (this.option.display === 'simple') {
            const swatch = document.createElement('span');
            swatch.className = 'devinux-colorchooser__trigger-swatch';
            trigger.appendChild(swatch);
        }
        root.appendChild(trigger);
        const nativeInput = document.createElement('input');
        nativeInput.type = 'color';
        nativeInput.className = 'devinux-colorchooser__native-input';
        nativeInput.disabled = this.option.disabled;
        nativeInput.setAttribute('aria-label', this.option.ariaLabel);
        root.appendChild(nativeInput);
        if (this.option.nativePicker) {
            trigger.addEventListener('click', event => {
                event.preventDefault();
                if (!this.option.disabled && !this.option.readonly)
                    nativeInput.click();
            });
            nativeInput.addEventListener('input', event => {
                this.applyNativeColor(nativeInput.value, event);
            });
        }
        else {
            trigger.addEventListener('click', () => this.toggleDropdown(trigger));
        }
        this.dropdownElement = this.createSharedDropdown();
        this.repositionHandler = () => { if (this.openState && this.element)
            this.positionDropdown(this.element); };
        window.addEventListener('resize', this.repositionHandler);
        window.addEventListener('scroll', this.repositionHandler, true);
        this.$element = new d(root);
        this.initialize();
        this.syncTriggerUi();
        return this.$element;
    }
    // Sample
    sample() {
        return new devinuxColorChooser({ display: 'simple', value: '#0d6efd', nativePicker: false }).render();
    }
    // Private Methods
    getActiveDropdown() {
        return this.openState && devinuxColorChooser.sharedOwner === this ? this.dropdownElement : null;
    }
    getTrigger() {
        return this.element?.querySelector('.devinux-colorchooser__trigger') || null;
    }
    syncTriggerUi() {
        const value = this.toRgba();
        const trigger = this.getTrigger();
        if (trigger) {
            if (this.option.display === 'full')
                trigger.style.backgroundColor = value;
            trigger.querySelector('.devinux-colorchooser__trigger-swatch')?.style.setProperty('background-color', value);
        }
        const nativeInput = this.element?.querySelector('.devinux-colorchooser__native-input');
        if (nativeInput)
            nativeInput.value = this.toNativeHex(value);
    }
    toRgba() {
        return `rgba(${this.colorState.r}, ${this.colorState.g}, ${this.colorState.b}, ${Number(this.colorState.a.toFixed(2))})`;
    }
    toHex() {
        return `#${[this.colorState.r, this.colorState.g, this.colorState.b].map(value => value.toString(16).padStart(2, '0')).join('')}`;
    }
    toNativeHex(value) {
        const text = String(value || '').trim();
        const hex = text.replace('#', '');
        if (/^[0-9a-f]{6}$/i.test(hex))
            return `#${hex}`;
        if (/^[0-9a-f]{3}$/i.test(hex))
            return `#${hex.split('').map(char => char + char).join('')}`;
        const match = text.match(/^rgba?\(\s*([\d.]+)[, ]+\s*([\d.]+)[, ]+\s*([\d.]+)/i);
        if (match) {
            return `#${[match[1], match[2], match[3]]
                .map(channel => Math.max(0, Math.min(255, Math.round(Number(channel) || 0))).toString(16).padStart(2, '0'))
                .join('')}`;
        }
        return '#000000';
    }
    applyNativeColor(hex, event) {
        this.option.value = hex;
        this.syncBuilderFromValue(hex);
        this.syncTriggerUi();
        this.recordHistory(hex);
        const meta = { value: hex, hex, alpha: 1, event };
        this.option.onChange?.(hex, meta);
        this.trigger('change', meta);
    }
    toggleDropdown(trigger) {
        if (this.openState)
            this.closeDropdown();
        else
            this.openDropdown(trigger);
    }
    createSharedDropdown() {
        if (devinuxColorChooser.sharedDropdown)
            return devinuxColorChooser.sharedDropdown;
        const dropdown = document.createElement('div');
        dropdown.className = 'devinux-colorchooser__dropdown';
        dropdown.hidden = true;
        dropdown.setAttribute('role', 'dialog');
        document.body.appendChild(dropdown);
        devinuxColorChooser.sharedDropdown = dropdown;
        devinuxColorChooser.sharedOutsideHandler = event => {
            const target = event.target;
            const owner = devinuxColorChooser.sharedOwner;
            if (owner && !owner.element?.contains(target) && !dropdown.contains(target))
                owner.closeDropdown();
        };
        document.addEventListener('mousedown', devinuxColorChooser.sharedOutsideHandler);
        return dropdown;
    }
    rebuildSharedDropdown() {
        const dropdown = this.dropdownElement;
        if (!dropdown)
            return;
        dropdown.innerHTML = '';
        this.tabControl = new devinuxTabControl({
            ariaLabel: this.option.ariaLabel,
            fill: true,
            size: 'md',
            rtl: this.option.rtl || this.option.dir === 'rtl',
            onChange: item => {
                if (item.id === 'builder') {
                    this.syncBuilderFromValue(this.option.value);
                    this.applyBuilderColor(dropdown, false);
                }
                if (item.id === 'history') {
                    this.history = this.loadHistory();
                    this.updateHistoryView();
                }
            },
            items: [
                { id: 'palette', label: 'Color Palette', icon: 'swatchbook', content: this.buildPaletteContent() },
                { id: 'builder', label: 'Color Builder', icon: 'palette', content: this.buildBuilderContent() },
                { id: 'history', label: 'History', icon: 'clock-rotate-left', content: '<div class="devinux-colorchooser__history-list" data-colorchooser-history><span class="devinux-colorchooser__history-empty">No colors selected yet.</span></div>' }
            ]
        });
        const tabs = this.tabControl.render().get(0);
        if (tabs) {
            dropdown.appendChild(tabs);
            this.bindPaletteEvents(tabs);
            this.bindBuilderEvents(tabs);
        }
        this.updateHistoryView();
        this.applyBuilderColor(dropdown, false);
    }
    openDropdown(trigger) {
        if (this.option.disabled || this.option.readonly || !this.dropdownElement || !this.element)
            return;
        if (devinuxColorChooser.sharedOwner && devinuxColorChooser.sharedOwner !== this) {
            devinuxColorChooser.sharedOwner.closeDropdown();
        }
        devinuxColorChooser.sharedOwner = this;
        this.rebuildSharedDropdown();
        this.openState = true;
        this.dropdownElement.hidden = false;
        this.positionDropdown(this.element);
        (trigger || this.getTrigger())?.setAttribute('aria-expanded', 'true');
        this.$element?.addClass('devinux-colorchooser--open');
        this.option.onOpen?.();
    }
    closeDropdown() {
        if (!this.openState)
            return;
        this.openState = false;
        if (this.dropdownElement)
            this.dropdownElement.hidden = true;
        this.getTrigger()?.setAttribute('aria-expanded', 'false');
        this.$element?.removeClass('devinux-colorchooser--open');
        if (this.tabControl) {
            this.tabControl.destroy();
            this.tabControl = null;
        }
        this.option.onClose?.();
        if (devinuxColorChooser.sharedOwner === this)
            devinuxColorChooser.sharedOwner = null;
    }
    positionDropdown(anchor) {
        const dropdown = this.dropdownElement;
        if (!dropdown)
            return;
        const rect = anchor.getBoundingClientRect();
        const margin = 8;
        const gap = 6;
        const width = Math.min(420, window.innerWidth - margin * 2);
        const height = dropdown.offsetHeight;
        const belowSpace = window.innerHeight - rect.bottom - gap - margin;
        const aboveSpace = rect.top - gap - margin;
        const below = belowSpace >= height || belowSpace >= aboveSpace;
        const availableHeight = Math.max(180, below ? belowSpace : aboveSpace);
        const left = Math.max(margin, Math.min(rect.left, window.innerWidth - width - margin));
        const top = below ? rect.bottom + gap : Math.max(margin, rect.top - Math.min(height, availableHeight) - gap);
        dropdown.style.width = `${width}px`;
        dropdown.style.maxHeight = `${availableHeight}px`;
        dropdown.style.left = `${left}px`;
        dropdown.style.top = `${Math.max(margin, top)}px`;
        dropdown.classList.toggle('devinux-colorchooser__dropdown--above', !below);
    }
    buildPaletteContent() {
        return `<div class="devinux-colorchooser__palette-grid" data-colorchooser-palette>${devinuxColorChooser.paletteColors.map(color => `<button type="button" class="devinux-colorchooser__palette-color" data-color-value="${color}" style="--chooser-color:${color}" aria-label="${color}"></button>`).join('')}</div>`;
    }
    bindPaletteEvents(root) {
        root.addEventListener('click', event => {
            const target = event.target;
            const historyColor = target.closest('[data-history-color]')?.dataset.historyColor;
            if (historyColor) {
                this.setBuilderColor(historyColor);
                return;
            }
            const color = target.closest('[data-color-value]')?.dataset.colorValue;
            if (color)
                this.setBuilderColor(color);
        });
    }
    recordHistory(color) {
        const value = color.trim();
        if (!value)
            return;
        this.history = [value, ...this.history.filter(item => item.toLowerCase() !== value.toLowerCase())].slice(0, 32);
        this.saveHistory();
        this.updateHistoryView();
    }
    loadHistory() {
        try {
            const stored = window.localStorage.getItem(devinuxColorChooser.historyStorageKey);
            if (!stored)
                return [];
            const parsed = JSON.parse(stored);
            if (!Array.isArray(parsed))
                return [];
            return parsed.filter((item) => typeof item === 'string').slice(0, 32);
        }
        catch {
            return [];
        }
    }
    saveHistory() {
        try {
            window.localStorage.setItem(devinuxColorChooser.historyStorageKey, JSON.stringify(this.history.slice(0, 32)));
        }
        catch {
            // Storage can be unavailable in private or restricted browsing contexts.
        }
    }
    updateHistoryView() {
        const container = this.dropdownElement?.querySelector('[data-colorchooser-history]');
        if (!container)
            return;
        if (!this.history.length) {
            container.innerHTML = '<span class="devinux-colorchooser__history-empty">No colors selected yet.</span>';
            return;
        }
        container.innerHTML = this.history.map(color => `<button type="button" class="devinux-colorchooser__history-item" data-history-color="${this.escapeHtml(color)}" aria-label="Use color ${this.escapeHtml(color)}" title="${this.escapeHtml(color)}" style="background:${this.escapeHtml(color)}"></button>`).join('');
    }
    buildBuilderContent() {
        return `<div class="devinux-colorchooser__builder" data-colorchooser-builder>
      <div class="devinux-colorchooser__builder-spectrum" data-builder-spectrum tabindex="0" aria-label="Color spectrum"><span data-builder-pointer></span></div>
      <label>Hue rotation <input data-builder-hue type="range" min="0" max="360" value="210"><output data-builder-hue-value>210°</output></label>
      <label>Alpha <input data-builder-alpha type="range" min="0" max="100" value="100"><output data-builder-alpha-value>100%</output></label>
      <div class="devinux-colorchooser__rgb-grid">
        <label>R<input data-builder-r type="number" min="0" max="255" value="13"></label>
        <label>G<input data-builder-g type="number" min="0" max="255" value="110"></label>
        <label>B<input data-builder-b type="number" min="0" max="255" value="253"></label>
      </div>
      <output class="devinux-colorchooser__builder-value" data-builder-value>rgba(13, 110, 253, 1)</output>
    </div>`;
    }
    bindBuilderEvents(root) {
        root.addEventListener('input', event => {
            const input = event.target;
            const name = input.dataset.builder;
            if (name)
                this.colorState[name] = Math.max(0, Math.min(255, Number(input.value) || 0));
            if (input.matches('[data-builder-alpha]'))
                this.colorState.a = (Number(input.value) || 0) / 100;
            if (input.matches('[data-builder-hue]')) {
                this.colorState.hue = Number(input.value) || 0;
                const hsv = this.getHsvFromState();
                const rgb = this.hsvToRgb(this.colorState.hue, hsv.s, hsv.v);
                this.colorState.r = rgb.r;
                this.colorState.g = rgb.g;
                this.colorState.b = rgb.b;
            }
            if (name || input.matches('[data-builder-alpha], [data-builder-hue]'))
                this.applyBuilderColor(this.dropdownElement);
        });
        let dragging = false;
        const moveSpectrum = (event) => {
            const spectrum = event.target.closest('[data-builder-spectrum]');
            if (!spectrum)
                return;
            const rect = spectrum.getBoundingClientRect();
            if (!rect.width || !rect.height)
                return;
            const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
            const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
            const rgb = this.hsvToRgb(this.colorState.hue, x, 1 - y);
            this.colorState.r = rgb.r;
            this.colorState.g = rgb.g;
            this.colorState.b = rgb.b;
            this.applyBuilderColor(this.dropdownElement);
        };
        root.addEventListener('pointerdown', event => {
            const spectrum = event.target.closest('[data-builder-spectrum]');
            if (spectrum) {
                dragging = true;
                spectrum.setPointerCapture(event.pointerId);
                moveSpectrum(event);
            }
        });
        root.addEventListener('pointermove', event => { if (dragging)
            moveSpectrum(event); });
        const stopDrag = (event) => {
            const spectrum = event.target.closest('[data-builder-spectrum]');
            if (spectrum?.hasPointerCapture(event.pointerId))
                spectrum.releasePointerCapture(event.pointerId);
            dragging = false;
        };
        root.addEventListener('pointerup', stopDrag);
        root.addEventListener('pointercancel', stopDrag);
    }
    setBuilderColor(value) {
        this.syncBuilderFromValue(value);
        this.applyBuilderColor(this.dropdownElement);
    }
    syncBuilderFromValue(value) {
        const input = String(value || '').trim();
        const hex = input.replace('#', '');
        if (/^[0-9a-f]{3,8}$/i.test(hex)) {
            const normalized = hex.length <= 4 ? hex.split('').map(char => char + char).join('') : hex;
            this.colorState.r = parseInt(normalized.slice(0, 2), 16);
            this.colorState.g = parseInt(normalized.slice(2, 4), 16);
            this.colorState.b = parseInt(normalized.slice(4, 6), 16);
            if (normalized.length >= 8)
                this.colorState.a = parseInt(normalized.slice(6, 8), 16) / 255;
            this.syncHueFromRgb();
            return;
        }
        const match = input.match(/^rgba?\(\s*([\d.]+)[, ]+\s*([\d.]+)[, ]+\s*([\d.]+)(?:[, /]+\s*([\d.]+)%?)?\s*\)$/i);
        if (match) {
            this.colorState.r = Math.max(0, Math.min(255, Number(match[1])));
            this.colorState.g = Math.max(0, Math.min(255, Number(match[2])));
            this.colorState.b = Math.max(0, Math.min(255, Number(match[3])));
            if (match[4] !== undefined) {
                const alpha = Number(match[4]);
                this.colorState.a = alpha > 1 ? alpha / 100 : alpha;
            }
            this.syncHueFromRgb();
        }
    }
    syncHueFromRgb() {
        const r = this.colorState.r / 255;
        const g = this.colorState.g / 255;
        const b = this.colorState.b / 255;
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        const delta = max - min;
        if (!delta) {
            this.colorState.hue = 0;
            return;
        }
        if (max === r)
            this.colorState.hue = 60 * (((g - b) / delta) % 6);
        else if (max === g)
            this.colorState.hue = 60 * ((b - r) / delta + 2);
        else
            this.colorState.hue = 60 * ((r - g) / delta + 4);
        if (this.colorState.hue < 0)
            this.colorState.hue += 360;
    }
    applyBuilderColor(root, emit = true) {
        const value = this.toRgba();
        this.option.value = value;
        this.syncTriggerUi();
        if (root) {
            const builder = root.querySelector('[data-colorchooser-builder]') || root.querySelector('[data-builder-spectrum]')?.closest('.devinux-colorchooser__builder');
            if (builder) {
                const output = builder.querySelector('[data-builder-value]');
                if (output)
                    output.textContent = value;
                const hue = builder.querySelector('[data-builder-hue]');
                if (hue)
                    hue.value = String(Math.round(this.colorState.hue));
                const hueValue = builder.querySelector('[data-builder-hue-value]');
                if (hueValue)
                    hueValue.value = `${Math.round(this.colorState.hue)}°`;
                const alpha = builder.querySelector('[data-builder-alpha]');
                if (alpha)
                    alpha.value = String(Math.round(this.colorState.a * 100));
                const alphaValue = builder.querySelector('[data-builder-alpha-value]');
                if (alphaValue)
                    alphaValue.value = `${Math.round(this.colorState.a * 100)}%`;
                ['r', 'g', 'b'].forEach(channel => {
                    const input = builder.querySelector(`[data-builder-${channel}]`);
                    if (input)
                        input.value = String(this.colorState[channel]);
                });
                const spectrum = builder.querySelector('[data-builder-spectrum]');
                spectrum?.style.setProperty('--builder-hue', `hsl(${this.colorState.hue} 100% 50%)`);
                const pointer = builder.querySelector('[data-builder-pointer]');
                if (spectrum && pointer) {
                    const hsv = this.getHsvFromState();
                    pointer.style.left = `${hsv.s * 100}%`;
                    pointer.style.top = `${(1 - hsv.v) * 100}%`;
                }
            }
        }
        if (emit) {
            const meta = { value, hex: this.toHex(), alpha: this.colorState.a };
            this.option.onChange?.(value, meta);
            this.trigger('change', meta);
            this.recordHistory(value);
        }
    }
    getHsvFromState() {
        const r = this.colorState.r / 255;
        const g = this.colorState.g / 255;
        const b = this.colorState.b / 255;
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        return { s: max === 0 ? 0 : (max - min) / max, v: max };
    }
    hsvToRgb(hue, saturation, value) {
        const c = value * saturation;
        const x = c * (1 - Math.abs((hue / 60) % 2 - 1));
        const m = value - c;
        const rgb = hue < 60 ? [c, x, 0] : hue < 120 ? [x, c, 0] : hue < 180 ? [0, c, x] : hue < 240 ? [0, x, c] : hue < 300 ? [x, 0, c] : [c, 0, x];
        return { r: Math.round((rgb[0] + m) * 255), g: Math.round((rgb[1] + m) * 255), b: Math.round((rgb[2] + m) * 255) };
    }
}
//# sourceMappingURL=devinuxColorChooser.js.map