// Devinux UI Toolkit - NotifyCenter Component
import { devinux, d } from '../base/devinux.js';
// ============================================================================
// Option class
// ============================================================================
export class devinuxNotifyCenterOption {
    // Position (logical anchors)
    vertical = 'near';
    horizontal = 'far';
    // Default message
    type = 'info';
    source = 'system';
    icon = '';
    color = '';
    // Timing
    timeout = 5000;
    interval = 50;
    progress = true;
    pauseOnHover = true;
    // Behaviour
    isClosable = true;
    maxVisible = 5;
    target = null;
    // Appearance
    rtl = false;
    dir = 'auto';
    className = '';
    style = {};
    ariaLabel = 'Notifications';
    // Events
    onShow;
    onClose;
}
// ============================================================================
// Component
// ============================================================================
const NOTIFY_ANCHORS = ['near', 'center', 'far'];
const NOTIFY_TYPES = ['info', 'success', 'warning', 'danger', 'error', 'alert', 'system'];
const NOTIFY_ICONS = {
    info: 'circle-info',
    success: 'circle-check',
    warning: 'triangle-exclamation',
    danger: 'circle-xmark',
    error: 'circle-xmark',
    alert: 'bell',
    system: 'gear'
};
const NOTIFY_ALERT_TYPES = ['warning', 'danger', 'error', 'alert'];
const NOTIFY_EXIT_MS = 180;
let sharedNotifyCenter = null;
export class devinuxNotifyCenter extends devinux {
    // Options
    option = new devinuxNotifyCenterOption();
    // State
    records = new Map();
    sequence = 0;
    appliedClassName = '';
    // Constructor
    constructor(option) {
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
    setVertical(vertical) {
        this.option.vertical = this.normalizeAnchor(vertical, this.option.vertical);
        this.refresh();
        return this;
    }
    getVertical() {
        return this.option.vertical;
    }
    setHorizontal(horizontal) {
        this.option.horizontal = this.normalizeAnchor(horizontal, this.option.horizontal);
        this.refresh();
        return this;
    }
    getHorizontal() {
        return this.option.horizontal;
    }
    setPosition(vertical, horizontal) {
        this.option.vertical = this.normalizeAnchor(vertical, this.option.vertical);
        this.option.horizontal = this.normalizeAnchor(horizontal, this.option.horizontal);
        this.refresh();
        return this;
    }
    setTimeout(timeout) {
        if (Number.isFinite(timeout)) {
            this.option.timeout = Math.max(0, Math.round(timeout));
        }
        return this;
    }
    getTimeout() {
        return this.option.timeout;
    }
    setInterval(interval) {
        if (Number.isFinite(interval)) {
            this.option.interval = Math.max(16, Math.round(interval));
        }
        return this;
    }
    getInterval() {
        return this.option.interval;
    }
    setProgress(progress) {
        this.option.progress = progress;
        return this;
    }
    getProgress() {
        return this.option.progress;
    }
    setPauseOnHover(pause) {
        this.option.pauseOnHover = pause;
        return this;
    }
    getPauseOnHover() {
        return this.option.pauseOnHover;
    }
    setIsClosable(isClosable) {
        this.option.isClosable = isClosable;
        return this;
    }
    getIsClosable() {
        return this.option.isClosable;
    }
    setMaxVisible(maxVisible) {
        if (Number.isFinite(maxVisible)) {
            this.option.maxVisible = Math.max(1, Math.floor(maxVisible));
            this.enforceMaxVisible();
        }
        return this;
    }
    getMaxVisible() {
        return this.option.maxVisible;
    }
    setType(type) {
        this.option.type = this.normalizeType(type, this.option.type);
        return this;
    }
    getType() {
        return this.option.type;
    }
    setSource(source) {
        this.option.source = this.normalizeSource(source);
        return this;
    }
    getSource() {
        return this.option.source;
    }
    setRtl(rtl) {
        this.option.rtl = rtl;
        this.option.dir = rtl ? 'rtl' : 'ltr';
        this.refresh();
        return this;
    }
    getRtl() {
        return this.option.rtl;
    }
    // Public Methods
    notify(input) {
        const normalized = typeof input === 'string' ? { text: input } : input;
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
        const record = {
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
    success(text, option) {
        return this.notify({ ...(option ?? {}), text, type: 'success' });
    }
    info(text, option) {
        return this.notify({ ...(option ?? {}), text, type: 'info' });
    }
    warning(text, option) {
        return this.notify({ ...(option ?? {}), text, type: 'warning' });
    }
    error(text, option) {
        return this.notify({ ...(option ?? {}), text, type: 'error' });
    }
    danger(text, option) {
        return this.notify({ ...(option ?? {}), text, type: 'danger' });
    }
    alert(text, option) {
        return this.notify({ ...(option ?? {}), text, type: 'alert' });
    }
    system(text, option) {
        return this.notify({ ...(option ?? {}), text, source: 'system', type: 'system' });
    }
    user(text, option) {
        return this.notify({ ...(option ?? {}), text, source: 'user' });
    }
    close(id, reason = 'api') {
        const record = this.records.get(id);
        if (!record || record.closing)
            return false;
        this.dismiss(record, reason);
        return true;
    }
    closeAll(reason = 'api') {
        Array.from(this.records.values()).forEach(record => {
            if (!record.closing) {
                this.dismiss(record, reason);
            }
        });
    }
    getMessage(id) {
        const record = this.records.get(id);
        return record && !record.closing ? this.toMessage(record) : null;
    }
    getMessages() {
        return Array.from(this.records.values())
            .filter(record => !record.closing)
            .map(record => this.toMessage(record));
    }
    count() {
        let total = 0;
        this.records.forEach(record => {
            if (!record.closing)
                total += 1;
        });
        return total;
    }
    mount(target) {
        if (!this.element) {
            this.render();
        }
        if (!this.element)
            return this;
        const host = this.resolveTarget(target ?? this.option.target ?? document.body);
        if (host) {
            host.appendChild(this.element);
        }
        return this;
    }
    refresh() {
        if (!this.element)
            return;
        this.applyRootState();
        this.applyStyles(this.element, this.option.style);
    }
    // Render
    render() {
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
                if (record.element)
                    root.appendChild(record.element);
            });
            if (previous && previous.parentNode) {
                previous.parentNode.replaceChild(root, previous);
            }
        }
        this.initialize();
        return $el;
    }
    // Sample
    sample() {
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
    bindEvents() {
        // Notifications bind their own listeners when created.
    }
    destroy() {
        Array.from(this.records.values()).forEach(record => {
            const reason = record.closing && record.closeReason ? record.closeReason : 'destroy';
            this.finalize(record, reason);
        });
        super.destroy();
    }
    // Private Methods
    isRtl() {
        return this.option.rtl || this.option.dir === 'rtl';
    }
    normalizeAnchor(value, fallback) {
        return NOTIFY_ANCHORS.includes(value) ? value : fallback;
    }
    normalizeType(value, fallback) {
        return NOTIFY_TYPES.includes(value) ? value : fallback;
    }
    normalizeSource(value) {
        return value === 'user' ? 'user' : 'system';
    }
    normalizeIcon(icon) {
        return (icon ?? '').trim().replace(/^fa-/, '');
    }
    resolveTimeout(value) {
        const raw = typeof value === 'number' && Number.isFinite(value) ? value : this.option.timeout;
        const safe = Number.isFinite(raw) ? raw : 5000;
        return Math.max(0, Math.round(safe));
    }
    resolveInterval(value) {
        const raw = typeof value === 'number' && Number.isFinite(value) ? value : this.option.interval;
        const safe = Number.isFinite(raw) ? raw : 50;
        return Math.max(16, Math.round(safe));
    }
    resolveId(id) {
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
    resolveTarget(target) {
        if (target instanceof HTMLElement) {
            return target;
        }
        if (typeof target === 'string' && target.trim()) {
            const found = document.querySelector(target.trim());
            if (found)
                return found;
        }
        return document.body;
    }
    rootClassName() {
        return [
            'devinux-notifycenter',
            `devinux-notifycenter--v-${this.option.vertical}`,
            `devinux-notifycenter--h-${this.option.horizontal}`,
            this.isRtl() ? 'devinux-notifycenter--rtl' : ''
        ].filter(Boolean).join(' ');
    }
    dirAttribute() {
        if (this.isRtl())
            return ' dir="rtl"';
        if (this.option.dir === 'ltr' || this.option.dir === 'rtl') {
            return ` dir="${this.option.dir}"`;
        }
        return '';
    }
    applyRootState() {
        const root = this.element;
        if (!root)
            return;
        if (this.appliedClassName) {
            this.appliedClassName.split(/\s+/).filter(Boolean).forEach(name => root.classList.remove(name));
        }
        this.appliedClassName = this.option.className ?? '';
        this.appliedClassName.split(/\s+/).filter(Boolean).forEach(name => root.classList.add(name));
        NOTIFY_ANCHORS.forEach(anchor => {
            root.classList.remove(`devinux-notifycenter--v-${anchor}`, `devinux-notifycenter--h-${anchor}`);
        });
        root.classList.add(`devinux-notifycenter--v-${this.option.vertical}`, `devinux-notifycenter--h-${this.option.horizontal}`);
        const rtl = this.isRtl();
        root.classList.toggle('devinux-notifycenter--rtl', rtl);
        if (rtl) {
            root.setAttribute('dir', 'rtl');
        }
        else if (this.option.dir === 'ltr' || this.option.dir === 'rtl') {
            root.setAttribute('dir', this.option.dir);
        }
        else {
            root.removeAttribute('dir');
        }
        root.setAttribute('aria-label', this.option.ariaLabel);
    }
    createItemElement(record) {
        const item = document.createElement('div');
        const classes = [
            'devinux-notifycenter__item',
            `devinux-notifycenter__item--${record.type}`
        ];
        if (record.source === 'user')
            classes.push('devinux-notifycenter__item--user');
        if (record.title)
            classes.push('devinux-notifycenter__item--titled');
        if (record.onClick)
            classes.push('devinux-notifycenter__item--clickable');
        if (record.progress && record.timeout > 0)
            classes.push('devinux-notifycenter__item--progress');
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
    startTimer(record) {
        if (record.timeout <= 0)
            return;
        record.remaining = record.timeout;
        record.lastTick = performance.now();
        record.timerId = window.setInterval(() => this.tick(record), Math.max(16, record.interval));
    }
    tick(record) {
        if (record.closing)
            return;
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
    stopTimer(record) {
        if (record.timerId !== null) {
            window.clearInterval(record.timerId);
            record.timerId = null;
        }
    }
    dismiss(record, reason) {
        if (record.closing)
            return;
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
    finalize(record, reason) {
        if (!this.records.has(record.id))
            return;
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
    enforceMaxVisible() {
        const rawLimit = Number.isFinite(this.option.maxVisible) ? Math.floor(this.option.maxVisible) : 5;
        const limit = Math.max(1, rawLimit);
        const active = Array.from(this.records.values()).filter(record => !record.closing);
        while (active.length > limit) {
            const oldest = active.shift();
            if (oldest)
                this.dismiss(oldest, 'maxVisible');
        }
    }
    toMessage(record) {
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
    static create(option) {
        return new devinuxNotifyCenter(option);
    }
    static rtl(option) {
        return new devinuxNotifyCenter({ ...option, rtl: true });
    }
    static shared(option) {
        if (!sharedNotifyCenter) {
            sharedNotifyCenter = new devinuxNotifyCenter(option);
        }
        else if (option) {
            Object.assign(sharedNotifyCenter.option, option);
            sharedNotifyCenter.refresh();
        }
        return sharedNotifyCenter;
    }
    // Static convenience delegates
    static notify(input) {
        return devinuxNotifyCenter.shared().notify(input);
    }
    static success(text, option) {
        return devinuxNotifyCenter.shared().success(text, option);
    }
    static info(text, option) {
        return devinuxNotifyCenter.shared().info(text, option);
    }
    static warning(text, option) {
        return devinuxNotifyCenter.shared().warning(text, option);
    }
    static error(text, option) {
        return devinuxNotifyCenter.shared().error(text, option);
    }
    static danger(text, option) {
        return devinuxNotifyCenter.shared().danger(text, option);
    }
    static alert(text, option) {
        return devinuxNotifyCenter.shared().alert(text, option);
    }
    static system(text, option) {
        return devinuxNotifyCenter.shared().system(text, option);
    }
    static user(text, option) {
        return devinuxNotifyCenter.shared().user(text, option);
    }
    static close(id, reason = 'api') {
        return devinuxNotifyCenter.shared().close(id, reason);
    }
    static closeAll(reason = 'api') {
        devinuxNotifyCenter.shared().closeAll(reason);
    }
}
//# sourceMappingURL=devinuxNotifyCenter.js.map