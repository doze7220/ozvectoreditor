/**
 * 責務: CanvasFileOperationsの開く（ファイル）・インポートでの読み込み結果の分類（スプライトのJS。スプライトのJSONは読み込み不可）（読み込み不可・空・一部・全部）と通知を、
 * 注入する依存の偽物と公開APIのみを通して検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CanvasFileOperations } from '../../../js/common/edit/CanvasFileOperations.js';
import { DocumentSerializer } from '../../../js/common/io/DocumentSerializer.js';
import { ShapeFactory } from '../../../js/common/core/ShapeFactory.js';
import { Line } from '../../../js/common/shapes/Line.js';
import { Path } from '../../../js/common/shapes/Path.js';
import { SpriteSerializer } from '../../../js/common/io/SpriteSerializer.js';
import { CodeExporter } from '../../../js/common/io/CodeExporter.js';
import { listShapes } from '../../../js/common/core/ItemTreeRules.js';

/**
 * 2点を結ぶ開いたパス（頂点2つ・`'bezier'`の区間1つ）を作る。引っ張る点は始点→終点を3等分する点（曲線の図形の例だった形と同じ）。
 * @param {number} x1 - 始点X
 * @param {number} y1 - 始点Y
 * @param {number} x2 - 終点X
 * @param {number} y2 - 終点Y
 * @param {string|null} [strokeColor='#000000'] - 線の色
 * @param {number} [strokeWidth=2] - 線の太さ
 * @param {string|null} [fillColor=null] - 塗りの色
 * @returns {Path} 開いたパス
 */
function makeBezierLine(x1, y1, x2, y2, strokeColor = '#000000', strokeWidth = 2, fillColor = null) {
    const segment = {
        kind: 'bezier',
        control1: { x: x1 + (x2 - x1) / 3, y: y1 + (y2 - y1) / 3 },
        control2: { x: x1 + (x2 - x1) * 2 / 3, y: y1 + (y2 - y1) * 2 / 3 },
    };
    return new Path([{ x: x1, y: y1 }, { x: x2, y: y2 }], false, strokeColor, strokeWidth, fillColor, [segment]);
}

/**
 * console.warn を、そのテストの終了時に自動で元へ戻るモックへ置き換えて抑止する。
 * @param {import('node:test').TestContext} t - テストコンテキスト
 * @returns {object} console.warn のモック
 */
function silenceWarn(t) {
    return t.mock.method(console, 'warn', () => {});
}

/**
 * 注入する依存の偽物一式と、呼び出しの記録を新しく作る。
 * @returns {{
 *   ops: CanvasFileOperations,
 *   fileIO: object,
 *   calls: string[],
 *   createCalls: Array<{name: string, shapes: object[]}>,
 *   insertCalls: Array<{documentData: object, dx: number, dy: number}>
 * }} 偽物を注入した CanvasFileOperations と記録
 */
