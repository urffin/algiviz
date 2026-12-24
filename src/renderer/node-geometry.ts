import type { NodeGeometry, NodeGeometryFrame, RenderSize } from "./types.js";

interface NodePlan<View> {
    readonly radius: number;
    readonly nodes: readonly {
        readonly view: View;
        readonly point: NodeGeometry<View>["center"];
        readonly presence: number;
        readonly paintRadius?: number;
    }[];
}

/** Project the completed drawing plan without retaining routes, labels or the target. */
export function nodeSnapshot<View extends { readonly node: { readonly id: string } }>(
    size: RenderSize, geometry?: NodePlan<View>
): NodeGeometryFrame<View> {
    const nodes: NodeGeometry<View>[] = [];
    if (geometry) {
        for (const { view, point, paintRadius, presence } of geometry.nodes) {
            if (presence <= 0) continue;
            nodes.push(Object.freeze({
                id: view.node.id, view, center: Object.freeze(point),
                radius: geometry.radius, outerRadius: paintRadius ?? geometry.radius, presence
            }));
        }
    }
    return Object.freeze({ size: Object.freeze(size), nodes: Object.freeze(nodes) });
}
