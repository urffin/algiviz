import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGraphRenderer as canvasGraph } from '@grundyjs/algiviz/canvas/graph';
import { createGraphRenderer as svgGraph } from '@grundyjs/algiviz/svg/graph';
import { createTimeline } from '@grundyjs/algiviz/playback';
import { graphFrames, size } from './graph-canvas-fixtures.mjs';
import { denseAhoLabelFrames, denseAhoRendererOptions } from './graph-edge-label-fixtures.mjs';
import { graphTopologySteps } from './graph-topology-fixture.mjs';
import { recording } from './graph-canvas-context.mjs';
import { svgRoot } from './svg-root.mjs';
import { hitTestEdge } from '@grundyjs/algiviz/renderer';
import { captureGraph } from './graph-edge-picking.mjs';

function both(frame, box = size, options) {
    const target = recording(box.width * 2, box.height * 2);
    const root = svgRoot(() => ({ getContext: () => recording().ctx }));
    const snapshot = captureGraph(canvasGraph, target.ctx, frame, box, options);
    const vector = captureGraph(svgGraph, root, frame, box, options);
    assert.deepEqual(snapshot, vector);
    const widths = snapshot.edges.filter(e => e.lineWidth).map(e => e.lineWidth);
    assert.deepEqual(target.calls('bezierCurveTo').filter(c => c.state.globalAlpha > 0).map(c => c.state.lineWidth), widths);
    assert.deepEqual(root.nodes.filter(n => n.tag === 'path').map(n => +n['stroke-width']), widths);
    return { snapshot, target, root };
}

// Independent Bernstein evaluation for points on the actual drawn route.
function at([a, b, c, d], t) {
    const u = 1 - t;
    const axis = k => a[k]*u**3 + 3*b[k]*u*u*t + 3*c[k]*u*t*t + d[k]*t**3;
    return { x: axis('x'), y: axis('y') };
}

test('Graph picking: parallel and reverse routes and nested loops survive resize and seek', () => {
    const frames = graphFrames(), frame = frames.endpoint(frames.start);
    const initial = both(frame).snapshot;
    for (const box of [size, { width: 280, height: 310 }]) {
        const { snapshot } = both(frame, box);
        assert.equal(snapshot.edges.length, 5);
        for (const edge of snapshot.edges) {
            const occluded = box.width === 280 && edge.id === 'parallel';
            if (occluded) {
                const point = at(edge.curve, .5);
                const { center, radius } = snapshot.nodes.find(n => n.id === 'C');
                assert.ok(Math.hypot(point.x - center.x, point.y - center.y) < radius);
                assert.equal(hitTestEdge(snapshot, point, { tolerance: 12 }), undefined);
            }
            for (const t of occluded ? [.15, .85] : [.35, .5, .65]) {
                const point = at(edge.curve, t);
                assert.equal(hitTestEdge(snapshot, point), edge);
                assert.equal(hitTestEdge(snapshot, point, { tolerance: 12 }), edge);
            }
        }
        const loop = snapshot.edges.find(e => e.id === 'loop');
        const crown = at(loop.curve, .5);
        assert.equal(hitTestEdge(snapshot, { x: crown.x, y: crown.y + 12 }), undefined);
        assert.equal(hitTestEdge(snapshot, snapshot.nodes[0].center, { tolerance: 30 }), undefined);
    }
    both(frames.motion(.35));
    assert.deepEqual(both(frame).snapshot, initial);
    assert.deepEqual(both(frame, { width: 0, height: 300 }).snapshot.edges, []);
});

