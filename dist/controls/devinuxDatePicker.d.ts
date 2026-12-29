import { devinux, d } from '../base/devinux.js';
/**
 * DEVINUX COMPONENT INSTRUCTIONS
 *
 * Latest Changes:
 * - Added the DatePicker component (devinuxDatePicker) with full Persian
 *   (Solar Hijri / Jalali) calendar support as the default calendar.
 * - Persian mode uses the Jalali algorithm (jalaali-js compatible) with Persian
 *   month names, Saturday-first weeks, Persian digits and RTL layout.
 * - Gregorian mode is also supported and can be switched at runtime.
 * - Added month/year navigation (selects + arrows), today / clear actions,
 *   min/max ranges, disabled and readonly states, keyboard navigation
 *   (arrows, page up/down, Enter, Escape) and select/change/open/close events.
 * - Conversion helpers (toJalaliDate, jalaliToDate, isLeapJalali,
 *   jalaliMonthLength, persianDigits) are exported for application use.
 * - Added an optional time picker (showTime): hour/minute selects in the
 *   panel, HH:MM appended to the formatted value, and overridable set methods
 *   (setValue/setRange/setTime) plus an afterValueChange() override hook.
 * - The calendar panel is now portaled to <body> with fixed viewport
 *   positioning and a very high z-index so it always opens above every
 *   container, including transformed or overflow-hidden ancestors.
 *
 * Requirements:
 * - Keep devinuxDatePickerOption defaults so the component works without options.
 * - The Jalali algorithm must stay exact; keep the truncating div/mod used by
 *   the well-known algorithm (truncation toward zero, not Math.floor).
 * - Rendering must be RTL-aware and all date text inserted via textContent.
 * - Keep the public API and the class member order of the toolkit and keep
 *   every internal helper private.
 */
