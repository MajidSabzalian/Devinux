// Devinux UI Toolkit - Core Base Classes
// Base classes for all components

import { designTokens } from './variable.js';

/**
 * Anything accepted by the d wrapper / _d() entry point.
 */
export type dSelector =
  | string
  | HTMLElement
  | HTMLElement[]
  | NodeListOf<Element>
  | HTMLCollection
  | d
  | null
  | undefined;

/**
 * Content accepted by append, prepend, before, after and wrap helpers.
 */
export type dContent = string | Node | d | ArrayLike<Node>;

interface dBinding {
  element: HTMLElement;
  eventName: string;
  selector?: string;
  handler: EventListener;
  listener: EventListener;
}

/**
 * jQuery-like wrapper for DOM manipulation
 */
export class d {
  private elements: HTMLElement[];

  private static eventRegistry = new WeakMap<HTMLElement, dBinding[]>();
  private static previousDisplay = new WeakMap<HTMLElement, string>();
  private static unitlessProperties = new Set([
    'animation-iteration-count',
    'column-count',
    'fill-opacity',
    'flex',
    'flex-grow',
    'flex-shrink',
    'font-weight',
    'line-clamp',
    'line-height',
    'opacity',
    'order',
    'orphans',
    'stroke-opacity',
    'tab-size',
    'widows',
    'z-index',
    'zoom'
  ]);

  constructor(selector?: dSelector) {
    this.elements = d.normalize(selector);
  }

  // Protected helpers (used by subclasses such as devinux components)

  /**
   * Replace the wrapped element list. Subclasses call this to keep the
   * wrapper in sync with the element they rendered.
   */
  protected setElements(elements: HTMLElement[]): void {
    this.elements = elements.slice();
  }

  // Static helpers

  static fromHtml(html: string): d {
    return new d(html);
  }

  private static normalize(selector?: dSelector): HTMLElement[] {
    if (!selector) return [];

    if (typeof selector === 'string') {
      const value = selector.trim();
      if (!value) return [];
      if (value.startsWith('<')) return d.parseHtml(value);
      return Array.from(document.querySelectorAll(value)) as HTMLElement[];
    }

    if (selector instanceof d) return selector.elements.slice();
    if (selector instanceof HTMLElement) return [selector];
    if (Array.isArray(selector)) return selector.filter(item => item instanceof HTMLElement);

    return Array.from(selector as ArrayLike<Element>).filter(
      (node): node is HTMLElement => node instanceof HTMLElement
    );
  }

  private static parseHtml(html: string): HTMLElement[] {
    const template = document.createElement('template');
    template.innerHTML = html.trim();
    return Array.from(template.content.children) as HTMLElement[];
  }

  private static parseNodes(html: string): Node[] {
    const template = document.createElement('template');
    template.innerHTML = html;
    return Array.from(template.content.childNodes);
  }

  private static toContentNodes(content: dContent): Node[] {
    if (typeof content === 'string') return d.parseNodes(content);
    if (content instanceof d) return content.elements.slice();
    if (content instanceof Node) return [content];
    return Array.from(content).filter((node): node is Node => node instanceof Node);
  }

  private static insertNodes(
    target: HTMLElement,
    nodes: Node[],
    position: 'append' | 'prepend' | 'before' | 'after'
  ): void {
    if (!nodes.length) return;

    let parent: Node | null = null;
    if (position === 'before' || position === 'after') {
      parent = target.parentNode;
      if (!parent) return;
    }

    const fragment = document.createDocumentFragment();
    nodes.forEach(node => fragment.appendChild(node));

    if (position === 'append') {
      target.appendChild(fragment);
    } else if (position === 'prepend') {
      target.insertBefore(fragment, target.firstChild);
    } else if (position === 'before') {
      parent!.insertBefore(fragment, target);
    } else {
      parent!.insertBefore(fragment, target.nextSibling);
    }
  }

  private static uniqueElements(elements: HTMLElement[]): HTMLElement[] {
    return Array.from(new Set(elements));
  }

  private static matchesSelector(element: HTMLElement, selector?: string): boolean {
    return !selector || element.matches(selector);
  }

  private static eventType(eventName: string): string {
    return eventName.split('.')[0];
  }

  private static eventNamespace(eventName: string): string {
    return eventName.split('.').slice(1).join('.');
  }

  private static eventMatches(stored: string, token: string): boolean {
    const tokenType = d.eventType(token);
    const storedType = d.eventType(stored);
    if (tokenType && storedType !== tokenType) return false;

    const tokenNamespace = d.eventNamespace(token);
    if (!tokenNamespace) return true;

    const storedParts = d.eventNamespace(stored).split('.').filter(Boolean);
    return tokenNamespace.split('.').filter(Boolean).every(part => storedParts.includes(part));
  }

  private static kebab(property: string): string {
    if (property.startsWith('--')) return property;
    return property.replace(/[A-Z]/g, match => `-${match.toLowerCase()}`);
  }

  private static setStyle(el: HTMLElement, property: string, value: string | number | null): void {
    const kebab = d.kebab(property);
    if (value === null || value === '') {
      el.style.removeProperty(kebab);
      return;
    }
    const cssValue =
      typeof value === 'number' && !d.unitlessProperties.has(kebab) ? `${value}px` : String(value);
    el.style.setProperty(kebab, cssValue);
  }

