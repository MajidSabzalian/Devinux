// Devinux UI Toolkit - PropertyInfo / Property Editor Component
import { devinux, d } from '../base/devinux.js';
export class devinuxPropertyInfoOption {
    // Property editor data
    object = {};
    enums = {};
    editors = {};
    mapper;
    onChange;
    groupNested = true;
    expandable = true;
    nestedPadding = '8px';
    resizable = true;
    minKeyWidth = 20;
    maxKeyWidth = 70;
    // Appearance
    size = 'md';
    title = '';
    ariaLabel = 'Property editor';
    rtl = false;
    dir = 'auto';
    className = '';
    style = {};
}
export class devinuxPropertyInfo extends devinux {
    option = new devinuxPropertyInfoOption();
    objectValue = {};
    keyWidthPercent = 34;
    constructor(option) {
        super('propertyinfo');
        if (option)
            Object.assign(this.option, option);
        this.objectValue = this.option.object || {};
    }
    // Setters & Getters
    setObject(object) {
        this.option.object = object;
        this.objectValue = object;
        this.refresh();
        return this;
    }
    getObject() {
        return this.objectValue;
    }
    setValue(path, value) {
        this.writePath(path, value);
        this.refresh();
        return this;
    }
    getValue(path) {
        return this.readPath(path);
    }
    // Public Methods
    refresh() {
        const root = this.element;
        if (!root)
            return;
        root.innerHTML = '';
        this.renderEditorGrid(root);
    }
    // Render
    render() {
        const root = document.createElement('section');
        root.id = this.id;
        root.dataset.type = this.classid;
        root.className = [
            'devinux-propertyinfo',
            `devinux-propertyinfo--${this.option.size}`,
            this.option.rtl || this.option.dir === 'rtl' ? 'devinux-propertyinfo--rtl' : '',
            this.option.className
        ].filter(Boolean).join(' ');
        if (this.option.rtl || this.option.dir === 'rtl')
            root.dir = 'rtl';
        else if (this.option.dir === 'ltr')
            root.dir = 'ltr';
        root.setAttribute('aria-label', this.option.ariaLabel);
        this.applyStyles(root, this.option.style);
        this.element = root;
        this.$element = new d(root);
        this.setElements([root]);
        this.renderEditorGrid(root);
        return this.$element;
    }
    // Sample
    sample() {
        return new devinuxPropertyInfo({
            title: 'Application settings',
            object: {
                appName: 'Devinux Dashboard',
                port: 5500,
                debug: false,
                theme: 'dark',
                accentColor: '#0d6efd',
                layout: { rtl: true, density: 'compact' }
            },
            enums: {
                theme: ['light', 'dark', 'system'],
                'layout.density': ['compact', 'comfortable']
            },
            onChange: path => console.log('changed', path)
        }).render();
    }
    // Private Methods
    renderEditorGrid(root) {
        if (this.option.title) {
            const title = document.createElement('h3');
            title.className = 'devinux-propertyinfo__title';
            title.textContent = this.option.title;
            root.appendChild(title);
        }
        const frame = document.createElement('div');
        frame.className = 'devinux-propertyinfo__table-frame';
        frame.style.setProperty('--property-key-width', `${this.keyWidthPercent}%`);
        frame.style.setProperty('--property-nested-padding', this.option.nestedPadding);
        const table = document.createElement('table');
        table.className = 'devinux-propertyinfo__table';
        const body = document.createElement('tbody');
        table.appendChild(body);
        this.renderEntries(table, body, this.objectValue, '', 0);
        frame.appendChild(table);
        if (this.option.resizable) {
            const handle = document.createElement('button');
            handle.type = 'button';
            handle.className = 'devinux-propertyinfo__resize-handle';
            handle.setAttribute('aria-label', 'Resize property columns');
            handle.title = 'Resize columns';
            frame.appendChild(handle);
            this.bindResize(handle, frame);
        }
        root.appendChild(frame);
    }
    bindResize(handle, frame) {
        const isRtl = this.option.rtl || this.option.dir === 'rtl';
        const move = (event) => {
            const rect = frame.getBoundingClientRect();
            if (!rect.width)
                return;
            const offset = isRtl ? rect.right - event.clientX : event.clientX - rect.left;
            const percent = Math.max(this.option.minKeyWidth, Math.min(this.option.maxKeyWidth, (offset / rect.width) * 100));
            this.keyWidthPercent = percent;
            frame.style.setProperty('--property-key-width', `${percent}%`);
        };
        handle.addEventListener('pointerdown', event => {
            event.preventDefault();
            handle.setPointerCapture(event.pointerId);
            frame.classList.add('is-resizing');
            move(event);
        });
        handle.addEventListener('pointermove', event => {
            if (handle.hasPointerCapture(event.pointerId))
                move(event);
        });
        const stop = (event) => {
            if (handle.hasPointerCapture(event.pointerId))
                handle.releasePointerCapture(event.pointerId);
            frame.classList.remove('is-resizing');
        };
        handle.addEventListener('pointerup', stop);
        handle.addEventListener('pointercancel', stop);
    }
    renderEntries(table, container, object, prefix, depth) {
        Object.entries(object).forEach(([key, value]) => {
            const path = prefix ? `${prefix}.${key}` : key;
            if (this.isObject(value) && !this.option.groupNested) {
                this.renderEntries(table, container, value, path, depth + 1);
                return;
            }
            if (this.option.groupNested && this.isObject(value)) {
                const group = document.createElement('tbody');
                group.className = 'devinux-propertyinfo__group';
                const heading = document.createElement('tr');
                const headingCell = document.createElement('td');
                headingCell.className = 'devinux-propertyinfo__colspan-cell';
                headingCell.colSpan = 2;
                headingCell.style.setProperty('--property-nested-indent', this.getIndent(depth));
                const legend = document.createElement('span');
                legend.textContent = key;
                legend.tabIndex = this.option.expandable ? 0 : -1;
                legend.setAttribute('aria-expanded', 'true');
                if (this.option.expandable) {
                    legend.classList.add('devinux-propertyinfo__group-toggle');
                    const toggle = () => {
                        const collapsed = group.classList.toggle('is-collapsed');
                        legend.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
                    };
                    legend.addEventListener('click', toggle);
                    legend.addEventListener('keydown', event => {
                        if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            toggle();
                        }
                    });
                }
                headingCell.appendChild(legend);
                heading.appendChild(headingCell);
                group.appendChild(heading);
                table.appendChild(group);
                this.renderEntries(table, group, value, path, depth + 1);
                return;
            }
            container.appendChild(this.renderRow(path, key, value, depth));
        });
    }
    renderRow(path, key, value, depth) {
        const row = document.createElement('tr');
        row.className = 'devinux-propertyinfo__row';
        row.style.setProperty('--property-nested-indent', this.getIndent(depth));
        const name = document.createElement('td');
        name.className = 'devinux-propertyinfo__key';
        name.textContent = key;
        row.appendChild(name);
        const valueCell = document.createElement('td');
        valueCell.appendChild(this.createEditor(path, value));
        row.appendChild(valueCell);
        return row;
    }
    createEditor(path, value) {
        const editorType = this.getEditorType(path, value);
        if (editorType === 'color') {
            const input = document.createElement('input');
            input.className = 'devinux-propertyinfo__editor devinux-propertyinfo__color';
            input.type = 'color';
            input.value = this.toNativeColor(value);
            input.addEventListener('input', () => this.applyChange(path, input.value));
            return input;
        }
        if (editorType === 'enum') {
            const select = document.createElement('select');
            select.className = 'devinux-propertyinfo__editor';
            (this.option.enums[path] || []).forEach(item => {
                const option = document.createElement('option');
                option.value = item;
                option.textContent = item;
                option.selected = item === value;
                select.appendChild(option);
            });
            select.addEventListener('change', () => this.applyChange(path, select.value));
            return select;
        }
        if (editorType === 'boolean') {
            const input = document.createElement('input');
            input.className = 'devinux-propertyinfo__boolean-editor';
            input.type = 'checkbox';
            input.checked = Boolean(value);
            input.addEventListener('change', () => this.applyChange(path, input.checked));
            return input;
        }
        const input = document.createElement('input');
        input.className = 'devinux-propertyinfo__editor';
        input.type = editorType === 'number' ? 'number' : 'text';
        input.value = value === null || value === undefined ? '' : String(value);
        input.addEventListener('change', () => this.applyChange(path, editorType === 'number' ? Number(input.value) : input.value));
        return input;
    }
    getEditorType(path, value) {
        const detected = this.option.editors[path] ||
            (this.option.enums[path] ? 'enum' :
                typeof value === 'boolean' ? 'boolean' :
                    typeof value === 'number' ? 'number' :
                        typeof value === 'string' && /^(#|rgba?\(|hsla?\(|oklch\(|hsl\()/i.test(value) ? 'color' : 'text');
        return this.option.mapper ? this.option.mapper(path, value, this.objectValue, detected) : detected;
    }
    applyChange(path, value) {
        this.writePath(path, value);
        this.option.onChange?.(path, value, this.objectValue);
        this.trigger('change', { path, value, object: this.objectValue });
    }
    readPath(path) {
        return path.split('.').reduce((current, key) => this.isObject(current) ? current[key] : undefined, this.objectValue);
    }
    writePath(path, value) {
        const keys = path.split('.');
        let target = this.objectValue;
        keys.slice(0, -1).forEach(key => {
            if (!this.isObject(target[key]))
                target[key] = {};
            target = target[key];
        });
        target[keys[keys.length - 1]] = value;
    }
    isObject(value) {
        return typeof value === 'object' && value !== null && !Array.isArray(value);
    }
    getIndent(depth) {
        if (depth <= 0)
            return '0px';
        const padding = this.option.nestedPadding || '0px';
        return `calc(${Array.from({ length: depth }, () => padding).join(' + ')})`;
    }
    toNativeColor(value) {
        const text = String(value ?? '').trim();
        if (!text)
            return '#000000';
        const hex = text.replace('#', '');
        if (/^[0-9a-f]{6}$/i.test(hex))
            return `#${hex}`;
        if (/^[0-9a-f]{3}$/i.test(hex))
            return `#${hex.split('').map(char => char + char).join('')}`;
        if (/^[0-9a-f]{8}$/i.test(hex))
            return `#${hex.slice(0, 6)}`;
        if (/^[0-9a-f]{4}$/i.test(hex))
            return `#${hex.slice(0, 3).split('').map(char => char + char).join('')}`;
        const rgb = this.parseRgbColor(text);
        if (rgb)
            return rgb;
        if (typeof document !== 'undefined') {
            const probe = document.createElement('span');
            probe.style.color = text;
            if (probe.style.color) {
                probe.style.display = 'none';
                document.body.appendChild(probe);
                const computed = window.getComputedStyle(probe).color;
                probe.remove();
                const resolved = this.parseRgbColor(computed);
                if (resolved)
                    return resolved;
            }
        }
        return '#000000';
    }
    parseRgbColor(text) {
        const match = text.match(/^rgba?\(\s*([\d.]+)[, ]+\s*([\d.]+)[, ]+\s*([\d.]+)/i);
        if (!match)
            return null;
        return `#${[match[1], match[2], match[3]]
            .map(channel => Math.max(0, Math.min(255, Math.round(Number(channel) || 0))).toString(16).padStart(2, '0'))
            .join('')}`;
    }
}
//# sourceMappingURL=devinuxPropertyInfo.js.map