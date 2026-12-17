import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createListRenderer as canvasList } from '@grundyjs/algiviz/canvas/list';
import { createListRenderer as svgList } from '@grundyjs/algiviz/svg/list';
import { listEditSteps } from '../examples/list-player-algorithm.mjs';
import { recording } from './graph-canvas-context.mjs';
import { svgRoot } from './svg-root.mjs';

const size = { width: 920, height: 320 };
const settings = { theme: 'dark', presentNode: ({ node }) => ({ label: String(node.value), color: '#789abc' }) };
const snapshots = [...listEditSteps(canvasList(settings).layout)].map(step => step.state.visual);
const frame = (i, progress = 1) => ({ previous: snapshots[Math.max(0, i - 1)], current: snapshots[i], progress });

test('List matches Canvas labels, node fills, pointer routes and fades through edits in both directions', () => {
    const canvas = canvasList(settings), svg = svgList(settings);
    const root = svgRoot(() => ({ getContext: () => recording().ctx }));
    for (const i of [0, 1, 2, 3, 4, 3, 2, 1, 0]) {
        assert.deepEqual(svg.layout(snapshots[i].list), canvas.layout(snapshots[i].list));
        for (const p of [0, 0.35, 1]) {
            const env = recording(size.width * 2, size.height * 2);
            canvas.render(env.ctx, frame(i, p), size);
            svg.render(root, frame(i, p), size);
            const elements = tag => root.nodes.filter(n => n.tag === tag);
            assert.deepEqual(elements('text').map(t => [t.textContent, +t.x, +t.y, +t['font-size'], t.fill, +t.opacity]),
                env.calls('fillText').map(({ args, state }) => [...args, parseFloat(state.font), state.fillStyle, state.globalAlpha]));
            assert.deepEqual(elements('rect').filter(r => r.fill && r.fill !== 'none').map(r =>
                [+(r.x ?? 0), +(r.y ?? 0), +r.width, +r.height, r.fill, +(r.opacity ?? 1)]),
                env.calls('fillRect').map(({ args, state }) => [...args, state.fillStyle, state.globalAlpha]));
            assert.deepEqual(elements('circle').map(c => [+c.cx, +c.cy, +c.r, +c.opacity]),
                env.calls('arc').map(({ args, state }) => [...args.slice(0, 3), state.globalAlpha]));
            const paths = [];
            let d = '';
            for (const { name, args, state } of env.commands) {
                if (name === 'moveTo') d = 'M' + args.join(' ');
                if (name === 'lineTo') d += 'L' + args.join(' ');
                if (name === 'stroke' && state.strokeStyle !== '#64748b')
                    paths.push([d, state.strokeStyle, state.lineWidth, state.globalAlpha]);
            }
            assert.deepEqual(elements('path').filter(n => n.stroke && n.stroke !== '#64748b')
                .map(n => [n.d, n.stroke, +n['stroke-width'], +n.opacity]), paths);
        }
    }
});

test('SVG List without Canvas handles captions, hidden nulls, exiting nodes and independent clips', () => {
    const root = svgRoot(), other = svgRoot(() => { throw Error('No HTML'); });
    const renderer = svgList({ ...settings, presentNode(view, snapshot) {
        assert.ok(snapshot.list.nodes.some(node => node.id === view.node.id));
        return { label: '<' + view.node.value + '>' };
    } });
    const labels = () => root.nodes.filter(n => n.tag === 'text').map(n => n.textContent);
    renderer.render(root, frame(1), size);
    for (const text of ['<5>', 'head', 'null', 'inserted']) assert.ok(labels().includes(text), text);
    renderer.render(other, frame(1), size);
    const ids = root => root.nodes.filter(n => n.tag === 'clipPath').map(n => n.id);
    assert.equal(new Set([...ids(root), ...ids(other)]).size, 4);
    renderer.render(root, frame(2, 0.5), size);
    const before = root.children;
    assert.throws(() => renderer.render(root, frame(2, NaN), size), RangeError);
    assert.equal(root.children, before);
    renderer.render(root, frame(2), size);
    assert.ok(!labels().includes('<3>') && !labels().includes('inserted'));
    svgList({ ...settings, nullPointers: 'hidden', nodeCaptions: 'hidden' }).render(root, frame(1), size);
    assert.ok(labels().includes('5') && !labels().includes('null') && !labels().includes('inserted'));
    renderer.render(root, frame(0), { width: 24, height: 100 });
    assert.deepEqual(root.nodes.map(n => n.tag), ['rect']);
    renderer.render(root, frame(0), { width: 0, height: 100 });
    assert.deepEqual(root.nodes, []);
});