  private static boxMetrics(el: HTMLElement): {
    contentWidth: number;
    contentHeight: number;
    innerWidth: number;
    innerHeight: number;
    outerWidth: number;
    outerHeight: number;
    marginX: number;
    marginY: number;
  } {
    const rect = el.getBoundingClientRect();
    const style = window.getComputedStyle(el);
    const parse = (value: string): number => {
      const number = parseFloat(value);
      return Number.isFinite(number) ? number : 0;
    };

    const borderX = parse(style.borderLeftWidth) + parse(style.borderRightWidth);
    const borderY = parse(style.borderTopWidth) + parse(style.borderBottomWidth);
    const paddingX = parse(style.paddingLeft) + parse(style.paddingRight);
    const paddingY = parse(style.paddingTop) + parse(style.paddingBottom);
    const marginX = parse(style.marginLeft) + parse(style.marginRight);
    const marginY = parse(style.marginTop) + parse(style.marginBottom);
    const outerWidth = rect.width;
    const outerHeight = rect.height;
    const innerWidth = Math.max(0, outerWidth - borderX);
    const innerHeight = Math.max(0, outerHeight - borderY);

    return {
      contentWidth: Math.max(0, innerWidth - paddingX),
      contentHeight: Math.max(0, innerHeight - paddingY),
      innerWidth,
      innerHeight,
      outerWidth,
      outerHeight,
      marginX,
      marginY
    };
  }

  private static hideElement(el: HTMLElement): void {
    if (!d.previousDisplay.has(el)) d.previousDisplay.set(el, el.style.display);
    el.style.display = 'none';
  }

  private static showElement(el: HTMLElement): void {
    const previous = d.previousDisplay.get(el);
    d.previousDisplay.delete(el);
    if (previous !== undefined && previous !== 'none') {
      el.style.display = previous;
    } else if (window.getComputedStyle(el).display === 'none' || el.style.display === 'none') {
      el.style.display = '';
    }
  }

  private static createWrapperElement(wrapper: string | HTMLElement | d): HTMLElement | null {
    const nodes =
      typeof wrapper === 'string' ? d.parseHtml(wrapper) : wrapper instanceof d ? wrapper.elements : [wrapper];
    const element = nodes[0];
    return element ? (element.cloneNode(true) as HTMLElement) : null;
  }

  private static deepestChild(el: HTMLElement): HTMLElement {
    let current = el;
    while (current.firstElementChild instanceof HTMLElement) {
      current = current.firstElementChild;
    }
    return current;
  }

  private bindToElement(
    el: HTMLElement,
    eventName: string,
    selector: string | undefined,
    handler: EventListener,
    once: boolean
  ): void {
    const type = d.eventType(eventName);
    if (!type) return;

    const binding: dBinding = {
      element: el,
      eventName,
      selector,
      handler,
      listener: () => undefined
    };

    binding.listener = (event: Event) => {
      if (selector) {
        const target = event.target;
        if (!(target instanceof Element)) return;

        const matched = target.closest(selector);
        if (!matched || matched === el || !el.contains(matched)) return;
        handler.call(matched, event);
      } else {
        handler.call(el, event);
      }

      if (once) this.detachBinding(binding);
    };

    const list = d.eventRegistry.get(el) || [];
    list.push(binding);
    d.eventRegistry.set(el, list);
    el.addEventListener(type, binding.listener);
  }

  private bindEventTokens(
    events: string,
    selector: string | undefined,
    handler: EventListener,
    once: boolean
  ): void {
    const tokens = events.split(/\s+/).filter(Boolean);
    this.elements.forEach(el => {
      tokens.forEach(eventName => this.bindToElement(el, eventName, selector, handler, once));
    });
  }

  private detachBinding(binding: dBinding): void {
    binding.element.removeEventListener(d.eventType(binding.eventName), binding.listener);
    const list = d.eventRegistry.get(binding.element);
    if (!list) return;
    const index = list.indexOf(binding);
    if (index >= 0) list.splice(index, 1);
    if (!list.length) d.eventRegistry.delete(binding.element);
  }

  private insertAt(position: 'append' | 'prepend' | 'before' | 'after', contents: dContent[]): d {
    if (!this.elements.length || !contents.length) return this;

    contents.forEach(content => {
      this.elements.forEach((target, index) => {
        const isLast = index === this.elements.length - 1;
        const nodes = d.toContentNodes(content).map(node => (isLast ? node : node.cloneNode(true)));
        d.insertNodes(target, nodes, position);
      });
    });

    return this;
  }

  private moveElementsTo(
    targets: HTMLElement[],
    position: 'append' | 'prepend' | 'before' | 'after'
  ): d {
    if (!this.elements.length || !targets.length) return this;

    targets.forEach((target, index) => {
      const isLast = index === targets.length - 1;
      const nodes = this.elements.map(el => (isLast ? el : el.cloneNode(true)));
      d.insertNodes(target, nodes, position);
    });

    return this;
  }

  // Traversal

  find(selector: string): d {
    const found: HTMLElement[] = [];
    this.elements.forEach(el => {
      const nodes = el.querySelectorAll(selector);
      found.push(...Array.from(nodes) as HTMLElement[]);
    });
    return new d(d.uniqueElements(found));
  }

  children(selector?: string): d {
    const result: HTMLElement[] = [];
    this.elements.forEach(el => {
      Array.from(el.children).forEach(child => {
        if (child instanceof HTMLElement && d.matchesSelector(child, selector)) result.push(child);
      });
    });
    return new d(d.uniqueElements(result));
  }

  parent(selector?: string): d {
    const result: HTMLElement[] = [];
    this.elements.forEach(el => {
      const parent = el.parentElement;
      if (parent && d.matchesSelector(parent, selector)) result.push(parent);
    });
    return new d(d.uniqueElements(result));
  }

