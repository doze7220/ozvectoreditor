/**
 * 責務: 書き出したJSの`draw`の`group`要素（フォルダの不透明度）の描き方が、エディタ側の`DrawUnitRenderer.drawUnit`と同じ命令の並びになることを、偽のctxの記録で検証する。
 * 書き出したJSはdata URLで動的importして呼ぶ。`globalThis`には代入しない。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CodeExporter } from '../../../js/common/io/CodeExporter.js';
import { SpriteSerializer } from '../../../js/common/io/SpriteSerializer.js';
import { drawUnit } from '../../../js/common/core/DrawUnitRenderer.js';
import { buildDrawUnits, listCompoundPaths, DRAW_UNIT_KIND } from '../../../js/common/core/CompoundPathRules.js';
import { listGroupOpacityLayers, collectShapeOpacities } from '../../../js/common/core/ShapeOpacityRules.js';
import { listVisibleShapes } from '../../../js/common/core/ItemStateRules.js';
import { Rect } from '../../../js/common/shapes/Rect.js';
import { Line } from '../../../js/common/shapes/Line.js';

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
 * 図形のアイテムを作る。
 * @param {string} id - 図形のid
 * @param {number} x - 左上のx
 * @param {object} [extra] - 足すキー
 * @returns {object} 図形のアイテム
 */