function createHarness() {
    const calls = [];
    const createCalls = [];
    const insertCalls = [];
    const fileIO = {
        /**
         * @param {{name: string}} file - ファイルの偽物
         * @returns {string} ファイル名
         */
        getFileName: (file) => file.name,
        /**
         * @param {{text?: string, readError?: Error}} file - ファイルの偽物
         * @returns {Promise<string>} ファイルの中身（readError があれば reject）
         */
        readText: (file) => (file.readError ? Promise.reject(file.readError) : Promise.resolve(file.text)),
        /**
         * @param {string} name - キャンバス名の元になるファイル名
         * @returns {string} 識別できる変換結果
         */
        toCanvasName: (name) => `canvas:${name}`,
    };
    const canvasLibrary = {
        /**
         * @returns {object} 新しい状態オブジェクト
         */
        getState: () => ({
            loading: false,
            busy: false,
            canManage: true,
            openCanvasId: 'canvas-a',
            openCanvasName: 'A',
            canvases: [],
            issue: null,
            hasSaveProblem: false,
        }),
        /**
         * @returns {void}
         */
        onChange: () => {},
        /**
         * @param {string} name - 候補の名前
         * @returns {{name: string, conflict: null, projectName: string, suggestion: null}} ぶつからない結果
         */
        checkNewCanvasName: (name) => ({ name, conflict: null, projectName: '', suggestion: null }),
        /**
         * @param {string} name - キャンバス名
         * @param {object[]} items - アイテム（図形のアイテム。記録は図形に直して確かめる）
         * @returns {Promise<boolean>} 常に true
         */
        createCanvasFromShapes: (name, items) => {
            calls.push('createCanvasFromShapes');
            createCalls.push({ name, shapes: listShapes(items) });
            return Promise.resolve(true);
        },
    };
    const inserter = {
        /**
         * @param {{shapes: object[]}} documentData - 作業データ
         * @param {number} dx - X方向のずらし量
         * @param {number} dy - Y方向のずらし量
         * @returns {{ok: boolean, insertedIds: string[], skipped: Array, error: null}} 追加結果の偽物
         */
        insertDocument: (documentData, dx, dy) => {
            calls.push('insertDocument');
            insertCalls.push({ documentData, dx, dy });
            return { ok: true, insertedIds: documentData.shapes.map((_, i) => `new-${i}`), skipped: [], error: null };
        },
    };
    const model = {
        /**
         * @returns {object[]} 空配列
         */
        getItems: () => [],
    };
    /**
     * @returns {void}
     */
    const prepareInsert = () => {
        calls.push('prepareInsert');
    };
    const ops = new CanvasFileOperations({ fileIO, canvasLibrary, inserter, model, prepareInsert });
    return { ops, fileIO, calls, createCalls, insertCalls };
}

/**
 * 中身のテキストを持つファイルの偽物を作る。
 * @param {string} name - ファイル名
 * @param {string} text - ファイルの中身
 * @returns {{name: string, text: string}} ファイルの偽物
 */
function makeFile(name, text) {
    return { name, text };
}

/**
 * 読み取りに失敗するファイルの偽物を作る。
 * @param {string} name - ファイル名
 * @returns {{name: string, readError: Error}} ファイルの偽物
 */
function makeUnreadableFile(name) {
    return { name, readError: new Error('read failed') };
}

/**
 * id付きの5種の図形インスタンスを新しく作る。
 * @returns {object[]} line・曲線のパス・rect・arc・circle の順の図形
 */
function makeShapes() {
    const shapes = [
        new Line(10, 20, 110, 70),
        makeBezierLine(0, 0, 100, 40),
        ShapeFactory.create('rect', 10, 10, 90, 60),
        ShapeFactory.create('arc', 50, 50, 80, 20),
        ShapeFactory.create('circle', 50, 50, 80, 20),
    ];
    shapes.forEach((shape, i) => {
        shape.id = `shape-${i + 1}`;
    });
    return shapes;
}

/**
 * 不正な図形データ（未知の種別）を作る。
 * @returns {object} 不正な図形データ
 */
function makeBadShapeData() {
    return { type: 'triangle', id: 'x', points: [{ x: 0, y: 0 }, { x: 1, y: 1 }], strokeColor: '#000000', strokeWidth: 2 };
}

/**
 * `source` を差し替えたスプライトのJSのテキストを作る。
 * @param {object} source - `source` に入れる値
 * @returns {string} JSのテキスト
 */
function makeTextWithSource(source) {
    return CodeExporter.toModuleText({ ...SpriteSerializer.serialize([]), source });
}

/**
 * `source.shapes` を図形データの配列で差し替えた、スプライトのJSのテキストを作る。
 * @param {object[]} shapesData - 図形データの配列
 * @returns {string} JSのテキスト
 */
function makeTextWithShapesData(shapesData) {
    return makeTextWithSource({ ...DocumentSerializer.serialize([]), shapes: shapesData });
}

