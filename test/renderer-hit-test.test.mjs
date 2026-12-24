import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hitTestNode } from '@grundyjs/algiviz/renderer';

const center = { x: 30, y: 40 };
const node = { id: 'a', view: {}, center, radius: 8, outerRadius: 10, presence: 1 };
const size = { width: 100, height: 100 };

test('hitTestNode includes the outer outline and returns the original geometry', () => {
    const frame = { size, nodes: [node] };
    assert.equal(hitTestNode(frame, center), node);
    assert.equal(hitTestNode(frame, { x: 39, y: 40 }), node);
    assert.equal(hitTestNode(frame, { x: 36, y: 48 }), node);
    assert.equal(hitTestNode(frame, { x: 36, y: 48.01 }), undefined);
    assert.equal(hitTestNode(frame, { x: NaN, y: 40 }), undefined);
    assert.equal(hitTestNode(frame, { x: 30, y: Infinity }), undefined);
    assert.equal(hitTestNode({ size, nodes: [] }, center), undefined);
});

test('hitTestNode prefers the last visible hit over a closer node without changing paint order', () => {
    const fading = { ...node, id: 'b', center: { x: 38, y: 40 }, presence: .1 };
    const hidden = { ...node, id: 'c', presence: 0 };
    const frame = { size, nodes: Object.freeze([node, fading, hidden]) };
    assert.equal(hitTestNode(frame, center), fading);
    assert.equal(hitTestNode(frame, { x: 25, y: 40 }), node);
    assert.equal(hitTestNode({ size, nodes: [fading, node] }, center), node);
});
