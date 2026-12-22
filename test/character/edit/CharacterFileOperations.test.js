/**
 * 責務：CharacterFileOperations の受理・処理中・知らせの決まり・印の当て方・状態の合成・プロジェクトのzipの知らせの写し・開く/切り替えの受け口・通知を、
 * 注入する偽物と公開APIだけで検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CharacterFileOperations } from '../../../js/character/edit/CharacterFileOperations.js';

/**
 * 偽物の依存と対象を作る。
 * @param {object} [options] - 初期状態と手順の偽物の指定
 * @returns {object}
 */
function createFixture({ library = {}, exporterResult = null, exporterError = null, accept = true } = {}) {
    const log = [];
    const libraryState = {
        loading: false, busy: false, canManage: true, canSwitchProject: true,
        openCharacterId: 'c1', openCharacterName: 'hero',
        characters: [{ id: 'c1', name: 'hero', isOpen: true }, { id: 'c2', name: 'mage', isOpen: false }],
        project: { id: 'p1', name: 'P' }, projects: [{ id: 'p1', name: 'P' }], issue: null, notice: null,
        ...library
    };
    const listeners = { library: [], canvasOps: [], marks: [] };
    const fileState = { busy: false, fileNotice: null, accept };
    const characterLibrary = {
        getState: () => ({ ...libraryState, characters: libraryState.characters.map((c) => ({ ...c })) }),
        onChange: (fn) => listeners.library.push(fn),
        openCharacter: async (id) => { log.push(`open:${id}`); return 'open-result'; },
        switchProject: async (id) => { log.push(`switch:${id}`); return 'switch-result'; }
    };
    const canvasFileOperations = {
        getState: () => ({ busy: fileState.busy, fileNotice: fileState.fileNotice }),
        onChange: (fn) => listeners.canvasOps.push(fn),
        runExclusiveTask: async (task) => {
            if (!fileState.accept) {
                return { accepted: false, value: undefined };
            }
            fileState.busy = true;
            log.push('task-start');
            try {
                return { accepted: true, value: await task() };
            } finally {
                fileState.busy = false;
            }
        },
        exportProjectZip: async () => {
            log.push(`zip-busy:${fileState.busy}`);
            if (fileState.zip) {
                return fileState.zip();
            }
            return true;
        }
    };
    const canvasLibrary = {
        getState: () => ({ openCanvasId: 'cv1' }),
        captureExportPoint: () => { log.push('capture'); return { canvasId: 'cv1', historyToken: 3 }; },
        markExported: (ids, point) => { log.push(`canvas-mark:${ids.join(',')}:${point.historyToken}`); }
    };
    const model = { getItems: () => { log.push('getItems'); return ['item']; } };
    const exporter = {
        exportCharacter: async (request) => {
            log.push(`exportCharacter:${request.characterId}:${request.openCanvas.id}:${request.openCanvas.items.length}`);
            if (exporterError) throw exporterError;
            return exporterResult;
        },
        exportCharacterSet: async (request) => {
            log.push(`exportCharacterSet:${request.characterId}`);
            if (exporterError) throw exporterError;
            return exporterResult;
        }
    };
    const unexported = new Set(['c2']);
    const marks = {
        listUnexportedIds: () => unexported,
        markExported: (records) => { log.push(`mark:${records.map((r) => r.id).join(',')}`); },
        onChange: (fn) => listeners.marks.push(fn)
    };
    const operations = new CharacterFileOperations({ characterLibrary, canvasFileOperations, canvasLibrary, model, exporter, marks });
    return { operations, log, libraryState, fileState, listeners, marks, characterLibrary };
}

const DONE = { downloaded: true, blockedCanvasNames: [], missingPartNames: [], exportedRecord: { id: 'c1', name: 'hero', document: {} } };

describe('CharacterFileOperations 状態の合成', () => {
    it('印・知らせ・busy・canSwitchProject を合成する', () => {
        const { operations, fileState } = createFixture();
        const state = operations.getState();
        assert.deepEqual(state.characters.map((c) => c.unexported), [false, true]);
        assert.equal(state.fileNotice, null);
        assert.equal(state.busy, false);
        assert.equal(state.canSwitchProject, true);
        fileState.busy = true;
        const busy = operations.getState();
        assert.equal(busy.busy, true);
        assert.equal(busy.canSwitchProject, false);
    });

    it('CharacterLibrary の busy・canSwitchProject もそのまま効く', () => {
        const { operations } = createFixture({ library: { busy: true, canSwitchProject: false } });
        assert.equal(operations.getState().busy, true);
        assert.equal(operations.getState().canSwitchProject, false);
    });
});

