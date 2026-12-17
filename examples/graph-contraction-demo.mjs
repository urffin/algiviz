import { drawMarkedEdge } from './edge-marker.mjs';
import { mapFrame } from '@grundyjs/algiviz/playback';
import { createGraphRenderer as createSvgGraph } from '@grundyjs/algiviz/svg/graph';
import { createGraphRenderer as createCanvasGraph } from '@grundyjs/algiviz/canvas/graph';
import { createCanvasViewport } from '@grundyjs/algiviz/canvas/viewport';
import { Player } from '@grundyjs/algiviz/player';
import { prepareContractionSession } from './graph-contraction.mjs';

const host = document.querySelector('#player');
const canvas = host.querySelector('canvas');
const status = document.querySelector('#status');
const modeInput = document.querySelector('#mode');
const errorOutput = document.querySelector('#error');
const stage = host.querySelector('.stage'), svg = stage.querySelector('svg');
const backend = document.querySelector('#backend');
const settings = {
    theme: 'dark', topologyTransitions: true, nodeRadius: 19,
    edgeLabels: { placement: 'auto', fallback: 'callout' },
    drawNode({ painter, view, center, radius, drawDefault }) {
        drawDefault();
        if (view.node.id === 'A' && radius > 4) painter.circle({
            ...center, radius: radius - 4, lineWidth: 2,
            stroke: view.role === 'active' || view.result ? '#101827' : '#83e6cf'
        });
    },
    drawEdge: drawMarkedEdge,
};
const canvasGraph = createCanvasGraph(settings), svgGraph = createSvgGraph(settings);
let player, viewport;
let mode = 'generator', speed = 1;

function showError(error) {
    errorOutput.textContent = error instanceof Error ? error.message : String(error);
}

function draw(frame) {
    const size = viewport.resize(width => Math.max(230, Math.min(420, width * .54)));
    if (!size) return;
    const visual = mapFrame(frame, state => state.visual);
    if (backend.value === 'SVG') svgGraph.render(svg, visual, size);
    else canvasGraph.render(viewport.context, visual, size);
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
    const { current } = frame;
    if (status.textContent !== current.message) status.textContent = current.message;
}

function load(nextMode) {
    const options = prepareContractionSession(nextMode);
    speed = player?.status.speed ?? speed;
    player?.dispose();
    errorOutput.textContent = '';
    player = new Player(host, {
        ...options, viewport: stage, autoHide: false, render, onError: showError,
        onStatus({ phase }) { status.setAttribute('aria-live', phase === 'playing' ? 'off' : 'polite'); },
    });
    mode = nextMode;
    modeInput.value = mode;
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
    viewport = undefined;
    player = undefined;
});
window.addEventListener('pageshow', event => {
    if (event.persisted && !player) mount();
    modeInput.value = mode;
});
mount();
