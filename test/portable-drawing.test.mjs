import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createGraphRenderer as canvasGraph } from '@grundyjs/algiviz/canvas/graph';
import { createGraphRenderer as svgGraph } from '@grundyjs/algiviz/svg/graph';
import { createTreeRenderer as canvasTree } from '@grundyjs/algiviz/canvas/tree';
import { createTreeRenderer as svgTree } from '@grundyjs/algiviz/svg/tree';
import { graphFrames, size } from './graph-canvas-fixtures.mjs';
import { rotation } from './tree-canvas-fixtures.mjs';
import { recording } from './graph-canvas-context.mjs';
import { svgRoot } from './svg-root.mjs';

const cases = [
    ['Graph', canvasGraph, svgGraph, graphFrames().motion],
    ['Tree', canvasTree, svgTree, rotation().frame],
];

// One pair of callbacks for all four factories. The decorations use only portable methods.
const options = {
    theme: 'dark',
    drawNode({ painter, center, radius, drawDefault }) {
        painter.rect({ ...center, width: radius, height: 6, fill: 'pink' });
        drawDefault();
        painter.circle({ x: center.x + radius, y: center.y, radius: 3, fill: 'orange', stroke: 'red' });
        painter.text({ ...center, text: '<&>', font: 'bold 14px serif', fill: 'purple', align: 'left' });
    },
    drawEdge({ painter, curve, drawStroke, drawArrow }) {
        assert.ok(Object.isFrozen(curve) && curve.every(Object.isFrozen));
        const [a, b, c, d] = curve;
        painter.line({ x1: a.x, y1: a.y, x2: d.x, y2: d.y, stroke: 'gold', lineWidth: 3, dash: [3, 5] });
        drawStroke({ dash: [6, 4] });
        drawArrow?.();
        painter.path({ commands: [['M', a.x, a.y], ['L', b.x, b.y], ['Q', b.x, b.y, c.x, c.y],
            ['C', b.x, b.y, c.x, c.y, d.x, d.y], ['Z']], stroke: 'lime' });
        painter.polygon({ points: [a, b, d], fill: 'navy' });
    }
};

