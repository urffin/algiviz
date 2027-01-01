import { hitTestEdge, hitTestNode } from '@grundyjs/algiviz/renderer';
import { curvePoint } from './edge-marker.mjs';

function edgeAnchor(curve) {
    // Stay above the labels near the middle, leaving room for the upper vertex.
    const dy = curve[3].y - curve[0].y;
    const clearance = 37; // 28 px tooltip, 8 px pointer and a 1 px gap.
    const t = Math.min(.5, Math.max(1 / 3, clearance / Math.abs(dy)));
    return curvePoint(curve, dy > 0 ? t : 1 - t);
}

function followPin(frame, pin) {
    if (!pin.curve) return frame.nodes.find(node => node.id === pin.id);
    // Both routes share an ID during a crossfade. Follow the selected endpoints
    // until that route disappears, then follow the surviving route of this edge.
    const { from, to } = pin.view.edge;
    const routes = frame.edges.filter(edge => edge.id === pin.id);
    return routes.find(({ view }) => view.edge.from === from && view.edge.to === to) ?? routes[0];
}

export function createGeometryTooltip(stage, tip, describe) {
    // Both surfaces fill the same stage. Pointer coordinates are CSS pixels, never bitmap pixels.
    let geometry, pinned, pointer;
    function hitAt({ clientX, clientY }) {
        const bounds = stage.getBoundingClientRect();
        if (!geometry || !bounds.width || !bounds.height) return;
        const x = (clientX - bounds.left) * geometry.size.width / bounds.width;
        const y = (clientY - bounds.top) * geometry.size.height / bounds.height;
        const node = hitTestNode(geometry, { x, y });
        if (node || !geometry.edges) return node;
        return hitTestEdge(geometry, { x, y }, { tolerance: 5 * geometry.size.width / bounds.width });
    }

    function refreshTip() {
        const hit = pinned ?? (pointer && hitAt(pointer));
        if (!hit) {
            tip.hidden = true;
            return;
        }
        const center = hit.center ?? edgeAnchor(hit.curve);
        const outerRadius = hit.outerRadius ?? 0;
        tip.classList.toggle('edge', !!hit.curve);
        const scaleY = stage.clientHeight / geometry.size.height;
        const below = (center.y - outerRadius) * scaleY < 40;
        const text = describe(hit);
        if (tip.textContent !== text) tip.textContent = text;
        tip.hidden = false;
        const x = center.x * stage.clientWidth / geometry.size.width;
        const margin = tip.offsetWidth / 2 + 3;
        const left = Math.min(stage.clientWidth - margin, Math.max(margin, x));
        tip.style.left = left + 'px';
        tip.style.setProperty('--tip-offset', (x - left) + 'px');
        tip.style.top = (center.y + (below ? 1 : -1) * (outerRadius + 8)) * scaleY + 'px';
        tip.classList.toggle('below', below);
    }

    stage.addEventListener('pointermove', event => {
        if (event.pointerType === 'touch' || pinned) return;
        pointer = { clientX: event.clientX, clientY: event.clientY };
        refreshTip();
    });
    stage.addEventListener('pointerleave', () => { pointer = undefined; refreshTip(); });
    stage.addEventListener('click', event => {
        const hit = hitAt(event);
        pinned = hit === pinned ? undefined : hit;
        pointer = undefined;
        refreshTip();
    });
    stage.addEventListener('keydown', event => {
        const vertical = event.key === 'ArrowUp' || event.key === 'ArrowDown';
        const items = vertical ? geometry?.edges : geometry?.nodes;
        if (!items?.length) return;
        const i = items.indexOf(pinned);
        switch (event.key) {
            case 'Escape': pinned = undefined; break;
            case 'Home': pinned = items[0]; break;
            case 'End': pinned = items.at(-1); break;
            case 'ArrowUp':
            case 'ArrowLeft': pinned = items[Math.max(0, i - 1)]; break;
            case 'ArrowDown':
            case 'ArrowRight': pinned = items[Math.min(items.length - 1, i + 1)]; break;
            default: return;
        }
        event.preventDefault();
        pointer = undefined;
        refreshTip();
    });

    return function onGeometry(snapshot) {
        geometry = snapshot;
        if (pinned) pinned = followPin(snapshot, pinned);
        refreshTip();
    };
}