/**
 * 通知の期待値を作る。
 * @param {string} kind - 通知の種類
 * @param {string} fileName - ファイル名
 * @param {number} skippedCount - 読めなかった図形の数
 * @returns {{kind: string, fileName: string, skippedCount: number}} 通知
 */
function notice(kind, fileName, skippedCount) {
    return { kind, fileName, skippedCount };
}

/**
 * 読み込み不可になるファイルのケース表を作る。
 * @returns {Array<{label: string, make: () => object}>} ケース（ファイルの偽物を作る関数つき）
 */
function unreadableCases() {
    const base = DocumentSerializer.serialize([]);
    const moduleText = makeTextWithSource(base);
    const brokenText = moduleText.replace(CodeExporter.extractSpriteDataText(moduleText), '{broken');
    return [
        { label: 'ファイルを読み取れない', make: () => makeUnreadableFile('a.js') },
        { label: 'スプライトのデータを取り出せない（ただのテキスト）', make: () => makeFile('a.js', 'not json') },
        { label: '埋め込まれたデータがJSONとして解析できない', make: () => makeFile('a.js', brokenText) },
        { label: 'formatが違う', make: () => makeFile('a.js', makeTextWithSource({ ...base, format: 'other-format' })) },
        { label: '版が0', make: () => makeFile('a.js', makeTextWithSource({ ...base, version: 0 })) },
        { label: '現行版より大きい版', make: () => makeFile('a.js', makeTextWithSource({ ...base, version: base.version + 1 })) },
        { label: '図形がすべて読めない', make: () => makeFile('a.js', makeTextWithShapesData([makeBadShapeData(), makeBadShapeData()])) },
        { label: '作業データのJSON（a.ozve.json）', make: () => makeFile('a.ozve.json', JSON.stringify(base)) },
        { label: '.js という名前の作業データのJSON', make: () => makeFile('a.js', JSON.stringify(base)) },
    ];
}

describe('CanvasFileOperations: 開く（ファイル）', () => {
    for (const { label, make } of unreadableCases()) {
        it(`読み込み不可（${label}）: false・キャンバスを作らない・readFailed`, async (t) => {
            silenceWarn(t);
            const h = createHarness();
            const file = make();
            const result = await h.ops.openFile(file);
            assert.equal(result, false);
            assert.equal(h.createCalls.length, 0);
            assert.deepStrictEqual(h.ops.getState().fileNotice, notice('readFailed', file.name, 0));
        });
    }

    it('図形0個の正しいファイル: true・空のキャンバスを1回作る・通知なし', async (t) => {
        silenceWarn(t);
        const h = createHarness();
        const result = await h.ops.openFile(makeFile('empty.js', makeTextWithShapesData([])));
        assert.equal(result, true);
        assert.equal(h.createCalls.length, 1);
        assert.equal(h.createCalls[0].name, h.fileIO.toCanvasName('empty.js'));
        assert.deepStrictEqual(h.createCalls[0].shapes, []);
        assert.equal(h.ops.getState().fileNotice, null);
    });

    it('一部の図形が読めない: true・読めた図形で開く・partialRead（1件）', async (t) => {
        silenceWarn(t);
        const h = createHarness();
        const good = makeShapes().slice(0, 2).map((shape) => shape.toJSON());
        const text = makeTextWithShapesData([good[0], makeBadShapeData(), good[1]]);
        const result = await h.ops.openFile(makeFile('part.js', text));
        assert.equal(result, true);
        assert.equal(h.createCalls.length, 1);
        assert.equal(h.createCalls[0].name, h.fileIO.toCanvasName('part.js'));
        assert.deepStrictEqual(h.createCalls[0].shapes.map((shape) => shape.toJSON()), good);
        assert.deepStrictEqual(h.ops.getState().fileNotice, notice('partialRead', 'part.js', 1));
    });

    it('すべて読めた（5種の図形）: true・並びも含め一致・通知なし', async (t) => {
        silenceWarn(t);
        const h = createHarness();
        const shapes = makeShapes();
        const result = await h.ops.openFile(makeFile('all.js', makeTextWithSource(DocumentSerializer.serialize(shapes))));
        assert.equal(result, true);
        assert.equal(h.createCalls.length, 1);
        assert.equal(h.createCalls[0].name, h.fileIO.toCanvasName('all.js'));
        assert.deepStrictEqual(
            h.createCalls[0].shapes.map((shape) => shape.toJSON()),
            shapes.map((shape) => shape.toJSON())
        );
        assert.equal(h.ops.getState().fileNotice, null);
    });
});

