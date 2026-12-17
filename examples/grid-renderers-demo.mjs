import { Player } from '@grundyjs/algiviz/player';
import { mapFrame } from '@grundyjs/algiviz/playback';
import { createCanvasViewport } from '@grundyjs/algiviz/canvas/viewport';
import { gridBfsPresets, describeCell } from './grid-player-algorithm.mjs';
import { prepareGridSession, gridRewindCapacity } from './grid-player-session.mjs';
import { timing } from './player-settings.mjs';
import { createMazeRenderers } from './grid-renderers-views.mjs';

const byId = id => document.getElementById(id);
const stage = document.querySelector('.stage');
const canvas = stage.querySelector('canvas'), svg = stage.querySelector('svg');
const backend = byId('backend'), mode = byId('mode'), preset = byId('preset'), fade = byId('fade');
for (const [id, maze] of Object.entries(gridBfsPresets)) preset.add(new Option(maze.label, id));
const renderers = createMazeRenderers();
let player, viewport;

function update(id, text) {
    const node = byId(id);
    if (node.textContent !== text) node.textContent = text;
}

function draw(frame) {
    // Keep Canvas in flow even in SVG mode so both surfaces share one size observer.
    const { rows, columns } = frame.current.visual.grid;
    const size = viewport.resize(width => Math.min(440, width * rows / columns));
    if (!size || size.width < 32) return;
    const visual = mapFrame(frame, state => state.visual);
    if (backend.value === 'SVG') renderers.svg.render(svg, visual, size);
    else renderers.canvas.render(viewport.context, visual, size);
}

function render(frame) {
    draw(frame);
    const { message, queue, counters } = frame.current;
    update('status', `Step ${frame.stepIndex} · ${message}`);
    update('counters', `Discovered ${counters.discovered} · Dequeued ${counters.dequeued}`);
    update('queue', `Queue (${queue.length})  ${queue.map(describeCell).join(' → ') || 'empty'}`);
}

function redraw() {
    if (player?.frame) draw(player.frame);
}

function switchRenderer() {
    canvas.setAttribute('aria-hidden', String(backend.value !== 'Canvas'));
    svg.setAttribute('aria-hidden', String(backend.value !== 'SVG'));
    redraw();
}

function showError(error) {
    update('error', error instanceof Error ? error.message : String(error));
}

function load() {
    const options = prepareGridSession(mode.value, gridBfsPresets[preset.value]);
    const speed = player?.status.speed ?? 1;
    player?.dispose();
    update('error', '');
    fade.hidden = mode.value !== 'history' || preset.value !== 'passages';
    update('hint', mode.value === 'history' ? 'Drag the timeline to revisit any step.'
        : `Previous and Next replay the last ${gridRewindCapacity} positions. Restart begins a fresh search.`);
    player = new Player(byId('player'), {
        ...options, viewport: stage, autoHide: false, render, onError: showError,
        onStatus({ phase }) { byId('status').setAttribute('aria-live', phase === 'playing' ? 'off' : 'polite'); }
    });
    player.setSpeed(speed);
    player.start();
}

function mount() {
    viewport = createCanvasViewport(canvas, { onResize: redraw });
    switchRenderer();
    load();
}

backend.addEventListener('change', switchRenderer);
for (const input of [preset, mode]) input.addEventListener('change', load);
fade.addEventListener('click', () => {
    player.pause();
    player.seek(player.status.durationMs - timing.finalHoldMs - timing.stepDurationMs / 2);
});
addEventListener('pagehide', () => {
    player.dispose();
    viewport.dispose();
    player = undefined;
});
addEventListener('pageshow', event => { if (event.persisted) mount(); });
mount();