for (const [name, canvasFactory, svgFactory, frame] of cases) {
    test(name + ': one pair of callbacks, six primitives and stable replay without a Canvas in the SVG DOM', () => {
        const canvas = canvasFactory(options), svg = svgFactory(options), root = svgRoot();
        const render = p => {
            const target = recording(1280, 800), state = structuredClone(target.state);
            const current = frame(p);
            canvas.render(target.ctx, current, size);
            assert.deepEqual(target.state, state);
            svg.render(root, current, size);
            const groups = root.nodes.filter(n => n['data-node']);
            const edges = root.nodes.filter(n => n['data-edge']);
            assert.ok(groups.length && edges.length);
            for (const g of groups) {
                assert.deepEqual(g.children.map(c => c.tag), ['rect', 'circle', 'circle', 'text']);
                const text = g.children[3];
                assert.deepEqual([text.textContent, text.font, text['text-anchor']], ['<&>', 'bold 14px serif', 'start']);
            }
            assert.deepEqual(groups.map(g => [+g.children[2].cx, +g.children[2].cy, +g.children[2].r]),
                target.calls('arc').filter(c => c.args[2] === 3).map(c => c.args.slice(0, 3)));
            assert.deepEqual(groups.map(g => [+g.children[0].x, +g.children[0].y, +g.children[0].width, +g.children[0].height]),
                target.calls('rect').map(c => c.args));
            assert.equal(target.calls('fillText').filter(c => c.args[0] === '<&>' &&
                c.state.textBaseline === 'alphabetic' && c.state.textAlign === 'left' && c.state.fillStyle === 'purple').length, groups.length);
            for (const g of edges) {
                const [line, stroke] = g.children;
                assert.deepEqual([line.tag, line['stroke-dasharray'], line['stroke-width']], ['line', '3 5', '3']);
                assert.equal(stroke['stroke-dasharray'], '6 4');
                assert.match(g.children.at(-2).d, /^M .* L .* Q .* C .* Z$/);
                assert.equal(g.children.at(-1).fill, 'navy');
            }
            const strokes = target.calls('stroke');
            assert.deepEqual(strokes.filter(c => c.state.strokeStyle === 'gold').map(c => c.state.globalAlpha),
                edges.map(g => +g.opacity));
            assert.equal(strokes.filter(c => c.state.dash.join() === '6,4').length, edges.length);
            assert.equal(target.calls('quadraticCurveTo').length, edges.length);
            assert.equal(strokes.filter(c => c.state.strokeStyle === 'lime' && c.state.dash.length === 0).length, edges.length);
            return [target.commands, root.children];
        };
        const before = render(0), mid = render(.5);
        render(1);
        assert.deepEqual(render(.5), mid);
        assert.deepEqual(render(0), before);
    });

    test(name + ': callback lifetime, validation, replacement and recovery on both surfaces', () => {
        for (const hook of ['drawNode', 'drawEdge']) {
            for (const [factory, host] of [[canvasFactory, recording()], [svgFactory, { ctx: svgRoot() }]]) {
                const state = structuredClone(host.state);
                let saved, previous, lastPainter, fail = true;
                const renderer = factory({ theme: 'dark', [hook](drawing) {
                    const { painter, drawStroke } = drawing;
                    assert.ok(Object.isFrozen(painter));
                    assert.ok(!('draw' in drawing));
                    assert.ok(!('group' in drawing));
                    const legacy = name === 'Graph' ? 'drawEdge' : 'drawNode';
                    if (host.calls && hook === legacy) assert.equal(drawing.ctx, painter.raw);
                    else assert.ok(!('ctx' in drawing));
                    if (host.calls) {
                        assert.equal(painter.raw, host.ctx);
                        painter.raw.fillStyle = 'orange';
                        painter.raw.fillRect(1, 2, 3, 4);
                    } else {
                        assert.equal(painter.raw.tag, 'g');
                        assert.ok(painter.raw[hook === 'drawNode' ? 'data-node' : 'data-edge']);
                        painter.raw.setAttribute('data-native', hook);
                    }
                    lastPainter = painter;
                    if (previous) assert.throws(() => previous({ x: 0, y: 1, radius: 1 }), /only be used during/);
                    previous = painter.circle;
                    saved = drawStroke ?? painter.rect;
                    assert.throws(() => painter.circle({ x: 0, y: 0, radius: -1 }), RangeError);
                    assert.throws(() => painter.path({ commands: [['M', 0, 1], ['Z', 2]] }), TypeError);
                    assert.throws(() => painter.line({ x1: NaN, y1: 0, x2: 1, y2: 2 }), RangeError);
                    assert.throws(() => painter.polygon({ points: [] }), TypeError);
                    assert.throws(() => painter.text({ text: 'a', x: 0, y: 1, align: 'middle' }), TypeError);
                    if (fail) throw Error('custom paint failed');
                    painter.rect({ x: 1, y: 2, width: 3, height: 4, fill: 'magenta' });
                } });
                assert.throws(() => renderer.render(host.ctx, frame(.5), size), /custom paint failed/);
                assert.throws(() => saved(), /only be used during/);
                assert.throws(() => lastPainter.raw, /only be used during/);
                fail = false;
                renderer.render(host.ctx, frame(.5), size);
                assert.throws(() => saved(), /only be used during/);
                assert.throws(() => lastPainter.raw, /only be used during/);
                if (host.calls) {
                    assert.deepEqual(host.state, state);
                    assert.ok(host.calls('fillRect').some(c => c.state.fillStyle === 'orange'));
                    assert.equal(host.calls(hook === 'drawNode' ? 'arc' : 'bezierCurveTo').length, 0);
                    assert.ok(host.calls('rect').length);
                    assert.ok(host.calls('fillText').length);
                } else {
                    assert.ok(host.ctx.nodes.some(n => n['data-native'] === hook && n.children.some(c => c.fill === 'magenta')));
                    assert.ok(host.ctx.nodes.some(n => n.tag === 'text'));
                    assert.ok(!host.ctx.nodes.some(n => n.tag === (hook === 'drawNode' ? 'circle' : 'path')));
                }
            }
        }
    });
}
