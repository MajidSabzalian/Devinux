// Devinux UI Toolkit - NotifyCenter Component
import { devinux, d } from '../base/devinux.js';

/**
 * DEVINUX COMPONENT INSTRUCTIONS
 *
 * Latest Changes:
 * - Added the NotifyCenter component (devinuxNotifyCenter), a single hub that every
 *   system message (toast, alert, warning, error, ...) flows through.
 * - Added screen placement with logical anchors: `vertical` (near = top, center,
 *   far = bottom) and `horizontal` (near = inline-start, center, far = inline-end).
 * - Added per-message options: type, source (system/user), title, text, icon,
 *   color, timeout, interval, progress, isClosable and callbacks.
 * - Added a JS driven progress bar/countdown with pause on hover, max visible
 *   overflow handling and an exit animation.
 * - Added close/closeAll/getMessage/getMessages/count/mount/refresh APIs and
 *   static factories, a shared singleton and static convenience delegates.
 * - Added RTL support and light/dark theme styling through existing design tokens.
 *
 * Requirements:
 * - Keep devinuxNotifyCenterOption defaults so the component works without options.
 * - Keep the public API (notify, success, info, warning, error, danger, alert,
 *   system, user, close, closeAll, getMessage, getMessages, count, mount, refresh,
 *   render, sample, destroy, static factories and shared delegates).
 * - Keep internal helpers private and keep the class member order of the toolkit.
 * - Message text is always inserted with textContent, never as raw HTML.
 */

// ============================================================================
// Types
// ============================================================================

export type NotifyType = 'info' | 'success' | 'warning' | 'danger' | 'error' | 'alert' | 'system';

export type NotifySource = 'system' | 'user';

export type NotifyAnchor = 'near' | 'center' | 'far';

export type NotifyCloseReason = 'button' | 'timeout' | 'api' | 'maxVisible' | 'destroy';

export interface NotifyMessageInput {
  /** Optional stable id. Generated automatically when omitted. */
  id?: string;
  /** Visual type; also selects the default icon and accent color. */
  type?: NotifyType;
  /** Whether the message came from the system or from the user. */
  source?: NotifySource;
  /** Body text of the notification. */
  text?: string;
  /** Optional bold title shown above the text. */
  title?: string;
  /** Font Awesome icon name without the `fa-` prefix. Defaults per type. */
  icon?: string;
  /** Custom accent color (CSS color) overriding the type color. */
  color?: string;
  /** Visible duration in milliseconds. 0 keeps the message until closed. */
  timeout?: number;
  /** Progress/countdown tick step in milliseconds (minimum 16). */
  interval?: number;
  /** Shows the countdown progress bar when timeout is greater than 0. */
  progress?: boolean;
  /** Shows the close button. */
  isClosable?: boolean;
  /** Called when the notification body is clicked. */
  onClick?: (message: NotifyMessage, event: MouseEvent) => void;
  /** Called after the notification is removed. */
  onClose?: (message: NotifyMessage, reason: NotifyCloseReason) => void;
}

export interface NotifyMessage {
  id: string;
  type: NotifyType;
  source: NotifySource;
  text: string;
  title: string;
  icon: string;
  color: string;
  timeout: number;
  interval: number;
  progress: boolean;
  isClosable: boolean;
  createdAt: number;
  element: HTMLElement | null;
  onClick?: (message: NotifyMessage, event: MouseEvent) => void;
  onClose?: (message: NotifyMessage, reason: NotifyCloseReason) => void;
}

/** Runtime record kept for every active notification. */
interface NotifyRecord extends NotifyMessage {
  remaining: number;
  lastTick: number;
  timerId: number | null;
  exitTimerId: number | null;
  paused: boolean;
  closing: boolean;
  closeReason: NotifyCloseReason | null;
  fill: HTMLElement | null;
}

// ============================================================================
// Option class
// ============================================================================

