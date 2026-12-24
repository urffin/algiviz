# Array operations and Canvas

[README](../README.md) · [Русский](ru/array.md) · [Canvas and SVG renderers](renderers.md)

**Current reference:** [release status](current-api.md) · [U3 policy](api-compatibility.md). Dated checks below apply only to their recorded stages.

**Available since 1.0.0:** [result markers](array-result.md) support
`done({ result: [position] })` and stock green result rendering.

## User-defined algorithms


New applications use these entry points, which do not import bundled algorithms:

- `@grundyjs/algiviz/array`: array operations and generator definitions.
- `@grundyjs/algiviz/playback`: generic playback of any immutable states and events.
- `@grundyjs/algiviz/scene`: typed objects and user-provided visualizations.
- `@grundyjs/algiviz/canvas`: the ready-made array renderer.

You own the loops, conditions and operation order. No library registration or
changes to AlgiViz are required. For example, reversing an array:

```js
import { defineArrayAlgorithm, createArrayPlayer, createArrayTimeline } from "@grundyjs/algiviz/array";
import { createArrayRenderer } from "@grundyjs/algiviz/canvas";

const reverse = defineArrayAlgorithm(function* (array) {
    yield array.start();
    for (let i = 0; i < Math.floor(array.length / 2); i++) {
        yield array.highlight([i, array.length - 1 - i]);
        yield array.swap(i, array.length - 1 - i);
    }
    yield array.done();
});

const options = { stepDurationMs: 350, finalHoldMs: 1000 };
const ctx = canvas.getContext("2d");
const renderer = createArrayRenderer({ theme: "dark" });
const player = createArrayPlayer(reverse.iterate([1, 2, 3, 4]), {
    ...options,
    render: frame => renderer.render(ctx, frame)
});
// Your animation loop calls player.advance(deltaMs * speed).
// No calls while paused; advance(0) redraws after resizing.
// On teardown: cancel your animation loop and call player.dispose().

// Alternatively, retain history and seek:
const timeline = createArrayTimeline(reverse.steps([1, 2, 3, 4]), options);
renderer.render(ctx, timeline.sample(500));
```

`defineArrayAlgorithm` returns `iterate(values)` and `steps(values)`. Each
iterator owns a separate workspace and copies/validates input on the first
`next()`. `steps` collects the iterator into a frozen array. Yield every
operation immediately, begin with `start`, and end with `done`. Each operation
updates the workspace and returns an immutable snapshot; it does not draw.
The player invokes the supplied `render` initially and on every `advance` or `nextStep`.
Rendering errors close the iterator and propagate to the caller.
The [U1 contract](headless-reentrancy.md) gives createArrayPlayer the same
reentrancy rules as headless playback; implemented locally, not in released 0.16.0.

## Array operations

| Operation | Effect |
| --- | --- |
| `at(index)`, `held`, `length` | Read a frozen item, the held item or array length |
| `start(regions?)` | Emit initial state; call once |
| `compare(left, right)` | Highlight two positions and count one comparison; either position can be `"held"` |
| `highlight(positions)` | Highlight items for this step without changing counters |
| `swap(left, right, regions?)` | Exchange occupied positions; count two writes (non-adjacent swaps are supported) |
| `select(from, regions?)` | Hold an item and leave a hole; no counted writes |
| `shift(from, to, regions?)` | Move an item into the hole; count one write |
| `insert(to, regions?)` | Fill the hole with the held item; count one write |
| `pass(end, regions?)` | Describe a completed pass without changing items or counters |
| `done(options?)` | Finish; requires no held item; does not sort or infer sorted regions |

`regions` can contain `sortedPrefixLength` and `sortedSuffixLength`.
Omitted or explicitly `undefined` markers retain their previous values, including
when TypeScript's `exactOptionalPropertyTypes` is enabled. The author decides when regions
are sorted; AlgiViz validates their bounds but does not prove that claim. Positions
are zero-based; invalid positions, occupied destinations and invalid operation
order throw before mutating the workspace. `"held"` is accepted only by `compare`
and `highlight`; `swap` and `shift` require integer indices for both positions.
Read snapshots rather than modifying items yourself. `createArrayTrace(values)` exposes the same operations directly,
with immediate input validation, for authors writing their own generator wrapper.

