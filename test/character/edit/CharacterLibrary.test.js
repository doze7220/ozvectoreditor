/**
 * 責務：CharacterLibrary の起動・保存先が使えないとき・開く・作る・名前の変更・削除・プロジェクトへの追いつき・みなしを、公開APIだけを通して検証する。
 * 実物の CharacterSerializer・toCanvasNameKey と、メモリ上の偽の保存先を組み合わせる。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CharacterLibrary } from '../../../js/character/edit/CharacterLibrary.js';
import * as serializer from '../../../js/character/io/CharacterSerializer.js';
import { toCanvasNameKey } from '../../../js/common/io/DocumentFileIO.js';

const PROJECTS = [{ id: 'p1', name: 'Game A' }, { id: 'p2', name: 'Game B' }];

/**
 * console.warn を、そのテストの終了時に自動で元へ戻るモックへ置き換えて抑止する。
 * @param {import('node:test').TestContext} t - テストコンテキスト
 * @returns {object} console.warn のモック
 */
function silenceWarn(t) {
    return t.mock.method(console, 'warn', () => {});
}

/**
 * 保存先から読んだままの形のキャラクターの記録を作る。
 * @param {string} id - 識別子
 * @param {string} name - 名前
 * @param {string} projectId - プロジェクトの識別子
 * @param {number} [updatedAt=0] - 最後に中身を書いた時刻
 * @returns {object} 記録
 */
function rec(id, name, projectId, updatedAt = 0) {
    return { id, name, projectId, updatedAt, document: { format: 'oz-vector-editor-character', version: 1, parts: [] } };
}

/**
 * 保持した書き込み・削除を後から解決する Promise か、即時に解決・失敗する Promise を返す。
 * @param {object} state - 偽の保存先の状態
 * @param {string} holdKey - 保持するかのフラグ名
 * @param {string} failKey - 失敗させるかのフラグ名
 * @param {Function} apply - 成功したときに状態へ反映する関数
 * @returns {Promise<void>}
 */
function settle(state, holdKey, failKey, apply) {
    if (state[holdKey]) {
        return new Promise((resolve, reject) => {
            state.held.push({ resolve: () => { apply(); resolve(); }, reject: () => reject(new Error('held')) });
        });
    }
    if (state[failKey]) {
        return Promise.reject(new Error('fail'));
    }
    apply();
    return Promise.resolve();
}

/**
 * メモリ上の偽の保存先を作る（`CharacterStorage` と同じ公開操作）。
 * @param {object} [options] - 初期状態
 * @param {object[]} [options.records] - 初期の記録
 * @param {object} [options.lastOpened] - 最後に開いていたキャラクター
 * @returns {object} 偽の保存先（状態は state に持つ）
 */
function createFakeStorage({ records = [], lastOpened = {} } = {}) {
    const state = {
        records: new Map(records.map((record) => [record.id, structuredClone(record)])),
        lastOpened: { ...lastOpened },
        failOpen: false, failPut: false, failDelete: false, holdPut: false, holdDelete: false,
        putCalls: [], deleteCalls: [], metaWrites: [], held: []
    };
    return {
        state,
        open: () => (state.failOpen ? Promise.reject(new Error('open')) : Promise.resolve()),
        getAllRecords: () => Promise.resolve([...state.records.values()].map((record) => structuredClone(record))),
        getLastOpenedIds: () => Promise.resolve({ ...state.lastOpened }),
        putRecord: (record) => {
            const copy = structuredClone(record);
            state.putCalls.push(copy);
            return settle(state, 'holdPut', 'failPut', () => state.records.set(copy.id, copy));
        },
        deleteRecords: (ids) => {
            state.deleteCalls.push([...ids]);
            return settle(state, 'holdDelete', 'failDelete', () => ids.forEach((id) => state.records.delete(id)));
        },
        setLastOpenedIds: (ids) => {
            state.metaWrites.push({ ...ids });
            state.lastOpened = { ...ids };
            return Promise.resolve();
        }
    };
}

/**
 * `CanvasLibrary.getState()` の形の状態を作る。
 * @param {string} [projectId='p1'] - 開いているプロジェクト
 * @param {object} [override] - 上書きする値
 * @returns {object}
 */
function cs(projectId = 'p1', override = {}) {
    const project = PROJECTS.find((candidate) => candidate.id === projectId);
    return {
        loading: false, busy: false, canManage: true, openCanvasName: '無題 1',
        projects: PROJECTS.map((candidate) => ({ ...candidate, isOpen: candidate.id === projectId, deletable: true })),
        project: { ...project, deletable: true },
        ...override
    };
}

