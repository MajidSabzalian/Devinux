/**
 * Anything accepted by the d wrapper / _d() entry point.
 */
export type dSelector = string | HTMLElement | HTMLElement[] | NodeListOf<Element> | HTMLCollection | d | null | undefined;
/**
 * Content accepted by append, prepend, before, after and wrap helpers.
 */
export type dContent = string | Node | d | ArrayLike<Node>;
/**
 * jQuery-like wrapper for DOM manipulation
 */
export declare class d {
    private elements;
    private static eventRegistry;
    private static previousDisplay;
    private static unitlessProperties;
    constructor(selector?: dSelector);
    /**
     * Replace the wrapped element list. Subclasses call this to keep the
     * wrapper in sync with the element they rendered.
     */
    protected setElements(elements: HTMLElement[]): void;
    static fromHtml(html: string): d;
    private static normalize;
    private static parseHtml;
    private static parseNodes;
    private static toContentNodes;
    private static insertNodes;
    private static uniqueElements;
    private static matchesSelector;
    private static eventType;
    private static eventNamespace;
    private static eventMatches;
    private static kebab;
    private static setStyle;
    private static boxMetrics;
    private static hideElement;
    private static showElement;
    private static createWrapperElement;
    private static deepestChild;
    private bindToElement;
    private bindEventTokens;
    private detachBinding;
    private insertAt;
    private moveElementsTo;
    find(selector: string): d;
    children(selector?: string): d;
    parent(selector?: string): d;
    parents(selector?: string): d;
    parentsUntil(until?: string, filter?: string): d;
    closest(selector: string | HTMLElement | d): d;
    siblings(selector?: string): d;
    next(selector?: string): d;
    prev(selector?: string): d;
    nextAll(selector?: string): d;
    prevAll(selector?: string): d;
    nextUntil(until?: string, filter?: string): d;
    prevUntil(until?: string, filter?: string): d;
    first(): d;
    last(): d;
    eq(index: number): d;
    slice(start?: number, end?: number): d;
    filter(selector: string): d;
    filter(callback: (this: HTMLElement, index: number, element: HTMLElement) => boolean): d;
    not(selector: string): d;
    not(callback: (this: HTMLElement, index: number, element: HTMLElement) => boolean): d;
    has(selector: string | HTMLElement | d): d;
    is(selector: string | HTMLElement | d): boolean;
    add(selector: string | HTMLElement | HTMLElement[] | NodeListOf<Element> | d, context?: string | HTMLElement | d): d;
    index(selector?: string | HTMLElement | d): number;
    addClass(className: string): d;
    removeClass(className?: string): d;
    toggleClass(className: string, state?: boolean): d;
    hasClass(className: string): boolean;
    attr(name: string): string;
    attr(name: string, value: string | number | boolean | null): this;
    attr(attributes: Record<string, string | number | boolean | null>): this;
    removeAttr(names: string): d;
    prop(name: string): any;
    prop(name: string, value: any): this;
    prop(properties: Record<string, any>): this;
    removeProp(name: string): d;
    data(key: string): any;
    data(key: string, value: any): this;
    data(values: Record<string, any>): this;
    removeData(key: string): d;
    css(property: string): string;
    css(property: string, value: string | number | null): this;
    css(properties: Record<string, string | number | null>): this;
    width(): number;
    width(value: string | number): this;
    height(): number;
    height(value: string | number): this;
    innerWidth(): number;
    innerHeight(): number;
    outerWidth(includeMargin?: boolean): number;
    outerHeight(includeMargin?: boolean): number;
    offset(): {
        top: number;
        left: number;
    };
    offset(coordinates: {
        top?: number;
        left?: number;
    }): this;
    position(): {
        top: number;
        left: number;
    };
    scrollTop(): number;
    scrollTop(value: number | string): this;
    scrollLeft(): number;
    scrollLeft(value: number | string): this;
    show(): d;
    hide(): d;
    toggle(state?: boolean): d;
    html(): string;
    html(content: string | number): this;
    text(): string;
    text(content: string | number): this;
    val(): string;
    val(value: string | number | string[]): this;
    append(...contents: dContent[]): d;
    prepend(...contents: dContent[]): d;
    before(...contents: dContent[]): d;
    after(...contents: dContent[]): d;
    appendTo(target: dSelector): d;
    prependTo(target: dSelector): d;
    insertBefore(target: dSelector): d;
    insertAfter(target: dSelector): d;
    replaceWith(...contents: dContent[]): d;
    replaceAll(target: dSelector): d;
    clone(withDataAndEvents?: boolean): d;
    wrap(wrapper: string | HTMLElement | d): d;
    wrapInner(wrapper: string | HTMLElement | d): d;
    wrapAll(wrapper: string | HTMLElement | d): d;
    unwrap(selector?: string): d;
    remove(): d;
    detach(): d;
    empty(): d;
    on(event: string, handler: EventListener): this;
    on(event: string, selector: string, handler: EventListener): this;
    on(events: Record<string, EventListener>): this;
    one(event: string, handler: EventListener): this;
    one(event: string, selector: string, handler: EventListener): this;
    off(): this;
    off(events: string): this;
    off(events: string, handler: EventListener): this;
    off(events: string, selector: string, handler?: EventListener): this;
    trigger(event: string, data?: any): this;
    get(index?: number): HTMLElement | undefined;
    toArray(): HTMLElement[];
    each(callback: (index: number, element: HTMLElement) => void): d;
    get length(): number;
}
/**
 * jQuery-style entry point for the d wrapper.
 *
 * Use _d(selector) instead of $ so it never collides with jQuery, globals
 * or native JavaScript/DOM methods. Every helper lives on the returned
 * wrapper and never patches native prototypes.
 */
