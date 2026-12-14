# AlgiViz 1.12.1

[Русский](ru/release-1.12.1.md) · [Current API](current-api.md)

This patch fixes missing edge labels on dense graphs with
`edgeLabels: { placement: "auto", fallback: "callout" }`. When the grid search
from the middle of an edge cannot place a callout, the renderer tries other
points on the same curve. Regular labels keep their positions.

The regression covers 16 wide-character transition labels on a 280 × 310
Canvas, including a highlighted dashed failure link and seeking in both
directions.

[Graph Canvas API](graph-api.md#fallback-callouts) · [Changelog](../CHANGELOG.md)
