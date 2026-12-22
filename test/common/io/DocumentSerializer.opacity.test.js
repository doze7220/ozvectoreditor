/**
 * 責務: DocumentSerializerの版7（図形の要素の不透明度`opacity`の読み書き・版6→7の変換・`deserializeShapeElements`の第4引数）を、公開APIのみを通して検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DocumentSerializer } from '../../../js/common/io/DocumentSerializer.js';
import { Line } from '../../../js/common/shapes/Line.js';

/**
 * console.warn を、そのテストの終了時に自動で元へ戻るモックへ置き換えて抑止する。
 * @param {import('node:test').TestContext} t - テストコンテキスト
 * @returns {object} console.warn のモック
 */
function silenceWarn(t) {
    return t.mock.method(console, 'warn', () => {});
}

/**
 * 線の図形のアイテムを作る。
 * @param {string} id - 図形のid
 * @param {number} [opacity] - 不透明度（省くとキーなし）
 * @returns {object} 図形のアイテム
 */
function lineItem(id, opacity) {
    const shape = new Line(0, 0, 10, 10);
    shape.id = id;
    const item = { kind: 'shape', shape, name: id, visible: true, locked: false };
    if (opacity !== undefined) item.opacity = opacity;
    return item;
}

/**
 * 線の図形の要素（作業データ）を作る。
 * @param {string} id - 図形のid
 * @param {object} [extra] - 足すキー
 * @returns {object} 図形の要素
 */
