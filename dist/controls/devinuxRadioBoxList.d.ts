import { devinux, d } from '../base/devinux.js';
export interface RadioBoxListItem {
    label: string;
    value: string;
    disabled?: boolean;
}
export declare class devinuxRadioBoxListOption {
    items: RadioBoxListItem[];
    selectedValue: string;
    disabled: boolean;
    inline: boolean;
    name: string;
    rtl: boolean;
    dir: 'ltr' | 'rtl' | 'auto';
    className: string;
    style: Record<string, string>;
    onChange?: (value: string) => void;
    onItemClick?: (value: string, e: MouseEvent) => void;
    onItemChange?: (value: string, e: Event) => void;
}
export declare class devinuxRadioBoxList extends devinux {
    option: devinuxRadioBoxListOption;
    private containerElement;
    private radios;
    constructor(option?: Partial<devinuxRadioBoxListOption>);
    setItems(items: RadioBoxListItem[]): this;
    getItems(): RadioBoxListItem[];
    setSelectedValue(value: string): this;
    getSelectedValue(): string;
    setDisabled(disabled: boolean): this;
    getDisabled(): boolean;
    setInline(inline: boolean): this;
    getInline(): boolean;
    setName(value: string): this;
    getName(): string;
    setRtl(rtl: boolean): this;
    getRtl(): boolean;
    addItem(item: RadioBoxListItem): this;
    removeItem(value: string): this;
    clearSelection(): this;
    selectValue(value: string): this;
    isSelected(value: string): boolean;
    focus(): this;
    blur(): this;
    refresh(): void;
    render(): d;
    sample(): d;
    private syncRadios;
    private buildItemsHtml;
    private renderItems;
    private initializeRadios;
    private bindItemEvents;
    private updateItemClasses;
    private refreshDisabled;
    private refreshInline;
    private refreshName;
    private refreshRtl;
    static create(option?: Partial<devinuxRadioBoxListOption>): devinuxRadioBoxList;
    static inline(option?: Partial<devinuxRadioBoxListOption>): devinuxRadioBoxList;
    static disabled(option?: Partial<devinuxRadioBoxListOption>): devinuxRadioBoxList;
}
