/**
 * 責務: 書き出したJSの`draw`の`clip`要素（切り抜きのフォルダ）の描き方が、エディタ側の`DrawUnitRenderer.drawUnit`の`clip`の単位と同じ命令の並びになることと、読めない`clip`要素の扱いを、偽のctxの記録で検証する。
 * 書き出したJSはdata URLで動的importして呼ぶ。`globalThis`には代入しない。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CodeExporter } from '../../../js/common/io/CodeExporter.js';
import { SpriteSerializer } from '../../../js/common/io/SpriteSerializer.js';
import { drawUnit } from '../../../js/common/core/DrawUnitRenderer.js';
import { buildDrawUnits, listCompoundPaths, DRAW_UNIT_KIND } from '../../../js/common/core/CompoundPathRules.js';
import { listGroupOpacityLayers, collectShapeOpacities } from '../../../js/common/core/ShapeOpacityRules.js';
import { listClipLayers } from '../../../js/common/core/ClipGroupRules.js';
import { listVisibleShapes } from '../../../js/common/core/ItemStateRules.js';
import { Rect } from '../../../js/common/shapes/Rect.js';
import { Ellipse } from '../../../js/common/shapes/Ellipse.js';
import { Path } from '../../../js/common/shapes/Path.js';

const IDENTITY = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const METHODS = [
    'beginPath', 'moveTo', 'lineTo', 'quadraticCurveTo', 'bezierCurveTo', 'ellipse', 'closePath', 'fill', 'stroke',
    'save', 'restore', 'clip', 'rect', 'setLineDash', 'transform', 'setTransform',
];
const PROPERTIES = ['fillStyle', 'strokeStyle', 'lineWidth', 'lineCap', 'lineJoin', 'miterLimit', 'globalAlpha'];

/**
 * 命令・代入を同じ記録へ入れる偽のctxを作る。画面外のキャンバスの偽の要素も同じ作り（`ownerDocument`を持つ）なので、入れ子でも記録できる。
 * @param {Array<Array<*>>} log - 記録（共有）
 * @param {number} depth - 描き先の深さ（0＝最上位）
 * @param {object} options - width・height・transform・noGetTransform
 * @returns {object} 偽のctx
 */
function createContext(log, depth, options) {
    const { width = 400, height = 400, transform = IDENTITY, noGetTransform = false } = options;
    const prefix = depth === 0 ? '' : `layer${depth}:`;
    const ctx = {};
    for (const name of METHODS) {
        ctx[name] = (...args) => {
            log.push([prefix + name, ...args]);
        };
    }
    for (const name of PROPERTIES) {
        let current = name === 'globalAlpha' ? 1 : undefined;
        Object.defineProperty(ctx, name, {
            set(value) {
                current = value;
                log.push([`${prefix}set:${name}`, value]);
            },
            get() {
                return current;
            },
        });
    }
    ctx.drawImage = (canvas, x, y) => {
        log.push([`${prefix}drawImage`, canvas.width, canvas.height, x, y]);
    };
    if (!noGetTransform) {
        ctx.getTransform = () => {
            log.push([`${prefix}getTransform`]);
            return depth === 0 ? transform : IDENTITY;
        };
    }
    ctx.canvas = {
        width,
        height,
        ownerDocument: {
            createElement(tag) {
                log.push([`${prefix}createElement`, tag]);
                const element = { width: 0, height: 0 };
                element.getContext = () => {
                    const layer = createContext(log, depth + 1, { ...options, transform: IDENTITY });
                    layer.canvas.width = element.width;
                    layer.canvas.height = element.height;
                    return layer;
                };
                return element;
            },
        },
    };
    return ctx;
}

/**
 * 描き先の偽のctxと記録を作る。
 * @param {object} [options] - width・height・transform・noGetTransform
 * @returns {{ctx: object, log: Array<Array<*>>}} 偽のctxと記録
 */
