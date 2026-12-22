/**
 * 責務: `DocumentSerializer.deserializeShapeElements`の第6引数（`clip`要素からの切り抜きのフォルダの組み立て）の契約を、偽の変換関数で検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DocumentSerializer } from '../../../js/common/io/DocumentSerializer.js';

/**
 * console.warn を、そのテストの終了時に自動で元へ戻るモックへ置き換えて抑止する。
 * @param {import('node:test').TestContext} t - テストコンテキスト
 * @returns {object} console.warn のモック
 */
function silenceWarn(t) {
    return t.mock.method(console, 'warn', () => {});
}

/**
 * 直線の図形データを作る。
 * @param {number} x - 2点目のx
 * @returns {Object} 図形データ
 */
function lineData(x) {
    return { type: 'line', points: [{ x: 0, y: 0 }, { x, y: 0 }], strokeColor: '#112233', strokeWidth: 2, fillColor: null };
}

/**
 * 図形の要素を作る。
 * @param {number} x - 2点目のx
 * @returns {Object} 要素
 */
function shapeEl(x) {
    return { data: lineData(x) };
}

/**
 * 要素のdataを図形データとして返す。
 * @param {Object} element - 要素
 * @returns {Object} 図形データ
 */
function toShapeData(element) {
    if (element.data === undefined) throw new Error('図形データがありません');
    return element.data;
}

/**
 * 要素のcompoundを複合パスの図形データの並びとして返す（無ければnull）。
 * @param {Object} element - 要素
 * @returns {?Array<Object>} 図形データの並びまたはnull
 */
function toCompound(element) {
    return element.compound ? element.compound : null;
}

/**
 * 要素のopacityを返す（無ければ100）。
 * @param {Object} element - 要素
 * @returns {number} 不透明度
 */
function toOpacity(element) {
    return element.opacity ?? 100;
}

/**
 * 要素のgroupをフォルダとして返す（無ければnull）。
 * @param {Object} element - 要素
 * @returns {?{opacity: number, elements: Array}} フォルダの不透明度と中身
 */
function toGroup(element) {
    if (element.group === undefined) return null;
    return { opacity: element.opacity ?? 100, elements: element.group };
}

/**
 * 要素のclipを切り抜きのフォルダとして返す（無ければnull）。
 * @param {Object} element - 要素
 * @returns {?{base: Object, elements: Array}} 一番下と切り抜かれる要素
 */
function toClip(element) {
    if (element.clip === undefined) return null;
    if (element.clip === 'throw') throw new Error('clipが読めません');
    if (element.clip === 'bad') return 'bad';
    return element.clip;
}

/**
 * 6つの変換関数を渡して読む。
 * @param {Array<Object>} elements - 要素の並び
 * @returns {Object} 結果
 */
function read(elements) {
    return DocumentSerializer.deserializeShapeElements(elements, toShapeData, toCompound, toOpacity, toGroup, toClip);
}

