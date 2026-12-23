/**
 * 責務: SoundImportRules（音を読む順と除き方の規則）のテスト。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
    countSoundImport,
    createEmptySoundImportReport,
    isSoundImportReportEmpty,
    planSoundImport
} from '../../../js/sound/edit/SoundImportRules.js';

/**
 * 偽物のファイルを作る。
 * @param {string} name - 名前
 * @returns {{ name: string }}
 */
function file(name) {
    return { name };
}

/**
 * 偽物の読み終えたフォルダを作る。
 * @param {string} name - 名前
 * @param {Object} [options] - 中身
 * @param {string[]} [options.files] - ファイル名
 * @param {Object[]} [options.folders] - 中のフォルダ
 * @param {boolean} [options.incomplete] - 最後まで読めなかったか
 * @returns {Object}
 */
function folder(name, { files = [], folders = [], incomplete = false } = {}) {
    return { name, folders, incomplete, files: files.map((entry) => ({ name: entry, file: file(entry) })) };
}

/**
 * 計画を立てる。
 * @param {Object[]} files - バラのファイル
 * @param {Object[]} folders - フォルダ
 * @returns {Object}
 */
function plan(files, folders) {
    return planSoundImport({ files, folders, getFileName: (item) => item.name });
}

test('planSoundImport: バラが先、フォルダは名前順で上の段から', () => {
    const folders = [
        folder('b', { files: ['b.wav'] }),
        folder('a', {
            files: ['z.wav'],
            folders: [
                folder('y', { files: ['y1.wav'], folders: [folder('deep', { files: ['deep.wav'] })] }),
                folder('x', { files: ['x2.wav', 'x1.wav'] })
            ]
        })
    ];
    const result = plan([file('s10.wav'), file('s2.chip.json')], folders);
    assert.deepEqual(result.items.map((item) => item.label), [
        's2.chip.json', 's10.wav', 'a/z.wav', 'a/x/x1.wav', 'a/x/x2.wav', 'a/y/y1.wav', 'a/y/deep/deep.wav', 'b/b.wav'
    ]);
    assert.equal(result.items[0].kind, 'chip');
    assert.equal(result.items[0].name, 's2.chip.json');
    assert.equal(result.items[2].name, 'z.wav');
    assert.equal(isSoundImportReportEmpty(result.report), true);
});

test('planSoundImport: 渡す順を変えても同じ結果で、引数は書き換えない', () => {
    const files = [file('b.wav'), file('A.wav'), file('a.wav'), file('note.txt')];
    const folders = [folder('n', { files: ['2.wav', '1.wav'] }), folder('m', { files: ['3.wav'] })];
    const first = plan(files, folders);
    const second = plan([...files].reverse(), [...folders].reverse());
    assert.deepEqual(second, first);
    assert.deepEqual(files.map((item) => item.name), ['b.wav', 'A.wav', 'a.wav', 'note.txt']);
    assert.deepEqual(folders.map((item) => item.name), ['n', 'm']);
});

test('planSoundImport: 音でない物はバラなら一覧に出し、フォルダの中は黙って飛ばす', () => {
    const result = plan(
        [file('image.png'), file('hero.js'), file('a.WAV')],
        [folder('d', { files: ['readme.txt', 'b.mp3'] })]
    );
    assert.deepEqual(result.report.soundNotAudio, ['hero.js', 'image.png']);
    assert.deepEqual(result.items.map((item) => item.label), ['a.WAV', 'd/b.mp3']);
    assert.equal(isSoundImportReportEmpty(result.report), false);
});

test('planSoundImport: 同じ名前は最初の1つだけ（バラとフォルダ・別々のフォルダ）', () => {
    const result = plan(
        [file('Shot.wav')],
        [
            folder('効果音', { folders: [folder('武器', { files: ['shot.wav', 'hit.wav'] })] }),
            folder('声', { files: ['HIT.WAV'] })
        ]
    );
    assert.deepEqual(result.items.map((item) => item.name), ['Shot.wav', 'hit.wav']);
    assert.deepEqual(result.report.soundDuplicates, ['効果音/武器/shot.wav', '声/HIT.WAV']);
});

test('planSoundImport: 全く同じ名前のバラは渡された順の最初', () => {
    const one = file('a.wav');
    const two = file('a.wav');
    const result = plan([one, two], []);
    assert.equal(result.items.length, 1);
    assert.equal(result.items[0].file, one);
    assert.deepEqual(result.report.soundDuplicates, ['a.wav']);
});

test('planSoundImport: file が無い物は読み取れない物になり、同じ名前は繰り上げない', () => {
    const broken = { name: 'a', folders: [], incomplete: false, files: [{ name: 's.wav', file: null }] };
    const result = plan([], [broken, folder('b', { files: ['s.wav'] })]);
    assert.deepEqual(result.items, []);
    assert.deepEqual(result.report.soundUnreadable, ['a/s.wav']);
    assert.deepEqual(result.report.soundDuplicates, ['b/s.wav']);
    assert.deepEqual(result.report.soundlessFolders, []);
});

test('planSoundImport: 音の無いフォルダと、最後まで読めなかったフォルダ', () => {
    const result = plan([], [
        folder('空'),
        folder('絵', { files: ['a.png'], folders: [folder('中')] }),
        folder('欠け', { incomplete: true }),
        folder('深い欠け', { folders: [folder('中', { incomplete: true })] }),
        folder('半分', { files: ['a.wav'], incomplete: true })
    ]);
    assert.deepEqual([...result.report.soundlessFolders].sort(), ['空/', '絵/'].sort());
    assert.deepEqual([...result.report.soundUnreadable].sort(), ['欠け/', '深い欠け/中/', '半分/'].sort());
    assert.deepEqual(result.items.map((item) => item.label), ['半分/a.wav']);
});

test('createEmptySoundImportReport・isSoundImportReportEmpty: 5つの区分で、呼ぶたびに新しい', () => {
    const report = createEmptySoundImportReport();
    assert.deepEqual(Object.keys(report), [
        'soundNotAudio', 'soundDuplicates', 'soundUnreadable', 'soundSaveFailed', 'soundlessFolders'
    ]);
    assert.equal(isSoundImportReportEmpty(report), true);
    for (const key of Object.keys(report)) {
        const filled = createEmptySoundImportReport();
        filled[key].push('x');
        assert.equal(isSoundImportReportEmpty(filled), false, key);
    }
    assert.equal(isSoundImportReportEmpty(createEmptySoundImportReport()), true);
});

test('countSoundImport: 読み込んだ数は追加と差し替えの合計', () => {
    assert.deepEqual(countSoundImport(['added', 'replaced', 'failed', 'added', 'replaced']), { importedCount: 4, replacedCount: 2 });
    assert.deepEqual(countSoundImport(['failed']), { importedCount: 0, replacedCount: 0 });
    assert.deepEqual(countSoundImport([]), { importedCount: 0, replacedCount: 0 });
});
