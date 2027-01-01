import type { EdgeGeometry, EdgeGeometryFrame, EdgeHitTestOptions, NodeGeometry, NodeGeometryFrame } from "./types.js";

/** Find the topmost visible node at a logical point, including its outer outline. */
export function hitTestNode<View>(
    frame: NodeGeometryFrame<View>, point: Readonly<{ x: number; y: number }>
): NodeGeometry<View> | undefined {
    const { x, y } = point;
    if (!Number.isFinite(x) || !Number.isFinite(y)) return undefined;
    for (let i = frame.nodes.length - 1; i >= 0; i--) {
        const node = frame.nodes[i]!;
        if (node.presence > 0 && Math.hypot(x - node.center.x, y - node.center.y) <= node.outerRadius) {
            return node;
        }
    }
    return undefined;
}

type Point = Readonly<{ x: number; y: number }>;

function segmentDistance(p: Point, a: Point, b: Point): number {
    const dx = b.x - a.x, dy = b.y - a.y;
    const length = Math.hypot(dx, dy);
    if (!length) return Math.hypot(p.x - a.x, p.y - a.y);
    const ux = dx / length, uy = dy / length;
    const along = (p.x - a.x) * ux + (p.y - a.y) * uy;
    if (along <= 0) return Math.hypot(p.x - a.x, p.y - a.y);
    if (along >= length) return Math.hypot(p.x - b.x, p.y - b.y);
    return Math.abs((p.x - a.x) * uy - (p.y - a.y) * ux);
}

function middle(a: Point, b: Point): Point {
    return { x: a.x / 2 + b.x / 2, y: a.y / 2 + b.y / 2 };
}

// A finite chord also bounds collinear reversals. The curve lies inside the
// convex hull, so we can discard whole intervals before splitting at t = 1/2.
const precision = 1e-7;
function curveDistance(p: Point, a: Point, b: Point, c: Point, d: Point, limit: number, depth = 0): number {
    if (p.x < Math.min(a.x, b.x, c.x, d.x) - limit || p.x > Math.max(a.x, b.x, c.x, d.x) + limit ||
        p.y < Math.min(a.y, b.y, c.y, d.y) - limit || p.y > Math.max(a.y, b.y, c.y, d.y) + limit) return Infinity;
    const chord = segmentDistance(p, a, d);
    const deviation = Math.max(segmentDistance(b, a, d), segmentDistance(c, a, d));
    if (chord > limit + deviation) return Infinity;
    if (deviation <= precision || depth >= 24) return chord;
    const ab = middle(a, b), bc = middle(b, c), cd = middle(c, d);
    const abc = middle(ab, bc), bcd = middle(bc, cd), m = middle(abc, bcd);
    // The midpoint is on the route and provides an upper bound before descending
    // into the first half, even when the pointer lies near the far end.
    const sample = Math.hypot(p.x - m.x, p.y - m.y);
    const left = curveDistance(p, a, ab, abc, m, Math.min(limit, sample), depth + 1);
    return Math.min(sample, left, curveDistance(p, m, bcd, cd, d, Math.min(limit, sample, left), depth + 1));
}

function side(a: Point, b: Point, p: Point): number {
    return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
}

function inArrow(p: Point, [a, b, c]: readonly Point[]): boolean {
    if (!a || !b || !c) return false;
    if (p.x < Math.min(a.x, b.x, c.x) || p.x > Math.max(a.x, b.x, c.x) ||
        p.y < Math.min(a.y, b.y, c.y) || p.y > Math.max(a.y, b.y, c.y)) return false;
    if (!side(a, b, c)) return false;
    // Interpolating a point on a sloped side can round it outside the triangle.
    // Scale the cross-product error by coordinate magnitude and triangle span.
    const scale = Math.max(Math.abs(a.x), Math.abs(a.y), Math.abs(b.x), Math.abs(b.y), Math.abs(c.x), Math.abs(c.y));
    const span = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y), Math.abs(c.x - a.x), Math.abs(c.y - a.y));
    const eps = 8 * Number.EPSILON * scale * span;
    const x = side(a, b, p), y = side(b, c, p), z = side(c, a, p);
    return (x >= -eps && y >= -eps && z >= -eps) || (x <= eps && y <= eps && z <= eps);
}

/** Pick a visible route in logical coordinates. Direct hits and ties follow paint order. */
export function hitTestEdge<View>(
    frame: EdgeGeometryFrame<View>, point: Point, options?: EdgeHitTestOptions
): EdgeGeometry<View> | undefined {
    const { tolerance = 0, arrows = true } = options ?? {};
    if (typeof tolerance !== "number" || typeof arrows !== "boolean") throw new TypeError("Invalid edge hit test options");
    if (!Number.isFinite(tolerance) || tolerance < 0) throw new RangeError("Edge tolerance must be finite and nonnegative");
    const { x, y } = point, { size, edges } = frame;
    if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || x >= size.width || y < 0 || y >= size.height) return;
    if (hitTestNode(frame, point)) return;
    for (const box of frame.badges) {
        if (x >= box.left && x <= box.right && y >= box.top && y <= box.bottom) return;
    }
    let best: EdgeGeometry<View> | undefined, nearest = tolerance;
    for (let i = edges.length - 1; i >= 0; i--) {
        const edge = edges[i]!;
        if (edge.presence <= 0) continue;
        if (arrows && inArrow(point, edge.arrow)) return edge;
        if (edge.lineWidth <= 0) continue;
        const half = edge.lineWidth / 2;
        const [a, b, c, d] = edge.curve;
        const gap = curveDistance(point, a, b, c, d, half + nearest + precision) - half;
        if (gap <= precision) return edge;
        if (best ? gap < nearest - precision : gap <= tolerance + precision) {
            nearest = gap;
            best = edge;
        }
    }
    return best;
}
