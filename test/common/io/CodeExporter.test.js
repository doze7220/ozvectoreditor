/**
 * 責務: CodeExporterが組み立てるスプライトJSのテキストを、動的importと描画命令を記録する偽のctxを通して検証する。
 * 線の位置（内側・中央・外側）の描き分けも同じ方法で、エディタの描画と、手で組み立てた描画要素の命令を確かめる。
 * エディタの描画との一致は、偽のctxに記録した各図形のdrawと書き出したdrawの命令をdeepStrictEqualで比べる（命令の並びと引数の一致の確認で、ピクセルの一致ではない）。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CodeExporter } from '../../../js/common/io/CodeExporter.js';
import { SpriteSerializer } from '../../../js/common/io/SpriteSerializer.js';
import { DocumentSerializer } from '../../../js/common/io/DocumentSerializer.js';
import { Line } from '../../../js/common/shapes/Line.js';
import { Rect } from '../../../js/common/shapes/Rect.js';
import { Ellipse } from '../../../js/common/shapes/Ellipse.js';
import { Path } from '../../../js/common/shapes/Path.js';

/**
 * 2点を結ぶ開いたパス（頂点2つ・`'bezier'`の区間1つ）を作る。引っ張る点は始点→終点を3等分する点（曲線の図形の例だった形と同じ）。
 * @param {number} x1 - 始点X
 * @param {number} y1 - 始点Y
 * @param {number} x2 - 終点X
 * @param {number} y2 - 終点Y
 * @param {string|null} [strokeColor='#000000'] - 線の色
 * @param {number} [strokeWidth=2] - 線の太さ
 * @param {string|null} [fillColor=null] - 塗りの色
 * @param {{strokeCap?: *, strokeJoin?: *}} [strokeCapJoin={}] - 線の端・角
 * @returns {Path} 開いたパス
 */
