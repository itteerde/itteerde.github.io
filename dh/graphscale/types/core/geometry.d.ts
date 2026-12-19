import type { NodeShape, Vec3 } from './types';
/** Collision body of a node used for edge clipping and picking. */
export interface Body {
    pos: Vec3;
    /** Half width / half height (in 3D both equal the sphere radius). */
    hw: number;
    hh: number;
    ellipse: boolean;
}
export declare function isEllipseShape(shape: NodeShape): boolean;
export declare function nodeExtents(shape: NodeShape, size: number, aspect: number, dim3: boolean): {
    hw: number;
    hh: number;
};
export declare function inside(p: Vec3, b: Body, dim3: boolean): boolean;
export declare const dist3: (a: Vec3, b: Vec3) => number;
export declare function quadratic(a: Vec3, c: Vec3, b: Vec3, segments: number): Vec3[];
/** Unit vector perpendicular to (dx,dy,dz). In the XY plane this is the in-plane normal. */
export declare function normalTo(dx: number, dy: number, dz: number): Vec3;
export interface PathOptions {
    /** Distance between parallel (multi) edges, in world units. */
    spacing: number;
    segments: number;
    dim3: boolean;
    /** Radius factor of self loops relative to the node size. */
    loopScale: number;
}
/** Removes the leading part of a polyline that lies inside `body` and cuts at the boundary. */
export declare function trimStart(pts: Vec3[], body: Body, dim3: boolean): Vec3[];
export declare function trimEnd(pts: Vec3[], body: Body, dim3: boolean): Vec3[];
/**
 * Polyline of an edge, clipped to the node boundaries.
 * @param index position of the edge within its group of parallel edges (self loops: index among loops)
 * @param count size of that group
 * @param flip true when the edge runs against the canonical (sorted id) direction of its group
 */
export declare function edgePath(a: Body, b: Body, index: number, count: number, flip: boolean, self: boolean, o: PathOptions): Vec3[];
/**
 * Where the text of a self loop goes: just beyond the point of the loop that is farthest from the node, so it covers
 * neither the loop nor the node. `w` and `h` are the size of the text box in world units.
 */
export declare function loopLabelPoint(path: Vec3[], center: Vec3, w: number, h: number, gap?: number): Vec3;
export declare function pathLength(pts: Vec3[]): number;
/** Cuts `amount` off the end of a polyline (used to stop lines at the arrow head). */
export declare function shortenEnd(pts: Vec3[], amount: number): Vec3[];
export declare function pointAtFraction(pts: Vec3[], f: number): Vec3;
/** Position and unit direction of the end of a polyline. */
export declare function tipOf(pts: Vec3[]): {
    tip: Vec3;
    dir: Vec3;
};
export declare function distToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number;
