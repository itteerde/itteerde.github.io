import type { GraphData, ImportResult } from '../types';
export interface GraphMLImportOptions {
    /** Multiplier applied to yEd pixel coordinates and sizes. Default 0.5. */
    scale?: number;
    /** Treat purely numeric edge labels (common in yEd) as weights. Default false. */
    numericLabelsAsWeights?: boolean;
}
/** Reads GraphML including yEd (yFiles) extensions: shapes, colors, positions, arrows, UML class nodes, groups. */
export declare function parseGraphML(text: string, opts?: GraphMLImportOptions): ImportResult;
export interface GraphMLExportOptions {
    /** Inverse of the import scale. Default 0.5. */
    scale?: number;
    /** Node diameter used when a node has no size. Default 14. */
    defaultSize?: number;
}
/** Writes GraphML that opens in yEd (graphics included) and keeps URLs, weights, groups and extra props as data keys. */
export declare function serializeGraphML(g: GraphData, opts?: GraphMLExportOptions): string;
