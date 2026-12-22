/**
 * 責務: CanvasFileOperationsのドロップの読み込み（importDrop）の受理・処理中・失敗で止めないこと・手順へ渡す readFile／importItems の働きを、
 * 注入する依存の偽物と公開APIのみを通して検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CanvasFileOperations } from '../../../js/common/edit/CanvasFileOperations.js';
import { DocumentSerializer } from '../../../js/common/io/DocumentSerializer.js';
import { CharacterModuleExporter } from '../../../js/character/io/CharacterModuleExporter.js';
import { SpriteSerializer } from '../../../js/common/io/SpriteSerializer.js';
import { CodeExporter } from '../../../js/common/io/CodeExporter.js';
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
 * 図形のid付きの線を作る。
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
 * `source.shapes` を図形データの配列で差し替えた、スプライトのJSのテキストを作る。
 * @param {object[]} shapesData - 図形データの配列
 * @returns {string} JSのテキスト
 */
function makeText(shapesData) {
    return CodeExporter.toModuleText({ ...SpriteSerializer.serialize([]), source: { ...DocumentSerializer.serialize([]), shapes: shapesData } });
}

/**
 * 不正な図形データ（未知の種別）を作る。
 * @returns {object} 不正な図形データ
 */
function makeBadShapeData() {
    return { type: 'triangle', id: 'x', points: [{ x: 0, y: 0 }, { x: 1, y: 1 }], strokeColor: '#000000', strokeWidth: 2 };
}

/**
 * 注入する依存の偽物一式と、呼び出しの記録を新しく作る。
 * @param {object} [options] - 偽物の設定
 * @param {object} [options.libraryState] - getState の上書き値
 * @param {Function} [options.run] - dropImporter.run の実装（既定は何もせず解決する）
 * @param {object} [options.characterReader] - 注入の characterReader（既定は無し）
 * @returns {object} 偽物を注入した CanvasFileOperations と記録
 */
function createHarness({ libraryState = {}, run = null, characterReader = undefined } = {}) {
    const calls = [];
    const runCalls = [];
    const insertCalls = [];
    const state = {
        loading: false,
        busy: false,
        canManage: true,
        openCanvasId: 'canvas-a',
        openCanvasName: 'A',
        canvases: [],
        issue: null,
        hasSaveProblem: false,
        ...libraryState,
    };
    const fileIO = {
        /**
         * @param {{name: string}} file - ファイルの偽物
         * @returns {string} ファイル名
         */
        getFileName: (file) => file.name,
        /**
         * @param {{text?: string, readError?: Error}} file - ファイルの偽物
         * @returns {Promise<string>} 中身（readError があれば reject）
         */
        readText: (file) => (file.readError ? Promise.reject(file.readError) : Promise.resolve(file.text)),
        /**
         * @param {string} name - ファイル名
         * @returns {string} 名前
         */
        toCanvasName: (name) => name,
    };
    const canvasLibrary = {
        /**
         * @returns {object} 新しい状態オブジェクト
         */
        getState: () => ({ ...state }),
        /**
         * @returns {void}
         */
        onChange: () => {},
    };
    const inserter = {
        /**
         * @param {{shapes: object[]}} documentData - 作業データ
         * @param {number} dx - X方向のずらし量
         * @param {number} dy - Y方向のずらし量
         * @returns {object} 追加結果の偽物
         */
        insertDocument: (documentData, dx, dy) => {
            calls.push('insertDocument');
            insertCalls.push({ documentData, dx, dy });
            return { ok: true, insertedIds: documentData.shapes.map((_, i) => `new-${i}`), skipped: [{ reason: 'x' }, { reason: 'y' }], error: null };
        },
    };
    const dropImporter = {
        /**
         * @param {object} request - 手順への依頼
         * @returns {Promise<*>} 結果
         */
        run: (request) => {
            runCalls.push(request);
            return run ? run(request) : Promise.resolve(null);
        },
    };
    const ops = new CanvasFileOperations({
        fileIO,
        canvasLibrary,
        inserter,
        model: { getItems: () => [] },
        dropImporter,
        characterReader,
        fileKinds: [{ kind: 'character', label: 'キャラクターファイル', readText: (text) => CharacterModuleExporter.readModuleText(text) }],
        prepareInsert: () => {
            calls.push('prepareInsert');
        },
    });
    return { ops, state, calls, runCalls, insertCalls };
}

/**
 * 手順へ渡された request を取り出すため、run を即解決で1回走らせる。
 * @param {object} harness - createHarness の結果
 * @returns {Promise<object>} run に渡された request
 */
async function captureRequest(harness) {
    await harness.ops.importDrop({ files: [], folders: [] }, false);
    return harness.runCalls[0];
}

