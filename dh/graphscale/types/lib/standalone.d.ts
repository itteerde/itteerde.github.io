import { GraphView } from './view';
export * from './index';
/** The view created by `autoInit` for an element, if any. */
export declare function getInstance(el: Element): GraphView | undefined;
/**
 * Turns every `<div data-graphscape data-src="graph.graphml">` into a view.
 * Optional attributes: `data-config` (JSON file, comments and trailing commas allowed), `data-theme`, `data-dimension`, `data-directed` (CSV only).
 * Paths are relative to the page.
 */
export declare function autoInit(root?: ParentNode): Promise<GraphView[]>;
