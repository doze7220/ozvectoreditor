/**
 * 責務: CodeExporterが書き出すJSの`draw`の`compoundPath`（複数の輪郭を`evenodd`で塗る1つの要素）の描き方を、
 * 動的importと描画命令を記録する偽のctxで検証し、エディタの`drawCompoundPath`の命令と揃っていることを確かめる（線の位置の内側・外側を含む）。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CodeExporter } from '../../../js/common/io/CodeExporter.js';
import { SpriteSerializer } from '../../../js/common/io/SpriteSerializer.js';
import { drawCompoundPath } from '../../../js/common/core/CompoundPathRenderer.js';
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
 * @returns {{ctx: object, log: Array<Array<*>>}} 偽のctxと記録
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
 * 書き出しの`draw`が出すはずの記録（前置きの設定・中身・restore）を作る。
 * @param {Array<Array<*>>} body - 要素の描画の記録
 * @returns {Array<Array<*>>} 期待する記録
 */
function expectedExportLog(body) {
    return [
        ['save'],
        ['set:lineCap', 'butt'],
        ['set:lineJoin', 'miter'],
        ['set:miterLimit', 10],
        ['setLineDash', []],
        ...body,
        ['restore'],
    ];
}

/**
 * 描画要素を書き出したJSの`draw`で描いた記録を返す。
 * @param {object[]} elements - 描画要素
 * @returns {Promise<Array<Array<*>>>} 記録
 */
async function recordExported(elements) {
    const data = SpriteSerializer.serialize([]);
    data.elements = elements;
    const sprite = await importSprite(data);
    const { ctx, log } = createRecordingCtx();
    sprite.draw(ctx);
    return log;
}

/**
 * 図形の`toDrawElement()`からスタイルのキー（線の位置を含む）を除いた輪郭を作る。
 * @param {object} shape - 図形
 * @returns {object} 輪郭
 */
function outlineOf(shape) {
    const { strokeColor, strokeWidth, strokePosition, strokeCap, strokeJoin, fillColor, ...outline } = shape.toDrawElement();
    return outline;
}

/**
 * 同じ複合パスを、エディタの`drawCompoundPath`と書き出したJSの`draw`で描いて記録が一致することを確かめる。
 * @param {object[]} shapes - 中の図形
 * @param {{strokeColor: *, strokeWidth: *, strokePosition: *, fillColor: *}} style - 複合パスのスタイル
 * @returns {Promise<Array<Array<*>>>} 書き出したJSの`draw`の記録（前置きを除く本体）
 */
async function assertSameAsRenderer(shapes, style) {
    const editor = createRecordingCtx();
    drawCompoundPath(editor.ctx, { shapes, style });
    const element = { kind: 'compoundPath', outlines: shapes.map(outlineOf), ...style };
    const exported = await recordExported([element]);
    assert.deepStrictEqual(exported, expectedExportLog(editor.log));
    return editor.log;
}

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

const STYLE = { strokeColor: '#112233', strokeWidth: 3, strokeCap: 'butt', strokeJoin: 'miter', fillColor: '#abcdef' };
const square = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }];

