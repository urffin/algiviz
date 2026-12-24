import type { NodeGeometry, NodeGeometryFrame, RenderSize } from "../renderer/types.js";
import type { Painter, NodeDrawing, EdgeDrawing } from "../drawing/index.js";
import type { Frame } from "../playback/types.js";
import type { TreeInput, TreePosition, TreeKind, TreeSnapshot, TreeNodeView, TreeLinkView } from "./types.js";
import { treeScene } from "./scene.js";
import { array, record, string } from "./validation.js";
import { createSceneFrame } from "../scene/index.js";
import { treeLayout } from "./layout.js";
import { treeGeometry, type LinkPaint } from "./geometry.js";
import { treeLabels, type TreeTextContext } from "./labels.js";

export interface TreePalette {
    readonly background: string;
    readonly text: string;
    readonly node: string;
    readonly link: string;
    readonly emptySlot: string;
    readonly active: string;
    readonly visited: string;
    readonly queued: string;
    readonly result: string;
}
export type TreeNodeDrawContext<N = unknown, Raw = unknown, Legacy = unknown> = Legacy & NodeDrawing<TreeNodeView<N>, Raw> & {
    readonly outerRadius: number;
};
export type TreeEdgeDrawContext<L = unknown, Raw = unknown> = EdgeDrawing<TreeLinkView<L>, Raw>;
export type TreeNodeDrawer<N = unknown, Raw = unknown, Legacy = unknown> = (this: void, drawing: TreeNodeDrawContext<N, Raw, Legacy>) => void;
export type TreeEdgeDrawer<L = unknown, Raw = unknown> = (this: void, drawing: TreeEdgeDrawContext<L, Raw>) => void;
export type TreeNodeGeometry<N = unknown> = NodeGeometry<TreeNodeView<N>>;
export interface TreeRendererOptions<N = unknown, L = unknown, Raw = unknown, Legacy = unknown> {
    readonly theme: "light" | "dark";
    readonly colors?: { readonly [K in keyof TreePalette]?: string | undefined } | undefined;
    readonly roleColors?: Readonly<Record<string, string>> | undefined;
    readonly horizontalGap?: number | undefined;
    readonly levelGap?: number | undefined;
    readonly emptySlots?: "hidden" | "visible" | undefined;
    readonly nodeCaptions?: "auto" | "hidden" | undefined;
    /** Called once after painting, including an empty snapshot for a zero-sized target. */
    readonly onNodeGeometry?: ((this: void, frame: NodeGeometryFrame<TreeNodeView<N>>) => void) | undefined;
    readonly drawNode?: TreeNodeDrawer<N, Raw, Legacy> | undefined;
    readonly drawEdge?: TreeEdgeDrawer<L, Raw> | undefined;
    readonly nodeRadius?: number | undefined;
    readonly nodeLabelFont?: string | undefined;
}
export interface TreeRenderSize extends RenderSize {}
export interface TreeRenderOptions {
    readonly doubleOutlineNodeIds?: readonly string[] | undefined;
}
const palettes: Readonly<Record<"light" | "dark", TreePalette>> = {
    dark: { background: "#101827", text: "#f1f5f9", node: "#334155", link: "#94a3b8", emptySlot: "#64748b",
        active: "#fbbf24", visited: "#64748b", queued: "#a78bfa", result: "#34d399" },
    light: { background: "#f8fafc", text: "#0f172a", node: "#e2e8f0", link: "#475569", emptySlot: "#94a3b8",
        active: "#fbbf24", visited: "#94a3b8", queued: "#c4b5fd", result: "#047857" }
};
export function dimension(value: unknown): number {
    if (typeof value !== "number") throw new TypeError("Tree drawing dimensions must be numbers");
    if (!Number.isFinite(value) || value < 0) throw new RangeError("Tree drawing dimensions must be finite and nonnegative");
    return value;
}
function gap(value: unknown): number {
    const result = dimension(value);
    if (result === 0) throw new RangeError("Tree layout gaps must be positive");
    return result;
}

