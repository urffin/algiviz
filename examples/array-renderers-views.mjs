import { createArrayRenderer as createCanvasArrayRenderer } from '@grundyjs/algiviz/canvas';
import { createArrayRenderer as createSvgArrayRenderer } from '@grundyjs/algiviz/svg';

function itemLabel(item) {
    if (item.value === 5) return 'five';
    if (item.value === 4) return '';
    return undefined;
}

export function createArrayViews(viewport, svg) {
    const options = { theme: 'dark', colors: { text: '#e5e7eb' }, itemLabel };
    const canvasRenderer = createCanvasArrayRenderer(options);
    const svgRenderer = createSvgArrayRenderer(options);
    const size = svg.viewBox.baseVal;
    return {
        Canvas(frame) {
            if (viewport.resize(width => width * size.height / size.width)) {
                canvasRenderer.render(viewport.context, frame, size);
            }
        },
        SVG(frame) { svgRenderer.render(svg, frame, size); }
    };
}