/**
 * 保存先とキャラクターの一覧を作る。
 * @param {object} [options] - 保存先の初期状態と、注入の `switchProject`
 * @returns {{storage: object, library: CharacterLibrary, switched: string[]}}
 */
function createLibrary(options = {}) {
    const storage = createFakeStorage(options);
    const switched = [];
    const library = new CharacterLibrary({
        storage,
        serializer,
        toNameKey: toCanvasNameKey,
        switchProject: options.switchProject ?? ((projectId) => { switched.push(projectId); return Promise.resolve(true); })
    });
    return { storage, library, switched };
}

/**
 * 保留中の Promise の続きを一通り進める。
 * @returns {Promise<void>}
 */
function flushMicrotasks() {
    return new Promise((resolve) => setImmediate(resolve));
}

const RECORDS = [
    rec('c-a', 'Alpha', 'p1'),
    rec('c-b', 'Beta', 'p1'),
    rec('c-g', 'Gamma', 'p2')
];

describe('CharacterLibrary 起動', () => {
    it('CanvasLibrary が先に読み込み済みでも、最後に開いていたキャラクターを開く', async () => {
        const { library } = createLibrary({ records: RECORDS, lastOpened: { p1: 'c-b' } });
        library.handleCanvasLibraryChange(cs('p1'));
        assert.equal(library.getState().loading, true);
        await library.start();
        const state = library.getState();
        assert.equal(state.loading, false);
        assert.equal(state.openCharacterId, 'c-b');
        assert.equal(state.openCharacterName, 'Beta');
        assert.deepEqual(state.characters.map((c) => c.name), ['Alpha', 'Beta']);
        assert.equal(state.project.id, 'p1');
        assert.equal(state.canManage, true);
        assert.equal(state.issue, null);
    });

    it('自分が先に読み込み済みでも、CanvasLibrary の通知で追いつく', async () => {
        const { library } = createLibrary({ records: RECORDS });
        await library.start();
        assert.equal(library.getState().loading, true);
        assert.equal(library.getState().openCharacterId, null);
        library.handleCanvasLibraryChange(cs('p1'));
        assert.equal(library.getState().loading, false);
        assert.equal(library.getState().openCharacterId, 'c-a');
    });

    it('覚えが無いときは名前順の先頭を開き、キャラクターが無ければ開かない', async () => {
        const { library } = createLibrary({ records: [rec('c-g', 'Gamma', 'p2')] });
        library.handleCanvasLibraryChange(cs('p1'));
        await library.start();
        assert.equal(library.getState().openCharacterId, null);
        assert.equal(library.getState().openCharacterName, null);
        assert.deepEqual(library.getState().characters, []);
    });

    it('読めない記録は警告して一覧に出さず、保存先からは消さない', async (t) => {
        const warn = silenceWarn(t);
        const broken = { id: 'c-x', name: 'Broken', projectId: 'p1', updatedAt: 0, document: { format: 'other', version: 1 } };
        const { library, storage } = createLibrary({ records: [rec('c-a', 'Alpha', 'p1'), broken] });
        library.handleCanvasLibraryChange(cs('p1'));
        await library.start();
        assert.deepEqual(library.getState().characters.map((c) => c.id), ['c-a']);
        assert.equal(storage.state.records.has('c-x'), true);
        assert.equal(storage.state.putCalls.length, 0);
        assert.ok(warn.mock.callCount() >= 1);
    });

    it('起動で入ったキャラクターが覚えと同じなら meta を書かない', async () => {
        const { library, storage } = createLibrary({ records: RECORDS, lastOpened: { p1: 'c-b' } });
        library.handleCanvasLibraryChange(cs('p1'));
        await library.start();
        assert.deepEqual(storage.state.metaWrites, []);
    });

    it('通知を受け取り、リスナーの例外は捕捉する', async (t) => {
        silenceWarn(t);
        const { library } = createLibrary({ records: RECORDS });
        let calls = 0;
        library.onChange(() => { throw new Error('boom'); });
        library.onChange(() => { calls += 1; });
        library.onChange('not a function');
        library.handleCanvasLibraryChange(cs('p1'));
        assert.equal(calls, 1);
    });
});

