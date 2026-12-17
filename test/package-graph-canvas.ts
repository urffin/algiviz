import { createGraphRenderer as createSvgGraph } from '@grundyjs/algiviz/svg/graph';
import type { GraphNodeDrawer, GraphEdgeDrawer, GraphRendererOptions as SharedOptions } from '@grundyjs/algiviz/graph';
import { createGraphRenderer, type GraphRenderer, type GraphPalette, type GraphRendererOptions, type GraphRenderSize } from '@grundyjs/algiviz/canvas/graph';
import { createGraphTrace, type GraphFrame, type GraphSnapshot, type GraphEvent } from '@grundyjs/algiviz/graph';
import { createCanvasViewport } from '@grundyjs/algiviz/canvas/viewport';
import { Player } from '@grundyjs/algiviz/player';

// Import and construction have no DOM side effects. Drawing requires a Canvas 2D host.
export type PublicGraphCanvasTypes = [GraphRenderer, GraphPalette, GraphRendererOptions, GraphRenderSize];
const renderer: GraphRenderer = createGraphRenderer({ theme: 'light', colors: { result: undefined }, roleColors: { 'app:frontier': 'orange' }, nodeCaptions: 'auto' });
if (typeof renderer.render !== 'function') throw new Error('Installed graph Canvas export failed');

export function checkGraphCanvasTypes(host: HTMLElement, canvas: HTMLCanvasElement) {
    let player: Player<GraphSnapshot<{ score: number }>, GraphEvent>;
    const viewport = createCanvasViewport(canvas, { onResize() { if (player?.frame) draw(player.frame); } });
    function* source() {
        const trace = createGraphTrace({ nodes: [{ id: 'A', data: { score: 1 } }], edges: [] });
        yield trace.start(); yield trace.done({ result: { nodeIds: ['A'] } });
    }
    function draw(frame: GraphFrame<{ score: number }>) {
        const size = viewport.resize(width => width * .6);
        if (size) renderer.render(viewport.context, frame, size);
    }
    player = new Player(host, { stepSource: source, isTerminal: step => step.event.type === 'done', render: draw, rewindCapacity: 4 });
    player.previous(); player.restart(); player.dispose(); viewport.dispose();
    const stateOnly: GraphFrame<number, unknown, undefined> = {
        previous: createGraphTrace({ nodes: [{ id: 'A', data: 1 }], edges: [] }).state,
        current: createGraphTrace({ nodes: [{ id: 'A', data: 2 }], edges: [] }).state,
        progress: 1, stepIndex: 0, event: undefined
    };
    renderer.render(viewport.context, stateOnly, { width: 640, height: 400 });
    const styled = createGraphRenderer<{ kind: 'failure' | 'transition' }>({
        theme: 'light',
        nodeRadius: 19,
        edgeBend: view => view.edge.data?.kind === 'failure' ? 24 : undefined,
        drawEdge({ view, drawStroke, drawArrow }) {
            drawStroke(view.edge.data?.kind === 'failure' ? { dash: [5, 4] } : undefined);
            drawArrow();
        }
    });
    const graph = createGraphTrace<number, { kind: 'failure' | 'transition' }>({ nodes: [{ id: 'A', data: 1 }],
        edges: [{ id: 'loop', from: 'A', to: 'A', directed: true, data: { kind: 'failure' } }] }).state;
    styled.render(viewport.context, { ...stateOnly, previous: graph, current: graph }, { width: 640, height: 400 });
    // @ts-expect-error A typed callback requires matching edge data.
    styled.render(viewport.context, stateOnly, { width: 640, height: 400 });
    // @ts-expect-error A renderer with a typed callback cannot accept every graph.
    const untyped: GraphRenderer = styled;
    const bent = createGraphRenderer<{ strength: number }>({
        theme: 'light', edgeBend: view => view.edge.data?.strength,
    });
    // @ts-expect-error edgeBend alone also constrains the edge data.
    bent.render(viewport.context, stateOnly, { width: 640, height: 400 });
    createGraphRenderer({ theme: 'dark', nodeCaptions: 'hidden' });
    const topologyOptions: GraphRendererOptions = { theme: 'dark', topologyTransitions: true };
    const topology: GraphRenderer = createGraphRenderer(topologyOptions);
    createGraphRenderer({ theme: 'light', topologyTransitions: undefined });
    createGraphRenderer({ theme: 'light', topologyTransitions: false });
    createGraphRenderer({ theme: 'light', edgeLabels: { placement: 'auto', preferredSide: 'right' } });
    createGraphRenderer({ theme: 'light', edgeLabels: { placement: 'auto', fallback: 'callout' } });
    // @ts-expect-error The fallback mode must be callout.
    createGraphRenderer({ theme: 'light', edgeLabels: { placement: 'auto', fallback: 'force' } });
    createGraphRenderer({ theme: 'light', edgeLabels: { placement: 'auto', preferredSide: undefined } });
    // @ts-expect-error The current placement is selected by omitting the option.
    createGraphRenderer({ theme: 'light', edgeLabels: { placement: 'legacy' } });
    // @ts-expect-error Side is relative to the directed edge.
    createGraphRenderer({ theme: 'light', edgeLabels: { placement: 'auto', preferredSide: 'top' } });
    topology.render(viewport.context, stateOnly, { width: 640, height: 400 });
    // @ts-expect-error The opt-in is a readonly boolean field.
    topologyOptions.topologyTransitions = false;
    // @ts-expect-error No coercion from strings.
    createGraphRenderer({ theme: 'dark', topologyTransitions: 'true' });
    // @ts-expect-error Null does not mean omitted.
    createGraphRenderer({ theme: 'dark', topologyTransitions: null });
    // @ts-expect-error No force-visible caption mode.
    createGraphRenderer({ theme: 'dark', nodeCaptions: 'always' });
    // @ts-expect-error Caption placement is not a mutable callback.
    createGraphRenderer({ theme: 'dark', nodeCaptions: () => [] });
    // @ts-expect-error Theme is required.
    createGraphRenderer({});
    // @ts-expect-error Only light/dark themes.
    createGraphRenderer({ theme: 'sepia' });
    // @ts-expect-error Role overrides are string colors.
    createGraphRenderer({ theme: 'dark', roleColors: { active: 1 } });
    // @ts-expect-error Explicit logical dimensions are required.
    renderer.render(viewport.context, stateOnly);
    // @ts-expect-error Dimensions are numeric.
    renderer.render(viewport.context, stateOnly, { width: '640', height: 400 });
    // @ts-expect-error No hidden scheduler or renderer disposal.
    renderer.dispose();
    // @ts-expect-error Renderer options do not select an algorithm/layout solver.
    createGraphRenderer({ theme: 'dark', physics: true });
}

