import { createPainter, type Painter, type ShapePaint } from "../drawing/index.js";
import type { createSvgLayer } from "./surface.js";

type Add = ReturnType<typeof createSvgLayer>["add"];

function paint(style: ShapePaint): Record<string, string | number> {
    const attrs: Record<string, string | number> = {
        fill: style.fill ?? (style.stroke === undefined ? "#000" : "none"),
        stroke: style.stroke ?? "none",
        "stroke-width": style.lineWidth ?? 1
    };
    if (style.dash?.some(Boolean)) attrs["stroke-dasharray"] = style.dash.join(" ");
    return attrs;
}

export function svgPainter(add: Add, group: SVGGElement, assertActive: () => void): Painter<SVGGElement> {
    return createPainter(group, assertActive, {
        circle(o) {
            add("circle", { cx: o.x, cy: o.y, r: o.radius, ...paint(o) }, group);
        },
        rect(o) {
            add("rect", { x: o.x, y: o.y, width: o.width, height: o.height, ...paint(o) }, group);
        },
        line(o) {
            add("line", { x1: o.x1, y1: o.y1, x2: o.x2, y2: o.y2, ...paint({ ...o, stroke: o.stroke ?? "#000" }) }, group);
        },
        path(o) {
            add("path", { d: o.commands.map(cmd => cmd.join(" ")).join(" "), ...paint(o) }, group);
        },
        polygon(o) {
            add("polygon", { points: o.points.map(p => p.x + "," + p.y).join(" "), ...paint(o) }, group);
        },
        text(o) {
            const text = add("text", { x: o.x, y: o.y, fill: o.fill ?? "#000", "dominant-baseline": "alphabetic",
                "text-anchor": o.align === "left" ? "start" : o.align === "right" ? "end" : "middle" }, group);
            const font = o.font ?? "12px sans-serif";
            if (text.style) text.style.font = font;
            else text.setAttribute("font", font);
            text.textContent = o.text;
        }
    });
}

export function assertActive(active: boolean) {
    if (!active) throw new Error("SVG drawing helpers can only be used during their callback");
}
