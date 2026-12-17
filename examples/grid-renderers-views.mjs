import { createGridRenderer as forCanvas } from '@grundyjs/algiviz/canvas/grid';
import { createGridRenderer as forSvg } from '@grundyjs/algiviz/svg/grid';

export function createMazeRenderers() {
    const options = {
        theme: 'dark',
        colors: {
            cell: '#26354c', border: '#465c79', visited: '#395474',
            queued: '#6847b7', active: '#a55209', caption: '#f1f5f9',
            result: '#62e3bc', resultText: '#101827', path: '#064f49'
        },
        presentCell: ({ value }) => ({ label: value, color: value === '#' ? '#172132' : undefined })
    };
    return { canvas: forCanvas(options), svg: forSvg(options) };
}
