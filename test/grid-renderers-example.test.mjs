import assert from 'node:assert/strict';
import test from 'node:test';
import { mapFrame } from '@grundyjs/algiviz/playback';
import { Player } from '@grundyjs/algiviz/player';
import { gridBfsPresets } from '../examples/grid-player-algorithm.mjs';
import { prepareGridSession, gridRewindCapacity } from '../examples/grid-player-session.mjs';
import { createArrayTrace } from '@grundyjs/algiviz/array';
import { createArrayRenderer as createSvgArray } from '@grundyjs/algiviz/svg';
import { createGridRenderer as createSvgGrid } from '@grundyjs/algiviz/svg/grid';
import { states, endpoint, size } from './grid-canvas-fixtures.mjs';
import { createMazeRenderers } from '../examples/grid-renderers-views.mjs';
import { timing } from '../examples/player-settings.mjs';
import { recording } from './graph-canvas-context.mjs';
import { dom } from './player-test-dom.mjs';

function svgRoot(createElement) {
    class Element {
        constructor(tag) { this.tag = tag; this.children = []; }
        setAttribute(name, value) { this[name] = value; }
        append(node) { this.children.push(node); }
        replaceChildren(layer) { this.children = layer?.children ?? []; }
        get nodes() { return this.children.flatMap(n => [n, ...n.nodes]); }
    }
    const root = new Element('svg');
    root.ownerDocument = {
        createElement, createDocumentFragment: () => new Element('fragment'),
        createElementNS(ns, tag) {
            assert.equal(ns, 'http://www.w3.org/2000/svg');
            return new Element(tag);
        }
    };
    return root;
}

test('Both SVG renderers work with a minimal SVG DOM and no Canvas', () => {
    const arrays = createSvgArray({ theme: 'dark', itemLabel: () => '<plain text>' });
    const grids = createSvgGrid({ theme: 'light', presentCell: ({ value }) => ({ label: String(value) }) });
    const array = createArrayTrace([1]).start();
    const arrayFrame = { previous: array.state, current: array.state, event: array.event, stepIndex: 0, progress: 1 };
    const { done } = states();
    const clips = new Set();
    for (const create of [undefined, () => { throw Error('Unsupported element'); }, () => ({}),
        () => ({ getContext() { throw Error('No Canvas'); } }), () => ({ getContext: () => null }),
        () => ({ getContext: () => ({ measureText() { throw Error('No metrics'); } }) })]) {
        const svg = svgRoot(create);
        arrays.render(svg, arrayFrame, size);
        assert.equal(svg.nodes.find(n => n['data-label']).textContent, '<plain text>');
        grids.render(svg, endpoint(done.state), size);
        assert.ok(svg.nodes.some(n => n.textContent === 'd=3'));
        assert.ok(!svg.nodes.some(n => n['data-label']));
        const clip = svg.nodes.find(n => n.tag === 'clipPath');
        assert.ok(!clips.has(clip.id));
        clips.add(clip.id);
        assert.ok(svg.nodes.some(n => n['clip-path'] === 'url(#' + clip.id + ')'));
        assert.throws(() => grids.render(svg, endpoint(done.state, NaN), size), RangeError);
        assert.ok(svg.nodes.includes(clip));
        grids.render(svg, endpoint(done.state), { width: 0, height: 100 });
        assert.deepEqual(svg.nodes, []);
    }
});

test('SVG Grid crossfades routes and safely replaces a previous frame', () => {
    const { done } = states(), current = structuredClone(done.state);
    current.result.path = [{row: 0,column: 0}, {row: 1,column: 0}];
    const svg = svgRoot(), renderer = createSvgGrid({ theme: 'light' });
    const frame = { ...endpoint(done.state, .25), current };
    renderer.render(svg, frame, size);
    const paths = () => svg.nodes.filter(n => n.stroke === '#1d4ed8');
    assert.deepEqual(paths().map(p => Number(p.opacity)), [.75, .25]);
    assert.notEqual(paths()[0].d, paths()[1].d);
    renderer.render(svg, endpoint(current), size);
    assert.deepEqual(paths().map(p => Number(p.opacity)), [1]);
    createSvgGrid({ theme: 'light', path: 'hidden', cellCaptions: 'hidden' }).render(svg, frame, size);
    assert.equal(paths().length, 0);
    assert.ok(!svg.nodes.some(n => n.tag === 'text' || n.tag === 'clipPath'));
});

