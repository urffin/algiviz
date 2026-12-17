import { Player } from '@grundyjs/algiviz/player';
import { mapFrame } from '@grundyjs/algiviz/playback';
import { createTreeRenderer as createSvgTree } from '@grundyjs/algiviz/svg/tree';
import { createTreeRenderer as createCanvasTree } from '@grundyjs/algiviz/canvas/tree';
import { createCanvasViewport } from '@grundyjs/algiviz/canvas/viewport';
import { prepareTreeSession, treeRewindCapacity } from './tree-player-session.mjs';

// Both callbacks use the same logical coordinates, including mid-rotation.
function rootMark({ center, radius, view }) {
    return { x: center.x - radius * .32, y: center.y - radius * .76,
        width: radius * .64, height: radius * .14, fill: view.result || view.role === 'active' ? '#101827' : '#83e6cf' };
}

export function mountTreePlayerDemo() {
    const canvas = document.querySelector('canvas'), status = document.querySelector('#status'), modeInput = document.querySelector('#mode');
    const stage = document.querySelector('.stage'), svg = stage.querySelector('svg'), backend = document.querySelector('#backend');
    const settings = { theme: 'dark', emptySlots: 'visible', nodeRadius: 20, nodeLabelFont: 'bold 15px sans-serif' };
    const outlines = { doubleOutlineNodeIds: ['n1'] };
    const canvasTree = createCanvasTree({ ...settings, drawNode(drawing) {
        drawing.drawDefault();
        if (!drawing.view.root) return;
        const { x, y, width, height, fill } = rootMark(drawing);
        drawing.ctx.fillStyle = fill;
        drawing.ctx.fillRect(x, y, width, height);
    } });
    const svgTree = createSvgTree({ ...settings, drawNode(drawing) {
        drawing.drawDefault();
        if (!drawing.view.root) return;
        const mark = drawing.group.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'rect');
        for (const [key, value] of Object.entries(rootMark(drawing))) mark.setAttribute(key, value);
        drawing.group.append(mark);
    } });
    let player, viewport, mode = 'generator', restoreRequest = 0;
    const showError = error => { document.querySelector('#error').textContent = error instanceof Error ? error.message : String(error); };
    function redraw() {
        if (player?.frame) draw(player.frame);
    }
    function switchRenderer() {
        canvas.setAttribute('aria-hidden', String(backend.value !== 'Canvas'));
        svg.setAttribute('aria-hidden', String(backend.value !== 'SVG'));
        redraw();
    }
    function mountViewport() {
        viewport = createCanvasViewport(canvas, { onResize: redraw });
        switchRenderer();
    }
    function draw(frame) {
        const size = viewport.resize(width => Math.max(280, Math.min(440, width * .6)));
        if (!size) return;
        const visual = mapFrame(frame, state => state.visual);
        if (backend.value === 'SVG') svgTree.render(svg, visual, size, outlines);
        else canvasTree.render(viewport.context, visual, size, outlines);
    }
    function render(frame) {
        draw(frame);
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
    backend.onchange = switchRenderer;
    modeInput.onchange = () => { try { load(modeInput.value); } catch (error) { modeInput.value = mode; showError(error); } };
    window.addEventListener('pagehide', () => { cancelAnimationFrame(restoreRequest); player.dispose(); viewport.dispose(); player = undefined; });
    window.addEventListener('pageshow', event => {
        if (event.persisted) { mountViewport(); load(); }
        cancelAnimationFrame(restoreRequest); restoreRequest = requestAnimationFrame(() => { modeInput.value = mode; });
    });
    mountViewport(); load();
}
