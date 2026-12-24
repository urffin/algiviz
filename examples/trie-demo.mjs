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

// Both surfaces fill the same stage. Pointer coordinates are CSS pixels, never bitmap pixels.
let geometry, pinned, pointer;
function hitAt({ clientX, clientY }) {
    const bounds = stage.getBoundingClientRect();
    if (!geometry || !bounds.width || !bounds.height) return;
    const x = (clientX - bounds.left) * geometry.size.width / bounds.width;
    const y = (clientY - bounds.top) * geometry.size.height / bounds.height;
    for (let i = geometry.nodes.length - 1; i >= 0; i--) {
        const node = geometry.nodes[i];
        if (Math.hypot(x - node.center.x, y - node.center.y) <= node.outerRadius) return node;
    }
}

function refreshTip() {
    const hit = pinned ? geometry?.nodes.find(node => node.id === pinned) : pointer && hitAt(pointer);
    if (!hit) {
        pinned = undefined;
        tip.hidden = true;
        return;
    }
    const { center, outerRadius, view } = hit;
    const scaleY = stage.clientHeight / geometry.size.height;
    const below = (center.y - outerRadius) * scaleY < 40;
    const x = center.x * stage.clientWidth / geometry.size.width;
    tip.style.left = Math.min(stage.clientWidth - 30, Math.max(30, x)) + 'px';
    tip.style.top = (center.y + (below ? 1 : -1) * (outerRadius + 8)) * scaleY + 'px';
    tip.classList.toggle('below', below);
    const prefix = view.node.data.prefix || '∅';
    if (tip.textContent !== prefix) tip.textContent = prefix;
    tip.hidden = false;
}

stage.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' || pinned) return;
    pointer = { clientX: event.clientX, clientY: event.clientY };
    refreshTip();
});
stage.addEventListener('pointerleave', () => { pointer = undefined; refreshTip(); });
stage.addEventListener('click', event => {
    const hit = hitAt(event);
    pinned = hit?.id === pinned ? undefined : hit?.id;
    pointer = undefined;
    refreshTip();
});
stage.addEventListener('keydown', event => {
    const nodes = geometry?.nodes;
    if (!nodes?.length) return;
    const i = nodes.findIndex(node => node.id === pinned);
    switch (event.key) {
        case 'Escape': pinned = undefined; break;
        case 'Home': pinned = nodes[0].id; break;
        case 'End': pinned = nodes.at(-1).id; break;
        case 'ArrowLeft': pinned = nodes[Math.max(0, i - 1)].id; break;
        case 'ArrowRight': pinned = nodes[Math.min(nodes.length - 1, i + 1)].id; break;
        default: return;
    }
    event.preventDefault();
    pointer = undefined;
    refreshTip();
});

const settings = {
    theme: 'dark', nodeRadius: 19, nodeLabelFont: '600 16px system-ui',
    horizontalGap: 3, levelGap: 1.65,
    colors: { node: '#2c405e', active: '#a66114', result: '#167567' },
    roleColors: { path: '#23675f' },
    onNodeGeometry(snapshot) {
        geometry = snapshot;
        refreshTip();
    }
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