function makeBezierLine(x1, y1, x2, y2, strokeColor = '#000000', strokeWidth = 2, fillColor = null, strokeCapJoin = {}) {
    const segment = {
        kind: 'bezier',
        control1: { x: x1 + (x2 - x1) / 3, y: y1 + (y2 - y1) / 3 },
        control2: { x: x1 + (x2 - x1) * 2 / 3, y: y1 + (y2 - y1) * 2 / 3 },
    };
    return new Path([{ x: x1, y: y1 }, { x: x2, y: y2 }], false, strokeColor, strokeWidth, fillColor, [segment], undefined, strokeCapJoin);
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
 * メソッド呼び出しとプロパティ代入を順に記録する偽のctxを作る。
 * @returns {{ctx: object, log: Array<Array<*>>}} 偽のctxと記録（要素は[名前, ...引数]または['set:名前', 値]）
 */
function createRecordingCtx() {
    const log = [];
    const ctx = {};
    for (const name of ['beginPath', 'moveTo', 'lineTo', 'quadraticCurveTo', 'bezierCurveTo', 'ellipse', 'closePath', 'fill', 'stroke', 'save', 'restore', 'clip', 'rect', 'setLineDash']) {
        ctx[name] = (...args) => {
            log.push([name, ...args]);
        };
    }
    for (const name of ['fillStyle', 'strokeStyle', 'lineWidth', 'lineCap', 'lineJoin', 'miterLimit']) {
        Object.defineProperty(ctx, name, {
            set(value) {
                log.push([`set:${name}`, value]);
            },
            get() {
                return undefined;
            },
        });
    }
    return { ctx, log };
}

/**
 * 図形の配列をエディタの`draw`で描いた記録を返す。
 * @param {Array<object>} shapes - 図形
 * @returns {Array<Array<*>>} 記録
 */
function recordEditorDraw(shapes) {
    const { ctx, log } = createRecordingCtx();
    for (const shape of shapes) {
        shape.draw(ctx);
    }
    return log;
}

/**
 * 書き出したJSの`draw`で描いた記録を返す。
 * @param {object} sprite - 既定のexport
 * @returns {Array<Array<*>>} 記録
 */
function recordExportedDraw(sprite) {
    const { ctx, log } = createRecordingCtx();
    sprite.draw(ctx);
    return log;
}

/**
 * 書き出しの`draw`が出すはずの記録（前置きの設定・エディタの記録・restore）を作る。
 * @param {Array<Array<*>>} editorLog - エディタの描画の記録
 * @returns {Array<Array<*>>} 期待する記録
 */
function expectedExportLog(editorLog) {
    return [
        ['save'],
        ['set:lineCap', 'butt'],
        ['set:lineJoin', 'miter'],
        ['set:miterLimit', 10],
        ['setLineDash', []],
        ...editorLog,
        ['restore'],
    ];
}

/**
 * 図形の配列について、エディタの描画と書き出しの描画の一致を確かめる。
 * @param {Array<object>} shapes - 図形
 * @returns {Promise<void>}
 */
async function assertSameAsEditor(shapes) {
    const sprite = await importSprite(SpriteSerializer.serialize(shapes));
    assert.deepStrictEqual(recordExportedDraw(sprite), expectedExportLog(recordEditorDraw(shapes)));
}

/**
 * 空のスプライトデータへ、手で組み立てた描画要素を入れたスプライトデータを作る。
 * @param {Array<object>} elements - 描画要素
 * @returns {object} スプライトデータ
 */
function dataWithElements(elements) {
    const data = SpriteSerializer.serialize([]);
    data.elements = elements;
    return data;
}

describe('CodeExporter.toModuleText: テキストとexport', () => {
    it('末尾が改行で、import文を含まない', () => {
        const text = CodeExporter.toModuleText(SpriteSerializer.serialize([new Line(0, 0, 10, 10)]));
        assert.ok(text.endsWith('\n'));
        assert.equal(/^\s*import[\s{*("']/m.test(text), false);
    });

    it('既定のexportのみを持つ', async () => {
        const text = CodeExporter.toModuleText(SpriteSerializer.serialize([new Line(0, 0, 10, 10)]));
        const module = await import('data:text/javascript,' + encodeURIComponent(text));
        assert.deepEqual(Object.keys(module), ['default']);
        assert.equal(typeof module.default.draw, 'function');
    });

    it('既定のexportからdrawを除いたものがスプライトデータのJSONと同じ', async () => {
        const data = SpriteSerializer.serialize([
            new Line(0, 0, 10, 10),
            new Ellipse(10, 20, 40, 60, 'arc'),
        ]);
        const sprite = await importSprite(data);
        const { draw, ...rest } = sprite;
        assert.equal(typeof draw, 'function');
        assert.deepStrictEqual(JSON.parse(JSON.stringify(rest)), JSON.parse(SpriteSerializer.stringify(data)));
        assert.deepEqual(Object.keys(rest), ['format', 'formatVersion', 'bounds', 'elements', 'source']);
    });

    it('drawはthisを使わず、取り出して呼んでも動く', async () => {
        const sprite = await importSprite(SpriteSerializer.serialize([new Line(0, 0, 10, 10)]));
        const { draw } = sprite;
        const { ctx, log } = createRecordingCtx();
        draw(ctx);
        assert.equal(log[0][0], 'save');
        assert.equal(log[log.length - 1][0], 'restore');
    });
});

describe('CodeExporter.toModuleText: 見た目の一致（描画命令の記録の比較）', () => {
    it('line', async () => {
        await assertSameAsEditor([new Line(1, 2, 30, 40, '#ff0000', 5)]);
    });

    it('2点の曲線のパス', async () => {
        await assertSameAsEditor([makeBezierLine(0, 0, 100, 50, '#00ff00', 3)]);
    });

    it('rect', async () => {
        await assertSameAsEditor([new Rect(10, 20, 50, 80, '#0000ff', 4)]);
    });

    it('circle', async () => {
        await assertSameAsEditor([new Ellipse(10, 20, 40, 60, 'circle', '#123456', 4)]);
    });

    it('arc', async () => {
        await assertSameAsEditor([new Ellipse(10, 20, 40, 60, 'arc', '#abcdef', 1)]);
    });

    it('混在（描画順を保つ）', async () => {
        await assertSameAsEditor([
            new Rect(0, 0, 5, 5, '#111111', 1),
            new Ellipse(10, 20, 40, 60, 'circle'),
            new Line(0, 0, 10, 10, '#222222', 7),
            makeBezierLine(0, 0, 30, 30),
            new Ellipse(5, 5, 25, 15, 'arc', '#333333', 3),
        ]);
    });

    it('頂点を動かした図形', async () => {
        const curve = makeBezierLine(0, 0, 100, 50);
        curve.setVertex(1, 70, -30);
        const rect = new Rect(0, 0, 40, 40);
        rect.setVertex(2, 90, 70);
        const circle = new Ellipse(10, 20, 40, 60, 'circle');
        circle.setVertex(1, 80, 20);
        const arc = new Ellipse(10, 20, 40, 60, 'arc');
        arc.setVertex(2, 10, -50);
        await assertSameAsEditor([curve, rect, circle, arc]);
    });
});

describe('CodeExporter.toModuleText: 見た目の一致（パス）', () => {
    const square = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }];

    it('開いたパス', async () => {
        await assertSameAsEditor([new Path(square, false, '#ff0000', 5)]);
    });

    it('閉じたパス（closePathが入り、始点へのlineToは出ない）', async () => {
        const path = new Path(square, true, '#00ff00', 3);
        await assertSameAsEditor([path]);
        const names = recordEditorDraw([path]).map((entry) => entry[0]);
        assert.equal(names.filter((name) => name === 'closePath').length, 1);
        assert.equal(names.filter((name) => name === 'lineTo').length, 3);
    });

    it('2点の開いたパス', async () => {
        await assertSameAsEditor([new Path([{ x: 1, y: 2 }, { x: 30, y: 40 }], false, '#0000ff', 4)]);
    });

    it('3点の閉じたパス', async () => {
        await assertSameAsEditor([new Path([{ x: 0, y: 0 }, { x: 50, y: 0 }, { x: 25, y: 40 }], true)]);
    });

    it('頂点を動かしたパス・平行移動したパス', async () => {
        const moved = new Path(square, true, '#123456', 2);
        moved.setVertex(2, 130, 70);
        const translated = new Path(square, false, '#abcdef', 1);
        translated.translate(15, -20);
        await assertSameAsEditor([moved, translated]);
    });

    it('長さ0の区間を含むパス', async () => {
        await assertSameAsEditor([
            new Path([{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 100, y: 0 }], false),
            new Path([{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 0 }], true),
        ]);
    });

    it('既存の5種との混在（描画順を保つ）', async () => {
        await assertSameAsEditor([
            new Rect(0, 0, 5, 5, '#111111', 1),
            new Path(square, false, '#222222', 6),
            new Line(0, 0, 10, 10, '#333333', 7),
            new Path(square, true, '#444444', 3),
            new Ellipse(10, 20, 40, 60, 'circle'),
            makeBezierLine(0, 0, 30, 30),
            new Ellipse(5, 5, 25, 15, 'arc', '#555555', 3),
        ]);
    });
});

describe('CodeExporter.toModuleText: 見た目の一致（塗り・線なし）', () => {
    const square = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }];
    const star = [0, 1, 2, 3, 4].map((i) => {
        const angle = (Math.PI * 2 * i * 2) / 5 - Math.PI / 2;
        return { x: 50 + 50 * Math.cos(angle), y: 50 + 50 * Math.sin(angle) };
    });

    /**
     * 塗れる図形（矩形・円・閉じたパス）を、指定の色で1つずつ作る。
     * @param {string|null} strokeColor - 線の色
     * @param {string|null} fillColor - 塗りの色
     * @returns {Array<object>} 図形3つ
     */
    function fillableShapes(strokeColor, fillColor) {
        return [
            new Rect(10, 20, 50, 80, strokeColor, 4, fillColor),
            new Ellipse(10, 20, 40, 60, 'circle', strokeColor, 3, fillColor),
            new Path(square, true, strokeColor, 2, fillColor),
        ];
    }

    it('塗りあり線あり（rect・circle・閉じたパス）', async () => {
        for (const shape of fillableShapes('#ff0000', '#00ff00')) {
            await assertSameAsEditor([shape]);
        }
        const log = recordEditorDraw(fillableShapes('#ff0000', '#00ff00'));
        assert.equal(log.filter((e) => e[0] === 'fill').length, 3);
        assert.equal(log.filter((e) => e[0] === 'stroke').length, 3);
    });

    it('塗りのみ線なし（rect・circle・閉じたパス）', async () => {
        for (const shape of fillableShapes(null, '#00ff00')) {
            await assertSameAsEditor([shape]);
        }
        const log = recordEditorDraw(fillableShapes(null, '#00ff00'));
        assert.equal(log.filter((e) => e[0] === 'fill').length, 3);
        assert.equal(log.filter((e) => e[0] === 'stroke').length, 0);
    });

    it('塗りも線もなし（全6種。記録は前置きとrestoreのみ）', async () => {
        const shapes = [
            new Line(0, 0, 10, 10, null),
            makeBezierLine(0, 0, 100, 50, null),
            new Rect(0, 0, 10, 10, null, 2, null),
            new Ellipse(10, 20, 40, 60, 'circle', null, 2, null),
            new Ellipse(10, 20, 40, 60, 'arc', null, 2, null),
            new Path(square, false, null, 2, null),
            new Path(square, true, null, 2, null),
        ];
        await assertSameAsEditor(shapes);
        const sprite = await importSprite(SpriteSerializer.serialize(shapes));
        assert.deepStrictEqual(recordExportedDraw(sprite), expectedExportLog([]));
    });

    it('開いた形にfillColorがある（line・2点の曲線のパス・arc・開いたパス。線ありと線なし）は4つとも塗る（編集画面と同じ記録）', async () => {
        for (const strokeColor of ['#ff0000', null]) {
            const shapes = [
                new Line(0, 0, 10, 10, strokeColor, 2, '#00ff00'),
                makeBezierLine(0, 0, 100, 50, strokeColor, 2, '#00ff00'),
                new Ellipse(10, 20, 40, 60, 'arc', strokeColor, 2, '#00ff00'),
                new Path(square, false, strokeColor, 2, '#00ff00'),
            ];
            await assertSameAsEditor(shapes);
            const sprite = await importSprite(SpriteSerializer.serialize(shapes));
            const log = recordExportedDraw(sprite);
            assert.equal(log.filter((e) => e[0] === 'fill').length, 4);
            assert.equal(log.filter((e) => e[0] === 'closePath').length, 0);
        }
    });

    it('塗りのある開いた図形（開いたパス・曲線・弧・直線。線ありと線なし）の塗りと線の描き方が編集画面と同じ', async () => {
        const shapes = [
            new Path(square, false, '#112233', 3, '#00ff00'),
            new Path(square, false, null, 3, '#00ff00'),
            makeBezierLine(0, 0, 100, 50, '#112233', 2, '#00ff00'),
            new Ellipse(10, 20, 40, 60, 'arc', '#112233', 2, '#00ff00'),
            new Line(0, 0, 10, 10, '#112233', 2, '#00ff00'),
        ];
        await assertSameAsEditor(shapes);
    });

    it('自分自身と交差する閉じたパスの塗り', async () => {
        await assertSameAsEditor([new Path(star, true, '#000000', 2, '#ffcc00')]);
        await assertSameAsEditor([new Path(star, true, null, 2, '#ffcc00')]);
    });

    it('塗り・線なしと従来の図形の混在（描画順を保つ）', async () => {
        await assertSameAsEditor([
            new Rect(0, 0, 5, 5, '#111111', 1, '#aaaaaa'),
            new Line(0, 0, 10, 10, null),
            new Ellipse(10, 20, 40, 60, 'circle', null, 2, '#bbbbbb'),
            makeBezierLine(0, 0, 30, 30),
            new Path(square, true, '#444444', 3, '#cccccc'),
            new Ellipse(5, 5, 25, 15, 'arc', '#555555', 3, '#dddddd'),
            new Path(square, false, '#222222', 6),
            new Rect(0, 0, 5, 5, null, 2, null),
        ]);
    });
});

describe('CodeExporter.toModuleText: 塗りの規則（手で組み立てた描画要素）', () => {
    const points = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }];
    const polylineBase = { kind: 'polyline', id: 'p', points, strokeColor: null, strokeWidth: 2 };
    const ellipseBase = {
        kind: 'ellipse', id: 'e', x: 0, y: 0, radiusX: 5, radiusY: 5, startAngle: 0, endAngle: 6, strokeColor: null, strokeWidth: 2,
    };

    /**
     * 描画要素を書き出したJSの`draw`で描いた記録のうち、前置きとrestoreを除いた部分を返す。
     * @param {Array<object>} elements - 描画要素
     * @returns {Promise<Array<Array<*>>>} 記録
     */
    async function recordElements(elements) {
        const sprite = await importSprite(dataWithElements(elements));
        const log = recordExportedDraw(sprite);
        return log.slice(5, log.length - 1);
    }

    it('fillColorが文字列でない（数値・null・キーなし）要素は塗らない', async () => {
        const log = await recordElements([
            { ...polylineBase, closed: true, fillColor: 5 },
            { ...polylineBase, closed: true, fillColor: null },
            { ...polylineBase, closed: true },
            { ...ellipseBase, closed: true, fillColor: 5 },
            { ...ellipseBase, closed: true, fillColor: null },
            { ...ellipseBase, closed: true },
        ]);
        assert.deepStrictEqual(log, []);
    });

    it('closedがtrueでない（false・キーなし・"true"）polyline/ellipseも塗る（閉じない輪郭を始点と終点で結んで塗る）', async () => {
        const log = await recordElements([
            { ...polylineBase, closed: false, fillColor: '#00ff00' },
            { ...polylineBase, fillColor: '#00ff00' },
            { ...polylineBase, closed: 'true', fillColor: '#00ff00' },
            { ...ellipseBase, closed: false, fillColor: '#00ff00' },
            { ...ellipseBase, fillColor: '#00ff00' },
            { ...ellipseBase, closed: 'true', fillColor: '#00ff00' },
        ]);
        assert.equal(log.filter((e) => e[0] === 'fill').length, 6);
        assert.equal(log.filter((e) => e[0] === 'closePath').length, 0);
    });

    it('quadraticはfillColorが文字列でも塗らない（線ありなら線だけ）', async () => {
        const base = { kind: 'quadratic', id: 'q', points, strokeWidth: 2, closed: true, fillColor: '#00ff00' };
        assert.deepStrictEqual(await recordElements([{ ...base, strokeColor: null }]), []);
        const log = await recordElements([{ ...base, strokeColor: '#ff0000' }]);
        assert.equal(log.filter((e) => e[0] === 'fill').length, 0);
        assert.equal(log.filter((e) => e[0] === 'set:fillStyle').length, 0);
        assert.equal(log.filter((e) => e[0] === 'stroke').length, 1);
    });

    it('線なしで塗りだけのpolyline/ellipseは塗る（パス → fillStyle → fill()でstrokeなし）', async () => {
        const log = await recordElements([
            { ...polylineBase, closed: true, fillColor: '#00ff00' },
            { ...ellipseBase, closed: true, fillColor: '#0000ff' },
        ]);
        assert.deepStrictEqual(log, [
            ['beginPath'], ['moveTo', 0, 0], ['lineTo', 10, 0], ['lineTo', 10, 10], ['closePath'],
            ['set:fillStyle', '#00ff00'], ['fill'],
            ['beginPath'], ['ellipse', 0, 0, 5, 5, 0, 0, 6], ['closePath'],
            ['set:fillStyle', '#0000ff'], ['fill'],
        ]);
    });

    it('塗りと線の両方がある要素は塗り → 線の順', async () => {
        const log = await recordElements([{ ...polylineBase, closed: true, strokeColor: '#ff0000', fillColor: '#00ff00' }]);
        assert.deepStrictEqual(log.slice(5), [
            ['set:fillStyle', '#00ff00'], ['fill'],
            ['set:lineCap', 'butt'], ['set:lineJoin', 'miter'],
            ['set:strokeStyle', '#ff0000'], ['set:lineWidth', 2], ['stroke'],
            ['set:lineCap', 'butt'], ['set:lineJoin', 'miter'],
        ]);
    });

    it('塗りも線もない要素は何も呼ばない', async () => {
        const log = await recordElements([
            { ...polylineBase, closed: true },
            { ...polylineBase, closed: false },
        ]);
        assert.deepStrictEqual(log, []);
    });

    it('形の項目が足りない要素・未知のkindはfillColorがあっても何も呼ばない', async () => {
        const log = await recordElements([
            { ...polylineBase, points: [{ x: 0, y: 0 }], closed: true, strokeColor: '#ff0000', fillColor: '#00ff00' },
            { ...polylineBase, points: undefined, closed: true, fillColor: '#00ff00' },
            { ...ellipseBase, radiusX: -1, closed: true, fillColor: '#00ff00' },
            { ...ellipseBase, radiusY: undefined, closed: true, strokeColor: '#ff0000', fillColor: '#00ff00' },
            { kind: 'unknown-kind', id: 'u', closed: true, strokeColor: '#ff0000', strokeWidth: 2, fillColor: '#00ff00' },
        ]);
        assert.deepStrictEqual(log, []);
    });
});

