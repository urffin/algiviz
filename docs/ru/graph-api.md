# API графа в /graph, /canvas/graph и /svg/graph

[English](../graph-api.md) · [Архитектурный эскиз](graph-contract.md) · [Сцены](scene.md) · [Совместимость](api-compatibility.md) · [Рендереры Canvas и SVG](renderers.md)

Модули графа появились в [1.1.0](release-1.1.md) с подписями вершин,
атомарными обновлениями и режимами размещения auto/hidden. С 1.5.0 по тем же
путям импорта доступны [`createDynamicGraphTrace`](graph-dynamic-topology.md)
и явно включаемая опция [`topologyTransitions`](graph-dynamic-canvas.md).
[AlgiViz 1.5.0](release-1.5.md) · [Пример стягивания ребра](examples.md#стягивание-ребра).

[Отчёт контракта](../checks/graph-public-api-2026-11-17.json), отчёты [headless](../checks/graph-implementation-2026-11-17.json)
и [Canvas](../checks/graph-canvas-implementation-2026-11-17.json) сохраняют этапы.
[Реализация/native подписей](../checks/graph-node-captions-implementation-2026-11-17.json)
охватывают 31 Canvas-проверку и семь проверок страницы BFS. Прежние 15 native-
проверок сохраняют объём до подписей и не прибавляются к этому счётчику.

## Объём и границы entry

`/graph` экспортирует **createGraphTrace**, **createDynamicGraphTrace**,
**graphScene** и типы графа и отрисовки. Следующий блок описывает фиксированный trace и
общие типы. Четыре динамических типа описаны в [справочнике](graph-dynamic-topology.md#публичный-api).
Модуль остаётся синхронным и независимым от DOM (декларации ES2022).
`/canvas/graph` и `/svg/graph` экспортируют **createGraphRenderer**. Оба рендерера можно импортировать без DOM. Модуль `/graph` не загружает код рендереров.

Первый trace имеет фиксированную конечную топологию. Поддерживаются пустой и
несвязный граф, смесь направленных/ненаправленных рёбер, петли, параллельные рёбра
и конечные веса любого знака. Алгоритмы, индексы смежности/порядок обхода,
очереди, стеки, расстояния, поиск пути, редактор и физическая раскладка остаются
в приложении. Не добавляются graph-player, timeline, обёртка алгоритма, класс
ошибки или опция Player. Изменение топологии вне первого API.

## Декларации: /graph

```ts
import type { Step, Frame } from "@grundyjs/algiviz/playback";
import type { Scene } from "@grundyjs/algiviz/scene";

export interface GraphNode<Data = unknown> {
    readonly id: string;
    readonly label?: string | undefined;
    readonly data?: Data | undefined;
}
export interface GraphEdge<Data = unknown> {
    readonly id: string;
    readonly from: string;
    readonly to: string;
    readonly directed?: boolean | undefined;
    readonly weight?: number | undefined;
    readonly label?: string | undefined;
    readonly data?: Data | undefined;
}
export interface GraphInput<NodeData = unknown, EdgeData = unknown> {
    readonly nodes: readonly GraphNode<NodeData>[];
    readonly edges: readonly GraphEdge<EdgeData>[];
}
export interface GraphPosition {
    readonly nodeId: string;
    readonly x: number;
    readonly y: number;
}
export interface GraphAnnotation {
    readonly id: string;
    readonly role: string;
}
export interface GraphMark {
    readonly id: string;
    readonly role: string | null;
}
export interface GraphNodeCaption {
    readonly id: string;
    readonly text: string;
}
export interface GraphNodeCaptionPatch {
    readonly id: string;
    readonly text: string | null;
}
export interface GraphMarkUpdate {
    readonly nodes?: readonly GraphMark[] | undefined;
    readonly edges?: readonly GraphMark[] | undefined;
    readonly nodeCaptions?: readonly GraphNodeCaptionPatch[] | undefined;
}
export interface GraphResultInput {
    readonly nodeIds?: readonly string[] | undefined;
    readonly edgeIds?: readonly string[] | undefined;
}
export interface GraphResult {
    readonly nodeIds: readonly string[];
    readonly edgeIds: readonly string[];
}
export interface GraphDoneOptions {
    readonly result?: GraphResultInput | undefined;
}
export interface GraphTraceOptions {
    readonly nodeCaptions?: readonly GraphNodeCaption[] | undefined;
    readonly layout?: readonly GraphPosition[] | undefined;
}
export interface GraphSnapshot<NodeData = unknown, EdgeData = unknown> {
    readonly graph: GraphInput<NodeData, EdgeData>;
    readonly layout: readonly GraphPosition[];
    readonly nodeMarks: readonly GraphAnnotation[];
    readonly edgeMarks: readonly GraphAnnotation[];
    readonly result: GraphResult | null;
    readonly nodeCaptions?: readonly GraphNodeCaption[] | undefined;
}
export type GraphEvent = Readonly<
    | { type: "start" }
    | { type: "mark"; nodes: readonly GraphMark[]; edges: readonly GraphMark[];
        nodeCaptions?: readonly GraphNodeCaptionPatch[] | undefined }
    | { type: "layout" }
    | { type: "done" }
>;
export type GraphStep<N = unknown, E = unknown> = Step<GraphSnapshot<N, E>, GraphEvent>;
export type GraphFrame<N = unknown, E = unknown, Event = GraphEvent> = Frame<GraphSnapshot<N, E>, Event>;

export interface GraphTrace<NodeData = unknown, EdgeData = unknown> {
    readonly state: GraphSnapshot<NodeData, EdgeData>;
    start(): GraphStep<NodeData, EdgeData>;
    mark(update: GraphMarkUpdate): GraphStep<NodeData, EdgeData>;
    setLayout(layout: readonly GraphPosition[]): GraphStep<NodeData, EdgeData>;
    done(options?: GraphDoneOptions): GraphStep<NodeData, EdgeData>;
}
export interface GraphSceneOptions {
    readonly namespace: string;
}
export interface GraphNodeView<Data = unknown> {
    readonly node: GraphNode<Data>;
    readonly caption?: string | undefined;
    readonly position: GraphPosition;
    readonly role: string | null;
    readonly result: boolean;
}
export interface GraphEdgeView<Data = unknown> {
    readonly edge: GraphEdge<Data>;
    readonly from: string;
    readonly to: string;
    readonly role: string | null;
    readonly result: boolean;
    readonly routeIndex: number;
    readonly routeCount: number;
}
export type GraphObjects<N = unknown, E = unknown> = {
    graphNode: GraphNodeView<N>;
    graphEdge: GraphEdgeView<E>;
};
export declare function createGraphTrace<N = unknown, E = unknown>(graph: GraphInput<N, E>, options?: GraphTraceOptions): GraphTrace<N, E>;
export declare function graphScene<N = unknown, E = unknown>(state: GraphSnapshot<N, E>, options: GraphSceneOptions): Scene<GraphObjects<N, E>>;
```

ID — непустые примитивные строки; сравнение точное, без приведения, trim или
нормализации Unicode. ID вершин и рёбер уникальны независимо: вершина и ребро
могут одновременно называться `"A"`. Каждый конец ребра указывает на имеющуюся
вершину. ID задаются явно, не выводятся из подписи, позиции в массиве или пары
концов. Порядок входа сохраняется и задаёт детерминированный порядок при равенстве;
подписи могут повторяться. Используются массивы: `"__proto__"` и строки с
разделителями не создают коллизий ключей объекта. Namespace тоже непустая строка.

Отсутствующий/undefined directed означает ненаправленное ребро; `true` — `from → to`.
Отсутствующий/undefined weight означает отсутствие веса, а не вес 1. Нулевые и
отрицательные конечные веса допустимы. Ограничения алгоритма (например Дейкстры)
отдельны. Текст вершины — `label ?? id`; ребра — `label ?? String(weight)` при
наличии веса, иначе текста нет. Явная пустая подпись скрывает текст. Подпись не
разбирается как разметка. Default-подписи/направление/вес в модель не дописываются.

## Захват входа, раскладка и неизменяемое состояние

Конструктор захватывает вход сразу, а не при будущем `next()`. Известные
структурные записи, массивы, позиции, отметки, результат, события и оболочки
шагов копируются и замораживаются. Скопированная топология общая для снимков
одного trace. Позднейшие изменения записей/массивов приложения на неё не влияют.
Необязательные `data` сохраняются по ссылке, без рекурсивного копирования или
заморозки. Их неизменяемость, типобезопасность и Worker cloneability — обязанность
приложения; это не валидатор общей памяти. Worker transport сохраняет независимые
нынешние ограничения. Неизвестные свойства игнорируются, не копируются и не читаются.

Изначально отметки пустые, `result` равен null. Явная раскладка содержит ровно по
одной конечной позиции `x/y` для каждой вершины, без лишних и повторных ID.
Это координаты графа, независимые от CSS/DPR; отрицательные допустимы. В снимке
позиции идут в порядке входных вершин. Без раскладки получаем пустой массив для
пустого графа, `(0.5, 0.5)` для одной вершины и детерминированную окружность для
n ≥ 2: угол `-π/2 + 2πi/n`, x = `0.5 + 0.4 cos(angle)`,
y = `0.5 + 0.4 sin(angle)`, где i — позиция вершины во входе. Это удобная
начальная расстановка, не решатель раскладки и не обещание побитового совпадения
чисел между JS-движками.

`setLayout` заменяет раскладку целиком, не частично. Неверное обновление сохраняет
старые позиции. Нет скрытого решателя при resize или callback-функции раскладки.
Прикладной алгоритм раскладки передаёт явные позиции; Canvas-рендерер только
вписывает их в прямоугольник рисования.

`state` даёт последний зафиксированный снимок до start, во время работы и после
завершения, не продвигая trace. Собственные данные результата неизменяемы и в
runtime; ссылки payload подчиняются правилу выше. Сохранение шагов удерживает
снимки. Неизменившиеся части можно разделять, но O(1) для snapshot, projection,
validation или draw не обещается.

## Trace-операции и результат

| Операция | Изменение состояния и событие |
| --- | --- |
| `start()` | Ровно один раз до прочих операций; событие `start`, индекс 0 и начальное состояние |
| `mark({ nodes, edges, nodeCaptions })` | Атомарное обновление ролей и подписей по ID; `mark` содержит копии трёх переданных patch-массивов (пропущенные становятся пустыми) |
| `setLayout(positions)` | Замена всех позиций; событие `layout`, отметки/результат не меняются |
| `done({ result })` | Необязательное выделение вершин/рёбер результата, событие `done`, запрет дальнейших операций |

После start каждая успешная операция создаёт ровно один шаг с последовательным
индексом и полным состоянием **после** операции. Пустой patch или неизменившаяся
раскладка тоже создают шаг. Методы не делают yield и не воспроизводят шаги:
их выдаёт генератор приложения. Нет неявного посещения соседей, отметок рёбер,
счётчиков или изменения графа.

У отмеченной сущности одна роль — непустая строка. `role: null` снимает её;
`undefined` здесь недопустим. Пропущенные коллекции/ID сохраняют прежние роли;
пустая коллекция не снимает все отметки. Повтор ID в одной patch-коллекции
отклоняется даже при одинаковой роли. В снимке хранятся только имеющиеся роли,
в порядке топологии; patch-массивы события сохраняют переданный порядок. Роли —
открытые строки, не закрытый union алгоритмов. `active`, `visited`, `queued` —
штатные визуальные соглашения, не обязательные фазы; неизвестная непустая роль
допустима.
Даже роль `"result"` остаётся ролью; выбор ответа задаётся только done.

`done()` и `done({ result: undefined })` оставляют `result: null` — выделенного
ответа нет. `done({ result: {} })` сохраняет два пустых массива — явный пустой
ответ. Каждый ID результата обязан существовать в своём домене; повторы убираются
в порядке первого появления. Выбор вершин и рёбер независим: модуль не выводит
и не проверяет концы, непрерывность пути, направление обхода, достижимость или
оптимальность. Путь может использовать порядок выбора, но остаётся утверждением
приложения. «Пути нет» может иметь пустой выбор и пояснение в прикладном State;
особого ошибочного статуса Player для него нет.

Завершение **сохраняет все роли**, подписи и позиции. Canvas-цвет результата имеет
приоритет над ролью выбранной сущности; остальные сохраняют свои отметки.
Это работает на terminal hold, repaint и перемотке к последнему снимку без
запоминания событий рендерером. До завершения `result` равен null. После done
результат не меняется. Перемотка читает прежние снимки, не отменяет trace-вызовы.
Restart создаёт новый trace/источник, очищая отметки и результат; переиспользует
только выбранный неизменяемый вход/начальную раскладку.

`GraphEvent` — новый **закрытый** union только в `/graph`. Не добавляются случаи
ArrayEvent, поля Frame, фазы Player или глобальный enum ролей. Прикладные события
используют нынешние generic Step/Frame и createStepEmitter; у первого trace нет
callback пользовательского события или произвольного emit-метода. `GraphFrame`
позволяет явно выбрать Event, в том числе `undefined` для async state-only.
После публикации добавление варианта GraphEvent подчиняется major-правилу для
закрытого union; открытые роли не расширяют этот union неявно.

## Валидация, ошибки и атомарность

Собственные входные данные модуля — plain records (прототип Object/null) и плотные
массивы. Обязательные поля — собственные data properties. Accessors известных
полей/элементов массива отклоняются без вызова; унаследованные optional-поля
игнорируются. Optional undefined означает отсутствие. Нет приведения, обхода
Iterable, DOM-доступа или проверки payload приложения. Произвольные Proxy traps
API не обезвреживает: их исходное исключение сохраняется; повторные команды
этого trace во время захвата защищены. Это валидация, не sandbox.

| Неверный вход | Ошибка |
| --- | --- |
| Неверный тип контейнера/записи/скаляра, sparse array, accessor, отсутствие обязательного поля, пустые/нестроковые ID/роль/namespace, нестроковая подпись, неboolean направление | `TypeError` |
| Неконечные координаты/вес, повтор ID вершины/ребра, отсутствующий конец, повторная/пропущенная/лишняя позиция, неизвестный mark/result ID, повтор ID в patch | `RangeError` |
| Повторный start, операция до start/после done, вложенная мутация при захвате другой команды | `Error` |

Тексты сообщений и stack диагностические, не стабильные идентификаторы. Класс
или code GraphError не вводится. Исходный Proxy throw не нормализуется в Error
с cause. Ошибки Worker/Player сохраняют отдельные нынешние контракты.

Порядок ошибок определён:

1. Мутация trace сначала проверяет busy/lifecycle, затем читает аргументы.
   Читать `state` разрешено; при захвате это прежний зафиксированный снимок.
2. Конструктор: оболочка graph; массив/записи nodes в порядке входа (id, label,
   захват data, затем проверка повтора); массив/записи edges (id, from, to,
   directed, weight, label, захват data, повтор, существование концов);
   options; layout; initial captions.
3. Layout: форма массива, затем записи в переданном порядке (nodeId, x, y,
   существование, повтор), затем отсутствующие вершины в порядке топологии.
4. Mark: capture envelope, затем nodes, edges, nodeCaptions. В role-записи:
   id, role, membership, уникальность. В подписи: id/text, типы, принадлежность
   вершинам, уникальность. Done: options/result envelope, node IDs, edge IDs;
   пропущенные необязательные списки пусты. Caption snapshot упорядочен по вершинам.
5. `graphScene`: options/namespace, затем оболочка snapshot, graph, layout,
   nodeMarks, edgeMarks, nodeCaptions, result. Отметки снимка уникальны, не null и упорядочены
   по топологии; layout тоже в порядке топологии, ID результата уникальны.
   Неверный порядок данных снимка даёт RangeError.

Форма массива (длина/плотность/data elements) проверяется до его записей.
У записи форма и дескрипторы известных полей проверяются до значений. Совпадение
ID в разных доменах node/edge не конфликт. Валидация и копирование завершаются
до изменения состояния, индекса и lifecycle. Ошибка сохраняет все три; вызов
можно исправить и повторить. Пустой граф допускает start/пустой mark/пустой layout/
done и отклоняет любой ID сущности. `graphScene` принимает и корректные
неизменяемые снимки приложения, не только результат createGraphTrace. Марка
Object.isFrozen не требуется: записи приложения/Worker clone их владелец обязан
считать неизменяемыми, пока их удерживает playback.

## Проекция и стабильные идентичности сцены

`graphScene(state, { namespace })` — чистая проверяемая проекция endpoint с двумя
типами: `graphNode`, `graphEdge`. Оболочки сцены и view data копируются и
замораживаются; неизменяемые записи снимка/ссылки payload сохраняются. У рёбер
zIndex 0, у вершин 1; внутри слоя — порядок входа. Подписи/стрелки не отдельные
обязательные типы сцены. Приложение добавляет свои типы в составной registry,
не расширяя GraphObjects.

ID сцены инъективно кодирует `(namespace, domain, domain ID)`, включая кавычки,
разделители и одинаковые ID вершины/ребра. Кодировка непрозрачна, не публичный
строковый формат. NodeView.node.id и EdgeView.edge.id сохраняют доменные ID;
EdgeView.from/to — **scene ID вершин** для scene.get, не доменные ID и не позиции.
При композиции нужны разные namespace. Между снимками сохраняем namespace и ID;
смена namespace намеренно создаёт новые идентичности. Замене сущности нужен новый
ID, не сопоставление по подписи.

Обычные рёбра группируются по неупорядоченной паре концов, включая встречные
направленные рёбра; петли — по вершине. `routeIndex` — индекс с нуля во входном
порядке группы, `routeCount` — её размер. Эти стабильные данные не зависят от
отметок, раскладки и истории. Они не задают публичную формулу кривой. Canvas
использует разные детерминированные полосы/радиусы петель, но не обещает раскладку
без наложений или пересечений.

Позиции вершин интерполируются между previous/current по Frame.progress; рёбра
разрешают те же переходы через scene.get, включая оба поколения и enter/exit с
нулевым presence. Generic scene позволяет независимо подготовленные снимки, но
не добавляет методов редактирования топологии в фиксированный trace. Политики
изменения топологии и перенаправления описаны в [контракте динамического trace](graph-dynamic-topology.md).
Проекция не читает
progress, размер viewport, DPR или mutable DOM. Для нынешнего ограниченного кеша
используем `createSceneProjector(state => graphScene(state, { namespace: "main" }))`;
при смене захваченной политики создаём новый projector.

## Геометрия вершин

В [примере стягивания ребра](../../examples/graph-contraction.html) включите
**Show B joining first**. Закрепите подсказку на B и переключите Canvas и SVG
во время появления или исчезновения вершины. С версии 1.14.0 обе фабрики
принимают одинаковый необязательный колбэк. Для поиска вершины в снимке
используйте [`hitTestNode`](renderers.md#поиск-узла-tree-и-graph-по-точке).

```ts
import { createGraphRenderer } from '@grundyjs/algiviz/canvas/graph';
import type { GraphNodeView, NodeGeometryFrame } from '@grundyjs/algiviz/graph';

type Data = { name: string };
let geometry: NodeGeometryFrame<GraphNodeView<Data>> | undefined;
const renderer = createGraphRenderer<unknown, Data>({
    theme: 'dark',
    onNodeGeometry(snapshot) { geometry = snapshot; }
});
```

Первый параметр типа фабрики задаёт данные ребра, второй — данные вершины.
Те же настройки подходят для `/svg/graph`. Тип `GraphNodeGeometry<N>` доступен
из `/graph`, а общие типы `NodeGeometry<View>` и `NodeGeometryFrame<View>` —
из `/graph` и `/renderer`.

- После успешной отрисовки до выхода из `render` приходит один неизменяемый
  снимок в порядке рисования. При нулевом размере области или буфера Canvas
  список пуст. При ошибке или отложенной отрисовке колбэк не вызывается.
  Без колбэка снимок не создаётся.
- Размеры `size`, интерполированный центр `center` и радиусы заданы в логических
  координатах. У графа `outerRadius` равен `radius`, поскольку кольца рисуются
  внутри круга. Своя отрисовка не меняет область попадания.
- Независимо от `topologyTransitions` у появляющейся вершины `presence = progress`,
  у исчезающей — `presence = 1 - progress`. При нуле вершина исключается из списка.
  Во время исчезновения сохраняется предыдущий `view`. Данные передаются по ссылке.
- Храните `id` выбранной вершины и ищите её в каждом новом снимке. Если вершина
  исчезла, сбросьте выбор. [Проверки в браузере](../../test/graph-edge-labels-browser.html)
  охватывают переключение и перемотку в обоих режимах воспроизведения.

## Геометрия рёбер

С версии 1.15.0 обе фабрики Graph принимают `onEdgeGeometry`. Сохраните последний снимок,
чтобы обрабатывать события указателя без повторной отрисовки. Этот же снимок
подходит для `hitTestNode`.

```ts
import { createGraphRenderer } from '@grundyjs/algiviz/canvas/graph';
import type { GraphEdgeGeometryFrame } from '@grundyjs/algiviz/graph';
import { hitTestEdge } from '@grundyjs/algiviz/renderer';

let geometry: GraphEdgeGeometryFrame | undefined;
const renderer = createGraphRenderer({
    theme: 'dark',
    onEdgeGeometry(frame) { geometry = frame; }
});

function edgeAt(x: number, y: number) {
    return geometry && hitTestEdge(geometry, { x, y }, { tolerance: 4 });
}
```

В `GraphEdgeGeometryFrame<E, N>` первый параметр задаёт данные ребра, второй —
вершины. Снимок содержит `size`, `nodes`, маршруты `edges` в порядке рисования
и прямоугольники `badges` для фона выносок и подписей вершин. У каждого
`GraphEdgeGeometry<E>` есть `id`, `view`, четыре точки кубической кривой Безье
в `curve`, толщина `lineWidth`, вершины треугольника `arrow` и степень появления
`presence`. При смене конца ребра старый и новый маршруты могут иметь общий ID.
Различайте их по `view.edge.from` и `view.edge.to`.

- После отрисовки рендерер передаёт неизменяемый снимок. Если заданы оба
  колбэка, первым вызывается `onNodeGeometry`. Данные передаются по ссылке.
  При нулевом размере снимок пуст. При ошибке рисования колбэки не вызываются.
  Без `onEdgeGeometry` снимок рёбер не создаётся.
- В своём `drawEdge` учитываются только успешные вызовы `drawStroke()`
  и `drawArrow()`. У отдельной стрелки толщина линии равна нулю, у линии
  без стрелки массив `arrow` пуст. Повторные вызовы дают один маршрут.
  Произвольные фигуры через `painter` или `painter.raw` в снимок не входят.

[Правила выбора](renderers.md#поиск-ребра-graph-по-точке) ·
[Сравнение Canvas и SVG](../../test/graph-edge-picking-browser.html)

## Общая отрисовка графа в Canvas и SVG

**С версии 1.13.0.** Оба рендерера используют общий расчёт координат,
кривых, стрелок, подписей вершин и рёбер, включая выноски. В
[примере стягивания ребра](../../examples/graph-contraction-demo.mjs) `createRendererSwitch`
из `/renderer` сохраняет последний кадр, переданный через
`view.render(mapFrame(frame, state => state.visual))`. При вызове `view.setBackend("svg")`
или `view.setBackend("canvas")` сохраняются прогресс стягивания и экземпляр Player.
При изменении ширины переключатель пересчитывает размер для активного рендерера.
При закрытии страницы вызовите `view.dispose()` вместе с `player.dispose()`.
SVG-рендерер заменяет дочерние элементы корневого SVG и устанавливает viewBox.
Для измерения текста он использует Canvas, если тот доступен. В среде с SVG DOM без
Canvas размеры символов оцениваются приближённо, поэтому размещение подписей может отличаться.

```ts
import type { GraphRendererOptions } from "@grundyjs/algiviz/graph";
import { createGraphRenderer as canvasGraph } from "@grundyjs/algiviz/canvas/graph";
import { createGraphRenderer as svgGraph } from "@grundyjs/algiviz/svg/graph";

type Edge = { kind: "failure" | "transition" };
type Node = { terminal: boolean };
const options: GraphRendererOptions<Edge, Node> = {
    theme: "light",
    edgeLabels: { placement: "auto", fallback: "callout" },
    drawNode({ painter, view, center, radius, drawDefault }) {
        drawDefault();
        if (view.node.data?.terminal) {
            painter.circle({ x: center.x + radius, y: center.y, radius: 3, fill: "#047857" });
        }
    },
    drawEdge({ view, drawStroke, drawArrow }) {
        drawStroke(view.edge.data?.kind === "failure" ? { dash: [5, 4] } : undefined);
        drawArrow();
    }
};
const canvas = canvasGraph(options);
const svg = svgGraph(options);
```

Для общих колбэков импортируйте `GraphNodeDrawer<N>`, `GraphEdgeDrawer<E>` и
`GraphRendererOptions<E, N>` из `/graph`. Тип данных ребра идёт первым для совместимости
с вызовами, где указан один тип. Для прямого доступа к рендереру используйте `painter.raw`.

`drawNode` получает `painter`, `view`, `center`, `radius`, `drawDefault()` и `drawRing({ color, width, inset })`.
Кольцо рисуется внутрь от края узла. По умолчанию толщина равна 1, отступ равен 0
в логических пикселях. Если для средней линии кольца нет места, оно пропускается.
`drawEdge` получает `painter`, `view`, `curve`, `arrow`, `drawStroke()` и `drawArrow()`.
Все функции отрисовки необязательны, выполняются в порядке вызова и доступны
только во время колбэка. Их можно пропустить, чтобы скрыть или заменить тело узла
или ребро. Подписи рисуются отдельно. При их размещении учитываются штатные радиус и кривая.

### Общий интерфейс рисования

В Graph и Tree оба колбэка получают `painter`. Методы рисуют сразу, в логических
пикселях, с текущей прозрачностью объекта. Порядок вызовов определяет порядок
слоёв. Штатные подписи рисуются после колбэка. При автоматическом размещении
подписей рендерер не резервирует место для ваших фигур. После выхода из колбэка
пользоваться `painter` и его методами нельзя.

| Метод | Геометрия или содержимое |
| --- | --- |
| `painter.circle` | `{ x, y, radius }` |
| `painter.rect` | `{ x, y, width, height }` от левого верхнего угла |
| `painter.line` | `{ x1, y1, x2, y2 }` |
| `painter.polygon` | `{ points: [{ x, y }, ...] }` из трёх и более точек |
| `painter.path` | `{ commands: [["M", x, y], ["L", x2, y2], ...] }` |
| `painter.text` | `{ x, y, text, fill?, font?, align? }` с алфавитной базовой линией |

В этом же объекте задайте заливку `fill` или обводку `stroke`. Можно задать обе.
Если указать только обводку, заливки не будет. Без цвета фигуры получают чёрную
заливку, линии — чёрную обводку. Толщина `lineWidth` положительна, по умолчанию 1.
В массиве `dash` задайте неотрицательные длины штрихов и промежутков. По умолчанию
текст чёрный, шрифт `12px sans-serif`, выравнивание `center`. Также доступны `left`
и `right`. Координаты должны быть конечными, размеры — неотрицательными.
Путь начинается с `M`. Доступны абсолютные команды `M`, `L`, `Q` (контрольная точка
и конец), `C` (две контрольные точки и конец) и `Z`. Каждая точка задаётся парой чисел.

Из `/graph` или `/tree` можно импортировать типы `Painter`, `PathCommand`,
`NodeDrawing<View>` и `EdgeDrawing<View>`. Последние два описывают общие поля
колбэков для обеих структур. В обоих демо [один колбэк](../../examples/edge-marker.mjs)
отмечает середину движущейся кривой. Функция отрисовки стрелки есть только в Graph.

### Прямой доступ через `painter.raw`

В обоих колбэках у `Painter<Raw>` есть свойство `raw` только для чтения.
Для Canvas TypeScript выводит тип `CanvasRenderingContext2D`, для SVG —
`SVGGElement`. В общих типах `Painter`, `NodeDrawing<View, Raw>` и
`EdgeDrawing<View, Raw>` параметр `Raw` по умолчанию равен `unknown`.
Для кода, общего у обоих рендереров, используйте шесть методов выше.

```ts
import { createGraphRenderer as canvasGraph } from "@grundyjs/algiviz/canvas/graph";
import { createGraphRenderer as svgGraph } from "@grundyjs/algiviz/svg/graph";

canvasGraph({
    theme: "dark",
    drawNode({ painter, center, drawDefault }) {
        drawDefault();
        painter.raw.fillStyle = "gold";
        painter.raw.fillRect(center.x - 2, center.y - 12, 4, 4);
    }
});

svgGraph({
    theme: "dark",
    drawEdge({ painter, view, drawStroke, drawArrow }) {
        painter.raw.setAttribute("data-role", view.role ?? "idle");
        drawStroke();
        drawArrow();
    }
});
```

SVG создаёт новую группу `<g>` для каждого узла или видимого маршрута.
Добавляйте элементы в неё, чтобы сохранить прозрачность и порядок слоёв.
Canvas передаёт сам контекст с уже применёнными преобразованием координат и
прозрачностью. Каждому `save()` должен соответствовать `restore()` внутри
колбэка. После выхода из колбэка чтение `painter.raw` вызовет ошибку.
Уже полученная ссылка продолжит работать, поэтому не сохраняйте её.
Устаревший псевдоним `ctx` доступен только в Canvas у `drawEdge` графа и
`drawNode` дерева. В SVG замените `group` на `painter.raw`.

## Декларации: /canvas/graph

Рендерер доступен с 1.1.0 и выделяет результат зелёным в обеих темах.
С 1.5.0 переходы между топологиями включает [опция topologyTransitions](graph-dynamic-canvas.md).

```ts
import type { Frame } from "@grundyjs/algiviz/playback";
import type { GraphSnapshot } from "@grundyjs/algiviz/graph";

export interface GraphPalette {
    readonly background: string;
    readonly text: string;
    readonly node: string;
    readonly edge: string;
    readonly active: string;
    readonly visited: string;
    readonly queued: string;
    readonly result: string;
}
export interface GraphRendererOptions<E = unknown, N = unknown> {
    readonly theme: "light" | "dark";
    readonly drawNode?: GraphNodeDrawer<N> | undefined;
    readonly drawEdge?: GraphEdgeDrawer<E> | undefined;
    readonly edgeBend?: GraphEdgeBender<E> | undefined;
    readonly colors?: { readonly [K in keyof GraphPalette]?: string | undefined } | undefined;
    readonly roleColors?: Readonly<Record<string, string>> | undefined;
    readonly nodeCaptions?: "auto" | "hidden" | undefined;
    readonly nodeRadius?: number | undefined;
    readonly edgeLabels?: {
        readonly placement: "auto";
        readonly preferredSide?: "left" | "right" | undefined;
        readonly fallback?: "callout" | undefined;
    } | undefined;
    readonly topologyTransitions?: boolean | undefined;
}
export interface GraphRenderSize {
    readonly width: number;
    readonly height: number;
}
export interface GraphRenderer {
    render<N, E, Event>(context: CanvasRenderingContext2D, frame: Frame<GraphSnapshot<N, E>, Event>, size: GraphRenderSize): void;
}
type CanvasGraphOptions<E = unknown, N = unknown> =
    import("@grundyjs/algiviz/graph").GraphRendererOptions<E, N, CanvasRenderingContext2D, { readonly ctx: CanvasRenderingContext2D }>;
export declare function createGraphRenderer(
    options: CanvasGraphOptions & { readonly drawNode?: undefined; readonly drawEdge?: undefined; readonly edgeBend?: undefined }
): GraphRenderer;
export declare function createGraphRenderer<E, N = unknown>(options: CanvasGraphOptions<E, N>): GraphRendererWithData<E, N>;
export declare function createGraphRenderer<E, N = unknown>(options: GraphRendererOptions<E, N>): GraphRendererWithData<E, N>;
export declare function createGraphRenderer(options: GraphRendererOptions): GraphRenderer;
```

Типы `GraphEdgeDrawContext`, `GraphEdgeDrawer` и поле `drawEdge` в
`GraphRendererOptions` из `/canvas/graph` сохраняют контракт 1.12.1.
Такой колбэк можно вызвать вручную с `ctx` без `painter`. В колбэке,
переданном прямо в `createGraphRenderer`, TypeScript выводит обязательные
`ctx` и `painter`. Для общей отрисовки Canvas и SVG используйте
`GraphEdgeDrawer` из `/graph` с обязательным `painter`.

Фабрика один раз копирует тему и собственные color overrides. Тема обязательна.
К опциям применяются те же правила plain records/data properties; неизвестные
ключи палитры игнорируются, roleColors читает только собственные ключи без
поиска в прототипе.
Неверные theme/контейнер/нестроковый или пустой цвет дают TypeError. Поддержка
самого CSS-цвета зависит от host. Пропущенные/undefined palette overrides берут
тему; roleColors содержит только явные пары непустая роль → цвет.
Приоритет сущности: **выбранный результат → roleColors[role] → штатная роль →
базовый цвет node/edge**. Результат зелёный в обеих темах (dark `#34d399`, light
`#047857`). Неизвестная роль без override имеет базовый цвет. Текст использует
`text`. Выбор результата не включает автоматически смежные вершины/рёбра.

В Canvas `render` перерисовывает весь холст. Для отдельных областей и смешанных структур используйте graphScene и свои обработчики.
`size` — логические ширина/высота содержимого, например width/height из
createCanvasViewport.resize. Приложение владеет CSS Canvas, размером bitmap,
наблюдением resize и планированием repaint. Рендерер этого не делает и не
удерживает context, Canvas, source, RAF, Worker или DOM listeners. Dispose ему
не нужен; кеши ограничены двумя снимками/одной сопоставленной парой.

До рисования проверяются оболочка size/числа, progress в [0,1], затем previous и
current в указанном выше порядке (с внутренним фиксированным namespace).
Неверные типы скаляров/контейнеров дают TypeError; отрицательные/неконечные
размеры, неверный progress и непредставимая вычисленная геометрия — RangeError.
Нулевые логические размеры или bitmap дают no-op **после** валидации входа.
Ошибка валидации не вызывает Canvas. Повторный render этого рендерера из его
render даёт Error до валидации; разные рендереры независимы.

Для непустого bitmap: save, bitmap/logical transform по переданному size,
нейтрализация alpha/composite/filter/shadow/dash, фон и граф, restore в finally.
Приложение передаёт контекст без clip и владеет существующим path (save/restore
Canvas не восстанавливает path). Host-исключения сохраняются; уже нарисованные
пиксели не откатываются. Если draw и restore оба бросили, побеждает исходная
ошибка draw; самостоятельная ошибка restore сохраняется. Восстановление требует
исправного host-метода restore. Transform и styles не утекают после обычного draw/throw.
Busy-guard всегда снимается в finally; ошибочный вызов не мешает последующему
render и не заменяет корректный endpoint-cache неверными данными.

Общие bounds раскладок previous/current равномерно вписываются с отступами;
вырожденные оси центрируются, transform фиксирован на весь переход. Вершины
используют raw progress; роли/результат — current State на весь переход. Сначала
рисуются рёбра, затем вершины; направленное ребро имеет стрелку к `to`,
ненаправленное — нет. Петли и параллельные полосы различимы при обычных размерах.
Совпавшие вершины/маленький viewport допустимы, но читаемость не гарантируется.
Шрифт, отступы, формулы кривых и anti-aliasing — defaults представления, не
обещание стабильных пикселей. Нет штатной панели очереди, анимации конкретного
события или запомненной подсветки последнего шага.

### Размещение подписей рёбер

С версии 1.9.0 опция `edgeLabels: { placement: "auto", preferredSide: "left" }`
размещает горизонтальные подписи рядом с видимыми кривыми. По умолчанию
предпочтительна левая сторона по направлению от `from` к `to`. Рендерер
также пробует другую сторону и соседние точки. Он проверяет границы текста
относительно линий, наконечников стрелок, узлов, уже размещённых подписей и
границ Canvas. Если свободного места нет, подпись пропускается. Подписи
рёбер размещаются раньше дополнительных подписей вершин. Без опции
сохраняются прежние положение подписей и порядок отрисовки.

#### Резервное размещение с выноской

С версии 1.11.0 укажите `edgeLabels: { placement: "auto", fallback: "callout" }`, чтобы
показать подпись на плашке с линией к ребру, когда штатное размещение
не находит места. Уже размещённые подписи сохраняют позиции. Плашка
учитывает узлы, наконечники стрелок и размещённые подписи. Линия выноски
начинается на отрисованной кривой и получает цвет ребра. С версии 1.12.1
рендерер также ищет место для выноски от других точек той же кривой, если
поиск от середины ребра не дал результата. Плашка может перекрывать часть
линии ребра фоном палитры. Если метрики текста недоступны
или плашка не помещается, подпись пропускается. Без `fallback`
авторазмещение пропускает такие подписи, как и раньше.

### Радиус узлов

С версии 1.10.0 `nodeRadius` задаёт желаемый радиус всех узлов графа в
логических пикселях Canvas. Допустимо конечное положительное число.
Значение по умолчанию — 16.
Рендерер берёт минимум из заданного радиуса, ширины / 8 и высоты / 8.
Итоговый радиус определяет размер узла, места крепления рёбер и
наконечников, а также запас для размещения подписей. Координаты в снимке
графа сохраняются.

### Изгиб рёбер

С версии 1.10.0 `edgeBend(view)` позволяет задавать изгиб. Возвращайте
конечное число, чтобы задать предельное смещение контрольной точки
квадратичной кривой от середины между центрами узлов. Смещение измеряется
в логических пикселях Canvas. Положительное значение изгибает ребро вправо
по направлению от начала к концу, отрицательное — влево. Ноль задаёт прямое
ребро. `undefined` оставляет штатный маршрут с учётом параллельных рёбер.

Рендерер ограничивает смещение четвертью расстояния между центрами и
доступным местом в области рисования. Форма петель остаётся штатной.
Функция получает представления рёбер из снимков до вызовов Canvas.
Используйте данные представления, чтобы при перемотке тот же кадр давал тот
же изгиб. Для сохраняющегося маршрута изгиб интерполируется. Уходящий и
входящий маршруты используют значения из своих снимков.

Линия, стрелка и размещение подписи используют одну рассчитанную кривую.
Тип функции экспортируется как `GraphEdgeBender<E>`. Если указан тип
данных ребра, рендерер принимает снимки с этим типом данных.

### Пользовательская отрисовка ребра

С версии 1.10.0 `drawEdge` вызывается для каждого видимого маршрута. Он
получает `painter`, `view`, четыре точки кубической
кривой Безье в `curve` и вершины наконечника в `arrow`. У ненаправленного
ребра `arrow` пуст. Геометрия задана в логических пикселях Canvas. При
переходе топологии уходящий и входящий маршруты получают собственные
`view` и прозрачность.

```ts
const renderer = createGraphRenderer<{ kind: "failure" | "transition" }>({
    theme: "light",
    nodeRadius: 19,
    edgeLabels: { placement: "auto" },
    edgeBend: view => view.edge.data?.kind === "failure" ? 24 : undefined,
    drawEdge({ view, drawStroke, drawArrow }) {
        drawStroke(view.edge.data?.kind === "failure" ? { dash: [5, 4] } : undefined);
        drawArrow();
    },
});
```

`drawStroke()` рисует линию штатным цветом, с рассчитанной прозрачностью
и толщиной. Пунктир принимает конечные неотрицательные длины по правилам
Canvas. `drawArrow()` рисует залитый наконечник. Можно вызвать обе
функции, одну из них или нарисовать ребро целиком через `painter.raw`. Подписи
рисуются отдельно. Автоматическое размещение использует переданные кривую
и стрелку даже при пользовательской замене маршрута.

Callback выполняется синхронно. Если вы вызываете `painter.raw.save()`, вызовите
парный `painter.raw.restore()` внутри callback. Переданные функции отрисовки
действуют только во время callback. Рендерер восстанавливает состояние
Canvas между маршрутами. Если указан тип данных ребра, рендерер принимает
снимки с этим типом данных.
Для явных аннотаций entry экспортирует `GraphEdgeDrawContext<E>`,
`GraphEdgeDrawer<E>`, `GraphEdgeStrokeOptions` и `GraphRendererWithEdgeData<E>`.

### Дополнительные подписи вершин

Подписи хранятся в nodeCaptions, а не в Event или живом callback. Начальные
значения задаются в options, mark меняет их вместе с ролями, setLayout/done
сохраняют. graphScene принимает старый снимок без поля как пустую таблицу.
nodeCaptions: auto/hidden в renderer управляет рисованием; скрытый режим всё равно
проверяет снимки. Измерение текста — host-фаза после проверки входа/базовой
геометрии и до рисования. Неверные числовые метрики дают RangeError до записи пикселей;
отсутствующие/нечисловые границы делают подпись недоступной без приведения типов;
исходная ошибка measureText сохраняется, контекст восстанавливается.
[Размещение и ограничения](graph-node-captions.md) задают свободные области,
восемь кандидатов и пропуск текста при недостатке места без движения графа.

## Пример использования и управление

Headless-плеер проецирует каждый снимок фиксированного графа:

```ts
import { createGraphTrace, graphScene } from "@grundyjs/algiviz/graph";
import { createPlayer } from "@grundyjs/algiviz/playback";

function* walk() {
    const trace = createGraphTrace({
        nodes: [{ id: "A" }, { id: "B" }],
        edges: [{ id: "AB", from: "A", to: "B", directed: true }]
    });
    yield trace.start();
    yield trace.mark({ nodes: [{ id: "A", role: "active" }] });
    yield trace.done({ result: { nodeIds: ["B"], edgeIds: ["AB"] } });
}
const player = createPlayer(walk(), {
    isTerminal: step => step.event.type === "done",
    render(frame) {
        const scene = graphScene(frame.current, { namespace: "main" });
        console.log(frame.event.type, scene.objects);
    }
});
player.nextStep();
player.nextStep();
player.dispose();
```

Для воспроизведения на Canvas приложение задаёт контекст, контейнер и логический размер.

```ts
import { createGraphTrace } from "@grundyjs/algiviz/graph";
import { createGraphRenderer } from "@grundyjs/algiviz/canvas/graph";
import { Player } from "@grundyjs/algiviz/player";

const graph = {
    nodes: [{ id: "A" }, { id: "B" }],
    edges: [{ id: "AB", from: "A", to: "B", directed: true }]
};
function* walk() {
    const trace = createGraphTrace(graph);
    yield trace.start();
    yield trace.mark({ nodes: [{ id: "A", role: "active" }] });
    yield trace.mark({
        nodes: [{ id: "A", role: "visited" }, { id: "B", role: "active" }],
        edges: [{ id: "AB", role: "visited" }]
    });
    yield trace.done({ result: { nodeIds: ["A", "B"], edgeIds: ["AB"] } });
}
const renderer = createGraphRenderer({ theme: "light" });
// mount: HTMLElement; context: CanvasRenderingContext2D; size: GraphRenderSize
const player = new Player(mount, {
    stepSource: walk,
    isTerminal: step => step.event.type === "done",
    rewindCapacity: 32,
    render: frame => renderer.render(context, frame, size)
});
```

Pause, Next, final hold, Previous, ограничение работы/истории, source return,
Restart и dispose сохраняют правила Player. Работа алгоритма — до yield done,
очистка генератора — в finally. Restart снова вызывает walk. Async/Worker
передаёт GraphSnapshot как обычное состояние с EOF и undefined event; новый
async explicit-step контракт или формат transport не вводится. Рендерер event
не читает. Живой панели очереди/расстояний нужен свой неизменяемый wrapper State
и композиция сцен/рендеринга, а не скрытые данные trace.

## Приёмка реализации и доказательства

- Точные runtime/type exports; headless ES2022, DOM и strict compiler matrix;
  изоляция optional graph-renderer в bundle; прежние восемь entry без изменений.
- Захват/неизменяемость и вывод generic payload; сложные строки ID, общий ID
  вершины/ребра, пустой/несвязный граф, петли/параллельные/встречные рёбра и
  конечные веса любого знака; без генерации ID и политики смежности.
- Все группы/порядок валидации и конфликты lifecycle; ошибка сохраняет state/
  index/phase; нет вызова getter и частичной фиксации; исходные trap throws и
  защита повторного управления. Отчёты реализации отделяют фактические проверки от исходных требований.
- Постоянные/открытые роли, снятие, no-op шаги, done null/явный пустой ответ,
  порядок дедупликации и приоритет зелёного результата; rewind/Restart isolation.
- Namespace-коллизии, ссылки/слои/routing metadata; движущиеся вершины, чистая
  проекция/свой registry; render без Event.
- Настоящие Canvas/DPR/resize, петли/направление стрелок/параллельные полосы,
  восстановление контекста, неверный вход до draw; прежние Player controls/
  cleanup и async/Worker copy/transfer с прежними transport-ограничениями.

Этап контракта использовал изолированные no-emit пробы и EN/RU parity/link checks;
его отчёт ниже не подтверждает реализацию. Последующий [отчёт headless-реализации](../checks/graph-implementation-2026-11-17.json)
фиксирует repository/installed runtime tests, типы и optional bundle isolation.
[Отчёт Canvas](../checks/graph-canvas-implementation-2026-11-17.json) фиксирует
command/geometry/DPR/context tests, installed consumers и optional bundle isolation.
[Нативный отчёт](../checks/graph-canvas-native-2026-11-17.json) содержит 15 успешных
проверок во встроенном браузере: пиксели, restore/throw, raw-интерполяция, петли/
полосы/стрелки, resize и Player Previous/Next/Restart/dispose. Bitmap ratios
1/1.25/2 задавались размером backing store; это не три значения browser zoom.
Восемь ранее опубликованных entry и их закрытые unions прежние. Совместимый
релиз 1.1.0 уже выпущен; будущие несовместимые изменения требуют отдельной
ревизии и правил major-релиза. Это обновление справочника ничего не публикует.

[Отчёт проверки контракта](../checks/graph-public-api-2026-11-17.json).
