import {
    createRendererSwitch, type Renderer, type CanvasRenderer, type SvgRenderer, type RenderSize, type Backend
} from '@grundyjs/algiviz/renderer';
import type { ArrayFrame } from '@grundyjs/algiviz/array';
import type { GridFrame } from '@grundyjs/algiviz/grid';
import type { TreeFrame } from '@grundyjs/algiviz/tree';
import type { ListFrame } from '@grundyjs/algiviz/list';
import type { GraphFrame } from '@grundyjs/algiviz/graph';
import { createArrayRenderer as canvasArray } from '@grundyjs/algiviz/canvas';
import { createArrayRenderer as svgArray } from '@grundyjs/algiviz/svg';
import { createGridRenderer as canvasGrid } from '@grundyjs/algiviz/canvas/grid';
import { createGridRenderer as svgGrid } from '@grundyjs/algiviz/svg/grid';
import { createTreeRenderer as canvasTree, type TreeRenderOptions } from '@grundyjs/algiviz/canvas/tree';
import { createTreeRenderer as svgTree } from '@grundyjs/algiviz/svg/tree';
import { createListRenderer as canvasList } from '@grundyjs/algiviz/canvas/list';
import { createListRenderer as svgList } from '@grundyjs/algiviz/svg/list';
import { createGraphRenderer as canvasGraph } from '@grundyjs/algiviz/canvas/graph';
import { createGraphRenderer as svgGraph } from '@grundyjs/algiviz/svg/graph';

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