describe('CodeExporter: compoundPathの命令の順（エディタのdrawCompoundPathと同じ）', () => {
    it('円と円（同心の穴）', async () => {
        const log = await assertSameAsRenderer([
            new Ellipse(50, 50, 90, 50, 'circle'),
            new Ellipse(50, 50, 70, 50, 'circle'),
        ], STYLE);
        assert.deepStrictEqual(log.map((entry) => entry[0]), [
            'beginPath', 'moveTo', 'ellipse', 'closePath', 'moveTo', 'ellipse', 'closePath',
            'set:fillStyle', 'fill', 'set:lineCap', 'set:lineJoin', 'set:strokeStyle', 'set:lineWidth', 'stroke', 'set:lineCap', 'set:lineJoin',
        ]);
        assert.deepStrictEqual(log[log.findIndex((entry) => entry[0] === 'fill')], ['fill', 'evenodd']);
    });

    it('弧', async () => {
        await assertSameAsRenderer([new Ellipse(10, 20, 40, 60, 'arc'), new Rect(0, 0, 5, 5)], STYLE);
    });

    it('矩形と矩形', async () => {
        await assertSameAsRenderer([new Rect(0, 0, 100, 100), new Rect(20, 20, 60, 60)], STYLE);
    });

    it('2点の曲線のパスと直線の組み合わせ', async () => {
        await assertSameAsRenderer([makeBezierLine(0, 0, 100, 50), new Line(0, 0, 50, 50), new Rect(5, 5, 30, 30)], STYLE);
    });

    it('パス（開いた・閉じた・曲線）', async () => {
        const pts = [{ x: 0, y: 0 }, { x: 100, y: 20 }, { x: 80, y: 90 }, { x: 10, y: 60 }];
        await assertSameAsRenderer([
            new Path(square, false),
            new Path(square, true),
            new Path(pts, true, '#000000', 2, null, curveSegments(pts, true)),
            new Path(pts, false, '#000000', 2, null, curveSegments(pts, false)),
        ], STYLE);
    });

    it('塗りなし（線だけ。fillStyleもfillも出ない）', async () => {
        const log = await assertSameAsRenderer([new Rect(0, 0, 10, 10), new Rect(2, 2, 6, 6)], { ...STYLE, fillColor: null });
        assert.equal(log.some((entry) => entry[0] === 'fill' || entry[0] === 'set:fillStyle'), false);
        assert.equal(log.some((entry) => entry[0] === 'stroke'), true);
    });

    it('線なし（塗りだけ。strokeStyle・lineWidth・strokeが出ない）', async () => {
        const log = await assertSameAsRenderer([new Rect(0, 0, 10, 10), new Rect(2, 2, 6, 6)], { ...STYLE, strokeColor: null });
        assert.equal(log.some((entry) => entry[0] === 'stroke' || entry[0] === 'set:strokeStyle'), false);
        assert.equal(log.some((entry) => entry[0] === 'fill'), true);
    });

    it('塗りも線も無ければ何も描かない（beginPathも出ない）', async () => {
        const log = await recordExported([{
            kind: 'compoundPath', outlines: [outlineOf(new Rect(0, 0, 10, 10))], strokeColor: null, strokeWidth: 2, fillColor: null,
        }]);
        assert.deepStrictEqual(log, expectedExportLog([]));
    });

    it('回した楕円の輪郭は始点（回転を掛けた位置）へmoveToしてからellipseを呼ぶ', async () => {
        const rotation = 0.5;
        const outline = {
            kind: 'ellipse', x: 10, y: 20, radiusX: 40, radiusY: 20, rotation, startAngle: 0.3, endAngle: 5, closed: false,
        };
        const log = await recordExported([{ kind: 'compoundPath', outlines: [outline], strokeColor: '#000000', strokeWidth: 2, fillColor: '#ffffff' }]);
        const ex = 40 * Math.cos(0.3);
        const ey = 20 * Math.sin(0.3);
        const startX = 10 + ex * Math.cos(rotation) - ey * Math.sin(rotation);
        const startY = 20 + ex * Math.sin(rotation) + ey * Math.cos(rotation);
        assert.deepStrictEqual(log, expectedExportLog([
            ['beginPath'],
            ['moveTo', startX, startY],
            ['ellipse', 10, 20, 40, 20, rotation, 0.3, 5],
            ['set:fillStyle', '#ffffff'],
            ['fill', 'evenodd'],
            ['set:lineCap', 'butt'],
            ['set:lineJoin', 'miter'],
            ['set:strokeStyle', '#000000'],
            ['set:lineWidth', 2],
            ['stroke'],
            ['set:lineCap', 'butt'],
            ['set:lineJoin', 'miter'],
        ]));
    });

    it('rotationが無い楕円の輪郭は0として描く', async () => {
        const outline = { kind: 'ellipse', x: 10, y: 20, radiusX: 40, radiusY: 20, startAngle: 0, endAngle: 6, closed: true };
        const log = await recordExported([{ kind: 'compoundPath', outlines: [outline], strokeColor: '#000000', strokeWidth: 2, fillColor: null }]);
        assert.deepStrictEqual(log.slice(5, 9), [['beginPath'], ['moveTo', 50, 20], ['ellipse', 10, 20, 40, 20, 0, 0, 6], ['closePath']]);
    });

    it('開いた輪郭も（closedによらず）塗る。線は開いたまま', async () => {
        const log = await recordExported([{
            kind: 'compoundPath',
            outlines: [{ kind: 'polyline', points: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }], closed: false }],
            strokeColor: '#000000', strokeWidth: 2, fillColor: '#ff0000',
        }]);
        const names = log.map((entry) => entry[0]);
        assert.equal(names.includes('closePath'), false);
        assert.deepStrictEqual(log.find((entry) => entry[0] === 'fill'), ['fill', 'evenodd']);
    });

    it('strokeWidthが数値でなければ既定の太さ', async () => {
        const log = await recordExported([{
            kind: 'compoundPath', outlines: [outlineOf(new Rect(0, 0, 10, 10))], strokeColor: '#000000', fillColor: null,
        }]);
        const widths = log.filter((entry) => entry[0] === 'set:lineWidth');
        assert.deepStrictEqual(widths, [['set:lineWidth', 2]]);
    });
});

