# Canvas and SVG renderers

[Русский](ru/renderers.md) · [Examples](examples.md) · [Canvas viewport](canvas-viewport.md)

Use `npm install @grundyjs/algiviz@1.15.0` for the examples. To run the repository demos, run `npm run build` in the checkout and serve its root over HTTP.

## Choose a renderer

For a fixed output, import one factory and bind its target in the Player's render callback. To let someone change the output during playback, use [one Player with two targets](#one-player-with-two-targets). Both approaches use the same frames.

Each entry below is a suffix of `@grundyjs/algiviz`. Each pair exports the same factory.

| Frame and reference | Canvas | SVG | Factory | Demo |
| --- | --- | --- | --- | --- |
| [ArrayFrame](array.md) | `/canvas` | `/svg` | `createArrayRenderer` | [Swap](../examples/array-renderers.html) |
| [GridFrame](grid-canvas-api.md) | `/canvas/grid` | `/svg/grid` | `createGridRenderer` | [Maze BFS](../examples/grid-renderers.html) |
| [ListFrame](list-canvas-api.md) | `/canvas/list` | `/svg/list` | `createListRenderer` | [Insert, remove and reverse](../examples/list-player.html) |
| [TreeFrame](tree-canvas-api.md) | `/canvas/tree` | `/svg/tree` | `createTreeRenderer` | [Insert and rotate](../examples/tree-player.html) |
| [GraphFrame](graph-api.md) | `/canvas/graph` | `/svg/graph` | `createGraphRenderer` | [Contract an edge](../examples/graph-contraction.html) |

## Renderer

`Renderer<Target, F, Options = never>` from `/renderer` draws a complete frame with `render(target, frame, size, options?)`. Pass the frame with its two snapshots, progress and event. `RenderSize` gives the logical width and height in pixels. Keep these coordinates independent of the device pixel ratio.

```ts
import type { Renderer } from '@grundyjs/algiviz/renderer';
import type { ArrayFrame } from '@grundyjs/algiviz/array';

function bindArray<Target>(renderer: Renderer<Target, ArrayFrame>, target: Target) {
    return (frame: ArrayFrame) => renderer.render(target, frame, { width: 720, height: 360 });
}
```

Pass `bindArray(canvasArray(options), ctx)` or `bindArray(svgArray(options), svg)` as the Player's `render` callback. The factory aliases are defined in the next example.

- `CanvasRenderer<F, Options>` takes a `CanvasRenderingContext2D`. For direct rendering, size the bitmap yourself or use [createCanvasViewport](canvas-viewport.md).
- `SvgRenderer<F, Options>` takes a dedicated `SVGSVGElement`. The renderer replaces its children and updates its `viewBox`. Drawing needs an SVG DOM. Without Canvas 2D text metrics, text fitting and placement can differ.
- You can import the factories and create a renderer without a DOM. The Canvas and SVG entry points use DOM declarations.

Pass the same theme, colors and presentation callbacks to both factories in a pair. Supply an explicit size for portability. Array also accepts the original two-argument Canvas call and can read the SVG size from its viewBox. Tree accepts extra options per frame.

## Using /renderer without a DOM

`Renderer`, the geometry types, `hitTestNode` and `hitTestEdge` work with
`"lib": ["ES2022"]` or `"lib": ["ES2022", "WebWorker"]`. For example, look up
a prefix in a saved frame using logical coordinates.

```ts
import { hitTestNode, type NodeGeometryFrame } from '@grundyjs/algiviz/renderer';

type View = { node: { data?: { prefix: string } | undefined } };
export function prefixAt(frame: NodeGeometryFrame<View>, x: number, y: number) {
    return hitTestNode(frame, { x, y })?.view.node.data?.prefix;
}
```

In a browser project, TypeScript resolves the native targets to
`CanvasRenderingContext2D`, `HTMLCanvasElement` and `SVGSVGElement`.
When a constructor is absent from the project's declarations, its target
type resolves to `never`. The switch still requires a browser and both surfaces.

## One Player with two targets

Keep both surfaces inside a single viewport, a direct child of the Player host. The Canvas determines the height even when SVG is selected. Keep it measurable, including while hidden by the switch.

```html
<label>Renderer
  <select id="backend"><option value="canvas">Canvas</option><option value="svg">SVG</option></select>
</label>
<div id="player">
  <div class="stage">
    <canvas role="img" aria-label="Array"></canvas>
    <svg role="img" aria-label="Array" aria-hidden="true"></svg>
  </div>
</div>
```

```css
.stage { position: relative; }
.stage canvas { display: block; width: 100%; }
.stage svg { position: absolute; inset: 0; width: 100%; height: 100%; }
```

Run this TypeScript module after the markup is mounted. Each TypeScript block in this guide is a separate module.

