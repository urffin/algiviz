import type { ListInput, ListPosition, ListFrame } from "../list/types.js";
import type { Box, Point } from "../list/geometry.js";
import { createListRendererFor, dimension, positive, type ListRendererOptions, type ListRenderSize } from "../list/render.js";
import { saved, setup } from "./list-context.js";

export type { ListPalette, ListNodePresentation, ListRendererOptions, ListRenderSize } from "../list/render.js";
export interface ListRenderer<Value = unknown> {
    layout(list: ListInput<Value>): readonly ListPosition[];
    render<Event>(context: CanvasRenderingContext2D, frame: ListFrame<Value, Event>, size: ListRenderSize): void;
}

function fill(ctx: CanvasRenderingContext2D, box: Box, color: string): void {
    ctx.fillStyle = color;
    ctx.fillRect(box.left, box.top, box.right - box.left, box.bottom - box.top);
}
function outline(ctx: CanvasRenderingContext2D, box: Box, color: string, width: number): void {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.strokeRect(box.left, box.top, box.right - box.left, box.bottom - box.top);
}
function polyline(ctx: CanvasRenderingContext2D, points: readonly Point[]): void {
    if (points.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(points[0]!.x, points[0]!.y);
    for (const point of points.slice(1)) ctx.lineTo(point.x, point.y);
    ctx.stroke();
}

export function createListRenderer<Value = unknown>(options: ListRendererOptions<Value>): ListRenderer<Value> {
    return createListRendererFor<Value, CanvasRenderingContext2D>(options, (ctx, { width, height }, colors, prepare) => {
        const canvas = ctx.canvas, bitmapWidth = dimension(canvas.width), bitmapHeight = dimension(canvas.height);
        if (width === 0 || height === 0 || bitmapWidth === 0 || bitmapHeight === 0) return;
        const sx = positive(bitmapWidth / width), sy = positive(bitmapHeight / height);
        const plan = prepare();
        saved(ctx, () => {
            setup(ctx, sx, sy);
            const labels = plan?.measure((value, font) => {
                ctx.font = `${font}px sans-serif`;
                return ctx.measureText(value);
            });
            ctx.clearRect(0, 0, width, height);
            ctx.fillStyle = colors.background;
            ctx.fillRect(0, 0, width, height);
            if (!plan || !labels) return;
            const { nodes, routes, markers, head, headColor, lineWidth } = plan;
            const { items, holes } = labels;
            ctx.beginPath();
            ctx.rect(4, 4, width - 8, height - 8);
            ctx.clip();
            if (routes.length) saved(ctx, () => {
                ctx.beginPath();
                ctx.rect(0, 0, width, height);
                for (const hole of holes) ctx.rect(hole.x, hole.y, hole.width, hole.height);
                ctx.clip("evenodd");
                for (const route of routes) {
                    if (route.lineWidth <= 0) continue;
                    ctx.globalAlpha = route.alpha;
                    ctx.strokeStyle = route.stroke;
                    ctx.lineWidth = route.lineWidth;
                    polyline(ctx, route.points);
                    polyline(ctx, route.arrow);
                }
            });
            for (const node of nodes) {
                if (node.alpha === 0) continue;
                ctx.globalAlpha = node.alpha;
                fill(ctx, { ...node.box, right: node.divider }, node.fill);
                fill(ctx, { ...node.box, left: node.divider }, node.slot);
                if (lineWidth > 0) {
                    outline(ctx, node.box, colors.border, lineWidth);
                    polyline(ctx, [{ x: node.divider, y: node.box.top }, { x: node.divider, y: node.box.bottom }]);
                }
                ctx.beginPath();
                ctx.arc(node.port.x, node.port.y, lineWidth, 0, Math.PI * 2);
                ctx.fillStyle = node.portColor;
                ctx.fill();
            }
            for (const marker of markers) {
                ctx.globalAlpha = marker.alpha;
                if (lineWidth > 0) outline(ctx, marker.box, marker.stroke, lineWidth);
            }
            ctx.globalAlpha = 1;
            fill(ctx, head, headColor);
            if (lineWidth > 0) outline(ctx, head, colors.border, lineWidth);
            for (const item of items) {
                ctx.globalAlpha = item.alpha;
                ctx.font = `${item.font}px sans-serif`;
                ctx.fillStyle = item.color;
                ctx.fillText(item.text, item.x, item.y);
            }
        });
    });
}
