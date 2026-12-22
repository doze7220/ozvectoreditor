/**
 * 責務: DocumentSerializerの版1→版2（全図形をfillColor: nullにする）・版2→版3（円・弧の5つの点を今の約束の位置へそろえる）・
 * 版5→版6（図形の要素から`strokePosition`を除く）・版7→版8（`'smooth'`の区間と曲線の図形を、ヒゲの曲線`'bezier'`にする）のマイグレーションの契約を、公開APIのみを通して検証する。
 * 版3→版4はDocumentSerializer.items.test.js、版4→版5はDocumentSerializer.compound.test.jsで確かめている。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DocumentSerializer } from '../../../js/common/io/DocumentSerializer.js';
import { Ellipse } from '../../../js/common/shapes/Ellipse.js';

/**
 * console.warn を、そのテストの終了時に自動で元へ戻るモックへ置き換えて抑止する。
 * @param {import('node:test').TestContext} t - テストコンテキスト
 * @returns {object} console.warn のモック（呼び出し回数の確認に使う）
 */
function silenceWarn(t) {
    return t.mock.method(console, 'warn', () => {});
}

/**
 * 版1の図形データ（fillColorを持たない。5種＋開いた／閉じたパス）を毎回新しく作る。
 * @returns {object[]} 版1の図形データの配列
 */
function makeVersion1Shapes() {
    const two = [{ x: 0, y: 0 }, { x: 10, y: 10 }];
    const five = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 0, y: -10 }, { x: 10, y: 0 }, { x: 10, y: 0 }];
    return [
        { type: 'line', id: 'l', points: two.map((p) => ({ ...p })), strokeColor: '#111111', strokeWidth: 3 },
        { type: 'curve', id: 'c', points: [{ x: 0, y: 0 }, { x: 5, y: 9 }, { x: 10, y: 0 }], strokeColor: '#222222', strokeWidth: 4 },
        { type: 'rect', id: 'r', points: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }], strokeColor: '#333333', strokeWidth: 5 },
        { type: 'circle', id: 'ci', points: five.map((p) => ({ ...p })), strokeColor: '#444444', strokeWidth: 6 },
        { type: 'arc', id: 'a', points: five.map((p) => ({ ...p })), strokeColor: '#555555', strokeWidth: 7 },
        {
            type: 'path', id: 'po', points: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }], closed: false,
            segments: [{ kind: 'line' }, { kind: 'line' }], strokeColor: '#666666', strokeWidth: 1,
        },
        {
            type: 'path', id: 'pc', points: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }], closed: true,
            segments: [{ kind: 'line' }, { kind: 'line' }, { kind: 'line' }], strokeColor: '#777777', strokeWidth: 2,
        },
    ];
}

/**
 * 版1の作業データを作る。
 * @param {*} shapes - shapesに入れる値
 * @returns {object} 版1の作業データ
 */
function makeVersion1Doc(shapes) {
    return { format: 'oz-vector-editor', version: 1, shapes };
}

/**
 * 版1の図形データの版2→3・版7→8の変換後の期待値を作る。弧の`points[3]`だけが約束の位置の左端(−10, 0)になる（版2→3）。
 * `makeVersion1Shapes`の曲線の図形（(0,0)・(5,9)・(10,0)）は、頂点2つ・`'bezier'`1つの開いたパスになる（版7→8。引っ張る点は2/3の式の値を数で書く）。
 * ほかは入力と同じ。
 * @param {object} item - 版1の図形データ
 * @returns {object} 期待する図形データ（新しいオブジェクト）
 */
function expectedAfterVersion3(item) {
    if (item.type === 'curve') {
        const { points, ...rest } = item;
        return {
            ...rest,
            type: 'path',
            points: [{ x: 0, y: 0 }, { x: 10, y: 0 }],
            closed: false,
            segments: [{ kind: 'bezier', control1: { x: 3.3333333333333335, y: 6 }, control2: { x: 6.666666666666666, y: 6 } }],
        };
    }
    if (item.type !== 'arc') return item;
    const points = item.points.map((p) => ({ ...p }));
    points[3] = { x: -10, y: 0 };
    return { ...item, points };
}

