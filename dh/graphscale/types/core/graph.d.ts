import { Emitter } from './events';
import { type EdgeData, type GraphData, type GraphMeta, type NodeData, type Vec3 } from './types';
export type ChangeKind = 'structure' | 'position';
export interface GraphEvents {
    change: {
        kind: ChangeKind;
    };
}
/**
 * In-memory graph model: directed or undirected, weighted (default weight 1),
 * with multi edges and self loops. Emits `change` events for views and editors.
 */
export declare class Graph {
    directed: boolean;
    meta: GraphMeta;
    readonly events: Emitter<GraphEvents>;
    private nodeMap;
    private edgeMap;
    private seq;
    private nodeList;
    private edgeList;
    constructor(data?: Partial<GraphData>);
    get nodes(): NodeData[];
    get edges(): EdgeData[];
    hasNode(id: string): boolean;
    getNode(id: string): NodeData | undefined;
    getEdge(id: string): EdgeData | undefined;
    /** Replace the whole content. Throws if an edge references an unknown node. */
    load(data: Partial<GraphData>, emit?: boolean): void;
    clear(): void;
    addNode(partial?: Partial<NodeData>): NodeData;
    /** Patch a node. A value of `undefined` removes the field. */
    updateNode(id: string, patch: Partial<Omit<NodeData, 'id'>>): NodeData;
    /** Removes a node and all incident edges. Returns the ids of the removed edges. */
    removeNode(id: string): string[];
    addEdge(partial: Partial<EdgeData> & {
        source: string;
        target: string;
    }): EdgeData;
    updateEdge(id: string, patch: Partial<Omit<EdgeData, 'id'>>): EdgeData;
    removeEdge(id: string): boolean;
    setDirected(directed: boolean): void;
    edgesOf(nodeId: string): EdgeData[];
    degree(nodeId: string): number;
    weightOf(edge: EdgeData): number;
    isDirected(edge: EdgeData): boolean;
    /** Sets positions of many nodes and emits a single `position` event. */
    setPositions(entries: Iterable<[string, Vec3]>): void;
    toData(): GraphData;
    private emit;
    private invalidate;
    private freeId;
}
