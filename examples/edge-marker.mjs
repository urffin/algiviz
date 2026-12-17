// Same callback for tree links and graph edges on either surface.
export function drawMarkedEdge({ painter, curve, view, drawStroke, drawArrow }) {
    const redirected = view.edge?.id === 'BC' || view.edge?.id === 'BD';
    drawStroke(redirected ? { dash: [6, 4] } : undefined);
    drawArrow?.();
    if (view.role !== 'active') return;

    // Evaluate the current cubic at t = 1/2, including both routes during a crossfade.
    const [a, b, c, d] = curve;
    const x = (a.x + 3 * b.x + 3 * c.x + d.x) / 8;
    const y = (a.y + 3 * b.y + 3 * c.y + d.y) / 8;
    painter.polygon({
        points: [{ x, y: y - 5 }, { x: x + 5, y }, { x, y: y + 5 }, { x: x - 5, y }],
        fill: '#fbbf24', stroke: '#101827', lineWidth: 1.5
    });
}
