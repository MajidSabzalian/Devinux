// Devinux UI Toolkit - PropertyInfo / Property Editor Component
import { devinux, d } from '../base/devinux.js';

/**
 * DEVINUX COMPONENT INSTRUCTIONS
 *
 * Latest Changes:
 * - PropertyInfo is an object property editor, not a display card.
 * - Every property is a real <tr><td> table row inside one <table>.
 * - Each nested object is an independent <tbody> group inside the same table (no nested tables).
 * - Nested groups are expandable/collapsible, indented by `nestedPadding`, and their colspan
 *   heading cells use the dedicated `devinux-propertyinfo__colspan-cell` class.
 * - The divider between the Key and Value columns is resizable with pointer events.
 * - Editors: text, number, boolean (checkbox), enum (select) and color (native input[type=color]).
 * - `mapper(path, value, object, defaultEditor)` customizes the editor type per property.
 *
 * Requirements:
 * - Keep devinuxPropertyInfoOption defaults so the component works without options.
 * - Keep the single-table structure: one <table> with one <tbody> for the root and one
 *   <tbody> per nested group. Never render table inside table.
 * - Keep key/value rows as real <tr><td>; colspan cells keep the colspan-cell class.
 * - Keep every internal helper private and keep the class member order of the toolkit.
 */

export type PropertyInfoSize = 'sm' | 'md' | 'lg';
export type PropertyInfoEditor = 'text' | 'number' | 'boolean' | 'enum' | 'color';
export type PropertyInfoMapper = (path: string, value: unknown, object: Record<string, unknown>, defaultEditor: PropertyInfoEditor) => PropertyInfoEditor;
export type PropertyInfoChange = (path: string, value: unknown, object: Record<string, unknown>) => void;

export class devinuxPropertyInfoOption {
  // Property editor data
  public object: Record<string, unknown> = {};
  public enums: Record<string, string[]> = {};
  public editors: Record<string, PropertyInfoEditor> = {};
  public mapper?: PropertyInfoMapper;
  public onChange?: PropertyInfoChange;
  public groupNested: boolean = true;
  public expandable: boolean = true;
  public nestedPadding: string = '8px';
  public resizable: boolean = true;
  public minKeyWidth: number = 20;
  public maxKeyWidth: number = 70;

  // Appearance
  public size: PropertyInfoSize = 'md';
  public title: string = '';
  public ariaLabel: string = 'Property editor';
  public rtl: boolean = false;
  public dir: 'ltr' | 'rtl' | 'auto' = 'auto';
  public className: string = '';
  public style: Record<string, string> = {};
}

export class devinuxPropertyInfo extends devinux {
  public option: devinuxPropertyInfoOption = new devinuxPropertyInfoOption();
  private objectValue: Record<string, unknown> = {};
  private keyWidthPercent: number = 34;

  public constructor(option?: Partial<devinuxPropertyInfoOption>) {
    super('propertyinfo');
    if (option) Object.assign(this.option, option);
    this.objectValue = this.option.object || {};
  }

  // Setters & Getters
  public setObject(object: Record<string, unknown>): this {
    this.option.object = object;
    this.objectValue = object;
    this.refresh();
    return this;
  }

  public getObject(): Record<string, unknown> {
    return this.objectValue;
  }

  public setValue(path: string, value: unknown): this {
    this.writePath(path, value);
    this.refresh();
    return this;
  }

  public getValue(path: string): unknown {
    return this.readPath(path);
  }

  // Public Methods
  public refresh(): void {
    const root = this.element;
    if (!root) return;
    root.innerHTML = '';
    this.renderEditorGrid(root);
  }

  // Render
  public render(): d {
    const root = document.createElement('section');
    root.id = this.id;
    root.dataset.type = this.classid;
    root.className = [
      'devinux-propertyinfo',
      `devinux-propertyinfo--${this.option.size}`,
      this.option.rtl || this.option.dir === 'rtl' ? 'devinux-propertyinfo--rtl' : '',
      this.option.className
    ].filter(Boolean).join(' ');
    if (this.option.rtl || this.option.dir === 'rtl') root.dir = 'rtl';
    else if (this.option.dir === 'ltr') root.dir = 'ltr';
    root.setAttribute('aria-label', this.option.ariaLabel);
    this.applyStyles(root, this.option.style);
    this.element = root;
    this.$element = new d(root);
    this.setElements([root]);
    this.renderEditorGrid(root);
    return this.$element;
  }

