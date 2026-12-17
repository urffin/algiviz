import type { GridFrame } from "../grid/types.js";
import { createGridRendererFor, type GridRendererOptions, type GridRenderSize } from "../grid/render.js";
import { createClipId, createLabelMeasure, createSvgLayer, replaceFrame } from "./surface.js";

export type { GridPalette, GridCellPresentation, GridRendererOptions, GridRenderSize } from "../grid/render.js";
export interface GridRenderer<Value = unknown> {
    render<Event>(svg: SVGSVGElement, frame: GridFrame<Value, Event>, size: GridRenderSize): void;
}

const clipId = createClipId("grid");

export function createGridRenderer<Value = unknown>(options: GridRendererOptions<Value>): GridRenderer<Value> {
    const measureFor = createLabelMeasure();
    return createGridRendererFor<Value, SVGSVGElement>(options, (svg, { width, height }, prepare) => {
        if (!width || !height) {
            svg.replaceChildren();
            return;
        }
        const { colors, geometry, fills, routes, measure } = prepare();
        const { add, layer } = createSvgLayer(svg.ownerDocument);
        const { texts, holes } = measure(measureFor(svg.ownerDocument));
        add("rect", { width, height, fill: colors.background });
        if (geometry) {
            const { cells, side, border, halo, core } = geometry;
            for (const [i, { left, top }] of cells.entries()) {
                add("rect", { "data-cell": i, x: left, y: top, width: side, height: side, fill: fills[i]! });
                if (border > 0) add("rect", {
                    x: left + border / 2, y: top + border / 2, width: side - border, height: side - border,
                    fill: "none", stroke: colors.border, "stroke-width": border, "stroke-linejoin": "round"
                });
            }
            if (routes.length) {
                const id = clipId(svg);
                const clip = add("clipPath", { id });
                const cutouts = holes.map(h => `M${h.left} ${h.top}h${h.width}v${h.height}h-${h.width}Z`);
                add("path", { d: `M0 0H${width}V${height}H0Z` + cutouts.join(""), "clip-rule": "evenodd" }, clip);
                const paths = add("g", { "clip-path": `url(#${id})`, fill: "none",
                    "stroke-linecap": "round", "stroke-linejoin": "round" });
                for (const { points, alpha } of routes) {
                    const d = points.map(({ x, y }, i) => `${i ? "L" : "M"}${x} ${y}`).join("");
                    if (halo > 0) add("path", { d, stroke: colors.background, "stroke-width": halo, opacity: alpha }, paths);
                    if (core > 0) add("path", { d, stroke: colors.path, "stroke-width": core, opacity: alpha }, paths);
                }
            }
        }
        const labels = add("g", { "text-anchor": "middle", "dominant-baseline": "alphabetic",
            "font-family": "sans-serif", "font-kerning": "none", direction: "ltr" });
        for (const { text, x, y, font, color } of texts) {
            add("text", { x, y, "font-size": font, fill: color }, labels).textContent = text;
        }
        replaceFrame(svg, layer, width, height);
    });
}
