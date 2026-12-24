import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createTreeRenderer as canvasTree } from '@grundyjs/algiviz/canvas/tree';
import { createTreeRenderer as svgTree } from '@grundyjs/algiviz/svg/tree';
import { Player } from '@grundyjs/algiviz/player';
import { mapFrame } from '@grundyjs/algiviz/playback';
import { trieSession, target, words } from '../examples/trie-algorithm.mjs';
import { dom } from './player-test-dom.mjs';
import { recording } from './tree-canvas-context.mjs';
import { svgRoot } from './svg-root.mjs';

test('Trie shares prefixes, adds only missing letters and preserves earlier snapshots', () => {
    let layouts = 0;
    const tree = canvasTree({ theme: 'light' });
    const layout = input => { layouts++; return tree.layout(input); };
    const { stepSource, isTerminal } = trieSession('generator', layout);
    const source = stepSource();
    assert.equal(layouts, 0);
    const initial = source.next().value;
    source.return();
    assert.equal(layouts, 1);
    assert.equal(source.next().done, true);
    const steps = trieSession('history', layout).stepHistory();
    assert.deepEqual([...stepSource()], steps);
    assert.deepEqual(steps[0], initial);
    assert.notEqual(steps[0].state.visual, initial.state.visual);
    assert.deepEqual(steps.filter(isTerminal), [steps.at(-1)]);
    assert.deepEqual(steps.filter(s => s.event.type === 'edit')
        .map(s => s.state.visual.tree.nodes.at(-1).id), ['cap', 'cape']);
    for (const { state: { visual: { tree } } } of steps) {
        assert.equal(new Set(tree.nodes.map(n => n.id)).size, tree.nodes.length);
        for (const { parentId, childId } of tree.links) {
            assert.equal(parentId, childId.slice(0, -1) || 'root');
        }
    }
    const dictionary = s => s.state.visual.tree.nodes.filter(n => n.data.terminal).map(n => n.data.prefix);
    assert.deepEqual(dictionary(steps[0]), words);
    assert.deepEqual(dictionary(steps.at(-1)), [...words, target]);
});

test('Trie delivers current prefixes and outline radii through Player rewind in both modes', async () => {
    for (const mode of ['history', 'generator']) {
        const env = dom(), ctx = recording().ctx, root = svgRoot();
        let geometry;
        const settings = { theme: 'dark', onNodeGeometry: next => { geometry = next; } };
        const bitmap = canvasTree(settings), vector = svgTree(settings);
        const player = new Player(env.container(), {
            ...trieSession(mode, bitmap.layout),
            render(frame) {
                const tree = mapFrame(frame, state => state.visual);
                const doubleOutlineNodeIds = tree.current.tree.nodes.filter(n => n.data.terminal).map(n => n.id);
                const size = { width: 640, height: 400 };
                bitmap.render(ctx, tree, size, { doubleOutlineNodeIds });
                const canvasFrame = geometry;
                vector.render(root, tree, size, { doubleOutlineNodeIds });
                assert.deepEqual(geometry, canvasFrame);
            }
        });
        player.start();
        const initial = geometry;
        const find = id => geometry.nodes.find(n => n.id === id);
        assert.ok(find('car').outerRadius > find('car').radius);
        assert.equal(find('ca').outerRadius, find('ca').radius);
        for (let i = 0; i < 7; i++) player.next();
        const end = geometry;
        assert.equal(find('cape').view.node.data.prefix, target);
        assert.notDeepEqual(find('car').center, initial.nodes.find(n => n.id === 'car').center);
        for (let i = 0; i < 7; i++) player.previous();
        assert.equal(find('cape'), undefined);
        assert.deepEqual(geometry, initial);
        for (let i = 0; i < 7; i++) player.next();
        assert.deepEqual(geometry, end);
        player.restart();
        assert.deepEqual(geometry, initial);
        player.dispose();
        assert.equal((await player.closed).errorCount, 0);
    }
});
