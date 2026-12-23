/**
 * 責務: CanvasDropImporter のキャラクターの段（読む順・モードごとの扱い・一式のフォルダ・つなぎ先・名前のぶつかり・空のフォルダの片付け・失敗の区分）のテスト。偽の依存だけを使う。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { CanvasDropImporter } from '../../../js/common/edit/CanvasDropImporter.js';
import { DocumentFileIO } from '../../../js/common/io/DocumentFileIO.js';
import { isImageFile } from '../../../js/common/core/UnderlayTransferRules.js';
import { resolveSoundFileKind } from '../../../js/common/core/SoundFileRules.js';

const io = new DocumentFileIO();

/**
 * 音のファイルの名前かの判定（main.js の注入と同じ形）。
 * @param {string} name 名前
 * @returns {boolean} 音なら true
 */
const isSoundFileName = (name) => resolveSoundFileKind(name) !== null;

/**
 * テスト用のファイル（素のオブジェクト）。
 * @param {string} name 名前
 * @param {string} [type] MIME タイプ
 * @returns {{ name: string, type: string }} ファイル
 */
function file(name, type = '') {
    return { name, type };
}

/**
 * 読み終えたフォルダ（DroppedFolder の形）。
 * @param {string} name 名前
 * @param {Object} [parts] 中身
 * @returns {Object} フォルダ
 */
function folder(name, { folders = [], files = [] } = {}) {
    return { name, folders, files, incomplete: false };
}

/**
 * フォルダの中のファイルの項目。
 * @param {string} name 名前
 * @returns {{ name: string, file: Object }} 項目
 */
function entry(name) {
    return { name, file: file(name) };
}

/**
 * キャラクターファイルを読んだ結果。
 * @param {Object} [character] 読み取り結果の上書き
 * @returns {Object} `DropReadOutcome`
 */
function characterOutcome(character = {}) {
    return { kind: 'character', skippedCount: 0, items: [], character: { parts: [], droppedCount: 0, ...character } };
}

/**
 * 偽の依存一式と `importer` を作る。呼ばれた口は `calls` に順に記録する。
 * @param {Object} [options] 振る舞いの上書き
 * @returns {Object} 記録・状態・run
 */
