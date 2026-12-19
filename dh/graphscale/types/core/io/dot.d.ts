import type { GraphData, ImportResult } from '../types';
/** Parses the commonly used DOT subset: nodes, edges (chains), attributes, defaults, subgraphs/clusters. */
export declare function parseDot(text: string): ImportResult;
export declare function serializeDot(g: GraphData): string;
