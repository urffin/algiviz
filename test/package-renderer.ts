import {
    createRendererSwitch, hitTestNode, hitTestEdge, type Renderer, type RendererSwitchOptions,
    type CanvasRenderer, type SvgRenderer, type RenderSize, type Backend,
    type NodeGeometryFrame, type NodeGeometry
} from '@grundyjs/algiviz/renderer';
import type { ArrayFrame } from '@grundyjs/algiviz/array';
import type { GridFrame } from '@grundyjs/algiviz/grid';
import type { TreeFrame, TreeNodeView, TreeNodeGeometry } from '@grundyjs/algiviz/tree';
import type { ListFrame } from '@grundyjs/algiviz/list';
import type { GraphFrame, GraphNodeView, GraphNodeGeometry, GraphEdgeGeometry, GraphEdgeGeometryFrame } from '@grundyjs/algiviz/graph';
import { createArrayRenderer as canvasArray, createSortRenderer } from '@grundyjs/algiviz/canvas';
import { createArrayRenderer as svgArray } from '@grundyjs/algiviz/svg';
import { createGridRenderer as canvasGrid } from '@grundyjs/algiviz/canvas/grid';
import { createGridRenderer as svgGrid } from '@grundyjs/algiviz/svg/grid';
import { createTreeRenderer as canvasTree, type TreeRenderOptions, type TreeNodeDrawer,
    type TreeNodeDrawContext, type TreeRendererOptions } from '@grundyjs/algiviz/canvas/tree';
import { createTreeRenderer as svgTree } from '@grundyjs/algiviz/svg/tree';
import { createListRenderer as canvasList } from '@grundyjs/algiviz/canvas/list';
import { createListRenderer as svgList } from '@grundyjs/algiviz/svg/list';
import { createGraphRenderer as canvasGraph, type GraphEdgeDrawer, type GraphEdgeDrawContext,
    type GraphRendererOptions } from '@grundyjs/algiviz/canvas/graph';
import { createGraphRenderer as svgGraph } from '@grundyjs/algiviz/svg/graph';

export function checkNativeTargets(config: RendererSwitchOptions<number>) {
    const canvas: HTMLCanvasElement = config.canvas.element;
    const svg: SVGSVGElement = config.svg.element;
    const bitmap: CanvasRenderer<number> = { render(ctx) {
        ctx.fillRect(0, 0, 1, 1);
        // @ts-expect-error The native context is not an SVG element.
        ctx.setAttribute('width', '1');
    } };
    const vector: SvgRenderer<number> = { render(root) {
        root.setAttribute('viewBox', '0 0 1 1');
        // @ts-expect-error The SVG root is not a Canvas context.
        root.fillRect(0, 0, 1, 1);
    } };
    bitmap.render(canvas.getContext('2d')!, 0, { width: 1, height: 1 });
    vector.render(svg, 0, { width: 1, height: 1 });
}

export function checkTreeGeometry(ctx: CanvasRenderingContext2D, svg: SVGSVGElement, frame: TreeFrame<number>) {
    function inspect(snapshot: NodeGeometryFrame<TreeNodeView<number>>) {
        const node: TreeNodeGeometry<number> = snapshot.nodes[0]!;
        const shared: NodeGeometry<TreeNodeView<number>> = node;
        shared.view.node.data?.toFixed();
        const hit: TreeNodeGeometry<number> | undefined = hitTestNode(snapshot, node.center);
        hit?.view.node.data?.toFixed();
        // @ts-expect-error A point can miss the tree.
        const required: TreeNodeGeometry<number> = hitTestNode(snapshot, node.center);
        // @ts-expect-error Snapshot coordinates are read-only.
        node.center.x = 0;
        // @ts-expect-error The node order cannot be changed.
        snapshot.nodes.reverse();
    }
    const options = { theme: 'dark', onNodeGeometry: inspect } as const;
    const bitmap = canvasTree(options), vector = svgTree(options);
    const size = { width: 320, height: 240 };
    bitmap.render(ctx, frame, size);
    vector.render(svg, frame, size);
    // @ts-expect-error A geometry callback alone constrains the node payload.
    bitmap.render(ctx, null as unknown as TreeFrame<string>, size);
    // @ts-expect-error SVG observes the same node payload.
    vector.render(svg, null as unknown as TreeFrame<string>, size);
    canvasTree<number>({ theme: 'dark', onNodeGeometry({ nodes }) { nodes[0]?.view.node.data?.toFixed(); } });
}

