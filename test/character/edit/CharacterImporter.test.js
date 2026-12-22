/**
 * 責務：CharacterImporter の名前・ぶつかりの答え・つなぎ方・失敗・印の控え・開く・出す手順を、偽の依存で検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CharacterImporter } from '../../../js/character/edit/CharacterImporter.js';
import { readFilePart, readFileCharacterAnchor, createEmptyDocument } from '../../../js/character/io/CharacterSerializer.js';
import { DocumentFileIO, toCanvasNameKey } from '../../../js/common/io/DocumentFileIO.js';

const VALUES = { name: null, visible: true, x: 1, y: 2, rotation: 0, scaleX: 1, scaleY: 1, flipX: false, flipY: false };

/**
 * 読み取った中身を作る。
 * @param {string[]} canvasNames - パーツの `canvasName` の並び
 * @param {number} [droppedCount] - 捨てた要素の数
 * @returns {object}
 */
function readOf(canvasNames, droppedCount = 0) {
    return { status: 'ok', parts: canvasNames.map((canvasName) => ({ canvasName, values: { ...VALUES } })), droppedCount };
}

/**
 * テスト対象と偽の依存を作る。
 * @param {object} [options] - `existing`（前からある名前 → 識別子）・`canvases`・`state`・`createResult`・`onCreate`・`overwriteResult`・`openResult`・`openThrows`・`markThrows`・`switchError`
 * @returns {object}
 */
function setup(options = {}) {
    const calls = { create: [], overwrite: [], open: [], replaced: 0, sync: 0, marked: [], order: [], switched: 0, checks: [] };
    const existing = options.existing ?? {};
    let seq = 0;
    const state = { canManage: true, loading: false, busy: false, openCharacterId: null, ...(options.state ?? {}) };
    const characterLibrary = {
        getState: () => state,
        checkNewCharacterName: (raw) => {
            calls.checks.push(raw);
            const name = String(raw ?? '').trim() || 'キャラクター 1';
            const key = toCanvasNameKey(name);
            const hit = Object.keys(existing).find((candidate) => toCanvasNameKey(candidate) === key);
            return {
                name,
                conflict: hit === undefined ? null : { id: existing[hit], name: hit },
                projectName: 'Game',
                suggestion: hit === undefined ? null : `${name} 2`
            };
        },
        createCharacterFromFile: async (name, document) => {
            calls.create.push({ name, document });
            if (options.onCreate) options.onCreate(state);
            return options.createResult === undefined ? 'new-1' : options.createResult;
        },
        overwriteCharacterFromFile: async (id, document) => {
            calls.overwrite.push({ id, document });
            return options.overwriteResult === undefined ? true : options.overwriteResult;
        },
        openCharacter: async (id) => {
            calls.open.push(id);
            if (options.openThrows) throw new Error('boom');
            return options.openResult === undefined ? true : options.openResult;
        },
        listDocuments: () => [{ id: 'new-1', name: 'x', document: {} }, { id: 'old-1', name: 'hero', document: {} }]
    };
    const canvasLink = { listProjectCanvases: () => options.canvases ?? [] };
    const partEditor = {
        createPartIdIssuer: () => () => `id-${++seq}`,
        syncCanvasNames: () => { calls.sync += 1; calls.order.push('sync'); },
        handleDocumentReplaced: () => { calls.replaced += 1; }
    };
    const marks = {
        markExported: (records) => {
            calls.marked.push(records);
            calls.order.push('mark');
            if (options.markThrows) throw new Error('mark');
        }
    };
    const importer = new CharacterImporter({
        characterLibrary, canvasLink, partEditor, marks,
        characterAnchorEditor: { createCharacterAnchorIdIssuer: () => () => 'anchor-fake' },
        fileIO: new DocumentFileIO(),
        toNameKey: toCanvasNameKey,
        readFilePart, readFileCharacterAnchor, createEmptyDocument,
        switchToCharacter: () => {
            calls.switched += 1;
            if (options.switchError) throw new Error('switch');
        }
    });
    return { importer, calls, state };
}

/**
 * ぶつからないはずの場面で渡す、呼ばれたら失敗する答えの関数。
 * @returns {never}
 */
const noConflict = () => { throw new Error('呼ばれない'); };