describe('CodeExporter: compoundPathで何も描かない場合', () => {
    const goodOutline = () => outlineOf(new Rect(0, 0, 10, 10));
    const style = { strokeColor: '#000000', strokeWidth: 2, fillColor: '#ff0000' };

    /**
     * 要素1つを描いても何も記録されない（前置きとrestoreだけ）ことを確かめる。
     * @param {object} element - 描画要素
     * @returns {Promise<void>}
     */
    async function assertDrawsNothing(element) {
        assert.deepStrictEqual(await recordExported([element]), expectedExportLog([]));
    }

    it('outlinesが空', async () => {
        await assertDrawsNothing({ kind: 'compoundPath', outlines: [], ...style });
    });

    it('outlinesが配列でない・無い', async () => {
        await assertDrawsNothing({ kind: 'compoundPath', outlines: 'x', ...style });
        await assertDrawsNothing({ kind: 'compoundPath', ...style });
    });

    it('輪郭の1つが形の項目不足（点1つのpolyline）なら、ほかが正しくても何も描かない', async () => {
        await assertDrawsNothing({
            kind: 'compoundPath', outlines: [goodOutline(), { kind: 'polyline', points: [{ x: 0, y: 0 }], closed: true }], ...style,
        });
    });

    it('輪郭の1つが区間の数の合わないbezierPath', async () => {
        await assertDrawsNothing({
            kind: 'compoundPath',
            outlines: [goodOutline(), { kind: 'bezierPath', points: [{ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 0 }], segments: [{ kind: 'line' }], closed: true }],
            ...style,
        });
    });

    it('輪郭の1つが半径の負のellipse', async () => {
        await assertDrawsNothing({
            kind: 'compoundPath',
            outlines: [goodOutline(), { kind: 'ellipse', x: 0, y: 0, radiusX: -1, radiusY: 5, rotation: 0, startAngle: 0, endAngle: 6, closed: true }],
            ...style,
        });
    });

    it('未知のkindの輪郭・オブジェクトでない輪郭', async () => {
        await assertDrawsNothing({ kind: 'compoundPath', outlines: [goodOutline(), { kind: 'star' }], ...style });
        await assertDrawsNothing({ kind: 'compoundPath', outlines: [goodOutline(), null], ...style });
    });

    it('入れ子のcompoundPathの輪郭', async () => {
        await assertDrawsNothing({
            kind: 'compoundPath', outlines: [goodOutline(), { kind: 'compoundPath', outlines: [goodOutline()], ...style }], ...style,
        });
    });
});

