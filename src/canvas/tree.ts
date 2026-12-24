import type * as Shared from "../tree/render.js";
import type { Frame } from "../playback/types.js";
import type { TreeInput, TreePosition, TreeKind, TreeSnapshot } from "../tree/types.js";
import { withDrawCallback, type CanvasContextAlias } from "./draw-callback.js";
import type { NodePaint } from "../tree/geometry.js";
import { lineText } from "../tree/labels.js";
import { createTreeRendererFor, edgeDrawing, dimension, linkWidth, type TreeRenderOptions, type TreeRenderSize } from "../tree/render.js";

export type { TreePalette, TreeRenderOptions, TreeRenderSize } from "../tree/render.js";
// The original Canvas types also describe callbacks invoked by application code.
// Only the renderer can guarantee that the context includes a painter.
export interface TreeNodeDrawContext<N = unknown> extends CanvasContextAlias,
    Omit<Shared.TreeNodeDrawContext<N>, "painter"> {}
export type TreeEdgeDrawContext<L = unknown> = Shared.TreeEdgeDrawContext<L, CanvasRenderingContext2D>;
export type TreeNodeDrawer<N = unknown> = (this: void, drawing: TreeNodeDrawContext<N>) => void;
export type TreeEdgeDrawer<L = unknown> = Shared.TreeEdgeDrawer<L, CanvasRenderingContext2D>;
type CanvasTreeOptions<N = unknown, L = unknown> = Shared.TreeRendererOptions<N, L, CanvasRenderingContext2D, CanvasContextAlias>;
export interface TreeRendererOptions<N = unknown, L = unknown> extends Omit<CanvasTreeOptions<N, L>, "drawNode"> {
    readonly drawNode?: TreeNodeDrawer<N> | undefined;
}
export interface TreeRenderer {
    layout<N, L>(tree: TreeInput<N, L>): readonly TreePosition[];
    render<N, L, Kind extends TreeKind, Event>(context: CanvasRenderingContext2D,
        frame: Frame<TreeSnapshot<N, L, Kind>, Event>, size: TreeRenderSize, options?: TreeRenderOptions): void;
}
export interface TreeRendererWithNodeData<N, LinkData = unknown> {
    readonly layout: TreeRenderer["layout"];
    readonly render: <L extends LinkData, Kind extends TreeKind, Event>(context: CanvasRenderingContext2D,
        frame: Frame<TreeSnapshot<N, L, Kind>, Event>, size: TreeRenderSize, options?: TreeRenderOptions) => void;
}

