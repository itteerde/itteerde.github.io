/** Small deterministic PRNG (mulberry32) so layouts and generated graphs are reproducible. */
export declare function mulberry32(seed: number): () => number;
