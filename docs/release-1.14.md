# AlgiViz 1.14.0

[Русский](ru/release-1.14.md) · [Current API](current-api.md) · [Changelog](../CHANGELOG.md)

## Pick a node on Canvas or SVG

The [Tree](tree-canvas-api.md#node-geometry) and [Graph](graph-api.md#node-geometry)
renderers accept `onNodeGeometry`. Each successful draw gives the application a
snapshot of visible nodes in paint order. The centers follow the animation, so
you can place a tooltip without collecting coordinates in `drawNode`.

Pass the snapshot and a point in logical coordinates to
[`hitTestNode`](renderers.md#hit-testing-tree-and-graph-nodes) from `/renderer`.
It returns the last painted node under the point, or `undefined` on a miss.
The hit area includes the outer boundary of a double outline.

- In [Trie](../examples/trie.html), pin `car`, insert `cape` and switch renderers.
  The tooltip follows the prefix as the layout changes.
- In [edge contraction](../examples/graph-contraction.html), enable **Show B joining first**.
  Pin B and seek through the contraction. The node stays selectable while
  `presence > 0`. The demo clears the pin when B disappears.

## Updating from 1.13.0

Existing drawing callbacks and Player sessions need no changes. Without
`onNodeGeometry`, the renderer skips the snapshot. Applications own pointer
conversion, keyboard controls and tooltip content.

You can now import `Renderer`, `NodeGeometry`, `NodeGeometryFrame` and `hitTestNode`
from `/renderer` with just ES2022 or with WebWorker. The shared geometry types
are also available from `/tree` and `/graph`, alongside `TreeNodeGeometry` and
`GraphNodeGeometry`, respectively. Browser projects keep the native Canvas and
SVG types. `createRendererSwitch` still requires a browser and both surfaces.
