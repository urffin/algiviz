# AlgiViz 1.11.0

[Русский](ru/release-1.11.md) · [Current API](current-api.md) · [Environments](support-matrix.md#current-support-boundary)

AlgiViz 1.11.0 adds fallback callouts to automatic edge label placement in
`/canvas/graph`.

```ts
import { createGraphRenderer } from "@grundyjs/algiviz/canvas/graph";

const renderer = createGraphRenderer({
    theme: "light",
    edgeLabels: { placement: "auto", fallback: "callout" },
});
```

Already placed labels keep their positions. The renderer tries to place each
missed label in a padded box with a leader to its edge. It omits the label
when no callout fits or it has no usable text metrics. Omitting `fallback`
preserves 1.10.0 rendering. [Graph Canvas API](graph-api.md#fallback-callouts)

The [browser scenario](../test/graph-edge-labels-browser.html) checks all
16 labels on a dense Aho–Corasick graph and verifies that seeking restores
the initial and highlighted frames.

[Changelog](../CHANGELOG.md)