describe('CanvasFileOperations: インポート', () => {
    for (const { label, make } of unreadableCases()) {
        it(`読み込み不可（${label}）: false・prepareInsert/insertDocumentを呼ばない・readFailed`, async (t) => {
            silenceWarn(t);
            const h = createHarness();
            const file = make();
            const result = await h.ops.importFile(file);
            assert.equal(result, false);
            assert.deepStrictEqual(h.calls, []);
            assert.deepStrictEqual(h.ops.getState().fileNotice, notice('readFailed', file.name, 0));
        });
    }

    it('図形0個の正しいファイル: false・prepareInsert/insertDocumentを呼ばない・noShapes', async (t) => {
        silenceWarn(t);
        const h = createHarness();
        const result = await h.ops.importFile(makeFile('empty.js', makeTextWithShapesData([])));
        assert.equal(result, false);
        assert.deepStrictEqual(h.calls, []);
        assert.deepStrictEqual(h.ops.getState().fileNotice, notice('noShapes', 'empty.js', 0));
    });

    it('一部の図形が読めない: true・prepareInsert→insertDocument・読めた図形のみ・partialRead（1件）', async (t) => {
        silenceWarn(t);
        const h = createHarness();
        const good = makeShapes().slice(0, 2).map((shape) => shape.toJSON());
        const goodNames = ['直線 1', 'パス 1'];
        const text = makeTextWithShapesData([good[0], makeBadShapeData(), good[1]]);
        const result = await h.ops.importFile(makeFile('part.js', text));
        assert.equal(result, true);
        assert.deepStrictEqual(h.calls, ['prepareInsert', 'insertDocument']);
        assert.equal(h.insertCalls.length, 1);
        assert.deepStrictEqual(
            h.insertCalls[0].documentData.shapes,
            good.map((data, i) => ({ ...data, name: goodNames[i], visible: true, locked: false }))
        );
        assert.equal(h.insertCalls[0].dx, 0);
        assert.equal(h.insertCalls[0].dy, 0);
        assert.deepStrictEqual(h.ops.getState().fileNotice, notice('partialRead', 'part.js', 1));
    });

    it('すべて読めた（5種の図形）: true・prepareInsert→insertDocument・5図形一致・通知なし', async (t) => {
        silenceWarn(t);
        const h = createHarness();
        const shapes = makeShapes();
        const result = await h.ops.importFile(makeFile('all.js', makeTextWithSource(DocumentSerializer.serialize(shapes))));
        assert.equal(result, true);
        assert.deepStrictEqual(h.calls, ['prepareInsert', 'insertDocument']);
        assert.equal(h.insertCalls.length, 1);
        assert.deepStrictEqual(
            h.insertCalls[0].documentData.shapes,
            shapes.map((shape, i) => ({
                ...shape.toJSON(),
                name: ['直線 1', 'パス 1', '矩形 1', '弧 1', '円 1'][i],
                visible: true,
                locked: false,
            }))
        );
        assert.equal(h.ops.getState().fileNotice, null);
    });
});

/**
 * スプライトデータの `source.shapes` を差し替えたスプライトデータを作る（元のスプライトデータは書き換えない）。
 * @param {object[]} shapes - 元の図形インスタンス
 * @param {object[]} shapesData - `source.shapes` に入れる図形データの配列
 * @returns {object} スプライトデータ
 */
