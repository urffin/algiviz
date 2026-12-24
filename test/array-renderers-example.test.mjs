import assert from 'node:assert/strict';
import test from 'node:test';
import { createArrayRenderer } from '@grundyjs/algiviz/canvas';
import { createArrayRenderer as createSvgArrayRenderer } from '@grundyjs/algiviz/svg';
import { Player } from '@grundyjs/algiviz/player';
import { bubble } from '../examples/algorithms.mjs';
import { timing } from '../examples/player-settings.mjs';
import { createArrayView } from '../examples/array-renderers-views.mjs';
import { recording } from './graph-canvas-context.mjs';
import { fixture } from './viewport-fixture.mjs';
import { dom } from './player-test-dom.mjs';

test('array layout follows stepHistory through a partial swap, seek, reverse step and restart', () => {
    const steps = bubble.steps([5, 2, 4, 1]);
    const renderer = createArrayRenderer({ theme: 'dark', itemLabel: item => item.value === 5 ? 'five' : undefined });
    const size = { width: 720, height: 360 };
    let view;
    const player = new Player(dom().container(), {
        ...timing, stepHistory: () => steps, render(frame) { view = renderer.layout(frame, size); }
    });
    try {
        player.start();
        const start = view;
        const five = layout => layout.bars.find(bar => bar.label?.text === 'five');
        const swapTime = 1.35 * timing.stepDurationMs;
        player.seek(swapTime);
        const swap = view;
        assert.equal(swap.title.text, 'AlgiViz · swap · 2');
        assert.equal(five(swap).id, five(start).id);
        assert.equal(five(swap).index.text, '1');
        assert.equal(five(swap).index.x, start.bars[1].index.x);
        assert.ok(five(start).label.x < five(swap).label.x && five(swap).label.x < five(swap).index.x);
        assert.equal(five(swap).fill, '#fbbf24');
        player.seek(7 * timing.stepDurationMs);
        const pass = view;
        assert.equal(pass.stats.text, 'Comparisons: 3 · Writes: 6');
        assert.equal(five(pass).fill, '#34d399');
        player.seek(player.status.durationMs);
        assert.equal(view.title.text, 'AlgiViz · done · 15');
        player.seek(8 * timing.stepDurationMs);
        player.previous();
        assert.deepEqual(view, pass);
        player.seek(swapTime);
        assert.deepEqual(view, swap);
        player.restart();
        assert.deepEqual(view, start);
    } finally { player.dispose(); }
});

function svgRoot(metrics = true) {
    const box = { width: 720, height: 360 };
    const context = {
        measureText(text) {
            assert.equal(this.textBaseline, 'middle');
            return { width: text.length * parseFloat(this.font) * .55, alphabeticBaseline: -parseFloat(this.font) * .28 };
        }
    };
    return {
        style: {}, viewBox: { baseVal: box },
        setAttribute(name, value) {
            if (name === 'aria-hidden') { this.hidden = value; return; }
            assert.equal(name, 'viewBox');
            [box.x, box.y, box.width, box.height] = value.split(' ').map(Number);
        },
        ownerDocument: {
            createElement(tag) {
                assert.equal(tag, 'canvas');
                return { getContext: () => metrics ? context : null };
            },
            createDocumentFragment: () => ({ children: [], append(node) { this.children.push(node); } }),
            createElementNS(ns, tag) {
                assert.equal(ns, 'http://www.w3.org/2000/svg');
                const element = { tag };
                Object.defineProperty(element, 'setAttribute', { value(key, value) { this[key] = value; } });
                return element;
            }
        },
        replaceChildren(layer) { this.children = layer?.children ?? []; }
    };
}

