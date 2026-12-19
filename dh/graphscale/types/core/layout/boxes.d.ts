import type { GraphscapeConfig } from '../config';
import type { Graph } from '../graph';
/** Footprint of a node including its label, in world units. */
export interface Box {
    w: number;
    h: number;
}
/** Shared by all placement layouts. */
export interface PlaceOptions {
    /** Fallback box size and minimum distance when no boxes are given. */
    spacing: number;
    /** Free space kept between boxes. */
    gap: number;
    boxes?: Map<string, Box>;
    dim3?: boolean;
    seed?: number;
}
export declare function estimateTextBox(text: string, size: number, maxChars: number): Box;
export declare function boxOf(o: PlaceOptions, id: string): Box;
/** Size of the box the placement layouts should reserve for a node (node body + label + sublabel, or the whole card). */
export declare function nodeBoxes(graph: Graph, cfg: GraphscapeConfig, dim3?: boolean): Map<string, Box>;