export class devinuxNotifyCenterOption {
  // Position (logical anchors)
  public vertical: NotifyAnchor = 'near';
  public horizontal: NotifyAnchor = 'far';

  // Default message
  public type: NotifyType = 'info';
  public source: NotifySource = 'system';
  public icon: string = '';
  public color: string = '';

  // Timing
  public timeout: number = 5000;
  public interval: number = 50;
  public progress: boolean = true;
  public pauseOnHover: boolean = true;

  // Behaviour
  public isClosable: boolean = true;
  public maxVisible: number = 5;
  public target: HTMLElement | string | null = null;

  // Appearance
  public rtl: boolean = false;
  public dir: 'ltr' | 'rtl' | 'auto' = 'auto';
  public className: string = '';
  public style: Record<string, string> = {};
  public ariaLabel: string = 'Notifications';

  // Events
  public onShow?: (message: NotifyMessage) => void;
  public onClose?: (message: NotifyMessage, reason: NotifyCloseReason) => void;
}

// ============================================================================
// Component
// ============================================================================

const NOTIFY_ANCHORS: NotifyAnchor[] = ['near', 'center', 'far'];

const NOTIFY_TYPES: NotifyType[] = ['info', 'success', 'warning', 'danger', 'error', 'alert', 'system'];

const NOTIFY_ICONS: Record<NotifyType, string> = {
  info: 'circle-info',
  success: 'circle-check',
  warning: 'triangle-exclamation',
  danger: 'circle-xmark',
  error: 'circle-xmark',
  alert: 'bell',
  system: 'gear'
};

const NOTIFY_ALERT_TYPES: NotifyType[] = ['warning', 'danger', 'error', 'alert'];

const NOTIFY_EXIT_MS = 180;

let sharedNotifyCenter: devinuxNotifyCenter | null = null;

export class devinuxNotifyCenter extends devinux {
  // Options
  public option: devinuxNotifyCenterOption = new devinuxNotifyCenterOption();

  // State
  private records: Map<string, NotifyRecord> = new Map();
  private sequence: number = 0;
  private appliedClassName: string = '';

  // Constructor
  public constructor(option?: Partial<devinuxNotifyCenterOption>) {
    super('notifycenter');

    if (option) {
      Object.assign(this.option, option);
    }

    this.option.vertical = this.normalizeAnchor(this.option.vertical, 'near');
    this.option.horizontal = this.normalizeAnchor(this.option.horizontal, 'far');
    this.option.type = this.normalizeType(this.option.type, 'info');
    this.option.source = this.normalizeSource(this.option.source);
  }

  // Setters & Getters
  public setVertical(vertical: NotifyAnchor): this {
    this.option.vertical = this.normalizeAnchor(vertical, this.option.vertical);
    this.refresh();
    return this;
  }

  public getVertical(): NotifyAnchor {
    return this.option.vertical;
  }

  public setHorizontal(horizontal: NotifyAnchor): this {
    this.option.horizontal = this.normalizeAnchor(horizontal, this.option.horizontal);
    this.refresh();
    return this;
  }

  public getHorizontal(): NotifyAnchor {
    return this.option.horizontal;
  }

  public setPosition(vertical: NotifyAnchor, horizontal: NotifyAnchor): this {
    this.option.vertical = this.normalizeAnchor(vertical, this.option.vertical);
    this.option.horizontal = this.normalizeAnchor(horizontal, this.option.horizontal);
    this.refresh();
    return this;
  }

  public setTimeout(timeout: number): this {
    if (Number.isFinite(timeout)) {
      this.option.timeout = Math.max(0, Math.round(timeout));
    }
    return this;
  }

  public getTimeout(): number {
    return this.option.timeout;
  }

  public setInterval(interval: number): this {
    if (Number.isFinite(interval)) {
      this.option.interval = Math.max(16, Math.round(interval));
    }
    return this;
  }

  public getInterval(): number {
    return this.option.interval;
  }