function shapeItem(id, x, extra = {}) {
    const rect = new Rect(x, 10, 40, 30, '#112233', 4, '#445566');
    rect.id = id;
    return { kind: 'shape', shape: rect, ...extra };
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
 * アイテムの入れ子から描く単位を作る（エディタ・書き出しと同じ材料）。
 * @param {Array<object>} items - アイテムの入れ子
 * @returns {Array<object>} 描く単位
 */
function buildUnits(items) {
    return buildDrawUnits(listVisibleShapes(items), listCompoundPaths(items), listGroupOpacityLayers(items));
}

/**
 * 描く単位の木から、手で描画要素の木を組む（`group`は`opacity`・`layerBounds`を付ける。複合パスは`compoundElement`をそのまま使う）。
 * @param {Array<object>} units - 描く単位
 * @param {Map<object, number>} shapeOpacities - 図形ごとの効く不透明度
 * @param {object|null} compoundElement - 複合パスの要素（複合パスの単位があるとき）
 * @returns {Array<object>} 描画要素
 */
function toElements(units, shapeOpacities, compoundElement) {
    return units.map((unit) => {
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
 * アイテムの入れ子から、エディタの記録と書き出したJSの記録を求める。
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
 * 重なった図形2つを入れた50%のフォルダの絵のアイテムを作る。
 * @returns {Array<object>} アイテムの入れ子
 */
function simpleFolderItems() {
    return [shapeItem('a', 0), groupItem('g', [shapeItem('b', 10), shapeItem('c', 30)], { opacity: 50 }), shapeItem('d', 60)];
}

describe('書き出したJSのdraw: groupの描き方がエディタのdrawUnitと一致する', () => {
    for (const { name, transform } of TRANSFORMS) {
        it(`50%のgroup（中に図形2つ）・${name}`, async () => {
            const { editor, exported } = await recordBoth(simpleFolderItems(), { transform });
            assert.deepStrictEqual(exported, editor);
            assert.ok(exported.some((entry) => entry[0] === 'createElement'));
            assert.ok(exported.some((entry) => entry[0] === 'drawImage'));
        });

        it(`入れ子のgroup・${name}`, async () => {
            const items = [groupItem('o', [shapeItem('a', 0), groupItem('i', [shapeItem('b', 20), shapeItem('c', 40)], { opacity: 20 })], { opacity: 50 })];
            const { editor, exported } = await recordBoth(items, { transform });
            assert.deepStrictEqual(exported, editor);
            assert.ok(exported.some((entry) => entry[0] === 'layer1:drawImage'));
        });

        it(`50%の図形を入れた50%のgroup・${name}`, async () => {
            const items = [groupItem('g', [shapeItem('a', 0, { opacity: 50 }), shapeItem('b', 30)], { opacity: 50 })];
            const { editor, exported } = await recordBoth(items, { transform });
            assert.deepStrictEqual(exported, editor);
            assert.ok(exported.some((entry) => entry[0] === 'layer1:drawImage'));
        });
    }

    it('50%のgroupは外の画面外のキャンバスへ描き、globalAlpha0.5でdrawImageする', async () => {
        const { exported } = await recordBoth(simpleFolderItems());
        assert.deepStrictEqual(exported.filter((entry) => entry[0] === 'set:globalAlpha'), [['set:globalAlpha', 0.5]]);
    });

    it('中に複合パスを持つgroup（複合パスのフォルダが50%）', async () => {
        const compound = groupItem('cp', [shapeItem('a', 0), shapeItem('b', 20)], { compound: true });
        const plain = SpriteSerializer.serialize([compound]).elements[0];
        assert.equal(plain.kind, 'compoundPath');
        const items = [groupItem('cp', [shapeItem('a', 0), shapeItem('b', 20)], { compound: true, opacity: 50 })];
        const units = buildUnits(items);
        assert.equal(units[0].kind, DRAW_UNIT_KIND.GROUP);
        assert.equal(units[0].units[0].kind, DRAW_UNIT_KIND.COMPOUND);
        for (const { transform } of TRANSFORMS) {
            const { editor, exported } = await recordBoth(items, { transform }, plain);
            assert.deepStrictEqual(exported, editor);
            assert.ok(exported.some((entry) => entry[0] === 'drawImage'));
        }
    });

    it('groupの無いデータの記録は今と同じ（要素を直接描く）', async () => {
        const items = [shapeItem('a', 0), shapeItem('b', 30)];
        const { editor, exported } = await recordBoth(items);
        assert.deepStrictEqual(exported, editor);
        assert.equal(exported.some((entry) => ['save', 'restore', 'createElement', 'drawImage'].includes(entry[0])), false);
    });
});

/**
 * アイテムの入れ子を`SpriteSerializer.serialize`で書き出し、書き出したJSの`draw`の記録を求める（エディタの記録と比べる用）。
 * @param {Array<object>} items - アイテムの入れ子
 * @param {object} options - 描き先のオプション
 * @returns {Promise<{editor: Array<Array<*>>, exported: Array<Array<*>>}>} 2つの記録
 */
async function recordSerialized(items, options = {}) {
    const sprite = await importSprite(SpriteSerializer.serialize(items));
    const { ctx, log } = createRecordingTarget(options);
    sprite.draw(ctx);
    const start = log.findIndex((entry) => entry[0] === 'setLineDash') + 1;
    const exported = log.slice(start, log.length - 1);
    const editor = recordEditor(buildUnits(items), collectShapeOpacities(items), options);
    return { editor, exported };
}

describe('serializeの結果を書き出したJSのdrawで描いた記録がエディタのdrawUnitと一致する', () => {
    for (const { name, transform } of TRANSFORMS) {
        it(`50%のフォルダ・${name}`, async () => {
            const { editor, exported } = await recordSerialized(simpleFolderItems(), { transform });
            assert.deepStrictEqual(exported, editor);
            assert.ok(exported.some((entry) => entry[0] === 'drawImage'));
        });

        it(`入れ子のフォルダ・${name}`, async () => {
            const items = [groupItem('o', [shapeItem('a', 0), groupItem('i', [shapeItem('b', 20), shapeItem('c', 40)], { opacity: 20 })], { opacity: 50 })];
            const { editor, exported } = await recordSerialized(items, { transform });
            assert.deepStrictEqual(exported, editor);
            assert.ok(exported.some((entry) => entry[0] === 'layer1:drawImage'));
        });

        it(`50%の図形を入れた50%のフォルダ・${name}`, async () => {
            const items = [groupItem('g', [shapeItem('a', 0, { opacity: 50 }), shapeItem('b', 30)], { opacity: 50 })];
            const { editor, exported } = await recordSerialized(items, { transform });
            assert.deepStrictEqual(exported, editor);
            assert.ok(exported.some((entry) => entry[0] === 'layer1:drawImage'));
        });

        it(`複合パスのフォルダ（50%）・${name}`, async () => {
            const items = [groupItem('cp', [shapeItem('a', 0), shapeItem('b', 20)], { compound: true, opacity: 50 })];
            const { editor, exported } = await recordSerialized(items, { transform });
            assert.deepStrictEqual(exported, editor);
            assert.ok(exported.some((entry) => entry[0] === 'drawImage'));
        });
    }

    it('空のフォルダ・中がすべて隠れたフォルダは描かず、画面外のキャンバスも作らない', async () => {
        const items = [
            shapeItem('a', 0),
            groupItem('e', [], { opacity: 50 }),
            groupItem('h', [shapeItem('b', 30, { visible: false })], { opacity: 50 }),
        ];
        const { editor, exported } = await recordSerialized(items);
        assert.deepStrictEqual(exported, editor);
        assert.equal(exported.some((entry) => entry[0] === 'createElement' || entry[0] === 'drawImage'), false);
    });
});

describe('書き出したJSのdraw: groupの読み方', () => {
    const inner = () => [
        { ...shapeItem('a', 0).shape.toDrawElement() },
        { ...shapeItem('b', 30).shape.toDrawElement() },
    ];
    const BOUNDS = { minX: -10, minY: -10, maxX: 100, maxY: 100 };
    const direct = async () => recordElements(inner());

    it('0%のgroupは何も描かない', async () => {
        const log = await recordElements([{ kind: 'group', elements: inner(), opacity: 0, layerBounds: BOUNDS }]);
        assert.deepStrictEqual(log, []);
    });

    it('opacityが受理しない値のgroupは中を直接描く（100%と同じ記録）', async () => {
        const reference = await direct();
        assert.ok(reference.length > 0);
        for (const opacity of [undefined, 100, 120, -1, 50.5, '50', null, NaN]) {
            const log = await recordElements([{ kind: 'group', elements: inner(), opacity, layerBounds: BOUNDS }]);
            assert.deepStrictEqual(log, reference, String(opacity));
        }
    });

    it('elementsが配列でないgroupは何も描かない（例外も出さない）', async () => {
        for (const elements of [undefined, null, 'x', {}, 5]) {
            const log = await recordElements([{ kind: 'group', elements, opacity: 50, layerBounds: BOUNDS }]);
            assert.equal(log.some((entry) => /(^|:)(stroke|fill|beginPath)$/.test(entry[0])), false);
        }
        assert.deepStrictEqual(await recordElements([{ kind: 'group', elements: 'x', opacity: 100 }]), []);
    });

    it('layerBoundsが読めないgroupは落とし方（globalAlphaだけ）で描く', async () => {
        for (const layerBounds of [undefined, null, { minX: 0, minY: 0, maxX: 'x', maxY: 1 }, { minX: 5, minY: 0, maxX: 1, maxY: 1 }]) {
            const log = await recordElements([{ kind: 'group', elements: inner(), opacity: 50, layerBounds }]);
            assert.equal(log.some((entry) => entry[0] === 'drawImage' || entry[0] === 'createElement'), false);
            assert.deepStrictEqual(log.filter((entry) => entry[0] === 'set:globalAlpha'), [['set:globalAlpha', 0.5]]);
            assert.ok(log.some((entry) => entry[0] === 'stroke'));
        }
    });

    it('線だけの図形を入れたgroupも描ける（Line）', async () => {
        const line = new Line(5, 5, 70, 40, '#112233', 3);
        line.id = 'l';
        const items = [groupItem('g', [{ kind: 'shape', shape: line }], { opacity: 50 })];
        const { editor, exported } = await recordBoth(items);
        assert.deepStrictEqual(exported, editor);
    });
});
