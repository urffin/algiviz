# Рендереры Canvas и SVG

[English](../renderers.md) · [Примеры](examples.md) · [Размеры Canvas](canvas-viewport.md)

Для примеров установите `npm install @grundyjs/algiviz@1.15.0`. Для запуска демо из репозитория выполните `npm run build` и откройте корень проекта через локальный HTTP-сервер.

## Как выбрать рендерер

Если способ отрисовки известен заранее, импортируйте одну фабрику и свяжите рендерер с нужным элементом в колбэке Player. Если рендерер нужно менять во время воспроизведения, подключите [Canvas и SVG к одному Player](#один-player-для-canvas-и-svg). В обоих случаях используются одни и те же кадры.

Пути в таблице указаны относительно `@grundyjs/algiviz`. В каждой паре имя фабрики совпадает.

| Кадр и справочник | Canvas | SVG | Фабрика | Демо |
| --- | --- | --- | --- | --- |
| [ArrayFrame](array.md) | `/canvas` | `/svg` | `createArrayRenderer` | [Перестановка](../../examples/array-renderers.html) |
| [GridFrame](grid-canvas-api.md) | `/canvas/grid` | `/svg/grid` | `createGridRenderer` | [BFS по лабиринту](../../examples/grid-renderers.html) |
| [ListFrame](list-canvas-api.md) | `/canvas/list` | `/svg/list` | `createListRenderer` | [Вставка, удаление и разворот](../../examples/list-player.html) |
| [TreeFrame](tree-canvas-api.md) | `/canvas/tree` | `/svg/tree` | `createTreeRenderer` | [Вставка и поворот](../../examples/tree-player.html) |
| [GraphFrame](graph-api.md) | `/canvas/graph` | `/svg/graph` | `createGraphRenderer` | [Стягивание ребра](../../examples/graph-contraction.html) |

## Renderer

Интерфейс `Renderer<Target, F, Options = never>` из `/renderer` задаёт метод `render(target, frame, size, options?)` для отрисовки полного кадра. Передайте кадр с обоими снимками, прогрессом перехода и событием. `RenderSize` содержит ширину и высоту в логических пикселях. Координаты не нужно умножать на плотность пикселей экрана.

```ts
import type { Renderer } from '@grundyjs/algiviz/renderer';
import type { ArrayFrame } from '@grundyjs/algiviz/array';

function bindArray<Target>(renderer: Renderer<Target, ArrayFrame>, target: Target) {
    return (frame: ArrayFrame) => renderer.render(target, frame, { width: 720, height: 360 });
}
```

В параметр `render` у Player передайте `bindArray(canvasArray(options), ctx)` или `bindArray(svgArray(options), svg)`. Псевдонимы фабрик показаны в следующем примере.

- `CanvasRenderer<F, Options>` принимает `CanvasRenderingContext2D`. При прямом вызове задайте размеры буфера Canvas самостоятельно или используйте [createCanvasViewport](canvas-viewport.md).
- `SvgRenderer<F, Options>` принимает отдельный `SVGSVGElement`. Рендерер заменяет его дочерние элементы и обновляет `viewBox`. Для отрисовки нужен SVG DOM. Без метрик текста Canvas 2D могут отличаться размер и размещение подписей.
- Импортировать фабрику и создать рендерер можно без DOM. Точки входа Canvas и SVG используют декларации DOM.

Передавайте обеим фабрикам одной пары одинаковые тему, цвета и колбэки. Для переносимости указывайте размер явно. Array также поддерживает прежний вызов Canvas с двумя аргументами и может взять размер SVG из viewBox. Tree принимает дополнительные параметры кадра.

## Использование /renderer без DOM

Для `Renderer`, типов геометрии, `hitTestNode` и `hitTestEdge` достаточно
`"lib": ["ES2022"]`. Подходит и `"lib": ["ES2022", "WebWorker"]`. Например,
по логическим координатам можно найти префикс в сохранённом снимке.

```ts
import { hitTestNode, type NodeGeometryFrame } from '@grundyjs/algiviz/renderer';

type View = { node: { data?: { prefix: string } | undefined } };
export function prefixAt(frame: NodeGeometryFrame<View>, x: number, y: number) {
    return hitTestNode(frame, { x, y })?.view.node.data?.prefix;
}
```

В браузерном проекте TypeScript сохраняет типы `CanvasRenderingContext2D`,
`HTMLCanvasElement` и `SVGSVGElement`. Если в проекте нет декларации конструктора,
тип соответствующего объекта становится `never`. Для переключателя по-прежнему
нужны браузер и обе поверхности.

## Один Player для Canvas и SVG

Поместите оба элемента в один контейнер, который будет прямым потомком корневого элемента Player. Высоту контейнера определяет Canvas даже при выборе SVG. Не скрывайте Canvas через `display: none` или `hidden`, иначе переключатель не сможет его измерить.

```html
<label>Рендерер
  <select id="backend"><option value="canvas">Canvas</option><option value="svg">SVG</option></select>
</label>
<div id="player">
  <div class="stage">
    <canvas role="img" aria-label="Массив"></canvas>
    <svg role="img" aria-label="Массив" aria-hidden="true"></svg>
  </div>
</div>
```

```css
.stage { position: relative; }
.stage canvas { display: block; width: 100%; }
.stage svg { position: absolute; inset: 0; width: 100%; height: 100%; }
```

Выполните этот модуль TypeScript после добавления разметки на страницу. Каждый блок TypeScript в руководстве можно использовать как отдельный модуль.

```ts
import { createArrayTrace, type Item } from '@grundyjs/algiviz/array';
import { createArrayRenderer as canvasArray } from '@grundyjs/algiviz/canvas';
import { createArrayRenderer as svgArray } from '@grundyjs/algiviz/svg';
import { createRendererSwitch } from '@grundyjs/algiviz/renderer';
import { Player } from '@grundyjs/algiviz/player';

function mount() {
    const host = document.querySelector<HTMLElement>('#player')!;
    const stage = host.querySelector<HTMLElement>('.stage')!;
    const select = document.querySelector<HTMLSelectElement>('#backend')!;
    const selected = () => select.value === 'svg' ? 'svg' : 'canvas';
    const options = {
        theme: 'dark' as const,
        itemLabel: (item: Item) => item.value === 5 ? 'five' : undefined
    };
    const view = createRendererSwitch({
        canvas: { element: stage.querySelector('canvas')!, renderer: canvasArray(options) },
        svg: { element: stage.querySelector('svg')!, renderer: svgArray(options) },
        initial: selected(),
        size: { width: 720, height: 360 }
    });
    const trace = createArrayTrace([5, 2]);
    const steps = [trace.start(), trace.compare(0, 1), trace.swap(0, 1), trace.done()];
    const player = new Player(host, {
        viewport: stage, stepHistory: () => steps, stepDurationMs: 800,
        finalHoldMs: 600, render: view.render
    });
    const change = () => view.setBackend(selected());
    select.addEventListener('change', change);
    player.start();

    return () => {
        select.removeEventListener('change', change);
        player.dispose();
        view.dispose();
    };
}

const unmount = mount();
```

Запустите воспроизведение или переместите ползунок в середину перестановки. Выберите SVG и вернитесь к Canvas. Подпись `five` останется над тем же столбцом, а переход продолжится с той же позиции. При удалении демо вызовите `unmount()`.

### Чем управляет переключатель

- По умолчанию `initial` равен `"canvas"`. Текущий выбор доступен через `view.backend`. Вызывайте `view.setBackend("svg")` или `view.setBackend("canvas")` из обработчика интерфейса или из кода приложения. Повторный выбор активного рендерера ничего не меняет.
- `view.render(frame, options?)` рисует только на выбранном элементе и сохраняет ссылки на последний кадр и его параметры. Не изменяйте эти объекты после передачи. На неактивном Canvas может остаться более ранний кадр.
- При переключении и вызове `view.redraw()` используется сохранённый кадр. Переключатель не читает следующий шаг генератора, не меняет позицию и не вызывает повторно колбэк Player. Историей и глубиной перемотки управляет Player.
- Переключатель управляет видимостью, `aria-hidden`, размером буфера Canvas и следит за изменениями ширины и плотности пикселей. Даже при `initial: "svg"` ему нужен рабочий контекст Canvas 2D. Второй наблюдатель размеров на этом Canvas не нужен.
- `view.dispose()` отключает наблюдателей и освобождает ссылку на кадр. Вызовите `player.dispose()` отдельно. Для повторного подключения создайте новый переключатель.

## Адаптивные размеры и параметры кадра

При фиксированном `size` логические координаты и пропорции сохраняются при изменении ширины контейнера. Для лабиринта передайте следующую функцию в параметре `size` переключателя. Она получает измеренную ширину в CSS-пикселях и кадр для отрисовки. Оба возвращаемых размера должны быть конечными и положительными. Если ширину Canvas пока нельзя измерить, переключатель отложит отрисовку.

```ts
import type { GridFrame } from '@grundyjs/algiviz/grid';

function size(width: number, frame: GridFrame) {
    const { rows, columns } = frame.current.grid;
    return { width, height: Math.min(440, width * rows / columns) };
}
```

Если Player хранит снимок визуализации вместе с другими данными, извлеките его из обоих концов перехода через [mapFrame](playback.md). Номер шага, событие и прогресс сохранятся. В этом примере `bindTree(view)` возвращает колбэк `render` для Player. При перемотке список концов слов берётся из текущего снимка. При переключении двойные контуры сохраняются.

```ts
import { mapFrame, type Frame } from '@grundyjs/algiviz/playback';
import type { RendererSwitch } from '@grundyjs/algiviz/renderer';
import type { TreeFrame, TreeSnapshot } from '@grundyjs/algiviz/tree';
import type { TreeRenderOptions } from '@grundyjs/algiviz/canvas/tree';

type State = { visual: TreeSnapshot; terminalIds: readonly string[] };

function bindTree(view: RendererSwitch<TreeFrame, TreeRenderOptions>) {
    return (frame: Frame<State, TreeFrame['event']>) => {
        view.render(mapFrame(frame, state => state.visual), {
            doubleOutlineNodeIds: frame.current.terminalIds
        });
    };
}
```

## Общая отрисовка Graph и Tree

Для переносимого кода используйте типы колбэков из `/graph` и `/tree`. Рендерер передаёт обязательный `painter` с методами `circle`, `rect`, `line`, `path`, `polygon` и `text`. Рисуйте в абсолютных логических координатах. Элемент, добавленный до `drawDefault()`, окажется под узлом, после вызова — поверх него. Чтобы заменить тело узла, пропустите этот вызов. Для рёбер доступен `drawStroke()`, а в Graph ещё и `drawArrow()`.

```ts
import type { GraphRendererOptions } from '@grundyjs/algiviz/graph';
import { createGraphRenderer as canvasGraph } from '@grundyjs/algiviz/canvas/graph';
import { createGraphRenderer as svgGraph } from '@grundyjs/algiviz/svg/graph';

const options: GraphRendererOptions = {
    theme: 'dark',
    drawNode({ view, center, radius, drawDefault, painter }) {
        drawDefault();
        if (view.node.id === 'A') {
            painter.circle({ ...center, radius: radius * 0.8, stroke: '#83e6cf', lineWidth: 2 });
        }
    },
    drawEdge({ view, drawStroke, drawArrow }) {
        drawStroke(view.edge.id === 'AB' ? { dash: [5, 3] } : undefined);
        drawArrow();
    }
};

const bitmap = canvasGraph(options);
const vector = svgGraph(options);
```

## Поиск узла Tree и Graph по точке

**С версии 1.14.0.** Используйте `onNodeGeometry` и `hitTestNode` с Canvas и SVG.
Передайте обеим фабрикам один колбэк и заменяйте сохранённый снимок при каждой отрисовке.

```js
import { hitTestNode } from '@grundyjs/algiviz/renderer';

let geometry;
const options = { theme: 'dark', onNodeGeometry(frame) { geometry = frame; } };

// Обе поверхности заполняют один контейнер без рамки.
function nodeAt(stage, event) {
    const box = stage.getBoundingClientRect();
    if (!geometry || !box.width || !box.height) return;
    return hitTestNode(geometry, {
        x: (event.clientX - box.left) * geometry.size.width / box.width,
        y: (event.clientY - box.top) * geometry.size.height / box.height
    });
}
```

Используйте логические координаты без умножения на `devicePixelRatio`. Функция
возвращает исходный объект `NodeGeometry<View>` или `undefined` при промахе.
Область попадания включает границу `outerRadius` с учётом второго контура Tree.
При перекрытии выбирается последний нарисованный узел с `presence > 0`,
даже если он уже начал исчезать.

Закрепляйте подсказку по ID. После переключения, изменения размеров или перемотки
ищите ID в новом снимке и снимайте закрепление, когда узел исчезает.
[Trie](../../examples/trie.html) и [стягивание ребра](../../examples/graph-contraction.html)
используют [общий код подсказок](../../examples/node-tooltip.mjs).

## Поиск ребра Graph по точке

**С версии 1.15.0.** `hitTestEdge(frame, point, options?)` из `/renderer` возвращает исходный объект
`EdgeGeometry<View>` из [снимка рёбер](graph-api.md#геометрия-рёбер) или
`undefined`. Функция и типы `EdgeGeometryFrame<View, NodeView>` и
`EdgeHitTestOptions` работают без DOM.

Как и для узлов, передавайте логические координаты. По умолчанию `tolerance`
равен 0. Конечное неотрицательное число расширяет область попадания с каждой
стороны линии на указанное количество логических пикселей. Пунктир доступен
по всей длине. Треугольник стрелки учитывается вместе с границей без
дополнительного допуска. Отключите его через `arrows: false`. За пределами
кадра, на вершинах и на плашках подписей ребро не выбирается. Текст и линии
выносок не расширяют область попадания.

На пересечении побеждает последнее нарисованное ребро под точкой. Если прямого
попадания нет, выбирается ближайшая граница штриха в пределах допуска.
При равенстве расстояний решает порядок рисования.

## Прямой доступ через painter.raw

Используйте `painter.raw`, когда нужна операция конкретного рендерера, например подсказка SVG. Для колбэков, переданных прямо в фабрику, TypeScript выводит `CanvasRenderingContext2D` у Canvas и текущий `SVGGElement` у SVG. У переносимого типа `Painter<Raw>` параметр `Raw` по умолчанию равен `unknown`.

```ts
import { createTreeRenderer as canvasTree } from '@grundyjs/algiviz/canvas/tree';
import { createTreeRenderer as svgTree } from '@grundyjs/algiviz/svg/tree';

const bitmap = canvasTree({
    theme: 'dark',
    drawNode({ painter, drawDefault, center }) {
        drawDefault();
        const ctx = painter.raw;
        ctx.save();
        try {
            ctx.fillStyle = '#83e6cf';
            ctx.fillRect(center.x - 2, center.y - 10, 4, 3);
        } finally {
            ctx.restore();
        }
    }
});

const vector = svgTree({
    theme: 'dark',
    drawNode({ painter, drawDefault, view }) {
        const group = painter.raw;
        const title = group.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'title');
        title.textContent = view.node.id;
        group.append(title);
        drawDefault();
    }
});
```

Используйте `painter` и функции отрисовки синхронно внутри колбэка. После выхода из него чтение `raw` вызывает ошибку. Изменения состояния Canvas заключайте между `save()` и `restore()`. Добавляйте элементы SVG в переданную группу, чтобы сохранить прозрачность и порядок отрисовки. Создавайте их заново на каждом кадре, в том числе при перемотке.

**Переход с 1.12.1.** В Canvas колбэки `drawNode` дерева и `drawEdge` графа по-прежнему получают `ctx`. Старые типы Canvas позволяют вызвать их вручную с контекстом без `painter`. В новых колбэках используйте вывод типов фабрики или общие типы выше. Подробные сигнатуры приведены в справочниках [Tree](tree-canvas-api.md) и [Graph](graph-api.md).
