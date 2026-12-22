/**
 * 責務: CanvasFileOperationsのzipで保存（exportContainerZip・exportProjectZip）の受理条件・処理中の扱い・zipExporterへ渡す値・知らせを、
 * 注入する依存の偽物と公開APIのみを通して検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CanvasFileOperations } from '../../../js/common/edit/CanvasFileOperations.js';
import { SpriteSerializer } from '../../../js/common/io/SpriteSerializer.js';
import { CodeExporter } from '../../../js/common/io/CodeExporter.js';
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
 * 線を1つ作る。
 * @param {string} id - 図形のid
 * @returns {object} 図形インスタンス
 */
function makeLine(id) {
    const shape = new Line(10, 20, 60, 80);
    shape.updateDraftEnd(60, 80);
    shape.id = id;
    return shape;
}

/**
 * 注入する依存の偽物一式と、呼び出しの記録を新しく作る。
 * @param {object} [options] - 偽物の設定
 * @param {object} [options.libraryState] - getState の上書き値
 * @param {boolean} [options.markThrows] - markExported が例外を投げるか
 * @param {Function} [options.exportContainer] - zipExporter.exportContainer の実装（既定は downloaded: true・名前なしで解決する）
 * @returns {object} 偽物を注入した CanvasFileOperations と記録
 */
function createHarness({ libraryState = {}, exportContainer = null, markThrows = false, withCharacterMarks = false, characterMarksThrows = false } = {}) {
    const characterMarkCalls = [];
    const characterMarks = withCharacterMarks
        ? {
            /**
             * @param {Array<object>} records - 入れたキャラクターの記録
             * @returns {void}
             */
            markExported: (records) => {
                characterMarkCalls.push(records);
                if (characterMarksThrows) {
                    throw new Error('characterMarks failed');
                }
            },
        }
        : undefined;
    const shapes = [makeLine('a')];
    const exportCalls = [];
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
        project: { id: 'project-1', name: 'P' },
        ...libraryState,
    };
    const canvasLibrary = {
        /**
         * @returns {object} 新しい状態オブジェクト
         */
        getState: () => ({ ...state }),
        /**
         * @returns {{canvasId: string|null, historyToken: number}} 書き出した時点の偽物（zip の依頼を作る時点の記録つき）
         */
        captureExportPoint: () => {
            marks.push('capture');
            return { canvasId: state.openCanvasId, historyToken: 5 };
        },
        /**
         * @param {Array<string|null>} canvasIds - 書き出した識別子
         * @param {object} point - 書き出した時点
         * @returns {void}
         */
        markExported: (canvasIds, point) => {
            marks.push({ canvasIds, point });
            if (markThrows) {
                throw new Error('markExported failed');
            }
        },
        /**
         * @returns {void}
         */
        onChange: () => {},
    };
    const model = {
        /**
         * @returns {object[]} 図形一式のアイテム
         */
        getItems: () => toItems(shapes),
    };
    const zipExporter = {
        /**
         * @param {object} request - 手順への依頼
         * @returns {Promise<object>} 結果
         */
        exportContainer: (request) => {
            exportCalls.push(request);
            return exportContainer
                ? exportContainer(request)
                : Promise.resolve({ downloaded: true, incompleteNames: [] });
        },
    };
    const ops = new CanvasFileOperations({
        fileIO: {}, canvasLibrary, inserter: {}, model, zipExporter, characterMarks, prepareInsert: () => {},
    });
    return { ops, exportCalls, marks, shapes, state, characterMarkCalls };
}

