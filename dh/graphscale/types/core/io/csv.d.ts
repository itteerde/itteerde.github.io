import type { GraphData, ImportResult } from '../types';
/**
 * Edge list. With a header row (source,target,weight,label,url,directed) columns are
 * matched by name, otherwise by position (source, target, weight, label).
 * A row with an empty target declares an isolated node.
 */
export declare function parseCsv(text: string, directed?: boolean): ImportResult;
export declare function serializeCsv(g: GraphData): string;
