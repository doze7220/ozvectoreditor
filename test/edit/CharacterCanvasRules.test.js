/**
 * 責務：CharacterCanvasRules（置くキャンバスの並び・使っているキャラクター・確認の文・名前の控え）の公開APIを検証する。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
    USAGE_NOTE_NAME_LIMIT,
    listNodeCanvases,
    listPlacementCanvases,
    listCharacterNamesUsingCanvases,
    buildCanvasUsageNote,
    syncPartCanvasNames
} from '../../js/edit/CharacterCanvasRules.js';

const P = 'project-1';
/** 一覧の全部の行（フォルダが上・名前順）。f1 は閉じているが行には全部ある。 */
const ROWS = [
    { id: 'f1', kind: 'folder', name: 'A', depth: 0, ancestorIds: [P], collapsed: true },
    { id: 'f2', kind: 'folder', name: 'B', depth: 1, ancestorIds: ['f1', P], collapsed: false },
    { id: 'c1', kind: 'canvas', name: 'c1', depth: 2, ancestorIds: ['f2', 'f1', P], collapsed: false },
    { id: 'c2', kind: 'canvas', name: 'c2', depth: 1, ancestorIds: ['f1', P], collapsed: false },
    { id: 'f3', kind: 'folder', name: 'Empty', depth: 0, ancestorIds: [P], collapsed: false },
    { id: 'c3', kind: 'canvas', name: 'c3', depth: 0, ancestorIds: [P], collapsed: false }
];

test('listNodeCanvases: キャンバスの行はその1つ', () => {
    assert.deepEqual(listNodeCanvases(ROWS, 'c3'), [{ id: 'c3', name: 'c3' }]);
});

test('listNodeCanvases: フォルダは入れ子の中も・閉じていても行の並びの順', () => {
    assert.deepEqual(listNodeCanvases(ROWS, 'f1'), [{ id: 'c1', name: 'c1' }, { id: 'c2', name: 'c2' }]);
    assert.deepEqual(listNodeCanvases(ROWS, 'f2'), [{ id: 'c1', name: 'c1' }]);
});

test('listNodeCanvases: キャンバスが無いフォルダ・無い識別子は空', () => {
    assert.deepEqual(listNodeCanvases(ROWS, 'f3'), []);
    assert.deepEqual(listNodeCanvases(ROWS, 'nothing'), []);
    assert.deepEqual(listNodeCanvases([], 'f1'), []);
});

test('listPlacementCanvases: 置く順は逆順（一覧で上の行ほど後に置かれ手前になる）・元の行は変えない', () => {
    assert.deepEqual(listPlacementCanvases(ROWS, 'f1').map((c) => c.id), ['c2', 'c1']);
    assert.equal(ROWS.length, 6);
    assert.deepEqual(listPlacementCanvases(ROWS, 'c3'), [{ id: 'c3', name: 'c3' }]);
    assert.deepEqual(listPlacementCanvases(ROWS, 'f3'), []);
});

const chars = [
    { id: 'k1', name: 'キャラ 10', document: { parts: [{ canvasId: 'c1' }] } },
    { id: 'k2', name: 'キャラ 2', document: { parts: [{ canvasId: 'c2' }, { canvasId: 'c2' }, { canvasId: 'c1' }] } },
    { id: 'k3', name: 'ほか', document: { parts: [{ canvasId: 'zzz' }] } },
    { id: 'k4', name: '空', document: { parts: [] } },
    { id: 'k5', name: '壊れ', document: {} }
];

test('listCharacterNamesUsingCanvases: 名前順（数字は数として）・同じキャンバスが何回あっても1回', () => {
    assert.deepEqual(listCharacterNamesUsingCanvases(chars, ['c1', 'c2']), ['キャラ 2', 'キャラ 10']);
});

test('listCharacterNamesUsingCanvases: 使っていない・対象が空は空', () => {
    assert.deepEqual(listCharacterNamesUsingCanvases(chars, ['none']), []);
    assert.deepEqual(listCharacterNamesUsingCanvases(chars, []), []);
    assert.deepEqual(listCharacterNamesUsingCanvases([], ['c1']), []);
});

test('buildCanvasUsageNote: 0件・1件・3件・4件・5件', () => {
    assert.equal(USAGE_NOTE_NAME_LIMIT, 3);
    assert.equal(buildCanvasUsageNote([]), '');
    assert.equal(buildCanvasUsageNote(['a']), 'キャラクター「a」で使っています。');
    assert.equal(buildCanvasUsageNote(['a', 'b', 'c']), 'キャラクター「a」「b」「c」で使っています。');
    assert.equal(buildCanvasUsageNote(['a', 'b', 'c', 'd']), 'キャラクター「a」「b」「c」ほか 1件で使っています。');
    assert.equal(buildCanvasUsageNote(['a', 'b', 'c', 'd', 'e']), 'キャラクター「a」「b」「c」ほか 2件で使っています。');
});

test('syncPartCanvasNames: 変わらなければ同じ配列', () => {
    const parts = [{ id: 'p1', canvasId: 'c1', canvasName: 'c1' }];
    assert.equal(syncPartCanvasNames(parts, [{ id: 'c1', name: 'c1' }]), parts);
    assert.equal(syncPartCanvasNames([], [{ id: 'c1', name: 'x' }]).length, 0);
});

test('syncPartCanvasNames: 変わったパーツだけ新しく・一覧に無いものは控えのまま・引数を書き換えない', () => {
    const p1 = { id: 'p1', canvasId: 'c1', canvasName: '古い', x: 1 };
    const p2 = { id: 'p2', canvasId: 'c2', canvasName: 'c2', x: 2 };
    const p3 = { id: 'p3', canvasId: 'gone', canvasName: '消えた', x: 3 };
    const parts = [p1, p2, p3];
    const result = syncPartCanvasNames(parts, [{ id: 'c1', name: '新しい' }, { id: 'c2', name: 'c2' }]);
    assert.notEqual(result, parts);
    assert.deepEqual(result[0], { id: 'p1', canvasId: 'c1', canvasName: '新しい', x: 1 });
    assert.notEqual(result[0], p1);
    assert.equal(result[1], p2);
    assert.equal(result[2], p3);
    assert.equal(p1.canvasName, '古い');
    assert.equal(parts.length, 3);
});