  parents(selector?: string): d {
    return this.parentsUntil(undefined, selector);
  }

  parentsUntil(until?: string, filter?: string): d {
    const result: HTMLElement[] = [];
    this.elements.forEach(el => {
      let parent = el.parentElement;
      while (parent && !(until && parent.matches(until))) {
        if (d.matchesSelector(parent, filter)) result.push(parent);
        parent = parent.parentElement;
      }
    });
    return new d(d.uniqueElements(result));
  }

  closest(selector: string | HTMLElement | d): d {
    const result: HTMLElement[] = [];
    const target = selector instanceof d ? selector.elements[0] : selector instanceof HTMLElement ? selector : null;

    this.elements.forEach(el => {
      if (typeof selector === 'string') {
        const matched = el.closest(selector);
        if (matched instanceof HTMLElement) result.push(matched);
        return;
      }

      if (!target) return;
      let current: HTMLElement | null = el;
      while (current) {
        if (current === target) {
          result.push(current);
          break;
        }
        current = current.parentElement;
      }
    });

    return new d(d.uniqueElements(result));
  }

  siblings(selector?: string): d {
    const result: HTMLElement[] = [];
    this.elements.forEach(el => {
      const parent = el.parentElement;
      if (!parent) return;
      Array.from(parent.children).forEach(child => {
        if (child !== el && child instanceof HTMLElement && d.matchesSelector(child, selector)) {
          result.push(child);
        }
      });
    });
    return new d(d.uniqueElements(result));
  }

  next(selector?: string): d {
    const result: HTMLElement[] = [];
    this.elements.forEach(el => {
      const next = el.nextElementSibling;
      if (next instanceof HTMLElement && d.matchesSelector(next, selector)) result.push(next);
    });
    return new d(d.uniqueElements(result));
  }

  prev(selector?: string): d {
    const result: HTMLElement[] = [];
    this.elements.forEach(el => {
      const prev = el.previousElementSibling;
      if (prev instanceof HTMLElement && d.matchesSelector(prev, selector)) result.push(prev);
    });
    return new d(d.uniqueElements(result));
  }

  nextAll(selector?: string): d {
    return this.nextUntil(undefined, selector);
  }

  prevAll(selector?: string): d {
    return this.prevUntil(undefined, selector);
  }

  nextUntil(until?: string, filter?: string): d {
    const result: HTMLElement[] = [];
    this.elements.forEach(el => {
      let next = el.nextElementSibling;
      while (next instanceof HTMLElement && !(until && next.matches(until))) {
        if (d.matchesSelector(next, filter)) result.push(next);
        next = next.nextElementSibling;
      }
    });
    return new d(d.uniqueElements(result));
  }

  prevUntil(until?: string, filter?: string): d {
    const result: HTMLElement[] = [];
    this.elements.forEach(el => {
      let prev = el.previousElementSibling;
      while (prev instanceof HTMLElement && !(until && prev.matches(until))) {
        if (d.matchesSelector(prev, filter)) result.push(prev);
        prev = prev.previousElementSibling;
      }
    });
    return new d(d.uniqueElements(result));
  }

  first(): d {
    return new d(this.elements.length ? [this.elements[0]] : []);
  }

  last(): d {
    return new d(this.elements.length ? [this.elements[this.elements.length - 1]] : []);
  }

  eq(index: number): d {
    const normalized = index < 0 ? this.elements.length + index : index;
    const element = this.elements[normalized];
    return new d(element ? [element] : []);
  }

  slice(start?: number, end?: number): d {
    return new d(this.elements.slice(start, end));
  }

  filter(selector: string): d;
  filter(callback: (this: HTMLElement, index: number, element: HTMLElement) => boolean): d;
  filter(
    selectorOrCallback: string | ((this: HTMLElement, index: number, element: HTMLElement) => boolean)
  ): d {
    const result = this.elements.filter((el, index) => {
      if (typeof selectorOrCallback === 'string') return el.matches(selectorOrCallback);
      return selectorOrCallback.call(el, index, el);
    });
    return new d(result);
  }

  not(selector: string): d;
  not(callback: (this: HTMLElement, index: number, element: HTMLElement) => boolean): d;
  not(
    selectorOrCallback: string | ((this: HTMLElement, index: number, element: HTMLElement) => boolean)
  ): d {
    const result = this.elements.filter((el, index) => {
      if (typeof selectorOrCallback === 'string') return !el.matches(selectorOrCallback);
      return !selectorOrCallback.call(el, index, el);
    });
    return new d(result);
  }

  has(selector: string | HTMLElement | d): d {
    const targets = typeof selector === 'string' ? null : selector instanceof d ? selector.elements : [selector];
    const result = this.elements.filter(el => {
      if (typeof selector === 'string') return el.querySelector(selector) !== null;
      return (targets || []).some(target => target !== el && el.contains(target));
    });
    return new d(result);
  }

  is(selector: string | HTMLElement | d): boolean {
    if (typeof selector === 'string') return this.elements.some(el => el.matches(selector));
    const targets = selector instanceof d ? selector.elements : [selector];
    return this.elements.some(el => targets.includes(el));
  }

  add(
    selector: string | HTMLElement | HTMLElement[] | NodeListOf<Element> | d,
    context?: string | HTMLElement | d
  ): d {
    const result: HTMLElement[] = [...this.elements];

    if (typeof selector === 'string' && context) {
      const contexts = new d(context).elements;
      contexts.forEach(ctx => {
        result.push(...Array.from(ctx.querySelectorAll(selector)) as HTMLElement[]);
      });
    } else {
      result.push(...new d(selector).elements);
    }

    return new d(d.uniqueElements(result));
  }