function createRecordingTarget(options = {}) {
    const log = [];
    return { ctx: createContext(log, 0, options), log };
}

/**
 * スプライトデータからJSのテキストを組み立て、動的importして既定のexportを返す。
 * @param {object} spriteData - スプライトデータ
 * @returns {Promise<object>} 既定のexport
 */
async function importSprite(spriteData) {
    const text = CodeExporter.toModuleText(spriteData);
    const module = await import('data:text/javascript,' + encodeURIComponent(text));
    return module.default;
}

/**
 * 描画要素の並びを書き出したJSの`draw`で描いた記録（外側の前置き・`restore`を除く）を返す。
 * @param {Array<object>} elements - 描画要素
 * @param {object} options - 描き先のオプション
 * @returns {Promise<Array<Array<*>>>} 記録
 */
async function recordElements(elements, options = {}) {
    const data = SpriteSerializer.serialize([]);
    data.elements = elements;
    const sprite = await importSprite(data);
    const { ctx, log } = createRecordingTarget(options);
    sprite.draw(ctx);
    const start = log.findIndex((entry) => entry[0] === 'setLineDash') + 1;
    return log.slice(start, log.length - 1);
}

/**
 * 描く単位の並びを、エディタ側の`drawUnit`で描いた記録を返す。
 * @param {Array<object>} units - 描く単位
 * @param {Map<object, number>} shapeOpacities - 図形ごとの効く不透明度
 * @param {object} options - 描き先のオプション
 * @returns {Array<Array<*>>} 記録
 */
function recordEditor(units, shapeOpacities, options = {}) {
    const { ctx, log } = createRecordingTarget(options);
    for (const unit of units) {
        drawUnit(ctx, unit, {
            shapeOpacities,
            measureShapeBounds: (shape) => SpriteSerializer.computeShapesBounds([shape]),
            measureGroupBounds: (target) => SpriteSerializer.computeDrawUnitBounds(target),
        });
    }
    return log;
}

/**
 * 図形のアイテムを作る（四角）。
 * @param {string} id - 図形のid
 * @param {number} x - 左上のx
 * @param {object} [extra] - 足すキー
 * @returns {object} 図形のアイテム
 */
function rectItem(id, x, extra = {}) {
    const rect = new Rect(x, 10, x + 40, 40, '#112233', 4, '#445566');
    rect.id = id;
    return { kind: 'shape', shape: rect, ...extra };
}

/**
 * 図形のアイテムを作る（円）。
 * @param {string} id - 図形のid
 * @param {number} x - 左上のx
 * @param {object} [extra] - 足すキー
 * @returns {object} 図形のアイテム
 */
function circleItem(id, x, extra = {}) {
    const ellipse = new Ellipse(x, 5, x + 30, 35, 'circle', '#aa0000', 2, '#00bb00');
    ellipse.id = id;
    return { kind: 'shape', shape: ellipse, ...extra };
}

/**
 * フォルダのアイテムを作る。
 * @param {string} id - フォルダのid
 * @param {Array<object>} children - 中身
 * @param {object} [extra] - 足すキー
 * @returns {object} フォルダのアイテム
 */
function groupItem(id, children, extra = {}) {
    return { kind: 'group', id, children, ...extra };
}

/**
 * アイテムの入れ子から描く単位を作る（エディタ・書き出しと同じ材料。切り抜きを含む）。
 * @param {Array<object>} items - アイテムの入れ子
 * @returns {Array<object>} 描く単位
 */
function buildUnits(items) {
    return buildDrawUnits(listVisibleShapes(items), listCompoundPaths(items), listGroupOpacityLayers(items), listClipLayers(items));
}

/**
 * 図形の輪郭（`toDrawElement()`からスタイルの7キーを除いたもの）を求める。
 * @param {object} shape - 図形
 * @returns {object} 輪郭
 */