export function checkPortableCallbacks(ctx: CanvasRenderingContext2D, svg: SVGSVGElement,
    frame: GraphFrame<number, string>, wrongNode: GraphFrame<boolean, string>, wrongEdge: GraphFrame<number, boolean>) {
    const drawNode: GraphNodeDrawer<number> = ({ view, drawDefault, drawRing }) => {
        drawDefault();
        if (view.node.data === 1) drawRing({ color: "red", inset: 2 });
    };
    const drawEdge: GraphEdgeDrawer<string> = ({ view, drawStroke, drawArrow }) => {
        drawStroke(view.edge.data === "failure" ? { dash: [4, 3] } : undefined);
        drawArrow();
    };
    const settings: SharedOptions<string, number> = { theme: "dark", drawNode, drawEdge };
    const canvasGraph = createGraphRenderer(settings), svgGraph = createSvgGraph(settings);
    const size = { width: 640, height: 400 };
    canvasGraph.render(ctx, frame, size);
    svgGraph.render(svg, frame, size);
    // @ts-expect-error Node types are inferred even with portable callbacks.
    canvasGraph.render(ctx, wrongNode, size);
    // @ts-expect-error Edge types are inferred too.
    svgGraph.render(svg, wrongEdge, size);
    // @ts-expect-error SVG rendering needs an SVG root.
    svgGraph.render(ctx, frame, size);
    // @ts-expect-error Node-only configuration also constrains the data.
    createSvgGraph({ theme: "dark", drawNode }).render(svg, wrongNode, size);
    createGraphRenderer({ theme: "dark", drawNode({ painter }) { painter.raw.fill(); }, drawEdge({ ctx, painter }) { ctx.stroke(); painter.raw.stroke(); } });
    createSvgGraph({ theme: "dark", drawNode({ painter }) { painter.raw.append(); }, drawEdge({ painter }) { painter.raw.append(); } });
    // @ts-expect-error A Canvas context is not an SVG group.
    createGraphRenderer({ theme: "dark", drawNode({ painter }) { painter.raw.append(); } });
    // @ts-expect-error SVG groups do not have a Canvas stroke method.
    createSvgGraph({ theme: "dark", drawEdge({ painter }) { painter.raw.stroke(); } });
    // @ts-expect-error Canvas-specific code cannot be passed to SVG.
    createSvgGraph({ theme: "dark", drawEdge({ ctx }) { ctx.stroke(); } });
}