for (const mode of ['history', 'generator']) {
    test(`Maze renderers · ${mode} matches Canvas and SVG geometry across switches, clears and restores the route`, () => {
        const options = prepareGridSession(mode, gridBfsPresets.passages);
        const source = options.stepSource;
        let reads = 0;
        if (source) options.stepSource = function* () {
            for (const step of source()) { reads++; yield step; }
        };
        const renderers = createMazeRenderers();
        const root = svgRoot(() => ({ getContext: () => recording().ctx }));
        const draw = (frame, width = 644) => {
            const size = { width, height: 440 };
            const visual = mapFrame(frame, state => state.visual);
            const canvas = recording(width * 2, 880);
            renderers.canvas.render(canvas.ctx, visual, size);
            renderers.svg.render(root, visual, size);
            const cells = root.nodes.filter(n => n['data-cell'] !== undefined);
            const labels = root.nodes.filter(n => n.tag === 'text');
            const path = root.nodes.find(n => n.stroke === '#064f49');
            assert.deepEqual(cells.map(n => [Number(n.x), Number(n.y), Number(n.width), Number(n.height), n.fill]),
                canvas.calls('fillRect').slice(1).map(c => [...c.args, c.state.fillStyle]));
            assert.deepEqual(labels.map(n => [n.textContent, Number(n.x), Number(n.y), n['font-size'] + 'px sans-serif', n.fill]),
                canvas.calls('fillText').map(c => [...c.args, c.state.font, c.state.fillStyle]));
            const points = canvas.commands.filter(c => c.name === 'moveTo' || c.name === 'lineTo');
            const route = points.map(c => (c.name === 'moveTo' ? 'M' : 'L') + c.args.join(' ')).join('');
            assert.equal(path?.d ?? '', route);
            const opacity = canvas.calls('stroke').at(-1)?.state.globalAlpha;
            assert.equal(path && Number(path.opacity), opacity);
            return { cells, labels, route, opacity };
        };
        let view;
        const player = new Player(dom().container(), { ...options, render(frame) { view = draw(frame); } });
        player.start();
        assert.equal(view.cells.length, 35);
        assert.equal(view.route, '');
        player.next();
        assert.equal(view.cells[0].fill, '#6847b7');
        assert.ok(view.labels.some(label => label.textContent === 'd=0'));
        const before = reads;
        assert.deepEqual(draw(player.frame), view);
        assert.equal(reads, before);
        if (source) assert.equal(reads, 2);

        for (let i = 0; i < 75 && player.status.phase !== 'finished'; i++) player.next();
        const final = view;
        assert.equal(final.cells.filter(cell => cell.fill === '#62e3bc').length, 11);
        assert.equal(final.route.split('L').length, 11);
        assert.equal(final.opacity, 1);
        assert.ok(final.labels.some(label => label.textContent === 'd=10'));
        assert.notEqual(draw(player.frame, 350).route, final.route);
        assert.deepEqual(draw(player.frame), final);
        if (mode === 'history') {
            player.seek(player.status.durationMs - timing.finalHoldMs - timing.stepDurationMs / 2);
            assert.equal(view.opacity, .5);
            assert.equal(view.route, final.route);
        }
        player.previous();
        assert.equal(view.route, '');
        assert.ok(view.cells.every(cell => cell.fill !== '#62e3bc'));
        player.next();
        assert.deepEqual(view, final);
        if (source) {
            for (let i = 0; i < gridRewindCapacity; i++) player.previous();
            assert.equal(player.frame.stepIndex, 68 - gridRewindCapacity);
            assert.equal(reads, 68);
        }
        player.restart();
        assert.equal(view.route, '');
        player.dispose();
    });
}