export function linkWidth(link: LinkPaint): number {
    return link.view.result || link.view.role === "active" ? 3 : 1.5;
}

export function edgeDrawing<Raw>(painter: Painter<Raw>, link: LinkPaint, stroke: string): TreeEdgeDrawContext<unknown, Raw> {
    const [a, b, c, d] = link.curve;
    return {
        painter, view: link.view, curve: link.curve,
        drawStroke: options => painter.path({
            commands: [["M", a.x, a.y], ["C", b.x, b.y, c.x, c.y, d.x, d.y]],
            stroke, lineWidth: linkWidth(link), dash: options?.dash
        })
    };
}

interface TreePlan<Raw, Legacy> {
    colors: TreePalette;
    drawNode: TreeNodeDrawer<unknown, Raw, Legacy> | undefined;
    drawEdge: TreeEdgeDrawer<unknown, Raw> | undefined;
    nodeLabelFont: string | undefined;
    labelWidth: number;
    geometry: ReturnType<typeof treeGeometry>;
    color(view: { result: boolean; role: string | null }, base: "node" | "link"): string;
    measure(context: TreeTextContext): ReturnType<typeof treeLabels>;
}

function nodeSnapshot(size: RenderSize, geometry?: ReturnType<typeof treeGeometry>): NodeGeometryFrame<TreeNodeView> {
    const nodes: TreeNodeGeometry[] = [];
    if (geometry) {
        for (const { view, point, paintRadius, presence } of geometry.nodes) {
            if (presence <= 0) continue;
            nodes.push(Object.freeze({
                id: view.node.id, view, center: Object.freeze(point),
                radius: geometry.radius, outerRadius: paintRadius, presence
            }));
        }
    }
    return Object.freeze({ size: Object.freeze(size), nodes: Object.freeze(nodes) });
}

