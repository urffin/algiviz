import assert from 'node:assert/strict';

export function svgRoot(createElement) {
    class Element {
        constructor(tag) { this.tag = tag; this.children = []; }
        setAttribute(name, value) { this[name] = value; }
        append(node) { this.children.push(node); }
        replaceChildren(layer) { this.children = layer?.children ?? []; }
        get nodes() { return this.children.flatMap(n => [n, ...n.nodes]); }
    }
    const root = new Element('svg');
    root.ownerDocument = {
        createElement, createDocumentFragment: () => new Element('fragment'),
        createElementNS(ns, tag) {
            assert.equal(ns, 'http://www.w3.org/2000/svg');
            return new Element(tag);
        }
    };
    return root;
}