describe('DocumentSerializer: 版1→版2のマイグレーション', () => {
    it('オブジェクト層で全図形がfillColor: nullで読め、他の項目は元のとおり（弧の開始角の制御点は版2→3の変換で約束の位置へそろう）', (t) => {
        silenceWarn(t);
        const data = makeVersion1Shapes();
        const result = DocumentSerializer.deserialize(makeVersion1Doc(data));
        assert.equal(result.ok, true);
        assert.equal(result.shapes.length, data.length);
        assert.deepEqual(result.skipped, []);
        result.shapes.forEach((shape, i) => {
            const json = shape.toJSON();
            assert.equal(json.fillColor, null);
            const { fillColor, ...rest } = json;
            assert.deepEqual(rest, expectedAfterVersion3(data[i]));
        });
    });

    it('文字列層でも全図形がfillColor: nullで読め、他の項目は元のとおり（弧の開始角の制御点は版2→3の変換で約束の位置へそろう）', (t) => {
        silenceWarn(t);
        const data = makeVersion1Shapes();
        const result = DocumentSerializer.deserializeFromString(JSON.stringify(makeVersion1Doc(data)));
        assert.equal(result.ok, true);
        assert.equal(result.shapes.length, data.length);
        result.shapes.forEach((shape, i) => {
            const json = shape.toJSON();
            assert.equal(json.fillColor, null);
            const { fillColor, ...rest } = json;
            assert.deepEqual(rest, expectedAfterVersion3(data[i]));
        });
    });

    it('版1の要素がfillColor（文字列）を持っていてもnullになる', (t) => {
        silenceWarn(t);
        const data = makeVersion1Shapes().map((item) => ({ ...item, fillColor: '#ff0000' }));
        const result = DocumentSerializer.deserialize(makeVersion1Doc(data));
        assert.equal(result.ok, true);
        assert.equal(result.shapes.length, data.length);
        result.shapes.forEach((shape) => {
            assert.equal(shape.toJSON().fillColor, null);
        });
    });

    it('版1でstrokeWidthの無い図形は2pxで読める', (t) => {
        silenceWarn(t);
        const data = makeVersion1Shapes().map((item) => {
            const { strokeWidth, ...rest } = item;
            return rest;
        });
        const result = DocumentSerializer.deserialize(makeVersion1Doc(data));
        assert.equal(result.ok, true);
        assert.equal(result.shapes.length, data.length);
        result.shapes.forEach((shape) => {
            assert.equal(shape.toJSON().strokeWidth, 2);
        });
    });

    it('版1のshapesのプレーンオブジェクトでない要素はスキップされ、残りが読める', (t) => {
        const warn = silenceWarn(t);
        const valid = makeVersion1Shapes();
        const shapes = [null, valid[0], 42, valid[1], [1, 2], 'text', valid[2]];
        const result = DocumentSerializer.deserialize(makeVersion1Doc(shapes));
        assert.equal(result.ok, true);
        assert.equal(result.shapes.length, 3);
        assert.deepEqual(result.shapes.map((s) => s.type), ['line', 'path', 'rect']);
        assert.deepEqual(result.skipped.map((s) => ({ index: s.index, type: s.type })), [
            { index: 0, type: null },
            { index: 2, type: null },
            { index: 4, type: null },
            { index: 5, type: null },
        ]);
        assert.equal(warn.mock.calls.length, 4);
    });

    it('版1でshapesが配列でない場合は全体失敗（警告1回）', (t) => {
        const warn = silenceWarn(t);
        const result = DocumentSerializer.deserialize(makeVersion1Doc({ not: 'array' }));
        assert.equal(result.ok, false);
        assert.deepEqual(result.shapes, []);
        assert.deepEqual(result.skipped, []);
        assert.match(result.error, /shapesが配列ではありません/);
        assert.equal(warn.mock.calls.length, 1);
    });

    it('引数の作業データ（shapes・各要素を含む）を書き換えない', (t) => {
        silenceWarn(t);
        const doc = makeVersion1Doc([...makeVersion1Shapes(), null]);
        const snapshot = structuredClone(doc);
        DocumentSerializer.deserialize(doc);
        assert.deepEqual(doc, snapshot);
    });
});

/**
 * 版2の作業データを作る。
 * @param {*} shapes - shapesに入れる値
 * @returns {object} 版2の作業データ
 */
function makeVersion2Doc(shapes) {
    return { format: 'oz-vector-editor', version: 2, shapes };
}

/**
 * 版2の円・弧の図形データを作る。
 * @param {string} type - 'circle'|'arc'
 * @param {{x: number, y: number}[]} points - 5つの点
 * @returns {object} 図形データ
 */
function makeEllipseData(type, points) {
    return { type, id: `e-${type}`, points, strokeColor: '#123456', strokeWidth: 3, fillColor: null };
}

/**
 * 変換だけを通した円・弧の`points`を取り出す（`toJSON()`の`points`）。
 * @param {object} data - 版2の図形データ
 * @returns {{x: number, y: number}[]} 版3へそろえた後の`points`
 */
function alignedPointsOf(data) {
    const result = DocumentSerializer.deserialize(makeVersion2Doc([data]));
    assert.equal(result.ok, true);
    assert.equal(result.shapes.length, 1);
    return result.shapes[0].toJSON().points;
}