describe('CodeExporter: compoundPath以外は今までと同じ', () => {
    it('compoundPathと今のkindの要素が並んでも、今のkindの命令は変わらない', async () => {
        const line = new Line(0, 0, 10, 10);
        const rect = new Rect(0, 0, 20, 20, '#111111', 2, '#222222');
        const separate = createRecordingCtx();
        line.draw(separate.ctx);
        rect.draw(separate.ctx);
        const compoundElement = { kind: 'compoundPath', outlines: [outlineOf(rect)], strokeColor: '#000000', strokeWidth: 1, fillColor: null };
        const log = await recordExported([line.toDrawElement(), compoundElement, rect.toDrawElement()]);
        const compoundLog = createRecordingCtx();
        drawCompoundPath(compoundLog.ctx, { shapes: [rect], style: { strokeColor: '#000000', strokeWidth: 1, strokeCap: 'butt', strokeJoin: 'miter', fillColor: null } });
        const lineLog = createRecordingCtx();
        line.draw(lineLog.ctx);
        const rectLog = createRecordingCtx();
        rect.draw(rectLog.ctx);
        assert.deepStrictEqual(log, expectedExportLog([...lineLog.log, ...compoundLog.log, ...rectLog.log]));
    });

    it('版1〜4のデータ（formatVersionを書き換えただけ）を渡しても今のkindは同じ', async () => {
        const rect = new Rect(0, 0, 20, 20, '#111111', 2, '#222222');
        const base = SpriteSerializer.serialize([rect]);
        const expected = createRecordingCtx();
        rect.draw(expected.ctx);
        for (const version of [1, 2, 3, 4]) {
            const sprite = await importSprite({ ...base, formatVersion: version });
            const { ctx, log } = createRecordingCtx();
            sprite.draw(ctx);
            assert.deepStrictEqual(log, expectedExportLog(expected.log));
        }
    });

    it('版5のデータの既定のexportからdrawを除いたものはスプライトデータと同じ', async () => {
        const data = SpriteSerializer.serialize([]);
        data.elements = [{ kind: 'compoundPath', outlines: [outlineOf(new Rect(0, 0, 10, 10))], strokeColor: '#000000', strokeWidth: 2, fillColor: null }];
        const sprite = await importSprite(data);
        const { draw, ...rest } = sprite;
        assert.equal(typeof draw, 'function');
        assert.deepStrictEqual(JSON.parse(JSON.stringify(rest)), JSON.parse(SpriteSerializer.stringify(data)));
    });
});