describe('DocumentSerializer.deserializeShapeElements: 第6引数（切り抜きのフォルダ）', () => {
    it('切り抜きのフォルダが組み立てられる（中身の順・clip: true）', () => {
        const result = read([{ clip: { base: shapeEl(10), elements: [shapeEl(20), shapeEl(30)] } }]);
        assert.equal(result.ok, true);
        assert.equal(result.items.length, 1);
        const folder = result.items[0];
        assert.equal(folder.kind, 'group');
        assert.equal(folder.clip, true);
        assert.notEqual(folder.compound, true);
        assert.deepEqual(folder.children.map((c) => c.shape.toJSON().points[1].x), [10, 20, 30]);
        assert.equal(result.shapes.length, 3);
    });

    it('一番下がcompoundPath（図形データの並び）なら複合パスのフォルダ', () => {
        const result = read([{ clip: { base: { compound: [lineData(5), lineData(6)] }, elements: [shapeEl(20)] } }]);
        const folder = result.items[0];
        assert.equal(folder.clip, true);
        assert.equal(folder.children[0].kind, 'group');
        assert.equal(folder.children[0].compound, true);
        assert.equal(folder.children[0].children.length, 2);
        assert.equal(folder.children[1].kind, 'shape');
    });

    it('一番下がgroupの中にcompoundPath1つなら、不透明度のある複合パスのフォルダ1つ', () => {
        const result = read([{ clip: { base: { opacity: 50, group: [{ compound: [lineData(5), lineData(6)] }] }, elements: [shapeEl(20)] } }]);
        const folder = result.items[0];
        assert.equal(folder.clip, true);
        const base = folder.children[0];
        assert.equal(base.kind, 'group');
        assert.equal(base.compound, true);
        assert.equal(base.opacity, 50);
        assert.equal(base.children.length, 2);
        assert.ok(base.children.every((c) => c.kind === 'shape'));
    });

    it('一番下がgroupでも中が複合パス1つでなければふつうのgroup', () => {
        const result = read([{ clip: { base: { opacity: 50, group: [shapeEl(5), shapeEl(6)] }, elements: [shapeEl(20)] } }]);
        const base = result.items[0].children[0];
        assert.equal(base.kind, 'group');
        assert.notEqual(base.compound, true);
        assert.equal(base.opacity, 50);
        assert.equal(base.children.length, 2);
    });

    it('一番下が読み飛ばされるとふつうのフォルダ（clipを付けない）。pathは[base, ...elements]の位置', (t) => {
        silenceWarn(t);
        const result = read([{ clip: { base: {}, elements: [shapeEl(20), shapeEl(30)] } }]);
        assert.equal(result.ok, true);
        const folder = result.items[0];
        assert.notEqual(folder.clip, true);
        assert.equal(folder.children.length, 2);
        assert.equal(result.skipped.length, 1);
        assert.deepEqual(result.skipped[0].path, [0, 0]);
        assert.equal(result.skipped[0].index, 0);
    });

    it('elementsの中の読み飛ばしのpathはj + 1', (t) => {
        silenceWarn(t);
        const result = read([shapeEl(1), { clip: { base: shapeEl(10), elements: [shapeEl(20), {}, shapeEl(30)] } }]);
        assert.equal(result.items[1].children.length, 3);
        assert.equal(result.items[1].clip, true);
        assert.deepEqual(result.skipped.map((s) => s.path), [[1, 2]]);
    });

    it('toClipGroupの例外・不正な戻り値はその要素の1件の読み飛ばし', (t) => {
        silenceWarn(t);
        const result = read([shapeEl(1), { clip: 'throw' }, { clip: 'bad' }, { clip: { base: shapeEl(2), elements: 'x' } }]);
        assert.equal(result.ok, true);
        assert.equal(result.items.length, 1);
        assert.deepEqual(result.skipped.map((s) => s.path), [[1], [2], [3]]);
    });

    it('elementsの中の入れ子のgroup・clipが戻る', () => {
        const inner = { clip: { base: shapeEl(40), elements: [shapeEl(50)] } };
        const group = { opacity: 30, group: [shapeEl(60)] };
        const result = read([{ clip: { base: shapeEl(10), elements: [inner, group] } }]);
        const folder = result.items[0];
        assert.equal(folder.clip, true);
        assert.equal(folder.children.length, 3);
        assert.equal(folder.children[1].clip, true);
        assert.equal(folder.children[1].children.length, 2);
        assert.equal(folder.children[2].opacity, 30);
        assert.equal(result.shapes.length, 4);
    });

    it('第6引数を省くと今と同じ（clip要素は図形として読まれ、読み飛ばされる）', (t) => {
        silenceWarn(t);
        const result = DocumentSerializer.deserializeShapeElements(
            [shapeEl(1), { clip: { base: shapeEl(2), elements: [] } }],
            toShapeData, toCompound, toOpacity, toGroup
        );
        assert.equal(result.items.length, 1);
        assert.equal(result.skipped.length, 1);
        assert.equal(result.items.some((item) => item.clip === true), false);
    });
});
