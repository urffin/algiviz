// Both the browser comparison and installed-package tests consume the public snapshot.
export function captureGraph(factory, surface, frame, size, options) {
    let result;
    factory({
        theme: 'light', ...options,
        onEdgeGeometry(snapshot) { result = snapshot; }
    }).render(surface, frame, size);
    return result;
}
