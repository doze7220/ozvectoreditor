/**
 * 責務: CanvasDropImporter（ドロップの読み込みの手順）のテスト。偽の一覧・小窓・読み取りで呼ばれた口と順序を確かめる。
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
function folder(name, { folders = [], files = [], incomplete = false } = {}) {
    return { name, folders, files, incomplete };
}

/**
 * 偽の依存一式と `importer` を作る。呼ばれた口は `calls` に順に記録する。
 * @param {Object} [options] 振る舞いの上書き
 * @returns {Object} importer・calls・状態
 */
function makeHarness(options = {}) {
    const calls = [];
    const names = new Map();
    for (const entry of options.existing ?? []) {
        names.set(entry.name, entry);
    }
    const state = { canManage: options.canManage !== false, openCanvasId: options.openCanvasId ?? 'open0' };
    const failFolders = new Set(options.failFolders ?? []);
    const failCreate = new Set(options.failCreate ?? []);
    const failOverwrite = new Set(options.failOverwrite ?? []);
    const answers = [...(options.answers ?? [])];
    const prompts = [...(options.prompts ?? [])];
    const outcomes = options.outcomes ?? {};
    const folders = options.folders ?? {};

    const canvasLibrary = {
        getState: () => ({ canManage: state.canManage, openCanvasId: state.openCanvasId }),
        getCreationParentId: () => 'root',
        checkNewCanvasName(raw) {
            const conflict = names.get(raw) ?? null;
            let suggestion = null;
            if (conflict !== null) {
                let n = 2;
                while (names.has(`${raw} ${n}`)) {
                    n += 1;
                }
                suggestion = `${raw} ${n}`;
            }
            return { name: raw, conflict, projectName: 'P', suggestion };
        },
        async ensureFolder(parentId, name) {
            calls.push(['ensureFolder', parentId, name]);
            return failFolders.has(name) ? null : `f:${parentId}/${name}`;
        },
        async createCanvasWithoutOpening(parentId, name, items, createOptions) {
            calls.push(['create', parentId, name, items, createOptions]);
            if (failCreate.has(name)) {
                return null;
            }
            const id = `c:${name}`;
            names.set(name, { id, name });
            return id;
        },
        async overwriteCanvasInPlace(id, items) {
            calls.push(['overwrite', id, items]);
            return !failOverwrite.has(id);
        },
        async openCanvas(id) {
            calls.push(['open', id]);
            state.openCanvasId = id;
        }
    };
    const importer = new CanvasDropImporter({
        canvasLibrary,
        fileIO: io,
        readDroppedFolder: async (captured) => {
            calls.push(['readFolder', captured.name]);
            const result = folders[captured.name];
            if (result instanceof Error) {
                throw result;
            }
            return result ?? folder(captured.name);
        },
        isImageFile,
        isSoundFileName,
        confirmFileCount: (info) => {
            calls.push(['confirm', info]);
            return options.confirm !== false;
        },
        askNameConflict: async (info) => {
            calls.push(['ask', info]);
            return answers.shift() ?? { answer: 'cancel', applyToRest: false };
        },
        promptCanvasName: (initial) => {
            calls.push(['prompt', initial]);
            return prompts.shift() ?? null;
        },
        loadUnderlay: (f) => {
            calls.push(['underlay', f.name]);
        },
        showReport: async (report) => {
            calls.push(['report', report]);
        }
    });
    const readFile = async (f) => {
        calls.push(['read', f.name]);
        return outcomes[f.name] ?? { kind: 'all', skippedCount: 0, items: [f.name] };
    };
    const importItems = (items) => {
        calls.push(['import', items]);
        return options.insert ?? { inserted: true, skippedCount: 0 };
    };
    return {
        calls,
        state,
        run: (captured, shiftKey = false) => importer.run({ captured, shiftKey, readFile, importItems })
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

/**
 * `console.warn` を抑止して関数を実行する。
 * @param {function(): Promise<*>} fn 実行する関数
 * @returns {Promise<*>} fn の結果
 */
async function quietly(fn) {
    const original = console.warn;
    console.warn = () => {};
    try {
        return await fn();
    } finally {
        console.warn = original;
    }
}

test('JS2つ・画像2枚・テキスト：2つ作り、名前順の後ろを開き、下絵は開いた後、一覧は最後', async () => {
    const h = makeHarness();
    const report = await h.run({
        files: [file('b.js'), file('a.js'), file('z.png', 'image/png'), file('y.png', 'image/png'), file('t.txt')],
        folders: []
    });
    assert.deepEqual(only(h.calls, 'create').map((c) => c[2]), ['a', 'b']);
    assert.deepEqual(only(h.calls, 'open'), [['open', 'c:b']]);
    const names = h.calls.map((c) => c[0]);
    assert.ok(names.lastIndexOf('open') < names.indexOf('underlay'));
    assert.deepEqual(only(h.calls, 'underlay'), [['underlay', 'y.png']]);
    assert.equal(names[names.length - 1], 'report');
    assert.deepEqual(report.unusedImages, ['z.png']);
    assert.deepEqual(report.unreadable, ['t.txt']);
});

test('確認：11個以上で出て「いいえ」なら何も呼ばず null、フォルダだけなら出さない', async () => {
    const many = Array.from({ length: 11 }, (_, i) => file(`f${i}.js`));
    const no = makeHarness({ confirm: false });
    assert.equal(await no.run({ files: many, folders: [{ name: 'D' }] }), null);
    assert.deepEqual(no.calls.map((c) => c[0]), ['confirm']);
    assert.deepEqual(no.calls[0][1], { count: 11, isImport: false });

    const onlyFolders = makeHarness({ folders: { D: folder('D', { files: [{ name: 'a.js', file: file('a.js') }] }) } });
    await onlyFolders.run({ files: [], folders: [{ name: 'D' }] });
    assert.equal(only(onlyFolders.calls, 'confirm').length, 0);
    assert.equal(only(onlyFolders.calls, 'create').length, 1);
});

test('フォルダ：親の順に ensureFolder を呼び、中の JS は得た識別子の下に作る', async () => {
    const h = makeHarness({
        folders: {
            A: folder('A', {
                folders: [folder('B', { files: [{ name: 'x.js', file: file('x.js') }] })],
                files: [{ name: 'y.js', file: file('y.js') }]
            })
        }
    });
    await h.run({ files: [], folders: [{ name: 'A' }] });
    assert.deepEqual(only(h.calls, 'ensureFolder'), [['ensureFolder', 'root', 'A'], ['ensureFolder', 'f:root/A', 'B']]);
    const creates = only(h.calls, 'create').map((c) => [c[1], c[2]]);
    assert.deepEqual(creates, [['f:f:root/A/B', 'x'], ['f:root/A', 'y']]);
});

test('フォルダを作れなければ中の JS は saveFailed で読まない', async () => {
    const h = makeHarness({
        failFolders: ['A'],
        folders: { A: folder('A', { files: [{ name: 'y.js', file: file('y.js') }] }) }
    });
    const report = await h.run({ files: [], folders: [{ name: 'A' }] });
    assert.equal(only(h.calls, 'read').length, 0);
    assert.deepEqual(report.saveFailed, ['A/y.js']);
});

test('ぶつかり：✓なし［上書き］は overwriteCanvasInPlace、開いていなければ開く', async () => {
    const h = makeHarness({ existing: [{ id: 'e1', name: 'a' }], answers: [{ answer: 'overwrite', applyToRest: false }] });
    await h.run({ files: [file('a.js')], folders: [] });
    assert.deepEqual(only(h.calls, 'overwrite'), [['overwrite', 'e1', ['a.js']]]);
    assert.deepEqual(only(h.calls, 'open'), [['open', 'e1']]);
});

test('ぶつかり：上書き先が開いているキャンバスなら openCanvas を呼ばない', async () => {
    const h = makeHarness({
        existing: [{ id: 'open0', name: 'a' }],
        answers: [{ answer: 'overwrite', applyToRest: false }]
    });
    await h.run({ files: [file('a.js')], folders: [] });
    assert.equal(only(h.calls, 'open').length, 0);
});

test('ぶつかり：［キャンセル］はそのファイルを読まず一覧にも出さずに続ける', async () => {
    const h = makeHarness({
        existing: [{ id: 'e1', name: 'a' }],
        answers: [{ answer: 'cancel', applyToRest: false }]
    });
    const report = await h.run({ files: [file('a.js'), file('b.js')], folders: [] });
    assert.deepEqual(only(h.calls, 'create').map((c) => c[2]), ['b']);
    assert.equal(only(h.calls, 'overwrite').length, 0);
    assert.equal(only(h.calls, 'report').length, 0);
    assert.deepEqual(report.unreadable, []);
});

test('ぶつかり：［リネーム］は欄の初めの値が suggestion、欄のキャンセルは作らない', async () => {
    const h = makeHarness({
        existing: [{ id: 'e1', name: 'a' }],
        answers: [{ answer: 'rename', applyToRest: false }],
        prompts: ['a 9']
    });
    await h.run({ files: [file('a.js')], folders: [] });
    assert.deepEqual(only(h.calls, 'prompt'), [['prompt', 'a 2']]);
    assert.deepEqual(only(h.calls, 'create').map((c) => c[2]), ['a 9']);

    const cancelled = makeHarness({
        existing: [{ id: 'e1', name: 'a' }],
        answers: [{ answer: 'rename', applyToRest: false }],
        prompts: []
    });
    await cancelled.run({ files: [file('a.js')], folders: [] });
    assert.equal(only(cancelled.calls, 'create').length, 0);
});

test('作るときはファイルから求めた名前を第4引数 { fileCanvasName } で渡す（リネーム・番号付きでも同じ値）', async () => {
    const plain = makeHarness();
    await plain.run({ files: [file('a.js')], folders: [] });
    assert.deepEqual(only(plain.calls, 'create').map((c) => c[4]), [{ fileCanvasName: 'a' }]);

    const renamed = makeHarness({
        existing: [{ id: 'e1', name: 'a' }, { id: 'e2', name: 'b' }],
        answers: [{ answer: 'rename', applyToRest: true }],
        prompts: ['a 5']
    });
    await renamed.run({ files: [file('a.js'), file('b.js')], folders: [] });
    assert.deepEqual(only(renamed.calls, 'create').map((c) => [c[2], c[4]]), [
        ['a 5', { fileCanvasName: 'a' }],
        ['b 2', { fileCanvasName: 'b' }]
    ]);
});

test('ぶつかり：✓あり［上書き］は2つ目から小窓を出さずに上書き', async () => {
    const h = makeHarness({
        existing: [{ id: 'e1', name: 'a' }, { id: 'e2', name: 'b' }],
        answers: [{ answer: 'overwrite', applyToRest: true }]
    });
    await h.run({ files: [file('a.js'), file('b.js')], folders: [] });
    assert.equal(only(h.calls, 'ask').length, 1);
    assert.deepEqual(only(h.calls, 'overwrite').map((c) => c[1]), ['e1', 'e2']);
});

test('ぶつかり：✓あり［リネーム］は1つ目は欄・2つ目から欄を出さずに suggestion', async () => {
    const h = makeHarness({
        existing: [{ id: 'e1', name: 'a' }, { id: 'e2', name: 'b' }],
        answers: [{ answer: 'rename', applyToRest: true }],
        prompts: ['a 5']
    });
    await h.run({ files: [file('a.js'), file('b.js')], folders: [] });
    assert.equal(only(h.calls, 'ask').length, 1);
    assert.equal(only(h.calls, 'prompt').length, 1);
    assert.deepEqual(only(h.calls, 'create').map((c) => c[2]), ['a 5', 'b 2']);
});

test('ぶつかり：✓あり［キャンセル］は2つ目から読まない', async () => {
    const h = makeHarness({
        existing: [{ id: 'e1', name: 'a' }, { id: 'e2', name: 'b' }],
        answers: [{ answer: 'cancel', applyToRest: true }]
    });
    await h.run({ files: [file('a.js'), file('b.js')], folders: [] });
    assert.equal(only(h.calls, 'ask').length, 1);
    assert.equal(only(h.calls, 'create').length, 0);
    assert.equal(only(h.calls, 'overwrite').length, 0);
});

test('canApplyToRest は後にキャンバスのファイルがあるときだけ真', async () => {
    const h = makeHarness({
        existing: [{ id: 'e1', name: 'a' }, { id: 'e2', name: 'b' }],
        answers: [{ answer: 'cancel', applyToRest: false }, { answer: 'cancel', applyToRest: false }]
    });
    await h.run({ files: [file('a.js'), file('b.js')], folders: [] });
    assert.deepEqual(only(h.calls, 'ask').map((c) => c[1].canApplyToRest), [true, false]);
});

test('作れなかった・上書きできなかったは saveFailed、一部読めたは partial', async () => {
    const h = makeHarness({
        existing: [{ id: 'e1', name: 'o' }],
        failCreate: ['c'],
        failOverwrite: ['e1'],
        answers: [{ answer: 'overwrite', applyToRest: false }],
        outcomes: { 'p.js': { kind: 'partial', skippedCount: 3, items: ['p'] } }
    });
    const report = await h.run({ files: [file('c.js'), file('o.js'), file('p.js')], folders: [] });
    assert.deepEqual(report.saveFailed, ['c.js', 'o.js']);
    assert.deepEqual(report.partial, [{ label: 'p.js', skippedCount: 3 }]);
});

test('Shift：ファイルごとに importItems を1回、空は noShapes、inserted:false は unreadable、openCanvas は呼ばない', async () => {
    const h = makeHarness({ outcomes: { 'e.js': { kind: 'empty', skippedCount: 0, items: [] } } });
    const report = await h.run({ files: [file('a.js'), file('e.js'), file('b.js')], folders: [] }, true);
    assert.equal(only(h.calls, 'import').length, 2);
    assert.deepEqual(report.noShapes, ['e.js']);
    assert.equal(only(h.calls, 'open').length, 0);
    assert.equal(only(h.calls, 'create').length, 0);

    const failing = makeHarness({ insert: { inserted: false, skippedCount: 0 } });
    const failReport = await failing.run({ files: [file('a.js')], folders: [] }, true);
    assert.deepEqual(failReport.unreadable, ['a.js']);
});

test('Shift：一部読めたは合計の個数で partial', async () => {
    const h = makeHarness({
        insert: { inserted: true, skippedCount: 2 },
        outcomes: { 'a.js': { kind: 'partial', skippedCount: 1, items: ['a'] } }
    });
    const report = await h.run({ files: [file('a.js')], folders: [] }, true);
    assert.deepEqual(report.partial, [{ label: 'a.js', skippedCount: 3 }]);
});

test('Shift でインポートが全部失敗し、フォルダで作ったキャンバスがあればその最後を開く', async () => {
    const h = makeHarness({
        insert: { inserted: false, skippedCount: 0 },
        folders: { D: folder('D', { files: [{ name: 'x.js', file: file('x.js') }] }) }
    });
    await h.run({ files: [file('a.js')], folders: [{ name: 'D' }] }, true);
    assert.deepEqual(only(h.calls, 'open'), [['open', 'c:x']]);
});

test('Shift でインポートを行ったら、フォルダで作ったキャンバスも開き直さない', async () => {
    const h = makeHarness({
        folders: { D: folder('D', { files: [{ name: 'x.js', file: file('x.js') }] }) }
    });
    await h.run({ files: [file('a.js')], folders: [{ name: 'D' }] }, true);
    assert.equal(only(h.calls, 'open').length, 0);
});

test('canManage:false：作らず unavailable に出し、下絵・インポートは働く', async () => {
    const h = makeHarness({ canManage: false });
    const report = await h.run({ files: [file('a.js'), file('i.png', 'image/png')], folders: [{ name: 'D' }] });
    assert.equal(only(h.calls, 'create').length, 0);
    assert.equal(only(h.calls, 'ensureFolder').length, 0);
    assert.deepEqual(report.unavailable, ['a.js']);
    assert.deepEqual(only(h.calls, 'underlay'), [['underlay', 'i.png']]);

    const imp = makeHarness({ canManage: false });
    await imp.run({ files: [file('a.js')], folders: [] }, true);
    assert.equal(only(imp.calls, 'import').length, 1);
});

test('知らせることが無ければ showReport を呼ばない', async () => {
    const h = makeHarness();
    await h.run({ files: [file('a.js')], folders: [] });
    assert.equal(only(h.calls, 'report').length, 0);
});

test('音のファイルは読まずに soundFiles で知らせ、ほかのファイルは読み込む', async () => {
    const h = makeHarness();
    const report = await h.run({ files: [file('s.wav', 'audio/wav'), file('a.js')], folders: [] });
    assert.deepEqual(report.soundFiles, ['s.wav']);
    assert.deepEqual(only(h.calls, 'read').map((c) => c[1]), ['a.js']);
    assert.equal(only(h.calls, 'report').length, 1);
});

test('readDroppedFolder の reject で止まらない（そのフォルダは unreadable）', async () => {
    const h = makeHarness({ folders: { D: new Error('x') } });
    const report = await quietly(() => h.run({ files: [file('a.js')], folders: [{ name: 'D' }] }));
    assert.deepEqual(report.unreadable, ['D/']);
    assert.deepEqual(only(h.calls, 'create').map((c) => c[2]), ['a']);
});

test('手順の中の例外で止まらない（そのファイルは unreadable、残りは続く）', async () => {
    const h = makeHarness();
    const throwing = new CanvasDropImporter({
        canvasLibrary: {
            getState: () => ({ canManage: true, openCanvasId: 'o' }),
            getCreationParentId: () => 'root',
            checkNewCanvasName: (name) => ({ name, conflict: null, projectName: 'P', suggestion: null }),
            createCanvasWithoutOpening: async (parent, name) => {
                if (name === 'a') {
                    throw new Error('boom');
                }
                return `c:${name}`;
            },
            openCanvas: async (id) => {
                h.calls.push(['open', id]);
            }
        },
        fileIO: io,
        readDroppedFolder: async () => folder('x'),
        isImageFile,
        isSoundFileName,
        confirmFileCount: () => true,
        askNameConflict: async () => ({ answer: 'cancel', applyToRest: false }),
        promptCanvasName: () => null,
        loadUnderlay: () => {},
        showReport: async () => {}
    });
    const report = await quietly(() => throwing.run({
        captured: { files: [file('a.js'), file('b.js')], folders: [] },
        shiftKey: false,
        readFile: async (f) => ({ kind: 'all', skippedCount: 0, items: [f.name] }),
        importItems: () => ({ inserted: true, skippedCount: 0 })
    }));
    assert.deepEqual(report.unreadable, ['a.js']);
    assert.deepEqual(only(h.calls, 'open'), [['open', 'c:b']]);
});