  index(selector?: string | HTMLElement | d): number {
    const first = this.elements[0];
    if (!first) return -1;

    if (selector === undefined) {
      const siblings = first.parentElement ? Array.from(first.parentElement.children) : [];
      return siblings.indexOf(first);
    }

    if (typeof selector === 'string') {
      return (Array.from(document.querySelectorAll(selector)) as HTMLElement[]).indexOf(first);
    }

    const target = selector instanceof d ? selector.elements[0] : selector;
    return target ? this.elements.indexOf(target) : -1;
  }

  // Attributes and styles

  addClass(className: string): d {
    const names = className.split(/\s+/).filter(Boolean);
    if (!names.length) return this;
    this.elements.forEach(el => el.classList.add(...names));
    return this;
  }

  removeClass(className?: string): d {
    if (className === undefined || !className.trim()) {
      this.elements.forEach(el => el.removeAttribute('class'));
      return this;
    }
    const names = className.split(/\s+/).filter(Boolean);
    this.elements.forEach(el => el.classList.remove(...names));
    return this;
  }

  toggleClass(className: string, state?: boolean): d {
    const names = className.split(/\s+/).filter(Boolean);
    this.elements.forEach(el => {
      names.forEach(name => {
        if (state === undefined) el.classList.toggle(name);
        else el.classList.toggle(name, state);
      });
    });
    return this;
  }

  hasClass(className: string): boolean {
    const names = className.split(/\s+/).filter(Boolean);
    return this.elements.some(el => names.some(name => el.classList.contains(name)));
  }

  attr(name: string): string;
  attr(name: string, value: string | number | boolean | null): this;
  attr(attributes: Record<string, string | number | boolean | null>): this;
  attr(
    nameOrAttributes: string | Record<string, string | number | boolean | null>,
    value?: string | number | boolean | null
  ): d | string {
    if (typeof nameOrAttributes === 'string') {
      if (value === undefined) return this.elements[0]?.getAttribute(nameOrAttributes) || '';
      this.elements.forEach(el => {
        if (value === null) el.removeAttribute(nameOrAttributes);
        else el.setAttribute(nameOrAttributes, String(value));
      });
      return this;
    }

    Object.entries(nameOrAttributes).forEach(([name, attrValue]) => {
      this.elements.forEach(el => {
        if (attrValue === null) el.removeAttribute(name);
        else el.setAttribute(name, String(attrValue));
      });
    });
    return this;
  }

  removeAttr(names: string): d {
    const tokens = names.split(/\s+/).filter(Boolean);
    this.elements.forEach(el => tokens.forEach(name => el.removeAttribute(name)));
    return this;
  }

  prop(name: string): any;
  prop(name: string, value: any): this;
  prop(properties: Record<string, any>): this;
  prop(nameOrProperties: string | Record<string, any>, value?: any): any {
    if (typeof nameOrProperties === 'string') {
      if (value === undefined) return (this.elements[0] as any)?.[nameOrProperties];
      this.elements.forEach(el => {
        (el as any)[nameOrProperties] = value;
      });
      return this;
    }

    this.elements.forEach(el => {
      Object.entries(nameOrProperties).forEach(([name, propValue]) => {
        (el as any)[name] = propValue;
      });
    });
    return this;
  }

  removeProp(name: string): d {
    this.elements.forEach(el => {
      try {
        delete (el as any)[name];
      } catch {
        (el as any)[name] = undefined;
      }
    });
    return this;
  }

  data(key: string): any;
  data(key: string, value: any): this;
  data(values: Record<string, any>): this;
  data(keyOrValues: string | Record<string, any>, value?: any): any {
    if (typeof keyOrValues === 'string') {
      if (value === undefined) return this.elements[0]?.dataset[keyOrValues];
      this.elements.forEach(el => {
        el.dataset[keyOrValues] =
          typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'
            ? String(value)
            : value === null || value === undefined
              ? ''
              : JSON.stringify(value);
      });
      return this;
    }

    Object.entries(keyOrValues).forEach(([key, dataValue]) => {
      this.elements.forEach(el => {
        el.dataset[key] =
          typeof dataValue === 'string' || typeof dataValue === 'number' || typeof dataValue === 'boolean'
            ? String(dataValue)
            : dataValue === null || dataValue === undefined
              ? ''
              : JSON.stringify(dataValue);
      });
    });
    return this;
  }

  removeData(key: string): d {
    const tokens = key.split(/\s+/).filter(Boolean);
    this.elements.forEach(el => tokens.forEach(name => delete el.dataset[name]));
    return this;
  }

  css(property: string): string;
  css(property: string, value: string | number | null): this;
  css(properties: Record<string, string | number | null>): this;
  css(
    propertyOrProperties: string | Record<string, string | number | null>,
    value?: string | number | null
  ): d | string {
    if (typeof propertyOrProperties === 'string') {
      if (value === undefined) {
        const el = this.elements[0];
        if (!el) return '';
        const computed = window.getComputedStyle(el);
        return (
          computed.getPropertyValue(d.kebab(propertyOrProperties)) ||
          computed[propertyOrProperties as any] ||
          ''
        );
      }
      this.elements.forEach(el => d.setStyle(el, propertyOrProperties, value));
      return this;
    }

    this.elements.forEach(el => {
      Object.entries(propertyOrProperties).forEach(([property, propertyValue]) => {
        d.setStyle(el, property, propertyValue);
      });
    });
    return this;
  }

