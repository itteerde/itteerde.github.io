import type { EdgeStyle, GraphscapeConfig, NodeStyle } from './config';
import type { Graph } from './graph';
import type { EdgeData, NodeData } from './types';
/** Order of first appearance of each node group; used to pick palette colors. */
export declare function buildGroupIndex(graph: Graph): Map<string, number>;
/** defaults < group color < rules (in order) < values stored on the node itself */
export declare function resolveNodeStyle(node: NodeData, cfg: GraphscapeConfig, groups: Map<string, number>): NodeStyle;
export interface WeightRange {
    min: number;
    max: number;
}
export declare function resolveEdgeStyle(edge: EdgeData, weight: number, cfg: GraphscapeConfig, range: WeightRange): EdgeStyle;