describe('CanvasFileOperations.importDrop: 受理・処理中', () => {
    it('loading・busy なら run を呼ばず false で、知らせを変えない', async () => {
        for (const libraryState of [{ loading: true }, { busy: true }]) {
            const h = createHarness({ libraryState });
            h.ops.reportUnderlayNotice('underlayReadFailed');
            const notice = h.ops.getState().fileNotice;
            assert.equal(await h.ops.importDrop({ files: [], folders: [] }, false), false);
            assert.equal(h.runCalls.length, 0);
            assert.equal(h.ops.getState().fileNotice, notice);
        }
    });

    it('canManage が偽でも受理して run を呼ぶ', async () => {
        const h = createHarness({ libraryState: { canManage: false, issue: 'unavailable' } });
        assert.equal(await h.ops.importDrop({ files: [], folders: [] }, false), true);
        assert.equal(h.runCalls.length, 1);
    });

    it('run を待つ間 busy が真で、終われば偽になる', async () => {
        let release;
        const h = createHarness({ run: () => new Promise((resolve) => { release = resolve; }) });
        const promise = h.ops.importDrop({ files: [], folders: [] }, false);
        assert.equal(h.ops.getState().busy, true);
        release(null);
        assert.equal(await promise, true);
        assert.equal(h.ops.getState().busy, false);
    });

    it('受理で fileNotice が消える', async () => {
        const h = createHarness();
        h.ops.reportUnderlayNotice('underlaySaveFailed');
        assert.notEqual(h.ops.getState().fileNotice, null);
        await h.ops.importDrop({ files: [], folders: [] }, false);
        assert.equal(h.ops.getState().fileNotice, null);
    });

    it('run の reject・同期の例外で false を返し reject せず、busy は偽に戻る', async (t) => {
        silenceWarn(t);
        for (const run of [() => Promise.reject(new Error('x')), () => { throw new Error('y'); }]) {
            const h = createHarness({ run });
            assert.equal(await h.ops.importDrop({ files: [], folders: [] }, false), false);
            assert.equal(h.ops.getState().busy, false);
        }
    });

    it('captured をそのまま渡し、shiftKey は true だけが真', async () => {
        const captured = { files: [], folders: [] };
        for (const [input, expected] of [[true, true], [false, false], [undefined, false], ['true', false], [1, false]]) {
            const h = createHarness();
            await h.ops.importDrop(captured, input);
            assert.equal(h.runCalls[0].captured, captured);
            assert.equal(h.runCalls[0].shiftKey, expected);
        }
    });
});

describe('CanvasFileOperations.importDrop: 渡す readFile', () => {
    it('読めない（読み取りの失敗・解析できない・全部読めない）は unreadable・items は空', async (t) => {
        silenceWarn(t);
        const h = createHarness();
        const { readFile } = await captureRequest(h);
        const cases = [
            { name: 'a.js', readError: new Error('read failed') },
            { name: 'a.js', text: 'not json' },
            { name: 'a.js', text: makeText([makeBadShapeData(), makeBadShapeData()]) },
        ];
        for (const file of cases) {
            assert.deepStrictEqual(await readFile(file), { kind: 'unreadable', skippedCount: 0, items: [] });
        }
    });

    it('図形0個は empty', async () => {
        const h = createHarness();
        const { readFile } = await captureRequest(h);
        const outcome = await readFile({ name: 'a.js', text: makeText([]) });
        assert.equal(outcome.kind, 'empty');
        assert.equal(outcome.skippedCount, 0);
        assert.deepStrictEqual(outcome.items, []);
    });

    it('一部だけ読めたら partial（個数）、全部読めたら all', async () => {
        const h = createHarness();
        const { readFile } = await captureRequest(h);
        const goodData = DocumentSerializer.serialize([makeLine('s1')]).shapes[0];
        const partial = await readFile({ name: 'p.js', text: makeText([goodData, makeBadShapeData(), makeBadShapeData()]) });
        assert.equal(partial.kind, 'partial');
        assert.equal(partial.skippedCount, 2);
        assert.equal(partial.items.length, 1);
        const all = await readFile({ name: 'q.js', text: makeText([goodData]) });
        assert.equal(all.kind, 'all');
        assert.equal(all.skippedCount, 0);
        assert.equal(all.items.length, 1);
    });

    it('readFile は知らせ欄（fileNotice）を変えない', async (t) => {
        silenceWarn(t);
        const h = createHarness();
        const { readFile } = await captureRequest(h);
        await readFile({ name: 'a.js', text: 'not json' });
        assert.equal(h.ops.getState().fileNotice, null);
    });
});

