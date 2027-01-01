import type { Frame } from "../playback/types.js";
import type { GraphSnapshot, GraphObjects } from "./types.js";
import { graphScene } from "./scene.js";
import { nodeSnapshot } from "../renderer/node-geometry.js";
import { array, record, string } from "./validation.js";
import { createSceneFrame, type Scene } from "../scene/index.js";
import { graphGeometry, type GraphEdgePaint, type GraphNodePaint } from "./geometry.js";
import { graphCaptions, graphEdgeLabels, type GraphTextContext, type EdgeLabelPaint } from "./captions.js";
import type {
    GraphPalette, GraphRenderSize, GraphNodeDrawer, GraphEdgeDrawer, GraphEdgeBender,
    GraphEdgeStrokeOptions, GraphRingOptions, GraphRendererOptions, GraphEdgeGeometry, GraphEdgeGeometryFrame
} from "./drawing.js";

type Edge = GraphEdgePaint & { color: string; text: string; lineWidth: number };
type Node = GraphNodePaint & { color: string; text: string };
interface GraphPlan<Raw, Legacy> {
    colors: GraphPalette;
    topologyTransitions: boolean;
    radius: number;
    edges: Edge[];
    nodes: Node[];
    drawEdge: GraphEdgeDrawer<unknown, Raw, Legacy> | undefined;
    recordEdge: ((edge: Edge, stroke: boolean, arrow: boolean) => void) | undefined;
    drawNode: GraphNodeDrawer<unknown, Raw> | undefined;
    measure(ctx: GraphTextContext): {
        labels: ReadonlyMap<Edge, EdgeLabelPaint> | undefined;
        captions: ReturnType<typeof graphCaptions>;
    };
}

export function dashPattern(options?: GraphEdgeStrokeOptions) {
    const dash = options === undefined ? undefined : record(options, ["dash"], []).dash;
    return dash === undefined ? [] : array(dash).map(segment => {
        if (typeof segment !== "number") throw new TypeError("Graph dash lengths must be numbers");
        if (!Number.isFinite(segment) || segment < 0) throw new RangeError("Graph dash lengths must be finite and nonnegative");
        return segment;
    });
}

export function ringStyle(radius: number, options: GraphRingOptions) {
    const fields = record(options, ["color", "width", "inset"], ["color"]);
    const color = string(fields.color);
    const width = fields.width === undefined ? 1 : dimension(fields.width);
    const inset = fields.inset === undefined ? 0 : dimension(fields.inset);
    if (!width) throw new RangeError("Graph ring width must be positive");
    return { color, width, radius: Math.max(0, radius - inset - width / 2) };
}

function freezeRoute(edge: GraphEdgePaint) {
    for (const point of edge.curve) Object.freeze(point);
    for (const point of edge.arrow) Object.freeze(point);
    Object.freeze(edge.curve);
    Object.freeze(edge.arrow);
}

/** Allocated only for an edge observer. Never retain the target or text metrics. */
function collectEdges() {
    type Badge = GraphEdgeGeometryFrame["badges"][number];
    const edges: GraphEdgeGeometry[] = [], badges: Badge[] = [];
    return {
        recordEdge(edge: Edge, stroke: boolean, arrow: boolean) {
            if (edge.presence <= 0 || (!stroke && !(arrow && edge.arrow.length))) return;
            if (!Object.isFrozen(edge.curve)) freezeRoute(edge);
            edges.push(Object.freeze({
                id: edge.view.edge.id, view: edge.view, curve: edge.curve,
                arrow: arrow ? edge.arrow : Object.freeze([]),
                lineWidth: stroke ? edge.lineWidth : 0, presence: edge.presence
            }));
        },
        badge({ left, top, right, bottom }: Badge) {
            badges.push(Object.freeze({ left, top, right, bottom }));
        },
        edges, badges
    };
}

const palettes: Readonly<Record<"light" | "dark", GraphPalette>> = {
    dark: { background: "#101827", text: "#f1f5f9", node: "#334155", edge: "#94a3b8",
        active: "#fbbf24", visited: "#64748b", queued: "#a78bfa", result: "#34d399" },
    light: { background: "#f8fafc", text: "#0f172a", node: "#e2e8f0", edge: "#475569",
        active: "#fbbf24", visited: "#94a3b8", queued: "#c4b5fd", result: "#047857" }
};
export function dimension(value: unknown): number {
    if (typeof value !== "number") throw new TypeError("Graph drawing dimensions must be numbers");
    if (!Number.isFinite(value) || value < 0) throw new RangeError("Graph drawing dimensions must be finite and nonnegative");
    return value;
}

