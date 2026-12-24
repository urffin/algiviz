import type { ArrayFrame } from "../array/timeline.js";
import {
    checkProgress, createArrayLayout, dimensions, type ArrayRendererOptions, type ArrayRenderSize
} from "../array/layout.js";

export { arrayScene } from "../array/layout.js";
export type {
    ArrayObjects, ArrayPalette, ArrayPaletteOverrides, ArrayRendererOptions, ArrayRenderSize,
    ArrayLayout, ArrayBarLayout, ArrayLabelLayout
} from "../array/layout.js";

export { createArrayRenderer as createSortRenderer };

interface CanvasArrayRenderer {
    readonly layout?: ReturnType<typeof createArrayLayout>["layout"];
    /** Omit size for bitmap coordinates, or supply a logical width and height. */
    render(ctx: CanvasRenderingContext2D, frame: ArrayFrame, size?: ArrayRenderSize): void;
}

/** The caller owns bitmap sizing and must provide an unclipped context. */
export function createArrayRenderer(options: ArrayRendererOptions): Readonly<Required<CanvasArrayRenderer>>;
// ReturnType reads the last overload. In 1.12.1 a render-only implementation was sufficient.
export function createArrayRenderer(options: ArrayRendererOptions): Readonly<CanvasArrayRenderer>;
export function createArrayRenderer(options: ArrayRendererOptions) {
    const { layout, arrange } = createArrayLayout(options);
    return Object.freeze({
        layout,
        render(ctx: CanvasRenderingContext2D, frame: ArrayFrame, size: ArrayRenderSize | undefined = undefined): void {
            const { width: bitmapWidth, height: bitmapHeight } = ctx.canvas;
            if (bitmapWidth <= 0 || bitmapHeight <= 0) return;
            const area = size === undefined ? { width: bitmapWidth, height: bitmapHeight } : dimensions(size);
            if (!area.width || !area.height) return;
            const sx = bitmapWidth / area.width, sy = bitmapHeight / area.height;
            if (!Number.isFinite(sx) || !Number.isFinite(sy) || sx <= 0 || sy <= 0)
                throw new RangeError("Array bitmap transform is not representable");
            checkProgress(frame.progress);
            ctx.save();
            try {
                const view = arrange(frame, area);
                const { title, empty, stats } = view;
                ctx.setTransform(sx, 0, 0, sy, 0, 0);
                ctx.globalAlpha = 1;
                ctx.globalCompositeOperation = "source-over";
                ctx.filter = "none";
                ctx.shadowColor = "rgba(0, 0, 0, 0)";
                ctx.shadowBlur = 0;
                ctx.shadowOffsetX = 0;
                ctx.shadowOffsetY = 0;
                ctx.fillStyle = view.background;
                ctx.fillRect(0, 0, view.width, view.height);
                ctx.font = `${title.fontSize}px sans-serif`;
                ctx.textAlign = "left";
                ctx.textBaseline = "middle";
                ctx.fillStyle = view.textColor;
                ctx.fillText(title.text, title.x, title.y);
                if (empty) ctx.fillText(empty.text, empty.x, empty.y);
                for (const bar of view.bars) {
                    ctx.fillStyle = bar.fill;
                    ctx.fillRect(bar.x, bar.y, bar.width, bar.height);
                    const { label, index } = bar;
                    if (!index) continue;
                    ctx.fillStyle = view.textColor;
                    ctx.font = `${index.fontSize}px sans-serif`;
                    ctx.textAlign = "center";
                    if (label) ctx.fillText(label.text, label.x, label.y, label.maxWidth);
                    ctx.fillText(index.text, index.x, index.y);
                }
                ctx.textAlign = "left";
                ctx.font = `${stats.fontSize}px sans-serif`;
                ctx.fillStyle = view.textColor;
                ctx.fillText(stats.text, stats.x, stats.y, stats.maxWidth);
            } finally {
                ctx.restore();
            }
        }
    });
}
