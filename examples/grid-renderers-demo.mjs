import { Player } from '@grundyjs/algiviz/player';
import { mapFrame } from '@grundyjs/algiviz/playback';
import { createRendererSwitch } from '@grundyjs/algiviz/renderer';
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
let player, view;

function update(id, text) {
    const node = byId(id);
    if (node.textContent !== text) node.textContent = text;
}

function render(frame) {
    view.render(mapFrame(frame, state => state.visual));
    const { message, queue, counters } = frame.current;
    update('status', `Step ${frame.stepIndex} · ${message}`);
    update('counters', `Discovered ${counters.discovered} · Dequeued ${counters.dequeued}`);
    update('queue', `Queue (${queue.length})  ${queue.map(describeCell).join(' → ') || 'empty'}`);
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
    view = createRendererSwitch({
        canvas: { element: canvas, renderer: renderers.canvas },
        svg: { element: svg, renderer: renderers.svg },
        initial: backend.value,
        size(width, frame) {
            const { rows, columns } = frame.current.grid;
            return { width, height: Math.min(440, width * rows / columns) };
        }
    });
    load();
}

backend.addEventListener('change', () => view.setBackend(backend.value));
for (const input of [preset, mode]) input.addEventListener('change', load);
fade.addEventListener('click', () => {
    player.pause();
    player.seek(player.status.durationMs - timing.finalHoldMs - timing.stepDurationMs / 2);
});
addEventListener('pagehide', () => {
    player.dispose();
    view.dispose();
    player = undefined;
});
addEventListener('pageshow', event => { if (event.persisted) mount(); });
mount();
