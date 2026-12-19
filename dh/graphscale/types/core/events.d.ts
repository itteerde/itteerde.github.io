type Handler<T> = (payload: T) => void;
/** Minimal typed event emitter. */
export declare class Emitter<E> {
    private map;
    on<K extends keyof E>(type: K, fn: Handler<E[K]>): () => void;
    off<K extends keyof E>(type: K, fn: Handler<E[K]>): void;
    emit<K extends keyof E>(type: K, payload: E[K]): void;
    clear(): void;
}
export {};
