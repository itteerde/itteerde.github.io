import type { Graph } from '../graph';
import type { Vec3 } from '../types';
import { type PlaceOptions } from './boxes';
export interface LayeredOptions extends PlaceOptions {
    /** TB: top to bottom, LR: left to right. */
    direction: 'TB' | 'LR';
}
/**
 * Hierarchical layout (Sugiyama style) for DAG-like graphs with cross links: cycle removal (DFS),
 * longest-path layering, barycenter ordering, then placement that respects the real node boxes.
 * For clean trees use `treeLayout`.
 */
export declare function layeredLayout(graph: Graph, o: LayeredOptions): Map<string, Vec3>;