describe('DocumentSerializer: 版2→版3のマイグレーション（円・弧の点を約束の位置へそろえる）', () => {
    it('今の約束の位置の円・弧は5つの点とも値を変えない（弧のpoints[3]が数ulpずれていてもそのまま）', (t) => {
        silenceWarn(t);
        const shapes = [
            new Ellipse(0.7, 0, 0.1, 10, 'arc'),
            new Ellipse(0.7, 0, 0.1, 10, 'circle'),
            new Ellipse(100, 200, 160, 230, 'arc'),
            new Ellipse(100, 200, 160, 230, 'circle'),
        ];
        shapes.forEach((shape) => {
            const data = shape.toJSON();
            assert.deepStrictEqual(alignedPointsOf(structuredClone(data)), data.points);
        });
        const arc = shapes[0].toJSON().points;
        assert.notEqual(arc[3].x, arc[0].x - Math.abs(arc[1].x - arc[0].x));
    });

    it('手で書いた見た目に効かない値の円・弧は5つの点とも約束の位置へそろう', (t) => {
        silenceWarn(t);
        const messy = [
            { x: 100, y: 200 }, { x: 40, y: 205 }, { x: 103, y: 230 }, { x: 999, y: 999 }, { x: -5, y: 7 },
        ];
        assert.deepStrictEqual(alignedPointsOf(makeEllipseData('circle', structuredClone(messy))), [
            { x: 100, y: 200 }, { x: 160, y: 200 }, { x: 100, y: 170 }, { x: 160, y: 200 }, { x: 160, y: 200 },
        ]);
        assert.deepStrictEqual(alignedPointsOf(makeEllipseData('arc', structuredClone(messy))), [
            { x: 100, y: 200 }, { x: 160, y: 200 }, { x: 100, y: 170 }, { x: 40, y: 200 }, { x: 160, y: 200 },
        ]);
        const arcRightStart = [
            { x: 0, y: 0 }, { x: 10, y: 0 }, { x: 0, y: -10 }, { x: 10, y: 0 }, { x: 10, y: 0 },
        ];
        assert.equal(alignedPointsOf(makeEllipseData('arc', arcRightStart))[3].x, -10);
        const circleLeftStart = [
            { x: 0, y: 0 }, { x: 10, y: 0 }, { x: 0, y: -10 }, { x: -10, y: 0 }, { x: 10, y: 0 },
        ];
        assert.equal(alignedPointsOf(makeEllipseData('circle', circleLeftStart))[3].x, 10);
    });

    it('そろえた後の見た目（描画要素）は版2の読み方（rx=|p1.x−xc|・ry=|p2.y−yc|）と同じ', (t) => {
        silenceWarn(t);
        const points = [{ x: 100, y: 200 }, { x: 40, y: 205 }, { x: 103, y: 230 }, { x: 999, y: 999 }, { x: -5, y: 7 }];
        ['circle', 'arc'].forEach((type) => {
            const result = DocumentSerializer.deserialize(makeVersion2Doc([makeEllipseData(type, structuredClone(points))]));
            const element = result.shapes[0].toDrawElement();
            assert.equal(element.x, 100);
            assert.equal(element.y, 200);
            assert.equal(element.radiusX, 60);
            assert.equal(element.radiusY, 30);
            assert.equal(element.rotation, 0);
        });
    });

    it('形の壊れた円・弧（pointsが5つでない・数値でない）はそのまま図形単位でスキップされる', (t) => {
        const warn = silenceWarn(t);
        const good = makeEllipseData('circle', [
            { x: 0, y: 0 }, { x: 10, y: 0 }, { x: 0, y: -10 }, { x: 10, y: 0 }, { x: 10, y: 0 },
        ]);
        const four = makeEllipseData('arc', good.points.slice(0, 4));
        const nan = makeEllipseData('circle', good.points.map((p, i) => (i === 1 ? { x: 'a', y: 0 } : p)));
        const result = DocumentSerializer.deserialize(makeVersion2Doc([four, good, nan]));
        assert.equal(result.ok, true);
        assert.equal(result.shapes.length, 1);
        assert.deepEqual(result.skipped.map((s) => s.index), [0, 2]);
        assert.equal(warn.mock.calls.length, 2);
    });

    it('円・弧以外の図形は変えない', (t) => {
        silenceWarn(t);
        const data = makeVersion1Shapes().filter((s) => s.type !== 'circle' && s.type !== 'arc')
            .map((s) => ({ ...s, fillColor: null }));
        const result = DocumentSerializer.deserialize(makeVersion2Doc(structuredClone(data)));
        assert.deepEqual(result.shapes.map((s) => s.toJSON()), data.map((s) => ({ ...expectedAfterVersion3(s), fillColor: null })));
    });

    it('shapesが配列でなければ全体失敗、版は現行版へ上がる', (t) => {
        silenceWarn(t);
        const result = DocumentSerializer.deserialize(makeVersion2Doc('x'));
        assert.equal(result.ok, false);
        assert.match(result.error, /shapesが配列ではありません/);
        const ok = DocumentSerializer.deserialize(makeVersion2Doc([]));
        assert.equal(ok.ok, true);
    });

    it('版1の弧・円は版1→2→3の順に通って約束の位置にそろう', (t) => {
        silenceWarn(t);
        const result = DocumentSerializer.deserialize(makeVersion1Doc(makeVersion1Shapes()));
        const circle = result.shapes[3].toJSON().points;
        const arc = result.shapes[4].toJSON().points;
        assert.deepEqual(circle[3], { x: 10, y: 0 });
        assert.deepEqual(arc[3], { x: -10, y: 0 });
        assert.deepEqual(arc[4], { x: 10, y: 0 });
    });

    it('引数の作業データ（shapes・各要素・points）を書き換えない', (t) => {
        silenceWarn(t);
        const doc = makeVersion2Doc([
            makeEllipseData('arc', [{ x: 100, y: 200 }, { x: 40, y: 205 }, { x: 103, y: 230 }, { x: 9, y: 9 }, { x: 8, y: 8 }]),
            null,
        ]);
        const snapshot = structuredClone(doc);
        DocumentSerializer.deserialize(doc);
        assert.deepEqual(doc, snapshot);
    });

    it('版3の作業データは円・弧の点が変換されず、回した円・弧の点がそのまま読める', (t) => {
        silenceWarn(t);
        const rotated = [
            { x: 100, y: 100 }, { x: 100, y: 130 }, { x: 60, y: 100 }, { x: 100, y: 70 }, { x: 100, y: 130 },
        ];
        const doc = { format: 'oz-vector-editor', version: 3, shapes: [makeEllipseData('arc', structuredClone(rotated))] };
        const result = DocumentSerializer.deserialize(doc);
        assert.equal(result.ok, true);
        assert.deepEqual(result.shapes[0].toJSON().points, rotated);
    });
});