describe('CharacterImporter importCharacter 名前', () => {
    it('ファイル名から求めた名前（頭の + と拡張子を除く）で作る', async () => {
        const { importer, calls } = setup();
        const outcome = await importer.importCharacter({ fileName: '+hero.js', read: readOf(['腕']), resolveConflict: noConflict });
        assert.deepEqual(calls.checks, ['hero']);
        assert.equal(calls.create[0].name, 'hero');
        assert.equal(outcome.status, 'imported');
        assert.equal(outcome.id, 'new-1');
        assert.equal(outcome.name, 'hero');
        assert.equal(outcome.overwritten, false);
    });
});

describe('CharacterImporter importCharacter ぶつかりの答え', () => {
    it('［上書き］は前からあるキャラクターへ入れ替え、作らない', async () => {
        const { importer, calls } = setup({ existing: { hero: 'old-1' } });
        const outcome = await importer.importCharacter({
            fileName: '+hero.js', read: readOf(['腕']),
            resolveConflict: async (check) => { assert.equal(check.conflict.id, 'old-1'); return { action: 'overwrite' }; }
        });
        assert.equal(calls.create.length, 0);
        assert.equal(calls.overwrite[0].id, 'old-1');
        assert.deepEqual({ ...outcome, missingPartNames: undefined }, { status: 'imported', id: 'old-1', name: 'hero', overwritten: true, missingPartNames: undefined, droppedCount: 0, droppedCharacterAnchorCount: 0 });
    });

    it('［リネーム］は答えの名前で確かめ直して作る', async () => {
        const { importer, calls } = setup({ existing: { hero: 'old-1' } });
        const outcome = await importer.importCharacter({
            fileName: '+hero.js', read: readOf([]),
            resolveConflict: async () => ({ action: 'rename', name: 'hero 2' })
        });
        assert.deepEqual(calls.checks, ['hero', 'hero 2']);
        assert.equal(calls.create[0].name, 'hero 2');
        assert.equal(outcome.name, 'hero 2');
    });

    it('［リネーム］の名前がまたぶつかれば、もう一度答えを求める', async () => {
        const { importer, calls } = setup({ existing: { hero: 'old-1', 'hero 2': 'old-2' } });
        let asked = 0;
        const outcome = await importer.importCharacter({
            fileName: '+hero.js', read: readOf([]),
            resolveConflict: async () => {
                asked += 1;
                return asked === 1 ? { action: 'rename', name: 'hero 2' } : { action: 'rename', name: 'hero 3' };
            }
        });
        assert.equal(asked, 2);
        assert.equal(calls.create[0].name, 'hero 3');
        assert.equal(outcome.status, 'imported');
    });

    it('［キャンセル］・例外・答えが無いときは作らず canceled', async () => {
        for (const resolveConflict of [
            async () => ({ action: 'cancel' }),
            async () => { throw new Error('dialog'); },
            async () => undefined
        ]) {
            const { importer, calls } = setup({ existing: { hero: 'old-1' } });
            const outcome = await importer.importCharacter({ fileName: '+hero.js', read: readOf([]), resolveConflict });
            assert.deepEqual(outcome, { status: 'canceled' });
            assert.equal(calls.create.length + calls.overwrite.length, 0);
        }
    });
});