describe('CanvasFileOperations.exportContainerZip', () => {
    it('loading・busy なら zipExporter を呼ばず false で、知らせを変えない', async () => {
        for (const libraryState of [{ loading: true }, { busy: true }]) {
            const { ops, exportCalls } = createHarness({ libraryState });
            assert.equal(await ops.exportContainerZip('project-1'), false);
            assert.equal(exportCalls.length, 0);
            assert.equal(ops.getState().fileNotice, null);
        }
    });

    it('不受理のとき、前の知らせは残る', async (t) => {
        silenceWarn(t);
        const { ops, state } = createHarness({ exportContainer: () => Promise.reject(new Error('x')) });
        await ops.exportContainerZip('project-1');
        const notice = ops.getState().fileNotice;
        assert.notEqual(notice, null);
        state.busy = true;
        assert.equal(await ops.exportContainerZip('project-1'), false);
        assert.equal(ops.getState().fileNotice, notice);
    });

    it("'unavailable' でも受理する", async () => {
        const { ops, exportCalls } = createHarness({ libraryState: { issue: 'unavailable', canManage: false } });
        assert.equal(await ops.exportContainerZip('project-1'), true);
        assert.equal(exportCalls.length, 1);
    });

    it('処理中は busy が真で、終わると偽になる', async () => {
        let resolveExport;
        const { ops } = createHarness({
            exportContainer: () => new Promise((resolve) => { resolveExport = resolve; }),
        });
        const promise = ops.exportContainerZip('project-1');
        assert.equal(ops.getState().busy, true);
        resolveExport({ downloaded: true, incompleteNames: [] });
        assert.equal(await promise, true);
        assert.equal(ops.getState().busy, false);
    });

    it('受理時に前の知らせが消える（受理直後の通知の時点で null）', async (t) => {
        silenceWarn(t);
        let fail = true;
        const { ops } = createHarness({
            exportContainer: () => (fail
                ? Promise.reject(new Error('x'))
                : Promise.resolve({ downloaded: true, incompleteNames: [] })),
        });
        await ops.exportContainerZip('project-1');
        assert.notEqual(ops.getState().fileNotice, null);
        fail = false;
        const seen = [];
        ops.onChange(() => seen.push(ops.getState().fileNotice));
        assert.equal(await ops.exportContainerZip('project-1'), true);
        assert.equal(seen[0], null);
        assert.equal(ops.getState().fileNotice, null);
    });

    it('exportContainer へ containerId・押した時点の openCanvasId・model.getItems の値・出力（JS）と同じ組み立ての toModuleText を渡す', async () => {
        const { ops, exportCalls, shapes } = createHarness();
        assert.equal(await ops.exportContainerZip('folder-9'), true);
        assert.equal(exportCalls.length, 1);
        const request = exportCalls[0];
        assert.equal(request.containerId, 'folder-9');
        assert.equal(request.openCanvas.id, 'canvas-a');
        assert.deepEqual(request.openCanvas.items, toItems(shapes));
        const expected = CodeExporter.toModuleText(SpriteSerializer.serialize(toItems(shapes)));
        assert.equal(request.toModuleText(request.openCanvas.items), expected);
    });

    it('incompleteNames があれば zipIncomplete と canvasNames（並び順のまま）の知らせを出して true', async () => {
        const { ops } = createHarness({
            exportContainer: () => Promise.resolve({ downloaded: true, incompleteNames: ['B', 'A'] }),
        });
        assert.equal(await ops.exportContainerZip('project-1'), true);
        assert.deepEqual(ops.getState().fileNotice, {
            kind: 'zipIncomplete', fileName: null, skippedCount: 0, canvasNames: ['B', 'A'],
        });
    });

    it('incompleteNames が空なら知らせなしで true', async () => {
        const { ops } = createHarness();
        assert.equal(await ops.exportContainerZip('project-1'), true);
        assert.equal(ops.getState().fileNotice, null);
    });

    it('downloaded: false は知らせなしで false', async () => {
        const { ops } = createHarness({
            exportContainer: () => Promise.resolve({ downloaded: false, incompleteNames: [] }),
        });
        assert.equal(await ops.exportContainerZip('project-1'), false);
        assert.equal(ops.getState().fileNotice, null);
        assert.equal(ops.getState().busy, false);
    });

    it('reject は console.warn・zipExportFailed・false で、reject しない', async (t) => {
        const warn = silenceWarn(t);
        const { ops } = createHarness({ exportContainer: () => Promise.reject(new Error('x')) });
        assert.equal(await ops.exportContainerZip('project-1'), false);
        assert.equal(warn.mock.callCount(), 1);
        assert.deepEqual(ops.getState().fileNotice, { kind: 'zipExportFailed', fileName: null, skippedCount: 0 });
        assert.equal(ops.getState().busy, false);
    });

    it('同期の例外も console.warn・zipExportFailed・false になる', async (t) => {
        const warn = silenceWarn(t);
        const { ops } = createHarness({
            exportContainer: () => { throw new Error('sync'); },
        });
        assert.equal(await ops.exportContainerZip('project-1'), false);
        assert.equal(warn.mock.callCount(), 1);
        assert.equal(ops.getState().fileNotice.kind, 'zipExportFailed');
        assert.equal(ops.getState().busy, false);
    });
});

describe('CanvasFileOperations.exportProjectZip', () => {
    it('project.id を exportContainer へ渡す', async () => {
        const { ops, exportCalls } = createHarness();
        assert.equal(await ops.exportProjectZip(), true);
        assert.equal(exportCalls.length, 1);
        assert.equal(exportCalls[0].containerId, 'project-1');
    });

    it('project が null なら呼ばずに false', async () => {
        const { ops, exportCalls } = createHarness({ libraryState: { project: null } });
        assert.equal(await ops.exportProjectZip(), false);
        assert.equal(exportCalls.length, 0);
        assert.equal(ops.getState().fileNotice, null);
    });

    it('downloaded が真なら exportedCanvasIds と、最初の await より前に取った point で markExported を呼ぶ', async () => {
        let resolveExport;
        const { ops, marks, state } = createHarness({
            exportContainer: () => new Promise((resolve) => { resolveExport = resolve; }),
        });
        const promise = ops.exportContainerZip('project-1');
        assert.deepEqual(marks, ['capture']);
        state.openCanvasId = 'canvas-z';
        resolveExport({ downloaded: true, incompleteNames: [], exportedCanvasIds: ['canvas-a', 'canvas-c'] });
        assert.equal(await promise, true);
        assert.deepEqual(marks, [
            'capture',
            { canvasIds: ['canvas-a', 'canvas-c'], point: { canvasId: 'canvas-a', historyToken: 5 } },
        ]);
    });

    it('exportedCanvasIds が配列でなければ空で渡す', async () => {
        const { ops, marks } = createHarness();
        assert.equal(await ops.exportContainerZip('project-1'), true);
        assert.deepEqual(marks[1].canvasIds, []);
    });

    it('downloaded が偽・exportContainer の例外では markExported を呼ばない', async (t) => {
        silenceWarn(t);
        const declined = createHarness({
            exportContainer: () => Promise.resolve({ downloaded: false, incompleteNames: [], exportedCanvasIds: [] }),
        });
        await declined.ops.exportContainerZip('project-1');
        assert.deepEqual(declined.marks, ['capture']);
        const failed = createHarness({ exportContainer: () => Promise.reject(new Error('x')) });
        await failed.ops.exportContainerZip('project-1');
        assert.deepEqual(failed.marks, ['capture']);
    });

    it('markExported が例外を投げても true のままで、知らせを出さない', async (t) => {
        const warn = silenceWarn(t);
        const { ops } = createHarness({ markThrows: true });
        assert.equal(await ops.exportContainerZip('project-1'), true);
        assert.equal(ops.getState().fileNotice, null);
        assert.equal(warn.mock.callCount(), 1);
    });
});