  public setProgress(progress: boolean): this {
    this.option.progress = progress;
    return this;
  }

  public getProgress(): boolean {
    return this.option.progress;
  }

  public setPauseOnHover(pause: boolean): this {
    this.option.pauseOnHover = pause;
    return this;
  }

  public getPauseOnHover(): boolean {
    return this.option.pauseOnHover;
  }

  public setIsClosable(isClosable: boolean): this {
    this.option.isClosable = isClosable;
    return this;
  }

  public getIsClosable(): boolean {
    return this.option.isClosable;
  }

  public setMaxVisible(maxVisible: number): this {
    if (Number.isFinite(maxVisible)) {
      this.option.maxVisible = Math.max(1, Math.floor(maxVisible));
      this.enforceMaxVisible();
    }
    return this;
  }

  public getMaxVisible(): number {
    return this.option.maxVisible;
  }

  public setType(type: NotifyType): this {
    this.option.type = this.normalizeType(type, this.option.type);
    return this;
  }

  public getType(): NotifyType {
    return this.option.type;
  }

  public setSource(source: NotifySource): this {
    this.option.source = this.normalizeSource(source);
    return this;
  }

  public getSource(): NotifySource {
    return this.option.source;
  }

  public setRtl(rtl: boolean): this {
    this.option.rtl = rtl;
    this.option.dir = rtl ? 'rtl' : 'ltr';
    this.refresh();
    return this;
  }

  public getRtl(): boolean {
    return this.option.rtl;
  }

  // Public Methods
  public notify(input: NotifyMessageInput | string): string {
    const normalized: NotifyMessageInput = typeof input === 'string' ? { text: input } : input;

    if (!this.element) {
      this.render();
    }

    if (!this.element) {
      return '';
    }

    if (!this.element.isConnected) {
      this.mount();
    }

    const type = this.normalizeType(normalized.type ?? this.option.type, 'info');
    const source = this.normalizeSource(normalized.source ?? this.option.source);
    const timeout = this.resolveTimeout(normalized.timeout);
    const interval = this.resolveInterval(normalized.interval);
    const icon = this.normalizeIcon(normalized.icon) || NOTIFY_ICONS[type];
    const id = this.resolveId(normalized.id);

    const record: NotifyRecord = {
      id,
      type,
      source,
      text: normalized.text ?? '',
      title: normalized.title ?? '',
      icon,
      color: normalized.color ?? this.option.color ?? '',
      timeout,
      interval,
      progress: normalized.progress ?? this.option.progress,
      isClosable: normalized.isClosable ?? this.option.isClosable,
      createdAt: Date.now(),
      element: null,
      onClick: normalized.onClick,
      onClose: normalized.onClose,
      remaining: timeout,
      lastTick: performance.now(),
      timerId: null,
      exitTimerId: null,
      paused: false,
      closing: false,
      closeReason: null,
      fill: null
    };

    const item = this.createItemElement(record);
    record.element = item;

    this.element.appendChild(item);
    this.records.set(record.id, record);
    this.enforceMaxVisible();
    this.startTimer(record);

    const message = this.toMessage(record);
    this.option.onShow?.(message);
    this.trigger('show', message);

    return record.id;
  }

  public success(text: string, option?: NotifyMessageInput): string {
    return this.notify({ ...(option ?? {}), text, type: 'success' });
  }

  public info(text: string, option?: NotifyMessageInput): string {
    return this.notify({ ...(option ?? {}), text, type: 'info' });
  }

  public warning(text: string, option?: NotifyMessageInput): string {
    return this.notify({ ...(option ?? {}), text, type: 'warning' });
  }

  public error(text: string, option?: NotifyMessageInput): string {
    return this.notify({ ...(option ?? {}), text, type: 'error' });
  }

  public danger(text: string, option?: NotifyMessageInput): string {
    return this.notify({ ...(option ?? {}), text, type: 'danger' });
  }