function makeHarness(options = {}) {
    const calls = [];
    const canvasNames = new Map();
    for (const entryItem of options.existing ?? []) {
        canvasNames.set(entryItem.name, entryItem);
    }
    const characterNames = new Map();
    for (const entryItem of options.existingCharacters ?? []) {
        characterNames.set(entryItem.name, entryItem);
    }
    const existingFolders = new Map(Object.entries(options.existingFolders ?? {}));
    const state = { canManage: true, openCanvasId: 'open0' };
    const answers = [...(options.answers ?? [])];
    const characterAnswers = [...(options.characterAnswers ?? [])];
    const prompts = [...(options.characterPrompts ?? [])];
    const canvasPrompts = [...(options.canvasPrompts ?? [])];
    const outcomes = options.outcomes ?? {};
    const characterResults = options.characterResults ?? {};

    const canvasLibrary = {
        getState: () => ({ canManage: state.canManage, openCanvasId: state.openCanvasId }),
        getCreationParentId: () => 'root',
        describeContainer: (id) => {
            calls.push(['describe', id]);
            if (options.describeThrows) {
                throw new Error('describe');
            }
            return { rows: [...existingFolders.values()].map((id2) => ({ kind: 'folder', id: id2 })) };
        },
        checkNewCanvasName(raw) {
            const conflict = canvasNames.get(raw) ?? null;
            return { name: raw, conflict, projectName: 'P', suggestion: conflict ? `${raw} 2` : null };
        },
        async ensureFolder(parentId, name) {
            const key = `${parentId}/${name}`;
            if (existingFolders.has(key)) {
                return existingFolders.get(key);
            }
            return `f:${key}`;
        },
        async createCanvasWithoutOpening(parentId, name) {
            calls.push(['create', parentId, name]);
            const id = `c:${name}`;
            canvasNames.set(name, { id, name });
            return id;
        },
        async overwriteCanvasInPlace(id) {
            calls.push(['overwrite', id]);
            return true;
        },
        async openCanvas(id) {
            calls.push(['open', id]);
            state.openCanvasId = id;
        },
        async deleteNode(id) {
            calls.push(['deleteNode', id]);
            if (options.deleteThrows) {
                throw new Error('delete');
            }
            return true;
        }
    };
    const characterImporter = options.noCharacter ? undefined : {
        async importCharacter(args) {
            calls.push(['importCharacter', args.fileName, args.read, args.loadedCanvases]);
            const result = characterResults[args.fileName];
            if (result instanceof Error) {
                throw result;
            }
            if (result) {
                return result;
            }
            let check = null;
            const raw = io.toCharacterName(args.fileName);
            const conflict = characterNames.get(raw) ?? null;
            check = { name: raw, conflict, projectName: 'P', suggestion: conflict ? `${raw} (2)` : null };
            if (conflict !== null) {
                const answer = await args.resolveConflict(check);
                calls.push(['conflictAnswer', args.fileName, answer]);
                if (answer.action === 'cancel') {
                    return { status: 'canceled' };
                }
            }
            return { status: 'imported', id: `ch:${args.fileName}`, name: raw, overwritten: conflict !== null, missingPartNames: [], droppedCount: 0 };
        },
        async openImported(id) {
            calls.push(['openImported', id]);
            if (options.openThrows) {
                throw new Error('open');
            }
            return true;
        }
    };
    const importer = new CanvasDropImporter({
        canvasLibrary,
        fileIO: io,
        readDroppedFolder: async (captured) => captured.folder,
        isImageFile,
        isSoundFileName,
        confirmFileCount: () => true,
        askNameConflict: async (info) => {
            calls.push(['ask', info]);
            const queue = info.itemKind === 'character' ? characterAnswers : answers;
            return queue.shift() ?? { answer: 'cancel', applyToRest: false };
        },
        promptCanvasName: () => canvasPrompts.shift() ?? null,
        loadUnderlay: (f) => {
            calls.push(['underlay', f.name]);
        },
        showReport: async (report) => {
            calls.push(['report', report]);
        },
        characterImporter,
        promptCharacterName: (initial) => {
            calls.push(['promptCharacter', initial]);
            return prompts.shift() ?? null;
        }
    });
    const readFile = async (f) => {
        calls.push(['read', f.name]);
        return outcomes[f.name] ?? { kind: 'all', skippedCount: 0, items: [f.name] };
    };
    const importItems = (items) => {
        calls.push(['import', items]);
        return { inserted: true, skippedCount: 0 };
    };
    return {
        calls,
        run: ({ files = [], folders = [] }, shiftKey = false, skipsImages = false) => importer.run({
            captured: { files, folders: folders.map((item) => ({ name: item.name, folder: item })) },
            shiftKey,
            skipsImages,
            readFile,
            importItems
        })
    };
}

/**
 * 呼ばれた口の名前で絞る。
 * @param {Array} calls 記録
 * @param {string} name 口の名前
 * @returns {Array} 絞った記録
 */
function only(calls, name) {
    return calls.filter((call) => call[0] === name);
}

test('読む順：キャンバスを全部作った後に、キャラクターを控えた順に作る', async () => {
    const h = makeHarness({ outcomes: { '+b.js': characterOutcome(), '+a.js': characterOutcome() } });
    await h.run({ files: [file('+b.js'), file('x.js'), file('+a.js'), file('y.js')] });
    const names = h.calls.map((call) => (call[0] === 'create' ? `create:${call[2]}` : call[0] === 'importCharacter' ? `char:${call[1]}` : call[0]));
    assert.deepEqual(names.filter((n) => n.startsWith('create:') || n.startsWith('char:')), ['create:x', 'create:y', 'char:+a.js', 'char:+b.js']);
    assert.ok(names.indexOf('open') < names.indexOf('char:+a.js'));
});

test('つなぎ先：作った・上書きしたキャンバスを、ファイルから求めた名前と識別子で渡す（リネームの前の名前・キャンセルは含まない）', async () => {
    const h = makeHarness({
        existing: [{ id: 'old-b', name: 'b' }, { id: 'old-c', name: 'c' }],
        answers: [{ answer: 'overwrite', applyToRest: false }, { answer: 'cancel', applyToRest: false }],
        outcomes: { '+hero.js': characterOutcome() }
    });
    await h.run({ files: [file('a.js'), file('b.js'), file('c.js'), file('+hero.js')] });
    const [call] = only(h.calls, 'importCharacter');
    assert.deepEqual(call[3], [{ fileCanvasName: 'a', id: 'c:a' }, { fileCanvasName: 'b', id: 'old-b' }]);
});

