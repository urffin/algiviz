import { createGraphTrace } from '@grundyjs/algiviz/graph';
import { createGraphRenderer as canvasGraph } from '@grundyjs/algiviz/canvas/graph';
import { createGraphRenderer as svgGraph } from '@grundyjs/algiviz/svg/graph';
import { createTimeline } from '@grundyjs/algiviz/playback';
import { hitTestEdge, hitTestNode } from '@grundyjs/algiviz/renderer';
import { denseAhoLabelFrames, denseAhoRendererOptions } from './graph-edge-label-fixtures.mjs';
import { graphTopologySteps } from './graph-topology-fixture.mjs';
import { captureGraph } from './graph-edge-picking.mjs';

const find = id => document.getElementById(id);
const scene = find('scene'), margin = find('margin'), mask = find('mask'), progress = find('progress');
const routes = createGraphTrace({
    nodes: [...'ABCD'].map(id => ({ id })),
    edges: [
        ['верх', 'A', 'B'], ['центр', 'B', 'A'], ['низ', 'A', 'B'],
        ['петля 1', 'A', 'A'], ['петля 2', 'A', 'A'],
        ['диагональ 1', 'A', 'D'], ['диагональ 2', 'B', 'C'], ['дуга', 'C', 'D'],
    ].map(([id, from, to]) => ({ id, from, to, directed: true })),
}, { layout: [...'ABCD'].map((nodeId, i) => ({ nodeId, x: (i % 2) * 2, y: Math.floor(i / 2) })) }).start();
const reroute = createTimeline([...graphTopologySteps()], { stepDurationMs: 100, finalHoldMs: 10 });
const dense = createTimeline(denseAhoLabelFrames(), { stepDurationMs: 100, finalHoldMs: 10 });
const cases = {
    routes: {
        frame: () => ({ previous: routes.state, current: routes.state, progress: 1 }),
        options: { edgeBend: ({ edge }) => edge.id === 'дуга' ? 60 : undefined },
        hint: 'На пересечении выбирается верхнее ребро. Между линиями срабатывает ближайшая граница штриха. У вершины приоритет выше.',
    },
    reroute: {
        frame: () => reroute.sample(+progress.value),
        options: { topologyTransitions: true },
        hint: 'Сдвиньте ползунок перехода. У ребра e меняется конец с B на C. В середине перехода можно выбрать каждый из двух маршрутов.',
    },
    dense: {
        frame: () => dense.sample(100),
        options: { ...denseAhoRendererOptions, edgeLabels: { placement: 'auto', fallback: 'callout' } },
        hint: 'Проверьте плашки с буквами с учётом и без учёта их границ. Линии выносок не добавляют целей. Пунктир доступен по всей длине.',
    },
};

let point;
const panels = Array.from(document.querySelectorAll('.stage'), stage => {
    const overlay = document.createElement('canvas');
    overlay.className = 'overlay';
    stage.append(overlay);
    function probe(event) {
        const rect = stage.getBoundingClientRect();
        point = { x: (event.clientX - rect.left) * overlay.width / rect.width,
            y: (event.clientY - rect.top) * overlay.height / rect.height };
        inspect();
    }
    stage.onpointermove = stage.onpointerdown = probe;
    return { stage, overlay, output: stage.parentNode.querySelector('output') };
});

function inspect() {
    const tolerance = +margin.value;
    find('amount').textContent = tolerance + ' px';
    find('coords').textContent = 'x ' + point.x.toFixed(1) + ' · y ' + point.y.toFixed(1);
    const hits = panels.map(({ snapshot, overlay, output }) => {
        const node = hitTestNode(snapshot, point);
        const frame = mask.checked ? snapshot : { ...snapshot, badges: [] };
        const edge = hitTestEdge(frame, point, { tolerance, arrows: find('arrows').checked });
        const ctx = overlay.getContext('2d');
        ctx.clearRect(0, 0, overlay.width, overlay.height);
        ctx.strokeStyle = '#d84613';
        if (edge) {
            const arrowHit = edge.arrow.length && find('arrows').checked &&
                hitTestEdge(frame, point) === edge && hitTestEdge(frame, point, { arrows: false }) !== edge;
            const { from, to } = edge.view.edge;
            output.textContent = edge.id + ' · ' + from + ' → ' + to + (arrowHit ? ' · стрелка' : '');
            const [a, b, c, d] = edge.curve;
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.bezierCurveTo(b.x, b.y, c.x, c.y, d.x, d.y);
            if (edge.id.startsWith('fail:')) ctx.setLineDash([5, 4]);
            ctx.lineWidth = 3;
            ctx.stroke();
            if (edge.arrow.length) {
                ctx.fillStyle = ctx.strokeStyle;
                ctx.beginPath();
                for (const vertex of edge.arrow) ctx.lineTo(vertex.x, vertex.y);
                ctx.fill();
            }
            // Keep the highlight behind nodes and labels, just like the original stroke.
            ctx.globalCompositeOperation = 'destination-out';
            for (const { center, outerRadius } of snapshot.nodes) {
                ctx.beginPath();
                ctx.arc(center.x, center.y, outerRadius, 0, 2 * Math.PI);
                ctx.fill();
            }
            for (const box of snapshot.badges) ctx.clearRect(box.left, box.top, box.right - box.left, box.bottom - box.top);
            ctx.restore();
        } else output.textContent = node ? 'Вершина ' + node.id : 'Нет ребра';
        ctx.beginPath();
        ctx.arc(point.x, point.y, 5, 0, 2 * Math.PI);
        ctx.lineWidth = 2;
        ctx.stroke();
        return [snapshot.edges.indexOf(edge), output.textContent].join('/');
    });
    find('check').textContent = hits[0] === hits[1] ? 'Выбор совпадает' : 'Расхождение Canvas и SVG';
}

function render() {
    const { frame, options, hint } = cases[scene.value];
    const compact = scene.value === 'dense';
    const size = compact ? { width: 280, height: 310 } : { width: 460, height: 340 };
    const { width, height } = size, sample = frame();
    progress.parentNode.hidden = scene.value !== 'reroute';
    mask.parentNode.hidden = !compact;
    find('percent').textContent = progress.value + '%';
    find('hint').textContent = hint;
    for (const panel of panels) {
        const { overlay, stage } = panel;
        overlay.width = width;
        overlay.height = height;
        stage.style.maxWidth = compact ? '360px' : '100%';
        const surface = stage.firstElementChild;
        if (surface instanceof HTMLCanvasElement) {
            surface.width = width * 2;
            surface.height = height * 2;
            panel.snapshot = captureGraph(canvasGraph, surface.getContext('2d'), sample, size, options);
        } else {
            panel.snapshot = captureGraph(svgGraph, surface, sample, size, options);
        }
    }
    point ??= { x: width / 2, y: height / 2 };
    inspect();
}
scene.onchange = () => { point = undefined; render(); };
progress.oninput = render;
margin.oninput = mask.onchange = find('arrows').onchange = inspect;
render();