## Array model guarantees

These guarantees describe snapshots produced by `createArrayTrace`, including
traces created through `defineArrayAlgorithm`. They do not validate arbitrary
handwritten objects supplied to a renderer or player.

### Fixed length and one held item

Input values must be finite numbers; sparse entries, `NaN` and infinities are
rejected. The input is copied. A trace has a fixed number of items: `length` and
`state.slots.length` remain equal to the original input length. Operations reorder
items but do not add/remove them or change their values.

`held` is either `null` or one item. `select` moves an occupied slot into `held`
and leaves `null` at that position. While an item is held, exactly one slot is
`null`; otherwise all slots are occupied. `shift` moves an occupied slot into
that hole, moving the hole to its source position. `insert` fills the hole with
the held item and resets `held` to `null`. Selecting another item while holding
one, swapping an empty position or calling `done` with a held item throws.

`insert` returns an existing held item; it does not insert a new value or grow
the array. An empty input is supported: emit `start` followed by `done` without
indexed operations. `pass(end)` takes a zero-based position, not a length or pass
count, so it cannot be called on an empty array.

### Stable identities and immutable snapshots

Every original item has an `id` unique within that trace. The identity stays with
the item through swaps, selection, shifts and insertion; equal numeric values
still have distinct IDs. Every original item occurs exactly once across occupied
`slots` and `held`. IDs are not globally unique across traces or restarts. When
combining several traces into one scene, the application must namespace their IDs.

Each successful operation returns a frozen step, event, state and `slots` array;
items and highlight ID arrays are frozen too. Later operations do not change
earlier snapshots. Items may be shared between snapshots because they are immutable.
The snapshots describe the state immediately after the operation; `index` starts
at zero and increases by one for each emitted step.

### Counters

`comparisons` and `writes` start at zero and accumulate within a trace:

| Operation | Comparisons | Writes |
| --- | --- | --- |
| `compare` | +1 | 0 |
| `swap` | 0 | +2 |
| `shift`, `insert` | 0 | +1 |
| `start`, `select`, `highlight`, `pass`, `done` | 0 | 0 |

`compare` records a comparison; it does not compute or return an ordering result.
The algorithm reads item values and decides what to do. Reads through `at`,
`held` and `length` emit no step and change no counters. Counters measure trace
operations, not literal JavaScript assignments: representing selection as a hole
does not count as an array write. Rejected operations preserve workspace items,
markers, counters and the next step index; the trace can continue afterwards.

### Sorted-region markers

`sortedPrefixLength = k` marks the first `k` positions; `sortedSuffixLength = k`
marks the last `k` positions. These are author-supplied annotations. The library
checks that a supplied length is an integer from `0` through `length`; it does
not compare values, prove sortedness or infer that an item is in its final place.

The prefix starts at `0`. The suffix may be absent until first assigned; treat
an absent suffix as `0`, as the Canvas renderer does. Omitted or explicitly
`undefined` input fields preserve their previous values; pass `0` to reset a
marker. Prefix and suffix are independent: decreasing them or allowing them to
overlap is permitted, and their sum is not required to be at most `length`.
The application is responsible for making these annotations meaningful.

Markers do not reorder items or affect counters. `pass` and `done` do not update
them unless `regions` is supplied. In particular, `done()` only completes the
trace: a reverse operation may finish successfully with unsorted values and
zero sorted markers. A sorting algorithm should explicitly mark the regions it
has established.

