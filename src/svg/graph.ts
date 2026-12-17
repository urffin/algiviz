import { svgPainter, assertActive } from "./draw-callback.js";
import { createGraphRendererFor, dashPattern, ringStyle } from "../graph/render.js";
import type { CaptionPaint } from "../graph/captions.js";
import { createSvgLayer, createTextContext, replaceFrame, baselineOffset, estimatedMetrics } from "./surface.js";
import type * as Shared from "../graph/drawing.js";
export type { GraphPalette, GraphRenderSize, GraphEdgeBender, GraphEdgeStrokeOptions, GraphRingOptions } from "../graph/drawing.js";
type Native = { readonly group: SVGGElement };
export type GraphNodeDrawContext<N = unknown> = Shared.GraphNodeDrawContext<N, Native>;
export type GraphEdgeDrawContext<E = unknown> = Shared.GraphEdgeDrawContext<E, Native>;
export type GraphNodeDrawer<N = unknown> = Shared.GraphNodeDrawer<N, Native>;
export type GraphEdgeDrawer<E = unknown> = Shared.GraphEdgeDrawer<E, Native>;
export type GraphRendererOptions<E = unknown, N = unknown> = Shared.GraphRendererOptions<E, N, Native>;
export type GraphRenderer = Shared.Renderer<SVGSVGElement>;
export type GraphRendererWithEdgeData<E> = Shared.DataRenderer<SVGSVGElement, E, unknown>;
export type GraphRendererWithData<E, N> = Shared.DataRenderer<SVGSVGElement, E, N>;

export const createGraphRenderer: Shared.GraphFactory<SVGSVGElement, Native> = (options: unknown) => {
    const contextFor = createTextContext("middle");
    return createGraphRendererFor<SVGSVGElement, Native>(options, (svg, { width, height }, prepare) => {
        if (!width || !height) {
            svg.replaceChildren();
            return;
        }
        const { edges, nodes, radius, colors, drawEdge, drawNode, measure } = prepare();
        const context = contextFor(svg.ownerDocument);
        if (context) {
            context.textAlign = "center";
            context.direction = "ltr";
            if ("fontKerning" in context) context.fontKerning = "none";
        }
        const metrics = context ?? estimatedMetrics("12px sans-serif");
        const { labels, captions } = measure(metrics);
        const offset = context ? baselineOffset(context) : NaN;
        const { add, layer } = createSvgLayer(svg.ownerDocument);
        add("rect", { width, height, fill: colors.background });
        const body = add("g", { "stroke-linecap": "round", "stroke-linejoin": "round",
            "text-anchor": "middle", "font-kerning": "none", direction: "ltr", "white-space": "pre",
            "font-family": "sans-serif", "font-size": 12 }, layer);
        function text(value: string, x: number, y: number, opacity: number, maxWidth?: number) {
            const element = add("text", { x, y, opacity, fill: colors.text,
                "dominant-baseline": Number.isFinite(offset) ? "alphabetic" : "central" }, body);
            if (Number.isFinite(offset)) element.setAttribute("dy", String(offset));
            if (maxWidth !== undefined && metrics.measureText(value).width > maxWidth) {
                element.setAttribute("textLength", String(maxWidth));
                element.setAttribute("lengthAdjust", "spacingAndGlyphs");
            }
            element.textContent = value;
        }
        function label(box: CaptionPaint, badge: boolean) {
            if (badge) add("rect", { x: box.left, y: box.top, width: box.right - box.left, height: box.bottom - box.top,
                fill: colors.background, opacity: box.presence }, body);
            text(box.text, box.x, box.y, box.presence);
        }
        for (const { view, curve, arrow, color, presence, lineWidth, text: value, label: point } of edges) {
            if (presence <= 0) continue;
            const group = add("g", { "data-edge": view.edge.id, opacity: presence, fill: color }, body);
            const [a, b, c, d] = curve;
            let active = true;
            function drawStroke(options?: Shared.GraphEdgeStrokeOptions) {
                assertActive(active);
                const dash = dashPattern(options);
                const path = add("path", { d: `M${a.x} ${a.y}C${b.x} ${b.y} ${c.x} ${c.y} ${d.x} ${d.y}`, fill: "none",
                    stroke: color, "stroke-width": lineWidth }, group);
                if (dash.some(Boolean)) path.setAttribute("stroke-dasharray", dash.join(" "));
            }
            function drawArrow() {
                assertActive(active);
                if (arrow.length) add("polygon", { points: arrow.map(p => p.x + "," + p.y).join(" "), fill: color }, group);
            }
            if (drawEdge) {
                try { drawEdge({ group, painter: svgPainter(add, group, () => assertActive(active)), view, curve, arrow, drawStroke, drawArrow }); }
                finally { active = false; }
            } else {
                drawStroke();
                drawArrow();
            }
            if (!labels && value) text(value, point.x, point.y, presence);
        }
        if (labels) {
            for (const [edge, box] of labels) {
                if (!box.leader) continue;
                const [a, b] = box.leader;
                add("line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, opacity: box.presence,
                    stroke: edge.color, "stroke-width": 1 }, body);
            }
            for (const box of labels.values()) label(box, !!box.leader);
        }
        for (const { view, point: center, color, presence, text: value } of nodes) {
            if (presence <= 0) continue;
            const group = add("g", { "data-node": view.node.id, opacity: presence, fill: color }, body);
            const position = { cx: center.x, cy: center.y };
            let active = true;
            function drawDefault() {
                assertActive(active);
                add("circle", { ...position, r: radius, fill: color }, group);
            }
            function drawRing(options: Shared.GraphRingOptions) {
                assertActive(active);
                const ring = ringStyle(radius, options);
                if (ring.radius) add("circle", { ...position, r: ring.radius, fill: "none",
                    stroke: ring.color, "stroke-width": ring.width }, group);
            }
            if (drawNode) {
                try { drawNode({ group, painter: svgPainter(add, group, () => assertActive(active)), view, center, radius, drawDefault, drawRing }); }
                finally { active = false; }
            } else drawDefault();
            if (value) text(value, center.x, center.y, presence, Math.max(1, radius * 1.8));
        }
        for (const caption of captions) label(caption, true);
        replaceFrame(svg, layer, width, height);
    });
};
