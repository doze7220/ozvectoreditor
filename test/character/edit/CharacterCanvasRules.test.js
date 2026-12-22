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
    syncPartCanvasNames,
    resolveImportedPartLinks,
    linkMissingParts
} from '../../../js/character/edit/CharacterCanvasRules.js';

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

/** 名前の比べ方の元（頭の `+` を除き小文字にする）。 @param {string} name @returns {string} */
const key = (name) => String(name).replace(/^\+/, '').toLowerCase();

test('resolveImportedPartLinks: 前からあるキャンバス（大文字小文字・頭の+を問わず）・今の名前が入る', () => {
    const project = [{ id: 'a', name: 'Arm' }, { id: 'b', name: 'arm' }];
    const result = resolveImportedPartLinks({ canvasNames: ['+ARM', 'arm'], loadedCanvases: [], projectCanvases: project, toNameKey: key });
    assert.deepEqual(result, [{ id: 'a', name: 'Arm' }, { id: 'a', name: 'Arm' }]);
});

test('resolveImportedPartLinks: 一緒に読んだキャンバスを優先・後の物を優先・プロジェクトに無い識別子は使わない', () => {
    const project = [{ id: 'old', name: 'arm' }, { id: 'n1', name: 'arm (2)' }, { id: 'n2', name: 'arm (3)' }];
    const loaded = [{ fileCanvasName: 'arm', id: 'n1' }, { fileCanvasName: 'ARM', id: 'n2' }];
    assert.deepEqual(
        resolveImportedPartLinks({ canvasNames: ['arm'], loadedCanvases: loaded, projectCanvases: project, toNameKey: key }),
        [{ id: 'n2', name: 'arm (3)' }]
    );
    const missing = [{ fileCanvasName: 'arm', id: 'ghost' }];
    assert.deepEqual(
        resolveImportedPartLinks({ canvasNames: ['arm'], loadedCanvases: missing, projectCanvases: project, toNameKey: key }),
        [{ id: 'old', name: 'arm' }]
    );
});

test('resolveImportedPartLinks: リネームはファイルから求めた名前で引ける・見つからないは null・引数を書き換えない', () => {
    const project = [{ id: 'r', name: 'leg 2' }];
    const loaded = [{ fileCanvasName: 'leg', id: 'r' }];
    const names = ['leg', 'head'];
    const result = resolveImportedPartLinks({ canvasNames: names, loadedCanvases: loaded, projectCanvases: project, toNameKey: key });
    assert.deepEqual(result, [{ id: 'r', name: 'leg 2' }, null]);
    assert.deepEqual(names, ['leg', 'head']);
    assert.deepEqual(loaded, [{ fileCanvasName: 'leg', id: 'r' }]);
    assert.deepEqual(project, [{ id: 'r', name: 'leg 2' }]);
});

test('resolveImportedPartLinks: キャンセル（読み込んだ物が無い）は前からある物', () => {
    const project = [{ id: 'old', name: 'arm' }];
    assert.deepEqual(
        resolveImportedPartLinks({ canvasNames: ['arm'], loadedCanvases: [], projectCanvases: project, toNameKey: key }),
        [{ id: 'old', name: 'arm' }]
    );
    assert.deepEqual(resolveImportedPartLinks({ canvasNames: [], loadedCanvases: [], projectCanvases: [], toNameKey: key }), []);
});

test('linkMissingParts: 一覧にある物は変えず、1つも変わらなければ同じ配列', () => {
    const parts = [{ id: 'p1', canvasId: 'c1', canvasName: 'arm' }, { id: 'p2', canvasId: 'gone', canvasName: 'none' }];
    const project = [{ id: 'c1', name: 'arm' }];
    assert.equal(linkMissingParts({ parts, canvasIds: new Set(['c1']), projectCanvases: project, toNameKey: key }), parts);
    assert.equal(linkMissingParts({ parts: [], canvasIds: [], projectCanvases: project, toNameKey: key }).length, 0);
});

test('linkMissingParts: 無い物だけつなぐ（配列でも Set でも）・変わったパーツだけ新しく・引数を書き換えない', () => {
    const p1 = { id: 'p1', canvasId: 'c1', canvasName: 'ARM', x: 1 };
    const p2 = { id: 'p2', canvasId: 'gone', canvasName: 'ARM', x: 2 };
    const p3 = { id: 'p3', canvasId: 'gone2', canvasName: 'nothing', x: 3 };
    const parts = [p1, p2, p3];
    const project = [{ id: 'c1', name: 'Arm' }, { id: 'c9', name: 'arm' }];
    const result = linkMissingParts({ parts, canvasIds: ['c1', 'c9'], projectCanvases: project, toNameKey: key });
    assert.notEqual(result, parts);
    assert.equal(result[0], p1);
    assert.deepEqual(result[1], { id: 'p2', canvasId: 'c1', canvasName: 'Arm', x: 2 });
    assert.equal(result[2], p3);
    assert.equal(p2.canvasId, 'gone');
    assert.equal(parts.length, 3);
});