function toOutline(shape) {
    const { strokeColor, strokeWidth, strokePosition, strokeCap, strokeJoin, fillColor, fillGradient, ...outline } = shape.toDrawElement();
    return outline;
}

/**
 * 描く単位の木から、手で描画要素の木を組む（`group`は`opacity`・`layerBounds`、`clip`は`base`・`outlines`・`elements`を付ける）。
 * @param {Array<object>} units - 描く単位
 * @param {Map<object, number>} shapeOpacities - 図形ごとの効く不透明度
 * @param {object|null} compoundElement - 複合パスの要素（複合パスの単位があるとき）
 * @returns {Array<object>} 描画要素
 */
function toElements(units, shapeOpacities, compoundElement) {
    return units.map((unit) => {
        if (unit.kind === DRAW_UNIT_KIND.CLIP) {
            return {
                kind: 'clip',
                base: toElements([unit.base], shapeOpacities, compoundElement)[0],
                outlines: unit.clipShapes.map(toOutline),
                elements: toElements(unit.units, shapeOpacities, compoundElement),
            };
        }
        if (unit.kind === DRAW_UNIT_KIND.GROUP) {
            return {
                kind: 'group',
                elements: toElements(unit.units, shapeOpacities, compoundElement),
                opacity: unit.opacity,
                layerBounds: SpriteSerializer.computeDrawUnitBounds(unit),
            };
        }
        if (unit.kind === DRAW_UNIT_KIND.COMPOUND) {
            return compoundElement;
        }
        const shape = unit.shapes[0];
        const element = shape.toDrawElement();
        const opacity = shapeOpacities.get(shape);
        if (opacity === undefined || opacity >= 100) {
            return element;
        }
        return { ...element, opacity, layerBounds: SpriteSerializer.computeShapesBounds([shape]) };
    });
}

/**
 * アイテムの入れ子から、エディタの記録と、手で組んだ描画要素を書き出したJSで描いた記録を求める。
 * @param {Array<object>} items - アイテムの入れ子
 * @param {object} options - 描き先のオプション
 * @param {object|null} [compoundElement] - 複合パスの要素
 * @returns {Promise<{editor: Array<Array<*>>, exported: Array<Array<*>>}>} 2つの記録
 */
async function recordBoth(items, options = {}, compoundElement = null) {
    const units = buildUnits(items);
    const shapeOpacities = collectShapeOpacities(items);
    const exported = await recordElements(toElements(units, shapeOpacities, compoundElement), options);
    const editor = recordEditor(units, shapeOpacities, options);
    return { editor, exported };
}

const TRANSFORMS = [
    { name: '恒等', transform: IDENTITY },
    { name: '倍率2', transform: { a: 2, b: 0, c: 0, d: 2, e: 5, f: 7 } },
    { name: '回転', transform: { a: Math.cos(0.5), b: Math.sin(0.5), c: -Math.sin(0.5), d: Math.cos(0.5), e: 40, f: 10 } },
];

/**
 * 記録の中の命令名の数を数える。
 * @param {Array<Array<*>>} log - 記録
 * @param {string} name - 命令名
 * @returns {number} 数
 */
function count(log, name) {
    return log.filter((entry) => entry[0] === name).length;
}

