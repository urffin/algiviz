import type { GridFrame } from "../grid/types.js";
import { dimension } from "../grid/layout.js";
import { createGridRendererFor, type GridRendererOptions, type GridRenderSize } from "../grid/render.js";
export type { GridPalette, GridCellPresentation, GridRendererOptions, GridRenderSize } from "../grid/render.js";

export interface GridRenderer<Value = unknown> {
    render<Event>(context: CanvasRenderingContext2D, frame: GridFrame<Value, Event>, size: GridRenderSize): void;
}

/** Restore every acquired save, preserving even falsy primary exceptions. */
function saved(ctx: CanvasRenderingContext2D, run: () => void): void {
    ctx.save();
    let failed = false, primary: unknown;
    try { run(); } catch (error) { failed = true; primary = error; }
    try { ctx.restore(); } catch (error) { if (!failed) { failed = true; primary = error; } }
    if (failed) throw primary;
}
function setup(ctx: CanvasRenderingContext2D, sx: number, sy: number): void {
    ctx.setTransform(sx, 0, 0, sy, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over"; ctx.filter = "none";
    ctx.shadowColor = "rgba(0, 0, 0, 0)"; ctx.shadowBlur = 0; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0;
    ctx.setLineDash([]); ctx.lineDashOffset = 0; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.miterLimit = 10;
    ctx.textAlign = "center"; ctx.textBaseline = "alphabetic"; ctx.direction = "ltr"; ctx.font = "12px sans-serif";
    if ("fontKerning" in ctx) ctx.fontKerning = "none";
    if ("fontStretch" in ctx) ctx.fontStretch = "normal";
    if ("fontVariantCaps" in ctx) ctx.fontVariantCaps = "normal";
    if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
    if ("wordSpacing" in ctx) ctx.wordSpacing = "0px";
    if ("textRendering" in ctx) ctx.textRendering = "auto";
}
export function createGridRenderer<Value = unknown>(options: GridRendererOptions<Value>): GridRenderer<Value> {
    return createGridRendererFor<Value, CanvasRenderingContext2D>(options, (ctx, { width, height }, prepare) => {
        const canvas = ctx.canvas, bitmapWidth = dimension(canvas.width), bitmapHeight = dimension(canvas.height);
        if (width === 0 || height === 0 || bitmapWidth === 0 || bitmapHeight === 0) return;
        const sx = bitmapWidth / width, sy = bitmapHeight / height;
        if (![sx, sy].every(n => Number.isFinite(n) && n > 0)) throw new RangeError("Grid bitmap transform is not representable");
        const { colors, geometry, fills, routes, measure } = prepare();
        saved(ctx, () => {
            setup(ctx, sx, sy);
            const { texts, holes } = measure((value, font) => {
                ctx.font = `${font}px sans-serif`;
                return ctx.measureText(value);
            });
            ctx.clearRect(0, 0, width, height); ctx.fillStyle = colors.background; ctx.fillRect(0, 0, width, height);
            if (geometry) for (const [i, cell] of geometry.cells.entries()) {
                ctx.fillStyle = fills[i]!; ctx.fillRect(cell.left, cell.top, geometry.side, geometry.side);
                if (geometry.border > 0) {
                    const half = geometry.border / 2; ctx.strokeStyle = colors.border; ctx.lineWidth = geometry.border;
                    ctx.strokeRect(cell.left + half, cell.top + half, geometry.side - geometry.border, geometry.side - geometry.border);
                }
            }
            if (geometry && routes.length) saved(ctx, () => {
                ctx.beginPath(); ctx.rect(0, 0, width, height);
                for (const hole of holes) ctx.rect(hole.left, hole.top, hole.width, hole.height);
                ctx.clip("evenodd");
                for (const route of routes) {
                    ctx.globalAlpha = route.alpha; ctx.beginPath(); ctx.moveTo(route.points[0]!.x, route.points[0]!.y);
                    for (let i = 1; i < route.points.length; i++) ctx.lineTo(route.points[i]!.x, route.points[i]!.y);
                    if (geometry.halo > 0) { ctx.lineWidth = geometry.halo; ctx.strokeStyle = colors.background; ctx.stroke(); }
                    if (geometry.core > 0) { ctx.lineWidth = geometry.core; ctx.strokeStyle = colors.path; ctx.stroke(); }
                }
            });
            ctx.globalAlpha = 1;
            for (const item of texts) {
                ctx.font = `${item.font}px sans-serif`;
                ctx.fillStyle = item.color;
                ctx.fillText(item.text, item.x, item.y);
            }
        });
    });
}
