import type { EdgeData, NodeData, NodeShape, PropValue } from './types';
import type { Dimension, SearchField } from './types';
export type LayoutName = 'force' | 'tree' | 'layered' | 'circle' | 'grid' | 'sphere' | 'random';
/** Visual properties of a node after all rules were applied. */
export interface NodeStyle {
    color: string;
    shape: NodeShape;
    /** Diameter in world units. */
    size: number;
    /** CSS color, or "auto" for a darker shade of the node's own color (a lighter one for very dark nodes). */
    borderColor: string;
    borderWidth: number;
    labelColor: string;
}
export interface EdgeStyle {
    color: string;
    /** Line width in CSS pixels. */
    width: number;
    dashed: boolean;
}
export type StyleRuleMatch = {
    id?: string;
    group?: string;
    tag?: string;
    prop?: [string, PropValue];
} | ((item: NodeData | EdgeData) => boolean);
/** Applies `style` to all nodes or edges that match. Later rules win over earlier ones. */
export interface StyleRule {
    target: 'node' | 'edge';
    match: StyleRuleMatch;
    style: Partial<NodeStyle> | Partial<EdgeStyle>;
}
export interface GraphscapeConfig {
    /** Name of a built-in or registered theme applied below all other settings. */
    theme: string;
    dimension: Dimension;
    background: {
        color: string;
        gradientTo: string | null;
        transparent: boolean;
    };
    node: NodeStyle & {
        aspect: number;
        opacity: number;
    };
    edge: EdgeStyle & {
        opacity: number;
        arrows: boolean;
        arrowSize: number;
        /** Distance between parallel edges of the same node pair. */
        curveSpacing: number;
        /** Self loop diameter as a multiple of the node size (2 = twice as wide as a round node). */
        loopSize: number;
        dashSize: number;
        gapSize: number;
        widthByWeight: {
            enabled: boolean;
            min: number;
            max: number;
        };
    };
    label: {
        show: boolean;
        font: string;
        size: number;
        color: string;
        background: string | null;
        padding: number;
        /** Size and color of `sublabel` (second line). */
        subSize: number;
        subColor: string;
        /** Labels are hidden above this node count (the tooltip still works). */
        maxCount: number;
        maxChars: number;
        /** `world`: label scales with zoom; `screen`: constant pixel size. */
        mode: 'world' | 'screen';
        /** Texture pixels per label unit; raise for crisper text. */
        resolution: number;
        gap: number;
    };
    weight: {
        show: 'auto' | 'always' | 'never';
        font: string;
        size: number;
        color: string;
        background: string | null;
        padding: number;
        maxCount: number;
        decimals: number;
    };
    card: {
        background: string;
        border: string;
        /** `null` uses the node color. */
        headerBackground: string | null;
        headerColor: string;
        textColor: string;
        font: string;
        size: number;
        padding: number;
    };
    selection: {
        color: string;
        hoverColor: string;
        width: number;
    };
    /** Look and snapping of the transform gizmo. Snapping is active while Ctrl (or Cmd) is held. */
    gizmo: {
        size: number;
        space: 'world' | 'local';
        snapTranslate: number;
        snapRotate: number;
        snapScale: number;
    };
    groups: {
        palette: string[];
        colors: Record<string, string>;
    };
    rules: StyleRule[];
    camera: {
        fov: number;
        zoomMin: number;
        zoomMax: number;
        fitPadding: number;
        autoFit: boolean;
        damping: boolean;
        /** Start with the view saved in the graph (`meta.view`), if it has one, instead of fitting the whole graph. */
        useSavedView: boolean;
        /** 3D only. `orbit`: keeps the horizon level, tilt stops at the poles. `free`: trackball, unlimited rotation around every axis. */
        rotation: 'orbit' | 'free';
    };
    layout: {
        name: LayoutName;
        idealLength: number;
        spacing: number;
        /** Free space kept between node boxes (node plus label) by tree, layered, circle, grid and sphere layouts. */
        gap: number;
        /** How edge weights act in the force layout: ignored, heavier = closer, or heavier = longer. */
        weightMode: 'ignore' | 'closer' | 'longer';
        gravity: number;
        direction: 'TB' | 'LR';
        seed: number;
        /** Run the layout automatically when a loaded graph has nodes without positions. */
        autoRun: boolean;
        /** Show the force layout while it is calculated. Off: the graph appears when the layout is finished. */
        animate: boolean;
    };
    search: {
        /** Terms shorter than this are ignored (typing the first letters does not select half the graph). */
        minChars: number;
        /** Fields searched by plain terms. `field:term` always searches that field. */
        fields: SearchField[];
        /** Enter in the search box zooms to the matches. */
        fitOnEnter: boolean;
    };
    interaction: {
        dragNodes: boolean;
        select: boolean;
        multiSelect: boolean;
        hover: boolean;
        tooltip: boolean;
        /** Click a node to show a transform gizmo (arrows, plane handles, rotation rings, scale handles) at the center of the selection. */
        gizmo: boolean;
        /** Keyboard camera control while the pointer is over the view: arrows, plus and minus, period, and Space+WASD fly mode. */
        cameraKeys: boolean;
        /** Hold X, Y or Z while dragging nodes to restrict the movement to that axis (Z only in 3D). */
        axisLock: boolean;
        openLinks: 'click' | 'dblclick' | 'ctrl-click' | 'never';
        /** Edge hit testing is skipped above this many edges. */
        pickLimit: number;
    };
    links: {
        baseUrl: string;
        target: 'self' | 'blank' | 'panel' | 'event';
        allowAbsolute: boolean;
        panelSandbox: string;
        /** Small link badge on nodes and edges that have a url. */
        badge: boolean;
        badgeColor: string;
        /** Badge size in world units. */
        badgeSize: number;
        /** Tooltips of linked items say how to open the page. */
        hint: boolean;
        /** An "Open page" chip appears next to a single selected node or edge that has a url. */
        chip: boolean;
        chipLabel: string;
    };
    ui: {
        controls: boolean;
        /** Menu of the saved views (`meta.views`) of the graph; the button appears only when the graph has some. */
        views: boolean;
        /** A page address ending in `#name` opens the saved view of that name. */
        viewHash: boolean;
        /** Search box in the corner: finds and selects nodes and groups while typing. */
        search: boolean;
        /** Legend of the node groups (colors, counts): click selects a group, the eye hides it. Shown when there are two or more groups. */
        legend: boolean;
        /** Performance overlay: CPU time per frame, draw calls, layout and rebuild times, benchmark button. */
        stats: boolean;
        /** Help button (question mark) that lists the controls of this view. */
        help: boolean;
        /** Full screen / back button in the corner (on by default; set false to remove it). */
        fullscreen: boolean;
        injectStyles: boolean;
        /** CSS custom properties set on the view root, without the `--gs-` prefix. */
        cssVars: Record<string, string>;
    };
    render: {
        antialias: boolean;
        pixelRatio: number | null;
        /** 3D only: draw nodes without shading, so the colors on screen are exactly the node colors (the 2D view always does). */
        trueColors: boolean;
    };
}
export type DeepPartial<T> = {
    [K in keyof T]?: T[K] extends (infer U)[] ? U[] : T[K] extends object ? DeepPartial<T[K]> : T[K];
};
export declare const DEFAULT_CONFIG: GraphscapeConfig;
/** Built-in themes. Register your own with `registerTheme`. */
export declare const themes: Record<string, DeepPartial<GraphscapeConfig>>;
export declare function registerTheme(name: string, theme: DeepPartial<GraphscapeConfig>): void;
/** Deep merge: plain objects are merged, arrays and everything else are replaced. `undefined` is ignored. */
export declare function mergeConfig<T>(base: T, patch: unknown): T;
/** defaults < theme < user patch */
export declare function createConfig(patch?: DeepPartial<GraphscapeConfig>): GraphscapeConfig;
/** Typed helper for config files: `export default defineConfig({...})`. */
export declare function defineConfig(config: DeepPartial<GraphscapeConfig>): DeepPartial<GraphscapeConfig>;
