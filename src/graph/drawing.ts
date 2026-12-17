import type { NodeDrawing, EdgeDrawing } from "../drawing/index.js";
import type { Frame } from "../playback/types.js";
import type { GraphNodeView, GraphEdgeView, GraphSnapshot } from "./types.js";
import type { GraphEdgePaint } from "./geometry.js";

export interface GraphPalette {
    readonly background: string;
    readonly text: string;
    readonly node: string;
    readonly edge: string;
    readonly active: string;
    readonly visited: string;
    readonly queued: string;
    readonly result: string;
}
export interface GraphEdgeStrokeOptions {
    readonly dash?: readonly number[] | undefined;
}
export interface GraphRingOptions {
    readonly color: string;
    readonly width?: number | undefined;
    readonly inset?: number | undefined;
}

// Native adds the backend's escape hatch. Shared callbacks only need the portable fields.
export type GraphNodeDrawContext<N = unknown, Native = unknown> = Native & NodeDrawing<GraphNodeView<N>> & {
    readonly drawRing: (options: GraphRingOptions) => void;
};
export type GraphNodeDrawer<N = unknown, Native = unknown> = (this: void, drawing: GraphNodeDrawContext<N, Native>) => void;
export type GraphEdgeDrawContext<E = unknown, Native = unknown> = Native & EdgeDrawing<GraphEdgeView<E>> & {
    readonly arrow: GraphEdgePaint["arrow"];
    readonly drawArrow: () => void;
};
export type GraphEdgeDrawer<E = unknown, Native = unknown> = (this: void, drawing: GraphEdgeDrawContext<E, Native>) => void;
export type GraphEdgeBender<E = unknown> = (this: void, view: GraphEdgeView<E>) => number | undefined;
export interface GraphRendererOptions<E = unknown, N = unknown, Native = unknown> {
    readonly theme: "light" | "dark";
    readonly colors?: { readonly [K in keyof GraphPalette]?: string | undefined } | undefined;
    readonly roleColors?: Readonly<Record<string, string>> | undefined;
    readonly nodeCaptions?: "auto" | "hidden" | undefined;
    readonly edgeLabels?: {
        readonly placement: "auto";
        readonly preferredSide?: "left" | "right" | undefined;
        readonly fallback?: "callout" | undefined;
    } | undefined;
    readonly topologyTransitions?: boolean | undefined;
    readonly drawNode?: GraphNodeDrawer<N, Native> | undefined;
    readonly drawEdge?: GraphEdgeDrawer<E, Native> | undefined;
    readonly edgeBend?: GraphEdgeBender<E> | undefined;
    readonly nodeRadius?: number | undefined;
}
export interface GraphRenderSize {
    readonly width: number;
    readonly height: number;
}

export interface Renderer<Surface> {
    render<N, E, Event>(surface: Surface, frame: Frame<GraphSnapshot<N, E>, Event>, size: GraphRenderSize): void;
}
export interface DataRenderer<Surface, E, N> {
    readonly render: <Node extends N, Event>(surface: Surface, frame: Frame<GraphSnapshot<Node, E>, Event>, size: GraphRenderSize) => void;
}
export interface GraphFactory<Surface, Native> {
    (options: GraphRendererOptions<unknown, unknown, Native> & {
        readonly drawNode?: undefined;
        readonly drawEdge?: undefined;
        readonly edgeBend?: undefined;
    }): Renderer<Surface>;
    <E, N = unknown>(options: GraphRendererOptions<E, N, Native>): DataRenderer<Surface, E, N>;
    (options: GraphRendererOptions<unknown, unknown, Native>): Renderer<Surface>;
}