```ts
import { createArrayTrace, type Item } from '@grundyjs/algiviz/array';
import { createArrayRenderer as canvasArray } from '@grundyjs/algiviz/canvas';
import { createArrayRenderer as svgArray } from '@grundyjs/algiviz/svg';
import { createRendererSwitch } from '@grundyjs/algiviz/renderer';
import { Player } from '@grundyjs/algiviz/player';

function mount() {
    const host = document.querySelector<HTMLElement>('#player')!;
    const stage = host.querySelector<HTMLElement>('.stage')!;
    const select = document.querySelector<HTMLSelectElement>('#backend')!;
    const selected = () => select.value === 'svg' ? 'svg' : 'canvas';
    const options = {
        theme: 'dark' as const,
        itemLabel: (item: Item) => item.value === 5 ? 'five' : undefined
    };
    const view = createRendererSwitch({
        canvas: { element: stage.querySelector('canvas')!, renderer: canvasArray(options) },
        svg: { element: stage.querySelector('svg')!, renderer: svgArray(options) },
        initial: selected(),
        size: { width: 720, height: 360 }
    });
    const trace = createArrayTrace([5, 2]);
    const steps = [trace.start(), trace.compare(0, 1), trace.swap(0, 1), trace.done()];
    const player = new Player(host, {
        viewport: stage, stepHistory: () => steps, stepDurationMs: 800,
        finalHoldMs: 600, render: view.render
    });
    const change = () => view.setBackend(selected());
    select.addEventListener('change', change);
    player.start();

    return () => {
        select.removeEventListener('change', change);
        player.dispose();
        view.dispose();
    };
}

const unmount = mount();
```

Press Play or drag the slider halfway through the swap. Switch to SVG and back. The label `five` follows its bar at the same progress. Call `unmount()` when removing the demo.

### What the switch owns

- `initial` defaults to `"canvas"`. Read `view.backend` and call `view.setBackend("svg")` or `view.setBackend("canvas")` from UI or application code. Selecting the active backend does nothing.
- `view.render(frame, options?)` draws only the selected surface and retains references to the last frame and its options. Keep them immutable. The inactive Canvas may contain an earlier frame.
- A switch or `view.redraw()` reuses that frame without advancing the generator, seeking or calling the Player's render callback again. History and generator rewind limits stay with the Player.
- The switch owns visibility, `aria-hidden`, bitmap sizing, resize observation and device pixel ratio changes. It requires a working Canvas 2D context even with `initial: "svg"`. Avoid a second viewport observer on the same Canvas.
- `view.dispose()` releases observers and the retained frame. Dispose the Player separately. Create a fresh switch to mount again.

## Adapt the size or frame

A fixed `size` keeps the logical coordinates and aspect ratio as the container changes. For the maze, pass this function as the switch's `size` option. It receives the measured CSS width and the current render frame. Return positive finite dimensions. If the Canvas has no measurable width, drawing waits until it can be measured again.

```ts
import type { GridFrame } from '@grundyjs/algiviz/grid';

function size(width: number, frame: GridFrame) {
    const { rows, columns } = frame.current.grid;
    return { width, height: Math.min(440, width * rows / columns) };
}
```

If the Player stores a visual snapshot alongside other data, project both endpoints with [mapFrame](playback.md). This preserves the step index, event and progress. Here `bindTree(view)` is the Player's render callback. On rewind the current snapshot supplies the terminal node IDs. Switching reuses the same outlines.

```ts
import { mapFrame, type Frame } from '@grundyjs/algiviz/playback';
import type { RendererSwitch } from '@grundyjs/algiviz/renderer';
import type { TreeFrame, TreeSnapshot } from '@grundyjs/algiviz/tree';
import type { TreeRenderOptions } from '@grundyjs/algiviz/canvas/tree';

type State = { visual: TreeSnapshot; terminalIds: readonly string[] };

function bindTree(view: RendererSwitch<TreeFrame, TreeRenderOptions>) {
    return (frame: Frame<State, TreeFrame['event']>) => {
        view.render(mapFrame(frame, state => state.visual), {
            doubleOutlineNodeIds: frame.current.terminalIds
        });
    };
}
```

## Shared drawing in Graph and Tree

Use the callback types from `/graph` and `/tree` for portable drawing. The renderer supplies a required `painter` with `circle`, `rect`, `line`, `path`, `polygon` and `text`. Draw in absolute logical coordinates. A primitive before `drawDefault()` goes behind the node, one after it goes on top. Omit the call to replace the node body. Edge callbacks can call `drawStroke()`. Graph also supplies `drawArrow()`.

