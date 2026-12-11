/**
 * 責務: CanvasDropRules（ドロップの読み込みの計画・数の確認・「残りも同じにする」の答えの当て方）のテスト。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
    DROP_CONFIRM_FILE_COUNT,
    needsDropConfirm,
    planDropImport,
    hasLaterCanvasStep,
    resolveConflictAnswer,
    createEmptyDropReport,
    isDropReportEmpty
} from '../../js/edit/CanvasDropRules.js';
import { DocumentFileIO } from '../../js/io/DocumentFileIO.js';
import { isImageFile } from '../../js/core/UnderlayTransferRules.js';

const io = new DocumentFileIO();

/**
 * テスト用のファイル（素のオブジェクト）を作る。
 * @param {string} name 名前
 * @param {string} [type] MIME タイプ
 * @returns {{ name: string, type: string }} ファイル
 */
function file(name, type = '') {
    return { name, type };
}

/**
 * テスト用のフォルダを作る。
 * @param {string} name 名前
 * @param {Object} [parts] 中身
 * @returns {Object} DroppedFolder の形
 */
function folder(name, { folders = [], files = [], incomplete = false } = {}) {
    return { name, folders, files, incomplete };
}

/**
 * 計画を立てる（既定の引数つき）。
 * @param {Object} params 上書きする引数
 * @returns {Object} DropPlan
 */
function plan(params) {
    return planDropImport({
        files: [],
        folders: [],
        shiftKey: false,
        canManage: true,
        getFileName: (f) => f.name,
        isImageFile,
        isOpenableFileName: (n) => io.isOpenableFileName(n),
        isSpriteModuleFileName: (n) => io.isSpriteModuleFileName(n),
        ...params
    });
}

test('needsDropConfirm: 10は偽・11は真・整数でないものは偽', () => {
    assert.equal(DROP_CONFIRM_FILE_COUNT, 10);
    assert.equal(needsDropConfirm(10), false);
    assert.equal(needsDropConfirm(11), true);
    assert.equal(needsDropConfirm(10.5), false);
    assert.equal(needsDropConfirm(NaN), false);
    assert.equal(needsDropConfirm('20'), false);
});

test('planDropImport: JS・画像・テキストの見分けと名前順', () => {
    const files = [
        file('b.js'), file('z.png', 'image/png'), file('a.js'),
        file('memo.txt', 'text/plain'), file('m.png', 'image/png')
    ];
    const result = plan({ files });
    assert.deepEqual(result.steps.map((s) => [s.kind, s.label]), [['canvas', 'a.js'], ['canvas', 'b.js']]);
    assert.equal(result.steps[0].parentFolderIndex, null);
    assert.equal(result.underlayFile.name, 'm.png');
    assert.deepEqual(result.report.unusedImages, ['z.png']);
    assert.deepEqual(result.report.unreadable, ['memo.txt']);
});

test('planDropImport: Shift でインポートの手順・画像は Shift によらず下絵', () => {
    const files = [file('a.js'), file('p.png', 'image/png'), file('s.ozve.json'), file('B.JS')];
    const result = plan({ files, shiftKey: true });
    assert.deepEqual(result.steps.map((s) => [s.kind, s.label]), [
        ['import', 'a.js'], ['import', 'B.JS'], ['import', 's.ozve.json']
    ]);
    assert.equal(result.underlayFile.name, 'p.png');
    const normal = plan({ files });
    assert.deepEqual(normal.steps.map((s) => s.kind), ['canvas', 'canvas', 'canvas']);
    assert.equal(normal.underlayFile.name, 'p.png');
});

test('planDropImport: フォルダの入れ子（中のフォルダが上・名前順・パス）', () => {
    const hero = folder('英雄', {
        folders: [folder('武器', { files: [{ name: 'sword.js', file: file('sword.js') }] })],
        files: [{ name: 'hero.js', file: file('hero.js') }]
    });
    const bg = folder('背景', { files: [{ name: 'sky.js', file: file('sky.js') }] });
    const result = plan({ folders: [bg, hero] });
    assert.deepEqual(result.steps.map((s) => [s.kind, s.label]), [
        ['folder', '英雄/'], ['folder', '英雄/武器/'], ['canvas', '英雄/武器/sword.js'],
        ['canvas', '英雄/hero.js'], ['folder', '背景/'], ['canvas', '背景/sky.js']
    ]);
    const [f0, f1, c0, c1, f2, c2] = result.steps;
    assert.deepEqual([f0.folderIndex, f0.parentFolderIndex, f0.name], [0, null, '英雄']);
    assert.deepEqual([f1.folderIndex, f1.parentFolderIndex, f1.name], [1, 0, '武器']);
    assert.equal(c0.parentFolderIndex, 1);
    assert.equal(c1.parentFolderIndex, 0);
    assert.deepEqual([f2.folderIndex, f2.parentFolderIndex], [2, null]);
    assert.equal(c2.parentFolderIndex, 2);
});

