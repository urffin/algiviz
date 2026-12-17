/** Portable primitives in absolute logical pixels, valid during one callback. */
type Point = Readonly<{ x: number; y: number }>;
export type PathCommand =
    | readonly ["M" | "L", number, number]
    | readonly ["Q", number, number, number, number]
    | readonly ["C", number, number, number, number, number, number]
    | readonly ["Z"];

interface Stroke {
    readonly stroke?: string | undefined;
    readonly lineWidth?: number | undefined;
    readonly dash?: readonly number[] | undefined;
}
interface Paint extends Stroke {
    readonly fill?: string | undefined;
}
interface Shapes {
    circle: Paint & Point & { readonly radius: number };
    rect: Paint & Point & { readonly width: number; readonly height: number };
    line: Stroke & { readonly x1: number; readonly y1: number; readonly x2: number; readonly y2: number };
    path: Paint & { readonly commands: readonly PathCommand[] };
    polygon: Paint & { readonly points: readonly Point[] };
    text: Point & {
        readonly text: string;
        readonly fill?: string | undefined;
        readonly font?: string | undefined;
        readonly align?: "left" | "center" | "right" | undefined;
    };
}
type Methods = { readonly [K in keyof Shapes]: (options: Shapes[K]) => void };

export type Painter<Raw = unknown> = Methods & {
    /** Renderer-specific target. Access only during this callback. */
    readonly raw: Raw;
};

export interface NodeDrawing<View, Raw = unknown> {
    readonly painter: Painter<Raw>;
    readonly view: View;
    readonly center: Point;
    readonly radius: number;
    readonly drawDefault: () => void;
}
export interface EdgeDrawing<View, Raw = unknown> {
    readonly painter: Painter<Raw>;
    readonly view: View;
    readonly curve: readonly [Point, Point, Point, Point];
    readonly drawStroke: (options?: { readonly dash?: readonly number[] | undefined }) => void;
}

function finite(...values: number[]) {
    for (const n of values) {
        if (typeof n !== "number") throw new TypeError("Drawing coordinates must be numbers");
        if (!Number.isFinite(n)) throw new RangeError("Drawing coordinates must be finite");
    }
}
function nonnegative(...values: number[]) {
    finite(...values);
    if (values.some(n => n < 0)) throw new RangeError("Drawing dimensions must be nonnegative");
}
function style(value: string | undefined) {
    if (value !== undefined && (typeof value !== "string" || !value.trim())) throw new TypeError("Expected a nonempty drawing style");
}
function paint(options: Paint) {
    style(options.fill);
    style(options.stroke);
    if (options.lineWidth !== undefined) {
        finite(options.lineWidth);
        if (options.lineWidth <= 0) throw new RangeError("Drawing lineWidth must be positive");
    }
    if (options.dash !== undefined) {
        if (!Array.isArray(options.dash)) throw new TypeError("Expected a dash array");
        nonnegative(...options.dash);
    }
}
function point(p: Point) { finite(p.x, p.y); }

export function createPainter<Raw>(raw: Raw, assertActive: () => void, target: Methods): Painter<Raw> {
    const painter: Painter<Raw> = {
        get raw() {
            assertActive();
            return raw;
        },
        circle(o) {
            assertActive(); point(o); nonnegative(o.radius); paint(o);
            target.circle(o);
        },
        rect(o) {
            assertActive(); point(o); nonnegative(o.width, o.height); paint(o);
            target.rect(o);
        },
        line(o) {
            assertActive(); finite(o.x1, o.y1, o.x2, o.y2); paint(o);
            target.line(o);
        },
        path(o) {
            assertActive(); paint(o);
            if (!Array.isArray(o.commands) || o.commands[0]?.[0] !== "M") throw new TypeError("Drawing path must start with M");
            for (const command of o.commands) {
                if (!Array.isArray(command)) throw new TypeError("Expected a drawing command");
                const [op, ...args] = command;
                const count = op === "M" || op === "L" ? 2 : op === "Q" ? 4 : op === "C" ? 6 : op === "Z" ? 0 : -1;
                if (args.length !== count) throw new TypeError("Invalid drawing path command");
                finite(...args);
            }
            target.path(o);
        },
        polygon(o) {
            assertActive(); paint(o);
            if (!Array.isArray(o.points) || o.points.length < 3) throw new TypeError("A polygon needs at least three points");
            for (const p of o.points) point(p);
            target.polygon(o);
        },
        text(o) {
            assertActive(); point(o); style(o.fill); style(o.font);
            if (typeof o.text !== "string") throw new TypeError("Expected drawing text");
            if (o.align !== undefined && !["left", "center", "right"].includes(o.align)) throw new TypeError("Invalid text alignment");
            target.text(o);
        }
    };
    return Object.freeze(painter);
}

export type ShapePaint = Paint;