  width(): number;
  width(value: string | number): this;
  width(value?: string | number): number | this {
    if (value === undefined) {
      const el = this.elements[0];
      return el ? d.boxMetrics(el).contentWidth : 0;
    }
    return this.css('width', value);
  }

  height(): number;
  height(value: string | number): this;
  height(value?: string | number): number | this {
    if (value === undefined) {
      const el = this.elements[0];
      return el ? d.boxMetrics(el).contentHeight : 0;
    }
    return this.css('height', value);
  }

  innerWidth(): number {
    const el = this.elements[0];
    return el ? d.boxMetrics(el).innerWidth : 0;
  }

  innerHeight(): number {
    const el = this.elements[0];
    return el ? d.boxMetrics(el).innerHeight : 0;
  }

  outerWidth(includeMargin: boolean = false): number {
    const el = this.elements[0];
    if (!el) return 0;
    const metrics = d.boxMetrics(el);
    return includeMargin ? metrics.outerWidth + metrics.marginX : metrics.outerWidth;
  }

  outerHeight(includeMargin: boolean = false): number {
    const el = this.elements[0];
    if (!el) return 0;
    const metrics = d.boxMetrics(el);
    return includeMargin ? metrics.outerHeight + metrics.marginY : metrics.outerHeight;
  }

  offset(): { top: number; left: number };
  offset(coordinates: { top?: number; left?: number }): this;
  offset(coordinates?: { top?: number; left?: number }): { top: number; left: number } | this {
    if (coordinates === undefined) {
      const el = this.elements[0];
      if (!el) return { top: 0, left: 0 };
      const rect = el.getBoundingClientRect();
      return {
        top: rect.top + window.scrollY,
        left: rect.left + window.scrollX
      };
    }

    this.elements.forEach(el => {
      const rect = el.getBoundingClientRect();
      const currentTop = rect.top + window.scrollY;
      const currentLeft = rect.left + window.scrollX;
      const style = window.getComputedStyle(el);
      const isStatic = style.position === 'static';
      if (isStatic) el.style.position = 'relative';

      if (coordinates.top !== undefined) {
        const currentOffset = isStatic ? 0 : parseFloat(style.top) || 0;
        el.style.top = `${currentOffset + (coordinates.top - currentTop)}px`;
      }
      if (coordinates.left !== undefined) {
        const currentOffset = isStatic ? 0 : parseFloat(style.left) || 0;
        el.style.left = `${currentOffset + (coordinates.left - currentLeft)}px`;
      }
    });

    return this;
  }

  position(): { top: number; left: number } {
    const el = this.elements[0];
    if (!el) return { top: 0, left: 0 };
    const style = window.getComputedStyle(el);
    const marginTop = parseFloat(style.marginTop) || 0;
    const marginLeft = parseFloat(style.marginLeft) || 0;
    return {
      top: el.offsetTop - marginTop,
      left: el.offsetLeft - marginLeft
    };
  }

  scrollTop(): number;
  scrollTop(value: number | string): this;
  scrollTop(value?: number | string): number | this {
    if (value === undefined) return this.elements[0]?.scrollTop ?? 0;
    const top = typeof value === 'number' ? value : parseFloat(value);
    this.elements.forEach(el => {
      el.scrollTop = Number.isFinite(top) ? top : 0;
    });
    return this;
  }

  scrollLeft(): number;
  scrollLeft(value: number | string): this;
  scrollLeft(value?: number | string): number | this {
    if (value === undefined) return this.elements[0]?.scrollLeft ?? 0;
    const left = typeof value === 'number' ? value : parseFloat(value);
    this.elements.forEach(el => {
      el.scrollLeft = Number.isFinite(left) ? left : 0;
    });
    return this;
  }

  show(): d {
    this.elements.forEach(el => d.showElement(el));
    return this;
  }

  hide(): d {
    this.elements.forEach(el => d.hideElement(el));
    return this;
  }

  toggle(state?: boolean): d {
    if (state === undefined) {
      this.elements.forEach(el => {
        if (window.getComputedStyle(el).display === 'none') d.showElement(el);
        else d.hideElement(el);
      });
    } else if (state) {
      this.show();
    } else {
      this.hide();
    }
    return this;
  }

  // Content and DOM manipulation

  html(): string;
  html(content: string | number): this;
  html(content?: string | number): d | string {
    if (content === undefined) return this.elements[0]?.innerHTML || '';
    const value = String(content);
    this.elements.forEach(el => el.innerHTML = value);
    return this;
  }

  text(): string;
  text(content: string | number): this;
  text(content?: string | number): d | string {
    if (content === undefined) return this.elements[0]?.textContent || '';
    const value = String(content);
    this.elements.forEach(el => el.textContent = value);
    return this;
  }

  val(): string;
  val(value: string | number | string[]): this;
  val(value?: string | number | string[]): d | string {
    if (value === undefined) {
      const el = this.elements[0];
      if (!el) return '';
      if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) {
        return el.value;
      }
      return el.getAttribute('value') || '';
    }

