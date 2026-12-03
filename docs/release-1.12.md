# AlgiViz 1.12.0

[Русский](ru/release-1.12.md) · [Current API](current-api.md) · [Environments](support-matrix.md#current-support-boundary)

Set `nodeLabelFont` in `/canvas/tree` to measure and draw the text inside nodes
with a custom Canvas font.

```ts
import { createTreeRenderer } from "@grundyjs/algiviz/canvas/tree";

const renderer = createTreeRenderer({
    theme: "light",
    nodeLabelFont: "650 18px monospace",
});
```

For a Trie, put the symbol in `node.label`. Existing layouts, node radii,
double outlines and highlight colors use their existing settings. Link labels
and secondary captions keep `12px sans-serif`, which is also the default for
text inside nodes. [Tree Canvas API](tree-canvas-api.md#node-label-font)

[Changelog](../CHANGELOG.md)