describe('CharacterFileOperations 受け口', () => {
    it('openCharacter：busy なら呼ばず false、偽なら結果をそのまま返す', async () => {
        const { operations, log, fileState } = createFixture();
        assert.equal(await operations.openCharacter('c2'), 'open-result');
        fileState.busy = true;
        assert.equal(await operations.openCharacter('c2'), false);
        assert.deepEqual(log, ['open:c2']);
    });

    it('switchProject：busy なら呼ばず false、偽なら結果をそのまま返す', async () => {
        const { operations, log, fileState } = createFixture();
        assert.equal(await operations.switchProject('p2'), 'switch-result');
        fileState.busy = true;
        assert.equal(await operations.switchProject('p2'), false);
        assert.deepEqual(log, ['switch:p2']);
    });
});

describe('CharacterFileOperations キャラクターだけ', () => {
    it('受理して手順を呼び、印を当てる（キャンバスの印・書き出した時点は取らない）', async () => {
        const { operations, log } = createFixture({ exporterResult: DONE });
        assert.equal(await operations.exportCharacter('c2'), true);
        assert.deepEqual(log, ['task-start', 'getItems', 'exportCharacter:c2:cv1:1', 'mark:c1']);
        assert.equal(operations.getState().fileNotice, null);
        assert.equal(operations.getState().busy, false);
    });

    it('読み込み中（loading）は受理しない', async () => {
        const { operations, log } = createFixture({ library: { loading: true }, exporterResult: DONE });
        assert.equal(await operations.exportCharacter('c1'), false);
        assert.deepEqual(log, []);
    });

    it('処理中（busy）は受理しない', async () => {
        const { operations, log, fileState } = createFixture({ exporterResult: DONE });
        fileState.busy = true;
        assert.equal(await operations.exportCharacter('c1'), false);
        assert.deepEqual(log, []);
    });

    it('runExclusiveTask が不受理なら手順を呼ばず false', async () => {
        const { operations, log } = createFixture({ exporterResult: DONE, accept: false });
        assert.equal(await operations.exportCharacter('c1'), false);
        assert.deepEqual(log, []);
        assert.equal(operations.getState().busy, false);
    });

    it('開いているキャラクターが無ければ exportOpenCharacter・exportCharacterSet は何もしない', async () => {
        const { operations, log } = createFixture({ library: { openCharacterId: null }, exporterResult: DONE });
        assert.equal(await operations.exportOpenCharacter(), false);
        assert.equal(await operations.exportCharacterSet(), false);
        assert.deepEqual(log, []);
    });

    it('exportOpenCharacter は開いているキャラクターを書き出す', async () => {
        const { operations, log } = createFixture({ exporterResult: DONE });
        assert.equal(await operations.exportOpenCharacter(), true);
        assert.ok(log.includes('exportCharacter:c1:cv1:1'));
    });

    it('同じ名前で書き出せない：知らせを出し印は変えない', async () => {
        const result = { downloaded: false, blockedCanvasNames: ['a', 'A'], missingPartNames: [], exportedRecord: DONE.exportedRecord };
        const { operations, log } = createFixture({ exporterResult: result });
        assert.equal(await operations.exportCharacter('c1'), false);
        assert.deepEqual(operations.getState().fileNotice, { kind: 'characterExportBlocked', canvasNames: ['a', 'A'] });
        assert.ok(!log.some((entry) => entry.startsWith('mark:')));
    });

    it('記録が無い（downloaded 偽・知らせなし）なら印も知らせも無い', async () => {
        const result = { downloaded: false, blockedCanvasNames: [], missingPartNames: [], exportedRecord: null };
        const { operations, log } = createFixture({ exporterResult: result });
        assert.equal(await operations.exportCharacter('zz'), false);
        assert.equal(operations.getState().fileNotice, null);
        assert.ok(!log.some((entry) => entry.startsWith('mark:')));
    });

    it('絵が無いパーツがあれば characterExportIncomplete（印は当てる）', async () => {
        const { operations, log } = createFixture({ exporterResult: { ...DONE, missingPartNames: ['腕'] } });
        assert.equal(await operations.exportCharacter('c1'), true);
        assert.deepEqual(operations.getState().fileNotice, { kind: 'characterExportIncomplete', missingPartNames: ['腕'], canvasNames: [] });
        assert.ok(log.includes('mark:c1'));
    });

    it('手順の例外は characterExportFailed（印は変えない・reject しない）', async () => {
        const original = console.warn;
        console.warn = () => {};
        try {
            const { operations, log } = createFixture({ exporterError: new Error('boom') });
            assert.equal(await operations.exportCharacter('c1'), false);
            assert.deepEqual(operations.getState().fileNotice, { kind: 'characterExportFailed' });
            assert.ok(!log.some((entry) => entry.startsWith('mark:')));
            assert.equal(operations.getState().busy, false);
        } finally {
            console.warn = original;
        }
    });

    it('markExported の例外は console.warn のみで結果は true', async () => {
        const original = console.warn;
        const warned = [];
        console.warn = (...args) => warned.push(args);
        try {
            const fixture = createFixture({ exporterResult: DONE });
            fixture.marks.markExported = () => { throw new Error('x'); };
            assert.equal(await fixture.operations.exportCharacter('c1'), true);
            assert.equal(warned.length, 1);
        } finally {
            console.warn = original;
        }
    });

    it('書き出しの後に loading が真なら印を当てない（一覧が空の間に控えを消さないため）', async () => {
        const fixture = createFixture({ exporterResult: DONE });
        const original = fixture.characterLibrary.getState;
        fixture.characterLibrary.getState = () => ({ ...original(), loading: fixture.log.includes('exportCharacter:c1:cv1:1') });
        assert.equal(await fixture.operations.exportCharacter('c1'), true);
        assert.ok(!fixture.log.some((entry) => entry.startsWith('mark:')));
    });

    it('処理中の間は busy が真で、通知される', async () => {
        const fixture = createFixture({ exporterResult: DONE });
        const busyAtChange = [];
        fixture.operations.onChange(() => busyAtChange.push(fixture.operations.getState().busy));
        await fixture.operations.exportCharacter('c1');
        assert.equal(busyAtChange[0], true);
        assert.equal(busyAtChange[busyAtChange.length - 1], false);
    });
});