test('Graph picking: filled arrow wing outside the stroke, boundary and miss', () => {
    const frames = graphFrames();
    const { snapshot } = both(frames.endpoint(frames.done));
    const edge = snapshot.edges.find(e => e.id === 'forward');
    const [tip, wing] = edge.arrow;
    const point = { x: .15 * tip.x + .85 * wing.x, y: .15 * tip.y + .85 * wing.y };
    assert.deepEqual(hitTestEdge(snapshot, wing), edge);
    const inside = { x: point.x * .9 + .1 * edge.arrow[2].x, y: point.y * .9 + .1 * edge.arrow[2].y };
    assert.equal(hitTestEdge(snapshot, inside), edge);
    assert.equal(hitTestEdge(snapshot, inside, { arrows: false }), undefined);
    assert.equal(hitTestEdge(snapshot, { x: 1, y: 1 }), undefined);
});

test('hitTestEdge includes all arrow sides even after coordinate rounding, without expanding them by tolerance', () => {
    const frames = graphFrames();
    const { snapshot } = both(frames.endpoint(frames.start), size, { drawEdge({ drawArrow }) { drawArrow(); } });
    assert.equal(snapshot.edges.length, 3);
    for (const edge of snapshot.edges) {
        for (let i = 0; i < 3; i++) {
            const a = edge.arrow[i], b = edge.arrow[(i + 1) % 3], opposite = edge.arrow[(i + 2) % 3];
            const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
            assert.equal(hitTestEdge(snapshot, { x, y }), edge);
            const outside = { x: x + (x - opposite.x) * 1e-6, y: y + (y - opposite.y) * 1e-6 };
            assert.equal(hitTestEdge(snapshot, outside, { tolerance: 20 }), undefined);
        }
    }
});

test('Graph picking: nearest stroke margin, paint order at crossings, clipping and degenerate routes', () => {
    const p = (x, y) => ({ x, y });
    const line = (a, b, lineWidth = 1.5) => ({ curve: [a, a, b, b], arrow: [], presence: 1, lineWidth });
    const thin = line(p(0, 10), p(40, 10)), thick = line(p(0, 16), p(40, 16), 3);
    const vertical = line(p(10, 0), p(10, 40)), dot = line(p(80, 80), p(80, 80));
    const graph = { edges: [thin, thick, vertical, dot], size, nodes: [], badges: [] };
    const pick = (x, y, tolerance = 0) => hitTestEdge(graph, p(x, y), { tolerance });
    assert.equal(pick(10, 10), vertical);
    assert.equal(pick(20, 10.75), thin);
    assert.equal(pick(20, 10.76), undefined);
    assert.equal(pick(20, 12, 4), thin);
    assert.equal(pick(20, 13, 4), thick);
    assert.equal(pick(20, 14.5), thick);
    assert.equal(pick(20, 21.5, 4), thick);
    assert.equal(pick(20, 21.51, 4), undefined);
    assert.equal(pick(80, 80), dot);
    for (const x of [-1, NaN, Infinity, size.width]) assert.equal(pick(x, 10, 1000), undefined);
    for (const value of [-1, Infinity, NaN]) assert.throws(() => pick(20, 10, value), RangeError);
});

test('Graph picking: rerouting keeps two distinct targets for one ID only during the transition', () => {
    const timeline = createTimeline([...graphTopologySteps()], { stepDurationMs: 100, finalHoldMs: 10 });
    const get = time => both(timeline.sample(time), size, { topologyTransitions: true }).snapshot;
    const atHalf = get(50);
    const targets = snapshot => snapshot.edges.filter(e => e.id === 'e').map(e => e.view.edge.to);
    assert.deepEqual(targets(get(0)), ['B']);
    assert.deepEqual(targets(atHalf), ['B', 'C']);
    assert.deepEqual(targets(get(100)), ['C']);
    for (const edge of atHalf.edges) {
        assert.equal(hitTestEdge(atHalf, at(edge.curve, .5)), edge);
    }
    assert.deepEqual(get(50), atHalf);
});