function makeSpriteDataWithSourceShapes(shapes, shapesData) {
    const data = withSource(shapes);
    return { ...data, source: { ...data.source, shapes: shapesData } };
}

/**
 * `source`入りのJSの形のスプライトデータを作る（`source` は作業データそのもの）。
 * @param {object[]} shapes - 図形インスタンスの配列
 * @returns {object} スプライトデータ（書き出しの戻り値に `source` を足したもの）
 */
function withSource(shapes) {
    return { ...SpriteSerializer.serialize(shapes), source: DocumentSerializer.serialize(shapes) };
}

/**
 * スプライトのファイルの偽物のケース表を作る（JS・CRLFのJS）。
 * @param {object} spriteData - スプライトデータ
 * @returns {Array<{label: string, make: (name: string) => object}>} ケース（ファイルの偽物を作る関数つき）
 */
function spriteFileCases(spriteData) {
    const moduleText = CodeExporter.toModuleText(spriteData);
    return [
        { label: 'JS', make: (name) => makeFile(name, moduleText) },
        { label: 'CRLFのJS', make: (name) => makeFile(name, moduleText.replace(/\n/g, '\r\n')) },
    ];
}

/**
 * 本アプリのものでないJSのファイルの偽物のケース表を作る。
 * @returns {Array<{label: string, make: () => object}>} ケース（ファイルの偽物を作る関数つき）
 */
function foreignJsCases() {
    return [
        { label: '任意のJS', make: () => makeFile('foreign.js', 'console.log("hello");\n') },
        { label: '空の既定のexport', make: () => makeFile('foreign.js', 'export default {};\n') },
    ];
}

describe('CanvasFileOperations: 開く（スプライトのJS）', () => {
    const cases = [
        { label: '全部', shapes: makeShapes(), shapesData: null, kind: 'all' },
        { label: '一部', shapes: makeShapes().slice(0, 2), shapesData: 'partial', kind: 'partial' },
        { label: '図形0個', shapes: [], shapesData: null, kind: 'empty' },
    ];
    for (const { label, shapes, shapesData, kind } of cases) {
        const spriteData = shapesData === 'partial'
            ? makeSpriteDataWithSourceShapes(shapes, [shapes[0].toJSON(), makeBadShapeData(), shapes[1].toJSON()])
            : withSource(shapes);
        for (const spriteCase of spriteFileCases(spriteData)) {
            it(`${label}（${spriteCase.label}）: sourceの図形・通知・名前はtoCanvasName`, async (t) => {
                silenceWarn(t);
                const expectedShapes = DocumentSerializer.deserialize(spriteData.source).shapes.map((shape) => shape.toJSON());
                const h = createHarness();
                const result = await h.ops.openFile(spriteCase.make('ship.js'));
                assert.equal(result, true);
                assert.equal(h.createCalls.length, 1);
                assert.equal(h.createCalls[0].name, h.fileIO.toCanvasName('ship.js'));
                assert.deepStrictEqual(h.createCalls[0].shapes.map((shape) => shape.toJSON()), expectedShapes);
                assert.deepStrictEqual(
                    h.ops.getState().fileNotice,
                    kind === 'partial' ? notice('partialRead', 'ship.js', 1) : null
                );
            });
        }
    }

    for (const { label, make } of foreignJsCases()) {
        it(`本アプリのものでないJS（${label}）: false・キャンバスを作らない・readFailed`, async (t) => {
            silenceWarn(t);
            const h = createHarness();
            const result = await h.ops.openFile(make());
            assert.equal(result, false);
            assert.equal(h.createCalls.length, 0);
            assert.deepStrictEqual(h.ops.getState().fileNotice, notice('readFailed', 'foreign.js', 0));
        });
    }

    for (const [label, shapes] of [['5種の図形', makeShapes()], ['図形0個', []]]) {
        it(`スプライトのJSON（ship.json、sourceあり・${label}）: false・キャンバスを作らない・readFailed`, async (t) => {
            silenceWarn(t);
            const h = createHarness();
            const result = await h.ops.openFile(makeFile('ship.json', SpriteSerializer.stringify(withSource(shapes))));
            assert.equal(result, false);
            assert.equal(h.createCalls.length, 0);
            assert.deepStrictEqual(h.ops.getState().fileNotice, notice('readFailed', 'ship.json', 0));
        });
    }
});

