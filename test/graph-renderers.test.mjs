import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createGraphRenderer as canvasGraph } from '@grundyjs/algiviz/canvas/graph';
import { createGraphRenderer as svgGraph } from '@grundyjs/algiviz/svg/graph';
import { createGraphTrace } from '@grundyjs/algiviz/graph';
import { createTimeline } from '@grundyjs/algiviz/playback';
import { graphFrames, size } from './graph-canvas-fixtures.mjs';
import { graphTopologySteps } from './graph-topology-fixture.mjs';
import { denseAhoLabelFrames, denseAhoRendererOptions, ahoLabelFrames } from './graph-edge-label-fixtures.mjs';
import { recording } from './graph-canvas-context.mjs';
import { svgRoot } from './svg-root.mjs';

test('Graph geometry follows moving, entering and exiting nodes in paint order with both routing modes', () => {
    const timeline = createTimeline([...graphTopologySteps()], { stepDurationMs: 100, finalHoldMs: 10 });
    for (const topologyTransitions of [false, true]) {
        const snapshots = [];
        const options = { theme: 'dark', topologyTransitions, nodeRadius: 19,
            onNodeGeometry: snapshot => snapshots.push(snapshot) };
        const bitmap = canvasGraph(options), vector = svgGraph(options), root = svgRoot();
        function paint(t, box = size) {
            const frame = timeline.sample(t), env = recording(box.width * 2, box.height * 2);
            const start = snapshots.length;
            bitmap.render(env.ctx, frame, box);
            vector.render(root, frame, box);
            assert.equal(snapshots.length, start + 2);
            const snapshot = snapshots[start];
            assert.deepEqual(snapshot, snapshots[start + 1]);
            assert.deepEqual(snapshot.size, box);
            assert.notEqual(snapshot.size, box);
            assert.ok([snapshot, snapshot.size, snapshot.nodes].every(Object.isFrozen));
            const nodes = snapshot.nodes;
            for (const node of nodes) {
                assert.ok([node, node.center, node.view].every(Object.isFrozen));
                assert.equal(node.id, node.view.node.id);
                assert.equal(node.outerRadius, node.radius);
                assert.ok(node.presence > 0);
            }
            assert.deepEqual(nodes.map(n => [n.id, n.presence]),
                root.nodes.filter(g => g['data-node']).map(g => [g['data-node'], +g.opacity]));
            assert.deepEqual(nodes.map(n => [n.center.x, n.center.y, n.radius, n.presence]),
                env.calls('arc').filter(c => c.state.globalAlpha > 0)
                    .map(c => [...c.args.slice(0, 3), c.state.globalAlpha]));
            return nodes;
        }
        const first = paint(0), during = paint(25), half = paint(50), end = paint(100);
        assert.deepEqual(first.map(n => n.id), ['A', 'B']);
        assert.deepEqual(during.map(n => [n.id, n.presence]), [['A', 1], ['C', .25], ['B', .75]]);
        assert.notDeepEqual(half[0].center, during[0].center);
        assert.deepEqual(end.map(n => n.id), ['A', 'C']);
        assert.equal(paint(25, { width: 80, height: 200 })[0].radius, 10);
        assert.deepEqual(paint(25), during);
        assert.deepEqual(paint(0), first);
    }
});