test('つなぎ先：リネームしたキャンバスは、リネームの前の名前で渡す', async () => {
    const h = makeHarness({
        existing: [{ id: 'old-a', name: 'a' }, { id: 'old-b', name: 'b' }],
        answers: [{ answer: 'rename', applyToRest: true }],
        canvasPrompts: ['a renamed'],
        outcomes: { '+hero.js': characterOutcome() }
    });
    await h.run({ files: [file('a.js'), file('b.js'), file('+hero.js')] });
    assert.deepEqual(only(h.calls, 'create').map((c) => c[2]), ['a renamed', 'b 2']);
    const [call] = only(h.calls, 'importCharacter');
    assert.deepEqual(call[3], [{ fileCanvasName: 'a', id: 'c:a renamed' }, { fileCanvasName: 'b', id: 'c:b 2' }]);
});

test('Shift を押したバラのキャラクターは作らず notImportable、キャンバスはインポートし、開かない', async () => {
    const h = makeHarness({ outcomes: { '+hero.js': characterOutcome(), '+new.js': { kind: 'newerCharacter', skippedCount: 0, items: [] } } });
    const report = await h.run({ files: [file('+hero.js'), file('+new.js'), file('a.js')] }, true);
    assert.deepEqual(report.notImportable, ['+hero.js', '+new.js']);
    assert.equal(only(h.calls, 'importCharacter').length, 0);
    assert.equal(only(h.calls, 'import').length, 1);
    assert.equal(only(h.calls, 'openImported').length, 0);
});

test('キャラクターエディタ：画像は読まず下絵にしない（characterModeImages）', async () => {
    const h = makeHarness();
    const report = await h.run({ files: [file('a.png', 'image/png'), file('b.png', 'image/png')] }, false, true);
    assert.deepEqual(report.characterModeImages, ['a.png', 'b.png']);
    assert.equal(only(h.calls, 'underlay').length, 0);
});

test('一式のフォルダ：包みのフォルダにキャンバスが入り、キャラクターができて開く（包みは消さない）', async () => {
    const h = makeHarness({ outcomes: { '+hero.js': characterOutcome() } });
    const report = await h.run({ folders: [folder('pack', { files: [entry('+hero.js'), entry('arm.js')] })] });
    assert.deepEqual(only(h.calls, 'create'), [['create', 'f:root/pack', 'arm']]);
    assert.deepEqual(only(h.calls, 'importCharacter').map((c) => c[1]), ['+hero.js']);
    assert.deepEqual(only(h.calls, 'openImported'), [['openImported', 'ch:+hero.js']]);
    assert.equal(only(h.calls, 'deleteNode').length, 0);
    assert.equal(report.unreadable.length, 0);
});

test('空のフォルダを残さない：全部上書きなら作った包みのフォルダを消す', async () => {
    const h = makeHarness({
        existing: [{ id: 'old-arm', name: 'arm' }],
        answers: [{ answer: 'overwrite', applyToRest: false }],
        outcomes: { '+hero.js': characterOutcome() }
    });
    await h.run({ folders: [folder('pack', { files: [entry('+hero.js'), entry('arm.js')] })] });
    assert.deepEqual(only(h.calls, 'deleteNode'), [['deleteNode', 'f:root/pack']]);
});

test('空のフォルダを残さない：前からあるフォルダは消さない・キャラクターの無いフォルダは今まで', async () => {
    const withExisting = makeHarness({
        existingFolders: { 'root/pack': 'f:root/pack' },
        existing: [{ id: 'old-arm', name: 'arm' }],
        answers: [{ answer: 'overwrite', applyToRest: false }],
        outcomes: { '+hero.js': characterOutcome() }
    });
    await withExisting.run({ folders: [folder('pack', { files: [entry('+hero.js'), entry('arm.js')] })] });
    assert.equal(only(withExisting.calls, 'deleteNode').length, 0);

    const noCharacter = makeHarness({ existing: [{ id: 'old-arm', name: 'arm' }], answers: [{ answer: 'overwrite', applyToRest: false }] });
    await noCharacter.run({ folders: [folder('pack', { files: [entry('arm.js')] })] });
    assert.equal(only(noCharacter.calls, 'deleteNode').length, 0);
});

test('空のフォルダを残さない：入れ子のフォルダ（pack/sub/+hero.js）のキャラクターは片付けの対象にならず、今までのフォルダのドロップと同じ', async () => {
    const h = makeHarness({
        existing: [{ id: 'old-arm', name: 'arm' }],
        answers: [{ answer: 'overwrite', applyToRest: false }],
        outcomes: { '+hero.js': characterOutcome() }
    });
    await h.run({ folders: [folder('pack', { folders: [folder('sub', { files: [entry('+hero.js'), entry('arm.js')] })] })] });
    assert.equal(only(h.calls, 'deleteNode').length, 0);
    assert.equal(only(h.calls, 'importCharacter').length, 1);
});

