/**
 * 責務: SpriteSerializer.serializeの戻り値の`source`（復元用の作業データ）が、キーの順・DocumentSerializer.serializeとの一致・隠した図形や名前などの保持・引数の非破壊・読み込みでの復元を満たすことを検証する。
 * 実物の図形・アイテムと公開APIのみを使う。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { SpriteSerializer } from '../../../js/common/io/SpriteSerializer.js';
import { DocumentSerializer } from '../../../js/common/io/DocumentSerializer.js';
import { CodeExporter } from '../../../js/common/io/CodeExporter.js';
import { FileContentReader } from '../../../js/common/io/FileContentReader.js';
import { Line } from '../../../js/common/shapes/Line.js';
import { Rect } from '../../../js/common/shapes/Rect.js';
import { Ellipse } from '../../../js/common/shapes/Ellipse.js';
import { Path } from '../../../js/common/shapes/Path.js';

/**
 * 図形のアイテムを作る。
 * @param {object} shape - 図形
 * @param {object} [attrs] - name・visible・lockedなど
 * @returns {object} 図形のアイテム
 */
function s(shape, attrs = {}) {
    return { kind: 'shape', shape, ...attrs };
}

/**
 * フォルダのアイテムを作る。
 * @param {string} id - フォルダのid
 * @param {Array<object>} children - 中身
 * @param {object} [attrs] - name・visible・locked・collapsed・compoundなど
 * @returns {object} フォルダのアイテム
 */
function g(id, children, attrs = {}) {
    return { kind: 'group', id, children, ...attrs };
}

/**
 * 図形に固定のidを付けて返す（作業データの比較を安定させる）。
 * @param {object} shape - 図形
 * @param {string} id - 付けるid
 * @returns {object} 同じ図形
 */
function withId(shape, id) {
    shape.id = id;
    return shape;
}

/**
 * 元の絵（入れ子・閉じたフォルダ・複合パス・隠した図形とフォルダ・ロック・名前・各種の図形）を作る。
 * @returns {object[]} アイテムの入れ子
 */
function makeItems() {
    return [
        g('outer', [
            s(withId(new Line(0, 0, 50, 0, '#aa0001', 3, null), 'l1'), { name: '線A', visible: true, locked: false }),
            g('inner', [
                s(withId(new Rect(0, 10, 40, 50, '#00aa02', 2, '#ffee00'), 'r1'), { name: '矩形B', visible: true, locked: true })
            ], { name: '中のフォルダ', visible: true, locked: true, collapsed: true })
        ], { name: '外のフォルダ', visible: true, locked: false }),
        g('comp', [
            s(withId(new Rect(100, 0, 140, 40, '#111111', 2, '#222222'), 'c1'), { name: '複合1', visible: true, locked: false }),
            s(withId(new Rect(110, 10, 130, 30, '#111111', 2, '#222222'), 'c2'), { name: '複合2', visible: true, locked: false })
        ], { name: '複合パス', visible: true, locked: false, compound: true }),
        s(withId(new Rect(200, 0, 240, 40, '#bb0003', 2, null), 'hidden'), { name: 'かくれ', visible: false, locked: false }),
        g('hiddenGroup', [
            s(withId(new Line(0, 100, 10, 110, '#cc0004', 2, null), 'hl'), { name: 'かくれ線', visible: true, locked: false })
        ], { name: 'かくれフォルダ', visible: false, locked: false }),
        s(withId(new Ellipse(100, 100, 160, 140, 'circle', '#0000cc', 2, '#ccddee'), 'e1'), { name: '丸', visible: true, locked: true }),
        s(withId(new Ellipse(100, 200, 160, 240, 'arc', '#0000dd', 2, null), 'e2'), { name: '弧', visible: true, locked: false }),
        s(withId(
            new Path([{ x: 300, y: 0 }, { x: 340, y: 0 }, { x: 320, y: 30 }], true, '#123456', 2, '#abcdef'), 'p1'
        ), { name: '三角', visible: true, locked: false }),
        s(withId(
            new Path([{ x: 400, y: 0 }, { x: 430, y: 20 }, { x: 460, y: 0 }, { x: 490, y: 20 }], false, '#654321', 2, null, [
                { kind: 'bezier', control1: { x: 410, y: 6.666666666666667 }, control2: { x: 420, y: 13.333333333333332 } },
                { kind: 'bezier', control1: { x: 440, y: 13.333333333333332 }, control2: { x: 450, y: 0 } },
                { kind: 'bezier', control1: { x: 470, y: 0 }, control2: { x: 480, y: 13.333333333333332 } }
            ]), 'p2'
        ), { name: '折れ線', visible: true, locked: false })
    ];
}

/**
 * 入れ子のアイテムから、図形の`toJSON()`の並びを深さ優先で集める（引数の非破壊の確認用）。
 * @param {object[]} items - アイテムの入れ子
 * @returns {object[]} 図形の`toJSON()`の並び
 */
function shapeJsons(items) {
    return items.flatMap((item) => (item.kind === 'group' ? shapeJsons(item.children) : [item.shape.toJSON()]));
}

