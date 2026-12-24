import { Player } from '@grundyjs/algiviz/player';
import { createArrayView } from './array-renderers-views.mjs';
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
let player, view;

function render(frame) {
    view.render(frame);
    const message = `Step ${frame.stepIndex} · ${frame.event.type} · ${Math.round(frame.progress * 100)}%`;
    if (frameOutput.textContent !== message) frameOutput.textContent = message;
}

backend.addEventListener('change', () => view.setBackend(backend.value));
document.querySelector('#swap').addEventListener('click', () => {
    player.pause();
    player.seek((firstSwap - .65) * timing.stepDurationMs);
});

function mount() {
    view = createArrayView(canvas, svg, backend.value);
    player = new Player(host, {
        ...timing, stepHistory: () => steps, viewport: stage, autoHide: false, render,
        onError(error) { errorOutput.textContent = String(error); }
    });
    player.start();
}

addEventListener('pagehide', () => {
    player.dispose();
    view.dispose();
    player = undefined;
});
addEventListener('pageshow', event => { if (event.persisted) mount(); });
mount();
