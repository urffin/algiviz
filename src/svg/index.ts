import type { ArrayFrame } from "../array/timeline.js";
import { createTextContext, replaceFrame } from "./surface.js";
import {
    createArrayLayout, type ArrayLabelLayout, type ArrayLayout, type ArrayRendererOptions, type ArrayRenderSize
} from "../array/layout.js";

export type {
    ArrayPalette, ArrayPaletteOverrides, ArrayRendererOptions, ArrayRenderSize, ArrayLayout, ArrayBarLayout, ArrayLabelLayout
} from "../array/layout.js";

const svgNS = "http://www.w3.org/2000/svg";

// SVG's central baseline differs from Canvas's middle. Measure in logical units.
function baselineOffset(context: CanvasRenderingContext2D): number {
    const middle = context.measureText("M");
    if (Number.isFinite(middle.alphabeticBaseline)) return -middle.alphabeticBaseline;
    context.textBaseline = "alphabetic";
    const ascent = context.measureText("M").actualBoundingBoxAscent;
    context.textBaseline = "middle";
    return ascent - middle.actualBoundingBoxAscent;
}

function draw(svg: SVGSVGElement, view: ArrayLayout, context: CanvasRenderingContext2D | null): void {
    const doc = svg.ownerDocument;
    const layer = doc.createDocumentFragment();
    const offsets = new Map<number, number>();
    function append(tag: "rect" | "text", attributes: Record<string, string | number>) {
        const element = doc.createElementNS(svgNS, tag);
        for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, String(value));
        layer.append(element);
        return element;
    }
    function text({ text, x, y, fontSize, maxWidth }: ArrayLabelLayout, anchor = "start", id?: string) {
        const attributes: Record<string, string | number> = {
            x, y, "font-size": fontSize, "font-family": "sans-serif", "text-anchor": anchor
        };
        if (context) {
            context.font = `${fontSize}px sans-serif`;
            if (!offsets.has(fontSize)) offsets.set(fontSize, baselineOffset(context));
            const offset = offsets.get(fontSize)!;
            if (Number.isFinite(offset)) {
                attributes["dominant-baseline"] = "alphabetic";
                attributes.dy = offset;
            }
            if (maxWidth !== undefined && context.measureText(text).width > maxWidth) {
                attributes.textLength = maxWidth;
                attributes.lengthAdjust = "spacingAndGlyphs";
            }
        }
        attributes["dominant-baseline"] ??= "central";
        attributes.fill = view.textColor;
        if (id !== undefined) attributes["data-label"] = id;
        append("text", attributes).textContent = text;
    }

    append("rect", { width: view.width, height: view.height, fill: view.background });
    text(view.title);
    if (view.empty) text(view.empty);
    for (const { id, x, y, width, height, fill, label, index } of view.bars) {
        append("rect", { "data-item": id, x, y, width, height, fill });
        if (label) text(label, "middle", id);
        if (index) text(index, "middle");
    }
    text(view.stats);
    replaceFrame(svg, layer, view.width, view.height);
}

/** Draws complete frames into a dedicated SVG root. No DOM access until render. */
export function createArrayRenderer(options: ArrayRendererOptions) {
    const { layout } = createArrayLayout(options);
    const contextFor = createTextContext("middle");
    return Object.freeze({
        layout,
        /** Supply logical dimensions or use the SVG root's existing viewBox. */
        render(svg: SVGSVGElement, frame: ArrayFrame, size: ArrayRenderSize = svg.viewBox.baseVal): void {
            const view = layout(frame, size);
            if (!view) {
                svg.replaceChildren();
                return;
            }
            draw(svg, view, contextFor(svg.ownerDocument));
        }
    });
}