test('SVG replaces stale nodes, treats labels as plain text and leaves a valid frame intact on failure', () => {
    const steps = bubble.steps([2, 2, 1]);
    const { state, event } = steps[0];
    const frame = { current: state, previous: state, event, progress: 1, stepIndex: 0 };
    const svg = svgRoot();
    let calls = 0, fail = false;
    const label = '<title>&two</title>';
    const renderer = createSvgArrayRenderer({ theme: 'light', colors: { text: '#123456' }, itemLabel(item) {
        assert.equal(this, undefined);
        calls++;
        if (fail) return 1;
        if (item === state.slots[0]) return label;
        if (item === state.slots[1]) return '';
    } });
    renderer.render(svg, frame, { width: 360, height: 180 });
    assert.equal(svg.viewBox.baseVal.width, 360);
    assert.equal(calls, 3);
    const labels = svg.children.filter(node => node['data-label']);
    assert.deepEqual(labels.map(node => node.textContent), [label, '1']);
    assert.equal(labels[0].fill, '#123456');
    assert.equal(labels[0].lengthAdjust, 'spacingAndGlyphs');
    assert.equal(labels[0]['data-label'], state.slots[0].id);
    const saved = svg.children;
    fail = true;
    assert.throws(() => renderer.render(svg, frame), TypeError);
    assert.throws(() => renderer.render(svg, { ...frame, progress: -1 }), RangeError);
    assert.equal(svg.children, saved);
    renderer.render(svg, frame, { width: 79, height: 40 });
    assert.equal(calls, 4);
    assert.equal(svg.children.filter(node => node.tag === 'text').length, 2);
    renderer.render(svg, frame, { width: 0, height: 180 });
    assert.deepEqual(svg.children, []);
    fail = false;
    renderer.render(svg, frame, { width: 360, height: 180 });
    assert.deepEqual(svg.children, saved);
    const standalone = svgRoot(false);
    renderer.render(standalone, frame);
    assert.equal(standalone.children[1]['dominant-baseline'], 'central');
});

function surfaces(target) {
    const env = fixture({ ratio: 1, style: { width: '720px' } });
    env.canvas.setAttribute = (name, value) => { env.canvas[name] = value; };
    env.canvas.getContext = () => target.ctx;
    Object.defineProperty(target.ctx, 'canvas', { value: env.canvas });
    return env;
}

test('one Player switches between stock renderers without reloading stepHistory or losing item labels', () => {
    const svg = svgRoot(), target = recording(720, 360);
    const { canvas } = surfaces(target);
    const view = createArrayView(canvas, svg);
    let reads = 0;
    const player = new Player(dom().container(), {
        ...timing, stepHistory() { reads++; return bubble.steps([5, 2, 4, 1]); },
        render: view.render
    });
    function switchTo(name) {
        const frame = player.frame;
        view.setBackend(name);
        assert.equal(view.backend, name);
        assert.equal(canvas.style.visibility, name === 'canvas' ? 'visible' : 'hidden');
        assert.equal(svg.hidden, String(name !== 'svg'));
        assert.equal(player.frame, frame);
        assert.equal(reads, 1);
    }
    try {
        player.start();
        const time = 1.35 * timing.stepDurationMs;
        player.seek(time);
        switchTo('svg');
        const swap = svg.children;
        assert.deepEqual(swap.filter(node => node['data-label']).map(node => node.textContent).sort(), ['1', '2', 'five']);
        player.seek(player.status.durationMs);
        assert.equal(svg.children[1].textContent, 'AlgiViz · done · 15');
        switchTo('canvas');
        player.seek(7 * timing.stepDurationMs);
        assert.equal(target.calls('fillText').at(-1).args[0], 'Comparisons: 3 · Writes: 6');
        switchTo('svg');
        assert.equal(svg.children[1].textContent, 'AlgiViz · pass · 7');
        player.seek(time);
        assert.deepEqual(svg.children, swap);
        switchTo('canvas');
        assert.equal(target.calls('fillText').filter(c => c.args[0] === 'five').at(-1).args[1],
            Number(swap.find(node => node.textContent === 'five').x));
    } finally { player.dispose(); view.dispose(); }
});

