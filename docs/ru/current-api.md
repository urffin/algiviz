# Текущий API и статус проверок

[English](../current-api.md) · [Совместимость](api-compatibility.md) · [Окружения](../support-matrix.md#current-support-boundary) · [Заметки к 1.15.0](release-1.15.md)

**Версия 1.15.0** содержит 22 точки входа, 43 экспорта времени выполнения и 294 экспорта типов (217 различных имён).

[Руководство по рендерерам](renderers.md) показывает, как выбрать Canvas или SVG для массива, сетки, списка, дерева и графа, переключиться в середине перехода и использовать общие колбэки `drawNode` и `drawEdge` для дерева и графа.

## Карта точек входа

| Entry | Справочник | Статус/первая версия |
| --- | --- | --- |
| /playback | [Воспроизведение](playback.md), [проекция кадра](playback.md#проекция-кадра), [перемотка](../rewind-buffer.md), [async](async-source-api.md) | 1.0.0, `mapFrame` с 1.8.0 |
| /scene | [Сцены](../scene.md) | 1.0.0 |
| /array | [Массивы](array.md), [результат](array-result.md) | 1.0.0 |
| /canvas | [Canvas массива](array.md#отрисовка-на-canvas), [подписи элементов](array.md#подписи-элементов) | 1.0.0, подписи с 1.6.0, логические размеры с 1.13.0 |
| /canvas/viewport | [Viewport](canvas-viewport.md) | 1.0.0 |
| /player | [Player](player.md), [явные шаги](player-step-source.md), [полная история шагов](player.md#полная-история-шагов), [async](player-async-api.md), [Worker](player-worker.md) | 1.0.0, `stepHistory` с 1.7.0 |
| /worker | [Worker source](worker-source-api.md) | 1.0.0 |
| /worker/runtime | [Worker endpoint](worker-source-api.md#декларации-worker-workerruntime) | 1.0.0 |
| /graph | [API графа](graph-api.md), [динамическая топология](graph-dynamic-topology.md), [подписи](graph-node-captions.md) | 1.1.0, динамические изменения с 1.5.0 |
| /canvas/graph | [Рендерер](graph-api.md), [переходы](graph-dynamic-canvas.md), [подписи вершин](graph-node-captions.md), [подписи рёбер](graph-api.md#размещение-подписей-рёбер), [изгиб](graph-api.md#изгиб-рёбер), [своя отрисовка](graph-api.md#пользовательская-отрисовка-ребра), [`onNodeGeometry`](graph-api.md#геометрия-вершин), [`onEdgeGeometry`](graph-api.md#геометрия-рёбер) | 1.1.0, переходы топологии с 1.5.0, авторазмещение подписей с 1.9.0, радиус, изгиб и отрисовка рёбер с 1.10.0, `drawNode` с 1.13.0, `onNodeGeometry` с 1.14.0, `onEdgeGeometry` с 1.15.0 |
| /tree | [Tree API](tree-api.md) | 1.2.0 |
| /canvas/tree | [Tree Canvas](tree-canvas-api.md), [своя отрисовка](tree-canvas-api.md#пользовательская-отрисовка-узла), [`onNodeGeometry`](tree-canvas-api.md#геометрия-узлов) | 1.2.0, радиус, двойной контур и отрисовка узлов с 1.10.0, `drawEdge` с 1.13.0, `onNodeGeometry` с 1.14.0 |
| /grid | [Grid API](grid-api.md) | 1.3.0 |
| /canvas/grid | [Grid Canvas](grid-canvas-api.md) | 1.3.0 |
| /list | [API списка](list-api.md) | 1.4.0 |
| /canvas/list | [Canvas списка](list-canvas-api.md) | 1.4.0 |
| /renderer | [Renderer, createRendererSwitch и адаптивные размеры](renderers.md), [`hitTestNode`](renderers.md#поиск-узла-tree-и-graph-по-точке), [`hitTestEdge`](renderers.md#поиск-ребра-graph-по-точке) | 1.13.0, `hitTestNode` с 1.14.0, `hitTestEdge` с 1.15.0 |
| /svg | [Столбцы массива, индексы и itemLabel](array.md) | 1.13.0 |
| /svg/grid | [Клетки сетки, подписи и пути](grid-canvas-api.md) | 1.13.0 |
| /svg/list | [Анимация указателей и маркеры списка](list-canvas-api.md) | 1.13.0 |
| /svg/tree | [Раскладка дерева, двойные контуры и своя отрисовка](tree-canvas-api.md), [`onNodeGeometry`](tree-canvas-api.md#геометрия-узлов) | 1.13.0, `onNodeGeometry` с 1.14.0 |
| /svg/graph | [Переходы графа, подписи рёбер, выноски и своя отрисовка](graph-api.md), [`onNodeGeometry`](graph-api.md#геометрия-вершин), [`onEdgeGeometry`](graph-api.md#геометрия-рёбер) | 1.13.0, `onNodeGeometry` с 1.14.0, `onEdgeGeometry` с 1.15.0 |

## Пример и проверки

[Руководство по синхронным панелям](player-multiple-panels.md) показывает,
как проецировать кадры для интерполяции на Canvas и как граф, расстояния и
очередь Дейкстры при перемотке отображают один дискретный шаг.

## Исторические доказательства

Датированные документы и JSON не переписываются задним числом. Их старые статусы
«локально», «кандидат», «baseline 0.16.0» относятся к этапу проверки.
API-контракт 1.15.0 описан в этом индексе и связанных справочниках.

- [Миграция на 1.0](migration-1.0.md).
- F1/F2: [ошибка Memory](../checks/worker-memory-fix-2026-11-14.json), [отсутствующий SharedArrayBuffer](../checks/worker-shared-buffer-fix-2026-11-14.json).
- U1/U2/U5: [повторное управление](headless-reentrancy.md), [скорость](player-speed-validation.md), [host postMessage](worker-post-errors.md).
- [Первый Graph API](../checks/graph-implementation-2026-11-17.json), [первый Canvas](../checks/graph-canvas-implementation-2026-11-17.json), [подписи](../checks/graph-node-captions-implementation-2026-11-17.json).

Для headless-модулей, а также `Renderer`, типов геометрии, `hitTestNode` и `hitTestEdge`
из `/renderer` достаточно типов ES2022. Canvas, SVG, Player,
viewport и хост Worker требуют типов DOM. Для кода внутри Worker отдельно проверяются
типы WebWorker. Импорт модулей не обращается к глобальным объектам DOM.

Пакет поддерживает только публичные пути ESM из таблицы. Все они защищены
политикой 1.x. Протокол Worker закрытый. Используйте одну версию пакета на обеих сторонах.
