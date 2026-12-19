import type { Graph } from '../graph';
import type { Vec3 } from '../types';
import { type PlaceOptions } from './boxes';
export interface TreeOptions extends PlaceOptions {
    direction: 'TB' | 'LR';
}
/**
 * Clean tidy tree for (mostly) hierarchical graphs.
 * Roots are the nodes without incoming edges (for undirected graphs the best connected node of each component);
 * every other node hangs below the first parent that reaches it, so extra links (DAG edges, cycles) are simply drawn
 * across. Each parent is centered over its children, subtrees never overlap and siblings keep the node boxes apart.
 */
export declare function treeLayout(graph: Graph, o: TreeOptions): Map<string, Vec3>;