describe('書き出したJSのdraw: clipの描き方がエディタのdrawUnitと一致する', () => {
    for (const { name, transform } of TRANSFORMS) {
        it(`一番下が四角・上が円・${name}`, async () => {
            const items = [groupItem('c', [rectItem('b', 0), circleItem('t', 20)], { clip: true })];
            const { editor, exported } = await recordBoth(items, { transform });
            assert.deepStrictEqual(exported, editor);
            assert.deepStrictEqual(exported.filter((entry) => entry[0] === 'clip'), [['clip', 'evenodd']]);
            assert.equal(count(exported, 'save'), count(exported, 'restore'));
        });

        it(`一番下が50%の図形・${name}`, async () => {
            const items = [groupItem('c', [rectItem('b', 0, { opacity: 50 }), circleItem('t', 20)], { clip: true })];
            const { editor, exported } = await recordBoth(items, { transform });
            assert.deepStrictEqual(exported, editor);
            assert.ok(exported.some((entry) => entry[0] === 'drawImage'));
        });

        it(`一番下が複合パス・${name}`, async () => {
            const compound = groupItem('cp', [rectItem('a', 0), circleItem('h', 10)], { compound: true });
            const plain = SpriteSerializer.serialize([compound]).elements[0];
            assert.equal(plain.kind, 'compoundPath');
            const items = [groupItem('c', [groupItem('cp', [rectItem('a', 0), circleItem('h', 10)], { compound: true }), circleItem('t', 20)], { clip: true })];
            const units = buildUnits(items);
            assert.equal(units[0].kind, DRAW_UNIT_KIND.CLIP);
            assert.equal(units[0].base.kind, DRAW_UNIT_KIND.COMPOUND);
            const { editor, exported } = await recordBoth(items, { transform }, plain);
            assert.deepStrictEqual(exported, editor);
        });

        it(`一番下が50%の複合パス（baseがgroupの中に複合パス）・${name}`, async () => {
            const plain = SpriteSerializer.serialize([groupItem('cp', [rectItem('a', 0), circleItem('h', 10)], { compound: true })]).elements[0];
            const items = [groupItem('c', [groupItem('cp', [rectItem('a', 0), circleItem('h', 10)], { compound: true, opacity: 50 }), circleItem('t', 20)], { clip: true })];
            const units = buildUnits(items);
            assert.equal(units[0].base.kind, DRAW_UNIT_KIND.GROUP);
            const { editor, exported } = await recordBoth(items, { transform }, plain);
            assert.deepStrictEqual(exported, editor);
            assert.ok(exported.some((entry) => entry[0] === 'drawImage'));
        });

        it(`elementsにgroup・内側のclipがある・${name}`, async () => {
            const items = [groupItem('c', [
                rectItem('b', 0),
                groupItem('g', [circleItem('t1', 10), circleItem('t2', 25)], { opacity: 50 }),
                groupItem('i', [rectItem('ib', 5), circleItem('it', 15)], { clip: true }),
            ], { clip: true })];
            const units = buildUnits(items);
            assert.ok(units[0].units.some((unit) => unit.kind === DRAW_UNIT_KIND.GROUP));
            assert.ok(units[0].units.some((unit) => unit.kind === DRAW_UNIT_KIND.CLIP));
            const { editor, exported } = await recordBoth(items, { transform });
            assert.deepStrictEqual(exported, editor);
            assert.equal(count(exported, 'save'), count(exported, 'restore'));
        });

        it(`不透明度のある切り抜きのフォルダ（groupの中にclip）・${name}`, async () => {
            const items = [groupItem('c', [rectItem('b', 0), circleItem('t', 20)], { clip: true, opacity: 50 })];
            const units = buildUnits(items);
            assert.equal(units[0].kind, DRAW_UNIT_KIND.GROUP);
            assert.equal(units[0].units[0].kind, DRAW_UNIT_KIND.CLIP);
            const { editor, exported } = await recordBoth(items, { transform });
            assert.deepStrictEqual(exported, editor);
        });
    }

    it('一番下が塗りのある開いたパス・上が円: 結んだ形で切り抜き、エディタと一致する', async () => {
        const open = new Path([{ x: 0, y: 0 }, { x: 60, y: 0 }, { x: 30, y: 50 }], false, '#112233', 4, '#445566');
        open.id = 'b';
        const items = [groupItem('c', [{ kind: 'shape', shape: open }, circleItem('t', 20)], { clip: true })];
        const units = buildUnits(items);
        assert.equal(units[0].kind, DRAW_UNIT_KIND.CLIP);
        const { editor, exported } = await recordBoth(items);
        assert.deepStrictEqual(exported, editor);
        assert.deepStrictEqual(exported.filter((entry) => entry[0] === 'clip'), [['clip', 'evenodd']]);
    });

    it('clipの後に描く図形は切り抜かれない（clipはrestoreで戻る）', async () => {
        const items = [groupItem('c', [rectItem('b', 0), circleItem('t', 20)], { clip: true }), rectItem('after', 80)];
        const { editor, exported } = await recordBoth(items);
        assert.deepStrictEqual(exported, editor);
        const lastRestore = exported.map((entry) => entry[0]).lastIndexOf('restore');
        const lastClip = exported.map((entry) => entry[0]).lastIndexOf('clip');
        assert.ok(lastRestore > lastClip);
        assert.ok(exported.slice(lastRestore + 1).some((entry) => entry[0] === 'stroke'));
    });
});

