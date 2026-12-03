# AlgiViz 1.12.0

[English](../release-1.12.md) · [Текущий API](current-api.md) · [Окружения](../support-matrix.md#current-support-boundary)

Опция `nodeLabelFont` в `/canvas/tree` задаёт шрифт для измерения
и отрисовки текста внутри узлов.

```ts
import { createTreeRenderer } from "@grundyjs/algiviz/canvas/tree";

const renderer = createTreeRenderer({
    theme: "light",
    nodeLabelFont: "650 18px monospace",
});
```

В Trie передайте символ в `node.label`. Раскладка, радиус узлов, двойные
контуры и цвет подсветки по-прежнему задаются своими настройками. Подписи
рёбер и дополнительные подписи используют `12px sans-serif`. Тот же шрифт
используется по умолчанию для текста внутри узлов.
[Canvas API дерева](tree-canvas-api.md#шрифт-текста-внутри-узла)

[CHANGELOG](../../CHANGELOG.md)
