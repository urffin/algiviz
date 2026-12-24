import { createRendererSwitch } from '@grundyjs/algiviz/renderer';
import { createArrayRenderer as createCanvasArrayRenderer } from '@grundyjs/algiviz/canvas';
import { createArrayRenderer as createSvgArrayRenderer } from '@grundyjs/algiviz/svg';

function itemLabel(item) {
    if (item.value === 5) return 'five';
    if (item.value === 4) return '';
    return undefined;
}

export function createArrayView(canvas, svg, initial = 'canvas') {
    const options = { theme: 'dark', colors: { text: '#e5e7eb' }, itemLabel };
    return createRendererSwitch({
        canvas: { element: canvas, renderer: createCanvasArrayRenderer(options) },
        svg: { element: svg, renderer: createSvgArrayRenderer(options) },
        size: svg.viewBox.baseVal,
        initial
    });
}