describe('CharacterImporter importCharacter つなぎ方', () => {
    const canvases = [{ id: 'cv-1', name: '腕' }, { id: 'cv-2', name: 'Leg' }];

    it('開いているプロジェクトの同じ名前のキャンバスにつなぐ（大文字小文字・頭の + を問わない）', async () => {
        const { importer, calls } = setup({ canvases });
        await importer.importCharacter({ fileName: 'a.js', read: readOf(['腕', 'leg']), resolveConflict: noConflict });
        const parts = calls.create[0].document.parts;
        assert.deepEqual(parts.map((part) => [part.canvasId, part.canvasName]), [['cv-1', '腕'], ['cv-2', 'Leg']]);
    });

    it('一緒に読み込んだキャンバスを優先し、今の名前を入れる', async () => {
        const { importer, calls } = setup({ canvases: [...canvases, { id: 'cv-9', name: '腕 2' }] });
        await importer.importCharacter({
            fileName: 'a.js', read: readOf(['腕']),
            loadedCanvases: [{ fileCanvasName: '腕', id: 'cv-9' }],
            resolveConflict: noConflict
        });
        const part = calls.create[0].document.parts[0];
        assert.equal(part.canvasId, 'cv-9');
        assert.equal(part.canvasName, '腕 2');
    });

    it('見つからないパーツは新しい識別子で絵が無い印にし、名前を集める', async () => {
        const { importer, calls } = setup({ canvases });
        const read = readOf(['腕', 'Head', 'Tail']);
        read.parts[2].values.name = 'しっぽ';
        const outcome = await importer.importCharacter({ fileName: 'a.js', read, resolveConflict: noConflict });
        const parts = calls.create[0].document.parts;
        assert.equal(parts[1].canvasName, 'Head');
        assert.ok(parts[1].canvasId.length > 0);
        assert.ok(!canvases.some((canvas) => canvas.id === parts[1].canvasId));
        assert.notEqual(parts[1].canvasId, parts[2].canvasId);
        assert.deepEqual(outcome.missingPartNames, ['Head', 'しっぽ']);
    });

    it('パーツの識別子は重ならず、捨てた数をそのまま返す', async () => {
        const { importer, calls } = setup({ canvases });
        const outcome = await importer.importCharacter({ fileName: 'a.js', read: readOf(['腕', '腕', 'X'], 3), resolveConflict: noConflict });
        const ids = calls.create[0].document.parts.map((part) => part.id);
        assert.equal(new Set(ids).size, 3);
        assert.equal(outcome.droppedCount, 3);
    });

    it('中身は現行の形（format・version・parts）', async () => {
        const { importer, calls } = setup();
        await importer.importCharacter({ fileName: 'a.js', read: readOf([]), resolveConflict: noConflict });
        assert.deepEqual(calls.create[0].document, createEmptyDocument());
    });
});

describe('CharacterImporter importCharacter 失敗', () => {
    it('保存先が使えないなら unavailable（何も呼ばない）', async () => {
        const { importer, calls } = setup({ state: { canManage: false } });
        assert.deepEqual(await importer.importCharacter({ fileName: 'a.js', read: readOf([]), resolveConflict: noConflict }), { status: 'unavailable' });
        assert.equal(calls.checks.length, 0);
    });

    it('読み込み中・処理中は saveFailed', async () => {
        for (const state of [{ loading: true }, { busy: true }]) {
            const { importer, calls } = setup({ state });
            assert.deepEqual(await importer.importCharacter({ fileName: 'a.js', read: readOf([]), resolveConflict: noConflict }), { status: 'saveFailed' });
            assert.equal(calls.create.length, 0);
        }
    });

    it('作れなければ saveFailed、その間に保存先が使えなくなっていたら unavailable', async () => {
        const failed = setup({ createResult: null });
        assert.deepEqual(await failed.importer.importCharacter({ fileName: 'a.js', read: readOf([]), resolveConflict: noConflict }), { status: 'saveFailed' });
        const gone = setup({ createResult: null, onCreate: (state) => { state.canManage = false; } });
        assert.deepEqual(await gone.importer.importCharacter({ fileName: 'a.js', read: readOf([]), resolveConflict: noConflict }), { status: 'unavailable' });
    });

    it('上書きに失敗したら saveFailed で、履歴を捨てず印も控えない', async () => {
        const { importer, calls } = setup({ existing: { hero: 'old-1' }, overwriteResult: false, state: { openCharacterId: 'old-1' } });
        const outcome = await importer.importCharacter({ fileName: '+hero.js', read: readOf([]), resolveConflict: async () => ({ action: 'overwrite' }) });
        assert.deepEqual(outcome, { status: 'saveFailed' });
        assert.equal(calls.replaced, 0);
        assert.equal(calls.marked.length, 0);
    });

    it('予期しない例外は saveFailed（reject しない）', async () => {
        const { importer } = setup();
        const outcome = await importer.importCharacter({ fileName: 'a.js', read: { parts: null, droppedCount: 0 }, resolveConflict: noConflict });
        assert.deepEqual(outcome, { status: 'saveFailed' });
    });
});