describe('CodeExporter.toModuleText: 図形0個・規則', () => {
    it('図形0個ではsave・設定・restoreのみで、パスもstrokeも呼ばない', async () => {
        const sprite = await importSprite(SpriteSerializer.serialize([]));
        const log = recordExportedDraw(sprite);
        assert.deepStrictEqual(log, expectedExportLog([]));
        assert.equal(sprite.bounds, null);
        assert.deepEqual(sprite.elements, []);
    });

    it('strokeWidthの無い要素をlineWidth = 2で描く', async () => {
        const line = new Line(0, 0, 10, 10, '#000000', 2);
        line.strokeWidth = undefined;
        const sprite = await importSprite(SpriteSerializer.serialize([line]));
        const log = recordExportedDraw(sprite);
        assert.deepEqual(log.filter((entry) => entry[0] === 'set:lineWidth'), [['set:lineWidth', 2]]);
    });

    it('strokeWidthが正の有限の数値でない要素は2で描く', async () => {
        const base = { kind: 'polyline', id: 'x', points: [{ x: 0, y: 0 }, { x: 1, y: 1 }], closed: false, strokeColor: '#000000' };
        const sprite = await importSprite(dataWithElements([
            { ...base, strokeWidth: 0 },
            { ...base, strokeWidth: -3 },
            { ...base, strokeWidth: Number.NaN },
            { ...base, strokeWidth: '5' },
            { ...base, strokeWidth: 6 },
        ]));
        const widths = recordExportedDraw(sprite).filter((e) => e[0] === 'set:lineWidth').map((e) => e[1]);
        assert.deepEqual(widths, [2, 2, 2, 2, 6]);
    });

    it('未知のkindの要素を描かない', async () => {
        const sprite = await importSprite(dataWithElements([
            { kind: 'unknown-kind', id: 'u', strokeColor: '#000000', strokeWidth: 2 },
        ]));
        assert.deepStrictEqual(recordExportedDraw(sprite), expectedExportLog([]));
    });

    it('strokeColorが文字列でない要素は線を描かない（線のパスとstroke()を呼ばない）', async () => {
        const sprite = await importSprite(dataWithElements([
            { kind: 'polyline', id: 'p', points: [{ x: 0, y: 0 }, { x: 1, y: 1 }], closed: false, strokeColor: 5, strokeWidth: 2 },
            { kind: 'quadratic', id: 'q', points: [{ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 0 }], strokeWidth: 2 },
            { kind: 'ellipse', id: 'e', x: 0, y: 0, radiusX: 1, radiusY: 1, startAngle: 0, endAngle: 6, closed: true, strokeColor: null, strokeWidth: 2 },
        ]));
        assert.deepStrictEqual(recordExportedDraw(sprite), expectedExportLog([]));
    });

    it('形の項目が足りない要素は描かない', async () => {
        const color = { strokeColor: '#000000', strokeWidth: 2 };
        const sprite = await importSprite(dataWithElements([
            { kind: 'polyline', id: 'a', points: [{ x: 0, y: 0 }], closed: false, ...color },
            { kind: 'polyline', id: 'b', closed: false, ...color },
            { kind: 'quadratic', id: 'c', points: [{ x: 0, y: 0 }, { x: 1, y: 1 }], ...color },
            { kind: 'ellipse', id: 'd', x: 0, y: 0, radiusX: -1, radiusY: 1, startAngle: 0, endAngle: 1, closed: false, ...color },
            { kind: 'ellipse', id: 'e', x: 0, y: 0, radiusX: Number.NaN, radiusY: 1, startAngle: 0, endAngle: 1, closed: false, ...color },
            { kind: 'ellipse', id: 'f', x: 0, y: 0, radiusX: 1, startAngle: 0, endAngle: 1, closed: false, ...color },
        ]));
        assert.deepStrictEqual(recordExportedDraw(sprite), expectedExportLog([]));
    });

    it('未知のキーは無視して描く', async () => {
        const sprite = await importSprite({
            ...dataWithElements([
                { kind: 'polyline', id: 'a', points: [{ x: 0, y: 0 }, { x: 1, y: 1 }], closed: false, strokeColor: '#000000', strokeWidth: 2, extra: 1 },
            ]),
            futureKey: 'x',
        });
        const log = recordExportedDraw(sprite);
        assert.deepStrictEqual(log.filter((e) => e[0] === 'stroke').length, 1);
    });

    it('drawの途中で例外が出てもrestoreを呼ぶ', async () => {
        const sprite = await importSprite(SpriteSerializer.serialize([new Line(0, 0, 10, 10)]));
        const { ctx, log } = createRecordingCtx();
        ctx.moveTo = () => {
            throw new Error('boom');
        };
        assert.throws(() => sprite.draw(ctx), /boom/);
        assert.equal(log[log.length - 1][0], 'restore');
    });
});

