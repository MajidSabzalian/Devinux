import { devinux, d } from '../base/devinux.js';
export interface CheckBoxListItem {
    label: string;
    value: string;
    checked?: boolean;
    disabled?: boolean;
}
export declare class devinuxCheckBoxListOption {
    items: CheckBoxListItem[];
    selectedValues: string[];
    disabled: boolean;
    inline: boolean;
    rtl: boolean;
    dir: 'ltr' | 'rtl' | 'auto';
    className: string;
    style: Record<string, string>;
    onChange?: (values: string[]) => void;
    onItemClick?: (value: string, checked: boolean, e: MouseEvent) => void;
    onItemChange?: (value: string, checked: boolean, e: Event) => void;
}
export declare class devinuxCheckBoxList extends devinux {
    option: devinuxCheckBoxListOption;
    private containerElement;
    private checkboxes;
    constructor(option?: Partial<devinuxCheckBoxListOption>);
    setItems(items: CheckBoxListItem[]): this;
    getItems(): CheckBoxListItem[];
    setSelectedValues(values: string[]): this;
    getSelectedValues(): string[];
    setDisabled(disabled: boolean): this;
    getDisabled(): boolean;
    setInline(inline: boolean): this;
    getInline(): boolean;
    setRtl(rtl: boolean): this;
    getRtl(): boolean;
    addItem(item: CheckBoxListItem): this;
    removeItem(value: string): this;
    clearSelection(): this;
    selectValue(value: string): this;
    deselectValue(value: string): this;
    isSelected(value: string): boolean;
    focus(): this;
    blur(): this;
    refresh(): void;
    render(): d;
    sample(): d;
    private collectCheckedValues;
    private syncSelectedValues;
    private syncItemsChecked;
    private syncCheckboxes;
    private setItemChecked;
    private buildItemsHtml;
    private renderItems;
    private initializeCheckboxes;
    private bindItemEvents;
    private updateItemClasses;
    private refreshDisabled;
    private refreshInline;
    private refreshRtl;
    static create(option?: Partial<devinuxCheckBoxListOption>): devinuxCheckBoxList;
    static inline(option?: Partial<devinuxCheckBoxListOption>): devinuxCheckBoxList;
    static disabled(option?: Partial<devinuxCheckBoxListOption>): devinuxCheckBoxList;
}
