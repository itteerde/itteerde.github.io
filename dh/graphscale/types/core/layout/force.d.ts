import type { Graph } from '../graph';
import type { Dimension, Vec3 } from '../types';
export interface ForceOptions {
    dimension: Dimension;
    idealLength: number;
    gravity: number;
    /** `closer`: heavier edge = shorter (similarity, strength). `longer`: heavier edge = longer (distance, cost). */
    weightMode: 'ignore' | 'closer' | 'longer';
    seed: number;
}
/**
 * Fruchterman–Reingold style simulation with a spatial grid for repulsion, so it stays usable
 * for several thousand nodes. Deterministic for a given seed. Works in 2D and 3D.
 */
export declare class ForceSimulation {
    readonly ids: string[];
    readonly pos: Float64Array;
    temperature: number;
    private readonly t0;
    private readonly n;
    private readonly k;
    private readonly dim3;
    private readonly disp;
    private readonly fixed;
    private readonly ea;
    private readonly eb;
    private readonly es;
    private readonly index;
    private readonly rnd;
    private readonly gravity;
    constructor(graph: Graph, o: ForceOptions);
    /**
     * In 3D, a start that is flat along an axis (typically all z = 0 after a 2D layout) stays flat: all forces point within
     * the plane. A small seeded random push along such an axis lets the layout use the third dimension.
     */
    private leaveFlatAxes;
    /** 1 at the start, approaching 0 when the layout has settled. */
    get alpha(): number;
    /** Fix a node at a position (e.g. while the user drags it). */
    pin(id: string, p: Vec3): void;
    unpin(id: string, keepPinned?: boolean): void;
    step(): void;
    entries(): [string, Vec3][];
    /** Writes the current positions into the graph (one `position` event). */
    commit(graph: Graph): void;
}