test('a separate recording canvas can follow the same Player while the visible backend is SVG', () => {
    const svg = svgRoot(), screen = recording(), capture = recording(1440, 720);
    const { canvas } = surfaces(screen);
    const view = createArrayView(canvas, svg, 'svg');
    const mirror = createArrayRenderer({ theme: 'dark', itemLabel: item => item.value === 5 ? 'five' : undefined });
    const player = new Player(dom().container(), {
        ...timing, stepHistory: () => bubble.steps([5, 2, 4, 1]),
        render(frame) {
            view.render(frame);
            mirror.render(capture.ctx, frame, { width: 720, height: 360 });
        }
    });
    try {
        player.start();
        player.seek(1.35 * timing.stepDurationMs);
        const label = svg.children.find(node => node.textContent === 'five');
        const recorded = capture.calls('fillText').filter(c => c.args[0] === 'five').at(-1);
        assert.deepEqual(recorded.args.slice(1, 3), [+label.x, +label.y]);
        assert.equal(screen.calls('fillText').length, 0);
        const count = capture.commands.length;
        view.setBackend('canvas');
        view.setBackend('svg');
        view.redraw();
        assert.equal(capture.commands.length, count);
    } finally { player.dispose(); view.dispose(); }
});

test('array views keep the same layout, fonts and item labels across resize, DPR and rewind', () => {
    const steps = bubble.steps([5, 2, 4, 1]);
    const swap = steps.findIndex(step => step.event.type === 'swap');
    const target = recording();
    const svg = svgRoot();
    const env = surfaces(target);
    for (const stepIndex of [swap, 7, steps.length - 1, 0, swap]) {
        const { state, event } = steps[stepIndex];
        const frame = { stepIndex, event, current: state, previous: steps[stepIndex - 1]?.state ?? state,
            progress: stepIndex === swap ? .35 : 1 };
        for (const [logicalWidth, cssWidth, dpr] of [[720, 612, 1], [720, 355.5, 1.25], [720, 0, 2],
            [400, 860, 2], [100, 612, 1], [720, 860, 2]]) {
            const width = cssWidth, ratio = dpr;
            env.computed.width = width + 'px';
            env.view.devicePixelRatio = dpr;
            const box = svg.viewBox.baseVal;
            box.width = logicalWidth;
            box.height = logicalWidth / 2;
            target.commands.length = 0;
            const view = createArrayView(env.canvas, svg);
            view.render(frame);
            if (!width) {
                view.dispose();
                assert.equal(target.commands.length, 0);
                continue;
            }
            view.setBackend('svg');
            view.dispose();
            const transform = [Math.round(width * ratio) / box.width, 0, 0, Math.round(width / 2 * ratio) / box.height, 0, 0];
            const draws = target.commands.filter(call => ['fillText', 'fillRect'].includes(call.name));
            assert.equal(draws.length, svg.children.length);
            assert.deepEqual(svg.children.filter(node => node['data-label'] !== undefined)
                .map(node => node.textContent).sort(), logicalWidth === 100 ? [] : ['1', '2', 'five']);
            for (const [i, { name, args, state }] of draws.entries()) {
                const node = svg.children[i];
                assert.deepEqual(state.transform, transform);
                assert.equal(state.fillStyle, node.fill);
                if (name === 'fillRect') {
                    assert.deepEqual(args, [node.x ?? 0, node.y ?? 0, node.width, node.height].map(Number));
                } else {
                    assert.deepEqual(args.slice(0, 3), [node.textContent, Number(node.x), Number(node.y)]);
                    assert.equal(state.font, node['font-size'] + 'px ' + node['font-family']);
                    assert.equal(state.textBaseline, 'middle');
                    assert.equal(node['dominant-baseline'], 'alphabetic');
                    assert.equal(Number(node.dy), node['font-size'] * .28);
                    if (args[3] < args[0].length * node['font-size'] * .55) {
                        assert.equal(Number(node.textLength), args[3]);
                        assert.equal(node.lengthAdjust, 'spacingAndGlyphs');
                    }
                    assert.equal(state.textAlign === 'center', node['text-anchor'] === 'middle');
                }
            }
        }
    }
});
