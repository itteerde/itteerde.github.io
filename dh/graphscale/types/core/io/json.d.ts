import type { GraphData, ImportResult } from '../types';
/**
 * Accepts the native Graphscape format, D3 node-link JSON ({nodes, links}) and
 * Cytoscape.js elements ({elements: {nodes: [{data}], edges: [{data}]}}).
 */
export declare function parseJson(text: string): ImportResult;
export declare function serializeJson(data: GraphData): string;
