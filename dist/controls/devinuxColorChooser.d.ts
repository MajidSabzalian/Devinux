import { devinux, d } from '../base/devinux.js';
/**
 * DEVINUX COMPONENT INSTRUCTIONS
 *
 * Latest Changes:
 * - ColorChooser uses the native browser/OS color picker by default (`nativePicker: true`).
 * - One shared dropdown is reused for the whole page; it is rebuilt for the active instance
 *   and positioned inside the viewport with automatic above/below flip.
 * - The dropdown uses devinuxTabControl with three tabs: Color Palette, Color Builder, History.
 * - Palette contains 32 primary colors and seeds the Builder state when selected.
 * - Builder provides a draggable spectrum, hue rotation, alpha and R/G/B inputs.
 * - History keeps the last 32 colors in localStorage under `devinux:colorchooser:history`,
 *   dedupes colors and moves the latest selection to the front.
 * - Display modes: `simple` (circular color point) and `full` (full-width background field);
 *   neither displays color code text beside the control.
 * - Control dimensions stay fixed for minimal, medium and big size classes.
 *
 * Requirements:
 * - Keep devinuxColorChooserOption defaults so the component works without options.
 * - Keep the shared dropdown architecture and clean up its TabControl on close/rebuild.
 * - Bind dropdown events to the freshly built tab root so old listeners never leak between opens.
 * - Keep every internal helper private and keep the class member order of the toolkit.
 */
export type ColorChooserSize = 'minimal' | 'medium' | 'big';
export type ColorChooserValue = string;
export type ColorChooserDisplay = 'simple' | 'full';
export interface ColorChooserChangeMeta {
    value: string;
    hex: string;
    alpha: number;
    event?: Event;
}
export declare class devinuxColorChooserOption {
    value: ColorChooserValue;
    size: ColorChooserSize;
    display: ColorChooserDisplay;
    nativePicker: boolean;
    disabled: boolean;
    readonly: boolean;
    rtl: boolean;
    dir: 'ltr' | 'rtl' | 'auto';
    className: string;
    style: Record<string, string>;
    ariaLabel: string;
    onChange?: (value: string, meta: ColorChooserChangeMeta) => void;
    onOpen?: () => void;
    onClose?: () => void;
}
export declare class devinuxColorChooser extends devinux {
    option: devinuxColorChooserOption;
    private static sharedDropdown;
    private static sharedOwner;
    private static sharedOutsideHandler;
    private static readonly historyStorageKey;
    private tabControl;
    private dropdownElement;
    private openState;
    private repositionHandler;
    private history;
    private static readonly paletteColors;
    private colorState;
    constructor(option?: Partial<devinuxColorChooserOption>);
    setValue(value: string): this;
    getValue(): string;
    getHex(): string;
    getAlpha(): number;
    setAlpha(alpha: number): this;
    open(): this;
    close(): this;
    toggle(): this;
    isOpen(): boolean;
    refresh(): void;
    destroy(): void;
    render(): d;
    sample(): d;
    private getActiveDropdown;
    private getTrigger;
    private syncTriggerUi;
    private toRgba;
    private toHex;
    private toNativeHex;
    private applyNativeColor;
    private toggleDropdown;
    private createSharedDropdown;
    private rebuildSharedDropdown;
    private openDropdown;
    private closeDropdown;
    private positionDropdown;
    private buildPaletteContent;
    private bindPaletteEvents;
    private recordHistory;
    private loadHistory;
    private saveHistory;
    private updateHistoryView;
    private buildBuilderContent;
    private bindBuilderEvents;
    private setBuilderColor;
    private syncBuilderFromValue;
    private syncHueFromRgb;
    private applyBuilderColor;
    private getHsvFromState;
    private hsvToRgb;
}
