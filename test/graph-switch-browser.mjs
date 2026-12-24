import { timing } from '../examples/player-settings.mjs';

export async function checkContraction(check) {
    const iframe = document.createElement('iframe');
    iframe.title = 'Edge contraction';
    iframe.height = '980';
    const loaded = new Promise(resolve => iframe.addEventListener('load', resolve, { once: true }));
    iframe.src = '../examples/graph-contraction.html';
    iframe.style.display = 'block';
    document.body.prepend(iframe);
    await loaded;
    const doc = iframe.contentDocument, view = iframe.contentWindow;
    const tick = () => new Promise(resolve => view.requestAnimationFrame(resolve));
    const find = selector => doc.querySelector(selector);
    const select = (selector, value) => {
        const node = find(selector);
        node.value = value;
        node.dispatchEvent(new view.Event('change', { bubbles: true }));
    };
    const button = action => find('[data-action="' + action + '"]');
    const click = action => {
        const control = button(action);
        if (!control || control.disabled || control.hidden) throw Error('Unavailable control ' + action);
        control.click();
    };
    const seek = step => {
        const input = button('seek');
        input.value = String(step * timing.stepDurationMs);
        input.dispatchEvent(new view.Event('input', { bubbles: true }));
    };
    const canvas = find('canvas'), svg = find('.stage svg');
    for (const width of [960, 390]) {
        iframe.width = String(width);
        await tick(); await tick();
        for (const mode of ['generator', 'history']) {
            const label = width + ' / ' + mode + ' / ';
            select('#mode', mode);
            const player = find('.algiviz-player');
            const change = value => {
                const state = find('#status').textContent, phase = player.dataset.phase;
                select('#backend', value);
                const vector = value === 'svg';
                if (find('.algiviz-player') !== player || player.dataset.phase !== phase || find('#status').textContent !== state ||
                    view.getComputedStyle(svg).visibility !== (vector ? 'visible' : 'hidden') ||
                    view.getComputedStyle(canvas).visibility !== (vector ? 'hidden' : 'visible') ||
                    svg.getAttribute('aria-hidden') !== String(!vector) || canvas.getAttribute('aria-hidden') !== String(vector) ||
                    find('#error').textContent) {
                    throw Error(label + 'unexpected player state or surface on switch');
                }
            };
            click('play');
            change('svg');
            await tick();
            change('canvas');
            click('play');
            check(player.dataset.phase === 'paused', label + 'switch while playing and pause');
            click('restart');
            click('next');
            const selected = canvas.toDataURL();
            change('svg');
            const selection = svg.innerHTML;
            check(svg.querySelector('[data-node="A"] circle[stroke]') && svg.querySelectorAll('[stroke-dasharray]').length === 2 &&
                svg.querySelectorAll('text').length === 8, label + 'ring, dashed edges and labels');
            check(svg.querySelector('[data-edge="AB"] > title')?.textContent === 'Active edge AB', label + 'painter.raw tooltip');
            check(svg.querySelectorAll('[data-edge="AB"] polygon').length === 1, label + 'painter.polygon marks AB');
            const before = svg.viewBox.baseVal.width;
            iframe.width = String(width - 150);
            for (let i = 0; i < 8 && svg.viewBox.baseVal.width === before; i++) await tick();
            check(svg.viewBox.baseVal.width < before && svg.querySelector('[data-edge="AB"] polygon'), label + 'resize selected edge');
            iframe.width = String(width);
            for (let i = 0; i < 8 && svg.viewBox.baseVal.width !== before; i++) await tick();
            check(svg.innerHTML === selection, label + 'resize restores selected SVG');
            click('next');
            check(!svg.querySelector('polygon'), label + 'removed marker');
            const edited = svg.innerHTML;
            check(!svg.querySelector('[data-node="B"], [data-edge="AB"]') && svg.querySelectorAll('[data-edge]').length === 3,
                label + 'removed B and AB');
            change('canvas');
            click('previous');
            check(canvas.toDataURL() === selected, label + 'rewind restores selected bitmap');
            change('svg');
            check(svg.innerHTML === selection, label + 'rewind restores exact SVG');
            click('next');
            check(svg.innerHTML === edited, label + 'replay restores both redirected routes');
            click('next');
            check(svg.querySelector('[data-node="A"][fill="#34d399"]') &&
                svg.querySelectorAll('[data-edge] path[stroke="#34d399"]').length === 2, label + 'result during final hold');
            click('next');
            check(player.dataset.phase === 'finished', label + 'finish');
            if (mode === 'history') {
                seek(1.5);
                const half = svg.innerHTML;
                check(svg.querySelectorAll('[data-edge][opacity="0.5"]').length === 5 &&
                    svg.querySelector('[data-edge="AB"][opacity="0.5"] polygon') &&
                    svg.querySelector('[data-node="B"][opacity="0.5"]'), label + 'mid-contraction fade');
                change('canvas');
                const pixels = canvas.toDataURL();
                seek(0);
                change('svg');
                seek(1.5);
                check(svg.innerHTML === half, label + 'seek restores intermediate SVG');
                change('canvas');
                check(canvas.toDataURL() === pixels, label + 'seek restores intermediate bitmap');
            }
            change('canvas');
            click('restart');
            change('svg');
            check(svg.querySelectorAll('[data-node]').length === 4 && find('#status').textContent.startsWith('Start'),
                label + 'restart');
            change('canvas');
        }
    }
    select('#backend', 'svg');
    click('next');
    view.dispatchEvent(new view.PageTransitionEvent('pagehide', { persisted: true }));
    check(!find('.algiviz-player'), 'contraction / dispose on pagehide');
    view.dispatchEvent(new view.PageTransitionEvent('pageshow', { persisted: true }));
    await tick();
    check(find('#mode').value === 'history' && find('#status').textContent.startsWith('Start') &&
        svg.getAttribute('aria-hidden') === 'false' && !svg.querySelector('polygon'), 'contraction / restore initial SVG');
    select('#backend', 'canvas');
    check(canvas.getAttribute('aria-hidden') === 'false', 'contraction / switch after restore');
    iframe.remove();
}