describe('CodeExporter.toModuleText: 利用者の入力の埋め込み', () => {
    it('strokeColorに引用符・</script>・改行・U+2028等を含めてもコードとして解釈されず、値がそのまま戻る', async () => {
        const nasty = '"\'`${1+1}\\</script>\n\r  */ };globalThis.__pwned = 1; //';
        const line = new Line(0, 0, 10, 10, nasty, 2);
        const sprite = await importSprite(SpriteSerializer.serialize([line]));
        assert.equal(sprite.elements[0].strokeColor, nasty);
        const legacy = await importSprite({ ...SpriteSerializer.serialize([line]), source: DocumentSerializer.serialize([line]) });
        assert.equal(legacy.source.shapes[0].strokeColor, nasty);
        assert.equal(globalThis.__pwned, undefined);
        const strokeStyles = recordExportedDraw(sprite).filter((e) => e[0] === 'set:strokeStyle');
        assert.deepEqual(strokeStyles, [['set:strokeStyle', nasty]]);
    });
});

/**
 * 5種の図形（line・2点の曲線のパス・rect・circle・arc）を含む図形一式を作る。
 * @returns {Array<object>} 図形
 */
function sampleShapesOfAllKinds() {
    return [
        new Line(1, 2, 30, 40, '#ff0000', 5),
        makeBezierLine(0, 0, 100, 50, '#00ff00', 3),
        new Rect(10, 20, 50, 80, '#0000ff', 4),
        new Ellipse(10, 20, 40, 60, 'circle', '#123456', 4),
        new Ellipse(10, 20, 40, 60, 'arc', '#abcdef', 1),
    ];
}