  public alert(text: string, option?: NotifyMessageInput): string {
    return this.notify({ ...(option ?? {}), text, type: 'alert' });
  }

  public system(text: string, option?: NotifyMessageInput): string {
    return this.notify({ ...(option ?? {}), text, source: 'system', type: 'system' });
  }

  public user(text: string, option?: NotifyMessageInput): string {
    return this.notify({ ...(option ?? {}), text, source: 'user' });
  }

  public close(id: string, reason: NotifyCloseReason = 'api'): boolean {
    const record = this.records.get(id);
    if (!record || record.closing) return false;

    this.dismiss(record, reason);
    return true;
  }

  public closeAll(reason: NotifyCloseReason = 'api'): void {
    Array.from(this.records.values()).forEach(record => {
      if (!record.closing) {
        this.dismiss(record, reason);
      }
    });
  }

  public getMessage(id: string): NotifyMessage | null {
    const record = this.records.get(id);
    return record && !record.closing ? this.toMessage(record) : null;
  }

  public getMessages(): NotifyMessage[] {
    return Array.from(this.records.values())
      .filter(record => !record.closing)
      .map(record => this.toMessage(record));
  }

  public count(): number {
    let total = 0;
    this.records.forEach(record => {
      if (!record.closing) total += 1;
    });
    return total;
  }

  public mount(target?: HTMLElement | string): this {
    if (!this.element) {
      this.render();
    }

    if (!this.element) return this;

    const host = this.resolveTarget(target ?? this.option.target ?? document.body);
    if (host) {
      host.appendChild(this.element);
    }

    return this;
  }

  public refresh(): void {
    if (!this.element) return;

    this.applyRootState();
    this.applyStyles(this.element, this.option.style);
  }

  // Render
  public render(): d {
    const previous = this.element;

    const html = `<div
      id="${this.id}"
      class="${this.rootClassName()}"
      data-type="${this.classid}"
      role="region"
      aria-live="polite"
      aria-label="${this.escapeHtml(this.option.ariaLabel)}"${this.dirAttribute()}
    ></div>`;

    const $el = d.fromHtml(html);
    const root = $el.get(0) || null;

    this.$element = $el;
    this.element = root;

    if (root) {
      this.applyStyles(root, this.option.style);
      this.applyRootState();

      // Keep already created notifications when render() runs again.
      this.records.forEach(record => {
        if (record.element) root.appendChild(record.element);
      });

      if (previous && previous.parentNode) {
        previous.parentNode.replaceChild(root, previous);
      }
    }

    this.initialize();
    return $el;
  }

  // Sample
  public sample(): d {
    return new devinuxNotifyCenter({
      vertical: 'near',
      horizontal: 'far',
      type: 'info',
      source: 'system',
      timeout: 4000,
      progress: true,
      isClosable: true,
      maxVisible: 4
    }).render();
  }

  // Protected Methods
  protected bindEvents(): void {
    // Notifications bind their own listeners when created.
  }

  public destroy(): void {
    Array.from(this.records.values()).forEach(record => {
      const reason: NotifyCloseReason = record.closing && record.closeReason ? record.closeReason : 'destroy';
      this.finalize(record, reason);
    });

    super.destroy();
  }

  // Private Methods
  private isRtl(): boolean {
    return this.option.rtl || this.option.dir === 'rtl';
  }

  private normalizeAnchor(value: NotifyAnchor, fallback: NotifyAnchor): NotifyAnchor {
    return NOTIFY_ANCHORS.includes(value) ? value : fallback;
  }

  private normalizeType(value: NotifyType, fallback: NotifyType): NotifyType {
    return NOTIFY_TYPES.includes(value) ? value : fallback;
  }

  private normalizeSource(value: NotifySource): NotifySource {
    return value === 'user' ? 'user' : 'system';
  }

  private normalizeIcon(icon?: string): string {
    return (icon ?? '').trim().replace(/^fa-/, '');
  }

