import { Emitter, Graph } from '../core/index';
import type { NamedView, SavedView, SearchResult, DeepPartial, Dimension, EdgeData, EdgeStyle, GraphData, GraphscapeConfig, LayoutName, LayoutOptions, NodeData, NodeStyle, Vec3 } from '../core/index';
export type Tool = 'select' | 'connect';
/** Fixed viewing directions of the 3D view, named like in most 3D editors (looking along -Z, -X, -Y, ...). */
export type ViewName = 'front' | 'back' | 'right' | 'left' | 'top' | 'bottom';
/** Result of one benchmark phase (see `view.runBenchmark`). */
export interface BenchPhase {
    frames: number;
    /** Display-limited: rendering is capped at the refresh rate. Look at the CPU times for the headroom. */
    fps: number;
    frameMsAvg: number;
    frameMsP95: number;
    frameMsMax: number;
    updateMsAvg: number;
    renderMsAvg: number;
}
export interface BenchmarkResult {
    /** Camera moves, nothing else changes (panning, zooming, orbiting). */
    camera: BenchPhase;
    /** Camera moves and all positions update every frame (a running layout, dragging many nodes). */
    updates: BenchPhase;
}
export type GizmoMode = 'translate' | 'rotate' | 'scale';
export interface Selection {
    nodes: string[];
    edges: string[];
}
export interface ViewEvents {
    nodeclick: {
        id: string;
        node: NodeData;
        originalEvent: PointerEvent;
    };
    nodedblclick: {
        id: string;
        node: NodeData;
        originalEvent: MouseEvent;
    };
    edgeclick: {
        id: string;
        edge: EdgeData;
        originalEvent: PointerEvent;
    };
    /** `position` is the world position under the pointer (z = 0 in 2D). */
    backgroundclick: {
        position: Vec3;
        originalEvent: PointerEvent;
    };
    backgrounddblclick: {
        position: Vec3;
        originalEvent: MouseEvent;
    };
    selection: Selection;
    hover: {
        kind: 'node' | 'edge' | null;
        id: string | null;
    };
    nodedragstart: {
        ids: string[];
    };
    nodedragend: {
        ids: string[];
    };
    /** Fired in the `connect` tool when a drag from one node is released over another (or the same) node. */
    connect: {
        source: string;
        target: string;
    };
    /** Fired before a link is opened. Set `handled = true` to take over (or use `links.target: "event"`). */
    link: {
        url: string;
        resolved: string;
        kind: 'node' | 'edge';
        id: string;
        handled: boolean;
    };
    layoutstart: {
        name: LayoutName;
    };
    layoutend: {
        name: LayoutName;
        completed: boolean;
    };
    dimensionchange: {
        dimension: Dimension;
    };
    fullscreenchange: {
        fullscreen: boolean;
    };
    gizmomode: {
        mode: GizmoMode;
    };
    /** The camera moved (also while animating). Cheap to handle; use it to keep a view panel up to date. */
    camerachange: Record<string, never>;
    /** Groups hidden through the legend or `setGroupVisible` (null stands for nodes without a group). */
    groupvisibility: {
        hidden: (string | null)[];
    };
    /** Fired by the search box and by `view.search()`. */
    search: {
        query: string;
        ids: string[];
        tooShort: boolean;
    };
}
/**
 * Interactive three.js graph view (2D orthographic or 3D perspective).
 * Create it with a container element that has a size, then `load()` a graph.
 */
