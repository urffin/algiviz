// SVG output needs a DOM, but Canvas text metrics are optional.
export function createTextContext(baseline: "alphabetic" | "middle") {
    const cache = new WeakMap<Document, CanvasRenderingContext2D | null>();
    return (doc: Document) => {
        if (cache.has(doc)) return cache.get(doc)!;
        let context: CanvasRenderingContext2D | null = null;
        try {
            const candidate = doc.createElement?.("canvas")?.getContext?.("2d");
            if (candidate && typeof candidate.measureText === "function") {
                candidate.font = "12px sans-serif";
                candidate.textBaseline = baseline;
                if (baseline === "alphabetic") {
                    candidate.textAlign = "center";
                    candidate.direction = "ltr";
                    if ("fontKerning" in candidate) candidate.fontKerning = "none";
                }
                if (Number.isFinite(candidate.measureText("M")?.width)) context = candidate;
            }
        } catch {
            // Some SVG DOMs reject HTML elements or throw from getContext.
        }
        cache.set(doc, context);
        return context;
    };
}

export function replaceFrame(svg: SVGSVGElement, layer: DocumentFragment, width: number, height: number) {
    const box = svg.viewBox?.baseVal;
    if (!box || box.x || box.y || box.width !== width || box.height !== height) {
        svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    }
    svg.replaceChildren(layer);
}