describe('SpriteSerializer.serialize の source', () => {
    it('キーは format・formatVersion・bounds・elements・source の順', () => {
        const data = SpriteSerializer.serialize(makeItems());
        assert.deepStrictEqual(Object.keys(data), ['format', 'formatVersion', 'bounds', 'elements', 'source']);
    });

    it('source は DocumentSerializer.serialize(items) と等しく、隠した図形・名前・ロック・入れ子・閉じたフォルダ・複合パス・矩形・曲がり方を持つ区間を持つ', () => {
        const items = makeItems();
        const data = SpriteSerializer.serialize(items);
        assert.deepStrictEqual(data.source, DocumentSerializer.serialize(items));
        assert.equal(data.source.format, 'oz-vector-editor');
        assert.equal(data.source.version, 9);
        const text = JSON.stringify(data.source);
        assert.equal(text.includes('"visible":false'), true);
        for (const word of ['線A', '矩形B', '中のフォルダ', 'かくれ', 'かくれフォルダ', '複合パス', '丸', '弧', '三角', '折れ線']) {
            assert.equal(text.includes(word), true, word);
        }
        assert.equal(text.includes('"locked":true'), true);
        assert.equal(text.includes('"collapsed":true'), true);
        assert.equal(text.includes('"compound":true'), true);
        assert.equal(text.includes('"type":"rect"'), true);
        assert.equal(text.includes('"bezier"'), true);
        assert.equal(text.includes('"corners"'), false);
        const [outer, comp, hidden, hiddenGroup] = data.source.shapes;
        assert.equal(outer.children.length, 2);
        assert.equal(outer.children[1].collapsed, true);
        assert.equal(comp.compound, true);
        assert.equal(hidden.visible, false);
        assert.equal(hiddenGroup.visible, false);
    });

    it('すべて隠れたときは elements が空・bounds が null で、source に隠した図形が visible:false のまま入る', () => {
        const items = [
            s(withId(new Rect(0, 0, 10, 10, '#112233', 2, null), 'a'), { name: 'A', visible: false }),
            g('f', [s(withId(new Line(0, 0, 5, 5, '#445566', 2, null), 'b'), { name: 'B', visible: true })], { name: 'F', visible: false })
        ];
        const data = SpriteSerializer.serialize(items);
        assert.deepStrictEqual(data.elements, []);
        assert.equal(data.bounds, null);
        assert.deepStrictEqual(data.source, DocumentSerializer.serialize(items));
        assert.equal(data.source.shapes[0].visible, false);
        assert.equal(data.source.shapes[1].visible, false);
        assert.equal(data.source.shapes[1].children.length, 1);
    });

    it('図形0個の source は shapes が空の作業データ', () => {
        const data = SpriteSerializer.serialize([]);
        assert.deepStrictEqual(data.source, { format: 'oz-vector-editor', version: 9, shapes: [] });
    });

    it('素の図形の配列では source が DocumentSerializer.serialize(shapes) と等しい（自動の名前）', () => {
        const shapes = [
            withId(new Line(0, 0, 10, 10, '#112233', 2, null), 'x1'),
            withId(new Rect(20, 20, 30, 30, '#445566', 2, '#778899'), 'x2')
        ];
        const data = SpriteSerializer.serialize(shapes);
        assert.deepStrictEqual(data.source, DocumentSerializer.serialize(shapes));
        assert.equal(data.source.shapes.length, 2);
        for (const entry of data.source.shapes) {
            assert.equal(typeof entry.name, 'string');
            assert.notEqual(entry.name, '');
        }
    });

    it('引数を書き換えず、戻り値の source を書き換えても図形・アイテムは変わらず、2回の source は別のオブジェクト', () => {
        const items = makeItems();
        const itemsBefore = JSON.stringify(items);
        const shapesBefore = JSON.stringify(shapeJsons(items));
        const first = SpriteSerializer.serialize(items);
        assert.equal(JSON.stringify(items), itemsBefore);
        const copy = JSON.stringify(first.source);
        first.source.shapes[0].name = '書き換え';
        first.source.shapes[0].children.length = 0;
        first.source.shapes.push({ type: 'dummy' });
        first.source.version = 99;
        assert.equal(JSON.stringify(items), itemsBefore);
        assert.equal(JSON.stringify(shapeJsons(items)), shapesBefore);
        const second = SpriteSerializer.serialize(items);
        assert.equal(JSON.stringify(second.source), copy);
        assert.notEqual(second.source, first.source);
        assert.notEqual(second.source.shapes, first.source.shapes);
    });

    for (const [title, newline] of [['LF', '\n'], ['CRLF', '\r\n']]) {
        it(`書き出したJSのテキスト（${title}）を読むと ok・読み飛ばし0件で、作業データが source と等しい`, () => {
            const data = SpriteSerializer.serialize(makeItems());
            const text = CodeExporter.toModuleText(data).replace(/\r?\n/g, newline);
            const result = FileContentReader.deserializeFromText(text);
            assert.equal(result.ok, true);
            assert.equal(result.skipped.length, 0);
            assert.deepStrictEqual(DocumentSerializer.serialize(result.items), data.source);
        });
    }
});
