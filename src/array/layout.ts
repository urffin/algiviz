import type { RenderSize } from "../renderer/types.js";
import type { Item, ArraySnapshot } from "./types.js";
import type { ArrayFrame } from "./timeline.js";
import { createSceneRenderer, createSceneProjector, type Scene, type ObjectTransition, type SceneObject } from "../scene/index.js";

export type ArrayObjects = { bar: { item: Item; index: number; held: boolean } };

/** Adapts immutable array snapshots; freezes scene wrappers but retains Item references. */
export function arrayScene(state: ArraySnapshot): Scene<ArrayObjects> {
    return Object.freeze({
        objects: Object.freeze(
            [...positions(state)].map(([id, data]) =>
                Object.freeze({ id, type: "bar" as const, data: Object.freeze(data) })
            )
        )
    });
}

/** CSS color strings for the semantic roles in the array renderer. */
export interface ArrayPalette {
    readonly background: string;
    readonly text: string;
    readonly bar: string;
    readonly sorted: string;
    /** Optional for compatibility with existing six-role palettes. */
    readonly result?: string | undefined;
    readonly active: string;
    readonly held: string;
}
/** Overrides are copied at renderer creation; omitted roles retain the theme color. */
export type ArrayPaletteOverrides = { readonly [Role in keyof ArrayPalette]?: ArrayPalette[Role] | undefined };
export interface ArrayRendererOptions {
    readonly theme: "light" | "dark";
    readonly colors?: ArrayPaletteOverrides | undefined;
    /** Label for a visible item. Return undefined for the numeric label or "" to hide it. */
    readonly itemLabel?: ((this: void, item: Item) => string | undefined) | undefined;
}

/** Logical dimensions of the drawing area. */
export interface ArrayRenderSize extends RenderSize {}

function positions(state: ArraySnapshot): Map<string, { item: Item; index: number; held: boolean }> {
    const result = new Map<string, { item: Item; index: number; held: boolean }>();
    state.slots.forEach((item, index) => {
        if (item) result.set(item.id, { item, index, held: false });
    });
    if (state.held) result.set(state.held.id, { item: state.held, index: state.slots.indexOf(null), held: true });
    return result;
}

type DrawBar = (transition: ObjectTransition<SceneObject<ArrayObjects>>) => void;

export interface ArrayLabelLayout {
    readonly text: string;
    readonly x: number;
    readonly y: number;
    readonly fontSize: number;
    readonly maxWidth?: number;
}

export interface ArrayBarLayout {
    readonly id: string;
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
    readonly fill: string;
    readonly label: ArrayLabelLayout | null;
    readonly index: ArrayLabelLayout | null;
}

export interface ArrayLayout extends ArrayRenderSize {
    readonly background: string;
    readonly textColor: string;
    readonly title: ArrayLabelLayout;
    readonly empty: ArrayLabelLayout | null;
    readonly bars: readonly ArrayBarLayout[];
    readonly stats: ArrayLabelLayout;
}

export function dimensions(size: ArrayRenderSize): ArrayRenderSize {
    if (!size || typeof size !== "object") throw new TypeError("Expected an array render size");
    const { width, height } = size;
    if (typeof width !== "number" || typeof height !== "number")
        throw new TypeError("Array dimensions must be numbers");
    if (!Number.isFinite(width) || !Number.isFinite(height) || width < 0 || height < 0)
        throw new RangeError("Array dimensions must be finite and nonnegative");
    return { width, height };
}

export function checkProgress(progress: number): void {
    if (!Number.isFinite(progress) || progress < 0 || progress > 1)
        throw new RangeError("Array frame progress must be between zero and one");
}

const palettes = {
    dark: {
        background: "#101827",
        text: "#f1f5f9",
        bar: "#94a3b8",
        sorted: "#34d399",
        result: "#34d399",
        active: "#fbbf24",
        held: "#c4b5fd"
    },
    light: {
        background: "#f8fafc",
        text: "#0f172a",
        bar: "#475569",
        sorted: "#047857",
        result: "#047857",
        active: "#b45309",
        held: "#7c3aed"
    }
};

