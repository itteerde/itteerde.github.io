import type { GraphData } from './types';
export interface GenerateOptions {
    nodes: number;
    clusters?: number;
    /** Average number of edges per node. */
    avgDegree?: number;
    /** Fraction of edges that connect different clusters. */
    crossRatio?: number;
    directed?: boolean;
    weighted?: boolean;
    seed?: number;
}
/** Random clustered graph, e.g. for demos and performance tests. */
export declare function generateClustered(o: GenerateOptions): GraphData;
export interface MixedNetworkOptions {
    nodes: number;
    seed?: number;
    directed?: boolean;
}
/**
 * Network with very different degrees of connectivity, for demos and stress tests:
 * dense cliques (3-9 nodes), a scale-free part with hubs, chains that end in rings, pendant leaves,
 * isolated nodes, a few bridges between the parts, parallel edges and self loops.
 * Groups: Cliques, Hubs, Chains, Leaves, Isolated.
 */
export declare function generateMixedNetwork(o: MixedNetworkOptions): GraphData;
