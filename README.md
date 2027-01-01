# AlgiViz

[Русский](ru/README.md)

**Your algorithms and objects. Step-by-step playback and custom rendering.**

A TypeScript toolkit for building interactive algorithm explanations. Write your
algorithm as a generator, emit immutable states and choose how your objects look.
AlgiViz handles playback and scene matching and draws arrays, grids, lists,
trees and graphs on Canvas or in SVG.

[Live sorting demo](https://grundyjs.ru/algorithms/insertion-sort/) ·
[Library overview](https://grundyjs.ru/algiviz/) ·
[npm package](https://www.npmjs.com/package/@grundyjs/algiviz) ·
[Getting started](https://github.com/urffin/algiviz/blob/v1.15.0/docs/getting-started.md)

- **Your algorithm:** control the loops, conditions and order of operations.
- **Your objects:** define custom types and handlers for Canvas, SVG or another target.
- **Two playback modes:** retain history for seeking, or consume a generator with
  adjacent snapshots by default, or a bounded window when rewind is enabled.
- **No runtime dependencies:** ESM and TypeScript declarations; playback works
  without DOM, React or Next.js.

Use it for educational demos, interactive articles and algorithm walkthroughs.
Algorithms and layouts belong to your application; AlgiViz provides the playback
and rendering API.

In **1.15.0**, pick a graph edge on Canvas or SVG. Use `onEdgeGeometry`
to capture visible routes and `hitTestEdge` from `/renderer` to find the edge
under the pointer, even while its endpoints change.
[Renderer guide](https://github.com/urffin/algiviz/blob/v1.15.0/docs/renderers.md) ·
[Release notes](https://github.com/urffin/algiviz/blob/v1.15.0/docs/release-1.15.md) ·
[Current API](https://github.com/urffin/algiviz/blob/v1.15.0/docs/current-api.md)

## Install

```sh
npm install @grundyjs/algiviz
```

Version 1.15.0 provides 22 ESM entry points. Import the subpaths in the table
below. The package has no root entry point or CommonJS build.

Graph entries were introduced in 1.1.0, tree in 1.2.0, grid in 1.3.0 and list in 1.4.0.
Algorithms live in application code and examples. Compatible features use minor
releases under the [1.x compatibility policy](https://github.com/urffin/algiviz/blob/v1.15.0/docs/api-compatibility.md);
consult [CHANGELOG.md](CHANGELOG.md) when updating.

## Quickstart: find a minimum on Canvas

The main quickstart uses `stepSource`/`isTerminal` and `done({ result })`, available
in 1.0.0. The guide installs exact npm version 1.0.0 into a separate app;
no repository checkout is required for this quickstart.

[Copy one complete HTML file and the exact run commands](https://github.com/urffin/algiviz/blob/v1.15.0/docs/getting-started.md).
A one-pass minimum search compares [7,3,5,2,6]. Array operations capture snapshots,
the standard renderer draws Canvas, and Player supplies Start/Next/Restart. The
minimum stays green and the answer remains visible as “Minimum: 2”. The fixed
nonempty example uses 28 nonblank JS lines; your algorithm stays application-owned.

[Compare Player and one-button examples](https://github.com/urffin/algiviz/blob/v1.15.0/docs/quickstart-comparison.md),
or follow the [progressive tutorial](https://github.com/urffin/algiviz/blob/v1.15.0/docs/learning-path.md):
plain states/pre → createArrayPlayer → standard Player → scenes/interpolation.

## Switching between Canvas and SVG

Place both elements in one viewport. Pass `view.render` to Player and call
`view.setBackend("svg")` or `view.setBackend("canvas")` when the selection changes.

```ts
import { createArrayRenderer as canvasArray } from "@grundyjs/algiviz/canvas";
import { createArrayRenderer as svgArray } from "@grundyjs/algiviz/svg";
import { createRendererSwitch } from "@grundyjs/algiviz/renderer";

export function createView(canvas: HTMLCanvasElement, svg: SVGSVGElement) {
    const options = { theme: "dark" } as const;
    return createRendererSwitch({
        canvas: { element: canvas, renderer: canvasArray(options) },
        svg: { element: svg, renderer: svgArray(options) },
        initial: "canvas",
        size: { width: 720, height: 360 }
    });
}
```

Create `view` once with `createView(canvas, svg)` and call `view.dispose()` on teardown.
[Complete Player example with markup and CSS](https://github.com/urffin/algiviz/blob/v1.15.0/docs/renderers.md).

## Picking a tree or graph node

Pass the same `onNodeGeometry` callback to both renderers. Each draw updates
the snapshot, including after a seek or a switch.

```js
import { createTreeRenderer } from "@grundyjs/algiviz/canvas/tree";
import { hitTestNode } from "@grundyjs/algiviz/renderer";

let geometry;
const options = { theme: "dark", onNodeGeometry(frame) { geometry = frame; } };
export const tree = createTreeRenderer(options);

export function nodeAt(x, y) {
    return geometry && hitTestNode(geometry, { x, y });
}
```

Use logical frame coordinates. When nodes overlap, the last painted node
under the pointer wins. The hit area includes the outer outline. A miss
returns `undefined`.

## Picking a graph edge

The `onEdgeGeometry` snapshot includes both nodes and edges. Pass a point
in logical frame coordinates. The tolerance extends the hit area along the stroke.

```js
import { createGraphRenderer } from "@grundyjs/algiviz/canvas/graph";
import { hitTestEdge } from "@grundyjs/algiviz/renderer";

let frame;
export const graph = createGraphRenderer({
    theme: "dark",
    onEdgeGeometry(snapshot) { frame = snapshot; }
});

export function edgeAt(x, y) {
    return frame && hitTestEdge(frame, { x, y }, { tolerance: 4 });
}
```

## Modules and documentation

| Module | Purpose | First 1.x release |
| --- | --- | --- |
| [`/playback`](https://github.com/urffin/algiviz/blob/v1.15.0/docs/playback.md) | Steps, players, timelines, termination and lifecycle | 1.0.0 |
| [`/scene`](https://github.com/urffin/algiviz/blob/v1.15.0/docs/scene.md) | Custom types, object matching and projection | 1.0.0 |
| [`/array`](https://github.com/urffin/algiviz/blob/v1.15.0/docs/array.md) | Immutable array operations, marks and results | 1.0.0 |
| [`/canvas`](https://github.com/urffin/algiviz/blob/v1.15.0/docs/array.md) | Ready-made array Canvas rendering and palettes. Custom item labels since 1.6.0 | 1.0.0 |
| [`/canvas/viewport`](https://github.com/urffin/algiviz/blob/v1.15.0/docs/canvas-viewport.md) | CSS Canvas sizing, DPR and cleanup | 1.0.0 |
| [`/player`](https://github.com/urffin/algiviz/blob/v1.15.0/docs/player.md) | Optional Player widget, media controls, recording/streams and on-demand loading | 1.0.0 |
| [`/worker`](https://github.com/urffin/algiviz/blob/v1.15.0/docs/worker-source-api.md) | Dedicated browser Worker factory and transport errors | 1.0.0 |
| [`/worker/runtime`](https://github.com/urffin/algiviz/blob/v1.15.0/docs/worker-source-api.md) | Worker-side endpoint; separate WebWorker types | 1.0.0 |
| [`/graph`](https://github.com/urffin/algiviz/blob/v1.15.0/docs/graph-api.md) | Graph traces, marks, captions, results and scene projection. Dynamic edits since 1.5.0 | 1.1.0 |
| [`/canvas/graph`](https://github.com/urffin/algiviz/blob/v1.15.0/docs/graph-api.md) | Arrows, topology transitions and edge labels with optional callouts since 1.11.0. `onNodeGeometry` since 1.14.0, `onEdgeGeometry` since 1.15.0 | 1.1.0 |
| [`/tree`](https://github.com/urffin/algiviz/blob/v1.15.0/docs/tree-api.md) | Ordered/binary traces, atomic topology edits and scene projection | 1.2.0 |
| [`/canvas/tree`](https://github.com/urffin/algiviz/blob/v1.15.0/docs/tree-canvas-api.md) | Explicit layout, binary slots, double outlines and configurable node label font since 1.12.0. `onNodeGeometry` since 1.14.0 | 1.2.0 |
| [`/grid`](https://github.com/urffin/algiviz/blob/v1.15.0/docs/grid-api.md) | Dense grids, atomic operations, marks, result/path and scene | 1.3.0 |
| [`/canvas/grid`](https://github.com/urffin/algiviz/blob/v1.15.0/docs/grid-canvas-api.md) | Regular cells, values/captions, green results and paths | 1.3.0 |
| [`/list`](https://github.com/urffin/algiviz/blob/v1.15.0/docs/list-api.md) | Singly linked lists with stable node and slot IDs, atomic edits and results | 1.4.0 |
| [`/canvas/list`](https://github.com/urffin/algiviz/blob/v1.15.0/docs/list-canvas-api.md) | Layout, animated pointers, head and null markers, captions and green results | 1.4.0 |
| [`/renderer`](https://github.com/urffin/algiviz/blob/v1.15.0/docs/renderers.md) | `Renderer`, `createRendererSwitch`, `hitTestNode` since 1.14.0, `hitTestEdge` since 1.15.0 | 1.13.0 |
| [`/svg`](https://github.com/urffin/algiviz/blob/v1.15.0/docs/array.md) | Array bars, indices and itemLabel | 1.13.0 |
| [`/svg/grid`](https://github.com/urffin/algiviz/blob/v1.15.0/docs/grid-canvas-api.md) | Grid cells, captions and paths | 1.13.0 |
| [`/svg/list`](https://github.com/urffin/algiviz/blob/v1.15.0/docs/list-canvas-api.md) | Animated pointers and list markers | 1.13.0 |
| [`/svg/tree`](https://github.com/urffin/algiviz/blob/v1.15.0/docs/tree-canvas-api.md) | Tree layouts, double outlines and custom drawing. `onNodeGeometry` since 1.14.0 | 1.13.0 |
| [`/svg/graph`](https://github.com/urffin/algiviz/blob/v1.15.0/docs/graph-api.md) | Graph transitions, edge labels, callouts and custom drawing. `onNodeGeometry` since 1.14.0, `onEdgeGeometry` since 1.15.0 | 1.13.0 |

[Dynamic graph API](https://github.com/urffin/algiviz/blob/v1.15.0/docs/graph-dynamic-topology.md) ·
[Canvas transitions](https://github.com/urffin/algiviz/blob/v1.15.0/docs/graph-dynamic-canvas.md).

`Renderer`, the geometry types, `hitTestNode` and `hitTestEdge` from `/renderer`
work with ES2022 alone or with WebWorker. The Canvas and SVG entries, Player,
viewport and the Worker host need DOM types. The Worker endpoint uses WebWorker
types. `createRendererSwitch` still needs a browser, Canvas 2D and SVG. [Environment boundary](https://github.com/urffin/algiviz/blob/v1.15.0/docs/support-matrix.md#current-support-boundary).

[Complete TypeScript example](https://github.com/urffin/algiviz/blob/v1.15.0/examples/custom-objects.ts) ·
[Getting started](https://github.com/urffin/algiviz/blob/v1.15.0/docs/getting-started.md) ·
[Custom graph walkthrough](https://github.com/urffin/algiviz/blob/v1.15.0/docs/custom-graph-example.md)

## Sources and playback

Player accepts plain states through `source`, explicit steps through `stepSource`
and asynchronous states through `asyncSource`. Use `history` for a recording of
states or `stepHistory` for a recording that also carries step events.
[Choose a source](https://github.com/urffin/algiviz/blob/v1.15.0/docs/player.md).

For streams, [rewindCapacity](https://github.com/urffin/algiviz/blob/v1.15.0/docs/player.md)
enables backward navigation within a bounded window. [maxStepsPerFrame](https://github.com/urffin/algiviz/blob/v1.15.0/docs/player-work-budget.md)
caps next-state requests per frame while carrying remaining playback time;
it does not bound the cost of an individual step or render.

[createAsyncSource](https://github.com/urffin/algiviz/blob/v1.15.0/docs/async-source-api.md)
handles waiting, cancellation and cleanup. Async iteration alone does not move
CPU work to another thread. The [Worker adapter](https://github.com/urffin/algiviz/blob/v1.15.0/docs/worker-source-api.md)
uses the same [Player asyncSource option](https://github.com/urffin/algiviz/blob/v1.15.0/docs/player-worker.md),
with explicit ArrayBuffer transfer and observable completion through closed.

## Examples

| Example | What it demonstrates |
| --- | --- |
| [Your first Player](https://github.com/urffin/algiviz/blob/v1.15.0/examples/getting-started.html) | One-pass minimum search, standard Canvas renderer, Player controls and explicit result |
| [Array swap](https://github.com/urffin/algiviz/blob/v1.15.0/examples/array-renderers.html) | Switch Canvas and SVG mid-swap with a custom `itemLabel` |
| [How a frame is made](https://github.com/urffin/algiviz/blob/v1.15.0/examples/visualization-pipeline.html) | AlgiViz visualizes its own generator → player → scene → renderer pipeline (Russian walkthrough) |
| [Sorting lab](https://github.com/urffin/algiviz/blob/v1.15.0/examples/index.html) | Insertion and bubble sort using the array operations and renderer |
| [Merge sort](https://github.com/urffin/algiviz/blob/v1.15.0/examples/merge.html) | Custom state and a two-row scene for the main array and buffer |
| [Quick sort partitions](https://github.com/urffin/algiviz/blob/v1.15.0/examples/quick.html) | Lomuto and three-way partitioning with custom state and scene |
| [Heap sort](https://github.com/urffin/algiviz/blob/v1.15.0/examples/heap.html) | Max-heap construction and extraction with synchronized tree and array identities |
| [Heap sort with Player](https://github.com/urffin/algiviz/blob/v1.15.0/examples/heap-player.html) | The same sort on `[2a, 2b, 1]` with linked array and heap panels, rewind and Restart |
| [Binary search](https://github.com/urffin/algiviz/blob/v1.15.0/examples/binary-search.html) | First occurrence in sorted input, closed search intervals and lazy playback |
| [Detailed graph BFS](https://github.com/urffin/algiviz/blob/v1.15.0/examples/graph.html) | Custom scene with animated queue, vertex distances and path markers; standard Player |
| [BFS with the stock graph renderer](https://github.com/urffin/algiviz/blob/v1.15.0/examples/graph-player.html) | The same algorithm with createGraphTrace, vertex distance captions, /canvas/graph and Player |
| [BFS graph and queue](https://github.com/urffin/algiviz/blob/v1.15.0/examples/graph-queue.html) | The graph and a linked-list FIFO queue animate together in one Player |
| [Edge contraction](https://github.com/urffin/algiviz/blob/v1.15.0/examples/graph-contraction.html) | Pin BC and follow its endpoints from C–B to C–A |
| [Kruskal’s minimum spanning tree](https://github.com/urffin/algiviz/blob/v1.15.0/examples/kruskal.html) | A weighted input graph and a growing forest advance together in one Player |
| [Dijkstra’s shortest paths](https://github.com/urffin/algiviz/blob/v1.15.0/examples/dijkstra.html) | One Player seeks through the weighted graph, distances and priority queue |
| [Graph DFS](https://github.com/urffin/algiviz/blob/v1.15.0/examples/dfs.html) | Recursive call frames, backtracking, tree depth and paths; history/generator playback |
| [Maze](https://github.com/urffin/algiviz/blob/v1.15.0/examples/maze.html) | Randomized DFS generation, BFS wave, DFS backtracking, cycles and unreachable exits; history/generator playback |
| [Grid BFS shortest path](https://github.com/urffin/algiviz/blob/v1.15.0/examples/grid-player.html) | Shortest path between obstacles with /grid, stock Canvas and Player; distances, green result, history and generator |
| [Maze BFS](https://github.com/urffin/algiviz/blob/v1.15.0/examples/grid-renderers.html) | Responsive grid, Canvas and SVG switching and rewind in both history and generator modes |
| [Tree traversal](https://github.com/urffin/algiviz/blob/v1.15.0/examples/tree.html) | Custom nodes, edges and pointer with Canvas and retained SVG backends |
| [Prefix tree](https://github.com/urffin/algiviz/blob/v1.15.0/examples/trie.html) | Full prefix tooltips, double outlines and rewind |
| [Tree insertion and rotation](https://github.com/urffin/algiviz/blob/v1.15.0/examples/tree-player.html) | BST insertion, right rotation and rewind with Canvas and SVG |
| [Linked list edits](https://github.com/urffin/algiviz/blob/v1.15.0/examples/list-player.html) | Insert, remove and reverse a list in one Player with Canvas and SVG |
| [Boids flock](https://github.com/urffin/algiviz/blob/v1.15.0/examples/boids.html) | Seeded simulation, five obstacle layouts and one-bird inspection with neighbors and steering vectors |
| [Falling sand](https://github.com/urffin/algiviz/blob/v1.15.0/examples/sand.html) | Seeded cell simulation, paintable obstacles, a hopper gate and exact one-grain inspection with conflict resolution |

[Full catalog, local setup and algorithm details](https://github.com/urffin/algiviz/blob/v1.15.0/docs/examples.md).
Examples live in the repository and are not included in the npm package.

## Development and license

[Contributing](https://github.com/urffin/algiviz/blob/v1.15.0/CONTRIBUTING.md) ·
[Changelog](https://github.com/urffin/algiviz/blob/v1.15.0/CHANGELOG.md) ·
[Report an issue](https://github.com/urffin/algiviz/issues)

Licensed under [MIT](https://github.com/urffin/algiviz/blob/v1.15.0/LICENSE).
