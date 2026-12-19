import type { Graph } from './graph';
import type { SearchField } from './types';
export interface SearchTerm {
    /** Set for `field:term`, otherwise the term is looked up in all configured fields. */
    field?: SearchField;
    term: string;
}
/** `group:Sales ada "new york" tag:team` becomes four terms; all of them have to match. */
export declare function parseQuery(query: string): SearchTerm[];
export interface SearchOptions {
    fields?: SearchField[];
    /** Terms shorter than this are ignored. Default 2. */
    minChars?: number;
}
export interface SearchResult {
    query: string;
    /** Matching node ids in graph order. */
    ids: string[];
    /** The query had text but every term was shorter than `minChars`. */
    tooShort: boolean;
}
/**
 * Substring search over the nodes of a graph. The lower-cased text of every node is prepared once, so each
 * keystroke is a plain `includes` scan: well below a millisecond per 1000 nodes. Rebuild after the graph changed.
 */
export declare class NodeSearchIndex {
    private entries;
    constructor(graph: Graph);
    search(query: string, opts?: SearchOptions): SearchResult;
}
export declare function searchNodes(graph: Graph, query: string, opts?: SearchOptions): SearchResult;
