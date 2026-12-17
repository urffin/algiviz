import type { ListInput, ListPosition, ListFrame } from "../list/types.js";
import type { Box, Point } from "../list/geometry.js";
import { createListRendererFor, type ListRendererOptions, type ListRenderSize } from "../list/render.js";
import { createClipId, createLabelMeasure, createSvgLayer, replaceFrame } from "./surface.js";

export type { ListPalette, ListNodePresentation, ListRendererOptions, ListRenderSize } from "../list/render.js";
export interface ListRenderer<Value = unknown> {
    layout(list: ListInput<Value>): readonly ListPosition[];
    render<Event>(svg: SVGSVGElement, frame: ListFrame<Value, Event>, size: ListRenderSize): void;
}

const frameId = createClipId("list-frame"), routesId = createClipId("list-routes");
function bounds(box: Box) {
    return { x: box.left, y: box.top, width: box.right - box.left, height: box.bottom - box.top };
}

export function createListRenderer<Value = unknown>(options: ListRendererOptions<Value>): ListRenderer<Value> {
    const measureFor = createLabelMeasure();
    return createListRendererFor<Value, SVGSVGElement>(options, (svg, { width, height }, colors, prepare) => {
        if (!width || !height) {
            svg.replaceChildren();
            return;
        }
        const plan = prepare();
        const { add, layer } = createSvgLayer(svg.ownerDocument);
        add("rect", { width, height, fill: colors.background });
        if (!plan) {
            replaceFrame(svg, layer, width, height);
            return;
        }
        const { nodes, routes, markers, head, headColor, lineWidth } = plan;
        const { items, holes } = plan.measure(measureFor(svg.ownerDocument));
        const id = frameId(svg);
        add("rect", { x: 4, y: 4, width: width - 8, height: height - 8 }, add("clipPath", { id }));
        const body = add("g", { "clip-path": `url(#${id})`, "stroke-linecap": "round", "stroke-linejoin": "round" });
        if (routes.length) {
            const routeId = routesId(svg);
            const cutouts = holes.map(h => `M${h.x} ${h.y}h${h.width}v${h.height}h-${h.width}Z`);
            add("path", { d: `M0 0H${width}V${height}H0Z` + cutouts.join(""), "clip-rule": "evenodd" },
                add("clipPath", { id: routeId }));
            const paths = add("g", { "clip-path": `url(#${routeId})`, fill: "none" }, body);
            for (const route of routes) {
                if (route.lineWidth <= 0) continue;
                for (const points of [route.points, route.arrow]) {
                    if (points.length < 2) continue;
                    const d = points.map(({ x, y }: Point, i) => `${i ? "L" : "M"}${x} ${y}`).join("");
                    add("path", { d, stroke: route.stroke, "stroke-width": route.lineWidth, opacity: route.alpha }, paths);
                }
            }
        }
        function outline(box: Box, stroke: string, opacity: number) {
            if (lineWidth > 0) add("rect", { ...bounds(box), fill: "none", stroke, "stroke-width": lineWidth, opacity }, body);
        }
        for (const { box, divider, port, alpha, fill, slot, portColor } of nodes) {
            if (!alpha) continue;
            add("rect", { ...bounds({ ...box, right: divider }), fill, opacity: alpha }, body);
            add("rect", { ...bounds({ ...box, left: divider }), fill: slot, opacity: alpha }, body);
            outline(box, colors.border, alpha);
            if (lineWidth > 0) add("path", { d: `M${divider} ${box.top}V${box.bottom}`, stroke: colors.border,
                "stroke-width": lineWidth, opacity: alpha }, body);
            add("circle", { cx: port.x, cy: port.y, r: lineWidth, fill: portColor, opacity: alpha }, body);
        }
        for (const marker of markers) outline(marker.box, marker.stroke, marker.alpha);
        add("rect", { ...bounds(head), fill: headColor }, body);
        outline(head, colors.border, 1);
        const labels = add("g", { "text-anchor": "middle", "dominant-baseline": "alphabetic",
            "font-family": "sans-serif", "font-kerning": "none", direction: "ltr", "white-space": "pre" }, body);
        for (const { text, x, y, font, color, alpha } of items) {
            add("text", { x, y, "font-size": font, fill: color, opacity: alpha }, labels).textContent = text;
        }
        replaceFrame(svg, layer, width, height);
    });
}
