export interface LinkPolicy {
    /** Prefix for relative paths, e.g. "content/". */
    baseUrl: string;
    /** Allow absolute http(s)/mailto URLs. Relative paths are always allowed. */
    allowAbsolute: boolean;
}
/**
 * Validates and resolves a node/edge URL. Returns `null` for anything unsafe
 * (javascript:, data:, file: ...) or for absolute URLs when they are not allowed.
 */
export declare function resolveUrl(raw: string | undefined, policy: LinkPolicy): string | null;
export type OpenLinksMode = 'click' | 'dblclick' | 'ctrl-click' | 'never';
/** Short phrase for tooltips: how the visitor opens a link with the given mode ("" for `never`). */
export declare function describeLinkGesture(mode: OpenLinksMode, mac?: boolean): string;
