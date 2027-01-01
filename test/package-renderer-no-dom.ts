import {
    hitTestNode, hitTestEdge, type Renderer, type NodeGeometry, type NodeGeometryFrame,
    type EdgeGeometryFrame, type EdgeGeometry, type EdgeHitTestOptions,
    type CanvasRenderer, type SvgRenderer, type RendererSwitchOptions
} from '@grundyjs/algiviz/renderer';

// Compiled with ES2022 alone and with ES2022 + WebWorker, without ambient packages.
type View = { prefix: string };
const render: Renderer<string[], NodeGeometryFrame<View>> = {
    render(output, frame) {
        const hit: NodeGeometry<View> | undefined = hitTestNode(frame, { x: 1, y: 2 });
        if (hit) output.push(hit.view.prefix);
    }
};
render.render([], { size: { width: 10, height: 10 }, nodes: [] }, { width: 10, height: 10 });

export function pick(frame: EdgeGeometryFrame<View>, options?: EdgeHitTestOptions) {
    const edge: EdgeGeometry<View> | undefined = hitTestEdge(frame, { x: 1, y: 2 }, options);
    return edge?.view.prefix;
}

type Unavailable<T extends never> = T;
export type MissingTargets = [
    Unavailable<Parameters<CanvasRenderer<number>['render']>[0]>,
    Unavailable<Parameters<SvgRenderer<number>['render']>[0]>,
    Unavailable<RendererSwitchOptions<number>['canvas']['element']>,
    Unavailable<RendererSwitchOptions<number>['svg']['element']>
];

// @ts-expect-error Importing /renderer must not introduce the browser DOM.
type NoDocument = Document;
