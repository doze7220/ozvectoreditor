/**
 * 責務: SoundListRules（音の一覧の規則）のテスト。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
    findSoundByName,
    listProjectSounds,
    resolveSelectionAfterImport,
    resolveSelectionAfterProjectChange,
    resolveSoundAfterDelete,
    resolveSoundByArrow,
    resolveSoundProjectId,
    toSoundNameKey
} from '../../../js/sound/edit/SoundListRules.js';

const PROJECTS = [{ id: 'p1', name: 'A' }, { id: 'p2', name: 'B' }];

/**
 * 偽物の音の要約を作る。
 * @param {string} id - 識別子
 * @param {string} name - 名前
 * @param {string} [projectId='p1'] - プロジェクト
 * @returns {Object}
 */
function sound(id, name, projectId = 'p1') {
    return { id, projectId, name, kind: 'wav', revision: 1 };
}

test('resolveSoundProjectId: 無いプロジェクトの物は一番目とみなし、記録は書き直さない', () => {
    assert.equal(resolveSoundProjectId(sound('a', 'a.wav', 'p2'), PROJECTS), 'p2');
    const orphan = sound('a', 'a.wav', 'gone');
    assert.equal(resolveSoundProjectId(orphan, PROJECTS), 'p1');
    assert.equal(orphan.projectId, 'gone');
    assert.equal(resolveSoundProjectId(orphan, []), null);
});

test('listProjectSounds: みなしを含めて名前順（数字は数として）で返し、引数を書き換えない', () => {
    const sounds = [sound('a', 'se10.wav'), sound('b', 'se2.wav', 'gone'), sound('c', 'Bgm.mp3'), sound('d', 'x.wav', 'p2')];
    const before = sounds.map((item) => item.id);
    assert.deepEqual(listProjectSounds(sounds, PROJECTS, 'p1').map((item) => item.id), ['c', 'b', 'a']);
    assert.deepEqual(listProjectSounds(sounds, PROJECTS, 'p2').map((item) => item.id), ['d']);
    assert.deepEqual(listProjectSounds(sounds, PROJECTS, null), []);
    assert.deepEqual(sounds.map((item) => item.id), before);
});

test('toSoundNameKey・findSoundByName: 大文字と小文字は同じ名前、先頭の記号の違いは別の名前', () => {
    assert.equal(toSoundNameKey('Shot.WAV'), toSoundNameKey('shot.wav'));
    for (const name of ['_se.wav', '#se.wav', '+se.wav', 'se.mp3']) {
        assert.notEqual(toSoundNameKey(name), toSoundNameKey('se.wav'), name);
    }
    const sounds = [sound('a', '_se.wav'), sound('b', 'SE.wav')];
    assert.equal(findSoundByName(sounds, 'se.WAV').id, 'b');
    assert.equal(findSoundByName(sounds, 'other.wav'), null);
});

test('resolveSoundAfterDelete: 次、無ければ前、無ければ null', () => {
    assert.equal(resolveSoundAfterDelete(['a', 'b', 'c'], 'b'), 'c');
    assert.equal(resolveSoundAfterDelete(['a', 'b', 'c'], 'c'), 'b');
    assert.equal(resolveSoundAfterDelete(['a'], 'a'), null);
    assert.equal(resolveSoundAfterDelete(['a', 'b'], 'x'), null);
    assert.equal(resolveSoundAfterDelete([], 'a'), null);
});

test('resolveSoundByArrow: 端で止まり、選んでいなければ下は先頭・上は末尾', () => {
    const ids = ['a', 'b', 'c'];
    assert.equal(resolveSoundByArrow(ids, 'b', 1), 'c');
    assert.equal(resolveSoundByArrow(ids, 'b', -1), 'a');
    assert.equal(resolveSoundByArrow(ids, 'c', 1), 'c');
    assert.equal(resolveSoundByArrow(ids, 'a', -1), 'a');
    assert.equal(resolveSoundByArrow(ids, null, 1), 'a');
    assert.equal(resolveSoundByArrow(ids, null, -1), 'c');
    assert.equal(resolveSoundByArrow(ids, 'x', 1), 'a');
    assert.equal(resolveSoundByArrow(['a'], 'a', 1), 'a');
    assert.equal(resolveSoundByArrow([], null, 1), null);
    assert.equal(resolveSoundByArrow([], 'a', -1), null);
});

test('resolveSelectionAfterImport: 選択は残り、無ければ読み込んだ中の名前順で最初', () => {
    const ids = ['a', 'b', 'c'];
    assert.equal(resolveSelectionAfterImport({ ids, selectedId: 'c', importedIds: ['a'] }), 'c');
    assert.equal(resolveSelectionAfterImport({ ids, selectedId: null, importedIds: ['c', 'b'] }), 'b');
    assert.equal(resolveSelectionAfterImport({ ids, selectedId: 'x', importedIds: ['c'] }), 'c');
    assert.equal(resolveSelectionAfterImport({ ids, selectedId: null, importedIds: [] }), null);
    assert.equal(resolveSelectionAfterImport({ ids: [], selectedId: null, importedIds: [] }), null);
});

test('resolveSelectionAfterProjectChange: プロジェクトが変われば外れる', () => {
    assert.equal(resolveSelectionAfterProjectChange('p1', 'p1', 'a'), 'a');
    assert.equal(resolveSelectionAfterProjectChange('p1', 'p2', 'a'), null);
    assert.equal(resolveSelectionAfterProjectChange(null, 'p1', null), null);
});
