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
    const stage = find('.stage'), tip = find('#tip');
    const key = key => stage.dispatchEvent(new view.KeyboardEvent('keydown', { key, cancelable: true }));
    const pin = point => stage.dispatchEvent(new view.MouseEvent('click', point));
    const shows = text => !tip.hidden && tip.textContent === text;
    function midpoint(id, index = 0) {
        const path = svg.querySelectorAll('[data-edge="' + id + '"] path')[index];
        const point = path.getPointAtLength(path.getTotalLength() / 2).matrixTransform(path.getScreenCTM());
        return { clientX: point.x, clientY: point.y };
    }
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
            const bc = midpoint('BC');
            change('canvas');
            stage.dispatchEvent(new view.PointerEvent('pointermove', { ...bc, pointerType: 'mouse' }));
            check(shows('Edge BC · C–B'), label + 'Canvas edge hover');
            pin(bc);
            stage.dispatchEvent(new view.PointerEvent('pointerleave'));
            change('svg');
            check(shows('Edge BC · C–B'), label + 'edge pin survives switch');
            const before = svg.viewBox.baseVal.width;
            iframe.width = String(width - 150);
            for (let i = 0; i < 8 && svg.viewBox.baseVal.width === before; i++) await tick();
            check(svg.viewBox.baseVal.width < before && svg.querySelector('[data-edge="AB"] polygon'), label + 'resize selected edge');
            const bounds = tip.getBoundingClientRect(), route = svg.querySelector('[data-edge="BC"] path');
            const anchor = new view.DOMPoint(bounds.left + bounds.width / 2 + parseFloat(tip.style.getPropertyValue('--tip-offset')),
                bounds.bottom + 8).matrixTransform(route.getScreenCTM().inverse());
            // BC is still straight before the edit.
            const start = route.getPointAtLength(0);
            const expected = route.getPointAtLength(Math.hypot(anchor.x - start.x, anchor.y - start.y));
            check(shows('Edge BC · C–B') && Math.hypot(anchor.x - expected.x, anchor.y - expected.y) < 2,
                label + 'pinned tooltip tracks resized route');
            iframe.width = String(width);
            for (let i = 0; i < 8 && svg.viewBox.baseVal.width !== before; i++) await tick();
            check(svg.innerHTML === selection, label + 'resize restores selected SVG');
            click('next');
            check(shows('Edge BC · C–A'), label + 'pin follows redirected ID');
            const ac = [...svg.querySelectorAll('text')].find(text => text.textContent === 'AC');
            check(tip.getBoundingClientRect().bottom < ac.getBoundingClientRect().top, label + 'BC tooltip leaves AC visible');
            check(!svg.querySelector('polygon'), label + 'removed marker');
            const edited = svg.innerHTML;
            check(!svg.querySelector('[data-node="B"], [data-edge="AB"]') && svg.querySelectorAll('[data-edge]').length === 3,
                label + 'removed B and AB');
            change('canvas');
            click('previous');
            check(shows('Edge BC · C–B'), label + 'pin follows rewind on Canvas');
            check(canvas.toDataURL() === selected, label + 'rewind restores selected bitmap');
            change('svg');
            check(svg.innerHTML === selection, label + 'rewind restores exact SVG');
            click('next');
            check(svg.innerHTML === edited, label + 'replay restores both redirected routes');
            pin(midpoint('AC'));
            check(shows('Edge AC · A–C'), label + 'select parallel AC');
            pin(midpoint('BC'));
            check(shows('Edge BC · C–A'), label + 'select parallel BC');
            pin(midpoint('BC'));
            check(tip.hidden, label + 'second click clears pin');
            click('next');
            check(svg.querySelector('[data-node="A"][fill="#34d399"]') &&
                svg.querySelectorAll('[data-edge] path[stroke="#34d399"]').length === 2, label + 'result during final hold');
            click('next');
            check(player.dataset.phase === 'finished', label + 'finish');
            if (mode === 'history') {
                seek(1.5);
                const half = svg.innerHTML;
                pin(midpoint('BC'));
                check(shows('Edge BC · C–B · 50%'), label + 'select old route');
                pin(midpoint('BC', 1));
                check(shows('Edge BC · C–A · 50%'), label + 'select new route with same ID');
                change('canvas');
                seek(1.25);
                check(shows('Edge BC · C–A · 25%'), label + 'keep selected route through seek and switch');
                key('ArrowUp');
                check(shows('Edge BC · C–B · 75%'), label + 'keyboard reaches old route');
                key('ArrowDown');
                check(shows('Edge BC · C–A · 25%'), label + 'keyboard reaches new route');
                key('Escape');
                check(tip.hidden, label + 'Escape clears edge');
                seek(1.5);
                change('svg');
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
            key('ArrowRight');
            check(shows('Vertex A'), label + 'keyboard vertex');
            key('ArrowDown');
            check(shows('Edge AB · A–B'), label + 'keyboard switches to edge');
            click('next');
            click('next');
            check(tip.hidden, label + 'removed edge clears pin');
            click('restart');
            check(tip.hidden, label + 'no stale pin on restart');
            change('canvas');

            // Optional entry adds B, then the original contraction removes it.
            find('#show-entry').click();
            const session = find('.algiviz-player');
            const nodeB = () => svg.querySelector('[data-node="B"]');
            const position = () => {
                const rect = nodeB().querySelector('circle').getBoundingClientRect();
                return { clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2 };
            };
            const expectTip = (text, point, phase) => {
                const bounds = tip.getBoundingClientRect();
                check(!tip.hidden && tip.textContent === text && find('.algiviz-player') === session &&
                    Math.abs(bounds.left + bounds.width / 2 - point.clientX) < 2 &&
                    Math.abs(bounds.bottom - point.clientY + 27) < 2, label + phase);
            };
            select('#backend', 'svg');
            check(!nodeB() && tip.hidden, label + 'B initially absent');
            if (mode === 'history') seek(.5);
            else click('next');
            const point = position(), entering = mode === 'history' ? 'B · 50%' : 'Vertex B';
            check(+nodeB().getAttribute('opacity') === (mode === 'history' ? .5 : 1), label + 'B enters');
            select('#backend', 'canvas');
            stage.dispatchEvent(new view.PointerEvent('pointermove', { ...point, pointerType: 'mouse' }));
            expectTip(entering, point, 'Canvas hover during entry');
            stage.dispatchEvent(new view.MouseEvent('click', point));
            stage.dispatchEvent(new view.PointerEvent('pointerleave'));
            select('#backend', 'svg');
            expectTip(entering, position(), 'pin survives switch to SVG');
            if (mode === 'history') seek(2);
            else click('next');
            expectTip('Vertex B', position(), 'B fully present');
            if (mode === 'history') {
                seek(2.5);
                const exiting = position();
                expectTip('B · 50%', exiting, 'SVG pin during exit');
                select('#backend', 'canvas');
                expectTip('B · 50%', exiting, 'Canvas pin during exit');
                seek(3);
            } else click('next');
            check(tip.hidden, label + 'removed B clears pin');
            stage.dispatchEvent(new view.MouseEvent('click', point));
            check(tip.hidden, label + 'no hit at removed B');
            if (mode === 'history') seek(1);
            else click('previous');
            select('#backend', 'svg');
            check(nodeB() && tip.hidden, label + 'rewind restores B without stale pin');
            stage.dispatchEvent(new view.MouseEvent('click', position()));
            expectTip('Vertex B', position(), 'restored B can be pinned again');
            select('#backend', 'canvas');
            if (mode === 'history') seek(0);
            else { click('previous'); click('previous'); }
            check(tip.hidden, label + 'rewind before entry clears B');
            find('#show-entry').click();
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
