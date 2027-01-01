/** Logical coordinates shared by the target-specific renderers. */
export interface RenderSize {
    readonly width: number;
    readonly height: number;
}

/** One visible node in logical drawing coordinates, after interpolation. */
export interface NodeGeometry<View> {
    readonly id: string;
    readonly view: View;
    readonly center: Readonly<{ x: number; y: number }>;
    readonly radius: number;
    readonly outerRadius: number;
    readonly presence: number;
}

/** A retained snapshot in painting order. Application data stays by reference. */
export interface NodeGeometryFrame<View> {
    readonly size: RenderSize;
    readonly nodes: readonly NodeGeometry<View>[];
}

type Point = Readonly<{ x: number; y: number }>;

/** One painted route. A rerouted edge may have two visible routes with the same id. */
export interface EdgeGeometry<View> {
    readonly id: string;
    readonly view: View;
    readonly curve: readonly [Point, Point, Point, Point];
    /** Empty when no stock arrowhead was drawn. */
    readonly arrow: readonly Point[];
    /** Zero for an arrowhead drawn without its stroke. */
    readonly lineWidth: number;
    readonly presence: number;
}

/** Visible routes in paint order, with the nodes and label backgrounds above them. */
export interface EdgeGeometryFrame<View, NodeView = unknown> extends NodeGeometryFrame<NodeView> {
    readonly edges: readonly EdgeGeometry<View>[];
    readonly badges: readonly Readonly<{ left: number; top: number; right: number; bottom: number }>[];
}

export interface EdgeHitTestOptions {
    /** Extra distance from the stroke in logical pixels. Defaults to zero. */
    readonly tolerance?: number | undefined;
    /** Include the filled arrowhead. Defaults to true. */
    readonly arrows?: boolean | undefined;
}

/** One complete frame. Concrete renderers may also expose layout or overloads. */
export interface Renderer<Target, F, Options = never> {
    readonly render: (target: Target, frame: F, size: RenderSize, options?: Options) => void;
}