export function checkGraphGeometry(ctx: CanvasRenderingContext2D, svg: SVGSVGElement, frame: GraphFrame<number, string>) {
    function inspect(snapshot: NodeGeometryFrame<GraphNodeView<number>>) {
        const node: GraphNodeGeometry<number> = snapshot.nodes[0]!;
        const shared: NodeGeometry<GraphNodeView<number>> = node;
        shared.view.node.data?.toFixed();
        const hit: GraphNodeGeometry<number> | undefined = hitTestNode(snapshot, node.center);
        hit?.view.node.data?.toFixed();
        // @ts-expect-error Convert browser event coordinates to a logical point first.
        hitTestNode(snapshot, { clientX: 1, clientY: 2 });
        // @ts-expect-error A retained snapshot cannot be mutated.
        node.outerRadius = 0;
    }
    const options = { theme: 'dark', onNodeGeometry: inspect } as const;
    const bitmap = canvasGraph(options), vector = svgGraph(options);
    const size = { width: 320, height: 240 };
    bitmap.render(ctx, frame, size);
    vector.render(svg, frame, size);
    // @ts-expect-error The observer constrains node data even without a custom drawer.
    bitmap.render(ctx, null as unknown as GraphFrame<string>, size);
    // @ts-expect-error SVG observes the same node payload.
    vector.render(svg, null as unknown as GraphFrame<string>, size);
    svgGraph<string, number>({
        theme: 'light',
        onNodeGeometry({ nodes }) { nodes[0]?.view.node.data?.toFixed(); },
        drawEdge({ view }) { view.edge.data?.toUpperCase(); }
    }).render(svg, frame, size);
}

export function checkGraphEdges(ctx: CanvasRenderingContext2D, svg: SVGSVGElement, frame: GraphFrame<number, string>) {
    function inspect(snapshot: GraphEdgeGeometryFrame<string, number>) {
        const point = { x: 2, y: 5 };
        const edge: GraphEdgeGeometry<string> | undefined = hitTestEdge(snapshot, point, { tolerance: 4, arrows: false });
        edge?.view.edge.data?.toUpperCase();
        hitTestNode(snapshot, point)?.view.node.data?.toFixed();
        // @ts-expect-error All curve coordinates are immutable.
        if (edge) edge.curve[0].x = 0;
        // @ts-expect-error The hit can be absent.
        const required: GraphEdgeGeometry<string> = hitTestEdge(snapshot, point);
    }
    const options = { theme: 'dark', onEdgeGeometry: inspect } as const;
    const bitmap = canvasGraph(options), vector = svgGraph(options);
    const size = { width: 320, height: 240 };
    bitmap.render(ctx, frame, size);
    vector.render(svg, frame, size);
    // @ts-expect-error An edge observer constrains the edge payload.
    bitmap.render(ctx, null as unknown as GraphFrame<number, boolean>, size);
    // @ts-expect-error Nodes in the edge snapshot also retain their payload types.
    vector.render(svg, null as unknown as GraphFrame<string, string>, size);
}