describe('CharacterLibrary 保存先が使えないとき', () => {
    it('開けないときは読み込みは終わった扱いで、unavailable・管理できない', async (t) => {
        silenceWarn(t);
        const { library, storage } = createLibrary({ records: RECORDS });
        storage.state.failOpen = true;
        library.handleCanvasLibraryChange(cs('p1'));
        await library.start();
        const state = library.getState();
        assert.equal(state.loading, false);
        assert.equal(state.issue, 'unavailable');
        assert.equal(state.canManage, false);
        assert.equal(state.canSwitchProject, true);
        assert.deepEqual(state.characters, []);
        assert.equal(await library.createCharacter(), false);
        assert.equal(await library.openCharacter('c-a'), false);
        assert.equal(storage.state.putCalls.length, 0);
    });

    it('CanvasLibrary が unavailable のときは、管理・切り替えを止め、meta を書かず、issue を合わせる', async () => {
        const { library, storage, switched } = createLibrary({ records: RECORDS, lastOpened: { p1: 'c-b' } });
        library.handleCanvasLibraryChange(cs('p1', { canManage: false }));
        await library.start();
        const state = library.getState();
        assert.equal(state.issue, 'unavailable');
        assert.equal(state.canManage, false);
        assert.equal(state.canSwitchProject, false);
        assert.equal(state.openCharacterId, 'c-b');
        assert.equal(await library.openCharacter('c-a'), false);
        assert.equal(await library.switchProject('p2'), false);
        assert.deepEqual(switched, []);
        assert.deepEqual(storage.state.metaWrites, []);
        library.handleCanvasLibraryChange(cs('p2', { canManage: false }));
        assert.deepEqual(storage.state.metaWrites, []);
    });
});

describe('CharacterLibrary 開く・作る', () => {
    it('開くと開いているキャラクターが替わり、最後に開いていた物を書く', async () => {
        const { library, storage } = createLibrary({ records: RECORDS });
        library.handleCanvasLibraryChange(cs('p1'));
        await library.start();
        assert.equal(await library.openCharacter('c-b'), true);
        assert.equal(library.getState().openCharacterId, 'c-b');
        assert.deepEqual(storage.state.metaWrites.at(-1), { p1: 'c-b' });
        assert.equal(library.getState().busy, false);
    });

    it('同じキャラクター・知らないキャラクター・別のプロジェクトの物は開かない', async () => {
        const { library } = createLibrary({ records: RECORDS });
        library.handleCanvasLibraryChange(cs('p1'));
        await library.start();
        assert.equal(await library.openCharacter('c-a'), false);
        assert.equal(await library.openCharacter('nothing'), false);
        assert.equal(library.getState().openCharacterId, 'c-a');
    });

    it('作ると「キャラクター 1」「キャラクター 2」の順に、今のプロジェクトへ入って開く', async () => {
        const { library, storage } = createLibrary({ records: RECORDS });
        library.handleCanvasLibraryChange(cs('p1'));
        await library.start();
        assert.equal(await library.createCharacter(), true);
        assert.equal(library.getState().openCharacterName, 'キャラクター 1');
        assert.equal(await library.createCharacter(), true);
        assert.equal(library.getState().openCharacterName, 'キャラクター 2');
        const written = storage.state.putCalls[0];
        assert.equal(written.projectId, 'p1');
        assert.match(written.id, /^character-[0-9a-z]+-[0-9a-z]{8}$/);
        assert.deepEqual(written.document, { format: 'oz-vector-editor-character', version: 1, parts: [], anchors: [] });
        assert.deepEqual(storage.state.metaWrites.at(-1), { p1: library.getState().openCharacterId });
        assert.equal(library.getState().characters.length, 4);
    });

    it('作る書き込みが失敗したら作らず、writeFailed', async (t) => {
        silenceWarn(t);
        const { library, storage } = createLibrary({ records: RECORDS });
        library.handleCanvasLibraryChange(cs('p1'));
        await library.start();
        storage.state.failPut = true;
        assert.equal(await library.createCharacter(), false);
        const state = library.getState();
        assert.equal(state.issue, 'writeFailed');
        assert.equal(state.characters.length, 2);
        assert.equal(state.openCharacterId, 'c-a');
        assert.equal(library.hasUnsavedChanges(), false);
    });

    it('読み込み中・処理中・CanvasLibrary が処理中のときは受理しない', async () => {
        const { library, storage } = createLibrary({ records: RECORDS });
        assert.equal(await library.createCharacter(), false);
        library.handleCanvasLibraryChange(cs('p1'));
        await library.start();
        library.handleCanvasLibraryChange(cs('p1', { busy: true }));
        assert.equal(library.getState().busy, true);
        assert.equal(await library.createCharacter(), false);
        assert.equal(await library.openCharacter('c-b'), false);
        assert.equal(storage.state.putCalls.length, 0);
    });
});