/**
 * スプライトデータについて、`toModuleText`の出力（または変換後のテキスト）から取り出した値が`stringify`のJSONの値と一致することを確かめる。
 * @param {object} data - スプライトデータ
 * @param {function(string): string} [transform] - 出力テキストへ加える変換（省略時はそのまま）
 * @returns {void}
 */
function assertExtractsSameValue(data, transform = (text) => text) {
    const extracted = CodeExporter.extractSpriteDataText(transform(CodeExporter.toModuleText(data)));
    assert.equal(typeof extracted, 'string');
    assert.deepStrictEqual(JSON.parse(extracted), JSON.parse(SpriteSerializer.stringify(data)));
}

describe('CodeExporter.extractSpriteDataText', () => {
    it('toModuleTextの出力から取り出したJSONが、stringifyのJSONと同じ値になる（5種の図形・図形0個）', () => {
        assertExtractsSameValue(SpriteSerializer.serialize(sampleShapesOfAllKinds()));
        assertExtractsSameValue(SpriteSerializer.serialize([]));
    });

    it('CRLFへ変えた出力からも同じ値が取り出せる', () => {
        const crlf = (text) => text.replace(/\n/g, '\r\n');
        assertExtractsSameValue(SpriteSerializer.serialize(sampleShapesOfAllKinds()), crlf);
        assertExtractsSameValue(SpriteSerializer.serialize([]), crlf);
    });

    it('CRのみの改行へ変えた出力からも同じ値が取り出せる', () => {
        assertExtractsSameValue(SpriteSerializer.serialize(sampleShapesOfAllKinds()), (text) => text.replace(/\n/g, '\r'));
    });

    it('strokeColorに;・};・改行・const spriteData = ・U+2028等を含めても同じ値が戻る', () => {
        const nasty = ';\n};\r\nconst spriteData = ;\n  "\'`${1}\;\n';
        const data = SpriteSerializer.serialize([new Line(0, 0, 10, 10, nasty, 2), new Rect(0, 0, 5, 5, 'a;\nb', 1)]);
        assertExtractsSameValue(data);
        assertExtractsSameValue(data, (text) => text.replace(/\n/g, '\r\n'));
        const extracted = CodeExporter.extractSpriteDataText(CodeExporter.toModuleText(data));
        assert.equal(JSON.parse(extracted).elements[0].strokeColor, nasty);
    });

    it('取り出せないテキストはnullを返し、例外を投げない', () => {
        assert.equal(CodeExporter.extractSpriteDataText('export default {};\n'), null);
        assert.equal(CodeExporter.extractSpriteDataText('任意のテキスト'), null);
        assert.equal(CodeExporter.extractSpriteDataText(''), null);
        assert.equal(CodeExporter.extractSpriteDataText('const spriteData = {"a": 1}'), null);
        assert.equal(CodeExporter.extractSpriteDataText('// c\nconst spriteData = {"a": 1};'), null);
        assert.equal(CodeExporter.extractSpriteDataText('x const spriteData = {};\n'), null);
        assert.equal(CodeExporter.extractSpriteDataText(undefined), null);
        assert.equal(CodeExporter.extractSpriteDataText(null), null);
        assert.equal(CodeExporter.extractSpriteDataText(123), null);
        assert.equal(CodeExporter.extractSpriteDataText({}), null);
    });
});

/**
 * 頂点を通る曲線（一様なCatmull-Romを3次ベジェに直した形）になる、`'bezier'`と`'line'`の区間の並びを作る。
 * 曲がる区間の前後の区間が曲がる区間なら、その頂点を前後の点として使い、そうでなければ折り返した仮の点を使う。
 * 角の点（`corners[k] === true`の頂点k）では、両側の連なりを切る（その側は折り返した仮の点）。
 * @param {Array<{x: number, y: number}>} points - 頂点
 * @param {boolean} closed - 閉じたパスか
 * @param {Array<string>|boolean} [kinds] - 区間ごとの種類（`'bezier'`なら曲がる区間、それ以外は`'line'`）。省く・`true`なら全区間が`'bezier'`
 * @param {boolean[]} [corners] - 頂点ごとの角の点の印（省くと角なし）
 * @returns {Array<{kind: string, control1?: {x: number, y: number}, control2?: {x: number, y: number}}>} 区間の並び（開いたパスn−1・閉じたパスn個）
 */
function curveSegments(points, closed, kinds = true, corners = []) {
    const n = points.length;
    const m = closed ? n : n - 1;
    const curve = Array.from({ length: m }, (_, i) => kinds === true || kinds[i] === 'bezier');
    return curve.map((isCurve, i) => {
        if (!isCurve) return { kind: 'line' };
        const a = points[i];
        const b = points[(i + 1) % n];
        const prev = closed ? (i - 1 + m) % m : i - 1;
        const next = closed ? (i + 1) % m : i + 1;
        const q0 = prev >= 0 && prev !== i && curve[prev] && corners[i] !== true ? points[prev] : { x: 2 * a.x - b.x, y: 2 * a.y - b.y };
        const q3 = next < m && next !== i && curve[next] && corners[(i + 1) % n] !== true ? points[(next + 1) % n] : { x: 2 * b.x - a.x, y: 2 * b.y - a.y };
        return {
            kind: 'bezier',
            control1: { x: a.x + (b.x - q0.x) / 6, y: a.y + (b.y - q0.y) / 6 },
            control2: { x: b.x - (q3.x - a.x) / 6, y: b.y - (q3.y - a.y) / 6 },
        };
    });
}