test('Graph picking: dense Aho–Corasick callouts add no selectable routes', () => {
    const frame = createTimeline(denseAhoLabelFrames(), { stepDurationMs: 100, finalHoldMs: 10 }).sample(100);
    const box = { width: 280, height: 310 };
    const draw = fallback => both(frame, box, { ...denseAhoRendererOptions, edgeLabels: { placement: 'auto', fallback } });
    const { snapshot, target, root } = draw('callout');
    assert.deepEqual(snapshot.edges, draw(undefined).snapshot.edges);
    const badgeBoxes = rectangles => rectangles.slice(1).map(([x, y, w, h]) =>
        ({ left: x, top: y, right: x + w, bottom: y + h }));
    const badges = badgeBoxes(target.calls('fillRect').map(c => c.args));
    assert.ok(badges.length);
    assert.deepEqual(snapshot.badges, badges);
    assert.ok(snapshot.badges.every(Object.isFrozen));
    const leaders = root.nodes.filter(n => n.tag === 'line');
    assert.equal(leaders.length, badges.length);
    assert.deepEqual(badgeBoxes(root.nodes.filter(n => n.tag === 'rect').map(r => [+r.x, +r.y, +r.width, +r.height])), badges);
    const points = [];
    for (const box of badges) {
        for (let x = box.left + .5; x < box.right; x++) {
            for (let y = box.top + .5; y < box.bottom; y++) points.push({ x, y });
        }
    }
    for (const tolerance of [0, 4]) {
        const unmasked = { ...snapshot, badges: [] };
        const hidden = points.filter(p => hitTestEdge(unmasked, p, { tolerance })).length;
        assert.ok(hidden > 0, 'unmasked callouts cover other routes');
        assert.ok(points.every(p => !hitTestEdge(snapshot, p, { tolerance })));
        console.log('Badge hits before masking: %d/%d at tolerance %d, after: 0', hidden, points.length, tolerance);
    }
    assert.ok(leaders.some(l => !hitTestEdge(snapshot, { x: (+l.x1 + +l.x2)/2, y: (+l.y1 + +l.y2)/2 })));
    const curved = snapshot.edges.find(e => e.id === 'fail:4');
    assert.equal(hitTestEdge(snapshot, at(curved.curve, .5)), curved);
});

test('onEdgeGeometry reports only successful stock drawing calls, once per visible route', () => {
    const frames = graphFrames(), frame = frames.endpoint(frames.start);
    const { snapshot, root } = both(frame, size, {
        drawEdge({ view, drawStroke, drawArrow }) {
            if (view.edge.id === 'forward') {
                drawArrow();
                drawArrow();
            }
            if (view.edge.id === 'back') drawStroke({ dash: [1, 25] });
            if (view.edge.id === 'parallel') drawArrow(); // undirected
            if (view.edge.id === 'loop') assert.throws(() => drawStroke({ dash: [-1] }));
        }
    });
    assert.equal(root.nodes.filter(n => n.tag === 'polygon').length, 2);
    assert.deepEqual(snapshot.edges.map(e => [e.id, e.lineWidth, e.arrow.length]), [['forward', 0, 3], ['back', 1.5, 0]]);
    const [arrow, dashed] = snapshot.edges;
    assert.equal(hitTestEdge(snapshot, arrow.arrow[1]), arrow);
    assert.equal(hitTestEdge(snapshot, arrow.arrow[1], { arrows: false }), undefined);
    assert.equal(hitTestEdge(snapshot, at(arrow.curve, .5), { tolerance: 4 }), undefined);
    assert.equal(hitTestEdge(snapshot, at(dashed.curve, .5)), dashed);
});

