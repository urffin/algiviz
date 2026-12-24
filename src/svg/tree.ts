import type * as Shared from "../tree/render.js";
import type { Frame } from "../playback/types.js";
import type { TreeInput, TreePosition, TreeKind, TreeSnapshot } from "../tree/types.js";
import { svgPainter, assertActive } from "./draw-callback.js";
import { createSvgLayer, createTextContext, replaceFrame, baselineOffset, estimatedMetrics } from "./surface.js";
import { lineText } from "../tree/labels.js";
import { createTreeRendererFor, edgeDrawing, linkWidth, type TreeRenderOptions, type TreeRenderSize } from "../tree/render.js";

export type { TreePalette, TreeRenderOptions, TreeRenderSize } from "../tree/render.js";
export type TreeNodeDrawContext<N = unknown> = Shared.TreeNodeDrawContext<N, SVGGElement>;
export type TreeEdgeDrawContext<L = unknown> = Shared.TreeEdgeDrawContext<L, SVGGElement>;
export type TreeNodeDrawer<N = unknown> = Shared.TreeNodeDrawer<N, SVGGElement>;
export type TreeEdgeDrawer<L = unknown> = Shared.TreeEdgeDrawer<L, SVGGElement>;
export type TreeRendererOptions<N = unknown, L = unknown> = Shared.TreeRendererOptions<N, L, SVGGElement>;
export interface TreeRenderer {
    layout<N, L>(tree: TreeInput<N, L>): readonly TreePosition[];
    render<N, L, Kind extends TreeKind, Event>(svg: SVGSVGElement,
        frame: Frame<TreeSnapshot<N, L, Kind>, Event>, size: TreeRenderSize, options?: TreeRenderOptions): void;
}
export interface TreeRendererWithNodeData<N, LinkData = unknown> {
    readonly layout: TreeRenderer["layout"];
    readonly render: <L extends LinkData, Kind extends TreeKind, Event>(svg: SVGSVGElement,
        frame: Frame<TreeSnapshot<N, L, Kind>, Event>, size: TreeRenderSize, options?: TreeRenderOptions) => void;
}

const baseFont = "12px sans-serif";

/** Render one complete tree into a caller-owned SVG root. */
export function createTreeRenderer(options: TreeRendererOptions & {
    readonly drawNode?: undefined; readonly drawEdge?: undefined; readonly onNodeGeometry?: undefined
}): TreeRenderer;
export function createTreeRenderer<N, L = unknown>(options: TreeRendererOptions<N, L>): TreeRendererWithNodeData<N, L>;
export function createTreeRenderer(options: TreeRendererOptions): TreeRenderer;
export function createTreeRenderer<N, L = unknown>(options: TreeRendererOptions<N, L>): TreeRenderer {
    const contextFor = createTextContext("middle");
    return createTreeRendererFor<SVGSVGElement, SVGGElement>(options, (svg, { width, height }, prepare) => {
        if (!width || !height) {
            svg.replaceChildren();
            return;
        }
        const { geometry, colors, color, measure, nodeLabelFont, drawNode, drawEdge, labelWidth } = prepare();
        const { add, layer } = createSvgLayer(svg.ownerDocument);
        const context = contextFor(svg.ownerDocument);
        if (context) {
            context.font = baseFont;
            context.textAlign = "center";
            context.direction = "ltr";
            if ("fontKerning" in context) context.fontKerning = "none";
        }
        const metrics = context ?? estimatedMetrics(baseFont);
        const plan = measure(metrics);
        add("rect", { width, height, fill: colors.background });
        const body = add("g", { "stroke-linecap": "round", "stroke-linejoin": "round",
            "text-anchor": "middle", "font-kerning": "none", direction: "ltr", "white-space": "pre" });
        for (const link of geometry.links) {
            if (link.presence <= 0) continue;
            const [a, b, c, d] = link.curve;
            if (!drawEdge) {
                add("path", { d: `M${a.x} ${a.y}C${b.x} ${b.y} ${c.x} ${c.y} ${d.x} ${d.y}`, fill: "none",
                    stroke: color(link.view, "link"), "stroke-width": linkWidth(link), opacity: link.presence }, body);
            } else {
                const group = add("g", { "data-edge": link.view.link.id, opacity: link.presence }, body);
                let active = true;
                const painter = svgPainter(add, group, () => assertActive(active));
                try {
                    drawEdge(edgeDrawing(painter, link, color(link.view, "link")));
                } finally { active = false; }
            }
        }
        for (const { start, end, presence } of plan.slots) {
            const style = { stroke: colors.emptySlot, "stroke-width": 1.5, fill: "none", opacity: presence };
            add("path", { ...style, d: `M${start.x} ${start.y}L${end.x} ${end.y}`, "stroke-dasharray": "3 3" }, body);
            add("rect", { ...style, x: end.x - 3, y: end.y - 3, width: 6, height: 6 }, body);
        }

        function textPainter(font: string, maxWidth?: number) {
            metrics.font = font;
            const offset = context ? baselineOffset(context) : NaN;
            return (value: string, x: number, y: number, opacity: number) => {
                const text = add("text", { x, y, opacity, fill: colors.text,
                    "dominant-baseline": Number.isFinite(offset) ? "alphabetic" : "central" }, body);
                if (text.style) text.style.font = font;
                else text.setAttribute("font", font);
                if (Number.isFinite(offset)) text.setAttribute("dy", String(offset));
                if (maxWidth !== undefined && metrics.measureText(value).width > maxWidth) {
                    text.setAttribute("textLength", String(maxWidth));
                    text.setAttribute("lengthAdjust", "spacingAndGlyphs");
                }
                text.textContent = value;
            };
        }
        const primary = textPainter(nodeLabelFont ?? baseFont, labelWidth);
        const { radius, outlineWidth } = geometry;
        for (const { point, view, presence, paintRadius } of geometry.nodes) {
            if (presence <= 0) continue;
            const fill = color(view, "node");
            const group = add("g", { "data-node": view.node.id, fill, opacity: presence }, body);
            let active = true;
            function drawDefault() {
                assertActive(active);
                const center = { cx: point.x, cy: point.y };
                if (paintRadius > radius) {
                    const ring = { ...center, stroke: color(view, "link"), "stroke-width": outlineWidth };
                    add("circle", { ...ring, r: radius, fill }, group);
                    add("circle", { ...ring, r: paintRadius - outlineWidth / 2, fill: "none" }, group);
                } else add("circle", { ...center, r: radius, fill }, group);
            }
            if (drawNode) {
                try { drawNode({ painter: svgPainter(add, group, () => assertActive(active)), view, center: Object.freeze(point), radius, outerRadius: paintRadius, drawDefault }); }
                finally { active = false; }
            } else drawDefault();
            const text = lineText(view.node.label ?? view.node.id);
            if (text.trim()) primary(text, point.x, point.y, presence);
        }
        const secondary = textPainter(baseFont);
        for (const text of [...plan.labels, ...plan.captions]) {
            add("rect", { x: text.left, y: text.top, width: text.right - text.left, height: text.bottom - text.top,
                fill: colors.background, opacity: text.presence }, body);
            secondary(text.text, text.x, text.y, text.presence);
        }
        replaceFrame(svg, layer, width, height);
    });
}
