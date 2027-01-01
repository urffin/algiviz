import { drawMarkedEdge } from './edge-marker.mjs';
import { createGeometryTooltip } from './node-tooltip.mjs';
import { mapFrame } from '@grundyjs/algiviz/playback';
import { createGraphRenderer as createSvgGraph } from '@grundyjs/algiviz/svg/graph';
import { createGraphRenderer as createCanvasGraph } from '@grundyjs/algiviz/canvas/graph';
import { createRendererSwitch } from '@grundyjs/algiviz/renderer';
import { Player } from '@grundyjs/algiviz/player';
import { prepareContractionSession } from './graph-contraction.mjs';

const host = document.querySelector('#player');
const canvas = host.querySelector('canvas');
const status = document.querySelector('#status');
const modeInput = document.querySelector('#mode');
const errorOutput = document.querySelector('#error');
const stage = host.querySelector('.stage'), svg = stage.querySelector('svg');
const backend = document.querySelector('#backend');
const showEntry = document.querySelector('#show-entry');
const settings = {
    theme: 'dark', topologyTransitions: true, nodeRadius: 19,
    edgeLabels: { placement: 'auto', fallback: 'callout' },
    onEdgeGeometry: createGeometryTooltip(stage, stage.querySelector('#tip'), ({ id, view, presence }) => {
        const fade = presence === 1 ? '' : ' · ' + Math.round(presence * 100) + '%';
        if (!view.edge) return (fade ? id : 'Vertex ' + id) + fade;
        return 'Edge ' + id + ' · ' + view.edge.from + '–' + view.edge.to + fade;
    }),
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
let player, view;
let mode = 'generator', speed = 1;

function showError(error) {
    errorOutput.textContent = error instanceof Error ? error.message : String(error);
}

function render(frame) {
    view.render(mapFrame(frame, state => state.visual));
    const { current } = frame;
    if (status.textContent !== current.message) status.textContent = current.message;
}

function load(nextMode) {
    const options = prepareContractionSession(nextMode, showEntry.checked);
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
    view = createRendererSwitch({
        canvas: { element: canvas, renderer: canvasGraph },
        svg: { element: svg, renderer: svgGraph },
        initial: backend.value,
        size: width => ({ width, height: Math.max(230, Math.min(420, width * .54)) })
    });
    load(mode);
}

backend.addEventListener('change', () => view.setBackend(backend.value));
showEntry.addEventListener('change', () => load(mode));
modeInput.addEventListener('change', () => {
    try { load(modeInput.value); }
    catch (error) { modeInput.value = mode; showError(error); }
});
window.addEventListener('pagehide', () => {
    if (!player) return;
    speed = player.status.speed;
    player.dispose();
    view.dispose();
    player = undefined;
});
window.addEventListener('pageshow', event => {
    if (event.persisted && !player) mount();
    modeInput.value = mode;
});
mount();
