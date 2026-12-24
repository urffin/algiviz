import assert from 'node:assert/strict';
import test from 'node:test';
import { createRendererSwitch } from '@grundyjs/algiviz/renderer';
import { createGridRenderer as canvasGrid } from '@grundyjs/algiviz/canvas/grid';
import { createGridRenderer as svgGrid } from '@grundyjs/algiviz/svg/grid';
import { createTreeRenderer as canvasTree } from '@grundyjs/algiviz/canvas/tree';
import { createTreeRenderer as svgTree } from '@grundyjs/algiviz/svg/tree';
import { states, endpoint } from './grid-canvas-fixtures.mjs';
import { rotation } from './tree-canvas-fixtures.mjs';
import { recording } from './graph-canvas-context.mjs';
import { svgRoot } from './svg-root.mjs';
import { fixture } from './viewport-fixture.mjs';

const settings = { theme: 'dark' };

function setup(bitmap, vector, size, initial) {
    const env = fixture({ ratio: 2 });
    const target = recording(), svg = svgRoot();
    const { canvas } = env;
    svg.style = {};
    canvas.setAttribute = (key, value) => { canvas[key] = value; };
    canvas.getContext = () => target.ctx;
    Object.defineProperty(target.ctx, 'canvas', { value: canvas });
    const view = createRendererSwitch({
        canvas: { element: canvas, renderer: bitmap },
        svg: { element: svg, renderer: vector },
        size, initial
    });
    return { ...env, target, svg, switcher: view };
}

test('Grid recomputes size from the retained frame on resize in SVG and Canvas', () => {
    const env = setup(canvasGrid(settings), svgGrid(settings), (width, frame) => {
        const { rows, columns } = frame.current.grid;
        return { width, height: width * rows / columns };
    }, 'svg');
    const { canvas, svg, switcher } = env;
    assert.equal(switcher.backend, 'svg');
    env.hide();
    switcher.render(endpoint(states().done.state));
    assert.equal(svg.children.length, 0);
    env.hide(false);
    env.observers[0].fire();
    env.flush();
    assert.equal(svg.viewBox, '0 0 300 200');
    assert.ok(svg.nodes.some(n => n.textContent === 'd=3'));
    env.computed.width = '450px';
    env.observers[0].fire();
    env.flush();
    assert.equal(svg.viewBox, '0 0 450 300');
    switcher.setBackend('canvas');
    assert.equal(canvas.height, 600);
    assert.ok(env.target.calls('fillText').some(c => c.args[0] === 'd=3'));
    env.view.devicePixelRatio = 1;
    env.media.at(-1).emit('change');
    env.flush();
    assert.equal(canvas.height, 300);
    switcher.dispose();
});

test('Tree retains per-frame outlines during a rotation, replaces them on the next frame', () => {
    const { switcher, svg, target } = setup(canvasTree(settings), svgTree(settings), { width: 640, height: 400 });
    const { frame } = rotation();
    switcher.render(frame(.5), { doubleOutlineNodeIds: ['B'] });
    const circles = target.calls('arc').length;
    switcher.setBackend('svg');
    const body = () => svg.nodes.find(n => n['data-node'] === 'B').children;
    assert.equal(body().filter(n => n.tag === 'circle').length, 2);
    const mid = svg.children;
    switcher.setBackend('canvas');
    assert.equal(target.calls('arc').length, circles * 2);
    switcher.setBackend('svg');
    assert.deepEqual(svg.children, mid);
    switcher.render(frame(1));
    switcher.redraw();
    assert.equal(body().filter(n => n.tag === 'circle').length, 1);
    switcher.dispose();
});

test('selection works before playback, retains one successful frame, and cleans up pending resize', () => {
    const calls = [];
    const renderer = { render(target, frame) {
        if (frame === 'broken') throw Error('rejected');
        calls.push(frame);
    } };
    const env = setup(renderer, renderer, { width: 120, height: 60 });
    const { switcher } = env;
    switcher.setBackend('svg');
    switcher.redraw();
    assert.deepEqual(calls, []);
    switcher.render(1);
    switcher.render(2);
    assert.throws(() => switcher.render('broken'), /rejected/);
    switcher.setBackend('svg');
    assert.throws(() => switcher.setBackend('unknown'), TypeError);
    switcher.setBackend('canvas');
    switcher.redraw();
    assert.deepEqual(calls, [1, 2, 2, 2]);
    env.observers[0].fire();
    switcher.dispose();
    switcher.dispose();
    assert.equal(env.frames.size, 0);
    assert.equal(env.view.count, 0);
    assert.equal(env.media[0].count, 0);
    assert.equal(env.observers[0].connected, false);
    assert.throws(() => switcher.redraw(), /disposed/);
    assert.throws(() => switcher.setBackend('svg'), /disposed/);
    assert.throws(() => switcher.render(3), /disposed/);
});

test('invalid sizes and failed target switches do not select a broken renderer', () => {
    const ok = { render() {} }, fail = { render() { throw Error('failed'); } };
    const size = { width: 120, height: 60 };
    assert.throws(() => setup(ok, ok, size, 'other'), TypeError);
    assert.throws(() => setup(ok, ok, { width: 0, height: 60 }), RangeError);
    const { switcher, canvas } = setup(ok, fail, (_, frame) => frame);
    assert.throws(() => switcher.render({ width: 100, height: NaN }), RangeError);
    switcher.render(size);
    assert.throws(() => switcher.setBackend('svg'), /failed/);
    assert.equal(switcher.backend, 'canvas');
    assert.equal(canvas.style.visibility, 'visible');
    switcher.dispose();
});