test('Graph publishes after paint, including empty targets, and recovers from observer failures', () => {
    for (const factory of [canvasGraph, svgGraph]) {
        assert.throws(() => factory({ theme: 'dark', onNodeGeometry: 1 }), /onNodeGeometry/);
        const env = recording(), root = svgRoot(), surface = factory === canvasGraph ? env.ctx : root;
        const frame = graphFrames().motion(.5);
        let fail = true, count = 0, last;
        const drawn = [];
        const renderer = factory({
            theme: 'dark',
            drawNode({ view, center, radius, drawDefault, drawRing }) {
                if (fail) throw Error('paint failed');
                drawDefault();
                drawRing({ color: 'red', width: 2 });
                drawn.push([view.node.id, center, radius]);
            },
            onNodeGeometry(snapshot) {
                count++;
                last = snapshot;
                assert.deepEqual(snapshot.nodes.map(n => [n.id, n.center, n.outerRadius]), drawn.splice(0));
                assert.equal(env.stack.length, 0);
                if (surface === root) assert.equal(root.nodes.filter(n => n['data-node']).length, snapshot.nodes.length);
                assert.throws(() => renderer.render(surface, frame, size), /recursively/);
                if (count === 1) throw Error('observer failed');
            }
        });
        assert.throws(() => renderer.render(surface, frame, size), /paint failed/);
        assert.equal(count, 0);
        fail = false;
        assert.throws(() => renderer.render(surface, frame, size), /observer failed/);
        renderer.render(surface, frame, size);
        assert.ok(last.nodes.length);
        renderer.render(surface, frame, { width: 200, height: 0 });
        assert.deepEqual(last, { size: { width: 200, height: 0 }, nodes: [] });
        assert.equal(count, 3);
    }
});

function compare(settings, dimensions = size) {
    const calls = [];
    const options = { ...settings,
        drawNode({ view, center, radius, drawDefault, drawRing }) {
            assert.ok(Object.isFrozen(center));
            calls.push([view.node.id, center, radius, view.role]);
            drawDefault();
            if (view.role === 'active') drawRing({ color: 'red', width: 2, inset: 3 });
        },
        drawEdge({ view, curve, arrow, drawStroke, drawArrow }) {
            assert.ok(Object.isFrozen(curve) && Object.isFrozen(arrow) && curve.every(Object.isFrozen));
            calls.push([view.edge.id, curve, arrow, view.role]);
            drawStroke(view.edge.id.startsWith('fail:') ? { dash: [5, 4] } : undefined);
            drawArrow();
        }
    };
    const canvas = canvasGraph(options), svg = svgGraph(options);
    const root = svgRoot(() => ({ getContext: () => recording().ctx }));
    return frame => {
        const env = recording(dimensions.width * 2, dimensions.height * 2);
        canvas.render(env.ctx, frame, dimensions);
        const expected = calls.splice(0);
        svg.render(root, frame, dimensions);
        assert.deepEqual(calls.splice(0), expected);
        const tags = name => root.nodes.filter(n => n.tag === name);
        assert.deepEqual(tags('text').map(t => [t.textContent, +t.x, +t.y, +t.opacity]),
            env.calls('fillText').map(({ args, state }) => [...args.slice(0, 3), state.globalAlpha]));
        assert.deepEqual(tags('rect').map(r => [+r.x || 0, +r.y || 0, +r.width, +r.height]), env.calls('fillRect').map(c => c.args));
        assert.deepEqual(tags('circle').map(c => [+c.cx, +c.cy, +c.r]), env.calls('arc').map(c => c.args.slice(0, 3)));
        assert.deepEqual(tags('path').map(p => [p.d.split('C')[1], p.stroke, +p['stroke-width'], p['stroke-dasharray'] ?? '']),
            env.calls('bezierCurveTo').map(c => [c.args.join(' '), c.state.strokeStyle, c.state.lineWidth, c.state.dash.join(' ')]));
        assert.equal(tags('polygon').length * 2 + tags('line').length, env.calls('lineTo').length);
        return root.nodes;
    };
}

test('Graph: identical callback geometry, captions, loops and inline weights with or without auto placement', () => {
    const frames = graphFrames();
    const trace = createGraphTrace({ nodes: [{ id: 'A' }], edges: [] }, { nodeCaptions: [{ id: 'A', text: 'caption' }] });
    const caption = frames.endpoint(trace.start());
    for (const edgeLabels of [undefined, { placement: 'auto', preferredSide: 'right' }]) {
        const draw = compare({ theme: 'dark', edgeLabels });
        for (const p of [0, .5, 1, .25, 0]) draw(frames.motion(p));
        assert.ok(draw(caption).some(n => n.textContent === 'caption'));
    }
});

