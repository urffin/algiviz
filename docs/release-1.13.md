# AlgiViz 1.13.0

[Русский](ru/release-1.13.md) · [Current API](current-api.md) · [Changelog](../CHANGELOG.md)

## Canvas and SVG in one Player

The five standard renderers now share geometry across Canvas and SVG. For a
fixed output, import just one factory. For example, switch an array from
`/canvas` to `/svg` by importing `createArrayRenderer` from the new path and
passing an SVG root instead of a 2D context. Keep the same frames, logical
dimensions and `itemLabel`. Grids, lists, trees and graphs use `/svg/grid`,
`/svg/list`, `/svg/tree` and `/svg/graph`.

The [renderer guide](renderers.md) shows how to bind a `Renderer` to a target
or use `createRendererSwitch` from `/renderer`. Pass `view.render` to Player
once. Calling `view.setBackend("svg")` redraws the current frame, including a
partially completed transition, without consuming another step. The switch
supports fixed and responsive sizes and keeps the last frame's options.
Only the selected surface gets updated.

Direct SVG rendering needs an SVG DOM. Text placement can differ without
Canvas text metrics. The switch needs both surfaces and a Canvas 2D context
even when SVG is initially selected.

## Updating from 1.12.1

- [Array](array.md) keeps `render(ctx, frame)` in bitmap pixels. Supply a third
  argument for logical dimensions. Both factories expose `layout(frame, size)`.
- [Tree](tree-canvas-api.md) adds `drawEdge` and [Graph](graph-api.md) adds
  `drawNode`. Use `painter` for portable drawing. During the callback,
  `painter.raw` provides the Canvas context or the current SVG group.
  Existing Canvas Tree node and Graph edge callbacks keep `ctx`.
- The playback API and history format are unchanged. Try switching and seeking
  in the [array swap](../examples/array-renderers.html) or the
  [maze BFS](../examples/grid-renderers.html). The examples supply the algorithms.
