import type { Graph } from '../graph';
import type { Vec3 } from '../types';
import { type PlaceOptions } from './boxes';
/** Ring whose circumference fits all boxes; arcs are proportional to the node sizes. */
export declare function circleLayout(graph: Graph, o: PlaceOptions): Map<string, Vec3>;
/** Regular grid with cells large enough for the biggest box; roughly square overall. */
export declare function gridLayout(graph: Graph, o: PlaceOptions): Map<string, Vec3>;
/** Fibonacci sphere with the radius chosen so every node gets about its own square of surface. */
export declare function sphereLayout(graph: Graph, o: PlaceOptions): Map<string, Vec3>;
export declare function randomLayout(graph: Graph, o: PlaceOptions): Map<string, Vec3>;
