// Devinux UI Toolkit - DatePicker Component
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

// ============================================================================
// Types
// ============================================================================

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

interface DatePickerDayCell {
  date: Date;
  button: HTMLButtonElement;
}

const JALALI_BREAKS = [
  -61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097,
  2192, 2262, 2324, 2394, 2456, 3178
];

const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const LATIN_DIGITS = '0123456789';

/** Persian month names (Farvardin - Esfand). */
export const JALALI_MONTHS: string[] = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'
];

/** Persian weekday names starting from Saturday. */
export const JALALI_WEEKDAYS: string[] = [
  'شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'
];

/** Gregorian weekday names starting from Sunday. */
export const GREGORIAN_WEEKDAYS: string[] = [
  'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'
];

// ============================================================================
// Jalali calendar (truncating div/mod, jalaali-js compatible)
// ============================================================================

function jalaliDiv(a: number, b: number): number {
  return Math.trunc(a / b);
}

function jalaliMod(a: number, b: number): number {
  return a - Math.trunc(a / b) * b;
}

function jalCal(jy: number): { leap: number; gy: number; march: number } {
  const gy = jy + 621;
  let leapJ = -14;
  let jp = JALALI_BREAKS[0];
  let jump = 0;
  let n = 0;

  if (jy < jp || jy >= JALALI_BREAKS[JALALI_BREAKS.length - 1]) {
    throw new RangeError(`Invalid Jalaali year ${jy}`);
  }

  for (let i = 1; i < JALALI_BREAKS.length; i += 1) {
    const jm = JALALI_BREAKS[i];
    jump = jm - jp;
    if (jy < jm) break;
    leapJ = leapJ + jalaliDiv(jump, 33) * 8 + jalaliDiv(jalaliMod(jump, 33), 4);
    jp = jm;
  }

  n = jy - jp;
  leapJ = leapJ + jalaliDiv(n, 33) * 8 + jalaliDiv(jalaliMod(n, 33) + 3, 4);
  if (jalaliMod(jump, 33) === 4 && jump - n === 4) {
    leapJ += 1;
  }

  const leapG = jalaliDiv(gy, 4) - jalaliDiv((jalaliDiv(gy, 100) + 1) * 3, 4) - 150;
  const march = 20 + leapJ - leapG;

  if (jump - n < 6) {
    n = n - jump + jalaliDiv(jump + 4, 33) * 33;
  }
  let leap = jalaliMod(jalaliMod(n + 1, 33) - 1, 4);
  if (leap === -1) leap = 4;

  return { leap, gy, march };
}

function gregorianToJdn(gy: number, gm: number, gd: number): number {
  let d =
    jalaliDiv((gy + jalaliDiv(gm - 8, 6) + 100100) * 1461, 4) +
    jalaliDiv(153 * jalaliMod(gm + 9, 12) + 2, 5) +
    gd -
    34840408;
  d = d - jalaliDiv(jalaliDiv(gy + 100100 + jalaliDiv(gm - 8, 6), 100) * 3, 4) + 752;
  return d;
}