  private resolveTimeout(value?: number): number {
    const raw = typeof value === 'number' && Number.isFinite(value) ? value : this.option.timeout;
    const safe = Number.isFinite(raw) ? raw : 5000;
    return Math.max(0, Math.round(safe));
  }

  private resolveInterval(value?: number): number {
    const raw = typeof value === 'number' && Number.isFinite(value) ? value : this.option.interval;
    const safe = Number.isFinite(raw) ? raw : 50;
    return Math.max(16, Math.round(safe));
  }

  private resolveId(id?: string): string {
    let next = (id ?? '').trim();

    if (!next) {
      this.sequence += 1;
      next = `notify-${this.id}-${this.sequence}`;
    }

    const existing = this.records.get(next);
    if (existing) {
      this.finalize(existing, 'api');
    }

    return next;
  }

  private resolveTarget(target: HTMLElement | string | null): HTMLElement | null {
    if (target instanceof HTMLElement) {
      return target;
    }

    if (typeof target === 'string' && target.trim()) {
      const found = document.querySelector<HTMLElement>(target.trim());
      if (found) return found;
    }

    return document.body;
  }

  private rootClassName(): string {
    return [
      'devinux-notifycenter',
      `devinux-notifycenter--v-${this.option.vertical}`,
      `devinux-notifycenter--h-${this.option.horizontal}`,
      this.isRtl() ? 'devinux-notifycenter--rtl' : ''
    ].filter(Boolean).join(' ');
  }

  private dirAttribute(): string {
    if (this.isRtl()) return ' dir="rtl"';
    if (this.option.dir === 'ltr' || this.option.dir === 'rtl') {
      return ` dir="${this.option.dir}"`;
    }
    return '';
  }

  private applyRootState(): void {
    const root = this.element;
    if (!root) return;

    if (this.appliedClassName) {
      this.appliedClassName.split(/\s+/).filter(Boolean).forEach(name => root.classList.remove(name));
    }

    this.appliedClassName = this.option.className ?? '';
    this.appliedClassName.split(/\s+/).filter(Boolean).forEach(name => root.classList.add(name));

    NOTIFY_ANCHORS.forEach(anchor => {
      root.classList.remove(`devinux-notifycenter--v-${anchor}`, `devinux-notifycenter--h-${anchor}`);
    });

    root.classList.add(
      `devinux-notifycenter--v-${this.option.vertical}`,
      `devinux-notifycenter--h-${this.option.horizontal}`
    );

    const rtl = this.isRtl();
    root.classList.toggle('devinux-notifycenter--rtl', rtl);

    if (rtl) {
      root.setAttribute('dir', 'rtl');
    } else if (this.option.dir === 'ltr' || this.option.dir === 'rtl') {
      root.setAttribute('dir', this.option.dir);
    } else {
      root.removeAttribute('dir');
    }

    root.setAttribute('aria-label', this.option.ariaLabel);
  }