    this.elements.forEach(el => {
      if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) {
        if (el instanceof HTMLSelectElement && el.multiple && Array.isArray(value)) {
          Array.from(el.options).forEach(option => {
            option.selected = value.includes(option.value);
          });
        } else {
          el.value = Array.isArray(value) ? value[0] ?? '' : String(value);
        }
      } else {
        el.setAttribute('value', Array.isArray(value) ? value[0] ?? '' : String(value));
      }
    });
    return this;
  }

  append(...contents: dContent[]): d {
    return this.insertAt('append', contents);
  }

  prepend(...contents: dContent[]): d {
    return this.insertAt('prepend', contents);
  }

  before(...contents: dContent[]): d {
    return this.insertAt('before', contents);
  }

  after(...contents: dContent[]): d {
    return this.insertAt('after', contents);
  }

  appendTo(target: dSelector): d {
    return this.moveElementsTo(d.normalize(target), 'append');
  }

  prependTo(target: dSelector): d {
    return this.moveElementsTo(d.normalize(target), 'prepend');
  }

  insertBefore(target: dSelector): d {
    return this.moveElementsTo(d.normalize(target), 'before');
  }

  insertAfter(target: dSelector): d {
    return this.moveElementsTo(d.normalize(target), 'after');
  }

  replaceWith(...contents: dContent[]): d {
    this.elements.forEach((target, index) => {
      const parent = target.parentNode;
      if (!parent) return;

      const isLast = index === this.elements.length - 1;
      const fragment = document.createDocumentFragment();
      contents.forEach(content => {
        d.toContentNodes(content).forEach(node => {
          fragment.appendChild(isLast ? node : node.cloneNode(true));
        });
      });
      parent.replaceChild(fragment, target);
    });
    return this;
  }

  replaceAll(target: dSelector): d {
    const targets = d.normalize(target);
    targets.forEach((targetEl, index) => {
      const parent = targetEl.parentNode;
      if (!parent) return;

      const isLast = index === targets.length - 1;
      const fragment = document.createDocumentFragment();
      this.elements.forEach(el => fragment.appendChild(isLast ? el : el.cloneNode(true)));
      parent.replaceChild(fragment, targetEl);
    });
    return this;
  }

  clone(withDataAndEvents: boolean = false): d {
    const clones = this.elements.map(el => el.cloneNode(true) as HTMLElement);
    const result = new d(clones);

    if (withDataAndEvents) {
      this.elements.forEach((el, index) => {
        const bindings = d.eventRegistry.get(el) || [];
        bindings.forEach(binding => {
          result.bindToElement(
            clones[index],
            binding.eventName,
            binding.selector,
            binding.handler,
            false
          );
        });
      });
    }

    return result;
  }

  wrap(wrapper: string | HTMLElement | d): d {
    this.elements.forEach(el => {
      const parent = el.parentNode;
      if (!parent) return;
      const wrapperEl = d.createWrapperElement(wrapper);
      if (!wrapperEl) return;
      parent.insertBefore(wrapperEl, el);
      d.deepestChild(wrapperEl).appendChild(el);
    });
    return this;
  }

  wrapInner(wrapper: string | HTMLElement | d): d {
    this.elements.forEach(el => {
      const wrapperEl = d.createWrapperElement(wrapper);
      if (!wrapperEl) return;
      const container = d.deepestChild(wrapperEl);
      while (el.firstChild) container.appendChild(el.firstChild);
      el.appendChild(wrapperEl);
    });
    return this;
  }

  wrapAll(wrapper: string | HTMLElement | d): d {
    const first = this.elements[0];
    if (!first || !first.parentNode) return this;
    const wrapperEl = d.createWrapperElement(wrapper);
    if (!wrapperEl) return this;

    const parent = first.parentNode;
    parent.insertBefore(wrapperEl, first);
    const container = d.deepestChild(wrapperEl);
    this.elements.forEach(el => container.appendChild(el));
    return this;
  }

  unwrap(selector?: string): d {
    const parents: HTMLElement[] = [];
    this.elements.forEach(el => {
      const parent = el.parentElement;
      if (parent && parent !== document.body && parent !== document.documentElement) {
        parents.push(parent);
      }
    });

    d.uniqueElements(parents).forEach(parent => {
      if (selector && !parent.matches(selector)) return;
      const grandParent = parent.parentNode;
      if (!grandParent) return;
      while (parent.firstChild) grandParent.insertBefore(parent.firstChild, parent);
      grandParent.removeChild(parent);
    });

    return this;
  }

  remove(): d {
    this.off();
    this.elements.forEach(el => el.remove());
    return this;
  }

  detach(): d {
    this.elements.forEach(el => el.remove());
    return this;
  }

  empty(): d {
    this.elements.forEach(el => el.innerHTML = '');
    return this;
  }

  // Events

  on(event: string, handler: EventListener): this;
  on(event: string, selector: string, handler: EventListener): this;
  on(events: Record<string, EventListener>): this;
  on(
    eventOrMap: string | Record<string, EventListener>,
    selectorOrHandler?: string | EventListener,
    maybeHandler?: EventListener
  ): d {
    if (typeof eventOrMap !== 'string') {
      Object.entries(eventOrMap).forEach(([event, handler]) => {
        this.bindEventTokens(event, undefined, handler, false);
      });
      return this;
    }

    if (typeof selectorOrHandler === 'string') {
      if (!maybeHandler) return this;
      this.bindEventTokens(eventOrMap, selectorOrHandler, maybeHandler, false);
      return this;
    }

    if (!selectorOrHandler) return this;
    this.bindEventTokens(eventOrMap, undefined, selectorOrHandler, false);
    return this;
  }

  one(event: string, handler: EventListener): this;
  one(event: string, selector: string, handler: EventListener): this;
  one(
    event: string,
    selectorOrHandler: string | EventListener,
    maybeHandler?: EventListener
  ): d {
    if (typeof selectorOrHandler === 'string') {
      if (!maybeHandler) return this;
      this.bindEventTokens(event, selectorOrHandler, maybeHandler, true);
      return this;
    }

    this.bindEventTokens(event, undefined, selectorOrHandler, true);
    return this;
  }

  off(): this;
  off(events: string): this;
  off(events: string, handler: EventListener): this;
  off(events: string, selector: string, handler?: EventListener): this;
  off(
    events?: string,
    selectorOrHandler?: string | EventListener,
    maybeHandler?: EventListener
  ): d {
    let selector: string | undefined;
    let handler: EventListener | undefined;

    if (typeof selectorOrHandler === 'string') {
      selector = selectorOrHandler;
      handler = maybeHandler;
    } else {
      handler = selectorOrHandler;
    }

    const tokens = events ? events.split(/\s+/).filter(Boolean) : [];
    this.elements.forEach(el => {
      const bindings = d.eventRegistry.get(el) || [];
      [...bindings].forEach(binding => {
        if (tokens.length && !tokens.some(token => d.eventMatches(binding.eventName, token))) return;
        if (selector !== undefined && binding.selector !== selector) return;
        if (handler && binding.handler !== handler) return;
        this.detachBinding(binding);
      });
    });

    return this;
  }

  trigger(event: string, data?: any): this {
    const type = d.eventType(event);
    if (!type) return this;
    this.elements.forEach(el => {
      el.dispatchEvent(new CustomEvent(type, { detail: data, bubbles: true, cancelable: true }));
    });
    return this;
  }

  // Storage and iteration

  get(index: number = 0): HTMLElement | undefined {
    const normalized = index < 0 ? this.elements.length + index : index;
    return this.elements[normalized];
  }

  toArray(): HTMLElement[] {
    return [...this.elements];
  }

  each(callback: (index: number, element: HTMLElement) => void): d {
    this.elements.forEach((el, i) => callback(i, el));
    return this;
  }

  get length(): number {
    return this.elements.length;
  }
}

