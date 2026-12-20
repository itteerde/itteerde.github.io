import type { NamedView, SavedView } from './types';
/** Validates a view read from a file; returns undefined (and so no start view) for anything malformed. */
export declare function parseSavedView(raw: unknown): SavedView | undefined;
/** Tidy numbers for the file (three decimals). */
export declare function roundSavedView(v: SavedView): SavedView;
/**
 * Half height to show so that everything that was visible when the view was saved stays visible in a window with
 * another shape ("contain"): a window that is relatively narrower than the saved one has to show more height.
 */
export declare function framedHalfHeight(v: SavedView, aspect: number): number;
/** The named views of a file. Entries without a usable name or view, and repeated names, are dropped and counted. */
export declare function parseNamedViews(raw: unknown): {
    views: NamedView[];
    dropped: number;
};
/** True when two views describe the same camera (compared at the stored precision). */
export declare function sameSavedView(a: SavedView | undefined, b: SavedView | undefined): boolean;
/** URL friendly form of a view name: "Café Overview" becomes "cafe-overview". */
export declare function viewSlug(name: string): string;
/**
 * The view a page address asks for (the text after `#`): the exact name, the name
 * ignoring case, or its URL friendly form, in that order of preference.
 */
export declare function findViewByUrlName(views: NamedView[], text: string): NamedView | undefined;
export interface ViewMenuEntry {
    label: string;
    view: SavedView;
    /** The entry is the start view of the graph. */
    start: boolean;
}
/** What the views menu of a viewer lists: the start view first (so there is always a way back to it), then the named views. */
export declare function viewMenuEntries(meta: {
    view?: SavedView;
    views?: NamedView[];
} | undefined): ViewMenuEntry[];
