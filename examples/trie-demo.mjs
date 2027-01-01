import { createGeometryTooltip } from './node-tooltip.mjs';
import { createTreeRenderer as canvasTree } from '@grundyjs/algiviz/canvas/tree';
import { createTreeRenderer as svgTree } from '@grundyjs/algiviz/svg/tree';
import { createRendererSwitch } from '@grundyjs/algiviz/renderer';
import { Player } from '@grundyjs/algiviz/player';
import { mapFrame } from '@grundyjs/algiviz/playback';
import { trieSession, words, target } from './trie-algorithm.mjs';

const $ = selector => document.querySelector(selector);
const stage = $('.stage'), tip = $('#tip'), backend = $('#backend'), mode = $('#mode');
for (const word of [...words, target]) {
    const token = document.createElement(word === target ? 'strong' : 'span');
    token.textContent = word === target ? '+ ' + word : word;
    $('#words').append(token);
}

const settings = {
    theme: 'dark', nodeRadius: 19, nodeLabelFont: '600 16px system-ui',
    horizontalGap: 3, levelGap: 1.65,
    colors: { node: '#2c405e', active: '#a66114', result: '#167567' },
    roleColors: { path: '#23675f' },
    onNodeGeometry: createGeometryTooltip(stage, tip, node => node.view.node.data.prefix || '∅')
};
const bitmap = canvasTree(settings), vector = svgTree(settings);
let view, player;
function render(frame) {
    const tree = mapFrame(frame, state => state.visual);
    const doubleOutlineNodeIds = tree.current.tree.nodes.filter(n => n.data.terminal).map(n => n.id);
    view.render(tree, { doubleOutlineNodeIds });
    if ($('#message').textContent !== frame.current.message) {
        $('#step').textContent = 'Step ' + frame.stepIndex;
        $('#message').textContent = frame.current.message;
    }
}
function load() {
    const session = trieSession(mode.value, bitmap.layout);
    const speed = player?.status.speed ?? 1;
    player?.dispose();
    player = new Player($('#player'), {
        ...session, render, viewport: stage, autoHide: false,
        onError(error) { $('#error').textContent = error.message; }
    });
    player.setSpeed(speed);
    player.start();
}
function mount() {
    view = createRendererSwitch({
        canvas: { element: $('canvas'), renderer: bitmap },
        svg: { element: $('.stage svg'), renderer: vector },
        initial: backend.value,
        // Scale the entire drawing on narrow screens so adjacent outlines stay separate.
        size: width => ({ width: Math.max(440, width), height: Math.max(300, Math.min(430, width * .55)) })
    });
    load();
}
backend.onchange = () => view.setBackend(backend.value);
mode.onchange = load;
window.addEventListener('pagehide', () => { player.dispose(); player = undefined; view.dispose(); });
window.addEventListener('pageshow', event => { if (event.persisted) mount(); });
mount();