describe('CanvasFileOperations: インポート（スプライトのJS）', () => {
    const cases = [
        { label: '全部', spriteData: withSource(makeShapes()), kind: 'all' },
        { label: '一部', spriteData: makeSpriteDataWithSourceShapes(makeShapes().slice(0, 2), [makeShapes()[0].toJSON(), makeBadShapeData(), makeShapes()[1].toJSON()]), kind: 'partial' },
        { label: '図形0個', spriteData: withSource([]), kind: 'empty' },
    ];
    for (const { label, spriteData, kind } of cases) {
        for (const spriteCase of spriteFileCases(spriteData)) {
            it(`${label}（${spriteCase.label}）: sourceの図形の呼び出し・shapes・通知`, async (t) => {
                silenceWarn(t);
                const expectedShapes = DocumentSerializer.serialize(DocumentSerializer.deserialize(spriteData.source).items).shapes;
                const h = createHarness();
                const result = await h.ops.importFile(spriteCase.make('ship.js'));
                assert.equal(result, kind !== 'empty');
                assert.deepStrictEqual(h.calls, kind === 'empty' ? [] : ['prepareInsert', 'insertDocument']);
                assert.deepStrictEqual(
                    h.insertCalls.map((call) => ({ shapes: call.documentData.shapes, dx: call.dx, dy: call.dy })),
                    kind === 'empty' ? [] : [{ shapes: expectedShapes, dx: 0, dy: 0 }]
                );
                const expectedNotices = {
                    all: null,
                    partial: notice('partialRead', 'ship.js', 1),
                    empty: notice('noShapes', 'ship.js', 0),
                };
                assert.deepStrictEqual(h.ops.getState().fileNotice, expectedNotices[kind]);
            });
        }
    }

    for (const { label, make } of foreignJsCases()) {
        it(`本アプリのものでないJS（${label}）: false・何も呼ばない・readFailed`, async (t) => {
            silenceWarn(t);
            const h = createHarness();
            const result = await h.ops.importFile(make());
            assert.equal(result, false);
            assert.deepStrictEqual(h.calls, []);
            assert.deepStrictEqual(h.ops.getState().fileNotice, notice('readFailed', 'foreign.js', 0));
        });
    }

    for (const [label, shapes] of [['5種の図形', makeShapes()], ['図形0個', []]]) {
        it(`スプライトのJSON（ship.json、sourceあり・${label}）: false・何も呼ばない・readFailed`, async (t) => {
            silenceWarn(t);
            const h = createHarness();
            const result = await h.ops.importFile(makeFile('ship.json', SpriteSerializer.stringify(withSource(shapes))));
            assert.equal(result, false);
            assert.deepStrictEqual(h.calls, []);
            assert.deepStrictEqual(h.ops.getState().fileNotice, notice('readFailed', 'ship.json', 0));
        });
    }
});

/**
 * 開いているキャンバスの識別子を差し替えられる偽の`canvasLibrary`で`CanvasFileOperations`を作る（下絵の通知のテスト用）。
 * @returns {{ops: CanvasFileOperations, switchCanvas: function(string): void, changeCount: function(): number}} 操作・キャンバスの切り替え・変更通知の回数
 */