describe('書き出したJSのdraw: clipの読み方', () => {
    const base = () => rectItem('b', 0).shape.toDrawElement();
    const elements = () => [circleItem('t', 20).shape.toDrawElement()];
    const outlines = () => [toOutline(rectItem('b', 0).shape)];

    it('outlinesが配列でない・空・読めない輪郭を含むときはbaseだけ描く', async () => {
        const reference = await recordElements([base()]);
        assert.ok(reference.length > 0);
        const bad = [
            undefined, null, 'x', {}, [],
            [{ kind: 'unknown' }],
            [{ kind: 'polyline', points: [{ x: 0, y: 0 }] }],
            [null],
            ['x'],
            [...outlines(), { kind: 'compoundPath', outlines: [] }],
        ];
        for (const value of bad) {
            const log = await recordElements([{ kind: 'clip', base: base(), outlines: value, elements: elements() }]);
            assert.deepStrictEqual(log, reference, JSON.stringify(value));
            assert.equal(count(log, 'clip'), 0);
        }
    });

    it('elementsが配列でないときはsave〜restoreだけで例外を出さない', async () => {
        for (const value of [undefined, null, 'x', {}, 5]) {
            const log = await recordElements([{ kind: 'clip', base: base(), outlines: outlines(), elements: value }]);
            const reference = await recordElements([base()]);
            assert.deepStrictEqual(log.slice(0, reference.length), reference);
            const rest = log.slice(reference.length).map((entry) => entry[0]);
            assert.deepStrictEqual(rest.filter((name) => name === 'save' || name === 'restore'), ['save', 'restore']);
            assert.equal(rest.some((name) => name === 'stroke' || name === 'fill'), false);
        }
    });

    it('baseがオブジェクトでないときはbaseを描かず、切り抜いてelementsだけ描く', async () => {
        for (const value of [undefined, null, 'x', 5]) {
            const log = await recordElements([{ kind: 'clip', base: value, outlines: outlines(), elements: elements() }]);
            assert.equal(count(log, 'clip'), 1);
            assert.equal(count(log, 'save'), count(log, 'restore'));
        }
    });

    it('clipのopacityは無視される（100%と同じ記録）', async () => {
        const reference = await recordElements([{ kind: 'clip', base: base(), outlines: outlines(), elements: elements() }]);
        for (const opacity of [0, 50, 100]) {
            const log = await recordElements([{ kind: 'clip', base: base(), outlines: outlines(), elements: elements(), opacity, layerBounds: { minX: 0, minY: 0, maxX: 100, maxY: 100 } }]);
            assert.deepStrictEqual(log, reference);
        }
        assert.equal(count(reference, 'drawImage'), 0);
    });

    it('saveとrestoreの数がそろい、clipは1回だけevenoddで掛かる', async () => {
        const log = await recordElements([{ kind: 'clip', base: base(), outlines: outlines(), elements: elements() }]);
        assert.equal(count(log, 'save'), count(log, 'restore'));
        assert.deepStrictEqual(log.filter((entry) => entry[0] === 'clip'), [['clip', 'evenodd']]);
    });

    it('入れ子のclipもsaveとrestoreの数がそろう', async () => {
        const inner = { kind: 'clip', base: base(), outlines: outlines(), elements: elements() };
        const log = await recordElements([{ kind: 'clip', base: base(), outlines: outlines(), elements: [inner, ...elements()] }]);
        assert.equal(count(log, 'clip'), 2);
        assert.equal(count(log, 'save'), count(log, 'restore'));
    });
});

