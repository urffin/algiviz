# AlgiViz 1.11.0

[English](../release-1.11.md) · [Текущий API](current-api.md) · [Окружения](../support-matrix.md#current-support-boundary)

AlgiViz 1.11.0 добавляет резервные выноски в авторазмещение подписей рёбер
в `/canvas/graph`.

```ts
import { createGraphRenderer } from "@grundyjs/algiviz/canvas/graph";

const renderer = createGraphRenderer({
    theme: "light",
    edgeLabels: { placement: "auto", fallback: "callout" },
});
```

Уже размещённые подписи сохраняют позиции. Для каждой пропущенной подписи
рендерер ищет место под плашку с линией к ребру. Если плашка не помещается
или метрики текста недоступны, подпись пропускается. Без `fallback`
сохраняется отрисовка 1.10.0. [Canvas API графа](graph-api.md#резервное-размещение-с-выноской)

[Браузерный сценарий](../../test/graph-edge-labels-browser.html) проверяет
все 16 подписей на плотном графе Ахо — Корасика и восстановление исходного
кадра и кадра с подсветкой при перемотке.

[CHANGELOG](../../CHANGELOG.md)