test('planDropImport: フォルダの中の画像・.ozve.json は手順にも一覧にも出ない・空のフォルダも手順', () => {
    const dir = folder('x', {
        files: [
            { name: 'a.png', file: file('a.png', 'image/png') },
            { name: 'b.ozve.json', file: file('b.ozve.json') },
            { name: 'c.js', file: file('c.js') }
        ]
    });
    const result = plan({ folders: [dir, folder('空')] });
    assert.deepEqual(result.steps.map((s) => [s.kind, s.label]), [
        ['folder', 'x/'], ['canvas', 'x/c.js'], ['folder', '空/']
    ]);
    assert.equal(result.underlayFile, null);
    assert.equal(isDropReportEmpty(result.report), true);
});

test('planDropImport: file が null の JS と incomplete のフォルダは unreadable', () => {
    const dir = folder('x', {
        incomplete: true,
        files: [{ name: 'bad.js', file: null }, { name: 'ok.js', file: file('ok.js') }]
    });
    const result = plan({ folders: [dir] });
    assert.deepEqual(result.steps.map((s) => s.label), ['x/', 'x/ok.js']);
    assert.deepEqual(result.report.unreadable, ['x/', 'x/bad.js']);
});

test('planDropImport: フォルダ → バラのファイルの順', () => {
    const result = plan({
        files: [file('a.js')],
        folders: [folder('z', { files: [{ name: 'q.js', file: file('q.js') }] })]
    });
    assert.deepEqual(result.steps.map((s) => s.label), ['z/', 'z/q.js', 'a.js']);
});

test('planDropImport: canManage が偽のとき', () => {
    const folders = [folder('z', { files: [{ name: 'q.js', file: file('q.js') }] })];
    const result = plan({ files: [file('a.js')], folders, canManage: false });
    assert.deepEqual(result.steps, []);
    assert.deepEqual(result.report.unavailable, ['z/q.js', 'a.js']);
    const shifted = plan({ files: [file('a.js')], folders, canManage: false, shiftKey: true });
    assert.deepEqual(shifted.steps.map((s) => [s.kind, s.label]), [['import', 'a.js']]);
    assert.deepEqual(shifted.report.unavailable, ['z/q.js']);
});

test('planDropImport: 名前の数え順と引数を書き換えない', () => {
    const files = [file('a 10.js'), file('a 2.js')];
    const folders = [folder('b'), folder('a')];
    const snapshot = JSON.stringify({ files, folders });
    const result = plan({ files, folders });
    assert.deepEqual(result.steps.filter((s) => s.kind === 'canvas').map((s) => s.label), ['a 2.js', 'a 10.js']);
    assert.deepEqual(result.steps.filter((s) => s.kind === 'folder').map((s) => s.label), ['a/', 'b/']);
    assert.equal(JSON.stringify({ files, folders }), snapshot);
});

test('hasLaterCanvasStep: 後に canvas があるか', () => {
    const steps = [
        { kind: 'folder' }, { kind: 'canvas' }, { kind: 'import' }, { kind: 'canvas' }
    ];
    assert.equal(hasLaterCanvasStep(steps, 1), true);
    assert.equal(hasLaterCanvasStep(steps, 3), false);
    assert.equal(hasLaterCanvasStep([{ kind: 'canvas' }, { kind: 'import' }], 0), false);
});

test('resolveConflictAnswer: 覚えが無いとき', () => {
    assert.deepEqual(resolveConflictAnswer(null, { answer: 'overwrite', applyToRest: false }),
        { action: 'overwrite', remembered: null });
    assert.deepEqual(resolveConflictAnswer(null, { answer: 'overwrite', applyToRest: true }),
        { action: 'overwrite', remembered: 'overwrite' });
    assert.deepEqual(resolveConflictAnswer(null, { answer: 'rename', applyToRest: true }),
        { action: 'rename', remembered: 'rename' });
    assert.deepEqual(resolveConflictAnswer(null, { answer: 'cancel', applyToRest: true }),
        { action: 'cancel', remembered: 'cancel' });
    assert.deepEqual(resolveConflictAnswer(null, { answer: 'bogus', applyToRest: true }),
        { action: 'cancel', remembered: null });
    assert.deepEqual(resolveConflictAnswer(null, null), { action: 'cancel', remembered: null });
});

test('resolveConflictAnswer: 覚えがあるとき', () => {
    assert.deepEqual(resolveConflictAnswer('rename', null),
        { action: 'renameWithSuggestion', remembered: 'rename' });
    assert.deepEqual(resolveConflictAnswer('overwrite', null),
        { action: 'overwrite', remembered: 'overwrite' });
    assert.deepEqual(resolveConflictAnswer('cancel', { answer: 'overwrite', applyToRest: true }),
        { action: 'cancel', remembered: 'cancel' });
});

test('createEmptyDropReport・isDropReportEmpty', () => {
    const report = createEmptyDropReport();
    assert.equal(isDropReportEmpty(report), true);
    assert.notEqual(createEmptyDropReport().unreadable, report.unreadable);
    for (const key of Object.keys(report)) {
        const r = createEmptyDropReport();
        r[key].push(key === 'partial' ? { label: 'a', skippedCount: 1 } : 'a');
        assert.equal(isDropReportEmpty(r), false, key);
    }
});
