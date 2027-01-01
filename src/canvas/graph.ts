import type { GraphEdgePaint } from "../graph/geometry.js";
import { createGraphRendererFor, dimension, dashPattern, ringStyle } from "../graph/render.js";
import { withDrawCallback, type CanvasContextAlias } from "./draw-callback.js";
import type * as Shared from "../graph/drawing.js";
export type { GraphPalette, GraphRenderSize, GraphEdgeBender, GraphEdgeStrokeOptions, GraphRingOptions } from "../graph/drawing.js";
export type GraphNodeDrawContext<N = unknown> = Shared.GraphNodeDrawContext<N, CanvasRenderingContext2D>;
// Keep manually constructed Canvas contexts valid. GraphFactory supplies the richer context.
export interface GraphEdgeDrawContext<E = unknown> extends CanvasContextAlias,
    Omit<Shared.GraphEdgeDrawContext<E>, "painter"> {}
export type GraphNodeDrawer<N = unknown> = Shared.GraphNodeDrawer<N, CanvasRenderingContext2D>;
export type GraphEdgeDrawer<E = unknown> = (this: void, drawing: GraphEdgeDrawContext<E>) => void;
export interface GraphRendererOptions<E = unknown, N = unknown>
    extends Omit<Shared.GraphRendererOptions<E, N, CanvasRenderingContext2D>, "drawEdge"> {
    readonly drawEdge?: GraphEdgeDrawer<E> | undefined;
}
export type GraphRenderer = Shared.Renderer<CanvasRenderingContext2D>;
export type GraphRendererWithEdgeData<E> = Shared.DataRenderer<CanvasRenderingContext2D, E, unknown>;
export type GraphRendererWithData<E, N> = Shared.DataRenderer<CanvasRenderingContext2D, E, N>;