test('空のフォルダを残さない：子のフォルダだけが空なら子だけ消す。前からあるフォルダを控えられないときは片付けない。失敗は続ける', async (t) => {
    t.mock.method(console, 'warn', () => {});
    const sub = makeHarness({ outcomes: { '+hero.js': characterOutcome() } });
    await sub.run({ folders: [folder('pack', { folders: [folder('empty', { files: [] })], files: [entry('+hero.js'), entry('arm.js')] })] });
    assert.deepEqual(only(sub.calls, 'deleteNode'), [['deleteNode', 'f:f:root/pack/empty']]);

    const unknown = makeHarness({ describeThrows: true, existing: [{ id: 'old', name: 'arm' }], answers: [{ answer: 'overwrite', applyToRest: false }], outcomes: { '+hero.js': characterOutcome() } });
    await unknown.run({ folders: [folder('pack', { files: [entry('+hero.js'), entry('arm.js')] })] });
    assert.equal(only(unknown.calls, 'deleteNode').length, 0);

    const failing = makeHarness({ deleteThrows: true, existing: [{ id: 'old', name: 'arm' }], answers: [{ answer: 'overwrite', applyToRest: false }], outcomes: { '+hero.js': characterOutcome() } });
    await failing.run({ folders: [folder('pack', { files: [entry('+hero.js'), entry('arm.js')] })] });
    assert.equal(only(failing.calls, 'importCharacter').length, 1);
});

test('名前のぶつかり：「残りも同じにする」はキャンバスとキャラクターで別に覚える', async () => {
    const h = makeHarness({
        existing: [{ id: 'old-a', name: 'a' }, { id: 'old-b', name: 'b' }],
        existingCharacters: [{ id: 'old-1', name: 'one' }, { id: 'old-2', name: 'two' }],
        answers: [{ answer: 'overwrite', applyToRest: true }],
        characterAnswers: [{ answer: 'overwrite', applyToRest: false }, { answer: 'cancel', applyToRest: false }],
        outcomes: { '+one.js': characterOutcome(), '+two.js': characterOutcome() }
    });
    await h.run({ files: [file('a.js'), file('b.js'), file('+one.js'), file('+two.js')] });
    const asks = only(h.calls, 'ask');
    assert.equal(asks.length, 3);
    assert.equal(asks[0][1].itemKind, undefined);
    assert.deepEqual(asks.slice(1).map((c) => [c[1].itemKind, c[1].canvasName, c[1].canApplyToRest]), [['character', 'one', true], ['character', 'two', false]]);
});

test('名前のぶつかり：キャラクターの［リネーム］は欄の名前、「残りも同じにする」の2つ目からは欄を出さず suggestion', async () => {
    const h = makeHarness({
        existingCharacters: [{ id: 'old-1', name: 'one' }, { id: 'old-2', name: 'two' }],
        characterAnswers: [{ answer: 'rename', applyToRest: true }],
        characterPrompts: ['uno'],
        outcomes: { '+one.js': characterOutcome(), '+two.js': characterOutcome() }
    });
    await h.run({ files: [file('+one.js'), file('+two.js')] });
    assert.deepEqual(only(h.calls, 'promptCharacter'), [['promptCharacter', 'one (2)']]);
    assert.deepEqual(only(h.calls, 'conflictAnswer').map((c) => c[2]), [{ action: 'rename', name: 'uno' }, { action: 'rename', name: 'two (2)' }]);
    assert.equal(only(h.calls, 'ask').length, 1);
});

test('名前のぶつかり：欄のキャンセル・小窓の例外は［キャンセル］扱い', async (t) => {
    t.mock.method(console, 'warn', () => {});
    const h = makeHarness({
        existingCharacters: [{ id: 'old-1', name: 'one' }],
        characterAnswers: [{ answer: 'rename', applyToRest: false }],
        outcomes: { '+one.js': characterOutcome() }
    });
    await h.run({ files: [file('+one.js')] });
    assert.deepEqual(only(h.calls, 'conflictAnswer').map((c) => c[2]), [{ action: 'cancel' }]);
    assert.equal(only(h.calls, 'openImported').length, 0);
});

test('キャラクターが2つ以上なら最後の1つだけを開く', async () => {
    const h = makeHarness({ outcomes: { '+a.js': characterOutcome(), '+b.js': characterOutcome() } });
    await h.run({ files: [file('+a.js'), file('+b.js')] });
    assert.deepEqual(only(h.calls, 'openImported'), [['openImported', 'ch:+b.js']]);
});