export function createTreeRendererFor<Target, Raw, Legacy = unknown>(options: unknown,
    paint: (target: Target, size: TreeRenderSize, prepare: () => TreePlan<Raw, Legacy>) => void) {
    const fields = record(options, ["theme", "colors", "roleColors", "horizontalGap", "levelGap", "emptySlots",
        "nodeCaptions", "drawNode", "drawEdge", "nodeRadius", "nodeLabelFont", "onNodeGeometry"], ["theme"]);
    if (fields.theme !== "light" && fields.theme !== "dark") throw new TypeError("Tree renderer theme must be light or dark");
    const colors = { ...palettes[fields.theme] }, keys = Object.keys(colors) as (keyof TreePalette)[];
    if (fields.colors !== undefined) {
        const overrides = record(fields.colors, keys, []);
        for (const key of keys) if (overrides[key] !== undefined) colors[key] = string(overrides[key]);
    }
    const roles = new Map<string, string>();
    if (fields.roleColors !== undefined) {
        record(fields.roleColors, [], []);
        const names = Object.getOwnPropertyNames(fields.roleColors), overrides = record(fields.roleColors, names);
        for (const name of names) roles.set(string(name), string(overrides[name]));
    }
    const horizontalGap = fields.horizontalGap === undefined ? 1 : gap(fields.horizontalGap);
    const levelGap = fields.levelGap === undefined ? 2 : gap(fields.levelGap);
    if (fields.emptySlots !== undefined && fields.emptySlots !== "hidden" && fields.emptySlots !== "visible") throw new TypeError("Tree empty slots must be hidden or visible");
    if (fields.nodeCaptions !== undefined && fields.nodeCaptions !== "auto" && fields.nodeCaptions !== "hidden") throw new TypeError("Tree node captions must be auto or hidden");
    if (fields.onNodeGeometry !== undefined && typeof fields.onNodeGeometry !== "function") throw new TypeError("Tree onNodeGeometry must be a function");
    const onNodeGeometry = fields.onNodeGeometry as TreeRendererOptions["onNodeGeometry"];
    if (fields.drawNode !== undefined && typeof fields.drawNode !== "function") throw new TypeError("Tree drawNode must be a function");
    const drawNode = fields.drawNode as TreeNodeDrawer<unknown, Raw, Legacy> | undefined;
    if (fields.drawEdge !== undefined && typeof fields.drawEdge !== "function") throw new TypeError("Tree drawEdge must be a function");
    const drawEdge = fields.drawEdge as TreeEdgeDrawer<unknown, Raw> | undefined;
    const nodeRadius = fields.nodeRadius === undefined ? 16 : fields.nodeRadius;
    if (typeof nodeRadius !== "number") throw new TypeError("Tree node radius must be a number");
    if (!Number.isFinite(nodeRadius) || nodeRadius <= 0) throw new RangeError("Tree node radius must be finite and positive");
    const nodeLabelFont = fields.nodeLabelFont === undefined ? undefined : string(fields.nodeLabelFont).trim();
    if (nodeLabelFont === "") throw new TypeError("Tree node label font must not be blank");
    const showSlots = fields.emptySlots === "visible", captions = fields.nodeCaptions !== "hidden";
    function color(view: { result: boolean; role: string | null }, base: "node" | "link"): string {
        if (view.result) return colors.result;
        if (view.role !== null) {
            const custom = roles.get(view.role);
            if (custom !== undefined) return custom;
            if (view.role === "active" || view.role === "visited" || view.role === "queued") return colors[view.role];
        }
        return colors[base];
    }
    let busy = false;
    return Object.freeze({
        layout<N, L>(input: TreeInput<N, L>): readonly TreePosition[] {
            if (busy) throw new Error("Tree renderer cannot be controlled recursively");
            busy = true;
            try { return treeLayout(input, horizontalGap, levelGap); } finally { busy = false; }
        },
        render<N, L, Kind extends TreeKind, Event>(target: Target, frame: Frame<TreeSnapshot<N, L, Kind>, Event>,
            size: TreeRenderSize, options?: TreeRenderOptions): void {
            if (busy) throw new Error("Tree renderer cannot be controlled recursively");
            busy = true;
            try {
                const dimensions = record(size, ["width", "height"]);
                const width = dimension(dimensions.width), height = dimension(dimensions.height);
                const fields = record(frame, ["progress", "previous", "current"]);
                const progress = dimension(fields.progress);
                if (progress > 1) throw new RangeError("Tree progress must be between zero and one");
                const outlineIds = options === undefined ? undefined : record(options, ["doubleOutlineNodeIds"], []).doubleOutlineNodeIds;
                const outlined = outlineIds === undefined ? undefined : new Set(array(outlineIds).map(string));
                const previous = fields.previous as TreeSnapshot, current = fields.current as TreeSnapshot;
                const before = treeScene(previous, { namespace: "tree" });
                const after = treeScene(current, { namespace: "tree" });
                if (previous.tree.kind !== current.tree.kind) throw new RangeError("Tree endpoint kinds must match");
                const logical = { width, height };
                // Zero-sized surfaces skip prepare. Publish only after paint completes.
                let prepared: ReturnType<typeof treeGeometry> | undefined;
                paint(target, logical, () => {
                    const scene = createSceneFrame({ previous: before, current: after, progress, stepIndex: 0, event: undefined });
                    const geometry = treeGeometry(scene, previous, current, width, height, nodeRadius, horizontalGap, levelGap, outlined);
                    prepared = geometry;
                    if (drawEdge) for (const { curve } of geometry.links) {
                        for (const point of curve) Object.freeze(point);
                        Object.freeze(curve);
                    }
                    const measure = (ctx: TreeTextContext) => treeLabels(ctx, geometry.nodes, geometry.links, geometry.slots,
                        width, height, captions, showSlots, nodeLabelFont);
                    return { colors, drawNode, drawEdge, nodeLabelFont, geometry, color, measure, labelWidth: Math.max(1, geometry.radius * 1.8) };
                });
                onNodeGeometry?.(nodeSnapshot(logical, prepared));
            } finally { busy = false; }
        }
    });
}