export declare function _d(selector?: dSelector): d;
/**
 * Anything that can be upgraded to a component: a CSS selector (id or class),
 * an existing element or a d() wrapper.
 */
export type devinuxTarget = string | HTMLElement | d;
/**
 * Event types for all components
 */
export declare enum devinuxEvents {
    click = "click",
    mousedown = "mousedown",
    mouseup = "mouseup",
    mousemove = "mousemove",
    mouseenter = "mouseenter",
    mouseleave = "mouseleave",
    keydown = "keydown",
    keyup = "keyup",
    keypress = "keypress",
    focus = "focus",
    blur = "blur",
    change = "change",
    input = "input",
    submit = "submit",
    reset = "reset",
    select = "select",
    scroll = "scroll",
    resize = "resize",
    load = "load",
    error = "error",
    custom = "custom"
}
/**
 * Base class for all Devinux components.
 *
 * Extends the `d` DOM wrapper, so every component instance is itself a wrapper
 * over its rendered root element (`component.get(0)`, `component.find(...)`,
 * `component.addClass(...)`, `component.show()`, `_d(component)`, ...).
 * `initialize()` keeps the inherited wrapper in sync with `$element`.
 */
export declare abstract class devinux extends d {
    classid: string;
    id: string;
    protected element: HTMLElement | null;
    protected $element: d | null;
    protected eventHandlers: Map<string, Function[]>;
    constructor(cid: string);
    private generateId;
    /**
     * Render the component and return the wrapper
     */
    abstract render(): d;
    /**
     * Upgrade an existing element to this component, jQuery style:
     *
     *   devinuxPanel.from('#sidebar', { height: 320 });
     *   devinuxPanel.from('.content-box', { appearance: 'outline' });
     *
     * The selector is resolved with `document.querySelector`, so ids, classes and any
     * CSS selector work. The rendered component replaces the matched element and keeps
     * its id, extra classes and inline styles. Container components may move the old
     * element's children into themselves through `absorbTarget()`.
     */
    static from<T extends devinux, O>(this: new (option?: O) => T, target: devinuxTarget, option?: O): T;
    private static copyTargetStyles;
    private static splitStyleDeclarations;
    private static resolveTarget;
    /**
     * Hook called by `from()` before the source element is replaced.
     * Container components override it to adopt the source element's content.
     */
    protected absorbTarget(_source: HTMLElement): void;
    /**
     * Get the rendered element
     */
    getElement(): HTMLElement | null;
    /**
     * Get the d wrapper for the element
     */
    get$(): d | null;
    /**
     * Initialize the component after render
     */
    protected initialize(): void;
    /**
     * Bind event handlers
     */
    protected bindEvents(): void;
    /**
     * Add event listener.
     *
     * `on(event, handler)` registers a component event handler (fired by `trigger()`).
     * The jQuery-style signatures inherited from `d` — `on(event, selector, handler)`
     * and `on({ event: handler })` — bind DOM listeners on the rendered root element.
     */
    on(event: string, handler: Function): this;
    on(event: string, selector: string, handler: EventListener): this;
    on(events: Record<string, EventListener>): this;
    /**
     * Remove event listener(s): component handlers first, then DOM bindings
     * registered through the inherited `d` wrapper.
     */
    off(): this;
    off(event: string): this;
    off(event: string, handler: Function): this;
    off(events: string, selector: string, handler?: EventListener): this;
    /**
     * Trigger event
     *
     * Registered handlers run first, then a namespaced CustomEvent is dispatched
     * so external listeners never re-enter the native event that caused it.
     */
    trigger(event: string, data?: any): this;
    /**
     * Set attribute
     */
    setAttr(name: string, value: string): this;
    /**
     * Get attribute
     */
    getAttr(name: string): string;
    /**
     * Add CSS class
     */
    addClass(className: string): this;
    /**
     * Remove CSS class
     */
    removeClass(className: string): this;
    /**
     * Toggle CSS class
     */
    toggleClass(className: string): this;
    /**
     * Set style property
     */
    setStyle(property: string, value: string): this;
    /**
     * Get design token value
     */
    protected getToken(path: string): any;
    /**
     * Escape a string for safe use in HTML text and attribute values
     */
    protected escapeHtml(text: string): string;
    /**
     * Apply the option style map to an element
     */
    protected applyStyles(element: HTMLElement | null, styles: Record<string, string>): void;
    /**
     * Destroy component and clean up
     */
    destroy(): void;
}
