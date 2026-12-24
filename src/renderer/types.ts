/** Logical coordinates shared by the target-specific renderers. */
export interface RenderSize {
    readonly width: number;
    readonly height: number;
}

/** One complete frame. Concrete renderers may also expose layout or overloads. */
export interface Renderer<Target, F, Options = never> {
    readonly render: (target: Target, frame: F, size: RenderSize, options?: Options) => void;
}
