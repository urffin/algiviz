export function curvePoint([a, b, c, d], t) {
    const u = 1 - t;
    const axis = k => a[k] * u ** 3 + 3 * b[k] * u * u * t + 3 * c[k] * u * t * t + d[k] * t ** 3;
    return { x: axis('x'), y: axis('y') };
}

// Same callback for tree links and graph edges on either surface.
export function drawMarkedEdge({ painter, curve, view, drawStroke, drawArrow }) {
    const redirected = view.edge?.id === 'BC' || view.edge?.id === 'BD';
    drawStroke(redirected ? { dash: [6, 4] } : undefined);
    drawArrow?.();
    if (view.role !== 'active') return;

    // A native SVG tooltip belongs to the current route, including during a crossfade.
    const { raw } = painter;
    if ('ownerDocument' in raw) {
        const title = raw.ownerDocument.createElementNS(raw.namespaceURI, 'title');
        title.textContent = view.edge ? 'Active edge ' + view.edge.id : 'Active branch ' + view.link.id;
        raw.prepend(title);
    }

    // Evaluate the current cubic at t = 1/2, including both routes during a crossfade.
    const { x, y } = curvePoint(curve, .5);
    painter.polygon({
        points: [{ x, y: y - 5 }, { x: x + 5, y }, { x, y: y + 5 }, { x: x - 5, y }],
        fill: '#fbbf24', stroke: '#101827', lineWidth: 1.5
    });
}
