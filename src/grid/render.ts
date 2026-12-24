import type { RenderSize } from "../renderer/types.js";
import type { GridCellView, GridSnapshot, GridFrame } from "./types.js";
import { record, text } from "./validation.js";
import { gridSnapshot, gridViews } from "./state.js";
import { dimension, finite, gridLayout, gridRoutes, type GridGeometry, type GridRoute } from "./layout.js";
import { gridText, type GridMeasure, type GridText } from "./text.js";

export interface GridPalette {
    readonly background: string;
    readonly cell: string;
    readonly border: string;
    readonly text: string;
    readonly caption: string;
    readonly active: string;
    readonly visited: string;
    readonly queued: string;
    readonly result: string;
    readonly resultText: string;
    readonly path: string;
}
export interface GridCellPresentation {
    readonly label?: string | undefined;
    readonly color?: string | undefined;
}
export interface GridRendererOptions<Value = unknown> {
    readonly theme: "light" | "dark";
    readonly colors?: { readonly [K in keyof GridPalette]?: string | undefined } | undefined;
    readonly roleColors?: Readonly<Record<string, string>> | undefined;
    readonly cellGap?: number | undefined;
    readonly presentCell?: ((this: void, cell: GridCellView<Value>, snapshot: GridSnapshot<Value>) => GridCellPresentation | undefined) | undefined;
    readonly cellCaptions?: "auto" | "hidden" | undefined;
    readonly path?: "visible" | "hidden" | undefined;
}
export interface GridRenderSize extends RenderSize {}

export interface GridPlan {
    colors: GridPalette;
    geometry: GridGeometry | null;
    fills: readonly string[];
    routes: readonly GridRoute[];
    measure(measureText: GridMeasure): {
        texts: readonly (GridText & { color: string })[];
        holes: readonly { left: number; top: number; width: number; height: number }[];
    };
}

const palettes: Readonly<Record<"light" | "dark", GridPalette>> = {
    light: { background: "#f8fafc", cell: "#e2e8f0", border: "#94a3b8", text: "#0f172a", caption: "#475569",
        active: "#fbbf24", visited: "#94a3b8", queued: "#c4b5fd", result: "#047857", resultText: "#ffffff", path: "#1d4ed8" },
    dark: { background: "#101827", cell: "#334155", border: "#64748b", text: "#f1f5f9", caption: "#cbd5e1",
        active: "#fbbf24", visited: "#64748b", queued: "#a78bfa", result: "#34d399", resultText: "#052e16", path: "#fbbf24" }
};

/** Validate endpoints before inspecting the target. A zero bitmap skips presenters and measurement. */
export function createGridRendererFor<Value, Target>(options: GridRendererOptions<Value>,
    draw: (target: Target, size: GridRenderSize, prepare: () => GridPlan) => void) {
    const fields = record(options, ["theme", "colors", "roleColors", "cellGap", "presentCell", "cellCaptions", "path"], ["theme"]);
    if (fields.theme !== "light" && fields.theme !== "dark") throw new TypeError("Grid renderer theme must be light or dark");
    const colors = { ...palettes[fields.theme] }, keys = Object.keys(colors) as (keyof GridPalette)[];
    if (fields.colors !== undefined) {
        const overrides = record(fields.colors, keys, []);
        for (const key of keys) if (overrides[key] !== undefined) colors[key] = text(overrides[key], true);
    }
    const roles = new Map<string, string>();
    if (fields.roleColors !== undefined) {
        record(fields.roleColors, [], []);
        const names = Object.getOwnPropertyNames(fields.roleColors), overrides = record(fields.roleColors, names);
        for (const name of names) roles.set(text(name, true), text(overrides[name], true));
    }
    const gap = fields.cellGap === undefined ? 0.1 : dimension(fields.cellGap);
    if (fields.presentCell !== undefined && typeof fields.presentCell !== "function") throw new TypeError("Grid presenter must be a function");
    const presenter = fields.presentCell as GridRendererOptions<Value>["presentCell"];
    if (fields.cellCaptions !== undefined && fields.cellCaptions !== "auto" && fields.cellCaptions !== "hidden") throw new TypeError("Grid captions must be auto or hidden");
    if (fields.path !== undefined && fields.path !== "visible" && fields.path !== "hidden") throw new TypeError("Grid path must be visible or hidden");
    const captions = fields.cellCaptions !== "hidden", paths = fields.path !== "hidden";

    function prepare(previous: GridSnapshot<Value>, current: GridSnapshot<Value>, progress: number,
        width: number, height: number): GridPlan {
        const geometry = gridLayout(current.grid, width, height, gap), views = geometry ? gridViews(current) : [];
        const presentations = views.map(view => {
            const value = presenter ? presenter(view, current) : undefined;
            const output = value === undefined ? { label: undefined, color: undefined } : record(value, ["label", "color"], []);
            return { label: output.label === undefined ? undefined : text(output.label),
                color: output.color === undefined ? undefined : text(output.color, true) };
        });
        const fills = views.map((view, i) => {
            if (view.result) return colors.result;
            const custom = view.role === null ? undefined : roles.get(view.role);
            if (custom !== undefined) return custom;
            if (view.role === "active" || view.role === "visited" || view.role === "queued") return colors[view.role];
            return presentations[i]!.color ?? colors.cell;
        });
        const routes = geometry && paths ? gridRoutes(previous.result?.path ?? [], current.result?.path ?? [], geometry, current.grid.columns, progress) : [];
        function measure(measureText: GridMeasure) {
            const labels = presentations.map(p => p.label);
            const captionsByCell = views.map(v => captions ? v.caption : null);
            const texts = geometry ? gridText(measureText, geometry, labels, captionsByCell).map(item => ({
                ...item, color: views[item.cellIndex]!.result ? colors.resultText : item.caption ? colors.caption : colors.text
            })) : [];
            const holes = texts.map(t => ({ left: finite(t.box.left - 1), top: finite(t.box.top - 1),
                width: finite(t.box.right - t.box.left + 2), height: finite(t.box.bottom - t.box.top + 2) }));
            return { texts, holes };
        }
        return { colors, geometry, fills, routes, measure };
    }

    let busy = false;
    return Object.freeze({
        render<Event>(target: Target, frame: GridFrame<Value, Event>, size: GridRenderSize): void {
            if (busy) throw new Error("Grid renderer cannot be controlled recursively");
            busy = true;
            try {
                const dimensions = record(size, ["width", "height"]), width = dimension(dimensions.width), height = dimension(dimensions.height);
                const input = record(frame, ["progress", "previous", "current"]), progress = dimension(input.progress);
                if (progress > 1) throw new RangeError("Grid progress must be between zero and one");
                const previous = gridSnapshot<Value>(input.previous), current = gridSnapshot<Value>(input.current);
                if (previous.grid.rows !== current.grid.rows || previous.grid.columns !== current.grid.columns) throw new RangeError("Grid endpoint shapes must match");
                draw(target, { width, height }, () => prepare(previous, current, progress, width, height));
            } finally { busy = false; }
        }
    });
}
