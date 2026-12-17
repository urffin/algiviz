import type { Frame } from "../playback/types.js";
import type { TreeInput, TreePosition, TreeKind, TreeNodeView, TreeSnapshot } from "../tree/types.js";
import type { Point } from "../tree/geometry.js";
import { createSvgLayer, createTextContext, replaceFrame, baselineOffset } from "./surface.js";
import { lineText, type TreeTextContext } from "../tree/labels.js";
import { createTreeRendererFor, linkWidth, type TreeSettings, type TreeRenderOptions, type TreeRenderSize } from "../tree/render.js";

export type { TreePalette, TreeRenderOptions, TreeRenderSize } from "../tree/render.js";
export interface TreeNodeDrawContext<N = unknown> {
    readonly group: SVGGElement;
    readonly view: TreeNodeView<N>;
    readonly center: Point;
    readonly radius: number;
    readonly outerRadius: number;
    readonly drawDefault: () => void;
}
export type TreeNodeDrawer<N = unknown> = (this: void, drawing: TreeNodeDrawContext<N>) => void;
export interface TreeRendererOptions<N = unknown> extends TreeSettings<TreeNodeDrawer<N>> {}
export interface TreeRenderer {
    layout<N, L>(tree: TreeInput<N, L>): readonly TreePosition[];
    render<N, L, Kind extends TreeKind, Event>(svg: SVGSVGElement,
        frame: Frame<TreeSnapshot<N, L, Kind>, Event>, size: TreeRenderSize, options?: TreeRenderOptions): void;
}
export interface TreeRendererWithNodeData<N> {
    readonly layout: TreeRenderer["layout"];
    readonly render: <L, Kind extends TreeKind, Event>(svg: SVGSVGElement,
        frame: Frame<TreeSnapshot<N, L, Kind>, Event>, size: TreeRenderSize, options?: TreeRenderOptions) => void;
}

const baseFont = "12px sans-serif";

// SVG DOMs without a 2D context can still reserve space for labels.
function estimatedMetrics(): TreeTextContext {
    return {
        font: baseFont,
        measureText(text) {
            const size = Number(/([\d.]+)px/.exec(this.font)?.[1]) || 12;
            const width = Array.from(text).length * size * 0.65;
            return { width, actualBoundingBoxLeft: width / 2, actualBoundingBoxRight: width / 2,
                actualBoundingBoxAscent: size / 2, actualBoundingBoxDescent: size / 2 };
        }
    };
}

/** Render one complete tree into a caller-owned SVG root. */
export function createTreeRenderer(options: TreeRendererOptions & { readonly drawNode?: undefined }): TreeRenderer;
export function createTreeRenderer<N>(options: TreeRendererOptions<N>): TreeRendererWithNodeData<N>;
export function createTreeRenderer(options: TreeRendererOptions): TreeRenderer;
export function createTreeRenderer<N>(options: TreeRendererOptions<N>): TreeRenderer {
    const contextFor = createTextContext("middle");
    return createTreeRendererFor<SVGSVGElement, TreeNodeDrawer>(options, (svg, { width, height }, prepare) => {
        if (!width || !height) {
            svg.replaceChildren();
            return;
        }
        const { geometry, colors, color, measure, nodeLabelFont, drawNode, labelWidth } = prepare();
        const { add, layer } = createSvgLayer(svg.ownerDocument);
        const context = contextFor(svg.ownerDocument);
        if (context) {
            context.font = baseFont;
            context.textAlign = "center";
            context.direction = "ltr";
            if ("fontKerning" in context) context.fontKerning = "none";
        }
        const metrics = context ?? estimatedMetrics();
        const plan = measure(metrics);
        add("rect", { width, height, fill: colors.background });
        const body = add("g", { "stroke-linecap": "round", "stroke-linejoin": "round",
            "text-anchor": "middle", "font-kerning": "none", direction: "ltr", "white-space": "pre" });
        for (const link of geometry.links) {
            if (link.presence <= 0) continue;
            const [a, b, c, d] = link.curve;
            add("path", { d: `M${a.x} ${a.y}C${b.x} ${b.y} ${c.x} ${c.y} ${d.x} ${d.y}`, fill: "none",
                stroke: color(link.view, "link"), "stroke-width": linkWidth(link), opacity: link.presence }, body);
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
                if (!active) throw new Error("SVG drawing helpers can only be used during their callback");
                const center = { cx: point.x, cy: point.y };
                if (paintRadius > radius) {
                    const ring = { ...center, stroke: color(view, "link"), "stroke-width": outlineWidth };
                    add("circle", { ...ring, r: radius, fill }, group);
                    add("circle", { ...ring, r: paintRadius - outlineWidth / 2, fill: "none" }, group);
                } else add("circle", { ...center, r: radius, fill }, group);
            }
            if (drawNode) {
                try { drawNode({ group, view, center: Object.freeze(point), radius, outerRadius: paintRadius, drawDefault }); }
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