test('Graph: rerouted edges and disappearing nodes scrub in both directions', () => {
    const timeline = createTimeline([...graphTopologySteps()], { stepDurationMs: 100, finalHoldMs: 10 });
    const draw = compare({ theme: 'light', topologyTransitions: true, edgeLabels: { placement: 'auto', fallback: 'callout' } });
    for (const t of [0, 25, 50, 75, 100, 200, 50, 0]) {
        const groups = draw(timeline.sample(t)).filter(n => n['data-edge'] === 'e');
        assert.deepEqual(groups.map(g => +g.opacity), t > 0 && t < 100 ? [1 - t / 100, t / 100] : [1]);
    }
});

test('Graph: crossing routes and all 16 dense Aho labels, callouts and dashes survive seeking', () => {
    const options = { ...denseAhoRendererOptions, edgeLabels: { placement: 'auto', fallback: 'callout' } };
    const draw = compare(options, { width: 280, height: 420 });
    const timeline = createTimeline(denseAhoLabelFrames(), { stepDurationMs: 100, finalHoldMs: 10 });
    for (const t of [0, 45, 100, 0, 45]) {
        const nodes = draw(timeline.sample(t));
        assert.equal(nodes.filter(n => n.tag === 'text').length, 17 + 16);
        assert.ok(nodes.some(n => n.tag === 'line'));
        assert.equal(nodes.filter(n => n['stroke-dasharray']).length, 12);
        assert.equal(nodes.filter(n => n.stroke === 'red').length, 1);
    }
    const crossing = compare({ theme: 'light', edgeLabels: options.edgeLabels }, { width: 390, height: 310 });
    for (const { start, fallback } of ahoLabelFrames()) crossing({ previous: start.state, current: fallback.state, progress: .5 });
});

test('Graph: SVG works without Canvas, retains labels with custom bodies, clears stale frames and expires helpers', () => {
    const root = svgRoot(() => { throw Error('no canvas'); });
    const frame = graphFrames().motion(.25);
    let expired, fail = false;
    const renderer = svgGraph({ theme: 'dark', edgeLabels: { placement: 'auto', fallback: 'callout' },
        drawNode({ painter, drawRing }) {
            painter.raw.setAttribute('class', 'custom');
            expired = drawRing;
            if (fail) throw Error('node error');
            drawRing({ color: 'green' });
        },
        drawEdge({ painter, drawArrow }) {
            painter.raw.setAttribute('class', 'arrows');
            drawArrow();
        }
    });
    renderer.render(root, frame, size);
    assert.ok(root.nodes.some(n => n.tag === 'polygon'));
    assert.ok(!root.nodes.some(n => n.tag === 'path'));
    assert.ok(root.nodes.some(n => n.textContent === '<node>' && n.textLength));
    assert.ok(root.nodes.some(n => n.textContent === '-1'));
    assert.ok(root.nodes.filter(n => n.tag === 'circle').every(n => n.stroke === 'green'));
    assert.throws(() => expired(), /only be used during/);
    const before = root.children;
    fail = true;
    assert.throws(() => renderer.render(root, frame, size), /node error/);
    assert.equal(root.children, before);
    assert.throws(() => expired(), /only be used during/);
    renderer.render(root, frame, { ...size, width: 0 });
    assert.equal(root.nodes.length, 0);
});

test('Graph: both backends isolate callback failures and restore the renderer', () => {
    for (const [factory, host] of [[canvasGraph, recording()], [svgGraph, { ctx: svgRoot() }]]) {
        const frame = graphFrames().motion(.5), before = structuredClone(host.state);
        let expired, invalid = true;
        const graph = factory({ theme: 'dark', drawEdge({ drawStroke }) {
            expired = drawStroke;
            drawStroke(invalid ? { dash: [-1] } : undefined);
        }, drawNode({ drawDefault, drawRing }) {
            expired = drawDefault;
            drawDefault();
            drawRing({ color: 'blue', width: 0 });
        } });
        for (const message of [/dash lengths/, /ring width/]) {
            assert.throws(() => graph.render(host.ctx, frame, size), message);
            assert.throws(() => expired(), /only be used during/);
            assert.deepEqual(host.state, before);
            invalid = false;
        }
        assert.throws(() => factory({ theme: 'dark', drawNode: 'invalid' }), TypeError);
    }
});
