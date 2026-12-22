/**
 * 責務: 作業データ（版6のまま）の塗りのグラデーション`fillGradient`の往復・キー順・キーが無いデータの単色・受理しない値の読み飛ばしを検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DocumentSerializer } from '../../../js/common/io/DocumentSerializer.js';
import { Rect } from '../../../js/common/shapes/Rect.js';
import { Ellipse } from '../../../js/common/shapes/Ellipse.js';
import { Path } from '../../../js/common/shapes/Path.js';

/**
 * グラデーションの値を作る（毎回新しいオブジェクト）。
 * @param {'linear'|'radial'} type - 種類
 * @returns {object} グラデーションの値
 */
function makeGradient(type) {
    return {
        type,
        stops: [{ offset: 0, color: '#ff0000' }, { offset: 1, color: '#ff000000' }],
        origin: { x: 1, y: 2 },
        unitX: { x: 11, y: 2 },
        unitY: { x: 1, y: 12 },
    };
}

/**
 * グラデーションを持つ図形（四角・円・閉じたパス）を作る。
 * @param {'linear'|'radial'} type - 種類
 * @param {string|null} fillColor - 塗りの色（`null`＝塗りOFF）
 * @returns {object[]} 図形の配列
 */
function makeShapes(type, fillColor) {
    const square = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }];
    return [
        new Rect(0, 0, 10, 10, '#000000', 2, fillColor, undefined, {}, makeGradient(type)),
        new Ellipse(0, 0, 10, 10, 'circle', '#000000', 2, fillColor, undefined, {}, makeGradient(type)),
        new Path(square, true, '#000000', 2, fillColor, undefined, undefined, {}, makeGradient(type)),
    ];
}

/**
 * console.warn を、そのテストの終了時に自動で元へ戻るモックへ置き換えて抑止する。
 * @param {import('node:test').TestContext} t - テストコンテキスト
 * @returns {void}
 */
function silenceWarn(t) {
    t.mock.method(console, 'warn', () => {});
}

describe('作業データのfillGradientの往復', () => {
    for (const [label, type, fillColor] of [
        ['線形', 'linear', '#00ff00'],
        ['円形', 'radial', '#00ff00'],
        ['塗りOFFの線形', 'linear', null],
        ['塗りOFFの円形', 'radial', null],
    ]) {
        it(`${label}の四角・円・閉じたパスが同じ値で往復する`, () => {
            const shapes = makeShapes(type, fillColor);
            const result = DocumentSerializer.deserializeFromString(DocumentSerializer.serializeToString(shapes));
            assert.deepStrictEqual(result.skipped, []);
            assert.equal(result.shapes.length, 3);
            result.shapes.forEach((shape) => {
                assert.deepStrictEqual(shape.fillGradient, makeGradient(type));
                assert.equal(shape.fillColor, fillColor);
            });
        });

        it(`${label}の図形の要素のキー順は fillColor, fillGradient, name, visible, locked`, () => {
            const data = DocumentSerializer.serialize(makeShapes(type, fillColor));
            data.shapes.forEach((element) => {
                const keys = Object.keys(element);
                const at = keys.indexOf('fillColor');
                assert.deepStrictEqual(keys.slice(at, at + 5), ['fillColor', 'fillGradient', 'name', 'visible', 'locked']);
                assert.deepStrictEqual(Object.keys(element.fillGradient), ['type', 'stops', 'origin', 'unitX', 'unitY']);
            });
        });
    }

    it('単色の図形の要素にfillGradientのキーを書かない', () => {
        const data = DocumentSerializer.serialize([new Rect(0, 0, 10, 10, '#000000', 2, '#ffffff')]);
        assert.equal(Object.hasOwn(data.shapes[0], 'fillGradient'), false);
    });
});

describe('fillGradientのキーが無い作業データ', () => {
    const square = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }];

    for (const version of [5, 6]) {
        it(`版${version}の作業データは単色（fillGradient === null）で開く`, () => {
            const shapes = [
                { type: 'rect', id: 'r', points: square.map((p) => ({ ...p })), strokeColor: '#333333', strokeWidth: 5, fillColor: '#ffffff' },
                {
                    type: 'path', id: 'p', points: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }], closed: true,
                    segments: [{ kind: 'line' }, { kind: 'line' }, { kind: 'line' }], strokeColor: '#666666', strokeWidth: 1, fillColor: null,
                },
            ];
            const result = DocumentSerializer.deserialize({ format: 'oz-vector-editor', version, shapes });
            assert.deepStrictEqual(result.skipped, []);
            assert.equal(result.shapes.length, 2);
            result.shapes.forEach((shape) => assert.equal(shape.fillGradient, null));
        });
    }

    it('fillGradientが null の版6の図形は単色で開く', () => {
        const element = { type: 'rect', id: 'r', points: square.map((p) => ({ ...p })), strokeColor: '#333333', strokeWidth: 5, fillColor: '#ffffff', fillGradient: null };
        const result = DocumentSerializer.deserialize({ format: 'oz-vector-editor', version: 6, shapes: [element] });
        assert.deepStrictEqual(result.skipped, []);
        assert.equal(result.shapes[0].fillGradient, null);
    });
});

describe('受理しないfillGradientの図形', () => {
    it('その図形だけがskippedに入り、ほかの図形は読める', (t) => {
        silenceWarn(t);
        const good = DocumentSerializer.serialize(makeShapes('linear', '#00ff00')).shapes;
        const bad = structuredClone(good[0]);
        bad.fillGradient.type = 'conic';
        const shapes = [good[0], bad, good[1]];
        const result = DocumentSerializer.deserialize({ format: 'oz-vector-editor', version: 6, shapes });
        assert.equal(result.shapes.length, 2);
        assert.deepStrictEqual(result.skipped.map(({ index, type }) => ({ index, type })), [{ index: 1, type: 'rect' }]);
        result.shapes.forEach((shape) => assert.deepStrictEqual(shape.fillGradient, makeGradient('linear')));
    });

    it('文字列などオブジェクトでない値もskippedに入る', (t) => {
        silenceWarn(t);
        const good = DocumentSerializer.serialize(makeShapes('linear', '#00ff00')).shapes;
        const bad = { ...structuredClone(good[0]), fillGradient: 'linear' };
        const result = DocumentSerializer.deserialize({ format: 'oz-vector-editor', version: 6, shapes: [bad, good[1]] });
        assert.equal(result.shapes.length, 1);
        assert.equal(result.skipped.length, 1);
        assert.equal(result.skipped[0].index, 0);
    });
});