function jdnToGregorian(jdn: number): { gy: number; gm: number; gd: number } {
  let j = 4 * jdn + 139361631;
  j = j + jalaliDiv(jalaliDiv(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = jalaliDiv(jalaliMod(j, 1461), 4) * 5 + 308;
  const gd = jalaliDiv(jalaliMod(i, 153), 5) + 1;
  const gm = jalaliMod(jalaliDiv(i, 153), 12) + 1;
  const gy = jalaliDiv(j, 1461) - 100100 + jalaliDiv(8 - gm, 6);
  return { gy, gm, gd };
}

function jalaliToJdn(jy: number, jm: number, jd: number): number {
  const r = jalCal(jy);
  return (
    gregorianToJdn(r.gy, 3, r.march) +
    (jm - 1) * 31 -
    jalaliDiv(jm, 7) * (jm - 7) +
    jd -
    1
  );
}

function jdnToJalali(jdn: number): JalaliDate {
  const gy = jdnToGregorian(jdn).gy;
  const jy = gy - 621;
  const r = jalCal(jy);
  const nowruz = gregorianToJdn(gy, 3, r.march);
  let k = jdn - nowruz;

  if (k >= 0) {
    if (k <= 185) {
      return { jy, jm: 1 + jalaliDiv(k, 31), jd: jalaliMod(k, 31) + 1 };
    }
    const k2 = k - 186;
    return { jy, jm: 7 + jalaliDiv(k2, 30), jd: jalaliMod(k2, 30) + 1 };
  }

  const prevY = jy - 1;
  const prevLeap = jalCal(prevY).leap === 0;
  const k2 = k + (prevLeap ? 180 : 179);
  return { jy: prevY, jm: 7 + jalaliDiv(k2, 30), jd: jalaliMod(k2, 30) + 1 };
}

/** True when the Jalali year is a leap year (Esfand has 30 days). */
export function isLeapJalali(jy: number): boolean {
  return jalCal(jy).leap === 0;
}

/** Number of days in a Jalali month (1-12). */
export function jalaliMonthLength(jy: number, jm: number): number {
  if (jm <= 6) return 31;
  if (jm <= 11) return 30;
  return isLeapJalali(jy) ? 30 : 29;
}

/** Convert a Gregorian Date to a Jalali date (local time is day-granular). */
export function toJalaliDate(date: Date): JalaliDate {
  return jdnToJalali(gregorianToJdn(date.getFullYear(), date.getMonth() + 1, date.getDate()));
}

/** Convert a Jalali date to a local-midnight Gregorian Date. */
export function jalaliToDate(jy: number, jm: number, jd: number): Date {
  const g = jdnToGregorian(jalaliToJdn(jy, jm, jd));
  return new Date(g.gy, g.gm - 1, g.gd);
}

/** Validate a Jalali date without throwing. */
export function isValidJalaliDate(jy: number, jm: number, jd: number): boolean {
  if (!Number.isInteger(jy) || !Number.isInteger(jm) || !Number.isInteger(jd)) return false;
  if (jy < JALALI_BREAKS[0] || jy >= JALALI_BREAKS[JALALI_BREAKS.length - 1] - 1) return false;
  if (jm < 1 || jm > 12) return false;
  return jd >= 1 && jd <= jalaliMonthLength(jy, jm);
}

/** Translate a string's latin digits to Persian digits. */
export function persianDigits(value: string | number): string {
  return String(value).replace(/[0-9]/g, digit => PERSIAN_DIGITS[LATIN_DIGITS.indexOf(digit)]);
}

/** Translate a string's Persian digits to latin digits. */
export function toLatinDigits(value: string): string {
  return value.replace(/[۰-۹]/g, digit => String(PERSIAN_DIGITS.indexOf(digit)));
}

// ============================================================================
// Option class
// ============================================================================

export class devinuxDatePickerOption {
  // Value
  public value: DatePickerValue = null;
  public calendar: DatePickerCalendar = 'persian';
  public format: string = 'YYYY/MM/DD';
  public usePersianDigits: boolean = true;

  // Limits (minDate / maxDate are friendly aliases for min / max)
  public min: Date | null = null;
  public max: Date | null = null;
  public minDate: Date | null = null;
  public maxDate: Date | null = null;

  // Behaviour
  public clearable: boolean = true;
  public showToday: boolean = true;
  public closeOnSelect: boolean = true;
  public closeOnRangeComplete: boolean = true;
  public openOnFocus: boolean = true;
  public disabled: boolean = false;
  public readonly: boolean = false;

  // Range selection
  public range: boolean = false;
  public rangeSeparator: string = ' — ';

  // Time selection (optional)
  public showTime: boolean = false;

  // Texts
  public placeholder: string = 'انتخاب تاریخ';
  public todayText: string = 'امروز';
  public clearText: string = 'پاک کردن';
  public monthLabel: string = ''; // empty => month names of the calendar

  // Appearance
  public rtl: boolean = true;
  public dir: 'ltr' | 'rtl' | 'auto' = 'auto';
  public ariaLabel: string = '';
  public className: string = '';
  public style: Record<string, string> = {};

  // Events
  public onSelect?: (value: Date | null, formatted: string) => void;
  public onChange?: (value: Date | null, formatted: string) => void;
  public onRangeSelect?: (range: DatePickerRange) => void;
  public onRangeChange?: (range: DatePickerRange) => void;
  public onOpen?: () => void;
  public onClose?: () => void;
}

// ============================================================================
// Component
// ============================================================================

export class devinuxDatePicker extends devinux {
  // Options
  public option: devinuxDatePickerOption = new devinuxDatePickerOption();

  // Elements
  private rootElement: HTMLElement | null = null;
  private controlElement: HTMLElement | null = null;
  private inputElement: HTMLInputElement | null = null;
  private iconButton: HTMLButtonElement | null = null;
  private panelElement: HTMLElement | null = null;
  private headerElement: HTMLElement | null = null;
  private gridElement: HTMLElement | null = null;
  private monthSelect: HTMLSelectElement | null = null;
  private yearSelect: HTMLSelectElement | null = null;
  private todayButton: HTMLButtonElement | null = null;
  private clearButton: HTMLButtonElement | null = null;
  private timeRowElement: HTMLElement | null = null;
  private hourSelect: HTMLSelectElement | null = null;
  private minuteSelect: HTMLSelectElement | null = null;

  // State
  private selected: Date | null = null;
  private rangeStart: Date | null = null;
  private rangeEnd: Date | null = null;
  private rangePreviewEnd: Date | null = null;
  private pendingTime: { hour: number; minute: number; second: number } = { hour: 0, minute: 0, second: 0 };
  private viewYear: number = 1403;
  private viewMonth: number = 1;
  private opened: boolean = false;
  private focusedDate: Date | null = null;
  private initialized: boolean = false;

  private readonly onDocumentPointerDown = (event: PointerEvent): void => {
    const target = event.target as HTMLElement | null;
    if (!this.rootElement || !target) return;
    if (!this.rootElement.contains(target) && !this.panelElement?.contains(target)) {
      this.close();
    }
  };

  private readonly onDocumentKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape' || !this.opened) return;
    event.preventDefault();
    this.close();
  };

  private readonly onWindowScroll = (): void => {
    if (this.opened) this.positionPanel();
  };

  private readonly onWindowResize = (): void => {
    if (this.opened) this.positionPanel();
  };

  // Constructor
  public constructor(option?: Partial<devinuxDatePickerOption>) {
    super('datepicker');

    if (option) {
      Object.assign(this.option, option);
    }

    // Friendly aliases for the selectable range
    if (this.option.minDate && !this.option.min) this.option.min = this.dayStart(this.option.minDate);
    if (this.option.maxDate && !this.option.max) this.option.max = this.dayStart(this.option.maxDate);

    if (this.option.range) {
      const value = this.option.value as DatePickerRangeValue | Date | string | null;
      if (value && typeof value === 'object' && !(value instanceof Date)) {
        this.rangeStart = this.normaliseValue((value as DatePickerRangeValue).start ?? null);
        this.rangeEnd = this.normaliseValue((value as DatePickerRangeValue).end ?? null);
      } else {
        this.rangeStart = this.normaliseValue(value as Date | string | null);
      }
      this.sortRange();
      this.seedView(this.rangeStart ?? this.rangeEnd ?? new Date());
    } else {
      const initial = this.normaliseValue(this.option.value as Date | string | null);
      this.selected = initial;
      this.seedView(initial ?? new Date());
    }

    this.seedPendingTime(this.option.range ? this.rangeStart : this.selected);
  }

  // Setters & Getters
  public setValue(value: DatePickerValue): this {
    if (this.option.range) {
      if (value && typeof value === 'object' && !(value instanceof Date)) {
        return this.setRange(
          (value as DatePickerRangeValue).start ?? null,
          (value as DatePickerRangeValue).end ?? null
        );
      }
      const rangeNext = this.normaliseValue(value as Date | string | null);
      const next = rangeNext ? this.applyPendingTime(rangeNext) : null;
      const changed = !(this.rangeStart && next && this.sameDay(next, this.rangeStart));
      this.rangeStart = next;
      this.rangeEnd = null;
      this.applyRangePreview(null);

      if (next) this.seedView(next);
      this.syncInput();
      if (this.opened) {
        this.renderGrid();
        this.renderTime();
      }
      this.afterValueChange();
      if (changed) this.fireRangeChange();
      return this;
    }

    const rawNext = this.normaliseValue(value as Date | string | null);
    const next = rawNext ? this.applyPendingTime(rawNext) : null;
    const changed = !this.sameDay(next, this.selected);
    this.selected = next;

    if (next) this.seedView(next);
    this.syncInput();

    if (this.opened) {
      this.renderGrid();
      this.renderHeader();
      this.renderTime();
    }

    this.afterValueChange();
    if (changed) {
      this.fireChange();
    }
    return this;
  }

  public getValue(): Date | null {
    if (this.option.range) return this.rangeStart ? new Date(this.rangeStart) : null;
    return this.selected ? new Date(this.selected) : null;
  }

  public getValueText(): string {
    if (this.option.range) return this.formatRange();
    return this.formatValue(this.selected);
  }

  public getJalali(): JalaliDate | null {
    const date = this.option.range ? this.rangeStart : this.selected;
    if (!date) return null;
    return toJalaliDate(date);
  }

  public setJalali(jy: number, jm: number, jd: number): this {
    if (!isValidJalaliDate(jy, jm, jd)) return this;
    return this.setValue(jalaliToDate(jy, jm, jd));
  }

  public setCalendar(calendar: DatePickerCalendar): this {
    this.option.calendar = calendar;
    const seed = this.option.range ? this.rangeStart ?? this.rangeEnd : this.selected;
    if (seed) this.seedView(seed);
    if (this.rootElement) {
      this.syncInput();
      this.renderHeader();
      this.renderGrid();
    }
    return this;
  }

  public getCalendar(): DatePickerCalendar {
    return this.option.calendar;
  }

  public setMin(date: Date | null): this {
    this.option.min = date ? this.dayStart(date) : null;
    if (this.opened) this.renderGrid();
    return this;
  }

  public getMin(): Date | null {
    return this.option.min ? new Date(this.option.min) : null;
  }

  public setMax(date: Date | null): this {
    this.option.max = date ? this.dayStart(date) : null;
    if (this.opened) this.renderGrid();
    return this;
  }

  public getMax(): Date | null {
    return this.option.max ? new Date(this.option.max) : null;
  }

  public setRange(start?: Date | string | null, end?: Date | string | null): this {
    const rawA = start === null || start === undefined ? null : this.normaliseValue(start);
    const rawB = end === null || end === undefined ? null : this.normaliseValue(end);
    const a = rawA ? this.applyPendingTime(rawA) : null;
    const b = rawB ? this.applyPendingTime(rawB) : null;

    if (a && b && b.getTime() < a.getTime()) {
      const swap = a;
      this.rangeStart = b;
      this.rangeEnd = swap;
    } else {
      this.rangeStart = a;
      this.rangeEnd = b;
    }

    const seed = this.rangeStart ?? this.rangeEnd;
    if (seed) this.seedView(seed);
    this.applyRangePreview(null);
    this.syncInput();
    if (this.opened) {
      this.renderGrid();
      this.renderTime();
    }
    this.afterValueChange();

    this.fireRangeChange();
    this.option.onRangeSelect?.(this.getRange());
    this.trigger('range', { range: this.getRange() });
    return this;
  }

  public getRange(): DatePickerRange {
    return {
      start: this.rangeStart ? new Date(this.rangeStart) : null,
      end: this.rangeEnd ? new Date(this.rangeEnd) : null
    };
  }

  public setRangeEnabled(enabled: boolean): this {
    this.option.range = enabled;
    this.setReadonly(this.option.readonly);
    if (this.rootElement) {
      this.syncInput();
      if (this.opened) this.renderGrid();
    }
    return this;
  }

  public setPlaceholder(placeholder: string): this {
    this.option.placeholder = placeholder;
    if (this.inputElement) {
      this.inputElement.placeholder = placeholder;
    }
    return this;
  }

  public getPlaceholder(): string {
    return this.option.placeholder;
  }

  public setCalendarOption(option: Partial<Pick<devinuxDatePickerOption, 'usePersianDigits' | 'todayText' | 'clearText' | 'closeOnSelect' | 'openOnFocus' | 'showTime'>>): this {
    Object.assign(this.option, option);
    if (this.rootElement) {
      this.syncInput();
      this.renderFooter();
      this.renderTime();
      if (this.opened) this.renderGrid();
    }
    return this;
  }

  public setDisabled(disabled: boolean): this {
    this.option.disabled = disabled;
    if (this.inputElement) {
      this.inputElement.disabled = disabled;
    }
    if (this.iconButton) {
      this.iconButton.disabled = disabled;
    }
    this.rootElement?.classList.toggle('devinux-datepicker--disabled', disabled);
    return this;
  }

  public getDisabled(): boolean {
    return this.option.disabled;
  }

  public setReadonly(readonly: boolean): this {
    this.option.readonly = readonly;
    if (this.inputElement) {
      this.inputElement.readOnly = readonly || this.option.range;
    }
    return this;
  }

  public getReadonly(): boolean {
    return this.option.readonly;
  }

  public setRtl(rtl: boolean): this {
    this.option.rtl = rtl;
    this.applyDirection();
    return this;
  }

  public getRtl(): boolean {
    return this.option.rtl;
  }

  // Public methods
  public open(): this {
    if (this.opened || this.option.disabled || this.option.readonly || !this.rootElement) {
      return this;
    }

    if (!this.initialized) return this;

    this.opened = true;
    if (this.panelElement && !this.panelElement.isConnected) {
      document.body.appendChild(this.panelElement);
    }
    this.renderPanel();
    this.panelElement!.hidden = false;

    const initialFocus = this.option.range
      ? this.rangeStart ?? this.rangeEnd
      : this.selected;
    const focused = this.focusedDate ?? initialFocus ?? new Date();
    if (initialFocus && !this.sameView(focused, initialFocus)) {
      this.focusedDate = initialFocus;
    }
    this.revealDate(focused, true);
    this.positionPanel();

    document.addEventListener('pointerdown', this.onDocumentPointerDown, true);
    document.addEventListener('keydown', this.onDocumentKeyDown, true);
    document.addEventListener('scroll', this.onWindowScroll, true);
    window.addEventListener('resize', this.onWindowResize);

    this.syncInput();
    this.trigger('open');
    this.option.onOpen?.();
    return this;
  }

  public close(): this {
    if (!this.opened) return this;

    this.opened = false;
    if (this.panelElement) {
      this.panelElement.hidden = true;
    }

    document.removeEventListener('pointerdown', this.onDocumentPointerDown, true);
    document.removeEventListener('keydown', this.onDocumentKeyDown, true);
    document.removeEventListener('scroll', this.onWindowScroll, true);
    window.removeEventListener('resize', this.onWindowResize);

    this.syncInput();
    this.trigger('close');
    this.option.onClose?.();
    return this;
  }

  public toggle(): this {
    return this.opened ? this.close() : this.open();
  }

  public clear(): this {
    this.close();
    if (this.option.range) {
      const changed = this.rangeStart !== null || this.rangeEnd !== null;
      this.rangeStart = null;
      this.rangeEnd = null;
      this.applyRangePreview(null);
      this.syncInput();
      if (this.opened) {
        this.renderGrid();
        this.renderTime();
      }
      this.afterValueChange();
      if (changed) this.fireRangeChange();
      return this;
    }
    return this.setValue(null);
  }

  public today(): this {
    if (this.option.range) {
      return this.setRange(new Date(), new Date());
    }
    return this.close().setValue(new Date());
  }

  public isOpen(): boolean {
    return this.opened;
  }

  public focus(): this {
    this.inputElement?.focus();
    return this;
  }

  public getFocusDate(): Date | null {
    return this.focusedDate ? new Date(this.focusedDate) : null;
  }

  /**
   * Set the time on the active value (single date, or the last picked range edge).
   * Overridable in subclasses; the optional second/third parameters keep the
   * signature stable for custom business rules.
   */
  public setTime(hour: number, minute: number, second: number = 0): this {
    if (!this.option.showTime) return this;

    const h = Math.min(23, Math.max(0, Math.trunc(hour) || 0));
    const m = Math.min(59, Math.max(0, Math.trunc(minute) || 0));
    const sec = Math.min(59, Math.max(0, Math.trunc(second) || 0));
    this.pendingTime = { hour: h, minute: m, second: sec };

    const base = this.option.range ? this.rangeEnd ?? this.rangeStart : this.selected;
    if (!base) {
      this.afterValueChange();
      this.syncInput();
      return this;
    }

    const next = new Date(base);
    next.setHours(h, m, sec, 0);

    if (this.option.range) {
      if (this.rangeEnd) this.rangeEnd = next;
      else this.rangeStart = next;
      this.sortRange();
    } else {
      this.selected = next;
    }

    this.syncInput();
    this.afterValueChange();
    if (this.opened) this.renderTime();

    if (this.option.range) {
      this.option.onRangeChange?.(this.getRange());
      this.trigger('rangechange', { range: this.getRange() });
    } else {
      this.fireChange();
    }
    return this;
  }

  // Render
  public render(): d {
    if (this.rootElement) {
      return new d(this.rootElement);
    }

    this.initialized = true;

    const root = document.createElement('div');
    root.id = this.id;
    root.className = this.buildRootClasses();
    root.dataset.type = this.classid;

    const control = document.createElement('div');
    control.className = 'devinux-datepicker__control';

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'devinux-datepicker__input';
    input.placeholder = this.option.placeholder;
    input.disabled = this.option.disabled;
    input.readOnly = this.option.readonly || this.option.range;
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.setAttribute('aria-haspopup', 'dialog');
    input.setAttribute('aria-expanded', 'false');

    const icon = document.createElement('button');
    icon.type = 'button';
    icon.className = 'devinux-datepicker__icon';
    icon.tabIndex = -1;
    icon.setAttribute('aria-label', 'Open calendar');
    icon.innerHTML = '<i class="fa fa-calendar-days" aria-hidden="true"></i>';

    control.appendChild(input);
    control.appendChild(icon);
    root.appendChild(control);

    const panel = this.buildPanel();
    document.body.appendChild(panel);

    this.rootElement = root;
    this.controlElement = control;
    this.inputElement = input;
    this.iconButton = icon;
    this.panelElement = panel;

    this.$element = new d(root);
    this.applyStyles(root, this.option.style);

    this.applyDirection();
    this.setDisabled(this.option.disabled);
    this.syncInput();

    // initialize() binds events once (via the base class)
    this.initialize();

    return this.$element;
  }

  // Sample
  public sample(): d {
    const value = new Date();
    value.setMonth(value.getMonth() - 1);
    return new devinuxDatePicker({
      value,
      calendar: 'persian',
      placeholder: 'انتخاب تاریخ شمسی',
      showToday: true
    }).render();
  }

  // Protected methods
  protected bindEvents(): void {
    if (!this.inputElement || !this.iconButton) return;

    this.inputElement.addEventListener('click', () => {
      if (this.option.openOnFocus) this.open();
    });
    this.inputElement.addEventListener('focus', () => {
      if (this.option.openOnFocus) this.open();
    });
    this.inputElement.addEventListener('keydown', (event: KeyboardEvent) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        this.open();
      } else if (event.key === 'Escape') {
        this.close();
      }
    });
    this.inputElement.addEventListener('change', () => {
      this.applyInputParse();
    });

    this.iconButton.addEventListener('click', (event: MouseEvent) => {
      event.preventDefault();
      if (this.option.disabled || this.option.readonly) return;
      this.toggle();
    });
  }

  /**
   * Override point called after the value or range changes (setValue, setRange,
   * setTime, picking, typing, clear and today). The default does nothing.
   */
  protected afterValueChange(): void {
    // Override in subclasses.
  }

  public destroy(): void {
    document.removeEventListener('pointerdown', this.onDocumentPointerDown, true);
    document.removeEventListener('keydown', this.onDocumentKeyDown, true);
    document.removeEventListener('scroll', this.onWindowScroll, true);
    window.removeEventListener('resize', this.onWindowResize);
    this.panelElement?.remove();
    this.opened = false;
    this.rootElement = null;
    this.controlElement = null;
    this.inputElement = null;
    this.iconButton = null;
    this.panelElement = null;
    this.headerElement = null;
    this.gridElement = null;
    this.monthSelect = null;
    this.yearSelect = null;
    this.todayButton = null;
    this.clearButton = null;
    this.timeRowElement = null;
    this.hourSelect = null;
    this.minuteSelect = null;
    super.destroy();
  }

  // Private methods
  private buildRootClasses(): string {
    return [
      'devinux-datepicker',
      this.option.disabled ? 'devinux-datepicker--disabled' : '',
      this.option.className || ''
    ]
      .filter(Boolean)
      .join(' ');
  }

  private applyDirection(): void {
    const rtl = this.option.rtl || this.option.dir === 'rtl';
    const dir = rtl ? 'rtl' : 'ltr';
    if (this.rootElement) {
      this.rootElement.dir = dir;
      this.rootElement.classList.toggle('devinux-datepicker--rtl', rtl);
    }
    if (this.panelElement) {
      this.panelElement.dir = dir;
      this.panelElement.classList.toggle('devinux-datepicker__panel--rtl', rtl);
    }
  }

  private buildPanel(): HTMLElement {
    const panel = document.createElement('div');
    panel.className = 'devinux-datepicker__panel';
    panel.hidden = true;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'false');

    const header = document.createElement('div');
    header.className = 'devinux-datepicker__header';

    const monthSelect = document.createElement('select');
    monthSelect.className = 'devinux-datepicker__select devinux-datepicker__select--month';
    monthSelect.setAttribute('aria-label', 'Month');

    const yearSelect = document.createElement('select');
    yearSelect.className = 'devinux-datepicker__select devinux-datepicker__select--year';
    yearSelect.setAttribute('aria-label', 'Year');

    const prevYearButton = this.buildNavButton('prev-year', 'fa fa-angle-double-right', 'Previous year');
    const prevButton = this.buildNavButton('prev', 'fa fa-angle-right', 'Previous month');
    const nextButton = this.buildNavButton('next', 'fa fa-angle-left', 'Next month');
    const nextYearButton = this.buildNavButton('next-year', 'fa fa-angle-double-left', 'Next year');

    header.appendChild(prevYearButton);
    header.appendChild(prevButton);
    header.appendChild(monthSelect);
    header.appendChild(yearSelect);
    header.appendChild(nextButton);
    header.appendChild(nextYearButton);
    panel.appendChild(header);

    const grid = document.createElement('div');
    grid.className = 'devinux-datepicker__grid';
    grid.setAttribute('role', 'grid');
    panel.appendChild(grid);

    const timeRow = document.createElement('div');
    timeRow.className = 'devinux-datepicker__time';
    timeRow.hidden = true;
    timeRow.setAttribute('role', 'group');
    timeRow.setAttribute('aria-label', 'Time');

    const hourSelect = document.createElement('select');
    hourSelect.className = 'devinux-datepicker__select devinux-datepicker__select--time';
    hourSelect.setAttribute('aria-label', 'Hour');

    const timeSeparator = document.createElement('span');
    timeSeparator.className = 'devinux-datepicker__time-sep';
    timeSeparator.textContent = ':';
    timeSeparator.setAttribute('aria-hidden', 'true');

    const minuteSelect = document.createElement('select');
    minuteSelect.className = 'devinux-datepicker__select devinux-datepicker__select--time';
    minuteSelect.setAttribute('aria-label', 'Minute');

    timeRow.appendChild(hourSelect);
    timeRow.appendChild(timeSeparator);
    timeRow.appendChild(minuteSelect);
    panel.appendChild(timeRow);

    const footer = document.createElement('div');
    footer.className = 'devinux-datepicker__footer';

    const today = document.createElement('button');
    today.type = 'button';
    today.className = 'devinux-datepicker__today';
    footer.appendChild(today);

    const clear = document.createElement('button');
    clear.type = 'button';
    clear.className = 'devinux-datepicker__clear';
    footer.appendChild(clear);

    panel.appendChild(footer);

    this.headerElement = header;
    this.gridElement = grid;
    this.monthSelect = monthSelect;
    this.yearSelect = yearSelect;
    this.todayButton = today;
    this.clearButton = clear;
    this.timeRowElement = timeRow;
    this.hourSelect = hourSelect;
    this.minuteSelect = minuteSelect;

    monthSelect.addEventListener('change', () => {
      const month = Number(monthSelect.value);
      if (Number.isInteger(month)) {
        this.viewMonth = month;
        this.renderHeader();
        this.renderGrid();
      }
    });

    yearSelect.addEventListener('change', () => {
      const year = Number(yearSelect.value);
      if (Number.isInteger(year)) {
        this.viewYear = year;
        this.renderHeader();
        this.renderGrid();
      }
    });

    prevYearButton.addEventListener('click', () => this.navigate('year', -1));
    prevButton.addEventListener('click', () => this.navigate('month', -1));
    nextButton.addEventListener('click', () => this.navigate('month', 1));
    nextYearButton.addEventListener('click', () => this.navigate('year', 1));

    today.addEventListener('click', () => this.today());
    clear.addEventListener('click', () => this.clear());

    hourSelect.addEventListener('change', () => {
      const hour = Number(hourSelect.value);
      const minute = Number(minuteSelect.value);
      if (Number.isInteger(hour) && Number.isInteger(minute)) {
        this.setTime(hour, minute);
      }
    });

    minuteSelect.addEventListener('change', () => {
      const hour = Number(hourSelect.value);
      const minute = Number(minuteSelect.value);
      if (Number.isInteger(hour) && Number.isInteger(minute)) {
        this.setTime(hour, minute);
      }
    });

    return panel;
  }

  private buildNavButton(action: string, iconClass: string, label: string): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `devinux-datepicker__nav devinux-datepicker__nav--${action}`;
    button.setAttribute('aria-label', label);
    button.title = label;
    button.innerHTML = `<i class="${iconClass}" aria-hidden="true"></i>`;
    return button;
  }

  private renderPanel(): void {
    this.renderHeader();
    this.renderFooter();
    this.renderGrid();
    this.renderTime();
  }

  private renderHeader(): void {
    if (!this.monthSelect || !this.yearSelect) return;

    const persian = this.option.calendar === 'persian';

    this.monthSelect.innerHTML = '';
    for (let m = 1; m <= 12; m += 1) {
      const name = persian ? JALALI_MONTHS[m - 1] : this.gregorianMonthName(m);
      const option = document.createElement('option');
      option.value = String(m);
      option.textContent = name;
      if (m === this.viewMonth) option.selected = true;
      this.monthSelect.appendChild(option);
    }

    const yearStart = this.viewYear - 60;
    const yearEnd = this.viewYear + 10;
    this.yearSelect.innerHTML = '';
    for (let y = yearStart; y <= yearEnd; y += 1) {
      const option = document.createElement('option');
      option.value = String(y);
      option.textContent = this.option.usePersianDigits && persian
        ? persianDigits(y)
        : String(y);
      if (y === this.viewYear) option.selected = true;
      this.yearSelect.appendChild(option);
    }
  }

  private renderFooter(): void {
    if (this.todayButton) {
      this.todayButton.textContent = this.option.todayText;
      this.todayButton.hidden = !this.option.showToday;
    }
    if (this.clearButton) {
      this.clearButton.textContent = this.option.clearText;
      this.clearButton.hidden = !this.option.clearable;
    }
  }

  private renderGrid(): void {
    const grid = this.gridElement;
    if (!grid) return;

    grid.innerHTML = '';

    const persian = this.option.calendar === 'persian';
    const weekdays = persian ? JALALI_WEEKDAYS : GREGORIAN_WEEKDAYS;
    const dayRows = document.createElement('div');
    dayRows.className = 'devinux-datepicker__days';
    dayRows.setAttribute('role', 'rowgroup');

    const weekdayRow = document.createElement('div');
    weekdayRow.className = 'devinux-datepicker__weekdays';
    weekdayRow.setAttribute('role', 'row');
    weekdays.forEach(name => {
      const cell = document.createElement('span');
      cell.className = 'devinux-datepicker__weekday';
      cell.textContent = name;
      weekdayRow.appendChild(cell);
    });
    grid.appendChild(weekdayRow);

    let first: Date;
    let length: number;
    let offset: number;

    if (persian) {
      first = jalaliToDate(this.viewYear, this.viewMonth, 1);
      length = jalaliMonthLength(this.viewYear, this.viewMonth);
      offset = (first.getDay() + 1) % 7; // Saturday-based
    } else {
      first = new Date(this.viewYear, this.viewMonth - 1, 1);
      length = new Date(this.viewYear, this.viewMonth, 0).getDate();
      offset = first.getDay(); // Sunday-based
    }

    const today = this.dayStart(new Date());
    const cells: DatePickerDayCell[] = [];

    let row: HTMLDivElement | null = null;

    for (let i = 0; i < offset; i += 1) {
      const blank = document.createElement('span');
      blank.className = 'devinux-datepicker__blank';
      blank.setAttribute('aria-hidden', 'true');
      if (i % 7 === 0) {
        row = this.startRow(dayRows);
      }
      row?.appendChild(blank);
    }

    for (let day = 1; day <= length; day += 1) {
      const index = offset + day - 1;
      if (index % 7 === 0) {
        row = this.startRow(dayRows);
      }
      const date = persian
        ? jalaliToDate(this.viewYear, this.viewMonth, day)
        : new Date(this.viewYear, this.viewMonth - 1, day);
      const disabled = this.isDisabled(date);

      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'devinux-datepicker__day';
      button.textContent = this.option.usePersianDigits ? persianDigits(day) : String(day);
      button.tabIndex = -1;

      if (this.option.range) {
        const start = this.rangeStart ? this.dayStart(this.rangeStart) : null;
        const end = this.rangeEnd ? this.dayStart(this.rangeEnd) : null;
        if (start && end && date.getTime() >= start.getTime() && date.getTime() <= end.getTime()) {
          button.classList.add('devinux-datepicker__day--in-range');
        }
        if (start && this.sameDay(date, start)) {
          button.classList.add('devinux-datepicker__day--range-start');
        }
        if (end && this.sameDay(date, end)) {
          button.classList.add('devinux-datepicker__day--range-end');
        }
        const hasRange = start && end && date.getTime() >= start.getTime() && date.getTime() <= end.getTime();
        button.setAttribute('aria-selected', hasRange ? 'true' : 'false');
      } else {
        if (this.sameDay(date, this.selected)) {
          button.classList.add('devinux-datepicker__day--selected');
          button.setAttribute('aria-selected', 'true');
        } else {
          button.setAttribute('aria-selected', 'false');
        }
      }

      if (this.sameDay(date, today)) {
        button.classList.add('devinux-datepicker__day--today');
      }
      if (disabled) {
        button.classList.add('devinux-datepicker__day--disabled');
        button.disabled = true;
      }
      button.dataset.date = date.toDateString();

      button.addEventListener('click', () => this.selectDate(date));
      button.addEventListener('focus', () => {
        this.focusedDate = date;
      });
      if (this.option.range) {
        button.addEventListener('mouseenter', () => {
          if (this.rangeStart && !this.rangeEnd) {
            this.applyRangePreview(date);
          }
        });
      }

      row?.appendChild(button);
      cells.push({ date, button });
    }

    if (this.option.range) {
      grid.addEventListener('mouseleave', () => this.applyRangePreview(null));
    }

    grid.appendChild(dayRows);
    this.dayCells = cells;
  }

  private startRow(dayRows: HTMLElement): HTMLDivElement {
    const row = document.createElement('div');
    row.className = 'devinux-datepicker__row';
    row.setAttribute('role', 'row');
    dayRows.appendChild(row);
    return row;
  }

  private dayCells: DatePickerDayCell[] = [];

  private navigate(axis: 'month' | 'year', delta: number): void {
    if (this.option.calendar === 'persian') {
      if (axis === 'year') {
        this.viewYear += delta;
      } else {
        this.viewMonth += delta;
        if (this.viewMonth > 12) {
          this.viewMonth = 1;
          this.viewYear += 1;
        } else if (this.viewMonth < 1) {
          this.viewMonth = 12;
          this.viewYear -= 1;
        }
      }
    } else {
      const current = new Date(this.viewYear, this.viewMonth - 1 + (axis === 'month' ? delta : 0), 1);
      if (axis === 'year') {
        this.viewYear += delta;
      } else {
        this.viewYear = current.getFullYear();
        this.viewMonth = current.getMonth() + 1;
      }
    }

    this.renderHeader();
    this.renderGrid();

    const focusTarget = this.focusedDate
      ? new Date(this.viewYear, this.viewMonth - 1, this.focusedDate.getDate())
      : null;
    const day = focusTarget
      ? this.dayCells.find(cell => this.sameDay(cell.date, focusTarget) && !cell.button.disabled)
      : this.dayCells.find(cell => !cell.button.disabled);
    if (day) {
      this.focusedDate = day.date;
      day.button.focus();
    }
  }

  private revealDate(date: Date, focus: boolean): void {
    if (this.option.calendar === 'persian') {
      const j = toJalaliDate(date);
      this.viewYear = j.jy;
      this.viewMonth = j.jm;
    } else {
      this.viewYear = date.getFullYear();
      this.viewMonth = date.getMonth() + 1;
    }

    this.renderHeader();
    this.renderGrid();

    const target = this.dayCells.find(cell => this.sameDay(cell.date, date) && !cell.button.disabled);
    if (target) {
      this.focusedDate = date;
      if (focus) {
        window.setTimeout(() => target.button.focus(), 0);
      }
      target.button.tabIndex = 0;
    }
  }

  private selectDate(date: Date): void {
    if (this.isDisabled(date)) return;

    if (this.option.range) {
      const target = this.applyPendingTime(date);
      if (!this.rangeStart || this.rangeEnd) {
        this.rangeStart = target;
        this.rangeEnd = null;
      } else {
        this.rangeEnd = target;
        this.sortRange();
      }

      this.applyRangePreview(null);
      this.seedView(target);
      this.syncInput();
      if (this.opened) {
        this.renderGrid();
        this.renderTime();
      }
      this.afterValueChange();

      this.fireRangeChange();
      this.option.onRangeSelect?.(this.getRange());
      this.trigger('range', { range: this.getRange() });

      if (this.option.closeOnRangeComplete && this.rangeEnd) {
        this.close();
      }
      return;
    }

    this.setValue(date);
    this.option.onSelect?.(this.getValue(), this.getValueText());
    this.trigger('select', { value: this.getValue(), formatted: this.getValueText() });

    if (this.option.closeOnSelect) {
      this.close();
    }
  }

  private isDisabled(date: Date): boolean {
    const day = this.dayStart(date);
    if (this.option.min && day.getTime() < this.option.min.getTime()) return true;
    if (this.option.max && day.getTime() > this.option.max.getTime()) return true;
    return false;
  }

  private formatRange(): string {
    const start = this.rangeStart ? this.formatValue(this.rangeStart) : '';
    const end = this.rangeEnd ? this.formatValue(this.rangeEnd) : '';
    if (!start && !end) return '';
    return start + this.option.rangeSeparator + end;
  }

  private sortRange(): void {
    if (this.rangeStart && this.rangeEnd && this.rangeEnd.getTime() < this.rangeStart.getTime()) {
      const swap = this.rangeStart;
      this.rangeStart = this.rangeEnd;
      this.rangeEnd = swap;
    }
  }

  private applyRangePreview(preview: Date | null): void {
    this.rangePreviewEnd = preview;
    const start = this.rangeStart ? this.dayStart(this.rangeStart) : null;
    const previewDay = preview ? this.dayStart(preview) : null;
    this.dayCells.forEach(cell => {
      let inside = false;
      let edge = false;
      if (previewDay && start) {
        const low = previewDay.getTime() < start.getTime() ? previewDay : start;
        const high = previewDay.getTime() < start.getTime() ? start : previewDay;
        inside = cell.date.getTime() >= low.getTime() && cell.date.getTime() <= high.getTime();
        edge = this.sameDay(cell.date, previewDay);
      }
      cell.button.classList.toggle('devinux-datepicker__day--in-preview', inside && !edge);
      cell.button.classList.toggle('devinux-datepicker__day--preview-edge', edge);
    });
  }

  private fireRangeChange(): void {
    this.option.onRangeChange?.(this.getRange());
    this.trigger('rangechange', { range: this.getRange() });
  }

  private activeTimeDate(): Date | null {
    if (this.option.range) return this.rangeEnd ?? this.rangeStart;
    return this.selected;
  }

  private seedPendingTime(date: Date | null): void {
    if (!this.option.showTime || !date) return;
    this.pendingTime = {
      hour: date.getHours(),
      minute: date.getMinutes(),
      second: date.getSeconds()
    };
  }

  private applyPendingTime(date: Date): Date {
    if (
      !this.option.showTime ||
      date.getHours() !== 0 ||
      date.getMinutes() !== 0 ||
      date.getSeconds() !== 0
    ) {
      return date;
    }
    const next = new Date(date);
    next.setHours(this.pendingTime.hour, this.pendingTime.minute, this.pendingTime.second, 0);
    return next;
  }

  private renderTime(): void {
    const hourSel = this.hourSelect;
    const minSel = this.minuteSelect;
    if (!hourSel || !minSel) return;

    if (this.timeRowElement) {
      this.timeRowElement.hidden = !this.option.showTime;
    }
    if (!this.option.showTime) return;

    const active = this.activeTimeDate();
    const hour = active ? active.getHours() : this.pendingTime.hour;
    const minute = active ? active.getMinutes() : this.pendingTime.minute;

    const pairs: Array<[HTMLSelectElement, number]> = [
      [hourSel, hour],
      [minSel, minute]
    ];
    pairs.forEach(([select, selectedValue], index) => {
      const count = index === 0 ? 24 : 60;
      const before = select.value;
      select.innerHTML = '';
      Array.from({ length: count }, (_, value) => value).forEach(value => {
        const option = document.createElement('option');
        option.value = String(value);
        const label = String(value).padStart(2, '0');
        option.textContent = this.option.usePersianDigits ? persianDigits(label) : label;
        select.appendChild(option);
      });
      select.value = String(Math.min(count - 1, Math.max(0, selectedValue)));
      // avoid double change when rebuilding with the same value
      if (before !== select.value) {
        select.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
  }

  private applyInputParse(): void {
    if (this.option.range) return;
    const input = this.inputElement;
    if (!input) return;

    const parsed = this.parseText(input.value);
    if (parsed) {
      if (this.isDisabled(parsed)) {
        this.syncInput();
        return;
      }
      this.setValue(parsed);
      this.fireChange();
    } else {
      this.syncInput();
    }
  }

  private parseText(text: string): Date | null {
    const cleaned = toLatinDigits(text.trim());
    const match = cleaned.match(
      /^(\d{2,4})\s*[\/\-.]\s*(\d{1,2})\s*[\/\-.]\s*(\d{1,2})(?:\s+(\d{1,2}):(\d{1,2}))?$/
    );
    if (!match) return null;

    const a = Number(match[1]);
    const b = Number(match[2]);
    const c = Number(match[3]);
    const hours = match[4] !== undefined ? Number(match[4]) : null;
    const minutes = match[5] !== undefined ? Number(match[5]) : null;

    let date: Date | null = null;

    if (this.option.calendar === 'persian') {
      if (isValidJalaliDate(a, b, c)) {
        date = jalaliToDate(a, b, c);
      }
    } else {
      if (b >= 1 && b <= 12) {
        const probe = new Date(a, b - 1, c);
        if (
          probe.getFullYear() === a &&
          probe.getMonth() === b - 1 &&
          probe.getDate() === c
        ) {
          date = this.dayStart(probe);
        }
      }
    }

    if (!date) return null;

    if (this.option.showTime) {
      const hh = hours === null ? this.pendingTime.hour : Math.min(23, Math.max(0, hours));
      const mm = minutes === null ? this.pendingTime.minute : Math.min(59, Math.max(0, minutes));
      date = new Date(date.getFullYear(), date.getMonth(), date.getDate(), hh, mm, 0);
    }
    return date;
  }

  private normaliseValue(value: Date | string | DatePickerRangeValue | null): Date | null {
    if (value === null || value === undefined || value === '') return null;
    if (value instanceof Date) {
      if (Number.isNaN(value.getTime())) return null;
      if (this.option.showTime) {
        return new Date(
          value.getFullYear(), value.getMonth(), value.getDate(),
          value.getHours(), value.getMinutes(), value.getSeconds()
        );
      }
      return this.dayStart(value);
    }
    if (typeof value === 'object') return null;

    return this.parseText(value);
  }

  private formatValue(date: Date | null): string {
    if (!date) return '';

    let text: string;
    if (this.option.calendar === 'persian') {
      const j = toJalaliDate(date);
      text = `${j.jy}/${String(j.jm).padStart(2, '0')}/${String(j.jd).padStart(2, '0')}`;
    } else {
      const y = date.getFullYear();
      const m = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      text = `${y}/${m}/${day}`;
    }

    if (this.option.showTime) {
      const hh = String(date.getHours()).padStart(2, '0');
      const mm = String(date.getMinutes()).padStart(2, '0');
      text += ' ' + hh + ':' + mm;
    }

    if (this.option.usePersianDigits) {
      text = persianDigits(text);
    }
    return text;
  }

  private syncInput(): void {
    if (this.inputElement) {
      this.inputElement.value = this.option.range ? this.formatRange() : this.formatValue(this.selected);
      this.inputElement.setAttribute('aria-expanded', this.opened ? 'true' : 'false');
    }
  }

  private positionPanel(): void {
    const root = this.rootElement;
    const panel = this.panelElement;
    if (!root || !panel) return;

    const rect = root.getBoundingClientRect();
    const viewportWidth = document.documentElement.clientWidth || window.innerWidth;
    const viewportHeight = document.documentElement.clientHeight || window.innerHeight;
    const panelWidth = panel.offsetWidth;
    const panelHeight = panel.offsetHeight;
    const gap = 6;
    const margin = 6;
    const rtl = this.option.rtl || this.option.dir === 'rtl';

    let targetLeft = rtl ? rect.right - panelWidth : rect.left;
    targetLeft = Math.max(margin, Math.min(targetLeft, viewportWidth - panelWidth - margin));

    const below =
      viewportHeight - rect.bottom >= panelHeight + gap ||
      rect.top < panelHeight + gap;
    const targetTop = below
      ? rect.bottom + gap
      : Math.max(margin, rect.top - panelHeight - gap);

    panel.classList.toggle('devinux-datepicker__panel--above', !below);
    panel.style.position = 'fixed';
    panel.style.left = Math.round(targetLeft) + 'px';
    panel.style.top = Math.round(targetTop) + 'px';
    panel.style.bottom = 'auto';
  }

  private fireChange(): void {
    this.option.onChange?.(this.getValue(), this.getValueText());
    this.trigger('change', { value: this.getValue(), formatted: this.getValueText() });
  }

  private sameView(a: Date, b: Date): boolean {
    if (this.option.calendar === 'persian') {
      const ja = toJalaliDate(a);
      const jb = toJalaliDate(b);
      return ja.jy === jb.jy && ja.jm === jb.jm;
    }
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
  }

  private dayStart(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  private sameDay(a: Date | null, b: Date | null): boolean {
    return !!a && !!b && a.getTime() === this.dayStart(b).getTime();
  }

  private seedView(date: Date): void {
    if (this.option.calendar === 'persian') {
      const j = toJalaliDate(date);
      this.viewYear = j.jy;
      this.viewMonth = j.jm;
    } else {
      this.viewYear = date.getFullYear();
      this.viewMonth = date.getMonth() + 1;
    }
  }

  private gregorianMonthName(month: number): string {
    const names = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    return names[month - 1] ?? String(month);
  }

  // Static factory methods
  public static create(option?: Partial<devinuxDatePickerOption>): devinuxDatePicker {
    return new devinuxDatePicker(option);
  }

  public static persian(option?: Partial<devinuxDatePickerOption>): devinuxDatePicker {
    return new devinuxDatePicker({ ...option, calendar: 'persian' });
  }

  public static gregorian(option?: Partial<devinuxDatePickerOption>): devinuxDatePicker {
    return new devinuxDatePicker({ ...option, calendar: 'gregorian', rtl: false });
  }

  public static rtl(option?: Partial<devinuxDatePickerOption>): devinuxDatePicker {
    return new devinuxDatePicker({ ...option, rtl: true });
  }
}