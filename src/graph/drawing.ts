import type { EdgeGeometry, EdgeGeometryFrame, NodeGeometry, NodeGeometryFrame, RenderSize } from "../renderer/types.js";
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

export type GraphNodeDrawContext<N = unknown, Raw = unknown> = NodeDrawing<GraphNodeView<N>, Raw> & {
    readonly drawRing: (options: GraphRingOptions) => void;
};
export type GraphNodeDrawer<N = unknown, Raw = unknown> = (this: void, drawing: GraphNodeDrawContext<N, Raw>) => void;
export type GraphEdgeDrawContext<E = unknown, Raw = unknown, Legacy = unknown> = Legacy & EdgeDrawing<GraphEdgeView<E>, Raw> & {
    readonly arrow: GraphEdgePaint["arrow"];
    readonly drawArrow: () => void;
};
export type GraphEdgeDrawer<E = unknown, Raw = unknown, Legacy = unknown> = (this: void, drawing: GraphEdgeDrawContext<E, Raw, Legacy>) => void;
export type GraphEdgeBender<E = unknown> = (this: void, view: GraphEdgeView<E>) => number | undefined;
export type GraphNodeGeometry<N = unknown> = NodeGeometry<GraphNodeView<N>>;
export type GraphEdgeGeometry<E = unknown> = EdgeGeometry<GraphEdgeView<E>>;
export type GraphEdgeGeometryFrame<E = unknown, N = unknown> = EdgeGeometryFrame<GraphEdgeView<E>, GraphNodeView<N>>;
export interface GraphRendererOptions<E = unknown, N = unknown, Raw = unknown, Legacy = unknown> {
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
    /** Called once after painting, including an empty snapshot for a zero-sized target. */
    readonly onNodeGeometry?: ((this: void, frame: NodeGeometryFrame<GraphNodeView<N>>) => void) | undefined;
    /** Called after painting with the visible stock strokes, arrowheads and occluders. */
    readonly onEdgeGeometry?: ((this: void, frame: GraphEdgeGeometryFrame<E, N>) => void) | undefined;
    readonly drawNode?: GraphNodeDrawer<N, Raw> | undefined;
    readonly drawEdge?: GraphEdgeDrawer<E, Raw, Legacy> | undefined;
    readonly edgeBend?: GraphEdgeBender<E> | undefined;
    readonly nodeRadius?: number | undefined;
}
export interface GraphRenderSize extends RenderSize {}

export interface Renderer<Surface> {
    render<N, E, Event>(surface: Surface, frame: Frame<GraphSnapshot<N, E>, Event>, size: GraphRenderSize): void;
}
export interface DataRenderer<Surface, E, N> {
    readonly render: <Node extends N, Event>(surface: Surface, frame: Frame<GraphSnapshot<Node, E>, Event>, size: GraphRenderSize) => void;
}
export interface GraphFactory<Surface, Raw, Legacy = unknown> {
    (options: GraphRendererOptions<unknown, unknown, Raw, Legacy> & {
        readonly onNodeGeometry?: undefined;
        readonly onEdgeGeometry?: undefined;
        readonly drawNode?: undefined;
        readonly drawEdge?: undefined;
        readonly edgeBend?: undefined;
    }): Renderer<Surface>;
    <E, N = unknown>(options: GraphRendererOptions<E, N, Raw, Legacy>): DataRenderer<Surface, E, N>;
    (options: GraphRendererOptions<unknown, unknown, Raw, Legacy>): Renderer<Surface>;
}