/**
 * jQuery-style entry point for the d wrapper.
 *
 * Use _d(selector) instead of $ so it never collides with jQuery, globals
 * or native JavaScript/DOM methods. Every helper lives on the returned
 * wrapper and never patches native prototypes.
 */
export function _d(selector?: dSelector): d {
  if (selector instanceof d) return selector;
  return new d(selector);
}

/**
 * Anything that can be upgraded to a component: a CSS selector (id or class),
 * an existing element or a d() wrapper.
 */
export type devinuxTarget = string | HTMLElement | d;

/**
 * Event types for all components
 */
export enum devinuxEvents {
  click = 'click',
  mousedown = 'mousedown',
  mouseup = 'mouseup',
  mousemove = 'mousemove',
  mouseenter = 'mouseenter',
  mouseleave = 'mouseleave',
  keydown = 'keydown',
  keyup = 'keyup',
  keypress = 'keypress',
  focus = 'focus',
  blur = 'blur',
  change = 'change',
  input = 'input',
  submit = 'submit',
  reset = 'reset',
  select = 'select',
  scroll = 'scroll',
  resize = 'resize',
  load = 'load',
  error = 'error',
  custom = 'custom',
}

/**
 * Base class for all Devinux components.
 *
 * Extends the `d` DOM wrapper, so every component instance is itself a wrapper
 * over its rendered root element (`component.get(0)`, `component.find(...)`,
 * `component.addClass(...)`, `component.show()`, `_d(component)`, ...).
 * `initialize()` keeps the inherited wrapper in sync with `$element`.
 */
export abstract class devinux extends d {
  public classid: string;
  public id: string;
  protected element: HTMLElement | null = null;
  protected $element: d | null = null;
  protected eventHandlers: Map<string, Function[]> = new Map();

  constructor(cid: string) {
    super();

    this.classid = cid;
    this.id = this.generateId();
  }

  private generateId(): string {
    return `${this.classid}-${Math.random().toString(36).substr(2, 9)}`;
  }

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
  public static from<T extends devinux, O>(
    this: new (option?: O) => T,
    target: devinuxTarget,
    option?: O
  ): T {
    const instance = new this(option);
    const source = devinux.resolveTarget(target);
    const rendered = instance.render().get(0);

    if (!source || !rendered) return instance;

    if (source.id) {
      instance.id = source.id;
      rendered.id = source.id;
    }

    source.classList.forEach(name => {
      if (!rendered.classList.contains(name)) rendered.classList.add(name);
    });

    devinux.copyTargetStyles(source, rendered, option);
    instance.absorbTarget(source);
    source.replaceWith(rendered);
    return instance;
  }

  private static copyTargetStyles(
    source: HTMLElement,
    target: HTMLElement,
    option?: unknown
  ): void {
    const raw = source.getAttribute('style')?.trim();
    if (!raw) return;

    const record = option && typeof option === 'object'
      ? option as Record<string, unknown>
      : null;
    const optionStyle = record && record.style && typeof record.style === 'object'
      ? record.style as Record<string, unknown>
      : null;

    const declarations = devinux.splitStyleDeclarations(raw).filter(declaration => {
      const separator = declaration.indexOf(':');
      if (separator <= 0) return false;

      const prop = declaration.slice(0, separator).trim();
      const camel = prop.replace(/-([a-z])/g, (_match, letter: string) => letter.toUpperCase());
      const overridden =
        (record !== null && record[camel] !== undefined) ||
        (optionStyle !== null && (optionStyle[prop] !== undefined || optionStyle[camel] !== undefined));

      return !overridden;
    });

    if (declarations.length === 0) return;

    const existing = target.style.cssText.trim();
    target.style.cssText = (existing ? existing + '; ' : '') + declarations.join('; ');
  }

