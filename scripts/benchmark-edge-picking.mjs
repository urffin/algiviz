import { createGraphTrace } from '@grundyjs/algiviz/graph';
import { createGraphRenderer } from '@grundyjs/algiviz/canvas/graph';
import { hitTestEdge } from '@grundyjs/algiviz/renderer';

// CPU only. Exercise local and long bent routes, including misses, without browser rasterization.
const size = { width: 1280, height: 720 };
const noop = () => {};
const ctx = new Proxy({ canvas: size }, { get: (target, key) => key in target ? target[key] : noop });
const probes = Array.from({ length: 256 }, (_, i) => ({ x: (i * 197) % size.width, y: (i * 83) % size.height }));
const options = { tolerance: 4 };
function median(run, count) {
    run();
    const samples = [];
    for (let sample = 0; sample < 5; sample++) {
        const start = performance.now();
        run();
        samples.push((performance.now() - start) / count);
    }
    return +samples.sort((a, b) => a - b)[2].toFixed(4);
}
for (const columns of [16, 32]) {
    const nodes = [], edges = [], layout = [];
    for (let i = 0; i < columns ** 2; i++) {
        const id = String(i);
        nodes.push({ id, label: '' });
        layout.push({ nodeId: id, x: (i % columns) * 1.8, y: Math.floor(i / columns) });
        for (const to of [(i + 1) % columns ** 2, (i * 43 + 7) % columns ** 2]) {
            edges.push({ id: String(edges.length), from: id, to: String(to), directed: true });
        }
    }
    const { state } = createGraphTrace({ nodes, edges }, { layout }).start();
    const frame = { previous: state, current: state, progress: 1 };
    const settings = { theme: 'dark', nodeRadius: 4, edgeBend: () => 20 };
    let snapshot;
    const plain = createGraphRenderer(settings);
    const observed = createGraphRenderer({ ...settings, onEdgeGeometry(value) { snapshot = value; } });
    const draw = renderer => median(() => {
        for (let i = 0; i < 5; i++) renderer.render(ctx, frame, size);
    }, 5);
    const plainMs = draw(plain), observedMs = draw(observed);
    let hits;
    const queryMs = median(() => {
        hits = 0;
        for (const p of probes) if (hitTestEdge(snapshot, p, options)) hits++;
    }, probes.length);
    console.log(JSON.stringify({ nodes: nodes.length, edges: snapshot.edges.length, plainMs, observedMs,
        probes: probes.length, hits, queryMs }));
}