describe('CharacterFileOperations 一式', () => {
    it('書き出した時点を取り、キャンバスの印も当てる', async () => {
        const result = { ...DONE, incompleteCanvasNames: [], exportedCanvasIds: ['cv1', 'cv2'] };
        const { operations, log } = createFixture({ exporterResult: result });
        assert.equal(await operations.exportCharacterSet(), true);
        assert.deepEqual(log, ['task-start', 'getItems', 'capture', 'exportCharacterSet:c1', 'mark:c1', 'canvas-mark:cv1,cv2:3']);
    });

    it('全部を入れられなかったキャンバスは知らせに出る', async () => {
        const result = { ...DONE, missingPartNames: ['腕'], incompleteCanvasNames: ['shield'], exportedCanvasIds: [] };
        const { operations } = createFixture({ exporterResult: result });
        assert.equal(await operations.exportCharacterSet(), true);
        assert.deepEqual(operations.getState().fileNotice, { kind: 'characterExportIncomplete', missingPartNames: ['腕'], canvasNames: ['shield'] });
    });

    it('書き出せなければ印を当てない', async () => {
        const result = { downloaded: false, blockedCanvasNames: ['a'], missingPartNames: [], exportedRecord: DONE.exportedRecord, incompleteCanvasNames: [], exportedCanvasIds: [] };
        const { operations, log } = createFixture({ exporterResult: result });
        assert.equal(await operations.exportCharacterSet(), false);
        assert.ok(!log.some((entry) => entry.startsWith('mark:') || entry.startsWith('canvas-mark:')));
    });
});

