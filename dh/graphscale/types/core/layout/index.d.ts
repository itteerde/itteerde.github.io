import type { LayoutName } from '../config';
import type { Graph } from '../graph';
import type { Dimension, Vec3 } from '../types';
import { nodeBoxes, estimateTextBox, type Box } from './boxes';
import { ForceSimulation } from './force';
import { layeredLayout } from './layered';
import { circleLayout, gridLayout, randomLayout, sphereLayout } from './simple';
import { treeLayout } from './tree';
export { ForceSimulation, layeredLayout, treeLayout, circleLayout, gridLayout, sphereLayout, randomLayout, nodeBoxes, estimateTextBox };
export type { ForceOptions } from './force';
export type { Box, PlaceOptions } from './boxes';
export interface LayoutOptions {
    dimension: Dimension;
    /** Distance between nodes when no boxes are given, minimum otherwise. */
    spacing: number;
    /** Free space between node boxes in the placement layouts. */
    gap: number;
    /** Node footprints (body + label); see `nodeBoxes`. Without them nodes are treated as `spacing` x `spacing` squares. */
    boxes?: Map<string, Box>;
    /** Spring length of the force layout. */
    idealLength: number;
    gravity: number;
    weightMode: 'ignore' | 'closer' | 'longer';
    direction: 'TB' | 'LR';
    seed: number;
    /** Maximum iterations of the synchronous force layout. */
    iterations: number;
}
export declare const DEFAULT_LAYOUT_OPTIONS: LayoutOptions;
export declare const LAYOUT_NAMES: LayoutName[];
/** Computes positions without touching the graph. `force` runs synchronously to completion. */
export declare function computeLayout(graph: Graph, name: LayoutName, options?: Partial<LayoutOptions>): Map<string, Vec3>;
/**
 * Gives nodes without coordinates a start position: next to an already positioned neighbour,
 * otherwise random inside the occupied area. Returns how many nodes were placed. Emits no event.
 */
export declare function placeNewNodes(graph: Graph, dimension: Dimension, idealLength: number, seed: number): number;