test('onEdgeGeometry shares frozen nodes, publishes after paint and recovers after errors', () => {
    for (const factory of [canvasGraph, svgGraph]) {
        assert.throws(() => factory({ theme: 'light', onEdgeGeometry: 0 }), /onEdgeGeometry/);
        const env = recording(), root = svgRoot(), surface = factory === canvasGraph ? env.ctx : root;
        const frame = graphFrames().motion(.35);
        let fail = true, nodes, count = 0, saved;
        const renderer = factory({
            theme: 'light',
            drawNode({ drawDefault }) {
                if (fail) throw Error('failed paint');
                drawDefault();
            },
            onNodeGeometry(value) { nodes = value; },
            onEdgeGeometry(value) {
                count++;
                assert.equal(value.nodes, nodes.nodes);
                assert.equal(value.size, nodes.size);
                assert.equal(env.stack.length, 0);
                if (surface === root) assert.equal(root.nodes.filter(n => n.tag === 'path').length, value.edges.length);
                assert.ok([value, value.nodes, value.size, value.edges, value.badges].every(Object.isFrozen));
                for (const e of value.edges) {
                    assert.ok([e, e.view, e.curve, ...e.curve, e.arrow, ...e.arrow].every(Object.isFrozen));
                    assert.ok(e.presence > 0);
                }
                assert.throws(() => renderer.render(surface, frame, size), /recursively/);
                if (count === 1) throw Error('failed observer');
                saved = value;
            }
        });
        assert.throws(() => renderer.render(surface, frame, size), /failed paint/);
        assert.equal(count, 0);
        fail = false;
        assert.throws(() => renderer.render(surface, frame, size), /failed observer/);
        renderer.render(surface, frame, size);
        const retained = saved;
        renderer.render(surface, frame, { width: 0, height: 50 });
        assert.deepEqual(saved, { size: { width: 0, height: 50 }, nodes: [], edges: [], badges: [] });
        assert.equal(retained.edges.length, 5);
        assert.equal(count, 3);
    }
});

test('Graph picking: node caption masks come from paint and observation leaves drawing unchanged', () => {
    const { start } = graphFrames();
    const state = { ...start.state, nodeCaptions: [{ id: 'B', text: 'Distance 42' }] };
    const frame = { previous: state, current: state, progress: 1 };
    const { snapshot, target, root } = both(frame);
    assert.equal(snapshot.badges.length, 1);
    const [x, y, w, h] = target.calls('fillRect')[1].args;
    assert.deepEqual(snapshot.badges[0], { left: x, top: y, right: x + w, bottom: y + h });
    assert.equal(hitTestEdge(snapshot, { x, y }, { tolerance: 1e3 }), undefined);
    const plain = recording(size.width * 2, size.height * 2);
    const svg = svgRoot(() => ({ getContext: () => recording().ctx }));
    canvasGraph({ theme: 'light' }).render(plain.ctx, frame, size);
    svgGraph({ theme: 'light' }).render(svg, frame, size);
    assert.deepEqual(target.commands, plain.commands);
    assert.equal(JSON.stringify(root.children), JSON.stringify(svg.children));
});

test('hitTestEdge includes curved stroke boundaries and round caps, skips invisible routes and breaks ties by paint order', () => {
    const p = (x, y) => ({ x, y });
    const curve = [p(20, 100), p(20, 20), p(100, 20), p(100, 100)];
    const edge = { curve, lineWidth: 3, presence: .01, arrow: [] };
    const last = { ...edge }, invisible = { ...edge, presence: 0 };
    const frame = { size, nodes: [], edges: [edge, last, invisible], badges: [] };
    const t = .37, point = at(curve, t);
    const dx = 480*t*(1-t), dy = 240*(2*t-1);
    const offset = r => p(point.x + r*dy/Math.hypot(dx, dy), point.y - r*dx/Math.hypot(dx, dy));
    assert.equal(hitTestEdge(frame, offset(1.5)), last);
    assert.equal(hitTestEdge(frame, offset(1.50001)), undefined);
    assert.equal(hitTestEdge(frame, offset(5.5), { tolerance: 4 }), last);
    assert.equal(hitTestEdge(frame, offset(5.50001), { tolerance: 4 }), undefined);
    assert.equal(hitTestEdge(frame, p(20, 101.5)), last);
    assert.equal(hitTestEdge(frame, p(20, 101.50001)), undefined);
    assert.throws(() => hitTestEdge(frame, point, { arrows: 1 }), TypeError);
    assert.throws(() => hitTestEdge(frame, point, { tolerance: '4' }), TypeError);
});
