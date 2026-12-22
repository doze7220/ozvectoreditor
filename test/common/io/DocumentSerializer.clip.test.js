/**
 * 責務: DocumentSerializerの切り抜き（フォルダのclip）の書き出し・読み込み・往復と、版6から版7への移行での除去を、公開APIのみを通して検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DocumentSerializer } from '../../../js/common/io/DocumentSerializer.js';
import { Rect } from '../../../js/common/shapes/Rect.js';

/**
 * idを付けた矩形のアイテムを作る。
 * @param {string} id - 図形のid
 * @returns {object} 図形のアイテム
 */
function shapeItem(id) {
    const shape = new Rect(0, 0, 10, 10);
    shape.id = id;
    return { kind: 'shape', shape, name: id, visible: true, locked: false };
}

/**
 * フォルダのアイテムを作る。
 * @param {string} id - フォルダのid
 * @param {Array<object>} children - 中身
 * @param {object} [extra] - 追加のキー（compound・clipなど）
 * @returns {object} フォルダのアイテム
 */
function groupItem(id, children, extra = {}) {
    return { kind: 'group', id, name: id, visible: true, locked: false, ...extra, children };
}

/**
 * 作業データを作る。
 * @param {number} version - 版
 * @param {Array<object>} shapes - 要素
 * @returns {object} 作業データ
 */
function doc(version, shapes) {
    return { format: 'oz-vector-editor', version, shapes };
}

/**
 * フォルダの要素を作る。
 * @param {string} id - id
 * @param {Array<object>} children - 子
 * @param {object} [extra] - 追加のキー
 * @returns {object} フォルダの要素
 */
function groupElement(id, children, extra = {}) {
    return { type: 'group', id, name: id, visible: true, locked: false, ...extra, children };
}

/**
 * 図形の要素を作る。
 * @param {string} id - 図形のid
 * @returns {object} 図形の要素
 */
function rectElement(id) {
    const shape = new Rect(0, 0, 10, 10);
    shape.id = id;
    return { ...shape.toJSON(), name: id, visible: true, locked: false };
}

describe('DocumentSerializer 版7: 切り抜きの書き出し・読み込み', () => {
    it('切り抜きのフォルダだけがclip: trueを持ち、キー順はcollapsedの後・childrenの前', () => {
        const data = DocumentSerializer.serialize([
            groupItem('G1', [shapeItem('a'), shapeItem('b')], { clip: true }),
            groupItem('G2', [shapeItem('c')], { clip: true, collapsed: true }),
            groupItem('G3', [shapeItem('d')]),
            groupItem('G4', [shapeItem('e')], { compound: true }),
        ]);
        assert.deepStrictEqual(Object.keys(data.shapes[0]), ['type', 'id', 'name', 'visible', 'locked', 'clip', 'children']);
        assert.deepStrictEqual(Object.keys(data.shapes[1]), ['type', 'id', 'name', 'visible', 'locked', 'collapsed', 'clip', 'children']);
        assert.equal(Object.hasOwn(data.shapes[2], 'clip'), false);
        assert.equal(Object.hasOwn(data.shapes[3], 'clip'), false);
        assert.equal(Object.hasOwn(data.shapes[0].children[0], 'clip'), false);
    });

    it('往復で切り抜きが戻る（入れ子の中も）', () => {
        const data = DocumentSerializer.serialize([
            groupItem('Outer', [
                shapeItem('a'),
                groupItem('Inner', [shapeItem('b'), shapeItem('c')], { clip: true }),
            ], { clip: true }),
        ]);
        const result = DocumentSerializer.deserialize(JSON.parse(JSON.stringify(data)));
        assert.equal(result.ok, true);
        assert.equal(result.items[0].clip, true);
        assert.equal(result.items[0].children[1].clip, true);
        assert.equal(Object.hasOwn(result.items[0], 'compound'), false);
        assert.deepStrictEqual(DocumentSerializer.serialize(result.items), data);
    });

    it('版7でclipがtrue以外の値ならふつうのフォルダに補い、読み飛ばさない', () => {
        const result = DocumentSerializer.deserialize(doc(7, [
            groupElement('G1', [rectElement('a')], { clip: 'yes' }),
            groupElement('G2', [rectElement('b')], { clip: false }),
        ]));
        assert.equal(result.ok, true);
        assert.equal(result.items.length, 2);
        assert.equal(result.skipped.length, 0);
        assert.equal(Object.hasOwn(result.items[0], 'clip'), false);
        assert.equal(Object.hasOwn(result.items[1], 'clip'), false);
    });

    it('版7でcompoundとclipが両方trueならどちらも消えてふつうのフォルダになる（読み飛ばさない）', () => {
        const result = DocumentSerializer.deserialize(doc(7, [
            groupElement('G1', [rectElement('a')], { compound: true, clip: true }),
        ]));
        assert.equal(result.ok, true);
        assert.equal(result.items.length, 1);
        assert.equal(result.skipped.length, 0);
        assert.equal(Object.hasOwn(result.items[0], 'clip'), false);
        assert.equal(Object.hasOwn(result.items[0], 'compound'), false);
    });
});

describe('DocumentSerializer 版6から版7への移行: clipの除去', () => {
    it('版6のフォルダのclip: trueは除かれ、ふつうで開く（入れ子の中も。入力を書き換えない）', () => {
        const input = doc(6, [
            groupElement('G1', [
                rectElement('a'),
                groupElement('G2', [rectElement('b')], { clip: true }),
            ], { clip: true }),
        ]);
        const snapshot = JSON.parse(JSON.stringify(input));
        const result = DocumentSerializer.deserialize(input);
        assert.equal(result.ok, true);
        assert.equal(Object.hasOwn(result.items[0], 'clip'), false);
        assert.equal(Object.hasOwn(result.items[0].children[1], 'clip'), false);
        assert.deepStrictEqual(input, snapshot);
    });

    it('childrenが配列でないフォルダもclipを除いたうえで読み飛ばされる（例外にならない）', () => {
        const result = DocumentSerializer.deserialize(doc(6, [
            { type: 'group', id: 'G1', name: 'G1', visible: true, locked: false, clip: true, children: 'x' },
            rectElement('a'),
        ]));
        assert.equal(result.ok, true);
        assert.equal(result.skipped.length, 1);
        assert.equal(result.items.length, 1);
    });

    it('版4以前から変換を通っても、clipが残らない', () => {
        const result = DocumentSerializer.deserialize(doc(4, [
            groupElement('G1', [rectElement('a')], { clip: true }),
        ]));
        assert.equal(result.ok, true);
        assert.equal(Object.hasOwn(result.items[0], 'clip'), false);
    });
});
