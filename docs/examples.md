# Example catalog

[README](../README.md) · [Русский](ru/examples.md) · [Canvas and SVG renderers](renderers.md)

## Browser examples

![BFS from A: custom graph vertices, edges and queue animated with AlgiViz](https://raw.githubusercontent.com/urffin/algiviz/master/docs/assets/bfs.gif)

*An application-owned BFS algorithm with custom objects. Exported with
[CanvasTake](https://github.com/urffin/canvas-take) —
[try an interactive sorting demo](https://grundyjs.ru/algorithms/insertion-sort/)
or explore the [BFS source](https://github.com/urffin/algiviz/blob/master/examples/graph-demo.mjs).*

Build the project, serve the repository root with a static HTTP server and open
one of these pages. Examples are application code in the repository and are not
included in the npm archive.

| Example | What it demonstrates |
| --- | --- |
| [Your first Player](https://github.com/urffin/algiviz/blob/master/examples/getting-started.html) | One-pass minimum search, standard Canvas renderer, Player controls and explicit result |
| [Array swap](../examples/array-renderers.html) | Switch Canvas and SVG mid-swap with a custom `itemLabel` |
| [Next: scenes and interpolation](https://github.com/urffin/algiviz/blob/master/examples/minimal.html) | After the quickstart: custom objects, explicit events, scene IDs and interpolated drawing |
| [Object lifecycle](https://github.com/urffin/algiviz/blob/master/examples/object-lifecycle.html) | Empty scenes, enter/update/exit, mixed advance/nextStep control and early disposal with a consumption log |
| [Optional browser player](https://github.com/urffin/algiviz/blob/master/examples/optional-player.html) | Public `/player` import from the local build, a seekable Canvas recording and a forward-only SVG stream |
| [How a frame is made](https://github.com/urffin/algiviz/blob/master/examples/visualization-pipeline.html) | AlgiViz visualizes its own generator → player → scene → renderer pipeline (Russian walkthrough) |
| [Sorting lab](https://github.com/urffin/algiviz/blob/master/examples/index.html) | Insertion and bubble sort using the array operations and renderer |
| [Merge sort](https://github.com/urffin/algiviz/blob/master/examples/merge.html) | Custom state and a two-row scene for the main array and buffer |
| [Quick sort partitions](https://github.com/urffin/algiviz/blob/master/examples/quick.html) | Lomuto and three-way partitioning with custom state and scene |
| [Heap sort](https://github.com/urffin/algiviz/blob/master/examples/heap.html) | Max-heap construction and extraction with synchronized tree and array identities |
| [Heap sort with Player](https://github.com/urffin/algiviz/blob/master/examples/heap-player.html) | Fixed input `[2a, 2b, 1]` with separate array and heap panels |
| [Binary search](https://github.com/urffin/algiviz/blob/master/examples/binary-search.html) | First occurrence in sorted input, closed search intervals and lazy playback |
| [Detailed graph BFS](https://github.com/urffin/algiviz/blob/master/examples/graph.html) | Custom scene with animated queue, vertex distances and path markers; standard Player |
| [BFS with the stock graph renderer](https://github.com/urffin/algiviz/blob/master/examples/graph-player.html) | The same algorithm with createGraphTrace, /canvas/graph and Player |
| [BFS graph and queue](https://github.com/urffin/algiviz/blob/master/examples/graph-queue.html) | The same BFS with a graph and a linked-list queue in one Player |
| [Edge contraction](https://github.com/urffin/algiviz/blob/master/examples/graph-contraction.html) | Contract an edge, preserve redirected edge IDs and switch between Canvas and SVG |
| [Kruskal’s minimum spanning tree](https://github.com/urffin/algiviz/blob/master/examples/kruskal.html) | Weighted input graph and growing forest with cycle rejection and a green final tree |
| [Dijkstra’s shortest paths](https://github.com/urffin/algiviz/blob/master/examples/dijkstra.html) | One Player seeks through the graph, distances and priority queue using `stepHistory` |
| [Graph DFS](https://github.com/urffin/algiviz/blob/master/examples/dfs.html) | Recursive call frames, backtracking, tree depth and paths; history/generator playback |
| [Maze](https://github.com/urffin/algiviz/blob/master/examples/maze.html) | Randomized DFS generation, BFS wave, DFS backtracking, cycles and unreachable exits; history/generator playback |
| [Grid BFS shortest path](https://github.com/urffin/algiviz/blob/master/examples/grid-player.html) | Shortest path between obstacles with /grid, stock Canvas and Player; distances, green result, history and generator |
| [Maze BFS](../examples/grid-renderers.html) | Responsive grid, Canvas and SVG switching and rewind in both history and generator modes |
| [Tree traversal](https://github.com/urffin/algiviz/blob/master/examples/tree.html) | Custom nodes, edges and pointer with Canvas and retained SVG backends |
| [Tree insertion and rotation](https://github.com/urffin/algiviz/blob/master/examples/tree-player.html) | BST insertion, right rotation and rewind with Canvas and SVG |
| [Prefix tree](../examples/trie.html) | Insert a word, pin a prefix and rewind with Canvas and SVG |
| [Linked list edits](https://github.com/urffin/algiviz/blob/master/examples/list-player.html) | Insert 5 after 7, remove 3 and reverse the chain in one Player with Canvas and SVG |
| [Boids flock](https://github.com/urffin/algiviz/blob/master/examples/boids.html) | Seeded simulation, five obstacle layouts and one-bird inspection with neighbors and steering vectors |
| [Falling sand](https://github.com/urffin/algiviz/blob/master/examples/sand.html) | Synchronous cellular updates, a gated funnel, editable obstacles and exact one-grain inspection |

The minimal `visualization-pipeline.html` walkthrough uses its own start button and sequential highlighting. `object-lifecycle.html` uses deterministic quarter-transition and nextStep buttons to inspect lifecycle boundaries. Shared speeds and playback modes do not apply to these pages.

Most examples reuse [demo-player.mjs](https://github.com/urffin/algiviz/blob/master/examples/demo-player.mjs) and
[player-settings.mjs](https://github.com/urffin/algiviz/blob/master/examples/player-settings.mjs): 650 ms per step, 1,000 ms final
hold, speeds 0.25× through 32×, play/pause, restart and step controls.
History enables backward stepping and seeking; generator mode disables both.
Reduced motion disables interpolation, and hidden tabs pause playback.

Boids reuses the same controls with a 50 ms simulation tick and a 1,000 ms final
hold. Falling sand uses a 65 ms tick and an 800 ms final hold. Other examples keep their existing timing. The shared controller accepts an
optional `timing` object and exposes `pause()` for inspection without reloading.

All sorting examples accept up to **64 finite values with history** or **2,000 in
generator mode**. Enter values or generate an array by count with Random, Sorted or
Reverse order. These are demo limits, not library restrictions. Switching a large
array to history requires first loading an array within the history limit.
Dense charts hide labels; custom sorting examples preview the first 24 cells in
their text status.

## Binary tree insertion and one rotation

Open [examples/tree-player.html](../examples/tree-player.html) after a local build.
The fixed example inserts 1 into the left subtree of 3, then performs one right
rotation. The final root is 2, with children 1 and 3; in-order stays 1 → 2 → 3.
This demonstrates one left-left balancing case, not a full AVL insertion algorithm.
The [algorithm](../examples/tree-player-algorithm.mjs) belongs to the application.
`/tree` supplies immutable steps. [Canvas and SVG](tree-canvas-api.md) share
the same layout and switch through `createRendererSwitch` in one Player.

The stock Player uses shared 650 ms step / 1,000 ms final-hold timing and its own
speed controls (0.25×–16×). Generator mode retains eight steps, including the current
one; Previous replays snapshots without rerunning insertion/layout. Full history
also supports seeking into the rotation. Restart constructs a fresh trace, and
the complete final tree stays green. Empty child slots are dashed squares.
The earlier [detailed traversal](../examples/tree.html) keeps custom nodes, links,
a pointer and Canvas/SVG drawing. It remains a separate example.
[Verification report](checks/tree-player-example-2026-11-19.json) ·
[Repeatable native UI checks](../test/tree-player-browser.html) (serve the repository root).

## Linked list edits

Open [list-player.html](../examples/list-player.html) after a local build.
The [example algorithm](../examples/list-player-algorithm.mjs) starts with
`7 → 3 → 9`, inserts `5` after `7`, removes `3`, then reverses the links. Each
operation records a complete chain in a single edit. The renderer animates
the old and new pointer targets between snapshots. The final green chain is
`9 → 5 → 7 → null`, with independent selections for values and pointer slots.

Use Previous and Next in either mode. The generator window holds up to eight
steps, including the current one. Full history also has a seek slider. Restart
recreates the original chain. The example uses [/list](list-api.md) and
[createRendererSwitch](list-canvas-api.md) to switch between Canvas and SVG
without interrupting a pointer transition.

The browser check runs the example at 960 and 390 px in both modes. It exercises
the controls, final result pixels, viewport sizing and page cleanup.
[Verification report](checks/list-player-example-2026-11-20.json)

## Boids: three rules of a flock

Open [examples/boids.html](https://github.com/urffin/algiviz/blob/master/examples/boids.html).
Apply separation, alignment and cohesion independently, a uint32 seed, bird count,
and an obstacle preset: open space, one circle, three islands, a rounded wall or
a narrow passage. Apply captures inputs; restart and mode changes replay those
inputs rather than draft controls. The seeded LCG is fixed; no `Math.random()` is
used. The run contains 600 synchronous updates and then stops.

Inspection pauses playback and follows the selected bird. It shows a 90-unit
neighbor radius, the 26-unit close-neighbor radius, neighbor IDs, the three weighted
steering vectors, separate obstacle avoidance, their sum and the next velocity.
Colored force arrows share a scale; the white dashed arrow indicates heading only.
All vectors are computed from the exact current snapshot and predict the next
update. Speed limiting and any contact response are stated separately. Inspection
disables interpolation, while ordinary playback interpolates across the shortest
wrapped displacement. Opposite edges are connected; perception is circular with
no field-of-view angle. This is an educational variant of Reynolds's model, not a
claim of biologically exact motion or guaranteed global alignment.

The [simulation](https://github.com/urffin/algiviz/blob/master/examples/boids-algorithm.mjs),
[scene](https://github.com/urffin/algiviz/blob/master/examples/boids-scene.mjs) and
[UI](https://github.com/urffin/algiviz/blob/master/examples/boids-demo.mjs) are application code.
Only public `/playback` and `/scene` exports are used. Each bird has a stable scene
ID. A pure state projector caches immutable endpoints, and drawing computes layout
from current dimensions. No new package export or release is needed.

The demo accepts 64 birds with history (the shared limit), or at most 192 in
generator mode (a lower local cap for quadratic neighbor scans). One update takes
O(n² + nk) time for n birds and k obstacle pieces. Each snapshot stores O(n + k)
data; history uses O(Tn + k), while lazy playback retains O(n + k) adjacent state
data. Drawing and selected-bird analysis have separate costs. Increasing playback
speed changes timing, not integration or simulated trajectories.

## Falling sand

Open [examples/sand.html](https://github.com/urffin/algiviz/blob/master/examples/sand.html).
Choose a gated funnel, shelves, two passages or an empty box on a 64 × 54 grid.
Paint sand and walls or erase cells with continuous 1-, 3- or 5-cell-wide brushes.
Editing and opening the gate start a new paused history from the current field;
restart and playback mode changes repeat that captured field.

Each grain proposes a downward move, otherwise a free lower diagonal that does
not cut through a wall, otherwise stays. All proposals read the previous field.
Only one grain wins a contested destination; uint32 seed, tick and stable grain
ID make the choice reproducible. Losing grains wait. This is a cellular model.
Inspection pauses playback, follows a grain and shows its exact 3 × 3 neighborhood,
candidate destinations and next-tick decision, including conflicts.

The application-owned model, scene and UI use the shared player and public
`/playback` and `/scene` APIs. Snapshots are independent and immutable; scene IDs
follow grain identities. History permits 512 grains, lazy generator playback
2,000, and runs last at most 360 ticks. These are local demo budgets. A tick scans
G grid cells and resolves n proposals in O(G + n) time; history retains O(TG)
snapshot data, generator playback retains O(G) adjacent snapshot data. Projection,
drawing and optional inspection have separate costs. Playback speed changes
presentation timing without changing the cellular updates.

## Merge sort

The [algorithm](https://github.com/urffin/algiviz/blob/master/examples/merge-algorithm.mjs) and
[renderer](https://github.com/urffin/algiviz/blob/master/examples/merge-scene.mjs) use `/playback` and `/scene`.
Equal values have letter suffixes to demonstrate stability. Cells use row/position
IDs because copy-back temporarily duplicates item identities. Left wins ties.
The algorithm uses O(n) auxiliary memory; full snapshot history has an
O(n² log n) space upper bound.

## Quick sort

Choose Lomuto or three-way partitioning while preserving loaded values.
Both algorithms and their scene belong to the example. Three-way recursion skips
the equal band: n ≥ 2 equal items take 2n scalar checks and zero swaps, versus
n(n−1)/2 checks with this Lomuto variant. Neither variant guarantees stability.
Worst-case algorithm time is quadratic; recursion can use O(n) stack space.
Full snapshot history has a separate O(n³) space upper bound.

## Heap sort

The [algorithm](https://github.com/urffin/algiviz/blob/master/examples/heap-algorithm.mjs) owns immutable states and events.
The [scene](https://github.com/urffin/algiviz/blob/master/examples/heap-scene.mjs) assigns separate tree/array visual IDs to each
element and uses the public scene projector with viewport-independent endpoints.
Tree positions stay fixed as the heap shrinks. At most 15 array cells wrap on narrow
screens; larger arrays use a dense row and hide unreadable labels.
Bottom-up construction is O(n), worst-case sorting O(n log n), and the iterative
in-place algorithm uses O(1) auxiliary space. This demo copies input and retains
O(n) adjacent snapshot data in generator mode; full history can use O(n² log n).
It is not stable: [2a, 2b, 1] becomes [1, 2b, 2a].

## Heap sort with Player

After a local build, open [heap-player.html](../examples/heap-player.html). It
uses the same sorting generator as the editable [heap demo](../examples/heap.html).
On the fixed input `[2a, 2b, 1]`, each step records an `/array` snapshot
and a binary `/tree` snapshot for one Player.

The tree uses the same item IDs as the array. The exchange moves `2a` into the
last slot. The next step removes it from the tree and marks that array slot as
sorted. The array view uses `arrayScene` to match items and draws tiles along
separate paths. At the midpoint of the first exchange, both moving tiles
pass the stationary `2b` at different heights, keeping all three labels
readable. The heap uses the stock `createTreeRenderer`. The empty heap and
array `[1, 2b, 2a]` show the final state.

Both playback modes rewind the two panels together and Restart restores the
input. Full history uses `stepHistory` (1.7.0) to retain algorithm events
while seeking within an exchange. The shared state stores the array event
used by the tile view to highlight the swap.
[Two panels in one Player](player-multiple-panels.md).
[Native Canvas checks](../test/heap-player-browser.html) run from the same HTTP server.

## Binary search

The [algorithm](https://github.com/urffin/algiviz/blob/master/examples/binary-search-algorithm.mjs) finds the first occurrence, including duplicates. Equal values save a candidate and continue searching left. Input must be sorted; invalid loads preserve the current session. Generate sorted arrays by count with the shared history/generator limits. The counter counts inspected middle elements.

The [scene](https://github.com/urffin/algiviz/blob/master/examples/binary-search-scene.mjs) uses stable index-based IDs and viewport-independent projection. Up to 32 cells wrap; larger arrays use a dense strip and suppress unreadable labels. Search takes O(log n) time and O(1) extra algorithm space. The demo validates and copies input in O(n), shares a frozen array across snapshots and stores O(n + log n) history data. The example is not part of the npm package and needs no new public export.

## Tree traversal

The example defines its own `node`, `edge` and `pointer` types. The pointer follows
tree edges through shared ancestors between visited nodes. The Renderer selector
switches between Canvas and SVG without restarting playback.
[tree-svg.mjs](https://github.com/urffin/algiviz/blob/master/examples/tree-svg.mjs) retains elements by ID, restores layer order
and removes stale elements even after seeking skips exit transitions.
No tree-specific algorithm or renderer is added to the package.

## Graph breadth-first search

Three pages share one application-owned BFS generator and the same
standard Player controls:

- [Detailed BFS](https://github.com/urffin/algiviz/blob/master/examples/graph.html)
  keeps the original custom /scene drawing: animated FIFO queue, distances beside
  vertices, start/target markers, processed checks and a moving examination dot.
- [Stock renderer BFS](https://github.com/urffin/algiviz/blob/master/examples/graph-player.html)
  demonstrates createGraphTrace and /canvas/graph; distance captions appear beside
  vertices when space permits, with full queue/distances retained in HTML.
- [BFS graph and queue](#bfs-graph-and-queue-in-one-player) adds a Canvas FIFO queue
  using /list and /canvas/list below the same stock graph drawing.

Choose a graph/start/optional target, then Apply. All three pages mark on enqueue,
complete the reachable component and restore one shortest path through parents.
The final path stays green. History supports seeking; generator mode offers
Previous within 32 retained source positions. Restart/mode changes retain applied
inputs, and speed survives Apply/mode changes. Shared timing is 650 ms per step,
1000 ms final hold, stock speeds 0.25–16× and a 16-request frame budget in streams.
Loops/parallel edges and edge-order tie-breaking are supported; directed/weighted
inputs are rejected by this undirected, unweighted example.

The GIF above depicts the detailed drawing with the earlier controls.
[The original comparison](bfs-graph-comparison.md) covers the detailed and
stock graph pages and records the migration measurements.
[Walkthrough](custom-graph-example.md) describes the shared state and controls.

## BFS graph and queue in one Player

Open [graph-queue.html](../examples/graph-queue.html) after a local build. The
three BFS pages share the algorithm, graph presets, start and target selection,
distance/counter summaries and playback settings.

| Page | Graph | Queue |
| --- | --- | --- |
| [Detailed BFS](../examples/graph.html) | Custom scene with start/target markers, processed checks and a moving edge-inspection dot | Custom queue animation in the same scene |
| [Stock graph BFS](../examples/graph-player.html) | Stock graph Canvas renderer with distance captions and a green path | Text |
| [BFS graph and queue](../examples/graph-queue.html) | Same stock graph view | Stock list Canvas renderer with linked nodes and a head pointer, plus the same text summary |

[The queue adapter](../examples/graph-queue-session.mjs) turns the BFS queue IDs
into a singly linked snapshot. Enqueue and dequeue each change the list in one
edit. Other traversal steps reuse the list snapshot. Both renderers take their
previous/current snapshots and the shared progress from the same Player frame,
with separate Canvas sizes. The empty queue stays visible beside the green path.
History seeks both views together; the generator's Previous button uses the
shared bounded window of 32 steps. Restart returns both views to the applied
start vertex.

The application code owns the queue projection and the two Canvas viewports.
The stock renderers and Player supply drawing, transitions and playback.
[Two panels in one Player](player-multiple-panels.md) explains how the views
share a snapshot and project the same frame.

## Edge contraction

The example uses the dynamic graph API introduced in 1.5.0. Build the repository
and open [graph-contraction.html](../examples/graph-contraction.html) through the local HTTP server.
The example contracts edge `AB` into vertex `A` using one
[`createDynamicGraphTrace`](graph-dynamic-topology.md) edit. The edit removes
`B` and `AB`, redirects `BC` from C–B to C–A and `BD` from B–D to A–D,
and preserves both edge IDs. The undirected edges `AC` and `BC` now run in
parallel. The final state marks `A`, `BC`, and `BD` in green.

Both [graph renderers](graph-api.md) use [`topologyTransitions`](graph-dynamic-canvas.md)
to fade the removed vertex and edge and crossfade the old and new routes.
Switch between Canvas and SVG during the edit to inspect the same frame.
Step backward or restart in either Player mode. Enable **Show B joining first**
to introduce B in a separate edit. The generator retains all four steps
(five with entry enabled). In Full history, pin B during its fade and drag
the slider. Its [tooltip](graph-api.md#node-geometry) follows B
until it disappears. Rewind to select it again.

Click or tap the dashed line BC to pin its [edge tooltip](renderers.md#picking-graph-edges).
The cyan dot tracks the chosen route. Halfway through the edit,
you can pick C–B and C–A separately. Once one route disappears, the pin follows
the other route with ID BC. Removing AB clears a pin on AB. With the graph
focused, use ↑ and ↓ for routes, ← and → for vertices, and Escape to clear.

## Kruskal’s minimum spanning tree

After building the repository and starting the local HTTP server, open
[kruskal.html](../examples/kruskal.html). Two Canvas views share one Player.
`createGraphTrace` keeps the weighted input topology fixed. A separate
`createDynamicGraphTrace` starts with all five vertices and adds each accepted
edge with the same ID. The renderer uses `topologyTransitions` to fade new
edges into the forest. The algorithm and its component tracking live in the
[example](../examples/kruskal.mjs).

AC, BC, BD and CE join separate components. AB and CD are skipped because
they would form cycles. Both views mark the final tree in green, with a total
weight of 13. Previous restores both views to the same step. Full history
also lets you seek within a transition, and Restart clears the forest in both
modes.

[Native Canvas checks](../test/kruskal-browser.html) run from the same HTTP server.
See [Two panels in one Player](player-multiple-panels.md) for snapshot assembly
and frame projection.

## Dijkstra’s shortest paths

After building locally, open [dijkstra.html](../examples/dijkstra.html). The
direct edge A → B first gives B a distance of 8. Relaxing C → B lowers it to 5
and moves B ahead of D in the priority queue. Seek back across that step to
restore the old edge, distance and queue order together. The example records
all three panels in one snapshot per step. [Example code](../examples/dijkstra.mjs) ·
[Browser checks](../test/dijkstra-browser.html).

## Graph depth-first search

Open [examples/dfs.html](https://github.com/urffin/algiviz/blob/master/examples/dfs.html) to compare DFS with BFS on the same
graph layouts. Choose a graph, start and optional target. Each explicit call frame
stores its next neighbor cursor; marking happens before entry. Returning pops the
finished call and resumes its parent. The stack contains the active branch only.

The default discovery order is A, B, D, G, E, C, F; return order is F, C, E, G, D, B, A.
The DFS tree path to F has 6 edges; BFS finds A → C → F with 2. DFS tree depth is not
a shortest distance. H is unreachable. Traversal finishes before reconstructing the
path. The example accepts simple undirected graphs; self-loops and parallel edges
are rejected. Neighbor order follows edge input order.

The fixed-capacity stack moves below the graph on narrow screens. Canvas uses
logical coordinates and DPR. Both modes share one immutable generator and the
[shared demo player](https://github.com/urffin/algiviz/blob/master/examples/demo-player.mjs); restart reuses applied inputs.
Generator playback is lazy, while history enables backward seeks. The traversal
uses O(V + E) time and O(V) auxiliary space; snapshot history has a separate
O(V(V + E)) upper bound. No graph API or built-in DFS is added to the package.


## Grid BFS shortest path

Open [examples/grid-player.html](../examples/grid-player.html) after a local build
and serve the repository root over HTTP. This separate page uses /grid,
/canvas/grid and Player; grid entries require 1.3.0 or newer.
The [earlier maze](../examples/maze.html), with seeded generation, BFS/DFS,
between-cell walls and custom drawing, remains unchanged. This example instead
uses blocked cells.

On the 5 × 7 grid, BFS finds a shortest path of 10 moves. Movement is north, east,
south or west, with unit cost. Cells are discovered on enqueue; search stops
when the target is dequeued. Captions d=N retain distances from the start.
Another neighbor order can select a different path of the same length. Two more
presets demonstrate an unreachable target and S=T: a zero-move path is one green
cell without a line. Coordinates are (row,column), counted from 1.

The [algorithm](../examples/grid-player-algorithm.mjs) owns obstacles, the queue
and parents. `createGridTrace` records immutable states and
`done({ result: { path } })`; `createGridRenderer` draws values, distance captions,
the line and green result.
The queue and complete path remain available in HTML independently of Canvas.

Player uses the shared 650 ms step / 1000 ms final-hold timing and its own
0.25–16× speeds. The generator retains 32 positions including the current one;
Previous replays snapshots without rerunning the search. History supports seeking,
including the path appearance. Restart creates a fresh queue and trace; changing
the grid/mode also starts again, preserving speed. Pagehide closes Player and the
viewport; BFcache restoration starts a new session. Input/limit validation precedes
session replacement. Shared example limits are 64 cells with history and 2000
with generators; visible presets contain 35 cells.

BFS itself needs O(N) work and memory. Copying O(N) data on each of O(N) steps
separately costs O(N²) work and full-history memory; a fixed generator window
retains O(N) data. Drawing has separate costs.
[1.3.0 release](release-1.3.md) ·
[Verification report](checks/grid-player-example-2026-11-20.json) ·
[Repeatable native checks](../test/grid-player-browser.html).
To repeat native acceptance and save its report:

```sh
npm run build
node scripts/test-grid-canvas-browser.mjs --report grid-bfs-native.json
```

The server prints its local address and chosen port. Open
`/test/grid-player-browser.html` there, or `/examples/grid-player.html` for the demo.

## Maze generation and pathfinding

Open [examples/maze.html](https://github.com/urffin/algiviz/blob/master/examples/maze.html). Choose seeded generation, then BFS or DFS on the same dimensions and seed; Apply loads that stage. Coordinates are one-based column,row. Restart and mode changes replay applied inputs, without reading draft controls. Generation always starts at the top-left and finishes the whole grid. Searches stop when the exit becomes current.

Randomized DFS uses versioned Mulberry32 and one Fisher–Yates shuffle per entered cell. It creates a connected tree with N−1 passages. Thus both searches restore its unique route. The 3×2 cycle preset demonstrates BFS's 1-transition route versus DFS's 5-transition route; the disconnected preset demonstrates No path. BFS marks on enqueue, uses NESW order and counts waiting cells without the current cell. DFS uses explicit suspended calls, with the current cell included in its stack.

The example reuses the shared demo player and its limits: **64 cells in history**, **2000 in generator mode**. The count is width × height, not a side length. A mode change above the history limit preserves the existing session and reports an error. Larger grids hide unreadable cell labels; the text previews at most 16 frontier entries.

The wall model, immutable generator, aggregate maze-grid object and drawing belong to the example. It uses only public /playback and /scene exports. Topology preparation and algorithm working space are O(N). Each animation snapshot copies O(N) data: full history uses O(N²) memory; lazy generator playback retains adjacent snapshots in O(N), but snapshot creation still costs O(N) per event. This is deliberately different from the website's packed/checkpointed history; its 201×201 UI limit does not apply here.

Sources: [algorithm](https://github.com/urffin/algiviz/blob/master/examples/maze-algorithm.mjs), [scene](https://github.com/urffin/algiviz/blob/master/examples/maze-scene.mjs), [shared-player integration](https://github.com/urffin/algiviz/blob/master/examples/maze-demo.mjs). The [website walkthrough](https://grundyjs.ru/algorithms/maze/) explains the guarantees, counters and search code. No npm API or release is added.