  private createItemElement(record: NotifyRecord): HTMLElement {
    const item = document.createElement('div');
    const classes = [
      'devinux-notifycenter__item',
      `devinux-notifycenter__item--${record.type}`
    ];

    if (record.source === 'user') classes.push('devinux-notifycenter__item--user');
    if (record.title) classes.push('devinux-notifycenter__item--titled');
    if (record.onClick) classes.push('devinux-notifycenter__item--clickable');
    if (record.progress && record.timeout > 0) classes.push('devinux-notifycenter__item--progress');

    item.className = classes.join(' ');
    item.dataset.id = record.id;
    item.dataset.type = record.type;
    item.dataset.source = record.source;
    item.setAttribute('role', NOTIFY_ALERT_TYPES.includes(record.type) ? 'alert' : 'status');

    if (record.color) {
      item.style.setProperty('--notify-accent', record.color);
    }

    const iconWrap = document.createElement('span');
    iconWrap.className = 'devinux-notifycenter__icon';
    iconWrap.setAttribute('aria-hidden', 'true');

    const iconElement = document.createElement('i');
    iconElement.className = `fa fa-${record.icon}`;
    iconWrap.appendChild(iconElement);

    if (record.source === 'user') {
      const badge = document.createElement('span');
      badge.className = 'devinux-notifycenter__source';
      const badgeIcon = document.createElement('i');
      badgeIcon.className = 'fa fa-user';
      badge.appendChild(badgeIcon);
      iconWrap.appendChild(badge);
    }

    const body = document.createElement('div');
    body.className = 'devinux-notifycenter__body';

    if (record.title) {
      const title = document.createElement('div');
      title.className = 'devinux-notifycenter__title';
      title.textContent = record.title;
      body.appendChild(title);
    }

    if (record.text) {
      const text = document.createElement('div');
      text.className = 'devinux-notifycenter__text';
      text.textContent = record.text;
      body.appendChild(text);
    }

    item.append(iconWrap, body);

    if (record.isClosable) {
      const closeButton = document.createElement('button');
      closeButton.type = 'button';
      closeButton.className = 'devinux-notifycenter__close';
      closeButton.setAttribute('aria-label', 'Close notification');
      closeButton.title = 'Close';

      const closeIcon = document.createElement('i');
      closeIcon.className = 'fa fa-xmark';
      closeIcon.setAttribute('aria-hidden', 'true');
      closeButton.appendChild(closeIcon);

      closeButton.addEventListener('click', event => {
        event.stopPropagation();
        this.close(record.id, 'button');
      });

      item.appendChild(closeButton);
    }

    if (record.progress && record.timeout > 0) {
      const progress = document.createElement('div');
      progress.className = 'devinux-notifycenter__progress';
      progress.setAttribute('aria-hidden', 'true');

      const fill = document.createElement('div');
      fill.className = 'devinux-notifycenter__progress-fill';
      fill.style.width = '100%';
      progress.appendChild(fill);

      item.appendChild(progress);
      record.fill = fill;
    }

    if (record.onClick) {
      item.addEventListener('click', event => {
        record.onClick?.(this.toMessage(record), event);
      });
    }

    if (this.option.pauseOnHover && record.timeout > 0) {
      item.addEventListener('mouseenter', () => {
        record.paused = true;
      });

      item.addEventListener('mouseleave', () => {
        record.paused = false;
        record.lastTick = performance.now();
      });
    }

    return item;
  }

  private startTimer(record: NotifyRecord): void {
    if (record.timeout <= 0) return;

    record.remaining = record.timeout;
    record.lastTick = performance.now();
    record.timerId = window.setInterval(() => this.tick(record), Math.max(16, record.interval));
  }

  private tick(record: NotifyRecord): void {
    if (record.closing) return;

    const now = performance.now();

    if (record.paused) {
      record.lastTick = now;
      return;
    }

    const delta = Math.max(0, now - record.lastTick);
    record.lastTick = now;
    record.remaining = Math.max(0, record.remaining - delta);

    if (record.fill) {
      const ratio = record.timeout > 0 ? record.remaining / record.timeout : 0;
      const clamped = Math.max(0, Math.min(1, ratio));
      record.fill.style.width = `${clamped * 100}%`;
    }

    if (record.remaining <= 0) {
      this.dismiss(record, 'timeout');
    }
  }

  private stopTimer(record: NotifyRecord): void {
    if (record.timerId !== null) {
      window.clearInterval(record.timerId);
      record.timerId = null;
    }
  }

  private dismiss(record: NotifyRecord, reason: NotifyCloseReason): void {
    if (record.closing) return;

    record.closing = true;
    record.closeReason = reason;
    this.stopTimer(record);

    if (reason === 'maxVisible' || reason === 'destroy') {
      this.finalize(record, reason);
      return;
    }

    record.element?.classList.add('devinux-notifycenter__item--leaving');
    record.exitTimerId = window.setTimeout(() => {
      record.exitTimerId = null;
      this.finalize(record, reason);
    }, NOTIFY_EXIT_MS);
  }

