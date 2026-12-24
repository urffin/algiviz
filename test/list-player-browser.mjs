import { timing } from '../examples/player-settings.mjs';

const checks = [], details = [];
const initialMessage = 'Start with 7 → 3 → 9.';
const resultMessage = 'Result: 9 → 5 → 7 → null.';
function ensure(value, message) { if (!value) throw new Error(message); }
async function check(name, run) {
    const row = document.createElement('li');
    document.querySelector('#checks').append(row);
    try {
        await run();
        checks.push({ name, passed: true });
        row.textContent = name + ' · PASS';
    } catch (error) {
        checks.push({ name, passed: false, error: String(error?.stack ?? error) });
        row.textContent = name + ' · FAIL ' + error;
    }
}
function green(canvas) {
    const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
    let count = 0;
    for (let i = 0; i < data.length; i += 4)
        if (data[i] === 52 && data[i + 1] === 211 && data[i + 2] === 153 && data[i + 3] === 255) count++;
    return count;
}

for (const width of [960, 390]) {
    const iframe = document.createElement('iframe');
    iframe.title = 'Linked list at ' + width + 'px';
    iframe.width = String(width);
    const loaded = new Promise(resolve => iframe.addEventListener('load', resolve, { once: true }));
    iframe.src = '../examples/list-player.html';
    document.querySelector('#examples').append(iframe);
    await loaded;
    const view = iframe.contentWindow, doc = iframe.contentDocument;
    const canvas = doc.querySelector('canvas'), mode = doc.querySelector('#mode');
    const backend = doc.querySelector('#backend'), svg = doc.querySelector('.stage svg');
    const labels = () => [...svg.querySelectorAll('text')].map(t => t.textContent);
    const status = () => doc.querySelector('#status').textContent;
    const phase = () => doc.querySelector('.algiviz-player')?.dataset.phase;
    const control = action => doc.querySelector('[data-action="' + action + '"]');
    const raf = () => new Promise(view.requestAnimationFrame.bind(view));
    function click(action) {
        const button = control(action);
        ensure(button && !button.hidden && !button.disabled, 'Unavailable control ' + action);
        button.click();
    }
    function select(input, value, event = 'change') {
        input.value = String(value);
        input.dispatchEvent(new view.Event(event, { bubbles: true }));
    }
    function change(value) {
        select(backend, value);
        const vector = value === 'svg';
        ensure(view.getComputedStyle(svg).visibility === (vector ? 'visible' : 'hidden') &&
            view.getComputedStyle(canvas).visibility === (vector ? 'hidden' : 'visible') &&
            svg.getAttribute('aria-hidden') === String(!vector) && canvas.getAttribute('aria-hidden') === String(vector),
            'Wrong surface visible or accessible after selecting ' + value);
    }
    await raf();
    for (const playback of ['generator', 'history']) {
        await check(width + 'px · ' + playback + ' · Play, Pause and viewport', async () => {
            select(mode, playback);
            ensure(status() === initialMessage && green(canvas) === 0, 'Missing initial chain');
            ensure(doc.documentElement.scrollWidth <= doc.documentElement.clientWidth, 'Horizontal page overflow');
            ensure(canvas.width === Math.round(canvas.getBoundingClientRect().width * view.devicePixelRatio), 'Incorrect bitmap width');
            ensure(control('seek').hidden === (playback === 'generator'), 'Seek control visibility mismatch');
            click('play');
            const controls = doc.querySelector('.algiviz-player');
            change('svg');
            ensure(phase() === 'playing' && doc.querySelector('.algiviz-player') === controls, 'Switch interrupted playback');
            change('canvas');
            await raf();
            click('play');
            const paused = canvas.toDataURL(), message = status();
            await raf();
            await raf();
            ensure(phase() === 'paused' && canvas.toDataURL() === paused && status() === message, 'Pause did not freeze the frame');
        });

        await check(width + 'px · ' + playback + ' · SVG edits, switch and replay', async () => {
            click('restart');
            const controls = doc.querySelector('.algiviz-player');
            change('svg');
            ensure(svg.querySelectorAll('circle').length === 3 && labels().includes('7'), 'Bad initial SVG');
            if (width === 960) ensure(labels().includes('head') && labels().includes('null'), 'Missing pointer labels');
            click('next');
            ensure(svg.querySelectorAll('circle').length === 4 && labels().includes('5'), 'Insertion missing');
            if (width === 960) ensure(labels().includes('inserted'), 'Missing insertion caption');
            click('next');
            ensure(!labels().includes('3') && !labels().includes('inserted'), 'Stale removed node');
            change('canvas');
            click('next');
            change('svg');
            ensure(status().startsWith('Reverse the links'), 'Reverse lost');
            click('next');
            const result = svg.innerHTML;
            ensure(status() === resultMessage && svg.querySelector('path[stroke="#34d399"]'), 'Missing final pointers');
            for (let i = 0; i < 3 && status() === resultMessage; i++) click('previous');
            ensure(!svg.querySelector('[stroke="#34d399"]') && status().startsWith('Reverse'), 'Stale result in SVG');
            click('next');
            ensure(svg.innerHTML === result, 'SVG replay differs');
            if (playback === 'history') {
                for (const step of [0.5, 1.5, 2.5]) {
                    select(control('seek'), timing.stepDurationMs * step, 'input');
                    const mid = svg.innerHTML;
                    ensure(svg.querySelector('path[opacity="0.5"]'), 'Missing halfway pointers at ' + step);
                    change('canvas');
                    const pixels = canvas.toDataURL();
                    change('svg');
                    ensure(svg.innerHTML === mid, 'Switch changed interpolated SVG');
                    change('canvas');
                    ensure(canvas.toDataURL() === pixels, 'Switch changed Canvas pixels');
                    change('svg');
                }
            }
            const before = svg.viewBox.baseVal.width;
            iframe.width = String(width - 50);
            for (let i = 0; i < 8 && svg.viewBox.baseVal.width === before; i++) await raf();
            ensure(svg.viewBox.baseVal.width < before, 'SVG viewBox did not follow resize');
            iframe.width = String(width);
            for (let i = 0; i < 8 && svg.viewBox.baseVal.width !== before; i++) await raf();
            ensure(svg.viewBox.baseVal.width === before, 'SVG width not restored');
            click('restart');
            ensure(status() === initialMessage && !labels().includes('5'), 'Restart did not clear edits');
            change('canvas');
            ensure(doc.querySelector('.algiviz-player') === controls, 'Switch replaced controls');
        });

        await check(width + 'px · ' + playback + ' · insert, remove, reverse and finish', () => {
            click('restart');
            for (const event of ['Insert 5', 'Remove 3', 'Reverse the links', resultMessage]) {
                click('next');
                ensure(status().startsWith(event), 'Wrong step after Next: ' + status());
            }
            const count = green(canvas);
            ensure(count > 200, 'Final chain lacks green pixels');
            details.push({ width, playback, dpr: view.devicePixelRatio, greenPixels: count });
        });

        await check(width + 'px · ' + playback + ' · rewind, replay and Restart', () => {
            for (let i = 0; i < 3 && status() === resultMessage; i++) click('previous');
            ensure(status().startsWith('Reverse the links') && green(canvas) === 0, 'Previous retained the final result');
            click('next');
            ensure(status() === resultMessage && green(canvas) > 200, 'Next did not restore the result');
            click('restart');
            ensure(status() === initialMessage && green(canvas) === 0, 'Restart retained the final result');
        });
    }
    await check(width + 'px · history seek, invalid mode and page lifecycle', async () => {
        select(control('seek'), timing.stepDurationMs * 2.5, 'input');
        ensure(status().startsWith('Reverse the links'), 'Seek selected the wrong snapshot');
        select(control('seek'), timing.stepDurationMs * 4, 'input');
        ensure(green(canvas) > 200, 'Seek did not show final result');
        select(control('speed'), 2);
        select(mode, 'invalid-mode');
        ensure(mode.value === 'history' && status() === resultMessage && green(canvas) > 200, 'Invalid mode replaced the current player');
        ensure(doc.querySelector('#error').textContent.includes('Choose a playback mode'), 'Missing invalid mode feedback');

        change('svg');
        view.dispatchEvent(new view.PageTransitionEvent('pagehide', { persisted: true }));
        ensure(!doc.querySelector('.algiviz-player') && canvas.parentElement.classList.contains('stage') && canvas.parentElement.parentElement.id === 'player', 'Pagehide left controls mounted');
        const bitmapWidth = canvas.width;
        canvas.style.width = '300px';
        await raf();
        await raf();
        ensure(canvas.width === bitmapWidth, 'Disposed viewport resized the canvas');
        canvas.style.width = '';
        view.dispatchEvent(new view.PageTransitionEvent('pageshow', { persisted: true }));
        await raf();
        ensure(svg.getAttribute('aria-hidden') === 'false' && labels().includes('3') && !labels().includes('5'),
            'Restored page did not redraw the initial SVG');
        change('canvas');
        ensure(status() === initialMessage && mode.value === 'history' && control('speed').value === '2', 'Restored page lost the mode, speed or first snapshot');
    });
    view.dispatchEvent(new view.PageTransitionEvent('pagehide'));
}

const passed = checks.filter(check => check.passed).length, failed = checks.length - passed;
document.querySelector('#status').textContent = 'Завершено ' + passed + '/' + checks.length + ', ошибок ' + failed;
await fetch('/report', { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passed, failed, host: { userAgent: navigator.userAgent, devicePixelRatio }, checks, details }) });