  // Sample
  public sample(): d {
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
  private renderEditorGrid(root: HTMLElement): void {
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

  private bindResize(handle: HTMLElement, frame: HTMLElement): void {
    const isRtl = this.option.rtl || this.option.dir === 'rtl';
    const move = (event: PointerEvent): void => {
      const rect = frame.getBoundingClientRect();
      if (!rect.width) return;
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
      if (handle.hasPointerCapture(event.pointerId)) move(event);
    });
    const stop = (event: PointerEvent): void => {
      if (handle.hasPointerCapture(event.pointerId)) handle.releasePointerCapture(event.pointerId);
      frame.classList.remove('is-resizing');
    };
    handle.addEventListener('pointerup', stop);
    handle.addEventListener('pointercancel', stop);
  }

  private renderEntries(table: HTMLTableElement, container: HTMLTableSectionElement, object: Record<string, unknown>, prefix: string, depth: number): void {
    Object.entries(object).forEach(([key, value]) => {
      const path = prefix ? `${prefix}.${key}` : key;
      if (this.isObject(value) && !this.option.groupNested) {
        this.renderEntries(table, container, value as Record<string, unknown>, path, depth + 1);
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
          const toggle = (): void => {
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
        this.renderEntries(table, group, value as Record<string, unknown>, path, depth + 1);
        return;
      }
      container.appendChild(this.renderRow(path, key, value, depth));
    });
  }

  private renderRow(path: string, key: string, value: unknown, depth: number): HTMLElement {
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

  private createEditor(path: string, value: unknown): HTMLElement {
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

  private getEditorType(path: string, value: unknown): PropertyInfoEditor {
    const detected: PropertyInfoEditor = this.option.editors[path] ||
      (this.option.enums[path] ? 'enum' :
      typeof value === 'boolean' ? 'boolean' :
      typeof value === 'number' ? 'number' :
      typeof value === 'string' && /^(#|rgba?\(|hsla?\(|oklch\(|hsl\()/i.test(value) ? 'color' : 'text');
    return this.option.mapper ? this.option.mapper(path, value, this.objectValue, detected) : detected;
  }

  private applyChange(path: string, value: unknown): void {
    this.writePath(path, value);
    this.option.onChange?.(path, value, this.objectValue);
    this.trigger('change', { path, value, object: this.objectValue });
  }

  private readPath(path: string): unknown {
    return path.split('.').reduce<unknown>(
      (current, key) => this.isObject(current) ? (current as Record<string, unknown>)[key] : undefined,
      this.objectValue
    );
  }

  private writePath(path: string, value: unknown): void {
    const keys = path.split('.');
    let target = this.objectValue;
    keys.slice(0, -1).forEach(key => {
      if (!this.isObject(target[key])) target[key] = {};
      target = target[key] as Record<string, unknown>;
    });
    target[keys[keys.length - 1]] = value;
  }

  private isObject(value: unknown): boolean {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }

  private getIndent(depth: number): string {
    if (depth <= 0) return '0px';
    const padding = this.option.nestedPadding || '0px';
    return `calc(${Array.from({ length: depth }, () => padding).join(' + ')})`;
  }

  private toNativeColor(value: unknown): string {
    const text = String(value ?? '').trim();
    if (!text) return '#000000';

    const hex = text.replace('#', '');
    if (/^[0-9a-f]{6}$/i.test(hex)) return `#${hex}`;
    if (/^[0-9a-f]{3}$/i.test(hex)) return `#${hex.split('').map(char => char + char).join('')}`;
    if (/^[0-9a-f]{8}$/i.test(hex)) return `#${hex.slice(0, 6)}`;
    if (/^[0-9a-f]{4}$/i.test(hex)) return `#${hex.slice(0, 3).split('').map(char => char + char).join('')}`;

    const rgb = this.parseRgbColor(text);
    if (rgb) return rgb;

    if (typeof document !== 'undefined') {
      const probe = document.createElement('span');
      probe.style.color = text;
      if (probe.style.color) {
        probe.style.display = 'none';
        document.body.appendChild(probe);
        const computed = window.getComputedStyle(probe).color;
        probe.remove();
        const resolved = this.parseRgbColor(computed);
        if (resolved) return resolved;
      }
    }
    return '#000000';
  }

  private parseRgbColor(text: string): string | null {
    const match = text.match(/^rgba?\(\s*([\d.]+)[, ]+\s*([\d.]+)[, ]+\s*([\d.]+)/i);
    if (!match) return null;
    return `#${[match[1], match[2], match[3]]
      .map(channel => Math.max(0, Math.min(255, Math.round(Number(channel) || 0))).toString(16).padStart(2, '0'))
      .join('')}`;
  }
}
