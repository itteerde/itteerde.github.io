import { parseCsv, serializeCsv } from './csv';
import { parseDot, serializeDot } from './dot';
import { parseGml, serializeGml } from './gml';
import { parseGraphML, serializeGraphML } from './graphml';
import { parseJson, serializeJson } from './json';
import type { GraphData, ImportResult } from '../types';
export type GraphFormat = 'json' | 'graphml' | 'gml' | 'dot' | 'csv';
export interface FormatInfo {
    id: GraphFormat;
    label: string;
    extensions: string[];
    mime: string;
}
export declare const FORMATS: FormatInfo[];
export interface ImportOptions {
    /** Skip auto detection. */
    format?: GraphFormat;
    /** File name or URL, used for format detection by extension. */
    filename?: string;
    /** Default direction for formats that do not carry it (CSV). */
    directed?: boolean;
    /** GraphML: multiplier for yEd pixel units (default 0.5). */
    scale?: number;
    /** GraphML: treat numeric edge labels as weights. */
    numericLabelsAsWeights?: boolean;
}
export declare function detectFormat(text: string, filename?: string): GraphFormat;
export declare function parseGraph(text: string, opts?: ImportOptions): ImportResult;
export declare function serializeGraph(data: GraphData, format: GraphFormat): string;
export { parseCsv, serializeCsv, parseDot, serializeDot, parseGml, serializeGml, parseGraphML, serializeGraphML, parseJson, serializeJson };
