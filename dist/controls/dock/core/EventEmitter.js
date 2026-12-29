// @ts-nocheck
// Devinux UI Toolkit - Dock internal module
// Ported from the Dock docking framework; runtime code is kept unchanged and
// intentionally not type-checked here. The public face is devinuxDockManager.
/**
 * Tiny, dependency-free event emitter.
 *
 * Handlers are invoked with a single payload object. A failing listener never
 * breaks the emitting operation; the error is re-thrown asynchronously so it is
 * still visible in the console.
 */
export class EventEmitter {
    #events = new Map();
    /**
     * Subscribe to an event.
     * @param {string} eventName
     * @param {(payload:any)=>void} handler
     * @returns {() => void} unsubscribe function
     */
    on(eventName, handler) {
        if (typeof handler !== 'function') {
            throw new TypeError('Event handler must be a function.');
        }
        if (!this.#events.has(eventName))
            this.#events.set(eventName, new Set());
        this.#events.get(eventName).add(handler);
        return () => this.off(eventName, handler);
    }
    /** Subscribe once. */
    once(eventName, handler) {
        const off = this.on(eventName, (payload) => {
            off();
            handler(payload);
        });
        return off;
    }
    /** Unsubscribe. */
    off(eventName, handler) {
        const bucket = this.#events.get(eventName);
        if (!bucket)
            return;
        bucket.delete(handler);
        if (bucket.size === 0)
            this.#events.delete(eventName);
    }
    /** Emit an event. */
    emit(eventName, payload = {}) {
        const bucket = this.#events.get(eventName);
        if (!bucket)
            return;
        for (const handler of [...bucket]) {
            try {
                handler(payload);
            }
            catch (error) {
                queueMicrotask(() => {
                    throw error;
                });
            }
        }
    }
    /** Number of listeners for an event (useful in tests). */
    listenerCount(eventName) {
        return this.#events.get(eventName)?.size ?? 0;
    }
    /** Remove every listener, optionally for a single event. */
    removeAllListeners(eventName) {
        if (eventName)
            this.#events.delete(eventName);
        else
            this.#events.clear();
    }
}
//# sourceMappingURL=EventEmitter.js.map