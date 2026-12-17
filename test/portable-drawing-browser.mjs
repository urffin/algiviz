import { createGraphRenderer as canvasGraph } from '@grundyjs/algiviz/canvas/graph';
import { createGraphRenderer as svgGraph } from '@grundyjs/algiviz/svg/graph';
import { createTreeRenderer as canvasTree } from '@grundyjs/algiviz/canvas/tree';
import { createTreeRenderer as svgTree } from '@grundyjs/algiviz/svg/tree';
import { rotation } from './tree-canvas-fixtures.mjs';
import { graphFrames } from './graph-canvas-fixtures.mjs';

export function checkDrawing(check) {
    const surfaces = [
        ['Graph', canvasGraph, svgGraph, graphFrames().motion],
        ['Tree', canvasTree, svgTree, rotation().frame],
    ];
    const calls = [];
    function checkTarget({ raw }, part) {
        if (raw === ctx) {
            raw.fillRect(0, 0, 1, 1);
        } else if (raw instanceof SVGGElement && raw.hasAttribute('data-' + part)) {
            raw.setAttribute('data-native', part);
        } else {
            throw Error('Unexpected painter.raw for ' + part);
        }
    }
    const settings = {
        theme: 'dark',
        drawNode({ painter, center, radius, drawDefault }) {
            checkTarget(painter, 'node');
            calls.push(['node', center, radius]);
            painter.rect({ ...center, width: radius, height: 3, fill: '#68dbb3' });
            drawDefault();
            painter.circle({ x: center.x, y: center.y - 9, radius: 2, fill: 'pink' });
            painter.text({ x: center.x + radius + 1, y: center.y, text: '<&>', fill: 'white', align: 'left' });
        },
        drawEdge({ painter, curve: [a, b, c, d], drawStroke, drawArrow }) {
            checkTarget(painter, 'edge');
            calls.push(['edge', a, b, c, d]);
            painter.line({ x1: a.x, y1: a.y, x2: d.x, y2: d.y, stroke: '#68dbb3' });
            drawStroke({ dash: [4, 2] });
            drawArrow?.();
            painter.path({ commands: [['M', a.x, a.y], ['Q', b.x, b.y, c.x, c.y]], stroke: 'orange' });
            painter.polygon({ points: [a, b, d], fill: 'pink' });
        },
    };
    const size = { width: 640, height: 400 };
    const canvas = Object.assign(document.createElement('canvas'), size);
    const ctx = canvas.getContext('2d');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    document.body.append(svg);
    try {
        for (const [name, canvasFactory, svgFactory, frame] of surfaces) {
            const bitmap = canvasFactory(settings), vector = svgFactory(settings);
            const render = p => {
                const state = frame(p);
                bitmap.render(ctx, state, size);
                const expected = JSON.stringify(calls.splice(0));
                vector.render(svg, state, size);
                check(JSON.stringify(calls.splice(0)) === expected, name + ' / identical node and edge callback geometry at ' + p);
                check(svg.querySelector('[data-native="node"]') && svg.querySelector('[data-native="edge"]'),
                    name + ' / painter.raw targets the context or current SVG group at ' + p);
                const label = svg.querySelector('[data-node] text');
                check(label?.textContent === '<&>' && label.getBBox().width > 0 &&
                    svg.querySelector('[data-node] rect + circle + circle') &&
                    svg.querySelector('[data-edge] line + path[stroke-dasharray="4 2"]') &&
                    svg.querySelector('[data-edge] path[stroke="orange"] + polygon'),
                    name + ' / six portable drawing methods at ' + p);
                return { pixels: canvas.toDataURL(), markup: svg.innerHTML };
            };
            const before = render(.5);
            render(1);
            const replay = render(.5);
            check(before.pixels === replay.pixels && before.markup === replay.markup, name + ' / portable drawings replay exactly');
        }
    } finally { svg.remove(); }
}
