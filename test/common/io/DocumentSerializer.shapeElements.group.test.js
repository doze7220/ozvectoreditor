/**
 * 責務: `DocumentSerializer.deserializeShapeElements`の第5引数（`group`要素からのフォルダの組み立て）の契約を、偽の変換関数で検証する。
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
 * 要素のdataを図形データとして返す。
 * @param {Object} element - 要素
 * @returns {Object} 図形データ
 */
function toShapeData(element) {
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
 * 5つの変換関数を渡して読む。
 * @param {Array<Object>} elements - 要素の並び
 * @returns {Object} 結果
 */
function read(elements) {
    return DocumentSerializer.deserializeShapeElements(elements, toShapeData, toCompound, toOpacity, toGroup);
}

describe('deserializeShapeElements: 第5引数（フォルダ）', () => {
    it('groupの要素がopacity付きのフォルダになり、中の図形が入る', () => {
        const result = read([{ data: lineData(5) }, { group: [{ data: lineData(10) }, { data: lineData(20), opacity: 30 }], opacity: 50 }]);
        assert.equal(result.ok, true);
        assert.equal(result.items.length, 2);
        const folder = result.items[1];
        assert.equal(folder.kind, 'group');
        assert.equal(folder.opacity, 50);
        assert.equal(folder.children.length, 2);
        assert.equal(folder.children[1].opacity, 30);
        assert.equal(result.shapes.length, 3);
        assert.equal(folder.visible, true);
        assert.equal(folder.locked, false);
        assert.equal(typeof folder.name, 'string');
    });

    it('入れ子のgroupは入れ子のフォルダになる', () => {
        const result = read([{ group: [{ group: [{ data: lineData(10) }], opacity: 20 }], opacity: 50 }]);
        assert.equal(result.items[0].opacity, 50);
        assert.equal(result.items[0].children[0].kind, 'group');
        assert.equal(result.items[0].children[0].opacity, 20);
        assert.equal(result.shapes.length, 1);
    });

    it('groupの中のcompoundPathは中の複合パスのフォルダになる', () => {
        const result = read([{ group: [{ compound: [lineData(10), lineData(20)] }], opacity: 50 }]);
        const inner = result.items[0].children[0];
        assert.equal(inner.kind, 'group');
        assert.equal(inner.compound, true);
        assert.equal(inner.children.length, 2);
    });

    it('中の読めない要素のpathは[index, j]で、フォルダは残る', (t) => {
        silenceWarn(t);
        const result = read([{ data: lineData(5) }, { group: [{ data: lineData(10) }, { data: { type: 'unknown' } }], opacity: 50 }]);
        assert.equal(result.ok, true);
        assert.equal(result.skipped.length, 1);
        assert.deepEqual(result.skipped[0].path, [1, 1]);
        assert.equal(result.skipped[0].index, 1);
        assert.equal(result.items[1].children.length, 1);
    });

    it('中が全部読み飛ばされても空のフォルダとして残る', (t) => {
        silenceWarn(t);
        const result = read([{ group: [{ data: { type: 'unknown' } }], opacity: 50 }]);
        assert.equal(result.items.length, 1);
        assert.equal(result.items[0].children.length, 0);
    });

    it('toGroupLayerが投げた・不正な値を返したら1件の読み飛ばし', (t) => {
        silenceWarn(t);
        const throwing = () => { throw new Error('壊れたgroup'); };
        const first = DocumentSerializer.deserializeShapeElements([{ data: lineData(5) }, {}], toShapeData, null, null, throwing);
        assert.equal(first.skipped.length, 2);
        assert.deepEqual(first.skipped[0].path, [0]);
        const bad = DocumentSerializer.deserializeShapeElements([{ data: lineData(5) }], toShapeData, null, null, () => 5);
        assert.equal(bad.skipped.length, 1);
        assert.equal(bad.items.length, 0);
    });

    it('elementsが配列でないgroupは1件の読み飛ばし（実際のDrawElementReader）', async (t) => {
        silenceWarn(t);
        const { DrawElementReader } = await import('../../../js/common/io/DrawElementReader.js');
        const result = DocumentSerializer.deserializeShapeElements(
            [{ kind: 'group', opacity: 50 }],
            (e) => DrawElementReader.toShapeData(e), null, null,
            (e) => DrawElementReader.toGroupLayer(e)
        );
        assert.equal(result.ok, true);
        assert.equal(result.items.length, 0);
        assert.equal(result.skipped.length, 1);
    });

    it('第5引数を省くと今の読み方（groupはtoShapeDataで読めず読み飛ばし）', (t) => {
        silenceWarn(t);
        const result = DocumentSerializer.deserializeShapeElements([{ group: [], opacity: 50, data: undefined }], toShapeData, toCompound, toOpacity);
        assert.equal(result.ok, true);
        assert.equal(result.items.length, 0);
        assert.equal(result.skipped.length, 1);
    });
});
