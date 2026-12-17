import { createCanvasViewport } from '@grundyjs/algiviz/canvas/viewport';
import { Player } from '@grundyjs/algiviz/player';
import { createArrayViews } from './array-renderers-views.mjs';
import { bubble } from './algorithms.mjs';
import { timing } from './player-settings.mjs';

const host = document.querySelector('#player');
const stage = host.querySelector('.stage');
const canvas = stage.querySelector('canvas');
const svg = stage.querySelector('svg');
const backend = document.querySelector('#backend');
const frameOutput = document.querySelector('#frame');
const errorOutput = document.querySelector('#error');
const steps = bubble.steps([5, 2, 4, 1]);
const firstSwap = steps.findIndex(step => step.event.type === 'swap');
let active, player, viewport, renderers;

function render(frame) {
    renderers[active](frame);
    const message = `Step ${frame.stepIndex} · ${frame.event.type} · ${Math.round(frame.progress * 100)}%`;
    if (frameOutput.textContent !== message) frameOutput.textContent = message;
}

function switchRenderer() {
    active = backend.value;
    canvas.hidden = active !== 'Canvas';
    svg.toggleAttribute('hidden', active !== 'SVG');
    // The viewport can only measure the canvas after it becomes visible.
    if (player?.frame) renderers[active](player.frame);
}

backend.addEventListener('change', switchRenderer);
document.querySelector('#swap').addEventListener('click', () => {
    player.pause();
    player.seek((firstSwap - .65) * timing.stepDurationMs);
});

function mount() {
    viewport = createCanvasViewport(canvas, {
        onResize() {
            if (active === 'Canvas' && player?.frame) renderers.Canvas(player.frame);
        }
    });
    renderers = createArrayViews(viewport, svg);
    switchRenderer();
    player = new Player(host, {
        ...timing, stepHistory: () => steps, viewport: stage, autoHide: false, render,
        onError(error) { errorOutput.textContent = String(error); }
    });
    player.start();
}

addEventListener('pagehide', () => {
    player.dispose();
    viewport.dispose();
    player = undefined;
});
addEventListener('pageshow', event => { if (event.persisted) mount(); });
mount();
