import { Player } from '@grundyjs/algiviz/player';
import { mapFrame } from '@grundyjs/algiviz/playback';
import { createTreeRenderer as createSvgTree } from '@grundyjs/algiviz/svg/tree';
import { createTreeRenderer as createCanvasTree } from '@grundyjs/algiviz/canvas/tree';
import { createRendererSwitch } from '@grundyjs/algiviz/renderer';
import { prepareTreeSession, treeRewindCapacity } from './tree-player-session.mjs';
import { drawMarkedEdge } from './edge-marker.mjs';

export function mountTreePlayerDemo() {
    const canvas = document.querySelector('canvas'), status = document.querySelector('#status'), modeInput = document.querySelector('#mode');
    const stage = document.querySelector('.stage'), svg = stage.querySelector('svg'), backend = document.querySelector('#backend');
    const settings = {
        theme: 'dark', emptySlots: 'visible', nodeRadius: 20, nodeLabelFont: 'bold 15px sans-serif',
        drawNode({ painter, view, center, radius, drawDefault }) {
            drawDefault();
            if (view.root) painter.rect({
                x: center.x - radius * .32, y: center.y - radius * .76,
                width: radius * .64, height: radius * .14,
                fill: view.result || view.role === 'active' ? '#101827' : '#83e6cf'
            });
        },
        drawEdge: drawMarkedEdge,
    };
    const outlines = { doubleOutlineNodeIds: ['n1'] };
    const canvasTree = createCanvasTree(settings), svgTree = createSvgTree(settings);
    let player, view, mode = 'generator', restoreRequest = 0;
    const showError = error => { document.querySelector('#error').textContent = error instanceof Error ? error.message : String(error); };
    function mount() {
        view = createRendererSwitch({
            canvas: { element: canvas, renderer: canvasTree },
            svg: { element: svg, renderer: svgTree },
            initial: backend.value,
            size: width => ({ width, height: Math.max(280, Math.min(440, width * .6)) })
        });
        load();
    }
    function render(frame) {
        view.render(mapFrame(frame, state => state.visual), outlines);
        const text = `Step ${frame.stepIndex}: ${frame.current.message}`;
        if (status.textContent !== text) status.textContent = text;
    }
    function load(nextMode = mode) {
        const options = prepareTreeSession(nextMode, canvasTree.layout), speed = player?.status.speed ?? 1;
        player?.dispose();
        player = new Player(document.querySelector('#player'), { ...options, viewport: stage, autoHide: false, render, onError: showError,
            onStatus(state) { status.setAttribute('aria-live', state.phase === 'playing' ? 'off' : 'polite'); } });
        mode = nextMode; modeInput.value = mode; document.querySelector('#error').textContent = '';
        document.querySelector('#mode-note').textContent = mode === 'history'
            ? 'Full history: drag the slider to inspect the rotation. Restart creates a fresh trace.'
            : `Generator: states are read on demand. Previous keeps the last ${treeRewindCapacity} steps. Restart creates a fresh trace.`;
        player.setSpeed(speed); player.start();
    }
    modeInput.innerHTML = `<option value="generator">Generator · last ${treeRewindCapacity} steps</option><option value="history">Full history · seeking</option>`;
    backend.onchange = () => view.setBackend(backend.value);
    modeInput.onchange = () => { try { load(modeInput.value); } catch (error) { modeInput.value = mode; showError(error); } };
    window.addEventListener('pagehide', () => { cancelAnimationFrame(restoreRequest); player.dispose(); view.dispose(); player = undefined; });
    window.addEventListener('pageshow', event => {
        if (event.persisted) mount();
        cancelAnimationFrame(restoreRequest); restoreRequest = requestAnimationFrame(() => { modeInput.value = mode; });
    });
    mount();
}