export declare class GraphView {
    readonly events: Emitter<ViewEvents>;
    config: GraphscapeConfig;
    private _graph;
    private userConfig;
    private container;
    private root;
    private canvas;
    private renderer;
    private scene;
    private persp;
    private ortho;
    private camera;
    private controls;
    private orbit;
    private disposeControls;
    private pointerIsDown;
    private activeUntil;
    private ambient;
    private headlight;
    private tex;
    private width;
    private height;
    private ro;
    private raf;
    private disposed;
    private unsubGraph;
    private nodeInfo;
    private edgeInfo;
    private layers;
    private buckets;
    private arrowMesh;
    private geoms;
    private colors;
    private autoBorders;
    private selNodes;
    private selEdges;
    private hoverNode;
    private hoverEdge;
    private tool;
    private dirtyStructure;
    private dirtyPositions;
    private dirtyNodes;
    private dirtyEdges;
    private dirtyLabels;
    private pendingView;
    private holdSavedView;
    private suppressFitOnce;
    private keepView;
    private freePose;
    private camAnimRaf;
    private pendingFit;
    private pendingLayout;
    private sim;
    private simResolve;
    private dragIds;
    private drag;
    private down;
    private lastPointer;
    private hoverRaf;
    private rubber;
    private guide;
    private axisKeys;
    private appliedVars;
    private tooltipEl;
    private boxEl;
    private controlsEl;
    private dimButton;
    private fsButton;
    private warnedConfig;
    private silentSim;
    private silentTimer;
    private busyEl;
    private hiddenGroups;
    private legendEl;
    private legendRows;
    private legendCollapsed;
    private statsEl;
    private statsText;
    private statsTimer;
    private benchText;
    private benchmarking;
    private gpuName;
    private perf;
    private searchIndex;
    private searchEl;
    private searchInput;
    private searchCount;
    private searchText;
    private searchActive;
    private helpEl;
    private helpButton;
    private pointerInside;
    private viewsButton;
    private viewMenuEl;
    private flyActive;
    private flyKeys;
    private flyRaf;
    private flyLast;
    private flyHint;
    private chipEl;
    private chipTarget;
    private tc;
    private tcHelper;
    private pivot;
    private gizmoMode;
    private gizmoDragging;
    private gizmoStart;
    private snapHeld;
    private panelEl;
    private tmpM;
    private tmpV;
    private tmpV2;
    private tmpQ;
    private tmpS;
    private raycaster;
    private plane;
    constructor(container: HTMLElement, config?: DeepPartial<GraphscapeConfig>, graph?: Graph | Partial<GraphData>);
    get graph(): Graph;
    on<K extends keyof ViewEvents>(type: K, fn: (payload: ViewEvents[K]) => void): () => void;
    /** Replaces the content with a graph (or graph data). The view adopts `meta.dimension` when present. */
    load(data: Graph | Partial<GraphData>): void;
    /** Forces a full rebuild (e.g. after changing node data without going through the Graph API). */
    refresh(): void;
    getConfig(): GraphscapeConfig;
    /** The partial config that was passed in / patched so far (what you would save as a config file). */
    getUserConfig(): DeepPartial<GraphscapeConfig>;
    /** Deep-merges a patch into the user config and re-applies everything (theme, colors, labels, buttons, ...). */
    setConfig(patch: DeepPartial<GraphscapeConfig>): void;
    /** Tells the page owner about typos and impossible values in the configuration (once each, in the browser console). */
    private checkConfig;
    /**
     * Replaces the whole user config (instead of merging into it): keys that are missing fall back to the
     * theme and the defaults again. The current dimension is kept unless the new config names one.
     */
    setUserConfig(config: DeepPartial<GraphscapeConfig>): void;
    private applyUserConfig;
    getDimension(): Dimension;
    setDimension(dimension: Dimension): void;
    /** True when all nodes lie in one plane (z = 0), e.g. right after switching a 2D graph to 3D. */
    isFlat(): boolean;
    /**
     * Runs a layout. `force` is animated and resolves when the simulation has settled; the other layouts
     * apply immediately. Pinned nodes stay in place.
     */
    runLayout(name?: LayoutName, options?: Partial<LayoutOptions>): Promise<void>;
    private simName;
    stopLayout(completed?: boolean): void;
    get isLayoutRunning(): boolean;
    /** Frames the whole graph, or only the given nodes. */
    fit(ids?: string[]): void;
    zoomBy(factor: number): void;
    setTool(tool: Tool): void;
    getTool(): Tool;
    getSelection(): Selection;
    setSelection(sel: Partial<Selection>): void;
    selectAll(): void;
    clearSelection(): void;
    getNodeStyle(id: string): NodeStyle | undefined;
    getEdgeStyle(id: string): EdgeStyle | undefined;
    /** True while the view is shown full screen (native Fullscreen API or the CSS fallback). */
    get isFullscreen(): boolean;
    /**
     * Switches the whole view (container) in or out of full screen. Uses the Fullscreen API and falls back to a
     * fixed, viewport-filling container where it is unavailable (e.g. iPhone Safari). Must be called from a user gesture.
     * Esc leaves full screen in both variants.
     */
    toggleFullscreen(force?: boolean): Promise<void>;
    /** Icon button like in video players: four corners pointing out (enter) or in (exit). */
    private updateFullscreenButton;
    private onFullscreenChange;
    /** Opens the url of a node or edge according to `links` (self / blank / panel / event). */
    openLink(kind: 'node' | 'edge', id: string): boolean;
    closePanel(): void;
    /** PNG (or other) data URL of the current view including the background. */
    exportImage(type?: string, quality?: number): string;
    resize(): void;
    destroy(): void;
    private subscribe;
    private onGraphChange;
    private afterLoad;
    /** @param preserve keep the current camera pose (used when only the control scheme changes) */
    private setupCamera;
    private applyControlLimits;
    /** Trackball controls only move the camera when `update()` runs, so keep frames coming while the user interacts. */
    private get needsContinuousFrames();
    private onCameraChange;
    private applyAppearance;
    private buildControls;
    private requestRender;
    private tick;
    private frame;
    private recordFrame;
    private stepSimulation;
    private color;
    /** Outline color of a node: the configured color, or for "auto" a darker (very dark nodes: lighter) shade of its own color. */
    private borderColorOf;
    private geometryFor;
    /** Material flags that differ between 2D (ordered by renderOrder) and 3D (depth buffer). */
    private applyMode;
    private clearScene;
    private dropSprite;
    private makeSprite;
    private rebuildStructure;
    private edgeText;
    private updatePositions;
    private updateNodeInstances;
    private computePaths;
    private edgeColor;
    /** Writes line and arrow buffers from the cached paths. */
    private writeEdges;
    private updateLabels;
    /** Link badges: top right of a node, beside the middle of an edge. */
    private updateBadges;
    /** The "Open page" chip next to a single selected node or edge that has a url. */
    private updateChip;
    /** "Ctrl+click to open the page", or "" when the item has no usable link. */
    private linkHint;
    /** Moves a point toward the camera so a label always sits in front of the node it belongs to. */
    private towardCamera;
    /** CSS pixels per world unit at a world position. */
    private pxPerUnitAt;
    getGizmoMode(): GizmoMode;
    /**
     * Move, rotate or scale. With one selected node only `translate` does something; rotating and scaling act on
     * the positions of two or more selected nodes around the center of the selection.
     */
    setGizmoMode(mode: GizmoMode): void;
    private disposeGizmo;
    /** (Re)creates the gizmo for the current camera. Called whenever the camera or the configuration changes. */
    private setupGizmo;
    /** 2D: arrows and planes for X/Y, and only the Z ring for rotation. 3D: everything. */
    private applyGizmoAxes;
    private setSnap;
    private applySnap;
    /** Is the pointer over a gizmo handle? (TransformControls only updates its hover state on pointer moves.) */
    private gizmoHovered;
    /** Attaches the gizmo to the selection (or detaches it) and keeps the pivot at the selection center. */
    private syncGizmo;
    private beginGizmoDrag;
    private applyGizmoDrag;
    private endGizmoDrag;
    /** The fixed viewing direction the 3D camera is in right now, or null for any other (free) position. */
    getViewDirection(): ViewName | null;
    /**
     * Looks at the graph along one axis, like the numpad views of 3D editors (front: along -Z, right: along -X,
     * top: along -Y; back, left and bottom are the opposite sides). The distance and the point looked at are kept.
     * The previous free camera is remembered for `restoreFreeView`. 3D only.
     */
    setViewDirection(name: ViewName, animate?: boolean): void;
    /** Back to the free camera that was active before a fixed view was chosen (or a slanted default view). */
    restoreFreeView(): void;
    private animatePose;
    /**
     * The current camera as a view to store with the graph (`graph.meta.view`). It records what is visible (the point
     * looked at, the visible height, the viewing direction) and the window shape, not raw camera numbers.
     */
    getSavedView(): SavedView;
    /**
     * Moves the camera to a saved view. Whatever was visible when it was saved stays visible in this window, however
     * its shape differs: a narrower window shows more height, a wider one shows the saved height.
     */
    applySavedView(v: SavedView, animate?: boolean): void;
    /** Calculates the force layout in slices of about 12 ms so the page stays responsive, and draws only the end result. */
    private silentStep;
    private showBusy;
    private updateBusy;
    private hideBusy;
    private hiddenKeys;
    /** Hides exactly these groups (`null`: nodes without a group) and shows all others. */
    setHiddenGroups(groups: (string | null)[]): void;
    /** The saved view the page address asks for: the part after `#` (see `ui.viewHash`). */
    private requestedView;
    private onHashChange;
    /** The named camera positions stored in the graph (`meta.views`). */
    getNamedViews(): NamedView[];
    /** Moves the camera to a named view; returns false when there is no view of that name. */
    goToNamedView(name: string, animate?: boolean): boolean;
    /** Rebuilds the views button and menu after `graph.meta.views` changed (done automatically when a graph is loaded). */
    updateViewsMenu(): void;
    private openViewMenu;
    private closeViewMenu;
    /** Visible height of the view in world units at the point looked at. */
    private visibleHeight;
    /** Moves camera and target together along screen right (dx) and up (dy), in units of the visible height. */
    private panBy;
    /** Turns the 3D view around the point looked at by the given angles (radians). */
    private orbitBy;
    /** Keys that move the camera while the pointer is over the view. Returns true when the key was used. */
    private handleCameraKey;
    private cameraKeyUp;
    private startFly;
    private stopFly;
    private tickFly;
    /** The node groups in order of first appearance; `name` is null for nodes without a group. */
    getGroups(): {
        name: string | null;
        count: number;
        color: string;
        visible: boolean;
    }[];
    /** Selects all visible nodes of a group (null: nodes without a group). With `additive` the group is added or, if already selected, removed. */
    selectGroup(group: string | null, additive?: boolean): void;
    setGroupVisible(group: string | null, visible: boolean): void;
    private groupList;
    private updateLegend;
    /** Marks the groups whose nodes are all selected. */
    private updateLegendSelection;
    setStatsVisible(visible: boolean): void;
    toggleStats(): void;
    private buildStats;
    private renderStats;
    /**
     * Moves the camera for `seconds` (half of it alone, half together with position updates every frame, which is what a
     * running layout costs) and reports frame times. The browser caps fps at the refresh rate; compare the CPU times.
     */
    runBenchmark(seconds?: number): Promise<BenchmarkResult>;
    private benchPhase;
    /**
     * Finds nodes (see `search` in the configuration for the syntax) and, by default, selects them.
     * Returns the matches; terms shorter than `search.minChars` are ignored.
     */
    search(query: string, opts?: {
        select?: boolean;
        fit?: boolean;
    }): SearchResult;
    /** Clears the search box and the selection it made. */
    clearSearch(): void;
    /** Puts the cursor into the search box (the editor binds this to Ctrl+F). */
    focusSearch(): void;
    private buildSearch;
    toggleHelp(): void;
    private openHelp;
    private closeHelp;
    private ndc;
    private eventPoint;
    /** World position of a screen point on the plane through `anchor` that faces the camera. */
    private worldAt;
    private pick;
    private onWheel;
    private onPointerDown;
    private onPointerMove;
    private onPointerUp;
    private handleClick;
    private onDblClick;
    private onPointerLeave;
    /** Axes currently locked by the X / Y / Z keys (Z only exists in 3D). */
    private activeAxes;
    private toScreen;
    /**
     * Moves the dragged nodes. Without axis keys they follow the pointer. With one held key (X, Y or Z) they move only
     * along that axis, measured by projecting the pointer motion onto the axis as it appears on screen. With two keys they
     * move within that plane.
     */
    private dragNodes;
    private setAxisGuide;
    private onKeyDown;
    private onKeyUp;
    private onBlur;
    /** Re-applies the running node drag after a key press or release so the constraint takes effect immediately. */
    private refreshAxisDrag;
    private selectInBox;
    private scheduleHover;
    private updateHover;
    private hideTooltip;
    private showTooltip;
    private moveTooltip;
    private updateRubber;
    private removeRubber;
    private openPanel;
}