describe('CodeExporter.toModuleText: 見た目の一致（曲線のパス）', () => {
    const pts = [{ x: 0, y: 0 }, { x: 100, y: 20 }, { x: 150, y: 100 }, { x: 40, y: 120 }];

    /**
     * 区間の種類を指定して`Path`を作る（`fromJSON`で混在させる）。
     * @param {Array<{x: number, y: number}>} points - 頂点
     * @param {boolean} closed - 閉じるか
     * @param {Array<string>} kinds - 区間ごとの種類
     * @param {string|null} fillColor - 塗り色
     * @returns {Path} 作ったパス
     */
    function makeMixed(points, closed, kinds, fillColor) {
        return Path.fromJSON({
            type: 'path', id: 'm', points, closed, segments: curveSegments(points, closed, kinds),
            strokeColor: '#112233', strokeWidth: 3, fillColor,
        });
    }

    it('開いた曲線のパス', async () => {
        const path = new Path(pts, false, '#ff0000', 4, null, curveSegments(pts, false));
        await assertSameAsEditor([path]);
        assert.ok(recordEditorDraw([path]).some((entry) => entry[0] === 'bezierCurveTo'));
    });

    it('閉じた全区間曲線のパス', async () => {
        await assertSameAsEditor([new Path(pts, true, '#00ff00', 2, null, curveSegments(pts, true))]);
    });

    it('塗った閉じた曲線のパス', async () => {
        const path = new Path(pts, true, '#00ff00', 2, '#abcdef', curveSegments(pts, true));
        await assertSameAsEditor([path]);
        assert.ok(recordEditorDraw([path]).some((entry) => entry[0] === 'fill'));
    });

    it('線なしで塗りだけの曲線のパス', async () => {
        await assertSameAsEditor([new Path(pts, true, null, 2, '#abcdef', curveSegments(pts, true))]);
    });

    it('直線と曲線の混在（閉じる区間が直線）', async () => {
        const path = makeMixed(pts, true, ['bezier', 'line', 'bezier', 'line'], '#fedcba');
        await assertSameAsEditor([path]);
        const names = recordEditorDraw([path]).map((entry) => entry[0]);
        assert.equal(names.filter((name) => name === 'lineTo').length, 1);
    });

    it('直線と曲線の混在（閉じる区間が曲線）', async () => {
        await assertSameAsEditor([makeMixed(pts, true, ['line', 'bezier', 'line', 'bezier'], null)]);
    });

    it('区間の種類の配列で作った直線と曲線が混ざる開いたパス（つなぎ目が角・なめらか）（Phase 09-01b）', async () => {
        const points = [{ x: 0, y: 0 }, { x: 40, y: 60 }, { x: 80, y: 0 }, { x: 120, y: 70 }, { x: 160, y: 10 }];
        const path = new Path(points, false, '#112233', 3, null, curveSegments(points, false, ['line', 'bezier', 'bezier', 'line']));
        await assertSameAsEditor([path]);
        const names = recordEditorDraw([path]).map((entry) => entry[0]);
        assert.equal(names.filter((name) => name === 'lineTo').length, 2);
        assert.equal(names.filter((name) => name === 'bezierCurveTo').length, 2);
    });

    it('頂点を動かした曲線のパス', async () => {
        const path = new Path(pts, false, '#123456', 2, null, curveSegments(pts, false));
        path.setVertex(1, 90, 60);
        await assertSameAsEditor([path]);
    });

    it('既存の図形との混在（描画順を保つ）', async () => {
        await assertSameAsEditor([
            new Rect(0, 0, 5, 5, '#111111', 1),
            new Path(pts, true, '#222222', 6, '#999999', curveSegments(pts, true)),
            new Line(0, 0, 10, 10, '#333333', 7),
            new Path(pts, true, '#444444', 3),
            makeBezierLine(0, 0, 30, 30),
        ]);
    });
});

describe('CodeExporter.toModuleText: bezierPathの規則（手で組み立てた描画要素）', () => {
    const points = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }];
    const cubic = { kind: 'cubic', control1: { x: 1, y: 1 }, control2: { x: 2, y: 2 } };
    const base = { kind: 'bezierPath', id: 'b', points, strokeColor: '#000000', strokeWidth: 2, fillColor: '#00ff00' };

    /**
     * 描画要素を書き出したJSの`draw`で描いた記録のうち、前置きとrestoreを除いた部分を返す。
     * @param {Array<object>} elements - 描画要素
     * @returns {Promise<Array<Array<*>>>} 記録
     */
    async function recordElements(elements) {
        const sprite = await importSprite(dataWithElements(elements));
        const log = recordExportedDraw(sprite);
        return log.slice(5, log.length - 1);
    }

    it('形の項目が足りない要素は何も呼ばない', async () => {
        const log = await recordElements([
            { ...base, points: [{ x: 0, y: 0 }], closed: false, segments: [] },
            { ...base, closed: false, segments: [cubic] },
            { ...base, closed: true, segments: [cubic, cubic] },
            { ...base, closed: false, segments: [cubic, { kind: 'unknown' }] },
            { ...base, closed: false, segments: [cubic, { kind: 'cubic', control2: { x: 1, y: 1 } }] },
            { ...base, closed: false, segments: [cubic, null] },
            { ...base, closed: false },
        ]);
        assert.deepStrictEqual(log, []);
    });

    it('closedがtrueでなくても塗る（始点と終点を結んだ形。closePathなし）・線は開いたまま描く', async () => {
        const log = await recordElements([{ ...base, closed: false, segments: [cubic, { kind: 'line' }] }]);
        assert.ok(log.some((entry) => entry[0] === 'fill'));
        assert.ok(!log.some((entry) => entry[0] === 'closePath'));
        assert.ok(log.some((entry) => entry[0] === 'stroke'));
    });

    it('closedがtrueなら塗り、閉じる区間がlineならlineToなしでclosePath', async () => {
        const log = await recordElements([{ ...base, closed: true, segments: [cubic, { kind: 'line' }, { kind: 'line' }] }]);
        assert.deepStrictEqual(log.slice(0, 6), [
            ['beginPath'],
            ['moveTo', 0, 0],
            ['bezierCurveTo', 1, 1, 2, 2, 10, 0],
            ['lineTo', 10, 10],
            ['closePath'],
            ['set:fillStyle', '#00ff00'],
        ]);
    });
});