export function createGraphRendererFor<Surface, Raw, Legacy = unknown>(options: unknown,
    paint: (surface: Surface, size: GraphRenderSize, prepare: () => GraphPlan<Raw, Legacy>) => void) {
    const fields = record(options, ["theme", "colors", "roleColors", "nodeCaptions", "edgeLabels",
        "drawEdge", "drawNode", "edgeBend", "nodeRadius", "onNodeGeometry", "onEdgeGeometry"], ["theme"]);
    if (fields.theme !== "light" && fields.theme !== "dark") throw new TypeError("Graph renderer theme must be light or dark");
    const colors = { ...palettes[fields.theme] }, keys = Object.keys(colors) as (keyof GraphPalette)[];
    if (fields.colors !== undefined) {
        const overrides = record(fields.colors, keys, []);
        for (const key of keys) if (overrides[key] !== undefined) colors[key] = string(overrides[key]);
    }
    const roles = new Map<string, string>();
    if (fields.roleColors !== undefined) {
        // Validate the container before enumerating its own string role names.
        record(fields.roleColors, [], []);
        const names = Object.getOwnPropertyNames(fields.roleColors);
        const overrides = record(fields.roleColors, names);
        for (const name of names) roles.set(string(name), string(overrides[name]));
    }
    if (fields.nodeCaptions !== undefined && fields.nodeCaptions !== "auto" && fields.nodeCaptions !== "hidden")
        throw new TypeError("Graph node captions must be auto or hidden");
    const captionsHidden = fields.nodeCaptions === "hidden";
    let edgeLabelSide: "left" | "right" | undefined;
    let edgeLabelCallouts = false;
    if (fields.edgeLabels !== undefined) {
        const labels = record(fields.edgeLabels, ["placement", "preferredSide", "fallback"], ["placement"]);
        if (labels.placement !== "auto") throw new TypeError("Graph edge label placement must be auto");
        const side = labels.preferredSide;
        if (side !== undefined && side !== "left" && side !== "right")
            throw new TypeError("Graph edge label preferred side must be left or right");
        if (labels.fallback !== undefined && labels.fallback !== "callout")
            throw new TypeError("Graph edge label fallback must be callout");
        edgeLabelSide = side ?? "left";
        edgeLabelCallouts = labels.fallback === "callout";
    }
    const topology = Object.getOwnPropertyDescriptor(options, "topologyTransitions");
    if (topology && (!("value" in topology) || (topology.value !== undefined && typeof topology.value !== "boolean"))) {
        throw new TypeError("Graph topologyTransitions must be a boolean data property");
    }
    const topologyTransitions = topology?.value === true;
    if (fields.onNodeGeometry !== undefined && typeof fields.onNodeGeometry !== "function") throw new TypeError("Graph onNodeGeometry must be a function");
    const onNodeGeometry = fields.onNodeGeometry as GraphRendererOptions["onNodeGeometry"];
    if (fields.onEdgeGeometry !== undefined && typeof fields.onEdgeGeometry !== "function") throw new TypeError("Graph onEdgeGeometry must be a function");
    const onEdgeGeometry = fields.onEdgeGeometry as GraphRendererOptions["onEdgeGeometry"];
    if (fields.drawEdge !== undefined && typeof fields.drawEdge !== "function") throw new TypeError("Graph drawEdge must be a function");
    const drawEdge = fields.drawEdge as GraphEdgeDrawer<unknown, Raw, Legacy> | undefined;
    if (fields.drawNode !== undefined && typeof fields.drawNode !== "function") throw new TypeError("Graph drawNode must be a function");
    const drawNode = fields.drawNode as GraphNodeDrawer<unknown, Raw> | undefined;
    if (fields.edgeBend !== undefined && typeof fields.edgeBend !== "function") throw new TypeError("Graph edgeBend must be a function");
    const edgeBend = fields.edgeBend as GraphEdgeBender | undefined;
    const nodeRadius = fields.nodeRadius === undefined ? 16 : fields.nodeRadius;
    if (typeof nodeRadius !== "number") throw new TypeError("Graph node radius must be a number");
    if (!Number.isFinite(nodeRadius) || nodeRadius <= 0) throw new RangeError("Graph node radius must be finite and positive");
    function color(view: { readonly result: boolean; readonly role: string | null }, base: "node" | "edge"): string {
        if (view.result) return colors.result;
        if (view.role !== null) {
            const custom = roles.get(view.role);
            if (custom !== undefined) return custom;
            if (view.role === "active" || view.role === "visited" || view.role === "queued") return colors[view.role];
        }
        return colors[base];
    }
    type Cached = { state: GraphSnapshot; scene: Scene<GraphObjects> };
    let cache: Cached[] = [], busy = false;
    return Object.freeze({
        render<N, E, Event>(surface: Surface, frame: Frame<GraphSnapshot<N, E>, Event>, size: GraphRenderSize): void {
            if (busy) throw new Error("Graph renderer cannot render recursively");
            busy = true;
            try {
                const dimensions = record(size, ["width", "height"]);
                const width = dimension(dimensions.width), height = dimension(dimensions.height);
                const progress: unknown = frame.progress;
                if (typeof progress !== "number") throw new TypeError("Graph progress must be a number");
                if (!Number.isFinite(progress) || progress < 0 || progress > 1) throw new RangeError("Graph progress must be between zero and one");
                const next: Cached[] = [];
                function endpoint(state: GraphSnapshot) {
                    const item = [...next, ...cache].find(item => Object.is(item.state, state))
                        ?? { state, scene: graphScene(state, { namespace: "graph" }) };
                    if (!next.includes(item)) next.push(item);
                    return item.scene;
                }
                const previous = endpoint(frame.previous), current = endpoint(frame.current);
                const logical = { width, height };
                const routes = onEdgeGeometry ? collectEdges() : undefined;
                let prepared: ReturnType<typeof graphGeometry> | undefined;
                paint(surface, logical, () => {
                    const scene = createSceneFrame({ previous, current, progress, stepIndex: 0, event: undefined });
                    const geometry = graphGeometry(scene, width, height, nodeRadius, topologyTransitions, edgeBend);
                    prepared = geometry;
                    const edges = geometry.edges.map(edge => ({ ...edge, color: color(edge.view, "edge"),
                        lineWidth: edge.view.result || edge.view.role === "active" ? 3 : 1.5,
                        text: edge.showLabel ? edge.view.edge.label ?? (edge.view.edge.weight === undefined ? "" : String(edge.view.edge.weight)) : "" }));
                    const nodes = geometry.nodes.map(node => ({ ...node, color: color(node.view, "node"), text: node.view.node.label ?? node.view.node.id }));
                    if (drawEdge) edges.forEach(freezeRoute);
                    if (drawNode) for (const node of nodes) Object.freeze(node.point);
                    return {
                        colors, topologyTransitions, nodes, edges, radius: geometry.radius, drawNode, drawEdge,
                        recordEdge: routes?.recordEdge,
                        measure(ctx) {
                            const labels = edgeLabelSide === undefined ? undefined
                                : graphEdgeLabels(ctx, nodes, edges, geometry.radius, width, height, edgeLabelSide, edgeLabelCallouts);
                            const captions = captionsHidden ? [] : graphCaptions(ctx, nodes, labels === undefined ? edges : edges.map(edge => {
                                const label = labels.get(edge);
                                if (label?.leader) return { ...edge, label, callout: label };
                                return label ? { ...edge, label } : { ...edge, text: "" };
                            }), geometry.radius, width, height);
                            if (routes) {
                                if (labels) for (const label of labels.values()) if (label.leader) routes.badge(label);
                                for (const caption of captions) routes.badge(caption);
                            }
                            return { labels, captions };
                        }
                    };
                });
                if (onNodeGeometry || routes) {
                    const snapshot = nodeSnapshot(logical, prepared);
                    onNodeGeometry?.(snapshot);
                    if (routes) onEdgeGeometry?.(Object.freeze({
                        ...snapshot, edges: Object.freeze(routes.edges), badges: Object.freeze(routes.badges)
                    }));
                }
                cache = next;
            } finally { busy = false; }
        }
    });
}