/**
 * アイテムの入れ子を`serialize`した要素を書き出したJSの`draw`で描いた記録と、同じアイテムから作った単位を`drawUnit`で描いた記録を返す。
 * @param {Array<object>} items - アイテムの入れ子
 * @param {object} [options] - 描き先のオプション
 * @returns {Promise<{editor: Array<Array<*>>, exported: Array<Array<*>>}>} 2つの記録
 */
async function recordSerialized(items, options = {}) {
    const elements = SpriteSerializer.serialize(items).elements;
    const exported = await recordElements(elements, options);
    const editor = recordEditor(buildUnits(items), collectShapeOpacities(items), options);
    return { editor, exported };
}

describe('書き出したJSのdraw: serializeした実物のclip要素がエディタのdrawUnitと一致する', () => {
    for (const { name, transform } of TRANSFORMS) {
        it(`切り抜き・${name}`, async () => {
            const items = [groupItem('c', [rectItem('b', 0), circleItem('t', 20)], { clip: true }), rectItem('after', 80)];
            const { editor, exported } = await recordSerialized(items, { transform });
            assert.deepStrictEqual(exported, editor);
            assert.equal(count(exported, 'clip'), 1);
        });

        it(`切り抜きの入れ子（内側の切り抜き・不透明度のフォルダ）・${name}`, async () => {
            const items = [groupItem('c', [
                rectItem('b', 0),
                groupItem('g', [circleItem('t1', 10), circleItem('t2', 25)], { opacity: 50 }),
                groupItem('i', [rectItem('ib', 5), circleItem('it', 15)], { clip: true }),
            ], { clip: true })];
            const { editor, exported } = await recordSerialized(items, { transform });
            assert.deepStrictEqual(exported, editor);
            assert.equal(count(exported, 'clip'), 2);
            assert.equal(count(exported, 'save'), count(exported, 'restore'));
        });

        it(`不透明度のある切り抜き・一番下が50%の図形・一番下が複合パス・${name}`, async () => {
            const items = [
                groupItem('c1', [rectItem('b', 0), circleItem('t', 20)], { clip: true, opacity: 50 }),
                groupItem('c2', [rectItem('b2', 100, { opacity: 50 }), circleItem('t2', 120)], { clip: true }),
                groupItem('c3', [
                    groupItem('cp', [rectItem('a', 200), circleItem('h', 210)], { compound: true, opacity: 50 }),
                    circleItem('t3', 220),
                ], { clip: true }),
                groupItem('c4', [
                    groupItem('cp4', [rectItem('a4', 300), circleItem('h4', 310)], { compound: true }),
                    circleItem('t4', 320),
                ], { clip: true }),
            ];
            const { editor, exported } = await recordSerialized(items, { transform });
            assert.deepStrictEqual(exported, editor);
            assert.equal(exported.filter((entry) => entry[0].endsWith('clip')).length, 4);
        });
    }

    it('一番下を隠した切り抜きは何も描かず、エディタと一致する', async () => {
        const items = [groupItem('c', [rectItem('b', 0, { visible: false }), circleItem('t', 20)], { clip: true }), rectItem('o', 80)];
        const { editor, exported } = await recordSerialized(items);
        assert.deepStrictEqual(exported, editor);
        assert.equal(count(exported, 'clip'), 0);
    });
});