/**
 * 版5の作業データの図形の要素（四角・直線・閉じたパス）を作る。`strokePosition`を持たせるかを選ぶ。
 * @param {string|undefined} strokePosition - 持たせる値（undefinedならキーを持たない）
 * @returns {object[]} 図形の要素（rect・line・閉じたpath）
 */
function makeVersion5Elements(strokePosition) {
    const extra = strokePosition === undefined ? {} : { strokePosition };
    const square = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }];
    return [
        { type: 'rect', id: 'r', points: square.map((p) => ({ ...p })), strokeColor: '#333333', strokeWidth: 5, fillColor: null, ...extra },
        { type: 'line', id: 'l', points: [{ x: 0, y: 0 }, { x: 10, y: 10 }], strokeColor: '#111111', strokeWidth: 3, fillColor: null, ...extra },
        {
            type: 'path', id: 'p', points: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }], closed: true,
            segments: [{ kind: 'line' }, { kind: 'line' }, { kind: 'line' }], strokeColor: '#666666', strokeWidth: 1, fillColor: null, ...extra,
        },
    ];
}

/**
 * 版5の作業データを作る。
 * @param {*} shapes - shapesに入れる値
 * @returns {object} 版5の作業データ
 */
function makeVersion5Doc(shapes) {
    return { format: 'oz-vector-editor', version: 5, shapes };
}

/**
 * フォルダの要素を作る。
 * @param {string} id - フォルダのid
 * @param {*} children - childrenに入れる値
 * @returns {object} フォルダの要素
 */
function makeVersion5Group(id, children) {
    return { type: 'group', id, name: 'G', visible: true, locked: false, children };
}

/**
 * 版4以前の図形の要素に必要な名前・表示・ロックを足す。
 * @param {object[]} elements - 図形の要素
 * @returns {object[]} 名前・表示・ロックを足した要素
 */
function withItemAttributes(elements) {
    return elements.map((e) => ({ ...e, name: '', visible: true, locked: false }));
}

describe('DocumentSerializer: 版5→版6のマイグレーション（線の位置のキーを除く）', () => {
    it('版5の図形が持つstrokePositionは捨てられ、閉じた図形は中央・開いた線はnullになる（フォルダの中も）', (t) => {
        silenceWarn(t);
        const top = withItemAttributes(makeVersion5Elements('inside'));
        const nested = withItemAttributes(makeVersion5Elements('outside'));
        const result = DocumentSerializer.deserialize(makeVersion5Doc([...top, makeVersion5Group('g', nested)]));
        assert.equal(result.ok, true);
        assert.deepStrictEqual(result.skipped, []);
        assert.equal(result.shapes.length, 6);
        assert.deepStrictEqual(result.shapes.map((s) => s.strokePosition), ['center', null, 'center', 'center', null, 'center']);
    });

    it('strokePositionを持たない版5の図形も、閉じた図形は中央・開いた線はnullで読める', (t) => {
        silenceWarn(t);
        const result = DocumentSerializer.deserialize(makeVersion5Doc(withItemAttributes(makeVersion5Elements(undefined))));
        assert.equal(result.ok, true);
        assert.deepStrictEqual(result.shapes.map((s) => s.strokePosition), ['center', null, 'center']);
    });

    it('移行は引数を書き換えない', (t) => {
        silenceWarn(t);
        const input = makeVersion5Doc([
            ...withItemAttributes(makeVersion5Elements('inside')),
            makeVersion5Group('g', withItemAttributes(makeVersion5Elements('outside'))),
        ]);
        const before = JSON.stringify(input);
        DocumentSerializer.deserialize(input);
        assert.equal(JSON.stringify(input), before);
    });

    it('childrenが配列でないフォルダは1件の読み飛ばしのまま', (t) => {
        silenceWarn(t);
        const result = DocumentSerializer.deserialize(makeVersion5Doc([makeVersion5Group('g', null)]));
        assert.equal(result.ok, true);
        assert.equal(result.skipped.length, 1);
    });

    it('版9の上限：版9は読め、版10は全体失敗', (t) => {
        silenceWarn(t);
        assert.equal(DocumentSerializer.deserialize({ format: 'oz-vector-editor', version: 9, shapes: [] }).ok, true);
        assert.equal(DocumentSerializer.deserialize({ format: 'oz-vector-editor', version: 10, shapes: [] }).ok, false);
    });
});

