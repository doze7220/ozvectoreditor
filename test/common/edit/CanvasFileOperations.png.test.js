/**
 * 責務: CanvasFileOperationsの出力（PNG：exportPng）の手順（受理条件・render/downloadPngの呼び出しと引数・処理中の扱い・失敗時の通知）を、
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
 * 図形を1つ作る。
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

const BOUNDS = { x: 1, y: 2, width: 30, height: 40 };
const CANVAS = { fake: 'canvas' };

/**
 * 注入する依存の偽物一式と、呼び出しの記録を新しく作る。
 * @param {object} [options] - 偽物の設定
 * @param {object[]} [options.shapes] - model.getItems が返す元の図形
 * @param {object} [options.libraryState] - getState の上書き値
 * @param {object|null} [options.bounds] - extentReader が返す外枠
 * @param {Function} [options.render] - render の実装（既定は CANVAS を解決する）
 * @param {Function} [options.downloadPng] - downloadPng の実装
 * @returns {object} 偽物を注入した CanvasFileOperations と記録
 */
function createHarness({ shapes = [makeShape('line', 'a')], libraryState = {}, bounds = BOUNDS, render = null, downloadPng = null } = {}) {
    const renderCalls = [];
    const downloadCalls = [];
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
    const fileIO = {
        /**
         * @param {object} canvas - canvas
         * @param {string} name - 名前
         * @returns {Promise<void>} 解決する Promise
         */
        downloadPng: (canvas, name) => {
            downloadCalls.push({ canvas, name });
            return downloadPng ? downloadPng(canvas, name) : Promise.resolve();
        },
    };
    const markCalls = [];
    const canvasLibrary = {
        /**
         * @returns {object} 新しい状態オブジェクト
         */
        getState: () => ({ ...state }),
        /**
         * @returns {void}
         */
        onChange: () => {},
        /**
         * 出力（PNG）は印に触れない：呼ばれたら記録する。
         * @returns {object} 書き出した時点の偽物
         */
        captureExportPoint: () => {
            markCalls.push('captureExportPoint');
            return { canvasId: null, historyToken: 0 };
        },
        /**
         * @returns {void}
         */
        markExported: () => {
            markCalls.push('markExported');
        },
    };
    const model = {
        /**
         * @returns {object[]} 図形一式のアイテム
         */
        getItems: () => toItems(shapes),
    };
    const extentReader = {
        /**
         * @returns {object|null} 外枠
         */
        getAllGeometryBounds: () => bounds,
    };
    const pngRenderer = {
        /**
         * @param {...*} args - 引数
         * @returns {Promise<object>} canvas
         */
        render: (...args) => {
            renderCalls.push(args);
            return render ? render(...args) : Promise.resolve(CANVAS);
        },
    };
    const ops = new CanvasFileOperations({
        fileIO, canvasLibrary, inserter: {}, model, extentReader, pngRenderer, prepareInsert: () => {},
    });
    return { ops, renderCalls, downloadCalls, shapes, markCalls };
}