// 1.12.1 consumers can supply a renderer double and invoke Canvas callbacks themselves.
export function checkCanvasCompatibility(ctx: CanvasRenderingContext2D, frame: ArrayFrame,
    node: TreeNodeDrawContext<number>, edge: GraphEdgeDrawContext<string>,
    drawNode: TreeNodeDrawer<number>, drawEdge: GraphEdgeDrawer<string>) {
    const mock: ReturnType<typeof canvasArray> = { render() {} };
    const sort: ReturnType<typeof createSortRenderer> = mock;
    sort.render(ctx, frame);
    const size = { width: 640, height: 320 };
    canvasArray({ theme: 'dark' }).layout(frame, size);
    createSortRenderer({ theme: 'light' }).layout(frame, size);

    const branch: TreeNodeDrawContext<number> = {
        ctx, view: node.view, center: node.center, radius: 16, outerRadius: 18, drawDefault() {}
    };
    const route: GraphEdgeDrawContext<string> = {
        ctx, view: edge.view, curve: edge.curve, arrow: edge.arrow, drawStroke() {}, drawArrow() {}
    };
    drawNode(branch);
    drawEdge(route);
    const tree: TreeRendererOptions<number> = { theme: 'light', drawNode };
    const graph: GraphRendererOptions<string> = { theme: 'dark', drawEdge };
    tree.drawNode?.(branch);
    graph.drawEdge?.(route);
    const treeRenderer = canvasTree(tree);
    const graphRenderer = canvasGraph(graph);
    canvasTree({ theme: 'dark', drawNode });
    canvasGraph({ theme: 'light', drawEdge });
    // @ts-expect-error The legacy node drawer requires numeric node data.
    treeRenderer.render(ctx, null as unknown as TreeFrame<string>, size);
    // @ts-expect-error The legacy edge drawer requires string edge data.
    graphRenderer.render(ctx, null as unknown as GraphFrame<unknown, number>, size);

    // A renderer always supplies a painter. A legacy context alone cannot invoke these callbacks.
    canvasTree<number>({ theme: 'dark', drawNode(drawing) {
        drawing.painter.raw.fill();
        drawing.ctx.fill();
        // @ts-expect-error A manual Canvas fixture lacks the painter.
        const incomplete: typeof drawing = branch;
    } });
    canvasGraph<string>({ theme: 'light', drawEdge(drawing) {
        drawing.painter.raw.stroke();
        drawing.ctx.stroke();
        // @ts-expect-error A manual Canvas fixture lacks the painter.
        const incomplete: typeof drawing = route;
    } });
}

export function checkSwitch(canvas: HTMLCanvasElement, svg: SVGSVGElement, frame: ArrayFrame,
    grid: GridFrame<string>, tree: TreeFrame<number>) {
    const theme = { theme: 'dark' } as const;
    const size: RenderSize = { width: 720, height: 360 };
    const array = createRendererSwitch({
        canvas: { element: canvas, renderer: canvasArray(theme) },
        svg: { element: svg, renderer: svgArray(theme) },
        size
    });
    const name: Backend = array.backend;
    array.render(frame);
    array.setBackend(name);
    // @ts-expect-error Array cannot render Grid frames.
    array.render(grid);
    // @ts-expect-error No per-frame options for Array.
    array.render(frame, { doubleOutlineNodeIds: [] });
    // @ts-expect-error The backend must name a supported surface.
    array.setBackend('webgl');
    const maze = createRendererSwitch({
        canvas: { element: canvas, renderer: canvasGrid<string>(theme) },
        svg: { element: svg, renderer: svgGrid<string>(theme) },
        size(width, { current }) { return { width, height: width * current.grid.rows / current.grid.columns }; }
    });
    maze.render(grid);
    const branches = createRendererSwitch({
        canvas: { element: canvas, renderer: canvasTree(theme) },
        svg: { element: svg, renderer: svgTree(theme) },
        initial: 'svg', size
    });
    branches.render(tree, { doubleOutlineNodeIds: ['a'] });
    // @ts-expect-error Tree node IDs are strings.
    branches.render(tree, { doubleOutlineNodeIds: [1] });
    // @ts-expect-error Canvas and SVG targets are distinct.
    const wrong: Renderer<SVGSVGElement, ArrayFrame> = canvasArray(theme);
    const graphs: [CanvasRenderer<GraphFrame>, SvgRenderer<GraphFrame>] = [canvasGraph(theme), svgGraph(theme)];
    const lists: [CanvasRenderer<ListFrame>, SvgRenderer<ListFrame>] = [canvasList(theme), svgList(theme)];
    const trees: [CanvasRenderer<TreeFrame<number>, TreeRenderOptions>, SvgRenderer<TreeFrame<number>, TreeRenderOptions>] =
        [canvasTree<number>(theme), svgTree<number>(theme)];
    array.redraw();
    array.dispose();
    return { graphs, lists, trees, wrong };
}
