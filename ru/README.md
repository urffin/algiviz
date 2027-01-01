# AlgiViz

[English](../README.md)

**Ваши алгоритмы и объекты. Пошаговое воспроизведение и собственная отрисовка.**

TypeScript-библиотека для интерактивного объяснения алгоритмов. Напишите алгоритм
как генератор, выдавайте неизменяемые состояния и определяйте внешний вид объектов.
AlgiViz управляет воспроизведением, сопоставляет объекты сцен и рисует массивы,
сетки, списки, деревья и графы на Canvas и в SVG.

[Интерактивная сортировка](https://grundyjs.ru/algorithms/insertion-sort/) ·
[Обзор библиотеки](https://grundyjs.ru/algiviz/) ·
[Пакет npm](https://www.npmjs.com/package/@grundyjs/algiviz) ·
[Начало работы](https://github.com/urffin/algiviz/blob/v1.15.0/docs/ru/getting-started.md)

- **Ваш алгоритм:** вы управляете циклами, условиями и порядком операций.
- **Ваши объекты:** определяйте собственные типы и обработчики для Canvas, SVG или другой среды отрисовки.
- **Два режима воспроизведения:** сохраняйте историю для перемотки или читайте генератор,
  оставляя соседние снимки или ограниченное окно при включённой перемотке.
- **Без зависимостей во время выполнения:** ESM и декларации TypeScript;
  воспроизведение работает без DOM, React и Next.js.

Используйте библиотеку для учебных примеров, интерактивных статей и пошаговых разборов.
Алгоритмы и расположение объектов остаются в приложении; AlgiViz предоставляет API
воспроизведения и отрисовки.

В **1.15.0** можно выбрать ребро графа по точке в Canvas и SVG.
`onEdgeGeometry` передаёт видимые маршруты, а `hitTestEdge` из `/renderer`
находит ребро под указателем даже при смене его концов.
[Руководство по рендерерам](https://github.com/urffin/algiviz/blob/v1.15.0/docs/ru/renderers.md) ·
[Заметки к выпуску](https://github.com/urffin/algiviz/blob/v1.15.0/docs/ru/release-1.15.md) ·
[Текущий API](https://github.com/urffin/algiviz/blob/v1.15.0/docs/ru/current-api.md)

## Установка

```sh
npm install @grundyjs/algiviz
```

В версии 1.15.0 доступны 22 точки входа ESM. Импортируйте нужные модули
по путям из таблицы ниже. Корневой точки входа и сборки CommonJS нет.

Модули графа доступны с 1.1.0, дерева — с 1.2.0, сетки — с 1.3.0, списка — с 1.4.0.
Алгоритмы находятся в коде приложения и примерах. Совместимые возможности выходят
в minor по [политике 1.x](https://github.com/urffin/algiviz/blob/v1.15.0/docs/ru/api-compatibility.md);
при обновлении сверяйтесь с [CHANGELOG.md](../CHANGELOG.md).

## Quickstart: поиск минимума на Canvas

Главный quickstart использует `stepSource`/`isTerminal` и `done({ result })`, доступные
в 1.0.0. Инструкция устанавливает точную npm-версию 1.0.0 в отдельное приложение;
клонировать репозиторий для quickstart не требуется.

[Скопируйте один полный HTML и точные команды запуска](https://github.com/urffin/algiviz/blob/v1.15.0/docs/ru/getting-started.md).
Однопроходный поиск минимума сравнивает [7,3,5,2,6]. Операции массива создают снимки,
штатный рендерер рисует Canvas, Player даёт Start/Next/Restart. Ответ остаётся
видимым: “Minimum: 2”, столбец минимума — зелёным. Пример для фиксированного
непустого массива занимает 28 непустых строк JS; сам алгоритм принадлежит приложению.

[Сравнение Player и одной кнопки](https://github.com/urffin/algiviz/blob/v1.15.0/docs/ru/quickstart-comparison.md)
и [пошаговая инструкция](https://github.com/urffin/algiviz/blob/v1.15.0/docs/ru/learning-path.md):
обычные состояния/pre → createArrayPlayer → готовый Player → сцены/интерполяция.

## Переключение Canvas и SVG

Поместите оба элемента в одну область просмотра. Передайте `view.render` в Player
и вызывайте `view.setBackend("svg")` или `view.setBackend("canvas")` при смене режима.

```ts
import { createArrayRenderer as canvasArray } from "@grundyjs/algiviz/canvas";
import { createArrayRenderer as svgArray } from "@grundyjs/algiviz/svg";
import { createRendererSwitch } from "@grundyjs/algiviz/renderer";

export function createView(canvas: HTMLCanvasElement, svg: SVGSVGElement) {
    const options = { theme: "dark" } as const;
    return createRendererSwitch({
        canvas: { element: canvas, renderer: canvasArray(options) },
        svg: { element: svg, renderer: svgArray(options) },
        initial: "canvas",
        size: { width: 720, height: 360 }
    });
}
```

Создайте `view` один раз через `createView(canvas, svg)`. При размонтировании вызовите
`view.dispose()`. [Полный пример с Player, разметкой и CSS](https://github.com/urffin/algiviz/blob/v1.15.0/docs/ru/renderers.md).

## Выбор узла дерева или графа

Передайте один и тот же `onNodeGeometry` обоим рендерерам. После каждой
отрисовки обновляйте снимок, в том числе при перемотке и смене рендерера.

```js
import { createTreeRenderer } from "@grundyjs/algiviz/canvas/tree";
import { hitTestNode } from "@grundyjs/algiviz/renderer";

let geometry;
const options = { theme: "dark", onNodeGeometry(frame) { geometry = frame; } };
export const tree = createTreeRenderer(options);

export function nodeAt(x, y) {
    return geometry && hitTestNode(geometry, { x, y });
}
```

Передавайте точку в логических координатах кадра. При перекрытии выбирается
последний нарисованный узел под указателем. Область попадания включает внешний
контур. При промахе функция возвращает `undefined`.

## Выбор ребра графа

Снимок `onEdgeGeometry` содержит и вершины, и рёбра. Передайте точку
в логических координатах кадра. Допуск расширяет область поиска вдоль линии.

```js
import { createGraphRenderer } from "@grundyjs/algiviz/canvas/graph";
import { hitTestEdge } from "@grundyjs/algiviz/renderer";

let frame;
export const graph = createGraphRenderer({
    theme: "dark",
    onEdgeGeometry(snapshot) { frame = snapshot; }
});

export function edgeAt(x, y) {
    return frame && hitTestEdge(frame, { x, y }, { tolerance: 4 });
}
```

## Модули и документация

| Модуль | Назначение | Первый выпуск 1.x |
| --- | --- | --- |
| [`/playback`](https://github.com/urffin/algiviz/blob/v1.15.0/docs/playback.md) | Шаги, плееры, история, завершение и жизненный цикл | 1.0.0 |
| [`/scene`](https://github.com/urffin/algiviz/blob/v1.15.0/docs/scene.md) | Собственные типы, сопоставление объектов и проекция | 1.0.0 |
| [`/array`](https://github.com/urffin/algiviz/blob/v1.15.0/docs/ru/array.md) | Неизменяемые операции массива, отметки и результат | 1.0.0 |
| [`/canvas`](https://github.com/urffin/algiviz/blob/v1.15.0/docs/ru/array.md) | Готовый Canvas-рендерер массива и палитры. Настраиваемые подписи элементов с 1.6.0 | 1.0.0 |
| [`/canvas/viewport`](https://github.com/urffin/algiviz/blob/v1.15.0/docs/ru/canvas-viewport.md) | CSS-размеры Canvas, DPR и очистка | 1.0.0 |
| [`/player`](https://github.com/urffin/algiviz/blob/v1.15.0/docs/ru/player.md) | Необязательный виджет Player, медиапанель, запись/поток, загрузка по запросу | 1.0.0 |
| [`/worker`](https://github.com/urffin/algiviz/blob/v1.15.0/docs/ru/worker-source-api.md) | Фабрика выделенного браузерного Worker и ошибки транспорта | 1.0.0 |
| [`/worker/runtime`](https://github.com/urffin/algiviz/blob/v1.15.0/docs/ru/worker-source-api.md) | Endpoint внутри Worker; отдельные типы WebWorker | 1.0.0 |
| [`/graph`](https://github.com/urffin/algiviz/blob/v1.15.0/docs/ru/graph-api.md) | Шаги графа, отметки, подписи, результат и сцена. Динамические изменения с 1.5.0 | 1.1.0 |
| [`/canvas/graph`](https://github.com/urffin/algiviz/blob/v1.15.0/docs/ru/graph-api.md) | Стрелки, переходы топологии и подписи с необязательными выносками с 1.11.0. `onNodeGeometry` с 1.14.0, `onEdgeGeometry` с 1.15.0 | 1.1.0 |
| [`/tree`](https://github.com/urffin/algiviz/blob/v1.15.0/docs/ru/tree-api.md) | Ordered/binary trace, атомарный edit топологии и проекция сцены | 1.2.0 |
| [`/canvas/tree`](https://github.com/urffin/algiviz/blob/v1.15.0/docs/ru/tree-canvas-api.md) | Явная раскладка, пустые слоты, двойные контуры и настройка шрифта узлов с 1.12.0. `onNodeGeometry` с 1.14.0 | 1.2.0 |
| [`/grid`](https://github.com/urffin/algiviz/blob/v1.15.0/docs/ru/grid-api.md) | Плотная сетка, атомарные операции, отметки, результат/путь и сцена | 1.3.0 |
| [`/canvas/grid`](https://github.com/urffin/algiviz/blob/v1.15.0/docs/ru/grid-canvas-api.md) | Регулярные клетки, значения/подписи, зелёный результат и пути | 1.3.0 |
| [`/list`](https://github.com/urffin/algiviz/blob/v1.15.0/docs/ru/list-api.md) | Односвязные списки со стабильными ID узлов и слотов, атомарными изменениями и результатами | 1.4.0 |
| [`/canvas/list`](https://github.com/urffin/algiviz/blob/v1.15.0/docs/ru/list-canvas-api.md) | Раскладка, анимация указателей, head и null, подписи и зелёный результат | 1.4.0 |
| [`/renderer`](https://github.com/urffin/algiviz/blob/v1.15.0/docs/ru/renderers.md) | `Renderer`, `createRendererSwitch`, `hitTestNode` с 1.14.0, `hitTestEdge` с 1.15.0 | 1.13.0 |
| [`/svg`](https://github.com/urffin/algiviz/blob/v1.15.0/docs/ru/array.md) | Столбцы массива, индексы и itemLabel | 1.13.0 |
| [`/svg/grid`](https://github.com/urffin/algiviz/blob/v1.15.0/docs/ru/grid-canvas-api.md) | Клетки сетки, подписи и пути | 1.13.0 |
| [`/svg/list`](https://github.com/urffin/algiviz/blob/v1.15.0/docs/ru/list-canvas-api.md) | Анимация указателей и маркеры списка | 1.13.0 |
| [`/svg/tree`](https://github.com/urffin/algiviz/blob/v1.15.0/docs/ru/tree-canvas-api.md) | Раскладка дерева, двойные контуры и своя отрисовка. `onNodeGeometry` с 1.14.0 | 1.13.0 |
| [`/svg/graph`](https://github.com/urffin/algiviz/blob/v1.15.0/docs/ru/graph-api.md) | Переходы графа, подписи рёбер, выноски и своя отрисовка. `onNodeGeometry` с 1.14.0, `onEdgeGeometry` с 1.15.0 | 1.13.0 |

[API динамического графа](https://github.com/urffin/algiviz/blob/v1.15.0/docs/ru/graph-dynamic-topology.md) ·
[Переходы Canvas](https://github.com/urffin/algiviz/blob/v1.15.0/docs/ru/graph-dynamic-canvas.md).

Для `Renderer`, типов геометрии, `hitTestNode` и `hitTestEdge` из `/renderer`
достаточно ES2022. Они работают и с WebWorker. Модули Canvas и SVG, Player,
viewport и хост Worker требуют типов DOM, а код внутри Worker — типов WebWorker.
Для `createRendererSwitch` по-прежнему нужны браузер, Canvas 2D и SVG. [Граница окружений](https://github.com/urffin/algiviz/blob/v1.15.0/docs/support-matrix.md#current-support-boundary).

[Полный пример TypeScript](https://github.com/urffin/algiviz/blob/v1.15.0/examples/custom-objects.ts) ·
[Начало работы](https://github.com/urffin/algiviz/blob/v1.15.0/docs/ru/getting-started.md) ·
[Разбор собственных объектов графа](https://github.com/urffin/algiviz/blob/v1.15.0/docs/custom-graph-example.md)

## Источники и воспроизведение

Player принимает обычные состояния через `source`, явные шаги через
`stepSource` и асинхронные состояния через `asyncSource`. Для записи
состояний используйте `history`, а для записи шагов с событиями — `stepHistory`.
[Выбор источника](https://github.com/urffin/algiviz/blob/v1.15.0/docs/ru/player.md).

Для потока опция [rewindCapacity](https://github.com/urffin/algiviz/blob/v1.15.0/docs/ru/player.md)
включает возврат в ограниченном окне. [maxStepsPerFrame](https://github.com/urffin/algiviz/blob/v1.15.0/docs/ru/player-work-budget.md)
ограничивает запросы следующих состояний за кадр, сохраняя остаток времени;
это не ограничение стоимости одного шага или render.

[createAsyncSource](https://github.com/urffin/algiviz/blob/v1.15.0/docs/ru/async-source-api.md)
управляет ожиданием, отменой и очисткой. Само async-вычисление не переносит CPU-работу
в другой поток. [Worker-адаптер](https://github.com/urffin/algiviz/blob/v1.15.0/docs/ru/worker-source-api.md)
использует тот же [asyncSource в Player](https://github.com/urffin/algiviz/blob/v1.15.0/docs/ru/player-worker.md),
поддерживает явный ArrayBuffer transfer и наблюдаемое завершение через closed.

## Примеры

| Пример | Что демонстрирует |
| --- | --- |
| [Первый Player](https://github.com/urffin/algiviz/blob/v1.15.0/examples/getting-started.html) | Однопроходный поиск минимума, штатный Canvas, панель Player и явный итог |
| [Перестановка в массиве](https://github.com/urffin/algiviz/blob/v1.15.0/examples/array-renderers.html) | Смена Canvas и SVG в середине перестановки с собственной подписью `itemLabel` |
| [Как рождается кадр](https://github.com/urffin/algiviz/blob/v1.15.0/examples/visualization-pipeline.html) | Путь от генератора через плеер и сцену к отрисовке, показанный средствами AlgiViz |
| [Лаборатория сортировок](https://github.com/urffin/algiviz/blob/v1.15.0/examples/index.html) | Сортировки вставками и пузырьком с операциями массива и готовым рендерером |
| [Сортировка слиянием](https://github.com/urffin/algiviz/blob/v1.15.0/examples/merge.html) | Собственное состояние и сцена из двух строк для основного массива и буфера |
| [Разбиения быстрой сортировки](https://github.com/urffin/algiviz/blob/v1.15.0/examples/quick.html) | Разбиения Ломуто и трёхстороннее с собственными состоянием и сценой |
| [Пирамидальная сортировка](https://github.com/urffin/algiviz/blob/v1.15.0/examples/heap.html) | Построение max-heap и извлечение с согласованными идентификаторами элементов дерева и массива |
| [Пирамидальная сортировка с Player](https://github.com/urffin/algiviz/blob/v1.15.0/examples/heap-player.html) | Сортировка `[2a, 2b, 1]` с синхронными панелями массива и кучи, перемоткой и Restart |
| [Бинарный поиск](https://github.com/urffin/algiviz/blob/v1.15.0/examples/binary-search.html) | Первое вхождение в отсортированном массиве, замкнутый интервал поиска и ленивое воспроизведение |
| [Подробный BFS графа](https://github.com/urffin/algiviz/blob/v1.15.0/examples/graph.html) | Своя сцена: анимированная очередь, расстояния у вершин и отметки пути; штатный Player |
| [BFS со штатным графическим renderer](https://github.com/urffin/algiviz/blob/v1.15.0/examples/graph-player.html) | Тот же алгоритм с createGraphTrace, расстояниями у вершин, /canvas/graph и Player |
| [BFS с графом и очередью](https://github.com/urffin/algiviz/blob/v1.15.0/examples/graph-queue.html) | Граф и FIFO-очередь на связном списке анимируются вместе в одном Player |
| [Стягивание ребра](https://github.com/urffin/algiviz/blob/v1.15.0/examples/graph-contraction.html) | Закрепите подсказку на BC и проследите за сменой маршрута с C–B на C–A |
| [Минимальное остовное дерево Краскала](https://github.com/urffin/algiviz/blob/v1.15.0/examples/kruskal.html) | Взвешенный граф и растущий лес воспроизводятся синхронно в одном Player |
| [Кратчайшие пути Дейкстры](https://github.com/urffin/algiviz/blob/v1.15.0/examples/dijkstra.html) | Граф, расстояния и очередь с приоритетом перематываются синхронно в одном Player |
| [DFS графа](https://github.com/urffin/algiviz/blob/v1.15.0/examples/dfs.html) | Стек вызовов, возвраты, глубина и путь дерева; история/генератор |
| [Лабиринт](https://github.com/urffin/algiviz/blob/v1.15.0/examples/maze.html) | Генерация рандомизированным DFS, волна BFS, поиск DFS, циклы и недостижимый выход; история/генератор |
| [BFS на сетке](https://github.com/urffin/algiviz/blob/v1.15.0/examples/grid-player.html) | Кратчайший путь между препятствиями: /grid, штатный Canvas и Player; расстояния, зелёный итог, история и генератор |
| [BFS в лабиринте](https://github.com/urffin/algiviz/blob/v1.15.0/examples/grid-renderers.html) | Адаптивная сетка, смена Canvas и SVG и перемотка в режимах истории и генератора |
| [Обход дерева](https://github.com/urffin/algiviz/blob/v1.15.0/examples/tree.html) | Собственные узлы, рёбра и указатель с Canvas и SVG с сохранением элементов |
| [Префиксное дерево](https://github.com/urffin/algiviz/blob/v1.15.0/examples/trie.html) | Подсказки с полным префиксом, двойные контуры и перемотка |
| [Вставка и поворот дерева](https://github.com/urffin/algiviz/blob/v1.15.0/examples/tree-player.html) | Вставка в двоичное дерево поиска, правый поворот и перемотка с Canvas и SVG |
| [Операции со связным списком](https://github.com/urffin/algiviz/blob/v1.15.0/examples/list-player.html) | Вставка, удаление и разворот списка в одном Player с Canvas и SVG |
| [Стая Boids](https://github.com/urffin/algiviz/blob/v1.15.0/examples/boids.html) | Воспроизводимая симуляция, пять окружений и разбор одной птицы с соседями и управляющими векторами |
| [Падающий песок](https://github.com/urffin/algiviz/blob/v1.15.0/examples/sand.html) | Воспроизводимая клеточная модель, редактор препятствий, затвор и разбор одной песчинки с разрешением конфликтов |

[Полный каталог, локальный запуск и особенности алгоритмов](https://github.com/urffin/algiviz/blob/v1.15.0/docs/ru/examples.md).
Примеры находятся в репозитории и не входят в npm-пакет.

## Разработка и лицензия

[Участие в разработке](https://github.com/urffin/algiviz/blob/v1.15.0/ru/CONTRIBUTING.md) ·
[История изменений](https://github.com/urffin/algiviz/blob/v1.15.0/CHANGELOG.md) ·
[Сообщить об ошибке](https://github.com/urffin/algiviz/issues)

Лицензия [MIT](https://github.com/urffin/algiviz/blob/v1.15.0/LICENSE).