describe('CanvasFileOperations.exportPng', () => {
    it('render を (JSのテキスト, 外枠, 幅, 高さ) で1回呼び、返した値とキャンバス名で downloadPng を1回呼んで true', async () => {
        const { ops, renderCalls, downloadCalls, shapes } = createHarness();
        assert.equal(await ops.exportPng(64, 48), true);
        const moduleText = CodeExporter.toModuleText(SpriteSerializer.serialize(toItems(shapes)));
        assert.deepEqual(renderCalls, [[moduleText, BOUNDS, 64, 48]]);
        assert.equal(downloadCalls.length, 1);
        assert.equal(downloadCalls[0].canvas, CANVAS);
        assert.equal(downloadCalls[0].name, 'ship');
        assert.equal(ops.getState().fileNotice, null);
    });

    it('処理中は busy が真で、終わると偽になる', async () => {
        let resolveRender;
        const { ops } = createHarness({
            render: () => new Promise((resolve) => { resolveRender = resolve; }),
        });
        const promise = ops.exportPng(10, 10);
        assert.equal(ops.getState().busy, true);
        resolveRender(CANVAS);
        assert.equal(await promise, true);
        assert.equal(ops.getState().busy, false);
    });

    it('受理時に前の通知が消える（受理直後の通知の時点で null）', async (t) => {
        silenceWarn(t);
        let fail = true;
        const { ops } = createHarness({
            render: () => (fail ? Promise.reject(new Error('x')) : Promise.resolve(CANVAS)),
        });
        await ops.exportPng(10, 10);
        assert.notEqual(ops.getState().fileNotice, null);
        fail = false;
        const seen = [];
        ops.onChange(() => seen.push(ops.getState().fileNotice));
        assert.equal(await ops.exportPng(10, 10), true);
        assert.equal(seen[0], null);
        assert.equal(ops.getState().fileNotice, null);
    });

    for (const key of ['loading', 'busy']) {
        it(`${key} が真のときは何も呼ばず false`, async () => {
            const { ops, renderCalls, downloadCalls } = createHarness({ libraryState: { [key]: true } });
            assert.equal(await ops.exportPng(10, 10), false);
            assert.equal(renderCalls.length, 0);
            assert.equal(downloadCalls.length, 0);
            assert.equal(ops.getState().fileNotice, null);
        });
    }

    it('外枠が null なら render を呼ばず通知なしで false（処理中は戻る）', async () => {
        const { ops, renderCalls, downloadCalls } = createHarness({ bounds: null });
        assert.equal(await ops.exportPng(10, 10), false);
        assert.equal(renderCalls.length, 0);
        assert.equal(downloadCalls.length, 0);
        assert.equal(ops.getState().fileNotice, null);
        assert.equal(ops.getState().busy, false);
    });

    it('render の reject で console.warn と通知 pngExportFailed、false、reject しない', async (t) => {
        const warn = silenceWarn(t);
        const { ops, downloadCalls } = createHarness({ render: () => Promise.reject(new Error('render failed')) });
        assert.equal(await ops.exportPng(10, 10), false);
        assert.equal(warn.mock.callCount(), 1);
        assert.deepEqual(ops.getState().fileNotice, { kind: 'pngExportFailed', fileName: null, skippedCount: 0 });
        assert.equal(downloadCalls.length, 0);
        assert.equal(ops.getState().busy, false);
    });

    it('render の同期例外でも通知 pngExportFailed、false、reject しない', async (t) => {
        const warn = silenceWarn(t);
        const { ops } = createHarness({
            render: () => { throw new Error('sync failed'); },
        });
        assert.equal(await ops.exportPng(10, 10), false);
        assert.equal(warn.mock.callCount(), 1);
        assert.equal(ops.getState().fileNotice.kind, 'pngExportFailed');
    });

    it('downloadPng の reject・例外でも通知 pngExportFailed、false、reject しない', async (t) => {
        const warn = silenceWarn(t);
        const rejecting = createHarness({ downloadPng: () => Promise.reject(new Error('download failed')) });
        assert.equal(await rejecting.ops.exportPng(10, 10), false);
        assert.deepEqual(rejecting.ops.getState().fileNotice, { kind: 'pngExportFailed', fileName: null, skippedCount: 0 });
        const throwing = createHarness({
            downloadPng: () => { throw new Error('download threw'); },
        });
        assert.equal(await throwing.ops.exportPng(10, 10), false);
        assert.equal(throwing.ops.getState().fileNotice.kind, 'pngExportFailed');
        assert.equal(warn.mock.callCount(), 2);
    });

    it('openCanvasName が null のときは名前に空文字列を渡す', async () => {
        const { ops, downloadCalls } = createHarness({ libraryState: { openCanvasName: null } });
        assert.equal(await ops.exportPng(10, 10), true);
        assert.equal(downloadCalls[0].name, '');
    });

    it('出力（PNG）は印の口（captureExportPoint・markExported）を呼ばない', async () => {
        const { ops, markCalls } = createHarness();
        assert.equal(await ops.exportPng(10, 10), true);
        assert.deepEqual(markCalls, []);
    });
});
