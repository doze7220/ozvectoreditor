/**
 * 責務：CharacterFileOperations の `openCharacterFile`（結果の対応・開いた後に立つ知らせ・小窓と欄）と `openFile`（受理・知らせの写し）を、
 * 注入する偽物と公開APIだけで検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CharacterFileOperations } from '../../../js/character/edit/CharacterFileOperations.js';

/**
 * 偽物の依存と対象を作る。
 * @param {object} [options] - 状態・偽物の指定
 * @returns {object}
 */
function createFixture({ libraryBusy = false, loading = false, outcome = { status: 'imported', id: 'n1', missingPartNames: [], droppedCount: 0 }, openedOk = true, answer = 'cancel', promptResult = 'x' } = {}) {
    const log = [];
    const libraryState = {
        loading, busy: libraryBusy, canManage: true, canSwitchProject: true, openCharacterId: 'c1', openCharacterName: 'hero',
        characters: [], project: { id: 'p1', name: 'P' }, projects: [], issue: null, notice: null
    };
    const fileState = { busy: false, fileNotice: null, openImpl: async () => true };
    const libraryListeners = [];
    const characterLibrary = {
        getState: () => ({ ...libraryState, characters: [] }),
        onChange: (fn) => libraryListeners.push(fn),
        openCharacter: async () => true,
        switchProject: async () => true
    };
    const canvasFileOperations = {
        getState: () => ({ busy: fileState.busy, fileNotice: fileState.fileNotice }),
        onChange: () => {},
        runExclusiveTask: async (task) => ({ accepted: true, value: await task() }),
        exportProjectZip: async () => true,
        openFile: async (file) => { log.push(`canvas-open:${file}`); return fileState.openImpl(file); }
    };
    const importer = {
        importCharacter: async (request) => {
            log.push(`import:${request.fileName}:${request.loadedCanvases.length}`);
            if (outcome.status === 'imported' || outcome.status === 'conflict') {
                log.push(`resolved:${JSON.stringify(await request.resolveConflict({ projectName: 'P', conflict: { name: 'hero' }, suggestion: 'hero (2)' }))}`);
            }
            return outcome.status === 'conflict' ? { status: 'canceled' } : outcome;
        },
        openImported: async (id) => { log.push(`openImported:${id}`); return openedOk; }
    };
    const askNameConflict = async (options) => { log.push(`ask:${options.projectName}:${options.canvasName}:${options.itemKind}`); return answer; };
    const promptCharacterName = (suggestion) => { log.push(`prompt:${suggestion}`); return promptResult; };
    const marks = { listUnexportedIds: () => new Set(), markExported: () => {}, onChange: () => {} };
    const operations = new CharacterFileOperations({
        characterLibrary, canvasFileOperations, canvasLibrary: { getState: () => ({}), captureExportPoint: () => null, markExported: () => {} },
        model: { getItems: () => [] }, exporter: {}, marks, importer, askNameConflict, promptCharacterName
    });
    return { operations, log, fileState, libraryState, libraryListeners };
}

