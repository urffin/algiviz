# Current API and verification status

[Русский](ru/current-api.md) · [Compatibility](api-compatibility.md) · [Environments](support-matrix.md#current-support-boundary) · [1.15.0 release notes](release-1.15.md)

**Version 1.15.0** has 22 entry points, 43 runtime exports and 294 type-only exports (217 distinct names).

The [renderer guide](renderers.md) shows how to select Canvas or SVG for arrays, grids, lists, trees and graphs, switch during a transition and share `drawNode` and `drawEdge` callbacks across both backends for trees and graphs.

## Entry reference map

| Entry | Reference | Status/first version |
| --- | --- | --- |
| /playback | [Playback](playback.md), [frame projection](playback.md#project-a-frame), [rewind](rewind-buffer.md), [async](async-source-api.md) | 1.0.0, `mapFrame` since 1.8.0 |
| /scene | [Scene](scene.md) | 1.0.0 |
| /array | [Array](array.md), [result](array-result.md) | 1.0.0 |
| /canvas | [Array Canvas](array.md#canvas-rendering), [item labels](array.md#custom-item-labels) | 1.0.0, item labels since 1.6.0, logical size since 1.13.0 |
| /canvas/viewport | [Viewport](canvas-viewport.md) | 1.0.0 |
| /player | [Player](player.md), [explicit steps](player-step-source.md), [full step history](player.md#full-history-of-steps), [async](player-async-api.md), [Worker](player-worker.md) | 1.0.0, `stepHistory` since 1.7.0 |
| /worker | [Worker source](worker-source-api.md) | 1.0.0 |
| /worker/runtime | [Worker endpoint](worker-source-api.md#worker-declarations-workerruntime) | 1.0.0 |
| /graph | [Graph API](graph-api.md), [dynamic topology](graph-dynamic-topology.md), [captions](graph-node-captions.md) | 1.1.0, dynamic edits since 1.5.0 |
| /canvas/graph | [Renderer](graph-api.md), [transitions](graph-dynamic-canvas.md), [node captions](graph-node-captions.md), [edge labels](graph-api.md#edge-label-placement), [edge bends](graph-api.md#edge-bends), [custom drawing](graph-api.md#custom-edge-drawing), [`onNodeGeometry`](graph-api.md#node-geometry), [`onEdgeGeometry`](graph-api.md#edge-geometry) | 1.1.0, topology transitions since 1.5.0, auto labels since 1.9.0, radius, bends and custom edge drawing since 1.10.0, `drawNode` since 1.13.0, `onNodeGeometry` since 1.14.0, `onEdgeGeometry` since 1.15.0 |
| /tree | [Tree API](tree-api.md) | 1.2.0 |
| /canvas/tree | [Tree Canvas](tree-canvas-api.md), [custom drawing](tree-canvas-api.md#custom-node-drawing), [`onNodeGeometry`](tree-canvas-api.md#node-geometry) | 1.2.0, radius, double outlines and custom node drawing since 1.10.0, `drawEdge` since 1.13.0, `onNodeGeometry` since 1.14.0 |
| /grid | [Grid API](grid-api.md) | 1.3.0 |
| /canvas/grid | [Grid Canvas](grid-canvas-api.md) | 1.3.0 |
| /list | [List API](list-api.md) | 1.4.0 |
| /canvas/list | [List Canvas](list-canvas-api.md) | 1.4.0 |
| /renderer | [Renderer, createRendererSwitch and responsive sizing](renderers.md), [`hitTestNode`](renderers.md#hit-testing-tree-and-graph-nodes), [`hitTestEdge`](renderers.md#picking-graph-edges) | 1.13.0, `hitTestNode` since 1.14.0, `hitTestEdge` since 1.15.0 |
| /svg | [Array bars, indices and itemLabel](array.md) | 1.13.0 |
| /svg/grid | [Grid cells, captions and paths](grid-canvas-api.md) | 1.13.0 |
| /svg/list | [Animated pointers and list markers](list-canvas-api.md) | 1.13.0 |
| /svg/tree | [Tree layouts, double outlines and custom drawing](tree-canvas-api.md), [`onNodeGeometry`](tree-canvas-api.md#node-geometry) | 1.13.0, `onNodeGeometry` since 1.14.0 |
| /svg/graph | [Graph transitions, edge labels, callouts and custom drawing](graph-api.md), [`onNodeGeometry`](graph-api.md#node-geometry), [`onEdgeGeometry`](graph-api.md#edge-geometry) | 1.13.0, `onNodeGeometry` since 1.14.0, `onEdgeGeometry` since 1.15.0 |

## Example and verification

The [synchronized panels guide](player-multiple-panels.md) shows how to
project frames for Canvas interpolation and how Dijkstra's graph, distances and
priority queue share a discrete step when seeking.

## Reading historical evidence

Dated documents/JSON retain their original scope. Old local/candidate/0.16.0
status refers to that verification stage. This index describes the 1.15.0 API.

- [Migration to 1.0](migration-1.0.md).
- F1/F2: [Memory bypass](checks/worker-memory-fix-2026-11-14.json), [missing SharedArrayBuffer](checks/worker-shared-buffer-fix-2026-11-14.json).
- U1/U2/U5: [reentrancy](headless-reentrancy.md), [speed](player-speed-validation.md), [host postMessage](worker-post-errors.md).
- [Initial graph](checks/graph-implementation-2026-11-17.json), [initial Canvas](checks/graph-canvas-implementation-2026-11-17.json), [captions](checks/graph-node-captions-implementation-2026-11-17.json).

Headless declarations, including `Renderer`, the geometry types, `hitTestNode` and `hitTestEdge`
from `/renderer`, need only ES2022. Canvas, SVG, Player, viewport
and the Worker host use DOM types. The Worker endpoint uses separately checked
WebWorker types. Imports do not access DOM globals.

Only the public ESM paths in the table are supported. All have the same 1.x
compatibility guarantees. The Worker protocol is private. Use matching package
versions for the host and endpoint.