Insertion and bubble sort implementations live in [examples/algorithms.mjs](https://github.com/urffin/algiviz/blob/master/examples/algorithms.mjs).
The algorithms belong to the application; they require no changes to the library.

### Result markers

`ArrayDoneOptions extends SortedRegions` adds optional result positions to done.
For example, `done({ result: [min] })` records owned, frozen resultItemIds in the
final snapshot. The event stays done; no sortedness is asserted and counters
are unchanged. [] explicitly selects none; omission/undefined preserves the
legacy snapshot shape. Repeated positions resolve to unique IDs; the input is
not retained. Wrong collections/holes give TypeError and invalid positions give
RangeError, before state mutation. See the [contract](array-result.md) for
validation order and presentation guarantees. Library empty-array support stays
intact; the main quickstart deliberately uses a fixed nonempty input.

## Canvas rendering

Dispatcher reuse shipped in 0.14.0; [before/after measurements](array-dispatch-performance.md)
retain their original stage and do not imply universal speedups. This section
covers the public `/canvas` entry under the same U3 policy as `/array`.

`createArrayRenderer({ theme: "dark" | "light", colors?, itemLabel? })` returns a frozen
object with `render(ctx, frame, size?: ArrayRenderSize): void`. `createSortRenderer` is the identical
compatibility alias. A theme is required; missing or invalid themes throw
`TypeError` at creation. Omitting `colors` or passing `colors: undefined` uses
the theme defaults, including with `exactOptionalPropertyTypes`.

The renderer expects immutable `ArrayFrame` endpoints from one fixed-length
trace with stable IDs and unchanged item values. It does not validate every
invariant of arbitrary handwritten snapshots. It retains at most two projected
endpoints, so repeated drawing, reverse seeking and resizing need no reset.
Mutating retained snapshots is unsupported.

### Switching between Canvas and SVG

**Since 1.13.0.** Both factories implement the structural type
`Renderer<Target, F, Options = never>` from `/renderer`. Its method
`render(target, frame, size, options?)` draws a complete frame. `RenderSize`
contains logical `width` and `height`. The aliases `CanvasRenderer<F, Options>`
and `SvgRenderer<F, Options>` specify a 2D context and an SVG root respectively.
For a fixed backend, use the appropriate factory directly.

To change the backend at runtime, bind both renderers once. The
[demo](../examples/array-renderers-demo.mjs) uses a selector, but any application
code can call `setBackend`. Put the canvas and SVG in the same `.stage` inside
the player. Keep both in the document without `hidden` or `display: none`.

```css
.stage { position: relative; }
.stage canvas { display: block; width: 100%; }
.stage svg { position: absolute; inset: 0; width: 100%; height: 100%; }
```

```js
import { createArrayRenderer as forCanvas } from '@grundyjs/algiviz/canvas';
import { createArrayRenderer as forSvg } from '@grundyjs/algiviz/svg';
import { createRendererSwitch } from '@grundyjs/algiviz/renderer';
import { Player } from '@grundyjs/algiviz/player';

const options = {
    theme: 'dark',
    itemLabel: item => item.value === 5 ? 'five' : item.value === 4 ? '' : undefined
};
const view = createRendererSwitch({
    canvas: { element: canvas, renderer: forCanvas(options) },
    svg: { element: svg, renderer: forSvg(options) },
    initial: 'canvas',
    size: { width: 720, height: 360 }
});

const player = new Player(host, {
    viewport: stage, stepHistory: () => steps,
    stepDurationMs: 650, finalHoldMs: 1000, render: view.render
});
player.start();
view.setBackend('svg');
```

The switch uses a DOM canvas with a 2D context even when SVG is selected.
It keeps the canvas measurable, manages visibility and `aria-hidden`, and uses
[CanvasViewport](canvas-viewport.md) for sizing and pixel ratio changes.
The default `backend` is `'canvas'`. The switch draws only the selected surface.
It retains the latest frame and its options by reference. Keep both immutable.
Changing the backend or calling `view.redraw()` replays that frame without
advancing the source or triggering another Player render. If the container has
no width, drawing waits until the next measurable resize.
Call `view.dispose()` alongside `player.dispose()` to stop observation and
release the frame.

A fixed size preserves the logical aspect ratio. For a responsive Grid pass
`size: (width, frame) => ({ width, height: width * frame.current.grid.rows / frame.current.grid.columns })`.
Both dimensions must be positive and finite. For Tree use
`view.render(frame, { doubleOutlineNodeIds: ['n1'] })`. These options are reused on
resize and switch until the next `render` call.

Use a dedicated `<svg>` root. Calling `render(svg, frame, size)` sets a
zero-origin `viewBox` and replaces the root's children on every draw.
The application controls CSS dimensions. Omitting `size` uses the width
and height of the current `viewBox`. A zero width or height clears the SVG.

Drawing needs an SVG DOM. Pass an explicit size if the DOM lacks
`viewBox.baseVal`. SVG labels are inserted as plain text. A detached Canvas measures text
widths and baselines. When a 2D context is unavailable, the SVG uses a
central baseline without width fitting. Use CSS colors and preserve the
layout aspect ratio on both surfaces.

### Shared array layout

Both renderers expose `layout(frame, size)`. It returns an `ArrayLayout`
in logical coordinates or `null` for zero width or height. It requires both
dimensions and works without a DOM.

A direct call to `createArrayRenderer(options)` always returns a renderer with
`layout`. The Canvas type `ReturnType<typeof createArrayRenderer>` keeps it
optional so a 1.12.1 test double can still implement just `render`. This also
applies to the `createSortRenderer` alias.

The layout includes the background, title, optional empty message, bars in
paint order and statistics. Each bar has an ID, rectangle, fill and nullable
`label` and `index`. The value moves with the bar while the index stays at
the destination slot. Text coordinates use a middle baseline. Center bar
labels and left-align the remaining text. Use `fontSize` and the optional
`maxWidth` in the same logical units. Both `layout` and `render` evaluate
`itemLabel` for visible cells on each call.

### Drawing and coordinates

Both `render(ctx, frame)` and `render(ctx, frame, undefined)` use
`ctx.canvas.width` and `height` in bitmap pixels with a temporary identity transform.
The application owns the bitmap size, CSS size and pixel density.
For recording, use a canvas with fixed export dimensions.

**Since 1.13.0.** The optional third argument accepts an `ArrayRenderSize`
with numeric `width` and `height`. All layout decisions use these logical
dimensions. The renderer scales each axis independently to fill the bitmap,
replacing any inherited transform for the duration of the draw. Match the
aspect ratios to avoid stretching.

```js
const size = viewport.resize(width => width / 2);
if (size) renderer.render(viewport.context, frame, { width: 720, height: 360 });
```

For layout in CSS pixels, pass the non-null result of
[`viewport.resize`](canvas-viewport.md) directly as the third argument.
Fractional dimensions are supported. Missing or nonnumeric dimensions throw
`TypeError`. Negative or nonfinite dimensions and unrepresentable scale
factors throw `RangeError`. A zero width or height skips drawing.

Positions between slots use smoothstep `p * p * (3 - 2 * p)`, where `p` is frame
progress. Negative values use magnitude for bar height and retain their sign in
labels; this is not a signed-axis plot. Events, counters, held status and sorted
markers come from `current` and are not interpolated. Colors take precedence in
this order: held, active, result, sorted, ordinary bar.

Within `save`/`restore`, rendering sets the transform described above, `globalAlpha = 1`,
`globalCompositeOperation = "source-over"`, `filter = "none"`, a transparent
shadow color, and zero shadow blur/offsets. It also sets the fill/text styles it
uses. Caller settings are restored even when drawing throws. This is not a
guarantee of independence from every possible Canvas setting: provide a context
without a restricting clip. Rendering preserves an inherited clip; it does not
call `reset()` to remove it.

For positive bitmap and layout dimensions, progress must be finite and in `[0, 1]`; otherwise
`RangeError` is thrown before drawing or changing context settings. A zero-sized
bitmap is a no-op, even for invalid progress. Canvas errors propagate, and
restoring settings does not undo pixels already drawn by a failing Canvas call.
Exact error messages are not a stable contract.

Rendering does not start an animation loop, consume algorithm steps, resize the
canvas or record video. It has no `dispose` method. Large arrays still require
per-frame scene processing and drawing; generator playback is not an FPS or
constant-allocation guarantee.

### Array scene adapter

`arrayScene(snapshot)` creates a `Scene<ArrayObjects>` with `bar` objects whose
data contains `item`, `index` and `held`. Occupied slots keep their original IDs;
the held item uses the index of the hole. Scene wrappers, objects and data are
frozen, while `item` is retained by reference. The adapter does not clone or
deep-freeze handwritten items or validate duplicate IDs. Keep the trace
invariants above and namespace IDs when combining traces.

Use this adapter with your own `bar` handler and `createSceneRenderer` from
[`/scene`](scene.md) when you need different drawing. `/canvas` can be imported
without a browser at runtime, but its declarations require DOM types because
they reference `CanvasRenderingContext2D`.

### Custom item labels

Since 1.6.0, both `createArrayRenderer` and its alias `createSortRenderer`
accept `itemLabel?: (this: void, item: Item) => string | undefined`. The renderer
captures the function at creation and passes the immutable item being drawn.
Omit the option or return `undefined` to display `String(item.value)`.
Return `""` to hide the value label while keeping its slot index.

```js
import { createArrayTrace } from '@grundyjs/algiviz/array';
import { createArrayRenderer } from '@grundyjs/algiviz/canvas';

const trace = createArrayTrace([2, 2, 1]);
const [a, b] = trace.start().state.slots;
const labels = new Map([[a.id, '2a'], [b.id, '2b']]);
const renderer = createArrayRenderer({ theme: 'dark', itemLabel: item => labels.get(item.id) });
```

Look up labels by item ID to keep them attached to the same bar during a
swap, including intermediate and replayed frames. On Restart, derive labels
from the new session's initial items using the same rule. Labels follow the
existing bar geometry and text width limit. Bars and their labels can overlap
during an exchange. Under 24 layout units per cell (bitmap pixels by default), the renderer skips item
and index labels and does not call `itemLabel`.

A non-function option other than `undefined` throws `TypeError` at creation.
A return value other than a string or `undefined` throws `TypeError` during
rendering. Exceptions from the function propagate unchanged, and the renderer
restores the Canvas settings through its existing `save`/`restore` contract.

### Custom array colors

The renderer accepts partial palette overrides on both `createArrayRenderer`
and its compatible alias `createSortRenderer`:

```ts
import { createArrayRenderer, type ArrayPaletteOverrides } from '@grundyjs/algiviz/canvas';
const colors: ArrayPaletteOverrides = { background: '#ffffff', text: '#182230', active: '#e87900' };
const renderer = createArrayRenderer({ theme: 'light', colors });
renderer.render(ctx, currentFrame);
```

`ArrayPalette` retains its six original string roles: `background` (full canvas), `text`
(all labels), `bar` (ordinary bars), `sorted` (sorted prefix/suffix), `active`
(highlighted/compared/moved items), and `held` (the held item, taking precedence
over active and sorted). `ArrayPaletteOverrides` is its partial form;
`ArrayRendererOptions` describes the options object. Values are Canvas color
strings, passed through without CSS validation. Omitted or undefined roles use
the selected theme. Existing theme-only calls and default colors are unchanged.

Overrides are copied when creating a renderer. Changing the input object later
has no effect. To switch theme or palette, create a new renderer and render the
same current frame. This changes colors only, not playback, snapshots, layout or
bitmap/DPR handling. Try the theme presets, six color inputs and reset control
in [Sorting lab](https://github.com/urffin/algiviz/blob/master/examples/index.html).

The additional optional result role controls result color (light #047857,
dark #34d399). Use colors.result for an independent override; existing six-role
palettes remain valid.