// Prefer the painter-aware signatures for inline callbacks. A pre-typed Canvas
// drawer needs its original signature for TypeScript to infer the edge data.
type CanvasGraphFactory = Shared.GraphFactory<CanvasRenderingContext2D, CanvasRenderingContext2D, CanvasContextAlias> & {
    <E, N = unknown>(options: GraphRendererOptions<E, N>): GraphRendererWithData<E, N>;
    (options: GraphRendererOptions): GraphRenderer;
};
export const createGraphRenderer: CanvasGraphFactory = (options: unknown) => {
    return createGraphRendererFor<CanvasRenderingContext2D, CanvasRenderingContext2D, CanvasContextAlias>(options, (ctx, { width, height }, prepare) => {
        const bitmapWidth = dimension(ctx.canvas.width), bitmapHeight = dimension(ctx.canvas.height);
        if (width === 0 || height === 0 || bitmapWidth === 0 || bitmapHeight === 0) return;
        const sx = bitmapWidth / width, sy = bitmapHeight / height;
        if (![sx, sy].every(value => Number.isFinite(value) && value > 0)) throw new RangeError("Graph bitmap transform is not representable");
        const { edges, nodes, radius, colors, drawEdge, drawNode, measure, topologyTransitions, recordEdge } = prepare();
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
            const { labels, captions } = measure(ctx);
            if (topologyTransitions) ctx.clearRect(0, 0, width, height);
            ctx.fillStyle = colors.background; ctx.fillRect(0, 0, width, height);
            function stroke(edge: GraphEdgePaint): void {
                const [a, b, c, d] = edge.curve;
                ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.bezierCurveTo(b.x, b.y, c.x, c.y, d.x, d.y); ctx.stroke();
            }
            function arrowhead(edge: GraphEdgePaint): void {
                if (edge.arrow.length) {
                    ctx.beginPath(); ctx.moveTo(edge.arrow[0]!.x, edge.arrow[0]!.y);
                    ctx.lineTo(edge.arrow[1]!.x, edge.arrow[1]!.y); ctx.lineTo(edge.arrow[2]!.x, edge.arrow[2]!.y); ctx.closePath(); ctx.fill();
                }
            }
            for (const edge of edges) {
                ctx.globalAlpha = edge.presence; ctx.strokeStyle = edge.color; ctx.fillStyle = edge.color;
                const { lineWidth } = edge;
                ctx.lineWidth = lineWidth;
                if (drawEdge === undefined) {
                    stroke(edge);
                    arrowhead(edge);
                    recordEdge?.(edge, true, true);
                } else if (edge.presence > 0) {
                    const { curve, arrow } = edge;
                    let stroked = false, arrowDrawn = false;
                    withDrawCallback(ctx, (assertActive, painter) => {
                        drawEdge({ ctx, painter, view: edge.view, curve, arrow,
                            drawStroke(options) {
                                assertActive();
                                const pattern = dashPattern(options);
                                ctx.globalAlpha = edge.presence; ctx.strokeStyle = edge.color; ctx.lineWidth = lineWidth;
                                ctx.setLineDash(pattern); ctx.lineDashOffset = 0;
                                stroke(edge);
                                stroked = true;
                            },
                            drawArrow() {
                                assertActive();
                                ctx.globalAlpha = edge.presence; ctx.fillStyle = edge.color;
                                arrowhead(edge);
                                arrowDrawn = true;
                            } });
                    });
                    recordEdge?.(edge, stroked, arrowDrawn);
                }
                if (!labels && edge.text) { ctx.fillStyle = colors.text; ctx.fillText(edge.text, edge.label.x, edge.label.y); }
            }
            if (labels) {
                for (const [edge, label] of labels) {
                    if (!label.leader) continue;
                    const [from, to] = label.leader;
                    ctx.globalAlpha = label.presence; ctx.strokeStyle = edge.color; ctx.lineWidth = 1;
                    ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(to.x, to.y); ctx.stroke();
                }
                for (const label of labels.values()) {
                    ctx.globalAlpha = label.presence;
                    if (label.leader) {
                        ctx.fillStyle = colors.background;
                        ctx.fillRect(label.left, label.top, label.right - label.left, label.bottom - label.top);
                    }
                    ctx.fillStyle = colors.text; ctx.fillText(label.text, label.x, label.y);
                }
            }
            for (const node of nodes) {
                ctx.globalAlpha = node.presence; ctx.fillStyle = node.color;
                function circle(r: number) {
                    ctx.beginPath(); ctx.arc(node.point.x, node.point.y, r, 0, 2 * Math.PI);
                }
                if (!drawNode) {
                    circle(radius); ctx.fill();
                } else if (node.presence > 0) {
                    withDrawCallback(ctx, (assertActive, painter) => {
                        drawNode({ painter, view: node.view, center: node.point, radius,
                            drawDefault() {
                                assertActive();
                                ctx.globalAlpha = node.presence; ctx.fillStyle = node.color;
                                circle(radius); ctx.fill();
                            },
                            drawRing(options) {
                                assertActive();
                                const ring = ringStyle(radius, options);
                                if (!ring.radius) return;
                                ctx.globalAlpha = node.presence; ctx.strokeStyle = ring.color;
                                ctx.setLineDash([]); ctx.lineWidth = ring.width;
                                circle(ring.radius); ctx.stroke();
                            } });
                    });
                }
                if (node.text) { ctx.fillStyle = colors.text; ctx.fillText(node.text, node.point.x, node.point.y, Math.max(1, radius * 1.8)); }
            }
            for (const caption of captions) {
                ctx.globalAlpha = caption.presence; ctx.fillStyle = colors.background;
                ctx.fillRect(caption.left, caption.top, caption.right - caption.left, caption.bottom - caption.top);
                ctx.fillStyle = colors.text; ctx.fillText(caption.text, caption.x, caption.y);
            }
        } catch (error) { failed = true; primary = error; }
        try { ctx.restore(); } catch (error) { if (!failed) throw error; }
        if (failed) throw primary;
    });
};
