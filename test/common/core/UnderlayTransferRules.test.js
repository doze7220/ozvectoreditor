/**
 * 責務: UnderlayTransferRules（落とした・貼り付けたデータから画像のファイルを選ぶ規則）のテスト。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
    hasDraggedFiles,
    collectTransferFiles,
    pickFirstImageFile,
    isImageFile
} from '../../../js/common/core/UnderlayTransferRules.js';

test('hasDraggedFiles: types に Files があるときだけ真', () => {
    assert.equal(hasDraggedFiles({ types: ['Files'] }), true);
    assert.equal(hasDraggedFiles({ types: { 0: 'Files', length: 1 } }), true);
    assert.equal(hasDraggedFiles({ types: ['text/plain'] }), false);
    assert.equal(hasDraggedFiles({}), false);
    assert.equal(hasDraggedFiles(null), false);
    assert.equal(hasDraggedFiles(undefined), false);
});

test('collectTransferFiles: files があればその分を新しい配列で返す', () => {
    const a = { type: 'image/png' };
    const b = { type: 'text/plain' };
    const files = [a, b];
    const result = collectTransferFiles({ files, items: [] });
    assert.deepEqual(result, [a, b]);
    assert.notEqual(result, files);
    result.pop();
    assert.equal(files.length, 2);
});

test('collectTransferFiles: files が空なら items のファイルだけ集める', () => {
    const file = { type: 'image/png' };
    const result = collectTransferFiles({
        files: [],
        items: [
            { kind: 'file', getAsFile: () => file },
            { kind: 'string', getAsFile: () => ({ type: 'text/plain' }) },
            { kind: 'file', getAsFile: () => null }
        ]
    });
    assert.deepEqual(result, [file]);
});

test('collectTransferFiles: files・items が無い・null なら空', () => {
    assert.deepEqual(collectTransferFiles({}), []);
    assert.deepEqual(collectTransferFiles({ files: null, items: null }), []);
    assert.deepEqual(collectTransferFiles(null), []);
    assert.deepEqual(collectTransferFiles(undefined), []);
});

test('pickFirstImageFile: 最初の画像のファイルを返す', () => {
    const png = { type: 'image/png' };
    assert.equal(pickFirstImageFile([{ type: 'text/plain' }, png, { type: 'image/jpeg' }]), png);
    assert.equal(pickFirstImageFile([{ type: 'text/plain' }]), null);
    assert.equal(pickFirstImageFile([{ type: '' }, { type: 5 }, null, png]), png);
    assert.equal(pickFirstImageFile([]), null);
});

test('pickFirstImageFile: 配列でなければ null', () => {
    assert.equal(pickFirstImageFile(null), null);
    assert.equal(pickFirstImageFile(undefined), null);
    assert.equal(pickFirstImageFile({ 0: { type: 'image/png' }, length: 1 }), null);
});

test('isImageFile: type が image/ で始まるときだけ真', () => {
    assert.equal(isImageFile({ type: 'image/png' }), true);
    assert.equal(isImageFile({ type: 'text/javascript' }), false);
    assert.equal(isImageFile({ type: '' }), false);
    assert.equal(isImageFile({}), false);
    assert.equal(isImageFile(null), false);
    assert.equal(isImageFile(undefined), false);
});