describe('CodeExporter.toModuleText: 見た目の一致（ヒゲが一直線でない点を含むパス。Phase 09-02a）', () => {
    const pts = [{ x: 0, y: 0 }, { x: 100, y: 20 }, { x: 150, y: 100 }, { x: 40, y: 120 }];

    it('開いたパス', async () => {
        const path = new Path(pts, false, '#ff0000', 4, null, curveSegments(pts, false, true, [false, true, true, false]));
        await assertSameAsEditor([path]);
        assert.ok(recordEditorDraw([path]).some((entry) => entry[0] === 'bezierCurveTo'));
    });

    it('閉じたパス', async () => {
        await assertSameAsEditor([new Path(pts, true, '#00ff00', 2, null, curveSegments(pts, true, true, [true, false, false, true]))]);
    });

    it('塗りありの閉じたパス', async () => {
        await assertSameAsEditor([new Path(pts, true, '#112233', 2, '#abcdef', curveSegments(pts, true, true, [false, true, false, false]))]);
    });

    it('ヒゲが一直線でない点で描画命令が一直線の場合と変わる', () => {
        const plain = new Path(pts, false, '#ff0000', 4, null, curveSegments(pts, false));
        const cornered = new Path(pts, false, '#ff0000', 4, null, curveSegments(pts, false, true, [false, true, false, false]));
        assert.notDeepStrictEqual(recordEditorDraw([cornered]), recordEditorDraw([plain]));
    });
});

describe('CodeExporter.toModuleText: ellipseのrotation（Phase 10-02）', () => {
    const ellipseBase = {
        kind: 'ellipse', id: 'e', x: 10, y: 20, radiusX: 5, radiusY: 3, startAngle: 0, endAngle: 6, closed: false, strokeColor: '#ff0000', strokeWidth: 2,
    };

    /**
     * 描画要素を書き出したJSの`draw`で描いた記録のうち、`ellipse`の呼び出しだけを返す。
     * @param {Array<object>} elements - 描画要素
     * @returns {Promise<Array<Array<*>>>} `ellipse`の呼び出しの記録
     */
    async function recordEllipseCalls(elements) {
        const sprite = await importSprite(dataWithElements(elements));
        return recordExportedDraw(sprite).filter((entry) => entry[0] === 'ellipse');
    }

    it('rotationを有限の数値の要素は、そのままctx.ellipseの第5引数へ渡す', async () => {
        const calls = await recordEllipseCalls([{ ...ellipseBase, rotation: 0.5 }, { ...ellipseBase, rotation: -2 }]);
        assert.deepEqual(calls, [['ellipse', 10, 20, 5, 3, 0.5, 0, 6], ['ellipse', 10, 20, 5, 3, -2, 0, 6]]);
    });

    it('rotationが無い・数値でない要素は0を渡す', async () => {
        const calls = await recordEllipseCalls([
            { ...ellipseBase },
            { ...ellipseBase, rotation: undefined },
            { ...ellipseBase, rotation: Number.NaN },
            { ...ellipseBase, rotation: '1' },
            { ...ellipseBase, rotation: null },
        ]);
        assert.deepEqual(calls, Array.from({ length: 5 }, () => ['ellipse', 10, 20, 5, 3, 0, 0, 6]));
    });

    it('回した円・弧の見た目がエディタのEllipse.drawと一致する', async () => {
        const rotate = (shape, angle) => shape.createTransformed({
            a: Math.cos(angle), b: Math.sin(angle), c: -Math.sin(angle), d: Math.cos(angle), e: 5, f: 7,
        });
        const circle = rotate(new Ellipse(10, 20, 40, 50, 'circle', '#123456', 4, '#ffcc00'), Math.PI / 4);
        const arc = rotate(new Ellipse(10, 20, 40, 60, 'arc', '#abcdef', 1), 1);
        const quarter = rotate(new Ellipse(10, 20, 40, 60, 'arc', '#abcdef', 1), Math.PI / 2);
        await assertSameAsEditor([circle, arc, quarter]);
    });
});