describe('CanvasFileOperations.exportContainerZip のキャラクター', () => {
    const record = { id: 'c1', name: 'hero', document: { parts: [] } };

    it('downloaded が真なら入れたキャラクター（exportedCharacters）だけを characterMarks.markExported へ渡す', async () => {
        const { ops, characterMarkCalls } = createHarness({
            withCharacterMarks: true,
            exportContainer: () => Promise.resolve({
                downloaded: true, incompleteNames: [], exportedCharacters: [record], blockedCharacters: [{ characterName: 'x', canvasNames: ['a'] }],
            }),
        });
        assert.equal(await ops.exportContainerZip('project-1'), true);
        assert.deepEqual(characterMarkCalls, [[record]]);
    });

    it('exportedCharacters が配列でなければ空で渡す', async () => {
        const { ops, characterMarkCalls } = createHarness({ withCharacterMarks: true });
        assert.equal(await ops.exportContainerZip('project-1'), true);
        assert.deepEqual(characterMarkCalls, [[]]);
    });

    it('downloaded が偽・失敗では characterMarks.markExported を呼ばない', async (t) => {
        silenceWarn(t);
        const declined = createHarness({
            withCharacterMarks: true,
            exportContainer: () => Promise.resolve({ downloaded: false, incompleteNames: [], exportedCharacters: [record] }),
        });
        await declined.ops.exportContainerZip('project-1');
        assert.equal(declined.characterMarkCalls.length, 0);
        const failed = createHarness({ withCharacterMarks: true, exportContainer: () => Promise.reject(new Error('x')) });
        await failed.ops.exportContainerZip('project-1');
        assert.equal(failed.characterMarkCalls.length, 0);
    });

    it('characterMarks.markExported の例外は console.warn のみで、true のまま・知らせを出さない', async (t) => {
        const warn = silenceWarn(t);
        const { ops } = createHarness({ withCharacterMarks: true, characterMarksThrows: true });
        assert.equal(await ops.exportContainerZip('project-1'), true);
        assert.equal(ops.getState().fileNotice, null);
        assert.equal(warn.mock.callCount(), 1);
    });

    it('blockedCharacters・missingParts だけでも zipIncomplete を出し、空のキーは持たない', async () => {
        const blocked = [{ characterName: 'hero', canvasNames: ['a', 'A'] }];
        const missing = [{ characterName: 'mage', partNames: ['arm'] }];
        const both = createHarness({
            exportContainer: () => Promise.resolve({ downloaded: true, incompleteNames: [], blockedCharacters: blocked, missingParts: missing }),
        });
        assert.equal(await both.ops.exportContainerZip('project-1'), true);
        assert.deepEqual(both.ops.getState().fileNotice, {
            kind: 'zipIncomplete', fileName: null, skippedCount: 0, canvasNames: [], blockedCharacters: blocked, missingParts: missing,
        });
        const onlyMissing = createHarness({
            exportContainer: () => Promise.resolve({ downloaded: true, incompleteNames: ['B'], blockedCharacters: [], missingParts: missing }),
        });
        await onlyMissing.ops.exportContainerZip('project-1');
        const notice = onlyMissing.ops.getState().fileNotice;
        assert.equal('blockedCharacters' in notice, false);
        assert.deepEqual(notice.missingParts, missing);
        assert.deepEqual(notice.canvasNames, ['B']);
    });

    it('characterMarks が無いときは今のまま（印に触れず、知らせは出る）', async () => {
        const { ops } = createHarness({
            exportContainer: () => Promise.resolve({ downloaded: true, incompleteNames: [], exportedCharacters: [record] }),
        });
        assert.equal(await ops.exportContainerZip('project-1'), true);
        assert.equal(ops.getState().fileNotice, null);
    });
});
