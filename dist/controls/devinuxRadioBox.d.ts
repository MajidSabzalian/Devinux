import { devinux, d } from '../base/devinux.js';
export declare class devinuxRadioBoxOption {
    checked: boolean;
    label: string;
    disabled: boolean;
    value: string;
    name: string;
    rtl: boolean;
    dir: 'ltr' | 'rtl' | 'auto';
    className: string;
    style: Record<string, string>;
    onClick?: (e: MouseEvent) => void;
    onChange?: (e: Event) => void;
    onFocus?: (e: FocusEvent) => void;
    onBlur?: (e: FocusEvent) => void;
    onKeyDown?: (e: KeyboardEvent) => void;
}
export declare class devinuxRadioBox extends devinux {
    option: devinuxRadioBoxOption;
    private inputElement;
    private groupSyncHandler;
    constructor(option?: Partial<devinuxRadioBoxOption>);
    setChecked(checked: boolean): this;
    getChecked(): boolean;
    setLabel(value: string): this;
    getLabel(): string;
    setDisabled(disabled: boolean): this;
    getDisabled(): boolean;
    setValue(value: string): this;
    getValue(): string;
    setName(value: string): this;
    getName(): string;
    setRtl(rtl: boolean): this;
    getRtl(): boolean;
    check(): this;
    uncheck(): this;
    focus(): this;
    blur(): this;
    refresh(): void;
    destroy(): void;
    render(): d;
    sample(): d;
    private refreshChecked;
    private refreshLabel;
    private refreshDisabled;
    private refreshValue;
    private refreshName;
    private refreshRtl;
    protected bindEvents(): void;
    /**
     * Radios that share a name form a native group: selecting one unchecks the
     * others. The browser only fires `change` on the newly selected radio, so a
     * document-level listener keeps every instance's state and classes accurate.
     */
    private bindGroupSync;
    static create(option?: Partial<devinuxRadioBoxOption>): devinuxRadioBox;
    static checked(option?: Partial<devinuxRadioBoxOption>): devinuxRadioBox;
    static unchecked(option?: Partial<devinuxRadioBoxOption>): devinuxRadioBox;
    static disabled(option?: Partial<devinuxRadioBoxOption>): devinuxRadioBox;
}
