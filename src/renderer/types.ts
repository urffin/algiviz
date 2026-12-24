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

/** One complete frame. Concrete renderers may also expose layout or overloads. */
export interface Renderer<Target, F, Options = never> {
    readonly render: (target: Target, frame: F, size: RenderSize, options?: Options) => void;
}
