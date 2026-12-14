# Текущий API и статус проверок

[English](../current-api.md) · [Совместимость](api-compatibility.md) · [Окружения](../support-matrix.md#current-support-boundary) · [Заметки к 1.12.1](release-1.12.1.md)

**Версия 1.12.1** содержит 16 точек входа, 35 экспортов времени выполнения и
199 экспортов типов (187 различных имён). Canvas-рендереры графа и дерева
поддерживают настройку радиуса узлов и пользовательскую отрисовку. Для подписей
рёбер доступно [резервное размещение с выноской](graph-api.md#резервное-размещение-с-выноской).
Для текста внутри узлов дерева можно [задать шрифт](tree-canvas-api.md#шрифт-текста-внутри-узла).

## Карта точек входа

| Entry | Справочник | Статус/первая версия |
| --- | --- | --- |
| /playback | [Воспроизведение](playback.md), [проекция кадра](playback.md#проекция-кадра), [перемотка](../rewind-buffer.md), [async](async-source-api.md) | 1.0.0, `mapFrame` с 1.8.0 |
| /scene | [Сцены](../scene.md) | 1.0.0 |
| /array | [Массивы](array.md), [результат](array-result.md) | 1.0.0 |
| /canvas | [Canvas массива](array.md#отрисовка-на-canvas), [подписи элементов](array.md#подписи-элементов) | 1.0.0, подписи с 1.6.0 |
| /canvas/viewport | [Viewport](canvas-viewport.md) | 1.0.0 |
| /player | [Player](player.md), [явные шаги](player-step-source.md), [полная история шагов](player.md#полная-история-шагов), [async](player-async-api.md), [Worker](player-worker.md) | 1.0.0, `stepHistory` с 1.7.0 |
| /worker | [Worker source](worker-source-api.md) | 1.0.0 |
| /worker/runtime | [Worker endpoint](worker-source-api.md#декларации-worker-workerruntime) | 1.0.0 |
| /graph | [API графа](graph-api.md), [динамическая топология](graph-dynamic-topology.md), [подписи](graph-node-captions.md) | 1.1.0, динамические изменения с 1.5.0 |
| /canvas/graph | [Рендерер](graph-api.md), [переходы](graph-dynamic-canvas.md), [подписи вершин](graph-node-captions.md), [подписи рёбер](graph-api.md#размещение-подписей-рёбер), [изгиб](graph-api.md#изгиб-рёбер), [своя отрисовка](graph-api.md#пользовательская-отрисовка-ребра) | 1.1.0, переходы топологии с 1.5.0, авторазмещение подписей с 1.9.0, радиус, изгиб и отрисовка рёбер с 1.10.0 |
| /tree | [Tree API](tree-api.md) | 1.2.0 |
| /canvas/tree | [Tree Canvas](tree-canvas-api.md), [своя отрисовка](tree-canvas-api.md#пользовательская-отрисовка-узла) | 1.2.0, радиус, двойной контур и отрисовка узлов с 1.10.0 |
| /grid | [Grid API](grid-api.md) | 1.3.0 |
| /canvas/grid | [Grid Canvas](grid-canvas-api.md) | 1.3.0 |
| /list | [API списка](list-api.md) | 1.4.0 |
| /canvas/list | [Canvas списка](list-canvas-api.md) | 1.4.0 |

## Пример и проверки

[Руководство по синхронным панелям](player-multiple-panels.md) показывает,
как проецировать кадры для интерполяции на Canvas и как граф, расстояния и
очередь Дейкстры при перемотке отображают один дискретный шаг.

## Исторические доказательства

Датированные документы и JSON не переписываются задним числом. Их старые статусы
«локально», «кандидат», «baseline 0.16.0» относятся к этапу проверки.
API-контракт 1.12.1 описан в этом индексе и связанных справочниках.

- [Миграция на 1.0](migration-1.0.md).
- F1/F2: [ошибка Memory](../checks/worker-memory-fix-2026-11-14.json), [отсутствующий SharedArrayBuffer](../checks/worker-shared-buffer-fix-2026-11-14.json).
- U1/U2/U5: [повторное управление](headless-reentrancy.md), [скорость](player-speed-validation.md), [host postMessage](worker-post-errors.md).
- [Первый Graph API](../checks/graph-implementation-2026-11-17.json), [первый Canvas](../checks/graph-canvas-implementation-2026-11-17.json), [подписи](../checks/graph-node-captions-implementation-2026-11-17.json).

Headless-модули требуют ES2022 declarations; Canvas/Player/viewport/Worker-host —
DOM, endpoint — отдельно WebWorker. Импорт необязательных модулей не обращается к
DOM globals; вызов требует своего host. Root/CommonJS/deep imports не добавляются.
Необязательная загрузка не означает экспериментальный API. Новые entry получают
ту же защиту 1.x при выпуске; протокол Worker приватен, host/endpoint одной версии.