describe('CodeExporter: compoundPathの線の位置（エディタのdrawCompoundPathと同じ）', () => {
    const shapesOf = () => [new Rect(0, 0, 100, 100), new Ellipse(50, 50, 80, 70, 'circle'), new Path(square, true)];
    const entries = (log, name) => log.filter((entry) => entry[0] === name);

    it('一番下が内側の閉じた図形: clip(evenodd)で太さの2倍の線', async () => {
        const log = await assertSameAsRenderer(shapesOf(), { ...STYLE, strokePosition: 'inside' });
        assert.deepStrictEqual(log.slice(-8), [
            ['save'], ['clip', 'evenodd'], ['set:lineCap', 'butt'], ['set:lineJoin', 'miter'], ['set:strokeStyle', '#112233'], ['set:lineWidth', 6], ['stroke'], ['restore'],
        ]);
    });

    it('一番下が外側の閉じた図形: rect→clip(evenodd)→beginPath→輪郭をもう一度→太さの2倍の線', async () => {
        const log = await assertSameAsRenderer(shapesOf(), { ...STYLE, strokePosition: 'outside' });
        assert.deepStrictEqual(entries(log, 'rect'), [['rect', -1e6, -1e6, 2e6, 2e6]]);
        assert.deepStrictEqual(entries(log, 'clip'), [['clip', 'evenodd']]);
        assert.equal(entries(log, 'beginPath').length, 2);
        assert.deepStrictEqual(log.slice(-6), [['set:lineCap', 'butt'], ['set:lineJoin', 'miter'], ['set:strokeStyle', '#112233'], ['set:lineWidth', 6], ['stroke'], ['restore']]);
    });

    it('輪郭が楕円でも外側の組み立て直しで始点へmoveToする（エディタと一致）', async () => {
        await assertSameAsRenderer([new Ellipse(50, 50, 90, 50, 'arc'), new Rect(0, 0, 5, 5)], { ...STYLE, strokePosition: 'outside' });
    });

    it('一番下が開いた線（strokePositionがnull）・キーなしは中央の命令', async () => {
        const centerLog = await assertSameAsRenderer(shapesOf(), STYLE);
        const nullLog = await assertSameAsRenderer(shapesOf(), { ...STYLE, strokePosition: null });
        assert.deepStrictEqual(nullLog, centerLog);
        assert.ok(!centerLog.some((entry) => entry[0] === 'clip' || entry[0] === 'rect'));
    });

    it('塗りなしでも線の位置に従う', async () => {
        await assertSameAsRenderer(shapesOf(), { ...STYLE, fillColor: null, strokePosition: 'inside' });
        await assertSameAsRenderer(shapesOf(), { ...STYLE, fillColor: null, strokePosition: 'outside' });
    });
});

describe('CodeExporter: compoundPathの線の端・角（エディタのdrawCompoundPathと同じ）', () => {
    const shapesOf = () => [new Rect(0, 0, 100, 100), new Ellipse(50, 50, 80, 70, 'circle')];
    const capStyle = { ...STYLE, strokeCap: 'round', strokeJoin: 'bevel' };

    it('中央・内側・外側で、一番下の図形の端・角を設定し、中央の後は既定値へ戻す', async () => {
        const center = await assertSameAsRenderer(shapesOf(), capStyle);
        assert.deepStrictEqual(center.slice(-7), [
            ['set:lineCap', 'round'], ['set:lineJoin', 'bevel'], ['set:strokeStyle', '#112233'], ['set:lineWidth', 3], ['stroke'],
            ['set:lineCap', 'butt'], ['set:lineJoin', 'miter'],
        ]);
        const inside = await assertSameAsRenderer(shapesOf(), { ...capStyle, strokePosition: 'inside' });
        assert.deepStrictEqual(inside.slice(-7, -4), [['clip', 'evenodd'], ['set:lineCap', 'round'], ['set:lineJoin', 'bevel']]);
        const outside = await assertSameAsRenderer(shapesOf(), { ...capStyle, strokePosition: 'outside' });
        assert.deepStrictEqual(outside.slice(-6, -3), [['set:lineCap', 'round'], ['set:lineJoin', 'bevel'], ['set:strokeStyle', '#112233']]);
    });

    it('未知の値・キーなしは切り落とし・とがった角で描く', async () => {
        const outline = outlineOf(new Rect(0, 0, 10, 10));
        for (const extra of [{ strokeCap: 'Round', strokeJoin: 'x' }, {}]) {
            const log = await recordExported([{ kind: 'compoundPath', outlines: [outline], strokeColor: '#000000', strokeWidth: 2, fillColor: null, ...extra }]);
            assert.deepStrictEqual(log.filter((e) => e[0] === 'set:lineCap' || e[0] === 'set:lineJoin').slice(2), [
                ['set:lineCap', 'butt'], ['set:lineJoin', 'miter'], ['set:lineCap', 'butt'], ['set:lineJoin', 'miter'],
            ]);
        }
    });
});
