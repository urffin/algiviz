import { createCanvasViewport } from "../canvas/viewport.js";
import type { NodeGeometry, NodeGeometryFrame, Renderer, RenderSize } from "./types.js";

export type { Renderer, RenderSize, NodeGeometry, NodeGeometryFrame } from "./types.js";
// Resolve native targets against the consumer's libraries without adding DOM globals.
type BrowserType<K extends string> =
    typeof globalThis extends Record<K, { readonly prototype: infer T }> ? T : never;

export type CanvasRenderer<F, Options = never> = Renderer<BrowserType<"CanvasRenderingContext2D">, F, Options>;
export type SvgRenderer<F, Options = never> = Renderer<BrowserType<"SVGSVGElement">, F, Options>;
export type Backend = "canvas" | "svg";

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

export interface RendererSwitchOptions<F, Options = never> {
    readonly canvas: { readonly element: BrowserType<"HTMLCanvasElement">; readonly renderer: CanvasRenderer<F, Options> };
    readonly svg: { readonly element: BrowserType<"SVGSVGElement">; readonly renderer: SvgRenderer<F, Options> };
    readonly initial?: Backend | undefined;
    /** A fixed logical box, or a box computed from the available CSS width and current frame. */
    readonly size: RenderSize | ((width: number, frame: F) => RenderSize);
}

export interface RendererSwitch<F, Options = never> {
    readonly backend: Backend;
    readonly render: (frame: F, options?: Options) => void;
    setBackend(backend: Backend): void;
    redraw(): void;
    dispose(): void;
}

function checkBackend(backend: Backend): void {
    if (backend !== "canvas" && backend !== "svg") throw new TypeError("Expected canvas or svg");
}

function dimensions(size: RenderSize): RenderSize {
    const { width, height } = size;
    if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0)
        throw new RangeError("Logical width and height must be positive and finite");
    return Object.freeze({ width, height });
}

/** Bind two renderers to a shared viewport. The application owns the elements and playback. */
export function createRendererSwitch<F, Options = never>(
    config: RendererSwitchOptions<F, Options>
): RendererSwitch<F, Options> {
    const { canvas: { element: canvas, renderer: bitmap }, svg: { element: svg, renderer: vector },
        initial = "canvas", size } = config;
    checkBackend(initial);
    if (typeof bitmap?.render !== "function" || typeof vector?.render !== "function")
        throw new TypeError("Expected two renderers");
    if (typeof svg?.setAttribute !== "function" || !svg.style) throw new TypeError("Expected an SVG element");
    const box = typeof size === "function" ? size : dimensions(size);
    let active = initial;
    let last: { frame: F; options: Options | undefined } | undefined;
    let disposed = false;
    const viewport = createCanvasViewport(canvas, { onResize: redraw });

    function show(backend: Backend) {
        // Keep the Canvas in flow so it remains measurable while SVG is active.
        canvas.style.visibility = backend === "canvas" ? "visible" : "hidden";
        svg.style.visibility = backend === "svg" ? "visible" : "hidden";
        canvas.setAttribute("aria-hidden", String(backend !== "canvas"));
        svg.setAttribute("aria-hidden", String(backend !== "svg"));
    }

    function assertLive() {
        if (disposed) throw new Error("Renderer switch is disposed");
    }

    function draw(backend: Backend, frame: F, options: Options | undefined) {
        let logical: RenderSize;
        const measured = viewport.resize(width => {
            logical = typeof box === "function" ? dimensions(box(width, frame)) : box;
            return width * (logical.height / logical.width);
        });
        if (!measured) return;
        if (backend === "canvas") bitmap.render(viewport.context, frame, logical!, options);
        else vector.render(svg, frame, logical!, options);
    }

    function redraw() {
        assertLive();
        if (last) draw(active, last.frame, last.options);
    }

    function dispose() {
        if (disposed) return;
        disposed = true;
        last = undefined;
        viewport.dispose();
    }

    try { show(initial); } catch (error) { dispose(); throw error; }
    return Object.freeze({
        get backend() { return active; },
        render(frame: F, options?: Options) {
            assertLive();
            draw(active, frame, options);
            last = { frame, options };
        },
        setBackend(backend: Backend) {
            assertLive();
            checkBackend(backend);
            if (active === backend) return;
            if (last) draw(backend, last.frame, last.options);
            show(backend);
            active = backend;
        },
        redraw,
        dispose
    });
}