describe('CodeExporter.toModuleText: 線の位置の見た目の一致', () => {
    const points = [{ x: 0, y: 0 }, { x: 40, y: 0 }, { x: 40, y: 30 }, { x: 0, y: 30 }];
    const pathWith = (position, fillColor, curved = false) => new Path(points, true, '#112233', 3, fillColor,
        curved ? curveSegments(points, true) : undefined, position);
    for (const position of ['inside', 'outside']) {
        it(`${position}の四角・円・閉じたパス・閉じた曲線のパス（塗りあり・なし）がエディタと一致する`, async () => {
            await assertSameAsEditor([
                new Rect(0, 0, 40, 30, '#112233', 3, '#abcdef', position),
                new Rect(0, 0, 40, 30, '#112233', 3, null, position),
                new Ellipse(5, 5, 45, 35, 'circle', '#112233', 3, '#abcdef', position),
                new Ellipse(5, 5, 45, 35, 'circle', '#112233', 3, null, position),
                pathWith(position, '#abcdef'),
                pathWith(position, null),
                pathWith(position, '#abcdef', true),
                pathWith(position, null, true),
            ]);
        });

        it(`${position}の半透明の線の色でもエディタと一致する`, async () => {
            await assertSameAsEditor([
                new Rect(0, 0, 40, 30, 'rgba(10, 20, 30, 0.5)', 4, '#abcdef', position),
                new Ellipse(5, 5, 45, 35, 'circle', 'rgba(10, 20, 30, 0.5)', 4, null, position),
            ]);
        });
    }

    it('中央・開いた線との混在でもエディタと一致する', async () => {
        await assertSameAsEditor([
            new Rect(0, 0, 40, 30, '#112233', 3, '#abcdef', 'inside'),
            new Rect(0, 0, 40, 30, '#112233', 3, '#abcdef', 'center'),
            new Line(0, 0, 50, 50, '#112233', 3),
            new Ellipse(5, 5, 45, 35, 'circle', '#112233', 3, null, 'outside'),
            makeBezierLine(0, 0, 100, 50, '#112233', 3),
            new Path(points, false, '#112233', 3),
        ]);
    });

    describe('手で組み立てた描画要素', () => {
        const base = { kind: 'polyline', points, closed: true, strokeColor: '#112233', strokeWidth: 3, fillColor: null };
        const draw = async (extra) => recordExportedDraw(await importSprite(dataWithElements([{ ...base, ...extra }])));
        const names = (log) => log.map((entry) => entry[0]);

        it('strokePositionが\'center\'・未知の値・キーなしは中央の命令（clip・rectを呼ばない）', async () => {
            const expected = await draw({});
            for (const extra of [{ strokePosition: 'center' }, { strokePosition: 'unknown' }, { strokePosition: null }]) {
                assert.deepStrictEqual(await draw(extra), expected);
            }
            assert.ok(!names(expected).includes('clip'));
            assert.ok(!names(expected).includes('rect'));
            assert.deepStrictEqual(expected.slice(-8, -1), [
                ['set:lineCap', 'butt'], ['set:lineJoin', 'miter'],
                ['set:strokeStyle', '#112233'], ['set:lineWidth', 3], ['stroke'],
                ['set:lineCap', 'butt'], ['set:lineJoin', 'miter'],
            ]);
        });

        it('\'inside\'はclip()（引数なし）で太さの2倍の線', async () => {
            const log = await draw({ strokePosition: 'inside' });
            assert.deepStrictEqual(log.slice(-9, -1), [
                ['save'], ['clip'], ['set:lineCap', 'butt'], ['set:lineJoin', 'miter'], ['set:strokeStyle', '#112233'], ['set:lineWidth', 6], ['stroke'], ['restore'],
            ]);
        });

        it('\'outside\'はrectの引数が-1e6, -1e6, 2e6, 2e6で、clip(evenodd)・beginPathの後に輪郭をもう一度組み立てる', async () => {
            const log = await draw({ strokePosition: 'outside' });
            const rectIndex = names(log).indexOf('rect');
            assert.deepStrictEqual(log[rectIndex], ['rect', -1e6, -1e6, 2e6, 2e6]);
            assert.deepStrictEqual(log[rectIndex - 1], ['save']);
            assert.deepStrictEqual(log[rectIndex + 1], ['clip', 'evenodd']);
            assert.deepStrictEqual(log[rectIndex + 2], ['beginPath']);
            assert.deepStrictEqual(log.slice(rectIndex + 3, rectIndex + 8), [
                ['moveTo', 0, 0], ['lineTo', 40, 0], ['lineTo', 40, 30], ['lineTo', 0, 30], ['closePath'],
            ]);
            assert.deepStrictEqual(log.slice(-7, -1), [
                ['set:lineCap', 'butt'], ['set:lineJoin', 'miter'], ['set:strokeStyle', '#112233'], ['set:lineWidth', 6], ['stroke'], ['restore'],
            ]);
        });
    });
});

describe('CodeExporter.toModuleText: 線の端・角の見た目の一致', () => {
    const points = [{ x: 0, y: 0 }, { x: 40, y: 0 }, { x: 40, y: 30 }, { x: 0, y: 30 }];
    const capJoin = { strokeCap: 'round', strokeJoin: 'bevel' };
    const square = { strokeCap: 'square', strokeJoin: 'round' };

    it('初期値でない端・角の5種類の図形（中央）がエディタと一致する', async () => {
        await assertSameAsEditor([
            new Rect(0, 0, 40, 30, '#112233', 3, '#abcdef', 'center', capJoin),
            new Ellipse(5, 5, 45, 35, 'circle', '#112233', 3, null, 'center', square),
            new Ellipse(5, 5, 45, 35, 'arc', '#112233', 3, null, 'center', capJoin),
            new Path(points, false, '#112233', 3, null, undefined, 'center', capJoin),
            new Path(points, true, '#112233', 3, '#abcdef', curveSegments(points, true), 'center', square),
            new Line(0, 0, 50, 50, '#112233', 3, null, capJoin),
            makeBezierLine(0, 0, 100, 50, '#112233', 3, null, square),
        ]);
    });

    for (const position of ['inside', 'outside']) {
        it(`${position}の閉じた図形の端・角がエディタと一致する`, async () => {
            await assertSameAsEditor([
                new Rect(0, 0, 40, 30, '#112233', 3, '#abcdef', position, capJoin),
                new Ellipse(5, 5, 45, 35, 'circle', '#112233', 3, null, position, square),
                new Path(points, true, '#112233', 3, null, undefined, position, capJoin),
            ]);
        });
    }

    it('初期値の図形との混在でも、前の図形の端・角が後ろへ残らない', async () => {
        await assertSameAsEditor([
            new Line(0, 0, 50, 50, '#112233', 3, null, capJoin),
            new Line(0, 0, 50, 50, '#112233', 3),
            new Rect(0, 0, 40, 30, '#112233', 3, null, 'inside', square),
            new Rect(0, 0, 40, 30, '#112233', 3),
            new Ellipse(5, 5, 45, 35, 'circle', '#112233', 3, null, 'outside', capJoin),
            makeBezierLine(0, 0, 100, 50, '#112233', 3),
        ]);
    });

    describe('手で組み立てた描画要素', () => {
        const base = { kind: 'polyline', points, closed: false, strokeColor: '#112233', strokeWidth: 3 };
        const caps = async (extra) => {
            const log = recordExportedDraw(await importSprite(dataWithElements([{ ...base, ...extra }])));
            return log.filter((e) => e[0] === 'set:lineCap' || e[0] === 'set:lineJoin').slice(2);
        };

        it('受理する値はそのまま設定し、中央の後に butt・miter へ戻す', async () => {
            assert.deepStrictEqual(await caps({ strokeCap: 'square', strokeJoin: 'round' }), [
                ['set:lineCap', 'square'], ['set:lineJoin', 'round'], ['set:lineCap', 'butt'], ['set:lineJoin', 'miter'],
            ]);
            assert.deepStrictEqual(await caps({ strokeCap: 'round', strokeJoin: 'bevel' }), [
                ['set:lineCap', 'round'], ['set:lineJoin', 'bevel'], ['set:lineCap', 'butt'], ['set:lineJoin', 'miter'],
            ]);
        });

        it('未知の値・キーなし・相手の値は butt・miter を設定する', async () => {
            const initial = [['set:lineCap', 'butt'], ['set:lineJoin', 'miter'], ['set:lineCap', 'butt'], ['set:lineJoin', 'miter']];
            for (const extra of [{}, { strokeCap: 'Round', strokeJoin: 'x' }, { strokeCap: null, strokeJoin: null }, { strokeCap: 'miter', strokeJoin: 'square' }]) {
                assert.deepStrictEqual(await caps(extra), initial);
            }
        });
    });
});
