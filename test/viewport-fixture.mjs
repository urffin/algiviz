import assert from 'node:assert/strict';

class Events {
    handlers = new Map();
    addEventListener(name, callback) {
        if (!this.handlers.has(name)) this.handlers.set(name, new Set());
        this.handlers.get(name).add(callback);
    }
    removeEventListener(name, callback) { this.handlers.get(name)?.delete(callback); }
    emit(name) { for (const callback of [...(this.handlers.get(name) ?? [])]) callback(); }
    get count() { return [...this.handlers.values()].reduce((sum, set) => sum + set.size, 0); }
}
export function fixture({ ratio = 1.25, style = {}, observeError = false, mediaError = false } = {}) {
    const view = new Events(), frames = new Map(), observers = [], media = [], writes = [], transforms = [];
    let serial = 0, width = 800, height = 600, visible = true;
    const computed = { width: '300px', boxSizing: 'content-box', borderLeftWidth: '0px', borderRightWidth: '0px',
        borderTopWidth: '0px', borderBottomWidth: '0px', paddingLeft: '0px', paddingRight: '0px', paddingTop: '0px', paddingBottom: '0px', ...style };
    const context = { setTransform(...values) { transforms.push(values); } };
    const canvas = { ownerDocument: { defaultView: view }, style: { height: '111px' },
        getContext: () => context, getClientRects: () => visible ? [{}] : [],
        get width() { return width; }, set width(value) { width = value; writes.push(['width', value]); },
        get height() { return height; }, set height(value) { height = value; writes.push(['height', value]); } };
    view.devicePixelRatio = ratio;
    view.getComputedStyle = target => { assert.equal(target, canvas); return computed; };
    view.requestAnimationFrame = callback => { frames.set(++serial, callback); return serial; };
    view.cancelAnimationFrame = id => frames.delete(id);
    view.ResizeObserver = class {
        constructor(callback) { this.callback = callback; observers.push(this); }
        observe(target) { assert.equal(target, canvas); if (observeError) throw Error('observe failed'); this.connected = true; }
        disconnect() { this.connected = false; }
        fire() { this.callback(); }
    };
    view.matchMedia = query => {
        if (mediaError) throw Error('media failed');
        const item = new Events(); item.query = query; media.push(item); return item;
    };
    return { canvas, context, view, computed, observers, media, frames, writes, transforms,
        hide(value = true) { visible = !value; },
        flush() { const pending = [...frames.values()]; frames.clear(); for (const callback of pending) callback(); } };
}