describe('CharacterFileOperations プロジェクトのzip', () => {
    it('受理して canvasFileOperations へ任せ、結果を返す', async () => {
        const { operations, log } = createFixture();
        assert.equal(await operations.exportProjectZip(), true);
        assert.deepEqual(log, ['zip-busy:false']);
    });

    it('処理中・読み込み中は受理しない', async () => {
        const busyFixture = createFixture();
        busyFixture.fileState.busy = true;
        assert.equal(await busyFixture.operations.exportProjectZip(), false);
        const loadingFixture = createFixture({ library: { loading: true } });
        assert.equal(await loadingFixture.operations.exportProjectZip(), false);
        assert.deepEqual(busyFixture.log.concat(loadingFixture.log), []);
    });

    it('新しく出た zipIncomplete を写す（キーは空なら持たない）', async () => {
        const fixture = createFixture();
        const notice = { kind: 'zipIncomplete', fileName: null, skippedCount: 0, canvasNames: ['a'], blockedCharacters: [{ characterName: 'h', canvasNames: ['x'] }] };
        fixture.fileState.zip = async () => { fixture.fileState.fileNotice = notice; return true; };
        await fixture.operations.exportProjectZip();
        assert.deepEqual(fixture.operations.getState().fileNotice, {
            kind: 'zipIncomplete', canvasNames: ['a'], blockedCharacters: [{ characterName: 'h', canvasNames: ['x'] }]
        });
    });

    it('zipExportFailed を写す', async () => {
        const fixture = createFixture();
        fixture.fileState.zip = async () => { fixture.fileState.fileNotice = { kind: 'zipExportFailed', fileName: null, skippedCount: 0 }; return false; };
        assert.equal(await fixture.operations.exportProjectZip(), false);
        assert.deepEqual(fixture.operations.getState().fileNotice, { kind: 'zipExportFailed' });
    });

    it('前と同じオブジェクトの知らせは写さない', async () => {
        const fixture = createFixture();
        fixture.fileState.fileNotice = { kind: 'zipIncomplete', fileName: null, skippedCount: 0, canvasNames: ['old'] };
        assert.equal(await fixture.operations.exportProjectZip(), true);
        assert.equal(fixture.operations.getState().fileNotice, null);
    });

    it('zip に関係しない種類の知らせは写さない', async () => {
        const fixture = createFixture();
        fixture.fileState.zip = async () => { fixture.fileState.fileNotice = { kind: 'readFailed', fileName: 'a', skippedCount: 0 }; return true; };
        await fixture.operations.exportProjectZip();
        assert.equal(fixture.operations.getState().fileNotice, null);
    });
});

describe('CharacterFileOperations 知らせを消す契機と通知', () => {
    it('開いているキャラクターが替わると知らせが消える', async () => {
        const result = { downloaded: false, blockedCanvasNames: ['a'], missingPartNames: [], exportedRecord: DONE.exportedRecord };
        const fixture = createFixture({ exporterResult: result });
        await fixture.operations.exportCharacter('c1');
        assert.equal(fixture.operations.getState().fileNotice.kind, 'characterExportBlocked');
        fixture.listeners.library.forEach((fn) => fn());
        assert.notEqual(fixture.operations.getState().fileNotice, null);
        fixture.libraryState.openCharacterId = 'c2';
        fixture.listeners.library.forEach((fn) => fn());
        assert.equal(fixture.operations.getState().fileNotice, null);
    });

    it('次の書き出しの受理で知らせが消える', async () => {
        const result = { downloaded: false, blockedCanvasNames: ['a'], missingPartNames: [], exportedRecord: DONE.exportedRecord };
        const fixture = createFixture({ exporterResult: result });
        await fixture.operations.exportCharacter('c1');
        assert.notEqual(fixture.operations.getState().fileNotice, null);
        await fixture.operations.exportProjectZip();
        assert.equal(fixture.operations.getState().fileNotice, null);
    });

    it('characterLibrary・canvasFileOperations・marks の通知が自分の購読者へ届く', () => {
        const fixture = createFixture();
        let count = 0;
        fixture.operations.onChange(() => { count += 1; });
        fixture.operations.onChange('not a function');
        fixture.listeners.library.forEach((fn) => fn());
        fixture.listeners.canvasOps.forEach((fn) => fn());
        fixture.listeners.marks.forEach((fn) => fn());
        assert.equal(count, 3);
    });
});