```ts
import type { GraphRendererOptions } from '@grundyjs/algiviz/graph';
import { createGraphRenderer as canvasGraph } from '@grundyjs/algiviz/canvas/graph';
import { createGraphRenderer as svgGraph } from '@grundyjs/algiviz/svg/graph';

const options: GraphRendererOptions = {
    theme: 'dark',
    drawNode({ view, center, radius, drawDefault, painter }) {
        drawDefault();
        if (view.node.id === 'A') {
            painter.circle({ ...center, radius: radius * 0.8, stroke: '#83e6cf', lineWidth: 2 });
        }
    },
    drawEdge({ view, drawStroke, drawArrow }) {
        drawStroke(view.edge.id === 'AB' ? { dash: [5, 3] } : undefined);
        drawArrow();
    }
};

const bitmap = canvasGraph(options);
const vector = svgGraph(options);
```

## Hit testing Tree and Graph nodes

**Since 1.14.0.** Use `onNodeGeometry` and `hitTestNode` with either Canvas or SVG.
Pass the same callback to both renderer factories and replace the saved snapshot on each draw.

```js
import { hitTestNode } from '@grundyjs/algiviz/renderer';

let geometry;
const options = { theme: 'dark', onNodeGeometry(frame) { geometry = frame; } };

// Both surfaces fill the same borderless stage.
function nodeAt(stage, event) {
    const box = stage.getBoundingClientRect();
    if (!geometry || !box.width || !box.height) return;
    return hitTestNode(geometry, {
        x: (event.clientX - box.left) * geometry.size.width / box.width,
        y: (event.clientY - box.top) * geometry.size.height / box.height
    });
}
```

Use logical coordinates without a device pixel ratio multiplier. The helper returns the
original `NodeGeometry<View>` or `undefined` on a miss. The circle includes its
`outerRadius` boundary, including the second outline in Tree. Where circles overlap,
the last painted node with `presence > 0` wins, even during a fade.

Pin a tooltip by ID. Look up that ID in each new snapshot after a switch, resize or
seek and clear the pin when the node disappears. [Trie](../examples/trie.html) and
[edge contraction](../examples/graph-contraction.html) share this [tooltip code](../examples/node-tooltip.mjs).

## Picking Graph edges

**Since 1.15.0.** `hitTestEdge(frame, point, options?)` from `/renderer` returns the original
`EdgeGeometry<View>` from an [edge snapshot](graph-api.md#edge-geometry) or
`undefined`. The function and its types `EdgeGeometryFrame<View, NodeView>`
and `EdgeHitTestOptions` work without the DOM.

Use logical coordinates as for node picking. The default `tolerance` is 0.
Supply a finite nonnegative number to extend the stroke by that many logical
pixels on each side. Dashed lines have a continuous hit area. Arrowheads
include their boundary and use no extra tolerance. Set `arrows: false` to
ignore them. Outside the viewport, on nodes or on label backgrounds, no edge
is selected. Text and leader lines add no hit area.

At crossings, the last painted direct hit wins. Otherwise the closest stroke
boundary within tolerance wins, with paint order breaking ties.

## Native access with painter.raw

Use `painter.raw` when you need a native operation such as adding an SVG tooltip. Inline callbacks infer `CanvasRenderingContext2D` on Canvas and the current `SVGGElement` on SVG. In portable `Painter<Raw>`, `Raw` defaults to `unknown`.

```ts
import { createTreeRenderer as canvasTree } from '@grundyjs/algiviz/canvas/tree';
import { createTreeRenderer as svgTree } from '@grundyjs/algiviz/svg/tree';

const bitmap = canvasTree({
    theme: 'dark',
    drawNode({ painter, drawDefault, center }) {
        drawDefault();
        const ctx = painter.raw;
        ctx.save();
        try {
            ctx.fillStyle = '#83e6cf';
            ctx.fillRect(center.x - 2, center.y - 10, 4, 3);
        } finally {
            ctx.restore();
        }
    }
});

const vector = svgTree({
    theme: 'dark',
    drawNode({ painter, drawDefault, view }) {
        const group = painter.raw;
        const title = group.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'title');
        title.textContent = view.node.id;
        group.append(title);
        drawDefault();
    }
});
```

Use the painter and drawing helpers synchronously inside the callback. Reading `raw` afterwards throws. Keep Canvas state changes inside `save()` and `restore()`. Append SVG children to the supplied group so they follow the element's opacity and drawing order. Recreate them on every draw, including after a seek.

**Migrating from 1.12.1.** Existing Canvas Tree `drawNode` and Graph `drawEdge` callbacks still receive `ctx`. Their original Canvas drawer types also accept manually constructed contexts without a painter. For new callbacks, let the factory infer the context or use the shared types above. See [Tree](tree-canvas-api.md) and [Graph](graph-api.md) for the exact signatures.