function createUnderlayNoticeHarness() {
    let openCanvasId = 'canvas-a';
    const libraryListeners = [];
    const canvasLibrary = {
        /**
         * @returns {object} 新しい状態オブジェクト
         */
        getState: () => ({
            loading: false,
            busy: false,
            canManage: true,
            openCanvasId,
            openCanvasName: 'A',
            canvases: [],
            issue: null,
            hasSaveProblem: false,
        }),
        /**
         * @param {Function} listener - 変更通知のリスナー
         * @returns {void}
         */
        onChange: (listener) => {
            libraryListeners.push(listener);
        },
    };
    const ops = new CanvasFileOperations({
        fileIO: {},
        canvasLibrary,
        inserter: {},
        model: { getItems: () => [] },
        prepareInsert: () => {},
    });
    let count = 0;
    ops.onChange(() => {
        count += 1;
    });
    return {
        ops,
        /**
         * @param {string} id - 切り替え後のキャンバスの識別子
         * @returns {void}
         */
        switchCanvas: (id) => {
            openCanvasId = id;
            libraryListeners.forEach((listener) => listener());
        },
        changeCount: () => count,
    };
}

describe('CanvasFileOperations: 保存データの消去の失敗の通知（reportSavedDataEraseFailed）', () => {
    it('fileNoticeに入り、変更通知が1回出て、busyには触れず、キャンバスの切り替えで消える', () => {
        const h = createUnderlayNoticeHarness();
        h.ops.reportSavedDataEraseFailed();
        assert.deepEqual(h.ops.getState().fileNotice, notice('savedDataEraseFailed', null, 0));
        assert.equal(h.changeCount(), 1);
        assert.equal(h.ops.getState().busy, false);
        h.switchCanvas('canvas-b');
        assert.equal(h.ops.getState().fileNotice, null);
    });
});

describe('CanvasFileOperations: プロジェクトの音の削除の失敗の通知（reportProjectSoundsDeleteFailed）', () => {
    it('fileNoticeに入り、変更通知が1回出て、busyには触れず、キャンバスの切り替えで消える', () => {
        const h = createUnderlayNoticeHarness();
        h.ops.reportProjectSoundsDeleteFailed();
        assert.deepEqual(h.ops.getState().fileNotice, notice('projectSoundsDeleteFailed', null, 0));
        assert.equal(h.changeCount(), 1);
        assert.equal(h.ops.getState().busy, false);
        h.switchCanvas('canvas-b');
        assert.equal(h.ops.getState().fileNotice, null);
    });
});

describe('CanvasFileOperations: 下絵の通知（reportUnderlayNotice）', () => {
    it('2種類の通知がfileNoticeに入り、変更通知が1回ずつ出る', () => {
        for (const kind of ['underlayReadFailed', 'underlaySaveFailed']) {
            const h = createUnderlayNoticeHarness();
            h.ops.reportUnderlayNotice(kind);
            assert.deepEqual(h.ops.getState().fileNotice, notice(kind, null, 0));
            assert.equal(h.changeCount(), 1);
            assert.equal(h.ops.getState().busy, false);
        }
    });

    it('nullで通知が消え、もともとnullなら変更通知を出さない', () => {
        const h = createUnderlayNoticeHarness();
        h.ops.reportUnderlayNotice(null);
        assert.equal(h.changeCount(), 0);
        h.ops.reportUnderlayNotice('underlaySaveFailed');
        h.ops.reportUnderlayNotice(null);
        assert.equal(h.ops.getState().fileNotice, null);
        assert.equal(h.changeCount(), 2);
    });

    it('未知の値・undefinedは何もしない', () => {
        const h = createUnderlayNoticeHarness();
        h.ops.reportUnderlayNotice('underlayReadFailed');
        for (const value of ['unknown', undefined, 0, '']) {
            h.ops.reportUnderlayNotice(value);
        }
        assert.deepEqual(h.ops.getState().fileNotice, notice('underlayReadFailed', null, 0));
        assert.equal(h.changeCount(), 1);
    });

    it('キャンバスの切り替えで通知が消える', () => {
        const h = createUnderlayNoticeHarness();
        h.ops.reportUnderlayNotice('underlaySaveFailed');
        h.switchCanvas('canvas-b');
        assert.equal(h.ops.getState().fileNotice, null);
    });
});
