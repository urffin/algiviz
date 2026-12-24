export function createNodeTooltip(stage, tip, describe) {
    // Both surfaces fill the same stage. Pointer coordinates are CSS pixels, never bitmap pixels.
    let geometry, pinned, pointer;
    function hitAt({ clientX, clientY }) {
        const bounds = stage.getBoundingClientRect();
        if (!geometry || !bounds.width || !bounds.height) return;
        const x = (clientX - bounds.left) * geometry.size.width / bounds.width;
        const y = (clientY - bounds.top) * geometry.size.height / bounds.height;
        for (let i = geometry.nodes.length - 1; i >= 0; i--) {
            const node = geometry.nodes[i];
            if (Math.hypot(x - node.center.x, y - node.center.y) <= node.outerRadius) return node;
        }
    }

    function refreshTip() {
        const hit = pinned ? geometry?.nodes.find(node => node.id === pinned) : pointer && hitAt(pointer);
        if (!hit) {
            pinned = undefined;
            tip.hidden = true;
            return;
        }
        const { center, outerRadius } = hit;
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
        pinned = hit?.id === pinned ? undefined : hit?.id;
        pointer = undefined;
        refreshTip();
    });
    stage.addEventListener('keydown', event => {
        const nodes = geometry?.nodes;
        if (!nodes?.length) return;
        const i = nodes.findIndex(node => node.id === pinned);
        switch (event.key) {
            case 'Escape': pinned = undefined; break;
            case 'Home': pinned = nodes[0].id; break;
            case 'End': pinned = nodes.at(-1).id; break;
            case 'ArrowLeft': pinned = nodes[Math.max(0, i - 1)].id; break;
            case 'ArrowRight': pinned = nodes[Math.min(nodes.length - 1, i + 1)].id; break;
            default: return;
        }
        event.preventDefault();
        pointer = undefined;
        refreshTip();
    });

    return function onNodeGeometry(snapshot) {
        geometry = snapshot;
        refreshTip();
    };
}
