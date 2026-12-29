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
export declare class devinuxPropertyInfoOption {
    object: Record<string, unknown>;
    enums: Record<string, string[]>;
    editors: Record<string, PropertyInfoEditor>;
    mapper?: PropertyInfoMapper;
    onChange?: PropertyInfoChange;
    groupNested: boolean;
    expandable: boolean;
    nestedPadding: string;
    resizable: boolean;
    minKeyWidth: number;
    maxKeyWidth: number;
    size: PropertyInfoSize;
    title: string;
    ariaLabel: string;
    rtl: boolean;
    dir: 'ltr' | 'rtl' | 'auto';
    className: string;
    style: Record<string, string>;
}
export declare class devinuxPropertyInfo extends devinux {
    option: devinuxPropertyInfoOption;
    private objectValue;
    private keyWidthPercent;
    constructor(option?: Partial<devinuxPropertyInfoOption>);
    setObject(object: Record<string, unknown>): this;
    getObject(): Record<string, unknown>;
    setValue(path: string, value: unknown): this;
    getValue(path: string): unknown;
    refresh(): void;
    render(): d;
    sample(): d;
    private renderEditorGrid;
    private bindResize;
    private renderEntries;
    private renderRow;
    private createEditor;
    private getEditorType;
    private applyChange;
    private readPath;
    private writePath;
    private isObject;
    private getIndent;
    private toNativeColor;
    private parseRgbColor;
}
