# AlgiViz 1.15.0

[Русский](ru/release-1.15.md) · [Current API](current-api.md) · [Changelog](../CHANGELOG.md)

## Pick a graph edge on Canvas or SVG

Pass [`onEdgeGeometry`](graph-api.md#edge-geometry) to either Graph renderer.
After each draw, save the snapshot and pass it to [`hitTestEdge`](renderers.md#picking-graph-edges)
from `/renderer` with a point in logical coordinates. A hit returns the painted
route, including its ID, endpoints in `view.edge` and `presence`. A miss returns
`undefined`. The same snapshot works with `hitTestNode`.

- Pick strokes, loops, parallel edges and filled arrowheads. Set `tolerance`
  to widen the stroke hit area. Nodes and label backgrounds block hits.
- In [edge contraction](../examples/graph-contraction.html), pin BC and step
  forward twice. The ID stays BC while C–B changes to C–A. In Full history,
  seek halfway through the edit to select either route with the pointer or ↑ and ↓.
- Try the [comparison page](../test/graph-edge-picking-browser.html) to check
  the same point on Canvas and SVG after building and serving the repository.

## Updating from 1.14.0

No migration is required. The callback is optional. With a custom `drawEdge`,
the snapshot includes strokes and arrows drawn with `drawStroke` and `drawArrow`.
The application handles other custom shapes, pointer conversion and tooltips.

Import `EdgeGeometry` and `EdgeGeometryFrame` from `/graph` or `/renderer`,
`GraphEdgeGeometry` and `GraphEdgeGeometryFrame` from `/graph`, and
`EdgeHitTestOptions` from `/renderer`. Both hit tests work with ES2022 alone
or with WebWorker. Drawing and switching surfaces still require browser APIs.