function lineElement(id, extra = {}) {
    return {
        type: 'line', id, points: [{ x: 0, y: 0 }, { x: 10, y: 10 }], strokeColor: '#112233', strokeWidth: 2,
        name: id, visible: true, locked: false, ...extra,
    };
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

describe('DocumentSerializer: 不透明度の往復（版7）', () => {
    it('0・50・99が戻り、100はキーを書かない（locked の直後に書く）', (t) => {
        silenceWarn(t);
        const data = DocumentSerializer.serialize([lineItem('a', 0), lineItem('b', 50), lineItem('c', 99), lineItem('d', 100), lineItem('e')]);
        assert.equal(data.version, 9);
        assert.deepEqual(data.shapes.map((s) => s.opacity), [0, 50, 99, undefined, undefined]);
        assert.equal(Object.keys(data.shapes[1]).at(-1), 'opacity');
        const keys = Object.keys(data.shapes[1]);
        assert.equal(keys[keys.indexOf('locked') + 1], 'opacity');
        assert.equal(Object.hasOwn(data.shapes[3], 'opacity'), false);
        assert.equal(Object.hasOwn(data.shapes[4], 'opacity'), false);
        const result = DocumentSerializer.deserialize(JSON.parse(JSON.stringify(data)));
        assert.equal(result.ok, true);
        assert.deepEqual(result.items.map((i) => i.opacity), [0, 50, 99, undefined, undefined]);
    });

    it('フォルダの opacity は locked の直後（collapsed・compound の前）に書き、100・キーなしは書かない', (t) => {
        silenceWarn(t);
        const group = (id, extra) => ({ kind: 'group', id, name: id, visible: true, locked: false, children: [lineItem(`${id}-a`)], ...extra });
        const data = DocumentSerializer.serialize([
            group('g50', { opacity: 50 }),
            group('gfull', { opacity: 100 }),
            group('gnone', {}),
            group('gall', { opacity: 0, collapsed: true, compound: true }),
        ]);
        assert.deepEqual(Object.keys(data.shapes[0]), ['type', 'id', 'name', 'visible', 'locked', 'opacity', 'children']);
        assert.equal(Object.hasOwn(data.shapes[1], 'opacity'), false);
        assert.equal(Object.hasOwn(data.shapes[2], 'opacity'), false);
        assert.deepEqual(Object.keys(data.shapes[3]), ['type', 'id', 'name', 'visible', 'locked', 'opacity', 'collapsed', 'compound', 'children']);
        assert.equal(data.shapes[3].opacity, 0);
    });

    it('フォルダの opacity は往復で戻る（入れ子の中も）', (t) => {
        silenceWarn(t);
        const inner = { kind: 'group', id: 'in', name: 'in', visible: true, locked: false, opacity: 25, children: [lineItem('a', 30)] };
        const outer = { kind: 'group', id: 'out', name: 'out', visible: true, locked: false, opacity: 40, children: [inner] };
        const data = JSON.parse(JSON.stringify(DocumentSerializer.serialize([outer])));
        const read = DocumentSerializer.deserialize(data);
        assert.equal(read.ok, true);
        assert.equal(read.skipped.length, 0);
        assert.equal(read.items[0].opacity, 40);
        assert.equal(read.items[0].children[0].opacity, 25);
        assert.equal(read.items[0].children[0].children[0].opacity, 30);
    });

    it('フォルダの受理しない opacity は読み飛ばさず100%に補う', (t) => {
        silenceWarn(t);
        for (const bad of [101, '50', 50.5, -1, null, 100]) {
            const read = DocumentSerializer.deserialize(doc(7, [{ type: 'group', id: 'g', name: 'G', visible: true, locked: false, opacity: bad, children: [lineElement('a')] }]));
            assert.equal(read.ok, true);
            assert.deepEqual(read.skipped, []);
            assert.equal(read.items.length, 1);
            assert.equal(Object.hasOwn(read.items[0], 'opacity'), false, String(bad));
            assert.equal(read.items[0].children.length, 1);
        }
    });

    it('版7の受理しない値は読み飛ばさず100%に補う', (t) => {
        silenceWarn(t);
        for (const bad of [101, -1, 50.5, '50', null, 100]) {
            const result = DocumentSerializer.deserialize(doc(7, [lineElement('a', { opacity: bad })]));
            assert.equal(result.ok, true);
            assert.equal(result.skipped.length, 0);
            assert.equal(result.items.length, 1);
            assert.equal(Object.hasOwn(result.items[0], 'opacity'), false, String(bad));
        }
    });
});

describe('DocumentSerializer: 版6以前の opacity は取り除いて100%で読む', () => {
    it('版1（フォルダなし）の図形の opacity キーを無視する', (t) => {
        silenceWarn(t);
        const result = DocumentSerializer.deserialize(doc(1, [lineElement('a', { opacity: 30 })]));
        assert.equal(result.ok, true);
        assert.equal(Object.hasOwn(result.items[0], 'opacity'), false);
    });

    for (const version of [5, 6]) {
        it(`版${version}の図形・フォルダの opacity キーを無視する（入れ子の中も）`, (t) => {
            silenceWarn(t);
            const input = doc(version, [
                lineElement('a', { opacity: 30 }),
                { type: 'group', id: 'g', name: 'G', visible: true, locked: false, opacity: 20, children: [lineElement('b', { opacity: 10 })] },
            ]);
            const before = JSON.stringify(input);
            const result = DocumentSerializer.deserialize(input);
            assert.equal(result.ok, true);
            assert.equal(JSON.stringify(input), before);
            assert.equal(Object.hasOwn(result.items[0], 'opacity'), false);
            assert.equal(Object.hasOwn(result.items[1], 'opacity'), false);
            assert.equal(Object.hasOwn(result.items[1].children[0], 'opacity'), false);
        });
    }
});

describe('DocumentSerializer.deserializeShapeElements: 第4引数 toOpacity', () => {
    const toShapeData = (element) => ({ type: 'line', points: element.points, strokeColor: '#000000', strokeWidth: 1 });
    const elements = [{ points: [{ x: 0, y: 0 }, { x: 5, y: 5 }], o: 40 }, { points: [{ x: 0, y: 0 }, { x: 6, y: 6 }], o: 100 }];

    it('行に値が入る・省けば100%', (t) => {
        silenceWarn(t);
        const withOpacity = DocumentSerializer.deserializeShapeElements(elements, toShapeData, null, (e) => e.o);
        assert.deepEqual(withOpacity.items.map((i) => i.opacity), [40, undefined]);
        const without = DocumentSerializer.deserializeShapeElements(elements, toShapeData);
        assert.deepEqual(without.items.map((i) => i.opacity), [undefined, undefined]);
    });

    it('複合パスにまとめた要素には使わない・投げた例外は図形単位の読み飛ばし', (t) => {
        silenceWarn(t);
        const toCompound = (e) => (e.o === 40 ? [toShapeData(e)] : null);
        const calls = [];
        const result = DocumentSerializer.deserializeShapeElements(elements, toShapeData, toCompound, (e) => { calls.push(e.o); return 70; });
        assert.deepEqual(calls, [100]);
        assert.equal(Object.hasOwn(result.items[0], 'opacity'), false);
        assert.equal(result.items[1].opacity, 70);
        const thrown = DocumentSerializer.deserializeShapeElements(elements, toShapeData, null, (e) => { if (e.o === 40) throw new Error('x'); return 100; });
        assert.equal(thrown.ok, true);
        assert.equal(thrown.skipped.length, 1);
        assert.equal(thrown.items.length, 1);
    });
});
