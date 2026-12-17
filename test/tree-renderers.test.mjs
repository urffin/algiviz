import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createTreeRenderer as canvasTree } from '@grundyjs/algiviz/canvas/tree';
import { createTreeRenderer as svgTree } from '@grundyjs/algiviz/svg/tree';
import { createTreeTrace } from '@grundyjs/algiviz/tree';
import { Player } from '@grundyjs/algiviz/player';
import { treeInsertionSteps } from '../examples/tree-player-algorithm.mjs';
import { dom } from './player-test-dom.mjs';
import { svgRoot } from './svg-root.mjs';
import { recording } from './tree-canvas-context.mjs';
import { states, endpoint, size } from './tree-canvas-fixtures.mjs';

const settings = { theme: 'dark', emptySlots: 'visible', nodeRadius: 20, nodeLabelFont: 'bold 15px sans-serif' };
const groups = root => root.nodes.filter(n => n['data-node']);
const labels = root => root.nodes.filter(n => n.tag === 'text');

test('Tree Canvas and SVG agree on geometry, outlines, labels, curves and callbacks through insertion and rotation', () => {
    const calls = [];
    function decorate({ view, center, radius, outerRadius, drawDefault }) {
        assert.ok(Object.isFrozen(center));
        calls.push([view.node.id, center.x, center.y, radius, outerRadius, view.root]);
        drawDefault();
    }
    const canvas = canvasTree({ ...settings, drawNode: decorate });
    const svg = svgTree({ ...settings, drawNode: decorate });
    const root = svgRoot(() => ({ getContext: () => recording().ctx }));
    const steps = [...treeInsertionSteps(canvas.layout)].map(step => step.state.visual);
    for (const i of [0, 3, 4, 5, 6, 7, 5, 2, 0]) {
        const current = steps[i], previous = steps[Math.max(0, i - 1)];
        assert.deepEqual(svg.layout(current.tree), canvas.layout(current.tree));
        for (const progress of [0, 0.5, 1]) {
            const env = recording(size.width * 2, size.height * 2);
            const frame = { current, previous, progress }, options = { doubleOutlineNodeIds: ['n1'] };
            canvas.render(env.ctx, frame, size, options);
            const expected = calls.splice(0);
            svg.render(root, frame, size, options);
            assert.deepEqual(calls.splice(0), expected);
            assert.deepEqual(groups(root).flatMap(g => g.children.map(c => [+c.cx, +c.cy, +c.r, +g.opacity])),
                env.calls('arc').map(({ args, state }) => [...args.slice(0, 3), state.globalAlpha]));
            assert.deepEqual(groups(root).map(g => g.fill), env.calls('fill').map(c => c.state.fillStyle));
            assert.deepEqual(labels(root).map(t => [t.textContent, +t.x, +t.y, +t.opacity, t.font]),
                env.calls('fillText').map(({ args, state }) => [...args.slice(0, 3), state.globalAlpha, state.font]));
            assert.deepEqual(root.nodes.filter(n => n.tag === 'path' && n.d.includes('C')).map(n =>
                [n.d.split('C')[1], +n.opacity, n.stroke, +n['stroke-width']]),
                env.calls('bezierCurveTo').map(c => [c.args.join(' '), c.state.globalAlpha, c.state.strokeStyle, c.state.lineWidth]));
            assert.equal(root.nodes.filter(n => n['stroke-dasharray']).length, env.calls('strokeRect').length);
        }
    }
});

test('SVG drawNode can wrap or replace the body, leaves the label and expires even after failure', () => {
    const root = svgRoot(() => { throw Error('No Canvas'); });
    const frame = endpoint(states('ordered').start);
    let helper, fail = false;
    const renderer = svgTree({ ...settings, drawNode({ view, painter, drawDefault }) {
        helper = drawDefault;
        if (fail) throw Error('custom failure');
        assert.throws(() => renderer.layout(frame.current.tree), /recursively/);
        if (view.node.id === 'R') return;
        const marker = () => root.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'rect');
        painter.raw.append(marker());
        drawDefault();
        painter.raw.append(marker());
    } });
    renderer.render(root, frame, size, { doubleOutlineNodeIds: ['A'] });
    const children = id => groups(root).find(g => g['data-node'] === id).children.map(c => c.tag);
    assert.deepEqual(children('R'), []);
    assert.ok(labels(root).some(n => n.textContent === 'R'));
    assert.deepEqual(children('A'), ['rect', 'circle', 'circle', 'rect']);
    assert.throws(helper, /callback/);
    const last = root.children;
    fail = true;
    assert.throws(() => renderer.render(root, frame, size), /custom failure/);
    assert.throws(helper, /callback/);
    assert.equal(root.children, last);
    fail = false;
    renderer.render(root, frame, size);
    assert.deepEqual(children('A'), ['rect', 'circle', 'rect']);
    renderer.render(root, frame, { width: 0, height: 80 });
    assert.deepEqual(root.nodes, []);
});

test('SVG Trie follows terminal data and selection during stepHistory replay without Canvas', () => {
    const root = svgRoot(), host = dom();
    const renderer = svgTree({ ...settings, drawNode({ painter, drawDefault, view }) {
        drawDefault();
        if (view.node.data.terminal) painter.raw.setAttribute('data-end', 'yes');
    } });
    const input = { kind: 'ordered', rootId: 'root', nodes: [
        { id: 'root', label: '∅', data: { terminal: false } }, { id: 'a', data: { terminal: false } }
    ], links: [{ id: 'edge', parentId: 'root', childId: 'a', label: 'a' }] };
    const trace = createTreeTrace(input, { layout: renderer.layout(input) });
    const steps = [trace.start(), trace.edit({ nodes: [input.nodes[0], { id: 'a', data: { terminal: true } }] }),
        trace.done({ result: { nodeIds: ['a'] } })];
    const player = new Player(host.container(), { stepHistory: () => steps, stepDurationMs: 100,
        render(frame) {
            const ends = frame.current.tree.nodes.filter(n => n.data.terminal).map(n => n.id);
            renderer.render(root, frame, size, { doubleOutlineNodeIds: ends });
        } });
    try {
        player.start();
        for (const ms of [0, 100, 200, 0, 100, 200]) {
            player.seek(ms);
            const node = groups(root).find(g => g['data-node'] === 'a');
            assert.equal(node.children.length, ms ? 2 : 1);
            assert.equal(node['data-end'], ms ? 'yes' : undefined);
            assert.equal(node.fill, ms === 200 ? '#34d399' : '#334155');
            assert.equal(player.frame.event, steps[ms / 100].event);
        }
    } finally { player.dispose(); }
});