describe('CharacterLibrary 名前の変更', () => {
    it('名前を変えると、updatedAt を変えずに記録の全体を書く', async () => {
        const { library, storage } = createLibrary({ records: [rec('c-a', 'Alpha', 'p1', 123)] });
        library.handleCanvasLibraryChange(cs('p1'));
        await library.start();
        assert.equal(await library.renameCharacter('c-a', '  Hero  '), true);
        assert.equal(library.getState().openCharacterName, 'Hero');
        const written = storage.state.putCalls[0];
        assert.equal(written.name, 'Hero');
        assert.equal(written.updatedAt, 123);
        assert.equal(written.projectId, 'p1');
    });

    it('空・同じ名前のときは何もしない', async () => {
        const { library, storage } = createLibrary({ records: [rec('c-a', 'Alpha', 'p1')] });
        library.handleCanvasLibraryChange(cs('p1'));
        await library.start();
        assert.equal(await library.renameCharacter('c-a', '   '), false);
        assert.equal(await library.renameCharacter('c-a', 'Alpha'), false);
        assert.equal(storage.state.putCalls.length, 0);
        assert.equal(library.getState().notice, null);
    });

    it('同じプロジェクトの別のキャラクターと同じ名前（大文字と小文字の違い）は知らせだけ。別のプロジェクトとは重なってよい', async () => {
        const { library, storage } = createLibrary({ records: RECORDS });
        library.handleCanvasLibraryChange(cs('p1'));
        await library.start();
        assert.equal(await library.renameCharacter('c-a', 'beta'), false);
        assert.deepEqual(library.getState().notice, { kind: 'characterNameTaken', name: 'beta' });
        assert.equal(storage.state.putCalls.length, 0);
        assert.equal(await library.renameCharacter('c-a', 'GAMMA'), true);
        assert.equal(library.getState().notice, null);
    });

    it('書き込みに失敗してもメモリの名前は新しいまま、未保存になり、writeFailed', async (t) => {
        silenceWarn(t);
        const { library, storage } = createLibrary({ records: [rec('c-a', 'Alpha', 'p1')] });
        library.handleCanvasLibraryChange(cs('p1'));
        await library.start();
        storage.state.failPut = true;
        await library.renameCharacter('c-a', 'Hero');
        assert.equal(library.getState().openCharacterName, 'Hero');
        assert.equal(library.getState().issue, 'writeFailed');
        assert.equal(library.hasUnsavedChanges(), true);
        storage.state.failPut = false;
        assert.equal(await library.flushPendingSave(), true);
        assert.equal(library.hasUnsavedChanges(), false);
        assert.equal(library.getState().issue, null);
        assert.equal(storage.state.records.get('c-a').name, 'Hero');
    });
});

describe('CharacterLibrary 削除', () => {
    it('開いていないキャラクターを消しても、開いているキャラクターは変わらない', async () => {
        const { library, storage } = createLibrary({ records: RECORDS });
        library.handleCanvasLibraryChange(cs('p1'));
        await library.start();
        assert.equal(await library.deleteCharacter('c-b'), true);
        assert.deepEqual(storage.state.deleteCalls, [['c-b']]);
        assert.equal(library.getState().openCharacterId, 'c-a');
        assert.deepEqual(library.getState().characters.map((c) => c.id), ['c-a']);
    });

    it('開いているキャラクターを消すと、消す前の並びの次（無ければ前、無ければ無し）へ入る', async () => {
        const { library } = createLibrary({ records: [...RECORDS, rec('c-c', 'Carol', 'p1')] });
        library.handleCanvasLibraryChange(cs('p1'));
        await library.start();
        await library.openCharacter('c-b');
        await library.deleteCharacter('c-b');
        assert.equal(library.getState().openCharacterId, 'c-c');
        await library.deleteCharacter('c-c');
        assert.equal(library.getState().openCharacterId, 'c-a');
        await library.deleteCharacter('c-a');
        assert.equal(library.getState().openCharacterId, null);
        assert.deepEqual(library.getState().characters, []);
        assert.equal(library.getOpenDocument(), null);
    });

    it('削除に失敗したら消さず、開いているものもそのまま、writeFailed', async (t) => {
        silenceWarn(t);
        const { library, storage } = createLibrary({ records: RECORDS });
        library.handleCanvasLibraryChange(cs('p1'));
        await library.start();
        storage.state.failDelete = true;
        assert.equal(await library.deleteCharacter('c-a'), false);
        assert.equal(library.getState().openCharacterId, 'c-a');
        assert.equal(library.getState().characters.length, 2);
        assert.equal(library.getState().issue, 'writeFailed');
    });

    it('消している途中のキャラクターは一覧から外れ、名前の判定にも数えない', async () => {
        const { library, storage } = createLibrary({ records: RECORDS });
        library.handleCanvasLibraryChange(cs('p1'));
        await library.start();
        storage.state.holdDelete = true;
        const deleting = library.deleteCharacter('c-b');
        assert.equal(library.getState().busy, true);
        assert.deepEqual(library.getState().characters.map((c) => c.id), ['c-a']);
        storage.state.held[0].resolve();
        assert.equal(await deleting, true);
        assert.equal(library.getState().busy, false);
    });
});