/** Optional full-bitmap renderer. Layout is explicit; the caller records positions in its trace. */
export function createTreeRenderer(options: CanvasTreeOptions & {
    readonly drawNode?: undefined; readonly drawEdge?: undefined; readonly onNodeGeometry?: undefined
}): TreeRenderer;
export function createTreeRenderer<N, L = unknown>(options: CanvasTreeOptions<N, L>): TreeRendererWithNodeData<N, L>;
// Infer N from a previously typed Canvas drawer, which accepts a context without painter.
export function createTreeRenderer<N, L = unknown>(options: TreeRendererOptions<N, L>): TreeRendererWithNodeData<N, L>;
export function createTreeRenderer(options: CanvasTreeOptions): TreeRenderer;
export function createTreeRenderer<N, L = unknown>(options: CanvasTreeOptions<N, L>): TreeRenderer {
    return createTreeRendererFor<CanvasRenderingContext2D, CanvasRenderingContext2D, CanvasContextAlias>(options, (ctx, { width, height }, prepare) => {
        const bitmapWidth = dimension(ctx.canvas.width), bitmapHeight = dimension(ctx.canvas.height);
        if (width === 0 || height === 0 || bitmapWidth === 0 || bitmapHeight === 0) return;
        const sx = bitmapWidth / width, sy = bitmapHeight / height;
        if (![sx, sy].every(n => Number.isFinite(n) && n > 0)) throw new RangeError("Tree bitmap transform is not representable");
        const { geometry, colors, color, measure, nodeLabelFont, drawNode, drawEdge, labelWidth } = prepare();
        ctx.save();
        let failed = false, primary: unknown;
        try {
            ctx.setTransform(sx, 0, 0, sy, 0, 0);
            ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over"; ctx.filter = "none";
            ctx.shadowColor = "rgba(0, 0, 0, 0)"; ctx.shadowBlur = 0; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0;
            ctx.setLineDash([]); ctx.lineDashOffset = 0; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.miterLimit = 10;
            ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.direction = "ltr"; ctx.font = "12px sans-serif";
            if ("fontKerning" in ctx) ctx.fontKerning = "none";
            if ("fontStretch" in ctx) ctx.fontStretch = "normal";
            if ("fontVariantCaps" in ctx) ctx.fontVariantCaps = "normal";
            if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
            if ("wordSpacing" in ctx) ctx.wordSpacing = "0px";
            if ("textRendering" in ctx) ctx.textRendering = "auto";
            const plan = measure(ctx);
            ctx.clearRect(0, 0, width, height);
            ctx.fillStyle = colors.background; ctx.fillRect(0, 0, width, height);
            for (const link of geometry.links) {
                if (link.presence <= 0) continue;
                ctx.globalAlpha = link.presence; ctx.strokeStyle = color(link.view, "link");
                ctx.lineWidth = linkWidth(link);
                const [a, b, c, d] = link.curve;
                if (!drawEdge) {
                    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.bezierCurveTo(b.x, b.y, c.x, c.y, d.x, d.y); ctx.stroke();
                } else {
                    withDrawCallback(ctx, (_, painter) => {
                        drawEdge(edgeDrawing(painter, link, color(link.view, "link")));
                    });
                }
            }
            ctx.strokeStyle = colors.emptySlot; ctx.lineWidth = 1.5; ctx.setLineDash([3, 3]);
            for (const slot of plan.slots) {
                ctx.globalAlpha = slot.presence; ctx.beginPath(); ctx.moveTo(slot.start.x, slot.start.y); ctx.lineTo(slot.end.x, slot.end.y); ctx.stroke();
                ctx.setLineDash([]); ctx.strokeRect(slot.end.x - 3, slot.end.y - 3, 6, 6); ctx.setLineDash([3, 3]);
            }
            ctx.setLineDash([]);
            function paintBody(node: NodePaint): void {
                ctx.fillStyle = color(node.view, "node");
                ctx.beginPath(); ctx.arc(node.point.x, node.point.y, geometry.radius, 0, 2 * Math.PI); ctx.fill();
                if (node.paintRadius > geometry.radius) {
                    ctx.strokeStyle = color(node.view, "link");
                    ctx.lineWidth = geometry.outlineWidth;
                    ctx.stroke();
                    ctx.beginPath();
                    ctx.arc(node.point.x, node.point.y, node.paintRadius - geometry.outlineWidth / 2, 0, 2 * Math.PI);
                    ctx.stroke();
                }
            }
            if (nodeLabelFont !== undefined) ctx.font = nodeLabelFont;
            for (const node of geometry.nodes) {
                if (node.presence <= 0) continue;
                ctx.globalAlpha = node.presence;
                if (drawNode === undefined) paintBody(node);
                else {
                    const center = Object.freeze(node.point);
                    ctx.fillStyle = color(node.view, "node");
                    withDrawCallback(ctx, (assertActive, painter) => {
                        drawNode({ ctx, painter, view: node.view, center, radius: geometry.radius, outerRadius: node.paintRadius,
                            drawDefault() {
                                assertActive();
                                ctx.globalAlpha = node.presence;
                                ctx.setLineDash([]);
                                paintBody(node);
                            } });
                    });
                }
                const text = lineText(node.view.node.label ?? node.view.node.id);
                if (text.trim()) { ctx.fillStyle = colors.text; ctx.fillText(text, node.point.x, node.point.y, labelWidth); }
            }
            if (nodeLabelFont !== undefined) ctx.font = "12px sans-serif";
            for (const text of [...plan.labels, ...plan.captions]) {
                ctx.globalAlpha = text.presence; ctx.fillStyle = colors.background;
                ctx.fillRect(text.left, text.top, text.right - text.left, text.bottom - text.top);
                ctx.fillStyle = colors.text; ctx.fillText(text.text, text.x, text.y);
            }
        } catch (error) { failed = true; primary = error; }
        try { ctx.restore(); } catch (error) { if (!failed) throw error; }
        if (failed) throw primary;
    });
}