  private finalize(record: NotifyRecord, reason: NotifyCloseReason): void {
    if (!this.records.has(record.id)) return;

    this.stopTimer(record);

    if (record.exitTimerId !== null) {
      window.clearTimeout(record.exitTimerId);
      record.exitTimerId = null;
    }

    record.element?.remove();
    this.records.delete(record.id);

    const message = this.toMessage(record);
    record.onClose?.(message, reason);
    this.option.onClose?.(message, reason);
    this.trigger('close', { message, reason });
  }

  private enforceMaxVisible(): void {
    const rawLimit = Number.isFinite(this.option.maxVisible) ? Math.floor(this.option.maxVisible) : 5;
    const limit = Math.max(1, rawLimit);
    const active = Array.from(this.records.values()).filter(record => !record.closing);

    while (active.length > limit) {
      const oldest = active.shift();
      if (oldest) this.dismiss(oldest, 'maxVisible');
    }
  }

  private toMessage(record: NotifyRecord): NotifyMessage {
    return {
      id: record.id,
      type: record.type,
      source: record.source,
      text: record.text,
      title: record.title,
      icon: record.icon,
      color: record.color,
      timeout: record.timeout,
      interval: record.interval,
      progress: record.progress,
      isClosable: record.isClosable,
      createdAt: record.createdAt,
      element: record.element,
      onClick: record.onClick,
      onClose: record.onClose
    };
  }

  // Static factory methods
  public static create(option?: Partial<devinuxNotifyCenterOption>): devinuxNotifyCenter {
    return new devinuxNotifyCenter(option);
  }

  public static rtl(option?: Partial<devinuxNotifyCenterOption>): devinuxNotifyCenter {
    return new devinuxNotifyCenter({ ...option, rtl: true });
  }

  public static shared(option?: Partial<devinuxNotifyCenterOption>): devinuxNotifyCenter {
    if (!sharedNotifyCenter) {
      sharedNotifyCenter = new devinuxNotifyCenter(option);
    } else if (option) {
      Object.assign(sharedNotifyCenter.option, option);
      sharedNotifyCenter.refresh();
    }

    return sharedNotifyCenter;
  }

  // Static convenience delegates
  public static notify(input: NotifyMessageInput | string): string {
    return devinuxNotifyCenter.shared().notify(input);
  }

  public static success(text: string, option?: NotifyMessageInput): string {
    return devinuxNotifyCenter.shared().success(text, option);
  }

  public static info(text: string, option?: NotifyMessageInput): string {
    return devinuxNotifyCenter.shared().info(text, option);
  }

  public static warning(text: string, option?: NotifyMessageInput): string {
    return devinuxNotifyCenter.shared().warning(text, option);
  }

  public static error(text: string, option?: NotifyMessageInput): string {
    return devinuxNotifyCenter.shared().error(text, option);
  }

  public static danger(text: string, option?: NotifyMessageInput): string {
    return devinuxNotifyCenter.shared().danger(text, option);
  }

  public static alert(text: string, option?: NotifyMessageInput): string {
    return devinuxNotifyCenter.shared().alert(text, option);
  }

  public static system(text: string, option?: NotifyMessageInput): string {
    return devinuxNotifyCenter.shared().system(text, option);
  }

  public static user(text: string, option?: NotifyMessageInput): string {
    return devinuxNotifyCenter.shared().user(text, option);
  }

  public static close(id: string, reason: NotifyCloseReason = 'api'): boolean {
    return devinuxNotifyCenter.shared().close(id, reason);
  }

  public static closeAll(reason: NotifyCloseReason = 'api'): void {
    devinuxNotifyCenter.shared().closeAll(reason);
  }
}
