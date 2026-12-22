/**
 * 責務: DroppedItemReader（落とした物の取り出しとフォルダの中身の読み取り）のテスト。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { captureDroppedItems, readDroppedFolder } from '../../../js/common/io/DroppedItemReader.js';

/** 偽のファイルエントリ。 */
function fileEntry(name, file, fail = false) {
    return {
        isFile: true,
        isDirectory: false,
        name,
        file(ok, ng) {
            if (fail) {
                ng(new Error('file failed'));
            } else {
                ok(file === undefined ? { name } : file);
            }
        }
    };
}

/** 偽のフォルダエントリ。batches は readEntries が呼ばれるたびに返す束（尽きたら空）。 */
function dirEntry(name, batches, failAt = -1) {
    return {
        isFile: false,
        isDirectory: true,
        name,
        createReader() {
            let call = 0;
            return {
                readEntries(ok, ng) {
                    const index = call++;
                    if (index === failAt) {
                        ng(new Error('readEntries failed'));
                        return;
                    }
                    ok(index < batches.length ? batches[index] : []);
                }
            };
        }
    };
}

/** 偽の DataTransferItem。 */
function item(kind, { entry, file, entryThrows = false } = {}) {
    const result = { kind };
    if (entry !== undefined || entryThrows) {
        result.webkitGetAsEntry = () => {
            if (entryThrows) {
                throw new Error('boom');
            }
            return entry;
        };
    }
    if (file !== undefined) {
        result.getAsFile = () => file;
    }
    return result;
}

/** console.warn を抑止して関数を実行する。 */
async function quiet(fn) {
    const original = console.warn;
    console.warn = () => {};
    try {
        return await fn();
    } finally {
        console.warn = original;
    }
}

test('captureDroppedItems: フォルダとファイルを混ぜた items を分ける。string は飛ばす', () => {
    const dir = dirEntry('英雄', []);
    const fileA = { name: 'a.js' };
    const fileB = { name: 'b.png' };
    const result = captureDroppedItems({
        items: [
            item('file', { entry: dir, file: null }),
            item('string'),
            item('file', { entry: fileEntry('a.js'), file: fileA }),
            item('file', { entry: null, file: fileB })
        ]
    });
    assert.equal(result.folders.length, 1);
    assert.equal(result.folders[0].name, '英雄');
    assert.equal(result.folders[0].entry, dir);
    assert.deepEqual(result.files, [fileA, fileB]);
});

test('captureDroppedItems: webkitGetAsEntry が無い・例外・null のときは getAsFile', () => {
    const f1 = { name: '1' };
    const f2 = { name: '2' };
    const f3 = { name: '3' };
    const result = captureDroppedItems({
        items: [
            item('file', { file: f1 }),
            item('file', { entryThrows: true, file: f2 }),
            item('file', { entry: null, file: f3 }),
            item('file', { entry: null, file: null }),
            { kind: 'file' }
        ]
    });
    assert.deepEqual(result.files, [f1, f2, f3]);
    assert.deepEqual(result.folders, []);
});

test('captureDroppedItems: items が無ければ files を集める', () => {
    const f = { name: 'x.png', type: 'image/png' };
    const result = captureDroppedItems({ files: [f] });
    assert.deepEqual(result.files, [f]);
    assert.deepEqual(result.folders, []);
    const empty = captureDroppedItems({ items: [], files: [f] });
    assert.deepEqual(empty.files, [f]);
});

test('captureDroppedItems: オブジェクトでなければ空', () => {
    for (const value of [null, undefined, 1, 'a']) {
        assert.deepEqual(captureDroppedItems(value), { files: [], folders: [] });
    }
});

test('readDroppedFolder: 束が2回に分かれて返る中身を全部読む', async () => {
    const entry = dirEntry('英雄', [
        [fileEntry('a.js'), fileEntry('b.png')],
        [fileEntry('c.json')]
    ]);
    const result = await readDroppedFolder({ name: '英雄', entry });
    assert.equal(result.name, '英雄');
    assert.equal(result.incomplete, false);
    assert.deepEqual(result.files.map((f) => f.name), ['a.js', 'b.png', 'c.json']);
    assert.deepEqual(result.folders, []);
});

test('readDroppedFolder: 入れ子のフォルダと空のフォルダ', async () => {
    const empty = dirEntry('空', []);
    const inner = dirEntry('武器', [[fileEntry('sword.js')]]);
    const entry = dirEntry('英雄', [[inner, empty, fileEntry('hero.js')]]);
    const result = await readDroppedFolder({ name: '英雄', entry });
    assert.deepEqual(result.files.map((f) => f.name), ['hero.js']);
    assert.deepEqual(result.folders.map((f) => f.name), ['武器', '空']);
    assert.deepEqual(result.folders[0].files.map((f) => f.name), ['sword.js']);
    assert.deepEqual(result.folders[1].folders, []);
    assert.deepEqual(result.folders[1].files, []);
    assert.equal(result.folders[1].incomplete, false);
});

test('readDroppedFolder: file() の失敗は file: null', async () => {
    const entry = dirEntry('d', [[fileEntry('bad.js', undefined, true), fileEntry('ok.js')]]);
    const result = await quiet(() => readDroppedFolder({ name: 'd', entry }));
    assert.equal(result.files[0].name, 'bad.js');
    assert.equal(result.files[0].file, null);
    assert.equal(result.files[1].file.name, 'ok.js');
    assert.equal(result.incomplete, false);
});

test('readDroppedFolder: readEntries の失敗は incomplete でそれまでの分を残し reject しない', async () => {
    const entry = dirEntry('d', [[fileEntry('a.js')], [fileEntry('b.js')]], 1);
    const result = await quiet(() => readDroppedFolder({ name: 'd', entry }));
    assert.equal(result.incomplete, true);
    assert.deepEqual(result.files.map((f) => f.name), ['a.js']);
});

test('readDroppedFolder: 入れ子の中の失敗はそのフォルダだけ incomplete', async () => {
    const inner = dirEntry('in', [[fileEntry('x.js')]], 1);
    const entry = dirEntry('d', [[inner]]);
    const result = await quiet(() => readDroppedFolder({ name: 'd', entry }));
    assert.equal(result.incomplete, false);
    assert.equal(result.folders[0].incomplete, true);
    assert.deepEqual(result.folders[0].files.map((f) => f.name), ['x.js']);
});

test('readDroppedFolder: isFile・isDirectory のどちらでもない項目は飛ばし、名前で絞らない', async () => {
    const entry = dirEntry('d', [[
        { name: 'weird' },
        null,
        fileEntry('pic.png'),
        fileEntry('doc.ozve.json'),
        fileEntry('note.txt')
    ]]);
    const result = await readDroppedFolder({ name: 'd', entry });
    assert.deepEqual(result.files.map((f) => f.name), ['pic.png', 'doc.ozve.json', 'note.txt']);
    assert.deepEqual(result.folders, []);
});
