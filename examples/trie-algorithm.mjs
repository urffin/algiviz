import { createTreeTrace } from '@grundyjs/algiviz/tree';
import { timing, limits } from './player-settings.mjs';

export const words = Object.freeze(['car', 'cart', 'cat', 'dog', 'dot']);
export const target = 'cape';
const id = prefix => prefix || 'root';
const node = (prefix, terminal) => Object.freeze({
    id: id(prefix), label: prefix.at(-1) ?? '∅', data: Object.freeze({ prefix, terminal })
});
const link = prefix => Object.freeze({
    id: 'to-' + prefix, parentId: id(prefix.slice(0, -1)), childId: id(prefix)
});

export function* trieSteps(layout) {
    const prefixes = new Set(['']);
    for (const word of words) {
        for (let i = 1; i <= word.length; i++) prefixes.add(word.slice(0, i));
    }
    const input = {
        kind: 'ordered', rootId: id(''),
        nodes: Array.from(prefixes, prefix => node(prefix, words.includes(prefix))),
        links: Array.from(prefixes).slice(1).map(link)
    };
    const trace = createTreeTrace(input, { layout: layout(input) });
    const step = (record, message) => Object.freeze({
        ...record, state: Object.freeze({ visual: record.state, message })
    });
    yield step(trace.start(), 'Start at the empty prefix. Insert “' + target + '” into the dictionary.');
    for (let i = 1; i <= target.length; i++) {
        const prefix = target.slice(0, i);
        const existing = prefixes.has(prefix);
        if (!existing) {
            const tree = trace.state.tree;
            const nodes = [...tree.nodes, node(prefix, prefix === target)];
            const links = [...tree.links, link(prefix)];
            const positions = layout({ ...tree, nodes, links });
            yield step(trace.edit({ nodes, links, layout: positions }), 'Add “' + prefix.at(-1) + '” below “' + prefix.slice(0, -1) + '”.');
        }
        const { nodes, links } = trace.state.tree;
        yield step(trace.mark({
            nodes: nodes.map(({ id, data }) => ({ id, role: data.prefix === prefix ? 'active'
                : prefix.startsWith(data.prefix) ? 'path' : null })),
            links: links.map(({ id, childId }) => ({ id, role: prefix.startsWith(childId) ? 'path' : null }))
        }), (existing ? 'Reuse the shared prefix “' : 'Follow the new path to “') + prefix + '”.');
    }
    yield step(trace.done({ result: { nodeIds: [target] } }), '“' + target + '” is now a word. The double outline marks its end.');
}

export function trieSession(mode, layout) {
    if (mode !== 'history' && mode !== 'generator') throw new RangeError('Choose a playback mode');
    if (words.length + 1 > limits[mode]) throw new RangeError('Too many words');
    const source = () => trieSteps(layout);
    return mode === 'history'
        ? { ...timing, stepHistory: () => Object.freeze([...source()]) }
        : { ...timing, stepSource: source, isTerminal: step => step.event.type === 'done', rewindCapacity: 8 };
}