export type DatePickerCalendar = 'persian' | 'gregorian';
export interface JalaliDate {
    /** Jalali year (e.g. 1403). */
    jy: number;
    /** Jalali month, 1-12. */
    jm: number;
    /** Jalali day of month, 1-31. */
    jd: number;
}
/** A selected date range (start <= end). */
export interface DatePickerRange {
    start: Date | null;
    end: Date | null;
}
/** Acceptable start/end values when building a range. */
export interface DatePickerRangeValue {
    start?: Date | string | null;
    end?: Date | string | null;
}
export type DatePickerValue = Date | string | DatePickerRangeValue | null;
/** Persian month names (Farvardin - Esfand). */
export declare const JALALI_MONTHS: string[];
/** Persian weekday names starting from Saturday. */
export declare const JALALI_WEEKDAYS: string[];
/** Gregorian weekday names starting from Sunday. */
export declare const GREGORIAN_WEEKDAYS: string[];
/** True when the Jalali year is a leap year (Esfand has 30 days). */
export declare function isLeapJalali(jy: number): boolean;
/** Number of days in a Jalali month (1-12). */
export declare function jalaliMonthLength(jy: number, jm: number): number;
/** Convert a Gregorian Date to a Jalali date (local time is day-granular). */
export declare function toJalaliDate(date: Date): JalaliDate;
/** Convert a Jalali date to a local-midnight Gregorian Date. */
export declare function jalaliToDate(jy: number, jm: number, jd: number): Date;
/** Validate a Jalali date without throwing. */
export declare function isValidJalaliDate(jy: number, jm: number, jd: number): boolean;
/** Translate a string's latin digits to Persian digits. */
export declare function persianDigits(value: string | number): string;
/** Translate a string's Persian digits to latin digits. */
export declare function toLatinDigits(value: string): string;
export declare class devinuxDatePickerOption {
    value: DatePickerValue;
    calendar: DatePickerCalendar;
    format: string;
    usePersianDigits: boolean;
    min: Date | null;
    max: Date | null;
    minDate: Date | null;
    maxDate: Date | null;
    clearable: boolean;
    showToday: boolean;
    closeOnSelect: boolean;
    closeOnRangeComplete: boolean;
    openOnFocus: boolean;
    disabled: boolean;
    readonly: boolean;
    range: boolean;
    rangeSeparator: string;
    showTime: boolean;
    placeholder: string;
    todayText: string;
    clearText: string;
    monthLabel: string;
    rtl: boolean;
    dir: 'ltr' | 'rtl' | 'auto';
    ariaLabel: string;
    className: string;
    style: Record<string, string>;
    onSelect?: (value: Date | null, formatted: string) => void;
    onChange?: (value: Date | null, formatted: string) => void;
    onRangeSelect?: (range: DatePickerRange) => void;
    onRangeChange?: (range: DatePickerRange) => void;
    onOpen?: () => void;
    onClose?: () => void;
}
export declare class devinuxDatePicker extends devinux {
    option: devinuxDatePickerOption;
    private rootElement;
    private controlElement;
    private inputElement;
    private iconButton;
    private panelElement;
    private headerElement;
    private gridElement;
    private monthSelect;
    private yearSelect;
    private todayButton;
    private clearButton;
    private timeRowElement;
    private hourSelect;
    private minuteSelect;
    private selected;
    private rangeStart;
    private rangeEnd;
    private rangePreviewEnd;
    private pendingTime;
    private viewYear;
    private viewMonth;
    private opened;
    private focusedDate;
    private initialized;
    private readonly onDocumentPointerDown;
    private readonly onDocumentKeyDown;
    private readonly onWindowScroll;
    private readonly onWindowResize;
    constructor(option?: Partial<devinuxDatePickerOption>);
    setValue(value: DatePickerValue): this;
    getValue(): Date | null;
    getValueText(): string;
    getJalali(): JalaliDate | null;
    setJalali(jy: number, jm: number, jd: number): this;
    setCalendar(calendar: DatePickerCalendar): this;
    getCalendar(): DatePickerCalendar;
    setMin(date: Date | null): this;
    getMin(): Date | null;
    setMax(date: Date | null): this;
    getMax(): Date | null;
    setRange(start?: Date | string | null, end?: Date | string | null): this;
    getRange(): DatePickerRange;
    setRangeEnabled(enabled: boolean): this;
    setPlaceholder(placeholder: string): this;
    getPlaceholder(): string;
    setCalendarOption(option: Partial<Pick<devinuxDatePickerOption, 'usePersianDigits' | 'todayText' | 'clearText' | 'closeOnSelect' | 'openOnFocus' | 'showTime'>>): this;
    setDisabled(disabled: boolean): this;
    getDisabled(): boolean;
    setReadonly(readonly: boolean): this;
    getReadonly(): boolean;
    setRtl(rtl: boolean): this;
    getRtl(): boolean;
    open(): this;
    close(): this;
    toggle(): this;
    clear(): this;
    today(): this;
    isOpen(): boolean;
    focus(): this;
    getFocusDate(): Date | null;
    /**
     * Set the time on the active value (single date, or the last picked range edge).
     * Overridable in subclasses; the optional second/third parameters keep the
     * signature stable for custom business rules.
     */
    setTime(hour: number, minute: number, second?: number): this;
    render(): d;
    sample(): d;
    protected bindEvents(): void;
    /**
     * Override point called after the value or range changes (setValue, setRange,
     * setTime, picking, typing, clear and today). The default does nothing.
     */
    protected afterValueChange(): void;
    destroy(): void;
    private buildRootClasses;
    private applyDirection;
    private buildPanel;
    private buildNavButton;
    private renderPanel;
    private renderHeader;
    private renderFooter;
    private renderGrid;
    private startRow;
    private dayCells;
    private navigate;
    private revealDate;
    private selectDate;
    private isDisabled;
    private formatRange;
    private sortRange;
    private applyRangePreview;
    private fireRangeChange;
    private activeTimeDate;
    private seedPendingTime;
    private applyPendingTime;
    private renderTime;
    private applyInputParse;
    private parseText;
    private normaliseValue;
    private formatValue;
    private syncInput;
    private positionPanel;
    private fireChange;
    private sameView;
    private dayStart;
    private sameDay;
    private seedView;
    private gregorianMonthName;
    static create(option?: Partial<devinuxDatePickerOption>): devinuxDatePicker;
    static persian(option?: Partial<devinuxDatePickerOption>): devinuxDatePicker;
    static gregorian(option?: Partial<devinuxDatePickerOption>): devinuxDatePicker;
    static rtl(option?: Partial<devinuxDatePickerOption>): devinuxDatePicker;
}
