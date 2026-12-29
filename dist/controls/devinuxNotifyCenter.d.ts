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
export declare class devinuxNotifyCenterOption {
    vertical: NotifyAnchor;
    horizontal: NotifyAnchor;
    type: NotifyType;
    source: NotifySource;
    icon: string;
    color: string;
    timeout: number;
    interval: number;
    progress: boolean;
    pauseOnHover: boolean;
    isClosable: boolean;
    maxVisible: number;
    target: HTMLElement | string | null;
    rtl: boolean;
    dir: 'ltr' | 'rtl' | 'auto';
    className: string;
    style: Record<string, string>;
    ariaLabel: string;
    onShow?: (message: NotifyMessage) => void;
    onClose?: (message: NotifyMessage, reason: NotifyCloseReason) => void;
}
export declare class devinuxNotifyCenter extends devinux {
    option: devinuxNotifyCenterOption;
    private records;
    private sequence;
    private appliedClassName;
    constructor(option?: Partial<devinuxNotifyCenterOption>);
    setVertical(vertical: NotifyAnchor): this;
    getVertical(): NotifyAnchor;
    setHorizontal(horizontal: NotifyAnchor): this;
    getHorizontal(): NotifyAnchor;
    setPosition(vertical: NotifyAnchor, horizontal: NotifyAnchor): this;
    setTimeout(timeout: number): this;
    getTimeout(): number;
    setInterval(interval: number): this;
    getInterval(): number;
    setProgress(progress: boolean): this;
    getProgress(): boolean;
    setPauseOnHover(pause: boolean): this;
    getPauseOnHover(): boolean;
    setIsClosable(isClosable: boolean): this;
    getIsClosable(): boolean;
    setMaxVisible(maxVisible: number): this;
    getMaxVisible(): number;
    setType(type: NotifyType): this;
    getType(): NotifyType;
    setSource(source: NotifySource): this;
    getSource(): NotifySource;
    setRtl(rtl: boolean): this;
    getRtl(): boolean;
    notify(input: NotifyMessageInput | string): string;
    success(text: string, option?: NotifyMessageInput): string;
    info(text: string, option?: NotifyMessageInput): string;
    warning(text: string, option?: NotifyMessageInput): string;
    error(text: string, option?: NotifyMessageInput): string;
    danger(text: string, option?: NotifyMessageInput): string;
    alert(text: string, option?: NotifyMessageInput): string;
    system(text: string, option?: NotifyMessageInput): string;
    user(text: string, option?: NotifyMessageInput): string;
    close(id: string, reason?: NotifyCloseReason): boolean;
    closeAll(reason?: NotifyCloseReason): void;
    getMessage(id: string): NotifyMessage | null;
    getMessages(): NotifyMessage[];
    count(): number;
    mount(target?: HTMLElement | string): this;
    refresh(): void;
    render(): d;
    sample(): d;
    protected bindEvents(): void;
    destroy(): void;
    private isRtl;
    private normalizeAnchor;
    private normalizeType;
    private normalizeSource;
    private normalizeIcon;
    private resolveTimeout;
    private resolveInterval;
    private resolveId;
    private resolveTarget;
    private rootClassName;
    private dirAttribute;
    private applyRootState;
    private createItemElement;
    private startTimer;
    private tick;
    private stopTimer;
    private dismiss;
    private finalize;
    private enforceMaxVisible;
    private toMessage;
    static create(option?: Partial<devinuxNotifyCenterOption>): devinuxNotifyCenter;
    static rtl(option?: Partial<devinuxNotifyCenterOption>): devinuxNotifyCenter;
    static shared(option?: Partial<devinuxNotifyCenterOption>): devinuxNotifyCenter;
    static notify(input: NotifyMessageInput | string): string;
    static success(text: string, option?: NotifyMessageInput): string;
    static info(text: string, option?: NotifyMessageInput): string;
    static warning(text: string, option?: NotifyMessageInput): string;
    static error(text: string, option?: NotifyMessageInput): string;
    static danger(text: string, option?: NotifyMessageInput): string;
    static alert(text: string, option?: NotifyMessageInput): string;
    static system(text: string, option?: NotifyMessageInput): string;
    static user(text: string, option?: NotifyMessageInput): string;
    static close(id: string, reason?: NotifyCloseReason): boolean;
    static closeAll(reason?: NotifyCloseReason): void;
}