/**
 * 版7の作業データを作る。
 * @param {*} shapes - shapesに入れる値
 * @returns {object} 版7の作業データ
 */
function makeVersion7Doc(shapes) {
    return { format: 'oz-vector-editor', version: 7, shapes };
}

/**
 * 版7のパスの要素を作る（名前・表示・ロック付き）。
 * @param {string} id - 図形のid
 * @param {number[][]} points - 頂点（[x, y]の並び）
 * @param {boolean} closed - 閉じたパスか
 * @param {object[]} segments - 区間の並び
 * @param {boolean[]} [corners] - 角の印（省くとキーを持たない）
 * @returns {object} パスの要素
 */
function makeVersion7Path(id, points, closed, segments, corners) {
    return {
        type: 'path', id, points: points.map(([x, y]) => ({ x, y })), closed, segments,
        strokeColor: '#112233', strokeWidth: 2, fillColor: null, name: '', visible: true, locked: false,
        ...(corners === undefined ? {} : { corners }),
    };
}

/** 版7の曲線の区間（`'smooth'`）。 */
const SMOOTH = Object.freeze({ kind: 'smooth' });

/**
 * 引っ張る点の組を作る。
 * @param {number} x1 - control1のx
 * @param {number} y1 - control1のy
 * @param {number} x2 - control2のx
 * @param {number} y2 - control2のy
 * @returns {object} `{ kind: 'bezier', control1, control2 }`
 */
function bezierOf(x1, y1, x2, y2) {
    return { kind: 'bezier', control1: { x: x1, y: y1 }, control2: { x: x2, y: y2 } };
}

/**
 * 移行した図形の`segments`を取り出す（移した図形が`ShapeFactory.fromJSON`で読めている前提）。
 * @param {object} result - `deserialize`の結果
 * @param {number} index - 図形の位置
 * @returns {object[]} `toJSON().segments`
 */
function migratedSegments(result, index) {
    assert.equal(result.ok, true);
    assert.deepStrictEqual(result.skipped, []);
    return result.shapes[index].toJSON().segments;
}

