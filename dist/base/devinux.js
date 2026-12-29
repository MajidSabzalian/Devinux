// Devinux UI Toolkit - Core Base Classes
// Base classes for all components
import { designTokens } from './variable.js';
/**
 * jQuery-like wrapper for DOM manipulation
 */
export class d {
    elements;
    static eventRegistry = new WeakMap();
    static previousDisplay = new WeakMap();
    static unitlessProperties = new Set([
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
    constructor(selector) {
        this.elements = d.normalize(selector);
    }
    // Protected helpers (used by subclasses such as devinux components)
    /**
     * Replace the wrapped element list. Subclasses call this to keep the
     * wrapper in sync with the element they rendered.
     */
    setElements(elements) {
        this.elements = elements.slice();
    }
    // Static helpers
    static fromHtml(html) {
        return new d(html);
    }
    static normalize(selector) {
        if (!selector)
            return [];
        if (typeof selector === 'string') {
            const value = selector.trim();
            if (!value)
                return [];
            if (value.startsWith('<'))
                return d.parseHtml(value);
            return Array.from(document.querySelectorAll(value));
        }
        if (selector instanceof d)
            return selector.elements.slice();
        if (selector instanceof HTMLElement)
            return [selector];
        if (Array.isArray(selector))
            return selector.filter(item => item instanceof HTMLElement);
        return Array.from(selector).filter((node) => node instanceof HTMLElement);
    }
    static parseHtml(html) {
        const template = document.createElement('template');
        template.innerHTML = html.trim();
        return Array.from(template.content.children);
    }
    static parseNodes(html) {
        const template = document.createElement('template');
        template.innerHTML = html;
        return Array.from(template.content.childNodes);
    }
    static toContentNodes(content) {
        if (typeof content === 'string')
            return d.parseNodes(content);
        if (content instanceof d)
            return content.elements.slice();
        if (content instanceof Node)
            return [content];
        return Array.from(content).filter((node) => node instanceof Node);
    }
    static insertNodes(target, nodes, position) {
        if (!nodes.length)
            return;
        let parent = null;
        if (position === 'before' || position === 'after') {
            parent = target.parentNode;
            if (!parent)
                return;
        }
        const fragment = document.createDocumentFragment();
        nodes.forEach(node => fragment.appendChild(node));
        if (position === 'append') {
            target.appendChild(fragment);
        }
        else if (position === 'prepend') {
            target.insertBefore(fragment, target.firstChild);
        }
        else if (position === 'before') {
            parent.insertBefore(fragment, target);
        }
        else {
            parent.insertBefore(fragment, target.nextSibling);
        }
    }
    static uniqueElements(elements) {
        return Array.from(new Set(elements));
    }
    static matchesSelector(element, selector) {
        return !selector || element.matches(selector);
    }
    static eventType(eventName) {
        return eventName.split('.')[0];
    }
    static eventNamespace(eventName) {
        return eventName.split('.').slice(1).join('.');
    }
    static eventMatches(stored, token) {
        const tokenType = d.eventType(token);
        const storedType = d.eventType(stored);
        if (tokenType && storedType !== tokenType)
            return false;
        const tokenNamespace = d.eventNamespace(token);
        if (!tokenNamespace)
            return true;
        const storedParts = d.eventNamespace(stored).split('.').filter(Boolean);
        return tokenNamespace.split('.').filter(Boolean).every(part => storedParts.includes(part));
    }
    static kebab(property) {
        if (property.startsWith('--'))
            return property;
        return property.replace(/[A-Z]/g, match => `-${match.toLowerCase()}`);
    }
    static setStyle(el, property, value) {
        const kebab = d.kebab(property);
        if (value === null || value === '') {
            el.style.removeProperty(kebab);
            return;
        }
        const cssValue = typeof value === 'number' && !d.unitlessProperties.has(kebab) ? `${value}px` : String(value);
        el.style.setProperty(kebab, cssValue);
    }
    static boxMetrics(el) {
        const rect = el.getBoundingClientRect();
        const style = window.getComputedStyle(el);
        const parse = (value) => {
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
    static hideElement(el) {
        if (!d.previousDisplay.has(el))
            d.previousDisplay.set(el, el.style.display);
        el.style.display = 'none';
    }
    static showElement(el) {
        const previous = d.previousDisplay.get(el);
        d.previousDisplay.delete(el);
        if (previous !== undefined && previous !== 'none') {
            el.style.display = previous;
        }
        else if (window.getComputedStyle(el).display === 'none' || el.style.display === 'none') {
            el.style.display = '';
        }
    }
    static createWrapperElement(wrapper) {
        const nodes = typeof wrapper === 'string' ? d.parseHtml(wrapper) : wrapper instanceof d ? wrapper.elements : [wrapper];
        const element = nodes[0];
        return element ? element.cloneNode(true) : null;
    }
    static deepestChild(el) {
        let current = el;
        while (current.firstElementChild instanceof HTMLElement) {
            current = current.firstElementChild;
        }
        return current;
    }
    bindToElement(el, eventName, selector, handler, once) {
        const type = d.eventType(eventName);
        if (!type)
            return;
        const binding = {
            element: el,
            eventName,
            selector,
            handler,
            listener: () => undefined
        };
        binding.listener = (event) => {
            if (selector) {
                const target = event.target;
                if (!(target instanceof Element))
                    return;
                const matched = target.closest(selector);
                if (!matched || matched === el || !el.contains(matched))
                    return;
                handler.call(matched, event);
            }
            else {
                handler.call(el, event);
            }
            if (once)
                this.detachBinding(binding);
        };
        const list = d.eventRegistry.get(el) || [];
        list.push(binding);
        d.eventRegistry.set(el, list);
        el.addEventListener(type, binding.listener);
    }
    bindEventTokens(events, selector, handler, once) {
        const tokens = events.split(/\s+/).filter(Boolean);
        this.elements.forEach(el => {
            tokens.forEach(eventName => this.bindToElement(el, eventName, selector, handler, once));
        });
    }
    detachBinding(binding) {
        binding.element.removeEventListener(d.eventType(binding.eventName), binding.listener);
        const list = d.eventRegistry.get(binding.element);
        if (!list)
            return;
        const index = list.indexOf(binding);
        if (index >= 0)
            list.splice(index, 1);
        if (!list.length)
            d.eventRegistry.delete(binding.element);
    }
    insertAt(position, contents) {
        if (!this.elements.length || !contents.length)
            return this;
        contents.forEach(content => {
            this.elements.forEach((target, index) => {
                const isLast = index === this.elements.length - 1;
                const nodes = d.toContentNodes(content).map(node => (isLast ? node : node.cloneNode(true)));
                d.insertNodes(target, nodes, position);
            });
        });
        return this;
    }
    moveElementsTo(targets, position) {
        if (!this.elements.length || !targets.length)
            return this;
        targets.forEach((target, index) => {
            const isLast = index === targets.length - 1;
            const nodes = this.elements.map(el => (isLast ? el : el.cloneNode(true)));
            d.insertNodes(target, nodes, position);
        });
        return this;
    }
    // Traversal
    find(selector) {
        const found = [];
        this.elements.forEach(el => {
            const nodes = el.querySelectorAll(selector);
            found.push(...Array.from(nodes));
        });
        return new d(d.uniqueElements(found));
    }
    children(selector) {
        const result = [];
        this.elements.forEach(el => {
            Array.from(el.children).forEach(child => {
                if (child instanceof HTMLElement && d.matchesSelector(child, selector))
                    result.push(child);
            });
        });
        return new d(d.uniqueElements(result));
    }
    parent(selector) {
        const result = [];
        this.elements.forEach(el => {
            const parent = el.parentElement;
            if (parent && d.matchesSelector(parent, selector))
                result.push(parent);
        });
        return new d(d.uniqueElements(result));
    }
    parents(selector) {
        return this.parentsUntil(undefined, selector);
    }
    parentsUntil(until, filter) {
        const result = [];
        this.elements.forEach(el => {
            let parent = el.parentElement;
            while (parent && !(until && parent.matches(until))) {
                if (d.matchesSelector(parent, filter))
                    result.push(parent);
                parent = parent.parentElement;
            }
        });
        return new d(d.uniqueElements(result));
    }
    closest(selector) {
        const result = [];
        const target = selector instanceof d ? selector.elements[0] : selector instanceof HTMLElement ? selector : null;
        this.elements.forEach(el => {
            if (typeof selector === 'string') {
                const matched = el.closest(selector);
                if (matched instanceof HTMLElement)
                    result.push(matched);
                return;
            }
            if (!target)
                return;
            let current = el;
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
    siblings(selector) {
        const result = [];
        this.elements.forEach(el => {
            const parent = el.parentElement;
            if (!parent)
                return;
            Array.from(parent.children).forEach(child => {
                if (child !== el && child instanceof HTMLElement && d.matchesSelector(child, selector)) {
                    result.push(child);
                }
            });
        });
        return new d(d.uniqueElements(result));
    }
    next(selector) {
        const result = [];
        this.elements.forEach(el => {
            const next = el.nextElementSibling;
            if (next instanceof HTMLElement && d.matchesSelector(next, selector))
                result.push(next);
        });
        return new d(d.uniqueElements(result));
    }
    prev(selector) {
        const result = [];
        this.elements.forEach(el => {
            const prev = el.previousElementSibling;
            if (prev instanceof HTMLElement && d.matchesSelector(prev, selector))
                result.push(prev);
        });
        return new d(d.uniqueElements(result));
    }
    nextAll(selector) {
        return this.nextUntil(undefined, selector);
    }
    prevAll(selector) {
        return this.prevUntil(undefined, selector);
    }
    nextUntil(until, filter) {
        const result = [];
        this.elements.forEach(el => {
            let next = el.nextElementSibling;
            while (next instanceof HTMLElement && !(until && next.matches(until))) {
                if (d.matchesSelector(next, filter))
                    result.push(next);
                next = next.nextElementSibling;
            }
        });
        return new d(d.uniqueElements(result));
    }
    prevUntil(until, filter) {
        const result = [];
        this.elements.forEach(el => {
            let prev = el.previousElementSibling;
            while (prev instanceof HTMLElement && !(until && prev.matches(until))) {
                if (d.matchesSelector(prev, filter))
                    result.push(prev);
                prev = prev.previousElementSibling;
            }
        });
        return new d(d.uniqueElements(result));
    }
    first() {
        return new d(this.elements.length ? [this.elements[0]] : []);
    }
    last() {
        return new d(this.elements.length ? [this.elements[this.elements.length - 1]] : []);
    }
    eq(index) {
        const normalized = index < 0 ? this.elements.length + index : index;
        const element = this.elements[normalized];
        return new d(element ? [element] : []);
    }
    slice(start, end) {
        return new d(this.elements.slice(start, end));
    }
    filter(selectorOrCallback) {
        const result = this.elements.filter((el, index) => {
            if (typeof selectorOrCallback === 'string')
                return el.matches(selectorOrCallback);
            return selectorOrCallback.call(el, index, el);
        });
        return new d(result);
    }
    not(selectorOrCallback) {
        const result = this.elements.filter((el, index) => {
            if (typeof selectorOrCallback === 'string')
                return !el.matches(selectorOrCallback);
            return !selectorOrCallback.call(el, index, el);
        });
        return new d(result);
    }
    has(selector) {
        const targets = typeof selector === 'string' ? null : selector instanceof d ? selector.elements : [selector];
        const result = this.elements.filter(el => {
            if (typeof selector === 'string')
                return el.querySelector(selector) !== null;
            return (targets || []).some(target => target !== el && el.contains(target));
        });
        return new d(result);
    }
    is(selector) {
        if (typeof selector === 'string')
            return this.elements.some(el => el.matches(selector));
        const targets = selector instanceof d ? selector.elements : [selector];
        return this.elements.some(el => targets.includes(el));
    }
    add(selector, context) {
        const result = [...this.elements];
        if (typeof selector === 'string' && context) {
            const contexts = new d(context).elements;
            contexts.forEach(ctx => {
                result.push(...Array.from(ctx.querySelectorAll(selector)));
            });
        }
        else {
            result.push(...new d(selector).elements);
        }
        return new d(d.uniqueElements(result));
    }
    index(selector) {
        const first = this.elements[0];
        if (!first)
            return -1;
        if (selector === undefined) {
            const siblings = first.parentElement ? Array.from(first.parentElement.children) : [];
            return siblings.indexOf(first);
        }
        if (typeof selector === 'string') {
            return Array.from(document.querySelectorAll(selector)).indexOf(first);
        }
        const target = selector instanceof d ? selector.elements[0] : selector;
        return target ? this.elements.indexOf(target) : -1;
    }
    // Attributes and styles
    addClass(className) {
        const names = className.split(/\s+/).filter(Boolean);
        if (!names.length)
            return this;
        this.elements.forEach(el => el.classList.add(...names));
        return this;
    }
    removeClass(className) {
        if (className === undefined || !className.trim()) {
            this.elements.forEach(el => el.removeAttribute('class'));
            return this;
        }
        const names = className.split(/\s+/).filter(Boolean);
        this.elements.forEach(el => el.classList.remove(...names));
        return this;
    }
    toggleClass(className, state) {
        const names = className.split(/\s+/).filter(Boolean);
        this.elements.forEach(el => {
            names.forEach(name => {
                if (state === undefined)
                    el.classList.toggle(name);
                else
                    el.classList.toggle(name, state);
            });
        });
        return this;
    }
    hasClass(className) {
        const names = className.split(/\s+/).filter(Boolean);
        return this.elements.some(el => names.some(name => el.classList.contains(name)));
    }
    attr(nameOrAttributes, value) {
        if (typeof nameOrAttributes === 'string') {
            if (value === undefined)
                return this.elements[0]?.getAttribute(nameOrAttributes) || '';
            this.elements.forEach(el => {
                if (value === null)
                    el.removeAttribute(nameOrAttributes);
                else
                    el.setAttribute(nameOrAttributes, String(value));
            });
            return this;
        }
        Object.entries(nameOrAttributes).forEach(([name, attrValue]) => {
            this.elements.forEach(el => {
                if (attrValue === null)
                    el.removeAttribute(name);
                else
                    el.setAttribute(name, String(attrValue));
            });
        });
        return this;
    }
    removeAttr(names) {
        const tokens = names.split(/\s+/).filter(Boolean);
        this.elements.forEach(el => tokens.forEach(name => el.removeAttribute(name)));
        return this;
    }
    prop(nameOrProperties, value) {
        if (typeof nameOrProperties === 'string') {
            if (value === undefined)
                return this.elements[0]?.[nameOrProperties];
            this.elements.forEach(el => {
                el[nameOrProperties] = value;
            });
            return this;
        }
        this.elements.forEach(el => {
            Object.entries(nameOrProperties).forEach(([name, propValue]) => {
                el[name] = propValue;
            });
        });
        return this;
    }
    removeProp(name) {
        this.elements.forEach(el => {
            try {
                delete el[name];
            }
            catch {
                el[name] = undefined;
            }
        });
        return this;
    }
    data(keyOrValues, value) {
        if (typeof keyOrValues === 'string') {
            if (value === undefined)
                return this.elements[0]?.dataset[keyOrValues];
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
    removeData(key) {
        const tokens = key.split(/\s+/).filter(Boolean);
        this.elements.forEach(el => tokens.forEach(name => delete el.dataset[name]));
        return this;
    }
    css(propertyOrProperties, value) {
        if (typeof propertyOrProperties === 'string') {
            if (value === undefined) {
                const el = this.elements[0];
                if (!el)
                    return '';
                const computed = window.getComputedStyle(el);
                return (computed.getPropertyValue(d.kebab(propertyOrProperties)) ||
                    computed[propertyOrProperties] ||
                    '');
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
    width(value) {
        if (value === undefined) {
            const el = this.elements[0];
            return el ? d.boxMetrics(el).contentWidth : 0;
        }
        return this.css('width', value);
    }
    height(value) {
        if (value === undefined) {
            const el = this.elements[0];
            return el ? d.boxMetrics(el).contentHeight : 0;
        }
        return this.css('height', value);
    }
    innerWidth() {
        const el = this.elements[0];
        return el ? d.boxMetrics(el).innerWidth : 0;
    }
    innerHeight() {
        const el = this.elements[0];
        return el ? d.boxMetrics(el).innerHeight : 0;
    }
    outerWidth(includeMargin = false) {
        const el = this.elements[0];
        if (!el)
            return 0;
        const metrics = d.boxMetrics(el);
        return includeMargin ? metrics.outerWidth + metrics.marginX : metrics.outerWidth;
    }
    outerHeight(includeMargin = false) {
        const el = this.elements[0];
        if (!el)
            return 0;
        const metrics = d.boxMetrics(el);
        return includeMargin ? metrics.outerHeight + metrics.marginY : metrics.outerHeight;
    }
    offset(coordinates) {
        if (coordinates === undefined) {
            const el = this.elements[0];
            if (!el)
                return { top: 0, left: 0 };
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
            if (isStatic)
                el.style.position = 'relative';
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
    position() {
        const el = this.elements[0];
        if (!el)
            return { top: 0, left: 0 };
        const style = window.getComputedStyle(el);
        const marginTop = parseFloat(style.marginTop) || 0;
        const marginLeft = parseFloat(style.marginLeft) || 0;
        return {
            top: el.offsetTop - marginTop,
            left: el.offsetLeft - marginLeft
        };
    }
    scrollTop(value) {
        if (value === undefined)
            return this.elements[0]?.scrollTop ?? 0;
        const top = typeof value === 'number' ? value : parseFloat(value);
        this.elements.forEach(el => {
            el.scrollTop = Number.isFinite(top) ? top : 0;
        });
        return this;
    }
    scrollLeft(value) {
        if (value === undefined)
            return this.elements[0]?.scrollLeft ?? 0;
        const left = typeof value === 'number' ? value : parseFloat(value);
        this.elements.forEach(el => {
            el.scrollLeft = Number.isFinite(left) ? left : 0;
        });
        return this;
    }
    show() {
        this.elements.forEach(el => d.showElement(el));
        return this;
    }
    hide() {
        this.elements.forEach(el => d.hideElement(el));
        return this;
    }
    toggle(state) {
        if (state === undefined) {
            this.elements.forEach(el => {
                if (window.getComputedStyle(el).display === 'none')
                    d.showElement(el);
                else
                    d.hideElement(el);
            });
        }
        else if (state) {
            this.show();
        }
        else {
            this.hide();
        }
        return this;
    }
    html(content) {
        if (content === undefined)
            return this.elements[0]?.innerHTML || '';
        const value = String(content);
        this.elements.forEach(el => el.innerHTML = value);
        return this;
    }
    text(content) {
        if (content === undefined)
            return this.elements[0]?.textContent || '';
        const value = String(content);
        this.elements.forEach(el => el.textContent = value);
        return this;
    }
    val(value) {
        if (value === undefined) {
            const el = this.elements[0];
            if (!el)
                return '';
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
                }
                else {
                    el.value = Array.isArray(value) ? value[0] ?? '' : String(value);
                }
            }
            else {
                el.setAttribute('value', Array.isArray(value) ? value[0] ?? '' : String(value));
            }
        });
        return this;
    }
    append(...contents) {
        return this.insertAt('append', contents);
    }
    prepend(...contents) {
        return this.insertAt('prepend', contents);
    }
    before(...contents) {
        return this.insertAt('before', contents);
    }
    after(...contents) {
        return this.insertAt('after', contents);
    }
    appendTo(target) {
        return this.moveElementsTo(d.normalize(target), 'append');
    }
    prependTo(target) {
        return this.moveElementsTo(d.normalize(target), 'prepend');
    }
    insertBefore(target) {
        return this.moveElementsTo(d.normalize(target), 'before');
    }
    insertAfter(target) {
        return this.moveElementsTo(d.normalize(target), 'after');
    }
    replaceWith(...contents) {
        this.elements.forEach((target, index) => {
            const parent = target.parentNode;
            if (!parent)
                return;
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
    replaceAll(target) {
        const targets = d.normalize(target);
        targets.forEach((targetEl, index) => {
            const parent = targetEl.parentNode;
            if (!parent)
                return;
            const isLast = index === targets.length - 1;
            const fragment = document.createDocumentFragment();
            this.elements.forEach(el => fragment.appendChild(isLast ? el : el.cloneNode(true)));
            parent.replaceChild(fragment, targetEl);
        });
        return this;
    }
    clone(withDataAndEvents = false) {
        const clones = this.elements.map(el => el.cloneNode(true));
        const result = new d(clones);
        if (withDataAndEvents) {
            this.elements.forEach((el, index) => {
                const bindings = d.eventRegistry.get(el) || [];
                bindings.forEach(binding => {
                    result.bindToElement(clones[index], binding.eventName, binding.selector, binding.handler, false);
                });
            });
        }
        return result;
    }
    wrap(wrapper) {
        this.elements.forEach(el => {
            const parent = el.parentNode;
            if (!parent)
                return;
            const wrapperEl = d.createWrapperElement(wrapper);
            if (!wrapperEl)
                return;
            parent.insertBefore(wrapperEl, el);
            d.deepestChild(wrapperEl).appendChild(el);
        });
        return this;
    }
    wrapInner(wrapper) {
        this.elements.forEach(el => {
            const wrapperEl = d.createWrapperElement(wrapper);
            if (!wrapperEl)
                return;
            const container = d.deepestChild(wrapperEl);
            while (el.firstChild)
                container.appendChild(el.firstChild);
            el.appendChild(wrapperEl);
        });
        return this;
    }
    wrapAll(wrapper) {
        const first = this.elements[0];
        if (!first || !first.parentNode)
            return this;
        const wrapperEl = d.createWrapperElement(wrapper);
        if (!wrapperEl)
            return this;
        const parent = first.parentNode;
        parent.insertBefore(wrapperEl, first);
        const container = d.deepestChild(wrapperEl);
        this.elements.forEach(el => container.appendChild(el));
        return this;
    }
    unwrap(selector) {
        const parents = [];
        this.elements.forEach(el => {
            const parent = el.parentElement;
            if (parent && parent !== document.body && parent !== document.documentElement) {
                parents.push(parent);
            }
        });
        d.uniqueElements(parents).forEach(parent => {
            if (selector && !parent.matches(selector))
                return;
            const grandParent = parent.parentNode;
            if (!grandParent)
                return;
            while (parent.firstChild)
                grandParent.insertBefore(parent.firstChild, parent);
            grandParent.removeChild(parent);
        });
        return this;
    }
    remove() {
        this.off();
        this.elements.forEach(el => el.remove());
        return this;
    }
    detach() {
        this.elements.forEach(el => el.remove());
        return this;
    }
    empty() {
        this.elements.forEach(el => el.innerHTML = '');
        return this;
    }
    on(eventOrMap, selectorOrHandler, maybeHandler) {
        if (typeof eventOrMap !== 'string') {
            Object.entries(eventOrMap).forEach(([event, handler]) => {
                this.bindEventTokens(event, undefined, handler, false);
            });
            return this;
        }
        if (typeof selectorOrHandler === 'string') {
            if (!maybeHandler)
                return this;
            this.bindEventTokens(eventOrMap, selectorOrHandler, maybeHandler, false);
            return this;
        }
        if (!selectorOrHandler)
            return this;
        this.bindEventTokens(eventOrMap, undefined, selectorOrHandler, false);
        return this;
    }
    one(event, selectorOrHandler, maybeHandler) {
        if (typeof selectorOrHandler === 'string') {
            if (!maybeHandler)
                return this;
            this.bindEventTokens(event, selectorOrHandler, maybeHandler, true);
            return this;
        }
        this.bindEventTokens(event, undefined, selectorOrHandler, true);
        return this;
    }
    off(events, selectorOrHandler, maybeHandler) {
        let selector;
        let handler;
        if (typeof selectorOrHandler === 'string') {
            selector = selectorOrHandler;
            handler = maybeHandler;
        }
        else {
            handler = selectorOrHandler;
        }
        const tokens = events ? events.split(/\s+/).filter(Boolean) : [];
        this.elements.forEach(el => {
            const bindings = d.eventRegistry.get(el) || [];
            [...bindings].forEach(binding => {
                if (tokens.length && !tokens.some(token => d.eventMatches(binding.eventName, token)))
                    return;
                if (selector !== undefined && binding.selector !== selector)
                    return;
                if (handler && binding.handler !== handler)
                    return;
                this.detachBinding(binding);
            });
        });
        return this;
    }
    trigger(event, data) {
        const type = d.eventType(event);
        if (!type)
            return this;
        this.elements.forEach(el => {
            el.dispatchEvent(new CustomEvent(type, { detail: data, bubbles: true, cancelable: true }));
        });
        return this;
    }
    // Storage and iteration
    get(index = 0) {
        const normalized = index < 0 ? this.elements.length + index : index;
        return this.elements[normalized];
    }
    toArray() {
        return [...this.elements];
    }
    each(callback) {
        this.elements.forEach((el, i) => callback(i, el));
        return this;
    }
    get length() {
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
export function _d(selector) {
    if (selector instanceof d)
        return selector;
    return new d(selector);
}
/**
 * Event types for all components
 */
export var devinuxEvents;
(function (devinuxEvents) {
    devinuxEvents["click"] = "click";
    devinuxEvents["mousedown"] = "mousedown";
    devinuxEvents["mouseup"] = "mouseup";
    devinuxEvents["mousemove"] = "mousemove";
    devinuxEvents["mouseenter"] = "mouseenter";
    devinuxEvents["mouseleave"] = "mouseleave";
    devinuxEvents["keydown"] = "keydown";
    devinuxEvents["keyup"] = "keyup";
    devinuxEvents["keypress"] = "keypress";
    devinuxEvents["focus"] = "focus";
    devinuxEvents["blur"] = "blur";
    devinuxEvents["change"] = "change";
    devinuxEvents["input"] = "input";
    devinuxEvents["submit"] = "submit";
    devinuxEvents["reset"] = "reset";
    devinuxEvents["select"] = "select";
    devinuxEvents["scroll"] = "scroll";
    devinuxEvents["resize"] = "resize";
    devinuxEvents["load"] = "load";
    devinuxEvents["error"] = "error";
    devinuxEvents["custom"] = "custom";
})(devinuxEvents || (devinuxEvents = {}));
/**
 * Base class for all Devinux components.
 *
 * Extends the `d` DOM wrapper, so every component instance is itself a wrapper
 * over its rendered root element (`component.get(0)`, `component.find(...)`,
 * `component.addClass(...)`, `component.show()`, `_d(component)`, ...).
 * `initialize()` keeps the inherited wrapper in sync with `$element`.
 */
export class devinux extends d {
    classid;
    id;
    element = null;
    $element = null;
    eventHandlers = new Map();
    constructor(cid) {
        super();
        this.classid = cid;
        this.id = this.generateId();
    }
    generateId() {
        return `${this.classid}-${Math.random().toString(36).substr(2, 9)}`;
    }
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
    static from(target, option) {
        const instance = new this(option);
        const source = devinux.resolveTarget(target);
        const rendered = instance.render().get(0);
        if (!source || !rendered)
            return instance;
        if (source.id) {
            instance.id = source.id;
            rendered.id = source.id;
        }
        source.classList.forEach(name => {
            if (!rendered.classList.contains(name))
                rendered.classList.add(name);
        });
        devinux.copyTargetStyles(source, rendered, option);
        instance.absorbTarget(source);
        source.replaceWith(rendered);
        return instance;
    }
    static copyTargetStyles(source, target, option) {
        const raw = source.getAttribute('style')?.trim();
        if (!raw)
            return;
        const record = option && typeof option === 'object'
            ? option
            : null;
        const optionStyle = record && record.style && typeof record.style === 'object'
            ? record.style
            : null;
        const declarations = devinux.splitStyleDeclarations(raw).filter(declaration => {
            const separator = declaration.indexOf(':');
            if (separator <= 0)
                return false;
            const prop = declaration.slice(0, separator).trim();
            const camel = prop.replace(/-([a-z])/g, (_match, letter) => letter.toUpperCase());
            const overridden = (record !== null && record[camel] !== undefined) ||
                (optionStyle !== null && (optionStyle[prop] !== undefined || optionStyle[camel] !== undefined));
            return !overridden;
        });
        if (declarations.length === 0)
            return;
        const existing = target.style.cssText.trim();
        target.style.cssText = (existing ? existing + '; ' : '') + declarations.join('; ');
    }
    static splitStyleDeclarations(cssText) {
        const declarations = [];
        let start = 0;
        let depth = 0;
        let quote = '';
        for (let index = 0; index < cssText.length; index += 1) {
            const char = cssText[index];
            if (quote) {
                if (char === quote && cssText[index - 1] !== '\\')
                    quote = '';
                continue;
            }
            if (char === '"' || char === "'") {
                quote = char;
            }
            else if (char === '(') {
                depth += 1;
            }
            else if (char === ')') {
                depth = Math.max(0, depth - 1);
            }
            else if (char === ';' && depth === 0) {
                const part = cssText.slice(start, index).trim();
                if (part)
                    declarations.push(part);
                start = index + 1;
            }
        }
        const tail = cssText.slice(start).trim();
        if (tail)
            declarations.push(tail);
        return declarations;
    }
    static resolveTarget(target) {
        if (typeof target === 'string') {
            try {
                return document.querySelector(target);
            }
            catch {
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
    absorbTarget(_source) {
        // Override in subclasses that can adopt existing content.
    }
    /**
     * Get the rendered element
     */
    getElement() {
        return this.element;
    }
    /**
     * Get the d wrapper for the element
     */
    get$() {
        return this.$element;
    }
    /**
     * Initialize the component after render
     */
    initialize() {
        if (this.$element) {
            this.element = this.$element.get(0) || null;
            this.setElements(this.$element.toArray());
            this.bindEvents();
        }
    }
    /**
     * Bind event handlers
     */
    bindEvents() {
        // Override in subclasses
    }
    on(eventOrMap, selectorOrHandler, maybeHandler) {
        if (typeof eventOrMap === 'string' && typeof selectorOrHandler === 'function') {
            if (!this.eventHandlers.has(eventOrMap)) {
                this.eventHandlers.set(eventOrMap, []);
            }
            this.eventHandlers.get(eventOrMap).push(selectorOrHandler);
            return this;
        }
        super.on(eventOrMap, selectorOrHandler, maybeHandler);
        return this;
    }
    off(events, selectorOrHandler, maybeHandler) {
        if (!events) {
            this.eventHandlers.clear();
            super.off();
            return this;
        }
        if (typeof selectorOrHandler === 'string') {
            super.off(events, selectorOrHandler, maybeHandler);
            return this;
        }
        if (typeof selectorOrHandler === 'function') {
            const handlers = this.eventHandlers.get(events) || [];
            const index = handlers.indexOf(selectorOrHandler);
            if (index > -1)
                handlers.splice(index, 1);
            super.off(events, selectorOrHandler);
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
    trigger(event, data) {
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
    setAttr(name, value) {
        this.$element?.attr(name, value);
        return this;
    }
    /**
     * Get attribute
     */
    getAttr(name) {
        const result = this.$element?.attr(name);
        return typeof result === 'string' ? result : '';
    }
    /**
     * Add CSS class
     */
    addClass(className) {
        this.$element?.addClass(className);
        return this;
    }
    /**
     * Remove CSS class
     */
    removeClass(className) {
        this.$element?.removeClass(className);
        return this;
    }
    /**
     * Toggle CSS class
     */
    toggleClass(className) {
        this.$element?.toggleClass(className);
        return this;
    }
    /**
     * Set style property
     */
    setStyle(property, value) {
        this.$element?.css(property, value);
        return this;
    }
    /**
     * Get design token value
     */
    getToken(path) {
        const keys = path.split('.');
        let value = designTokens;
        for (const key of keys) {
            value = value?.[key];
        }
        return value;
    }
    /**
     * Escape a string for safe use in HTML text and attribute values
     */
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text ?? '';
        return div.innerHTML
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }
    /**
     * Apply the option style map to an element
     */
    applyStyles(element, styles) {
        if (!element || !styles)
            return;
        Object.entries(styles).forEach(([property, value]) => {
            element.style.setProperty(property, value);
        });
    }
    /**
     * Destroy component and clean up
     */
    destroy() {
        this.eventHandlers.clear();
        this.off();
        this.$element?.remove();
        this.element = null;
        this.$element = null;
        this.setElements([]);
    }
}
//# sourceMappingURL=devinux.js.map