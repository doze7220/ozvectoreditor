/**
 * 責務: CanvasFileOperationsの行からの出力（JS：exportCanvasSprite）の手順（受理条件・開く処理の呼び方と順・書き出しの中身・失敗時の扱い）を、
 * 注入する依存の偽物と公開APIのみを通して検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CanvasFileOperations } from '../../../js/common/edit/CanvasFileOperations.js';
import { SpriteSerializer } from '../../../js/common/io/SpriteSerializer.js';
import { CodeExporter } from '../../../js/common/io/CodeExporter.js';
import { ShapeFactory } from '../../../js/common/core/ShapeFactory.js';
import { Line } from '../../../js/common/shapes/Line.js';
import { toItems } from '../../../js/common/core/ItemTreeRules.js';

/**
 * console.warn を、そのテストの終了時に自動で元へ戻るモックへ置き換えて抑止する。
 * @param {import('node:test').TestContext} t - テストコンテキスト
 * @returns {object} console.warn のモック
 */
function silenceWarn(t) {
    return t.mock.method(console, 'warn', () => {});
}

/**
 * 図形を1つ作る（id は文字列を直接代入する）。
 * @param {string} type - 図形種別
 * @param {string} id - 図形のid
 * @returns {object} 図形インスタンス
 */
function makeShape(type, id) {
    const shape = type === 'line' ? new Line(10, 20, 60, 80) : ShapeFactory.create(type, 10, 20, 60, 80);
    shape.updateDraftEnd(60, 80);
    shape.id = id;
    return shape;
}

/**
 * 注入する依存の偽物一式と、呼び出しの記録を新しく作る。
 * @param {object} [options] - 偽物の設定
 * @param {object} [options.libraryState] - 初期の getState の上書き値
 * @param {object[]} [options.currentShapes] - 開いているキャンバス（初期）の図形
 * @param {object} [options.target] - openCanvas が true を返すときに切り替える先 `{ id, name, shapes }`
 * @param {'true'|'false'|'reject'|'noSwitch'} [options.openResult] - openCanvas の結果の種類（noSwitch は true を返すが状態を替えない）
 * @param {boolean} [options.failDownload] - ダウンロードで例外を投げるか
 * @returns {{ops: CanvasFileOperations, marks: object[], calls: Array<{method: string, id?: string, text?: string, name?: string}>, state: object}} 偽物を注入した CanvasFileOperations と記録
 */
function createHarness({ libraryState = {}, currentShapes = [], target = { id: 'canvas-b', name: 'boat', shapes: [] }, openResult = 'true', failDownload = false } = {}) {
    const calls = [];
    const marks = [];
    const state = {
        loading: false,
        busy: false,
        canManage: true,
        openCanvasId: 'canvas-a',
        openCanvasName: 'ship',
        canvases: [],
        issue: null,
        hasSaveProblem: false,
        ...libraryState,
    };
    let shapes = currentShapes;
    let changeListener = () => {};
    const fileIO = {
        /**
         * @param {string} text - JSのテキスト
         * @param {string} name - キャンバス名
         * @returns {void}
         */
        downloadSpriteModule: (text, name) => {
            calls.push({ method: 'downloadSpriteModule', text, name });
            if (failDownload) {
                throw new Error('download failed');
            }
        },
    };
    const canvasLibrary = {
        /**
         * @returns {object} 新しい状態オブジェクト
         */
        getState: () => ({ ...state }),
        /**
         * @returns {{canvasId: string|null, historyToken: number}} 書き出した時点の偽物
         */
        captureExportPoint: () => ({ canvasId: state.openCanvasId, historyToken: 3 }),
        /**
         * @param {Array<string|null>} canvasIds - 書き出した識別子
         * @param {object} point - 書き出した時点
         * @returns {void}
         */
        markExported: (canvasIds, point) => {
            marks.push({ canvasIds, point });
        },
        /**
         * @param {Function} listener - リスナー
         * @returns {void}
         */
        onChange: (listener) => {
            changeListener = listener;
        },
        /**
         * @param {string} id - 開くキャンバスの識別子
         * @returns {Promise<boolean>} 結果
         */
        openCanvas: (id) => {
            calls.push({ method: 'openCanvas', id });
            if (openResult === 'reject') {
                return Promise.reject(new Error('open failed'));
            }
            if (openResult === 'false') {
                return Promise.resolve(false);
            }
            if (openResult === 'true') {
                state.openCanvasId = target.id;
                state.openCanvasName = target.name;
                shapes = target.shapes;
                changeListener();
            }
            return Promise.resolve(true);
        },
    };
    const model = {
        /**
         * @returns {object[]} 図形一式のアイテム
         */
        getItems: () => toItems(shapes),
    };
    const ops = new CanvasFileOperations({ fileIO, canvasLibrary, inserter: {}, model, prepareInsert: () => {} });
    return { ops, calls, marks, state };
}