describe('DocumentSerializer: 版7→版8のマイグレーション（曲線をヒゲの曲線`bezier`にそろえる）', () => {
    it('開いたパスの`smooth`の連なり（角の印1つを含む）は、今の式で求めた引っ張る点の`bezier`になり、`corners`は残らない', (t) => {
        silenceWarn(t);
        const path = makeVersion7Path('a', [[0, 0], [12, 6], [24, 0], [36, 12]], false, [SMOOTH, SMOOTH, SMOOTH], [false, true, false, false]);
        const result = DocumentSerializer.deserialize(makeVersion7Doc([path]));
        assert.deepStrictEqual(migratedSegments(result, 0), [bezierOf(4, 2, 8, 4), bezierOf(16, 4, 20, -1), bezierOf(28, 1, 32, 8)]);
        assert.equal('corners' in result.shapes[0].toJSON(), false);
        assert.equal(result.shapes[0].toJSON().closed, false);
    });

    it('閉じたパスの全区間`smooth`は、折り返して1周をひとつの連なりとして求める', (t) => {
        silenceWarn(t);
        const path = makeVersion7Path('b', [[0, 0], [12, 0], [0, 12]], true, [SMOOTH, SMOOTH, SMOOTH]);
        const result = DocumentSerializer.deserialize(makeVersion7Doc([path]));
        assert.deepStrictEqual(migratedSegments(result, 0), [bezierOf(2, -2, 12, -2), bezierOf(12, 2, 2, 12), bezierOf(-2, 12, -2, 2)]);
    });

    it('`line`・`smooth`・`bezier`が混ざったパスは、`line`・`bezier`をそのまま写し、`smooth`は隣が`smooth`でないので折り返しで求める', (t) => {
        silenceWarn(t);
        const given = bezierOf(25, 13, 35, 14);
        const path = makeVersion7Path('c', [[0, 0], [12, 0], [24, 12], [36, 12], [48, 0]], false, [{ kind: 'line' }, SMOOTH, given, SMOOTH]);
        const result = DocumentSerializer.deserialize(makeVersion7Doc([path]));
        assert.deepStrictEqual(migratedSegments(result, 0), [{ kind: 'line' }, bezierOf(16, 4, 20, 8), bezierOf(25, 13, 35, 14), bezierOf(40, 8, 44, 4)]);
    });

    it('曲線の図形（`curve`）は頂点2つ・`bezier`1つのパスになり、元のキーを引き継ぐ（引っ張る点は2/3の式の値）', (t) => {
        silenceWarn(t);
        const curve = {
            type: 'curve', id: 'k', points: [{ x: 0, y: 0 }, { x: 6, y: 12 }, { x: 12, y: 0 }],
            strokeColor: '#445566', strokeWidth: 3, fillColor: null, name: 'K', visible: false, locked: true,
        };
        const result = DocumentSerializer.deserialize(makeVersion7Doc([curve]));
        assert.equal(result.ok, true);
        assert.deepStrictEqual(result.skipped, []);
        assert.deepStrictEqual(result.shapes[0].toJSON(), {
            type: 'path', id: 'k', points: [{ x: 0, y: 0 }, { x: 12, y: 0 }], closed: false,
            segments: [bezierOf(4, 8, 8, 8)], strokeColor: '#445566', strokeWidth: 3, fillColor: null,
        });
        assert.equal(result.items[0].name, 'K');
        assert.equal(result.items[0].visible, false);
        assert.equal(result.items[0].locked, true);
    });

    it('フォルダの中（入れ子）のパス・曲線の図形も移す', (t) => {
        silenceWarn(t);
        const inner = makeVersion7Path('i', [[0, 0], [12, 0], [0, 12]], true, [SMOOTH, SMOOTH, SMOOTH]);
        const curve = { type: 'curve', id: 'k', points: [{ x: 0, y: 0 }, { x: 6, y: 12 }, { x: 12, y: 0 }], strokeColor: '#000000', strokeWidth: 1, fillColor: null, name: '', visible: true, locked: false };
        const nested = { type: 'group', id: 'g2', name: 'G2', visible: true, locked: false, children: [curve] };
        const group = { type: 'group', id: 'g1', name: 'G1', visible: true, locked: false, children: [inner, nested] };
        const result = DocumentSerializer.deserialize(makeVersion7Doc([group]));
        assert.equal(result.ok, true);
        assert.deepStrictEqual(result.skipped, []);
        assert.deepStrictEqual(result.shapes.map((s) => s.type), ['path', 'path']);
        assert.deepStrictEqual(result.shapes[0].toJSON().segments, [bezierOf(2, -2, 12, -2), bezierOf(12, 2, 2, 12), bezierOf(-2, 12, -2, 2)]);
        assert.deepStrictEqual(result.shapes[1].toJSON().segments, [bezierOf(4, 8, 8, 8)]);
    });

    it('`smooth`を持たない版7のパス（`line`・`bezier`だけ）は値が変わらない', (t) => {
        silenceWarn(t);
        const path = makeVersion7Path('d', [[0, 0], [12, 0], [24, 12]], false, [{ kind: 'line' }, bezierOf(13, 1, 14, 2)]);
        const result = DocumentSerializer.deserialize(makeVersion7Doc([path]));
        assert.deepStrictEqual(migratedSegments(result, 0), [{ kind: 'line' }, bezierOf(13, 1, 14, 2)]);
    });

    it('引数の作業データを書き換えない（移す前の写しと深く比べる）', (t) => {
        silenceWarn(t);
        const doc = makeVersion7Doc([
            makeVersion7Path('a', [[0, 0], [12, 6], [24, 0], [36, 12]], false, [SMOOTH, SMOOTH, SMOOTH], [false, true, false, false]),
            { type: 'curve', id: 'k', points: [{ x: 0, y: 0 }, { x: 6, y: 12 }, { x: 12, y: 0 }], strokeColor: '#000000', strokeWidth: 1 },
            { type: 'group', id: 'g', name: 'G', visible: true, locked: false, children: [makeVersion7Path('i', [[0, 0], [12, 0], [0, 12]], true, [SMOOTH, SMOOTH, SMOOTH])] },
            null,
        ]);
        const snapshot = structuredClone(doc);
        DocumentSerializer.deserialize(doc);
        assert.deepStrictEqual(doc, snapshot);
    });

    it('そろわない要素（区間の数が合わない・`corners`が点と数が違う・曲線の図形の点が3つでない）はそのまま残り、図形単位で読み飛ばされる', (t) => {
        const warn = silenceWarn(t);
        const wrongSegments = makeVersion7Path('w1', [[0, 0], [12, 0], [24, 0]], false, [SMOOTH]);
        const wrongCorners = makeVersion7Path('w2', [[0, 0], [12, 0], [24, 0]], false, [SMOOTH, SMOOTH], [true]);
        const twoPointCurve = { type: 'curve', id: 'w3', points: [{ x: 0, y: 0 }, { x: 1, y: 1 }], strokeColor: '#000000', strokeWidth: 1 };
        const good = makeVersion7Path('ok', [[0, 0], [12, 0], [24, 0]], false, [{ kind: 'line' }, { kind: 'line' }]);
        const result = DocumentSerializer.deserialize(makeVersion7Doc([wrongSegments, wrongCorners, twoPointCurve, good]));
        assert.equal(result.ok, true);
        assert.equal(result.shapes.length, 1);
        assert.deepStrictEqual(result.skipped.map((s) => s.index), [0, 1, 2]);
        assert.equal(warn.mock.calls.length, 3);
    });

    it('オブジェクトでない要素・`children`が配列でないフォルダは今までどおり読み飛ばされ、`shapes`が配列でなければ全体失敗', (t) => {
        silenceWarn(t);
        const bad = DocumentSerializer.deserialize(makeVersion7Doc([null, { type: 'group', id: 'g', name: 'G', visible: true, locked: false, children: null }]));
        assert.equal(bad.ok, true);
        assert.equal(bad.shapes.length, 0);
        assert.equal(bad.skipped.length, 2);
        assert.equal(DocumentSerializer.deserialize(makeVersion7Doc('x')).ok, false);
    });

    it('移した作業データは現行版（版9）で書き出して読み直しても同じ', (t) => {
        silenceWarn(t);
        const path = makeVersion7Path('a', [[0, 0], [12, 6], [24, 0], [36, 12]], false, [SMOOTH, SMOOTH, SMOOTH], [false, true, false, false]);
        const result = DocumentSerializer.deserialize(makeVersion7Doc([path]));
        const written = DocumentSerializer.serialize(result.items);
        assert.equal(written.version, 9);
        const again = DocumentSerializer.deserialize(written);
        assert.deepStrictEqual(again.shapes.map((s) => s.toJSON()), result.shapes.map((s) => s.toJSON()));
    });
});