  private static splitStyleDeclarations(cssText: string): string[] {
    const declarations: string[] = [];
    let start = 0;
    let depth = 0;
    let quote = '';

    for (let index = 0; index < cssText.length; index += 1) {
      const char = cssText[index];

      if (quote) {
        if (char === quote && cssText[index - 1] !== '\\') quote = '';
        continue;
      }

      if (char === '"' || char === "'") {
        quote = char;
      } else if (char === '(') {
        depth += 1;
      } else if (char === ')') {
        depth = Math.max(0, depth - 1);
      } else if (char === ';' && depth === 0) {
        const part = cssText.slice(start, index).trim();
        if (part) declarations.push(part);
        start = index + 1;
      }
    }

    const tail = cssText.slice(start).trim();
    if (tail) declarations.push(tail);
    return declarations;
  }

  private static resolveTarget(target: devinuxTarget): HTMLElement | null {
    if (typeof target === 'string') {
      try {
        return document.querySelector<HTMLElement>(target);
      } catch {
        return null;
      }
    }

    if (target instanceof d) {
      return target.get(0) ?? null;
    }

    return target instanceof HTMLElement ? target : null;
  }

  /**
   * Hook called by `from()` before the source element is replaced.
   * Container components override it to adopt the source element's content.
   */
  protected absorbTarget(_source: HTMLElement): void {
    // Override in subclasses that can adopt existing content.
  }

  /**
   * Get the rendered element
   */
  getElement(): HTMLElement | null {
    return this.element;
  }

  /**
   * Get the d wrapper for the element
   */
  get$(): d | null {
    return this.$element;
  }

  /**
   * Initialize the component after render
   */
  protected initialize(): void {
    if (this.$element) {
      this.element = this.$element.get(0) || null;
      this.setElements(this.$element.toArray());
      this.bindEvents();
    }
  }

  /**
   * Bind event handlers
   */
  protected bindEvents(): void {
    // Override in subclasses
  }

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
  on(
    eventOrMap: string | Record<string, EventListener>,
    selectorOrHandler?: string | Function,
    maybeHandler?: EventListener
  ): this {
    if (typeof eventOrMap === 'string' && typeof selectorOrHandler === 'function') {
      if (!this.eventHandlers.has(eventOrMap)) {
        this.eventHandlers.set(eventOrMap, []);
      }
      this.eventHandlers.get(eventOrMap)!.push(selectorOrHandler);
      return this;
    }

    super.on(
      eventOrMap as any,
      selectorOrHandler as any,
      maybeHandler as any
    );
    return this;
  }

  /**
   * Remove event listener(s): component handlers first, then DOM bindings
   * registered through the inherited `d` wrapper.
   */
  off(): this;
  off(event: string): this;
  off(event: string, handler: Function): this;
  off(events: string, selector: string, handler?: EventListener): this;
  off(
    events?: string,
    selectorOrHandler?: string | Function,
    maybeHandler?: EventListener
  ): this {
    if (!events) {
      this.eventHandlers.clear();
      super.off();
      return this;
    }

    if (typeof selectorOrHandler === 'string') {
      super.off(events, selectorOrHandler, maybeHandler as any);
      return this;
    }

    if (typeof selectorOrHandler === 'function') {
      const handlers = this.eventHandlers.get(events) || [];
      const index = handlers.indexOf(selectorOrHandler);
      if (index > -1) handlers.splice(index, 1);
      super.off(events, selectorOrHandler as unknown as EventListener);
      return this;
    }

    this.eventHandlers.delete(events);
    super.off(events);
    return this;
  }

  /**
   * Trigger event
   *
   * Registered handlers run first, then a namespaced CustomEvent is dispatched
   * so external listeners never re-enter the native event that caused it.
   */
  trigger(event: string, data?: any): this {
    const handlers = this.eventHandlers.get(event) || [];
    handlers.forEach(handler => handler(data));

    if (this.element) {
      this.element.dispatchEvent(new CustomEvent(`devinux:${event}`, {
        detail: data,
        bubbles: true
      }));
    }
    return this;
  }

  /**
   * Set attribute
   */
  setAttr(name: string, value: string): this {
    this.$element?.attr(name, value);
    return this;
  }

  /**
   * Get attribute
   */
  getAttr(name: string): string {
    const result = this.$element?.attr(name);
    return typeof result === 'string' ? result : '';
  }

  /**
   * Add CSS class
   */
  addClass(className: string): this {
    this.$element?.addClass(className);
    return this;
  }

  /**
   * Remove CSS class
   */
  removeClass(className: string): this {
    this.$element?.removeClass(className);
    return this;
  }

  /**
   * Toggle CSS class
   */
  toggleClass(className: string): this {
    this.$element?.toggleClass(className);
    return this;
  }

  /**
   * Set style property
   */
  setStyle(property: string, value: string): this {
    this.$element?.css(property, value);
    return this;
  }

  /**
   * Get design token value
   */
  protected getToken(path: string): any {
    const keys = path.split('.');
    let value: any = designTokens;
    for (const key of keys) {
      value = value?.[key];
    }
    return value;
  }

  /**
   * Escape a string for safe use in HTML text and attribute values
   */
  protected escapeHtml(text: string): string {
    const div = document.createElement('div');
    div.textContent = text ?? '';
    return div.innerHTML
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * Apply the option style map to an element
   */
  protected applyStyles(element: HTMLElement | null, styles: Record<string, string>): void {
    if (!element || !styles) return;

    Object.entries(styles).forEach(([property, value]) => {
      element.style.setProperty(property, value);
    });
  }

  /**
   * Destroy component and clean up
   */
  destroy(): void {
    this.eventHandlers.clear();
    this.off();
    this.$element?.remove();
    this.element = null;
    this.$element = null;
    this.setElements([]);
  }
}