describe('CanvasFileOperations.importDrop: 渡す importItems', () => {
    it('prepareInsert の後に insertDocument を (作業データ, 0, 0) で1回呼び、skipped の数を返す', async () => {
        const h = createHarness();
        const { importItems, readFile } = await captureRequest(h);
        const goodData = DocumentSerializer.serialize([makeLine('s1')]).shapes[0];
        const { items } = await readFile({ name: 'q.js', text: makeText([goodData]) });
        h.calls.length = 0;
        const outcome = importItems(items);
        assert.deepStrictEqual(outcome, { inserted: true, skippedCount: 2 });
        assert.deepStrictEqual(h.calls, ['prepareInsert', 'insertDocument']);
        assert.equal(h.insertCalls.length, 1);
        assert.equal(h.insertCalls[0].dx, 0);
        assert.equal(h.insertCalls[0].dy, 0);
        assert.equal(h.insertCalls[0].documentData.shapes.length, 1);
    });

    it('開始時と開いているキャンバスが違えば足さず inserted: false', async (t) => {
        silenceWarn(t);
        const h = createHarness();
        const { importItems } = await captureRequest(h);
        h.state.openCanvasId = 'canvas-b';
        h.calls.length = 0;
        assert.deepStrictEqual(importItems([]), { inserted: false, skippedCount: 0 });
        assert.deepStrictEqual(h.calls, []);
    });

    it('追加の結果が不正なら inserted: false', async (t) => {
        silenceWarn(t);
        const h = createHarness();
        const { importItems } = await captureRequest(h);
        // 図形0個を足すと insertedIds が空になり、追加できなかった扱いになる
        assert.deepStrictEqual(importItems([]), { inserted: false, skippedCount: 0 });
    });
});

describe('CanvasFileOperations.importDrop: キャラクター', () => {
    const CHARACTER_TEXT = CharacterModuleExporter.toModuleText({
        parts: [{
            part: { name: null, visible: true, x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1, flipX: false, flipY: false },
            canvasName: 'arm',
            spriteFileName: 'arm.js',
            spriteBounds: { minX: 0, minY: 0, maxX: 1, maxY: 1 },
        }],
    });

    it('isCharacterMode は true だけが真で、options が無ければ偽', async () => {
        for (const [options, expected] of [[{ isCharacterMode: true }, true], [{ isCharacterMode: false }, false], [{ isCharacterMode: 'true' }, false], [undefined, false], [{}, false]]) {
            const h = createHarness();
            await h.ops.importDrop({ files: [], folders: [] }, false, options);
            assert.equal(h.runCalls[0].isCharacterMode, expected);
        }
    });

    it('キャラクターファイルは読んだ中身のまま kind: character で返す（ファイル名の頭の印に頼らない）', async () => {
        const h = createHarness();
        const { readFile } = await captureRequest(h);
        for (const name of ['+hero.js', 'hero.js']) {
            const outcome = await readFile({ name, text: CHARACTER_TEXT });
            assert.equal(outcome.kind, 'character');
            assert.deepStrictEqual(outcome.items, []);
            assert.equal(outcome.skippedCount, 0);
            assert.equal(outcome.character.status, 'ok');
            assert.equal(outcome.character.parts.length, 1);
        }
    });

    it('新しい版のキャラクターファイルは kind: newerCharacter', async (t) => {
        silenceWarn(t);
        const h = createHarness();
        const { readFile } = await captureRequest(h);
        const json = CharacterModuleExporter.extractCharacterDataText(CHARACTER_TEXT);
        const data = JSON.parse(json);
        data.formatVersion = 9999;
        const outcome = await readFile({ name: '+new.js', text: CHARACTER_TEXT.replace(json, JSON.stringify(data)) });
        assert.deepStrictEqual(outcome, { kind: 'newerCharacter', skippedCount: 0, items: [] });
    });

    it('処理中を終えた後に showOpenedCharacter を呼ぶ（run の間は呼ばない・不受理では呼ばない・例外でも呼ぶ）', async (t) => {
        silenceWarn(t);
        const log = [];
        let h;
        const characterReader = {
            openCharacterFile: async () => 'opened',
            showOpenedCharacter: () => {
                log.push(['show', h.ops.getState().busy]);
            },
        };
        h = createHarness({ characterReader, run: async () => { log.push(['run', h.ops.getState().busy]); } });
        await h.ops.importDrop({ files: [], folders: [] }, false);
        assert.deepStrictEqual(log, [['run', true], ['show', false]]);

        log.length = 0;
        h = createHarness({ characterReader, libraryState: { busy: true } });
        await h.ops.importDrop({ files: [], folders: [] }, false);
        assert.deepStrictEqual(log, []);

        h = createHarness({ characterReader, run: () => Promise.reject(new Error('x')) });
        assert.equal(await h.ops.importDrop({ files: [], folders: [] }, false), false);
        assert.deepStrictEqual(log, [['show', false]]);
    });

    it('showOpenedCharacter の例外・characterReader が無いときも importDrop は成功する', async (t) => {
        silenceWarn(t);
        const throwing = createHarness({ characterReader: { openCharacterFile: async () => 'opened', showOpenedCharacter: () => { throw new Error('x'); } } });
        assert.equal(await throwing.ops.importDrop({ files: [], folders: [] }, false), true);
        const none = createHarness();
        assert.equal(await none.ops.importDrop({ files: [], folders: [] }, false), true);
    });
});