describe('DocumentSerializer: 版5の作業データの線の端・角（移行は持たず初期値で読む）', () => {
    it('版5の作業データ（端・角のキーなし）を読むと全図形が切り落とし・とがった角になる', (t) => {
        silenceWarn(t);
        const result = DocumentSerializer.deserialize(makeVersion5Doc(withItemAttributes(makeVersion5Elements(undefined))));
        assert.equal(result.ok, true);
        assert.deepStrictEqual(result.skipped, []);
        assert.deepStrictEqual(result.shapes.map((s) => [s.strokeCap, s.strokeJoin]), [['butt', 'miter'], ['butt', 'miter'], ['butt', 'miter']]);
    });
});

/**
 * 版8の作業データを作る。
 * @param {*} shapes - shapesに入れる値
 * @returns {object} 版8の作業データ
 */
function makeVersion8Doc(shapes) {
    return { format: 'oz-vector-editor', version: 8, shapes };
}

/**
 * 版8の図形の要素（塗りの有無を指定できる）を作る。要素の中身は版9への移行が見るキーだけ（読み込みは別のテストで見る）。
 * @param {string} type - 'path'・'arc'・'line'・'rect'・'circle'
 * @param {string} id - id
 * @param {*} fillColor - fillColorの値
 * @param {object} [extra] - 足すキー（closed・visibleなど）
 * @returns {object} 図形の要素
 */
function makeVersion8Item(type, id, fillColor, extra = {}) {
    return { type, id, points: [{ x: 0, y: 0 }, { x: 10, y: 10 }], strokeColor: '#000000', strokeWidth: 2, fillColor, ...extra };
}

/**
 * 移行の関数は公開されないので、版8の作業データを読む前の変換だけを確かめるため、`deserialize`の結果ではなく、
 * 版8のデータを`deserialize`した後で書き出した作業データ（`serialize`）の`fillColor`を読む。
 * @param {object[]} shapes - 版8の`shapes`
 * @returns {object[]} 書き出した作業データの`shapes`
 */
function migrateAndWrite(shapes) {
    const result = DocumentSerializer.deserialize(makeVersion8Doc(shapes));
    assert.equal(result.ok, true);
    return DocumentSerializer.serialize(result.items).shapes;
}