describe('CanvasFileOperations.exportCanvasSprite', () => {
    it('開いているキャンバスの識別子なら openCanvas を呼ばず、今の名前で1回書き出して true', async () => {
        const shapes = [makeShape('line', 'a')];
        const { ops, calls } = createHarness({ currentShapes: shapes });
        assert.equal(await ops.exportCanvasSprite('canvas-a'), true);
        assert.deepEqual(calls, [
            { method: 'downloadSpriteModule', text: CodeExporter.toModuleText(SpriteSerializer.serialize(toItems(shapes))), name: 'ship' },
        ]);
    });

    it('ほかの識別子なら openCanvas(id) を1回呼んでから、開いた後の名前と図形で1回書き出して true', async () => {
        const targetShapes = [makeShape('line', 'x'), makeShape('circle', 'y')];
        const { ops, calls } = createHarness({
            currentShapes: [makeShape('line', 'a')],
            target: { id: 'canvas-b', name: 'boat', shapes: targetShapes },
        });
        assert.equal(await ops.exportCanvasSprite('canvas-b'), true);
        assert.deepEqual(calls, [
            { method: 'openCanvas', id: 'canvas-b' },
            { method: 'downloadSpriteModule', text: CodeExporter.toModuleText(SpriteSerializer.serialize(toItems(targetShapes))), name: 'boat' },
        ]);
        assert.equal(ops.getState().fileNotice, null);
    });

    it('openCanvas が false なら書き出さず false。知らせは null のまま', async () => {
        const { ops, calls } = createHarness({ openResult: 'false' });
        assert.equal(await ops.exportCanvasSprite('canvas-b'), false);
        assert.deepEqual(calls, [{ method: 'openCanvas', id: 'canvas-b' }]);
        assert.equal(ops.getState().fileNotice, null);
    });

    it('openCanvas が true でも openCanvasId が替わらなければ書き出さず false', async () => {
        const { ops, calls } = createHarness({ openResult: 'noSwitch' });
        assert.equal(await ops.exportCanvasSprite('canvas-b'), false);
        assert.deepEqual(calls.map((c) => c.method), ['openCanvas']);
        assert.equal(ops.getState().fileNotice, null);
    });

    it('openCanvas が reject したら console.warn して false。reject しない', async (t) => {
        const warn = silenceWarn(t);
        const { ops, calls } = createHarness({ openResult: 'reject' });
        assert.equal(await ops.exportCanvasSprite('canvas-b'), false);
        assert.deepEqual(calls.map((c) => c.method), ['openCanvas']);
        assert.equal(warn.mock.callCount(), 1);
        assert.equal(ops.getState().fileNotice, null);
    });

    it('loading のとき何も呼ばず false', async () => {
        const { ops, calls } = createHarness({ libraryState: { loading: true } });
        assert.equal(await ops.exportCanvasSprite('canvas-b'), false);
        assert.deepEqual(calls, []);
    });

    it('busy のとき何も呼ばず false。前の知らせが残る', async () => {
        const { ops, calls } = createHarness({ libraryState: { busy: true } });
        ops.reportSavedDataEraseFailed();
        const before = ops.getState().fileNotice;
        assert.equal(await ops.exportCanvasSprite('canvas-a'), false);
        assert.deepEqual(calls, []);
        assert.deepEqual(ops.getState().fileNotice, before);
        assert.equal(before.kind, 'savedDataEraseFailed');
    });

    it('図形0個のキャンバスも書き出す', async () => {
        const { ops, calls } = createHarness({ target: { id: 'canvas-b', name: 'empty', shapes: [] } });
        assert.equal(await ops.exportCanvasSprite('canvas-b'), true);
        const download = calls.find((c) => c.method === 'downloadSpriteModule');
        assert.equal(download.name, 'empty');
        assert.equal(JSON.parse(CodeExporter.extractSpriteDataText(download.text)).bounds, null);
    });

    it('ダウンロードの例外は spriteExportFailed の知らせで false（exportSprite と同じ）', async (t) => {
        const warn = silenceWarn(t);
        const { ops } = createHarness({ failDownload: true });
        assert.equal(await ops.exportCanvasSprite('canvas-a'), false);
        assert.deepEqual(ops.getState().fileNotice, { kind: 'spriteExportFailed', fileName: null, skippedCount: 0 });
        assert.equal(warn.mock.callCount(), 1);
    });

    it('開いた後の書き出しで markExported を呼び、開けなかったときは呼ばない', async () => {
        const opened = createHarness({ target: { id: 'canvas-b', name: 'boat', shapes: [] } });
        assert.equal(await opened.ops.exportCanvasSprite('canvas-b'), true);
        assert.deepEqual(opened.marks, [{ canvasIds: ['canvas-b'], point: { canvasId: 'canvas-b', historyToken: 3 } }]);
        const notOpened = createHarness({ openResult: 'false' });
        assert.equal(await notOpened.ops.exportCanvasSprite('canvas-b'), false);
        assert.deepEqual(notOpened.marks, []);
    });
});
