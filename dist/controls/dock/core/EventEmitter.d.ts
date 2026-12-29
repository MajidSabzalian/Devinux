/**
 * Tiny, dependency-free event emitter.
 *
 * Handlers are invoked with a single payload object. A failing listener never
 * breaks the emitting operation; the error is re-thrown asynchronously so it is
 * still visible in the console.
 */
export declare class EventEmitter {
    #private;
    /**
     * Subscribe to an event.
     * @param {string} eventName
     * @param {(payload:any)=>void} handler
     * @returns {() => void} unsubscribe function
     */
    on(eventName: any, handler: any): () => void;
    /** Subscribe once. */
    once(eventName: any, handler: any): () => void;
    /** Unsubscribe. */
    off(eventName: any, handler: any): void;
    /** Emit an event. */
    emit(eventName: any, payload?: {}): void;
    /** Number of listeners for an event (useful in tests). */
    listenerCount(eventName: any): any;
    /** Remove every listener, optionally for a single event. */
    removeAllListeners(eventName: any): void;
}
