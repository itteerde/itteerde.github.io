import type { EdgeData, GraphData, GraphMeta, NodeData } from '../types';
/** Collects nodes/edges while importing; guarantees unique ids and existing endpoints. */
export declare class GraphBuilder {
    directed: boolean;
    meta: GraphMeta;
    warnings: string[];
    private nodes;
    private edges;
    private edgeIds;
    hasNode(id: string): boolean;
    node(id: string): NodeData | undefined;
    addNode(id: string, patch?: Partial<NodeData>): NodeData;
    ensureNode(id: string): NodeData;
    addEdge(source: string, target: string, patch?: Partial<EdgeData>): EdgeData;
    build(): GraphData;
}
export declare function toNumber(v: unknown): number | undefined;
export declare function toBool(v: unknown): boolean | undefined;
/** `#rgb`/`#rrggbb`/`#rrggbbaa` -> `#RRGGBB`, anything else -> undefined. */
export declare function toHex6(c: string | undefined): string | undefined;
