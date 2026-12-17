import { createPainter, type Painter, type ShapePaint } from "../drawing/index.js";

export interface CanvasContextAlias {
    /** @deprecated Use painter.raw instead. */
    readonly ctx: CanvasRenderingContext2D;
}

function canvasPainter(ctx: CanvasRenderingContext2D, assertActive: () => void): Painter<CanvasRenderingContext2D> {
    function paint(style: ShapePaint, trace: () => void) {
        ctx.save();
        try {
            ctx.beginPath();
            trace();
            if (style.fill !== undefined || style.stroke === undefined) {
                ctx.fillStyle = style.fill ?? "#000";
                ctx.fill();
            }
            if (style.stroke !== undefined) {
                ctx.strokeStyle = style.stroke;
                ctx.lineWidth = style.lineWidth ?? 1;
                ctx.setLineDash([...(style.dash ?? [])]);
                ctx.lineDashOffset = 0;
                ctx.stroke();
            }
        } finally { ctx.restore(); }
    }
    return createPainter(ctx, assertActive, {
        circle(o) { paint(o, () => ctx.arc(o.x, o.y, o.radius, 0, Math.PI * 2)); },
        rect(o) { paint(o, () => ctx.rect(o.x, o.y, o.width, o.height)); },
        line(o) {
            paint({ ...o, stroke: o.stroke ?? "#000" }, () => {
                ctx.moveTo(o.x1, o.y1);
                ctx.lineTo(o.x2, o.y2);
            });
        },
        path(o) {
            paint(o, () => {
                for (const cmd of o.commands) {
                    switch (cmd[0]) {
                        case "M": ctx.moveTo(cmd[1], cmd[2]); break;
                        case "L": ctx.lineTo(cmd[1], cmd[2]); break;
                        case "Q": ctx.quadraticCurveTo(cmd[1], cmd[2], cmd[3], cmd[4]); break;
                        case "C": ctx.bezierCurveTo(cmd[1], cmd[2], cmd[3], cmd[4], cmd[5], cmd[6]); break;
                        case "Z": ctx.closePath(); break;
                    }
                }
            });
        },
        polygon(o) {
            paint(o, () => {
                const [start, ...rest] = o.points;
                ctx.moveTo(start!.x, start!.y);
                for (const p of rest) ctx.lineTo(p.x, p.y);
                ctx.closePath();
            });
        },
        text(o) {
            ctx.save();
            try {
                ctx.font = o.font ?? "12px sans-serif";
                ctx.textAlign = o.align ?? "center";
                ctx.textBaseline = "alphabetic";
                ctx.fillStyle = o.fill ?? "#000";
                ctx.fillText(o.text, o.x, o.y);
            } finally { ctx.restore(); }
        }
    });
}

/** Isolate temporary Canvas state and scope the drawing helpers to this call. */
export function withDrawCallback(ctx: CanvasRenderingContext2D, callback: (assertActive: () => void, painter: Painter<CanvasRenderingContext2D>) => void): void {
    ctx.save();
    let active = true;
    let failed = false, primary: unknown;
    try {
        ctx.beginPath();
        const assertActive = () => {
            if (!active) throw new Error("Canvas drawing helpers can only be used during their callback");
        };
        callback(assertActive, canvasPainter(ctx, assertActive));
    } catch (error) {
        failed = true;
        primary = error;
    }
    active = false;
    try { ctx.restore(); } catch (error) { if (!failed) throw error; }
    if (failed) throw primary;
}