describe('DocumentSerializer: 版8→版9のマイグレーション（開いた線の塗りを塗りなしにする）', () => {
    const path2 = (id, fillColor, extra) => ({
        type: 'path', id, points: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }], closed: false,
        segments: [{ kind: 'line' }, { kind: 'line' }], strokeColor: '#000000', strokeWidth: 2, fillColor, ...extra,
    });
    const closedPath = (id, fillColor) => ({
        type: 'path', id, points: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }], closed: true,
        segments: [{ kind: 'line' }, { kind: 'line' }, { kind: 'line' }], strokeColor: '#000000', strokeWidth: 2, fillColor,
    });
    const arc = (id, fillColor) => ({
        type: 'arc', id, points: [{ x: 10, y: 0 }, { x: 0, y: 0 }, { x: 0, y: -10 }, { x: -10, y: 0 }, { x: 0, y: 10 }],
        strokeColor: '#000000', strokeWidth: 2, fillColor,
    });
    const migrate = (shapes) => DocumentSerializer.deserialize(makeVersion8Doc(shapes));
    const fills = (shapes) => shapes.map((s) => (s.type === 'group' ? s.children.map((c) => c.fillColor) : s.fillColor));

    it('開いたパス・弧・直線の塗りが null になる', (t) => {
        silenceWarn(t);
        const out = migrateAndWrite([path2('p', '#ff0000'), arc('a', '#00ff00'), { ...makeVersion8Item('line', 'l', '#0000ff') }]);
        assert.deepStrictEqual(fills(out), [null, null, null]);
    });

    it('閉じたパス・四角・円は変わらない', (t) => {
        silenceWarn(t);
        const rect = { type: 'rect', id: 'r', points: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }], strokeColor: '#000000', strokeWidth: 2, fillColor: '#111111' };
        const circle = { type: 'circle', id: 'c', points: [{ x: 10, y: 0 }, { x: 0, y: 0 }, { x: 0, y: -10 }, { x: -10, y: 0 }, { x: 0, y: 10 }], strokeColor: '#000000', strokeWidth: 2, fillColor: '#222222' };
        const out = migrateAndWrite([closedPath('cp', '#333333'), rect, circle]);
        assert.deepStrictEqual(fills(out), ['#333333', '#111111', '#222222']);
    });

    it('fillGradient は残り、文字列でない fillColor はそのまま', (t) => {
        silenceWarn(t);
        const gradient = { type: 'linear', stops: [{ offset: 0, color: '#000000' }, { offset: 1, color: '#ffffff' }], origin: { x: 0, y: 0 }, unitX: { x: 10, y: 0 }, unitY: { x: 0, y: 10 } };
        const doc = makeVersion8Doc([{ ...path2('p', '#ff0000'), fillGradient: gradient }, path2('q', null), path2('bad', 5)]);
        const migrated = migrate(doc.shapes);
        assert.equal(migrated.ok, true);
        assert.equal(migrated.shapes.length, 2);
        assert.deepStrictEqual(migrated.shapes[0].fillGradient, gradient);
        assert.equal(migrated.shapes[0].fillColor, null);
        assert.equal(migrated.skipped.length, 1);
    });

    it('通常のフォルダ・切り抜きのフォルダの中もたどる', (t) => {
        silenceWarn(t);
        const out = migrateAndWrite([
            { type: 'group', id: 'g', name: 'g', visible: true, locked: false, children: [path2('p', '#ff0000'), { type: 'group', id: 'h', name: 'h', visible: true, locked: false, children: [arc('a', '#00ff00')] }] },
            { type: 'group', id: 'k', name: 'k', visible: true, locked: false, clip: true, children: [closedPath('c', '#123456'), path2('q', '#ff0000')] },
        ]);
        assert.equal(out[0].children[0].fillColor, null);
        assert.equal(out[0].children[1].children[0].fillColor, null);
        assert.equal(out[1].children[0].fillColor, '#123456');
        assert.equal(out[1].children[1].fillColor, null);
    });

    it('効いている複合パスの一番下は残り、ほかの開いた線は null になる（入れ子のフォルダも描画順に含める）', (t) => {
        silenceWarn(t);
        const out = migrateAndWrite([
            { type: 'group', id: 'cp', name: 'cp', visible: true, locked: false, compound: true, children: [
                { type: 'group', id: 'in', name: 'in', visible: true, locked: false, compound: true, children: [path2('b', '#aa0000'), path2('c', '#bb0000')] },
                path2('d', '#cc0000'),
            ] },
        ]);
        assert.deepStrictEqual(out[0].children[0].children.map((s) => s.fillColor), ['#aa0000', null]);
        assert.equal(out[0].children[1].fillColor, null);
    });

    it('一番下が隠れていれば、次の見えている図形までは残る', (t) => {
        silenceWarn(t);
        const out = migrateAndWrite([
            { type: 'group', id: 'cp', name: 'cp', visible: true, locked: false, compound: true, children: [
                path2('h', '#aa0000', { visible: false }),
                { type: 'group', id: 'hid', name: 'hid', visible: false, locked: false, children: [path2('h2', '#bb0000')] },
                path2('v', '#cc0000'),
                path2('w', '#dd0000'),
            ] },
        ]);
        assert.deepStrictEqual(out[0].children.map((s) => (s.type === 'group' ? s.children[0].fillColor : s.fillColor)), ['#aa0000', '#bb0000', '#cc0000', null]);
    });

    it('compound と clip が両方 true のフォルダはふつうのフォルダ扱い', (t) => {
        silenceWarn(t);
        const out = migrateAndWrite([
            { type: 'group', id: 'g', name: 'g', visible: true, locked: false, compound: true, clip: true, children: [path2('p', '#ff0000')] },
        ]);
        assert.equal(out[0].children[0].fillColor, null);
    });

    it('入力を書き換えない', (t) => {
        silenceWarn(t);
        const shapes = [
            path2('p', '#ff0000'),
            { type: 'group', id: 'g', name: 'g', visible: true, locked: false, children: [arc('a', '#00ff00')] },
            { type: 'group', id: 'cp', name: 'cp', visible: true, locked: false, compound: true, children: [path2('b', '#aa0000'), path2('c', '#bb0000')] },
        ];
        const doc = makeVersion8Doc(shapes);
        const before = JSON.stringify(doc);
        migrate(doc.shapes);
        DocumentSerializer.deserialize(doc);
        assert.equal(JSON.stringify(doc), before);
    });

    it('版7以前の作業データも版9まで移る', (t) => {
        silenceWarn(t);
        const doc = { format: 'oz-vector-editor', version: 7, shapes: [{ ...path2('p', '#ff0000') }] };
        const result = DocumentSerializer.deserialize(doc);
        assert.equal(result.ok, true);
        assert.equal(result.shapes[0].fillColor, null);
        assert.equal(DocumentSerializer.serialize(result.items).version, 9);
    });

    it('版9の作業データは移行を通らず、開いた線の塗りが保たれる', (t) => {
        silenceWarn(t);
        const result = DocumentSerializer.deserialize({ format: 'oz-vector-editor', version: 9, shapes: [path2('p', '#ff0000')] });
        assert.equal(result.ok, true);
        assert.equal(result.shapes[0].fillColor, '#ff0000');
    });
});