describe('CharacterImporter importCharacter 上書きと印', () => {
    it('開いているキャラクターを上書きしたら handleDocumentReplaced を呼ぶ', async () => {
        const { importer, calls } = setup({ existing: { hero: 'old-1' }, state: { openCharacterId: 'old-1' } });
        await importer.importCharacter({ fileName: '+hero.js', read: readOf([]), resolveConflict: async () => ({ action: 'overwrite' }) });
        assert.equal(calls.replaced, 1);
    });

    it('開いていないキャラクターを上書きしても handleDocumentReplaced は呼ばない', async () => {
        const { importer, calls } = setup({ existing: { hero: 'old-1' }, state: { openCharacterId: 'other' } });
        await importer.importCharacter({ fileName: '+hero.js', read: readOf([]), resolveConflict: async () => ({ action: 'overwrite' }) });
        assert.equal(calls.replaced, 0);
    });

    it('ファイルの名前のまま作ったとき、syncCanvasNames の後に markExported する', async () => {
        const { importer, calls } = setup();
        await importer.importCharacter({ fileName: '+hero.js', read: readOf([]), resolveConflict: noConflict });
        assert.deepEqual(calls.order, ['sync', 'mark']);
        assert.equal(calls.marked[0][0].id, 'new-1');
    });

    it('上書きしたときも syncCanvasNames の後に markExported する', async () => {
        const { importer, calls } = setup({ existing: { hero: 'old-1' } });
        await importer.importCharacter({ fileName: '+hero.js', read: readOf([]), resolveConflict: async () => ({ action: 'overwrite' }) });
        assert.deepEqual(calls.order, ['sync', 'mark']);
        assert.equal(calls.marked[0][0].id, 'old-1');
    });

    it('リネームして作ったときは markExported を呼ばない', async () => {
        const { importer, calls } = setup({ existing: { hero: 'old-1' } });
        await importer.importCharacter({ fileName: '+hero.js', read: readOf([]), resolveConflict: async () => ({ action: 'rename', name: 'hero 2' }) });
        assert.equal(calls.marked.length, 0);
    });

    it('一覧の読み込み中は控えない', async () => {
        const { importer, calls } = setup({ onCreate: (state) => { state.loading = true; } });
        const outcome = await importer.importCharacter({ fileName: 'a.js', read: readOf([]), resolveConflict: noConflict });
        assert.equal(outcome.status, 'imported');
        assert.equal(calls.marked.length, 0);
    });

    it('控えの例外は warn だけで imported', async () => {
        const { importer } = setup({ markThrows: true });
        const warn = console.warn;
        console.warn = () => {};
        try {
            const outcome = await importer.importCharacter({ fileName: 'a.js', read: readOf([]), resolveConflict: noConflict });
            assert.equal(outcome.status, 'imported');
        } finally {
            console.warn = warn;
        }
    });
});

describe('CharacterImporter openImported・showOpenedCharacter', () => {
    it('開けたら出す予定が立ち、showOpenedCharacter で1回だけ切り替える', async () => {
        const { importer, calls } = setup();
        assert.equal(importer.showOpenedCharacter(), false);
        assert.equal(calls.switched, 0);
        assert.equal(await importer.openImported('new-1'), true);
        assert.deepEqual(calls.open, ['new-1']);
        assert.equal(importer.showOpenedCharacter(), true);
        assert.equal(calls.switched, 1);
        assert.equal(importer.showOpenedCharacter(), false);
        assert.equal(calls.switched, 1);
    });

    it('開いているキャラクターなら開かずに真', async () => {
        const { importer, calls } = setup({ state: { openCharacterId: 'new-1' } });
        assert.equal(await importer.openImported('new-1'), true);
        assert.equal(calls.open.length, 0);
        assert.equal(importer.showOpenedCharacter(), true);
    });

    it('開けなかったら偽で、切り替えない', async () => {
        const { importer, calls } = setup({ openResult: false });
        assert.equal(await importer.openImported('new-1'), false);
        assert.equal(importer.showOpenedCharacter(), false);
        assert.equal(calls.switched, 0);
    });

    it('開く処理の例外は偽（reject しない）', async () => {
        const { importer } = setup({ openThrows: true });
        const warn = console.warn;
        console.warn = () => {};
        try {
            assert.equal(await importer.openImported('new-1'), false);
        } finally {
            console.warn = warn;
        }
    });

    it('切り替えの例外は warn だけ', async () => {
        const { importer } = setup({ switchError: true });
        await importer.openImported('new-1');
        const warn = console.warn;
        console.warn = () => {};
        try {
            assert.doesNotThrow(() => importer.showOpenedCharacter());
        } finally {
            console.warn = warn;
        }
    });
});
