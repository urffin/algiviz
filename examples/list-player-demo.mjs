import { Player } from '@grundyjs/algiviz/player';
import { mapFrame } from '@grundyjs/algiviz/playback';
import { createListRenderer as createSvgList } from '@grundyjs/algiviz/svg/list';
import { createListRenderer as createCanvasList } from '@grundyjs/algiviz/canvas/list';
import { createCanvasViewport } from '@grundyjs/algiviz/canvas/viewport';
import { prepareListSession, listRewindCapacity } from './list-player-algorithm.mjs';

const host = document.querySelector('#player');
const stage = host.querySelector('.stage');
const canvas = stage.querySelector('canvas'), svg = stage.querySelector('svg');
const backend = document.querySelector('#backend');
const status = document.querySelector('#status');
const modeInput = document.querySelector('#mode');
const errorOutput = document.querySelector('#error');
const settings = {
    theme: 'dark',
    colors: { active: '#a35d06', caption: '#ffffff' },
    presentNode: ({ node }) => ({ label: String(node.value) }),
};
const canvasList = createCanvasList(settings), svgList = createSvgList(settings);
let player, viewport;
let mode = 'generator', speed = 1;

function showError(error) {
    errorOutput.textContent = error instanceof Error ? error.message : String(error);
}

function draw(frame) {
    const size = viewport.resize(width => Math.max(180, Math.min(340, width * 0.44)));
    if (!size) return;
    const visual = mapFrame(frame, state => state.visual);
    if (backend.value === 'SVG') svgList.render(svg, visual, size);
    else canvasList.render(viewport.context, visual, size);
}

function redraw() {
    if (player?.frame) draw(player.frame);
}

function switchRenderer() {
    canvas.setAttribute('aria-hidden', String(backend.value !== 'Canvas'));
    svg.setAttribute('aria-hidden', String(backend.value !== 'SVG'));
    redraw();
}

function render(frame) {
    draw(frame);
    if (status.textContent !== frame.current.message) status.textContent = frame.current.message;
}

function load(nextMode) {
    const options = prepareListSession(nextMode, canvasList.layout);
    speed = player?.status.speed ?? speed;
    player?.dispose();
    errorOutput.textContent = '';
    player = new Player(host, {
        ...options, viewport: stage, autoHide: false, render, onError: showError,
        onStatus(state) { status.setAttribute('aria-live', state.phase === 'playing' ? 'off' : 'polite'); },
    });
    mode = nextMode;
    modeInput.value = mode;
    document.querySelector('#mode-note').textContent = mode === 'history'
        ? 'Drag the slider to inspect a transition.'
        : `Previous keeps up to ${listRewindCapacity} steps in the generator window.`;
    player.setSpeed(speed);
    player.start();
}

function mount() {
    viewport = createCanvasViewport(canvas, { onResize: redraw });
    switchRenderer();
    load(mode);
}

backend.addEventListener('change', switchRenderer);
modeInput.addEventListener('change', () => {
    try { load(modeInput.value); }
    catch (error) { modeInput.value = mode; showError(error); }
});
window.addEventListener('pagehide', () => {
    if (!player) return;
    speed = player.status.speed;
    player.dispose();
    viewport.dispose();
    player = undefined;
});
window.addEventListener('pageshow', event => {
    if (event.persisted && !player) mount();
    modeInput.value = mode;
});
mount();