export function createArrayLayout(options: ArrayRendererOptions) {
    const theme = options?.theme;
    if (theme !== "light" && theme !== "dark") throw new TypeError("Array renderer theme must be light or dark");
    const colors = { ...palettes[theme] };
    for (const key of Object.keys(colors) as (keyof ArrayPalette)[]) {
        const color = options.colors?.[key];
        if (color !== undefined) colors[key] = color;
    }
    const itemLabel = options.itemLabel;
    if (itemLabel !== undefined && typeof itemLabel !== "function") {
        throw new TypeError("Array itemLabel must be a function");
    }
    const arrange = createArrangement(colors, itemLabel);
    function layout(frame: ArrayFrame, size: ArrayRenderSize): ArrayLayout | null {
        const area = dimensions(size);
        if (!area.width || !area.height) return null;
        checkProgress(frame.progress);
        return arrange(frame, area);
    }
    return { layout, arrange };
}

function createArrangement(colors: ArrayPalette & { result: string }, itemLabel: ArrayRendererOptions["itemLabel"]) {
    const projectFrame = createSceneProjector(arrayScene);
    const sceneRenderer = createSceneRenderer<ArrayObjects, DrawBar, ArrayFrame["event"]>({
        bar(draw, transition) { draw(transition); }
    });

    return (frame: ArrayFrame, { width, height }: ArrayRenderSize): ArrayLayout => {
        const projected = projectFrame(frame);
        const { current, event, progress } = frame;
        const count = current.slots.length;
        const margin = Math.min(32, width * 0.05);
        const cell = (width - 2 * margin) / Math.max(count, 1);
        const barWidth = cell * 0.7;
        const available = height * 0.48;
        let maxMagnitude = 1;
        for (const { data } of projected.current.objects) maxMagnitude = Math.max(maxMagnitude, Math.abs(data.item.value));
        const baseline = height * 0.69;
        const fontSize = Math.max(9, Math.min(20, cell * 0.45, width * 0.035));
        const p = progress * progress * (3 - 2 * progress);
        const resultIds = current.resultItemIds === undefined ? undefined : new Set(current.resultItemIds);
        const bars: ArrayBarLayout[] = [];
        sceneRenderer.render(transition => {
            const object = transition.current ?? transition.previous!;
            const { id, data: next } = object;
            const from = transition.previous?.data.index ?? next.index;
            const x = margin + (from + (next.index - from) * p + 0.5) * cell;
            const barHeight = Math.max(4, (Math.abs(next.item.value) / maxMagnitude) * available);
            const y = baseline - barHeight;
            const active = event.type === "highlight" ? event.itemIds.includes(id)
                : event.type === "compare" || event.type === "swap" ? id === event.leftId || id === event.rightId
                : "itemId" in event && event.itemId === id;
            const sorted = next.index < current.sortedPrefixLength || next.index >= count - (current.sortedSuffixLength ?? 0);
            const fill = next.held ? colors.held : active ? colors.active : resultIds?.has(id) ? colors.result
                : sorted ? colors.sorted : colors.bar;

            let label = null, index = null;
            if (cell >= 24) {
                const text = itemLabel?.(next.item);
                if (text !== undefined && typeof text !== "string") {
                    throw new TypeError("Array itemLabel must return a string or undefined");
                }
                // The value moves with the item, the index stays at the destination slot.
                if (text !== "") label = {
                    text: text ?? String(next.item.value), x, y: y - fontSize, fontSize, maxWidth: cell * 0.95
                };
                index = { text: String(next.index), x: margin + (next.index + 0.5) * cell, y: baseline + height * 0.06, fontSize };
            }
            bars.push({ id, x: x - barWidth / 2, y, width: barWidth, height: barHeight, fill, label, index });
        }, projected);

        const titleSize = Math.max(12, Math.min(24, width * 0.045));
        return {
            width, height, background: colors.background, textColor: colors.text, bars,
            title: { text: `AlgiViz · ${event.type} · ${frame.stepIndex}`, x: margin, y: height * 0.07, fontSize: titleSize },
            empty: count ? null : { text: "Empty array", x: margin, y: baseline, fontSize: titleSize },
            stats: {
                text: `Comparisons: ${current.comparisons} · Writes: ${current.writes}`,
                x: margin, y: height * 0.9, fontSize: Math.max(11, Math.min(18, width * 0.03)), maxWidth: width - margin * 2
            }
        };
    };
}