describe('CharacterFileOperations.openCharacterFile', () => {
    it('作って開いたら opened（読み込んだキャンバスは渡さない）', async () => {
        const { operations, log } = createFixture();
        assert.equal(await operations.openCharacterFile({ fileName: '+hero.js', read: {} }), 'opened');
        assert.ok(log.includes('import:+hero.js:0'));
        assert.ok(log.includes('openImported:n1'));
        assert.equal(operations.getState().fileNotice, null);
    });

    it('結果の対応：canceled / unavailable / saveFailed / 開けない', async () => {
        assert.equal(await createFixture({ outcome: { status: 'canceled' } }).operations.openCharacterFile({ fileName: 'a', read: {} }), 'canceled');
        assert.equal(await createFixture({ outcome: { status: 'unavailable' } }).operations.openCharacterFile({ fileName: 'a', read: {} }), 'unavailable');
        assert.equal(await createFixture({ outcome: { status: 'saveFailed' } }).operations.openCharacterFile({ fileName: 'a', read: {} }), 'failed');
        const notOpened = createFixture({ openedOk: false });
        assert.equal(await notOpened.operations.openCharacterFile({ fileName: 'a', read: {} }), 'failed');
        assert.equal(notOpened.operations.getState().fileNotice, null);
    });

    it('見つからないパーツ・捨てた要素の知らせは開いた後に立つ（開く前に立てない）', async () => {
        const { operations, log } = createFixture({ outcome: { status: 'imported', id: 'n1', missingPartNames: ['腕'], droppedCount: 2 } });
        assert.equal(await operations.openCharacterFile({ fileName: 'a', read: {} }), 'opened');
        assert.deepEqual(operations.getState().fileNotice, { kind: 'characterReadIncomplete', missingPartNames: ['腕'], droppedCount: 2, droppedCharacterAnchorCount: 0 });
        assert.ok(log.indexOf('openImported:n1') >= 0);
    });

    it('アンカーだけを捨てたときも知らせが立ち、数が入る', async () => {
        const { operations } = createFixture({ outcome: { status: 'imported', id: 'n1', missingPartNames: [], droppedCount: 0, droppedCharacterAnchorCount: 3 } });
        assert.equal(await operations.openCharacterFile({ fileName: 'a', read: {} }), 'opened');
        assert.deepEqual(operations.getState().fileNotice, { kind: 'characterReadIncomplete', missingPartNames: [], droppedCount: 0, droppedCharacterAnchorCount: 3 });
    });

    it('どれも無ければ知らせは立たず、結果にアンカーの数が無い前の形でも0として動く', async () => {
        const none = createFixture({ outcome: { status: 'imported', id: 'n1', missingPartNames: [], droppedCount: 0, droppedCharacterAnchorCount: 0 } });
        await none.operations.openCharacterFile({ fileName: 'a', read: {} });
        assert.equal(none.operations.getState().fileNotice, null);
        const legacy = createFixture({ outcome: { status: 'imported', id: 'n1', missingPartNames: [], droppedCount: 1 } });
        await legacy.operations.openCharacterFile({ fileName: 'a', read: {} });
        assert.deepEqual(legacy.operations.getState().fileNotice, { kind: 'characterReadIncomplete', missingPartNames: [], droppedCount: 1, droppedCharacterAnchorCount: 0 });
    });

    it('知らせはキャラクターが替わると消える', async () => {
        const { operations, libraryState, libraryListeners } = createFixture({ outcome: { status: 'imported', id: 'n1', missingPartNames: ['腕'], droppedCount: 0 } });
        await operations.openCharacterFile({ fileName: 'a', read: {} });
        libraryState.openCharacterId = 'n1';
        libraryListeners.forEach((fn) => fn());
        assert.equal(operations.getState().fileNotice, null);
    });

    it('小窓にはキャラクターの種類を渡し、答えを対応づける', async () => {
        const overwrite = createFixture({ answer: 'overwrite' });
        await overwrite.operations.openCharacterFile({ fileName: 'a', read: {} });
        assert.ok(overwrite.log.includes('ask:P:hero:character'));
        assert.ok(overwrite.log.includes('resolved:{"action":"overwrite"}'));
        const cancel = createFixture({ answer: 'cancel' });
        await cancel.operations.openCharacterFile({ fileName: 'a', read: {} });
        assert.ok(cancel.log.includes('resolved:{"action":"cancel"}'));
    });

    it('リネームは欄の名前、欄のキャンセル（文字列以外）は cancel', async () => {
        const rename = createFixture({ answer: 'rename', promptResult: 'new' });
        await rename.operations.openCharacterFile({ fileName: 'a', read: {} });
        assert.ok(rename.log.includes('prompt:hero (2)'));
        assert.ok(rename.log.includes('resolved:{"action":"rename","name":"new"}'));
        const canceled = createFixture({ answer: 'rename', promptResult: null });
        await canceled.operations.openCharacterFile({ fileName: 'a', read: {} });
        assert.ok(canceled.log.includes('resolved:{"action":"cancel"}'));
    });

    it('importer の例外は failed（reject しない）', async () => {
        const fixture = createFixture();
        const throwing = new CharacterFileOperations({
            characterLibrary: { getState: () => ({ ...fixture.libraryState, characters: [] }), onChange: () => {} },
            canvasFileOperations: { getState: () => ({ busy: false, fileNotice: null }), onChange: () => {} },
            canvasLibrary: {}, model: {}, exporter: {}, marks: { listUnexportedIds: () => new Set(), onChange: () => {} },
            importer: { importCharacter: async () => { throw new Error('boom'); }, openImported: async () => true }
        });
        const originalWarn = console.warn;
        console.warn = () => {};
        try {
            assert.equal(await throwing.openCharacterFile({ fileName: 'a', read: {} }), 'failed');
        } finally {
            console.warn = originalWarn;
        }
    });
});

describe('CharacterFileOperations.openFile', () => {
    it('loading・busy のときは受理せず canvasFileOperations を呼ばない', async () => {
        for (const options of [{ loading: true }, { libraryBusy: true }]) {
            const { operations, log } = createFixture(options);
            assert.equal(await operations.openFile('f'), false);
            assert.deepEqual(log, []);
        }
        const fixture = createFixture();
        fixture.fileState.busy = true;
        assert.equal(await fixture.operations.openFile('f'), false);
        assert.deepEqual(fixture.log, []);
    });

    it('受理したら canvasFileOperations.openFile の結果を返す', async () => {
        const { operations, log, fileState } = createFixture();
        assert.equal(await operations.openFile('f'), true);
        assert.deepEqual(log, ['canvas-open:f']);
        fileState.openImpl = async () => false;
        assert.equal(await operations.openFile('f'), false);
    });

    it('5つの種類の知らせだけを写す（fileName・skippedCount）', async () => {
        for (const kind of ['readFailed', 'partialRead', 'characterVersionUnsupported', 'characterUnavailable', 'characterOpenFailed']) {
            const { operations, fileState } = createFixture();
            fileState.openImpl = async () => { fileState.fileNotice = { kind, fileName: 'a.js', skippedCount: 3 }; return false; };
            await operations.openFile('f');
            const notice = operations.getState().fileNotice;
            assert.equal(notice.kind, kind);
            assert.equal(notice.fileName, 'a.js');
            assert.equal(notice.skippedCount, 3);
        }
        const other = createFixture();
        other.fileState.openImpl = async () => { other.fileState.fileNotice = { kind: 'zipExportFailed' }; return false; };
        await other.operations.openFile('f');
        assert.equal(other.operations.getState().fileNotice, null);
    });

    it('同じオブジェクトの知らせは写さず、受理したら前の知らせを消す', async () => {
        const { operations, fileState } = createFixture();
        fileState.fileNotice = { kind: 'readFailed', fileName: 'old.js' };
        await operations.openFile('f');
        assert.equal(operations.getState().fileNotice, null);
    });

    it('canvasFileOperations.openFile の例外は false', async () => {
        const { operations, fileState } = createFixture();
        fileState.openImpl = async () => { throw new Error('boom'); };
        const originalWarn = console.warn;
        console.warn = () => {};
        try {
            assert.equal(await operations.openFile('f'), false);
        } finally {
            console.warn = originalWarn;
        }
    });
});