test('インポートを1つでも行ったドロップでは、キャラクターは作るが開かない', async () => {
    const h = makeHarness({ outcomes: { '+a.js': characterOutcome() } });
    // バラのファイルを Shift で落とすと canvas の手順は出ないので、フォルダのキャラクター（作る）と Shift のバラ（インポート）を一緒に落とす。
    await h.run({ files: [file('x.js')], folders: [folder('pack', { files: [entry('+a.js')] })] }, true);
    assert.equal(only(h.calls, 'import').length, 1);
    assert.equal(only(h.calls, 'importCharacter').length, 1);
    assert.equal(only(h.calls, 'openImported').length, 0);
});

test('区分：新しい版・見つからない・捨てた・保存できない・保存の失敗・例外・キャンセル、読んだキャンバスは残る', async (t) => {
    t.mock.method(console, 'warn', () => {});
    const h = makeHarness({
        outcomes: {
            '+a-newer.js': { kind: 'newerCharacter', skippedCount: 0, items: [] },
            '+b-missing.js': characterOutcome(),
            '+c-dropped.js': characterOutcome(),
            '+d-unavailable.js': characterOutcome(),
            '+e-failed.js': characterOutcome(),
            '+f-throws.js': characterOutcome(),
            '+g-canceled.js': characterOutcome()
        },
        characterResults: {
            '+b-missing.js': { status: 'imported', id: 'ch:b', name: 'b', overwritten: false, missingPartNames: ['腕', '足'], droppedCount: 0 },
            '+c-dropped.js': { status: 'imported', id: 'ch:c', name: 'c', overwritten: false, missingPartNames: [], droppedCount: 2 },
            '+d-unavailable.js': { status: 'unavailable' },
            '+e-failed.js': { status: 'saveFailed' },
            '+f-throws.js': new Error('boom'),
            '+g-canceled.js': { status: 'canceled' }
        }
    });
    const report = await h.run({ files: [file('x.js'), ...['+a-newer.js', '+b-missing.js', '+c-dropped.js', '+d-unavailable.js', '+e-failed.js', '+f-throws.js', '+g-canceled.js'].map((n) => file(n))] });
    assert.deepEqual(report.newerVersion, ['+a-newer.js']);
    assert.deepEqual(report.missingParts, [{ label: '+b-missing.js', partNames: ['腕', '足'] }]);
    assert.deepEqual(report.droppedParts, [{ label: '+c-dropped.js', droppedCount: 2 }]);
    assert.deepEqual(report.unavailable, ['+d-unavailable.js']);
    assert.deepEqual(report.saveFailed, ['+e-failed.js', '+f-throws.js']);
    assert.equal(only(h.calls, 'create').length, 1);
    assert.deepEqual(only(h.calls, 'openImported'), [['openImported', 'ch:c']]);
});

test('開く口の例外でも一覧まで進む', async (t) => {
    t.mock.method(console, 'warn', () => {});
    const h = makeHarness({ openThrows: true, outcomes: { '+a.js': characterOutcome({ droppedCount: 1 }) }, characterResults: { '+a.js': { status: 'imported', id: 'ch:a', name: 'a', overwritten: false, missingPartNames: [], droppedCount: 1 } } });
    const report = await h.run({ files: [file('+a.js')] });
    assert.equal(report.droppedParts.length, 1);
    assert.equal(only(h.calls, 'report').length, 1);
});

test('キャラクターの口が無いときは今まで：キャラクターは unreadable、片付けも控えもしない', async () => {
    const h = makeHarness({ noCharacter: true, outcomes: { '+a.js': characterOutcome(), '+n.js': { kind: 'newerCharacter', skippedCount: 0, items: [] } } });
    const report = await h.run({ files: [file('+a.js'), file('+n.js')], folders: [folder('pack', { files: [entry('+a.js')] })] });
    assert.deepEqual(report.unreadable.sort(), ['+a.js', '+n.js', 'pack/+a.js'].sort());
    assert.equal(only(h.calls, 'describe').length, 0);
    assert.equal(only(h.calls, 'deleteNode').length, 0);

    const shift = makeHarness({ noCharacter: true, outcomes: { '+a.js': characterOutcome() } });
    const shiftReport = await shift.run({ files: [file('+a.js')] }, true);
    assert.deepEqual(shiftReport.unreadable, ['+a.js']);
    assert.deepEqual(shiftReport.notImportable, []);
});
