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

// SVG's central baseline differs from Canvas's middle. Measure in logical units.
export function baselineOffset(context: CanvasRenderingContext2D): number {
    const middle = context.measureText("M");
    if (Number.isFinite(middle.alphabeticBaseline)) return -middle.alphabeticBaseline;
    context.textBaseline = "alphabetic";
    const ascent = context.measureText("M").actualBoundingBoxAscent;
    context.textBaseline = "middle";
    return ascent - middle.actualBoundingBoxAscent;
}

export function createLabelMeasure() {
    const contextFor = createTextContext("alphabetic");
    return (doc: Document) => {
        const context = contextFor(doc);
        return (value: string, font: number) => {
            if (!context) return { width: Array.from(value).length * font * 0.65 };
            context.font = `${font}px sans-serif`;
            return context.measureText(value);
        };
    };
}

export function createSvgLayer(doc: Document) {
    const layer = doc.createDocumentFragment();
    function add<Tag extends keyof SVGElementTagNameMap>(tag: Tag,
        attributes: Record<string, string | number>, parent: ParentNode = layer) {
        const node = doc.createElementNS("http://www.w3.org/2000/svg", tag);
        for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value));
        parent.append(node);
        return node;
    }
    return { add, layer };
}

// Keep references stable across redraws and distinct across SVG roots.
export function createClipId(prefix: string) {
    let nextClip = 0;
    const ids = new WeakMap<SVGSVGElement, string>();
    return (svg: SVGSVGElement) => {
        let id = ids.get(svg);
        if (!id) {
            do { id = `algiviz-${prefix}-${++nextClip}`; } while (svg.ownerDocument.getElementById?.(id));
            ids.set(svg, id);
        }
        return id;
    };
}

// SVG DOMs without a 2D context can still reserve space for labels.
export function estimatedMetrics(baseFont: string) {
    return {
        font: baseFont,
        measureText(text: string) {
            const size = Number(/([\d.]+)px/.exec(this.font)?.[1]) || 12;
            const width = Array.from(text).length * size * 0.65;
            return { width, actualBoundingBoxLeft: width / 2, actualBoundingBoxRight: width / 2,
                actualBoundingBoxAscent: size / 2, actualBoundingBoxDescent: size / 2 };
        }
    };
}