describe('CharacterLibrary プロジェクトへの追いつきとみなし', () => {
    it('プロジェクトが替わると、そのプロジェクトの最後に開いていた物へ入る（無ければ先頭、キャラクターが無ければ無し）', async () => {
        const { library } = createLibrary({
            records: [...RECORDS, rec('c-h', 'Hana', 'p2')],
            lastOpened: { p2: 'c-h' }
        });
        library.handleCanvasLibraryChange(cs('p1'));
        await library.start();
        library.handleCanvasLibraryChange(cs('p2'));
        assert.equal(library.getState().project.id, 'p2');
        assert.equal(library.getState().openCharacterId, 'c-h');
        library.handleCanvasLibraryChange(cs('p1'));
        assert.equal(library.getState().openCharacterId, 'c-a');
    });

    it('開いているキャンバスが無い間は、プロジェクトを変えない', async () => {
        const { library } = createLibrary({ records: RECORDS });
        library.handleCanvasLibraryChange(cs('p1'));
        await library.start();
        library.handleCanvasLibraryChange(cs('p2', { openCanvasName: null }));
        assert.equal(library.getState().project.id, 'p1');
        assert.equal(library.getState().openCharacterId, 'c-a');
        library.handleCanvasLibraryChange(cs('p2'));
        assert.equal(library.getState().project.id, 'p2');
        assert.equal(library.getState().openCharacterId, 'c-g');
    });

    it('プロジェクトに追いつくときの保存の失敗は、追いつくのを止めず、中身を残して書き直す', async (t) => {
        silenceWarn(t);
        const { library, storage } = createLibrary({ records: RECORDS });
        library.handleCanvasLibraryChange(cs('p1'));
        await library.start();
        library.updateOpenDocument({ format: 'oz-vector-editor-character', version: 1, parts: [{ n: 1 }] });
        storage.state.failPut = true;
        library.handleCanvasLibraryChange(cs('p2'));
        assert.equal(library.getState().openCharacterId, 'c-g');
        await flushMicrotasks();
        assert.equal(library.hasUnsavedChanges(), true);
        storage.state.failPut = false;
        assert.equal(await library.flushPendingSave(), true);
        assert.deepEqual(storage.state.records.get('c-a').document.parts, [{ n: 1 }]);
    });

    it('記録のプロジェクトが無い・空のときは、名前順で一番目のプロジェクトの物として出す。記録は書き直さない', async () => {
        const { library, storage } = createLibrary({
            records: [rec('c-1', 'Lost', 'gone'), rec('c-2', 'Empty', ''), rec('c-g', 'Gamma', 'p2')]
        });
        library.handleCanvasLibraryChange(cs('p2'));
        await library.start();
        assert.deepEqual(library.getState().characters.map((c) => c.id), ['c-g']);
        library.handleCanvasLibraryChange(cs('p1'));
        assert.deepEqual(library.getState().characters.map((c) => c.name), ['Empty', 'Lost']);
        assert.equal(storage.state.putCalls.length, 0);
        assert.equal(storage.state.records.get('c-1').projectId, 'gone');
    });

    it('プロジェクトが無くなっても、記録を自動で消さない', async () => {
        const { library, storage } = createLibrary({ records: RECORDS });
        library.handleCanvasLibraryChange(cs('p2'));
        await library.start();
        library.handleCanvasLibraryChange({
            ...cs('p1'),
            projects: [{ id: 'p1', name: 'Game A', isOpen: true, deletable: false }]
        });
        assert.equal(storage.state.deleteCalls.length, 0);
        assert.deepEqual(library.getState().characters.map((c) => c.id), ['c-a', 'c-b', 'c-g']);
    });
});
