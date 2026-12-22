/**
 * 責務：CanvasNameRules（キャンバス・プロジェクト・フォルダの名前の規則）の公開APIを検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
    normalizeName,
    toNodeNameKey,
    findCanvasNameConflict,
    findFolderNameConflict,
    findProjectNameConflict,
    findMoveConflict,
    nextProjectName,
    nextUntitledCanvasName,
    nextFolderName,
    suggestNumberedName
} from '../../../js/common/edit/CanvasNameRules.js';
import { toCanvasNameKey } from '../../../js/common/io/DocumentFileIO.js';

/**
 * テスト用の構成：プロジェクトP1・P2、P1の下にフォルダF1（その下にF2）、P2の下にフォルダF3。
 * @returns {import('../../../js/common/edit/CanvasTreeRules.js').CanvasTree}
 */
function makeTree() {
    return {
        projects: [{ id: 'p1', name: 'Game A' }, { id: 'p2', name: 'Game B' }],
        folders: [
            { id: 'f1', name: 'Heroes', parentId: 'p1' },
            { id: 'f2', name: 'Boss', parentId: 'f1' },
            { id: 'f3', name: 'heroes', parentId: 'p2' }
        ],
        canvasParents: { c1: 'p1', c2: 'f1', c3: 'p2', c4: 'f2', c5: 'p2' }
    };
}

const CANVASES = [
    { id: 'c1', name: 'hero' },
    { id: 'c2', name: 'sword' },
    { id: 'c3', name: 'Hero' },
    { id: 'c4', name: 'a/b' },
    { id: 'c5', name: 'shield' }
];

describe('CanvasNameRules.normalizeName', () => {
    it('前後の空白を除く', () => {
        assert.equal(normalizeName('  hero  '), 'hero');
    });

    it('文字列でない・空白のみは空文字列', () => {
        assert.equal(normalizeName(null), '');
        assert.equal(normalizeName(undefined), '');
        assert.equal(normalizeName(12), '');
        assert.equal(normalizeName('   '), '');
    });

    it('100文字までは切り詰めない', () => {
        const name = 'a'.repeat(100);
        assert.equal(normalizeName(name), name);
    });

    it('100文字を超えれば先頭100文字に切り詰める', () => {
        assert.equal(normalizeName('a'.repeat(120)), 'a'.repeat(100));
    });

    it('切り詰めで末尾に残った空白も除く', () => {
        const name = `${'a'.repeat(99)} bbb`;
        assert.equal(normalizeName(name), 'a'.repeat(99));
    });

    it('サロゲートペアを分断しない', () => {
        const name = '😀'.repeat(101);
        const result = normalizeName(name);
        assert.equal(Array.from(result).length, 100);
        assert.equal(result, '😀'.repeat(100));
    });
});

describe('CanvasNameRules.toNodeNameKey', () => {
    it('正規化して大文字と小文字の違いを除く', () => {
        assert.equal(toNodeNameKey('  Hero '), 'hero');
        assert.equal(toNodeNameKey('HERO'), toNodeNameKey('hero'));
    });

    it('区切り文字は別物として扱う', () => {
        assert.notEqual(toNodeNameKey('a/b'), toNodeNameKey('a_b'));
    });
});

describe('CanvasNameRules.findCanvasNameConflict', () => {
    const tree = makeTree();

    it('同じプロジェクトの同じ名前（大文字小文字違い）にぶつかる', () => {
        const conflict = findCanvasNameConflict({
            tree, canvases: CANVASES, projectId: 'p1', name: 'HERO', toNameKey: toCanvasNameKey
        });
        assert.deepEqual(conflict, { id: 'c1', name: 'hero' });
    });

    it('書き出すファイル名が同じになる名前（a/b と a_b）にぶつかる', () => {
        const conflict = findCanvasNameConflict({
            tree, canvases: CANVASES, projectId: 'p1', name: 'a_b', toNameKey: toCanvasNameKey
        });
        assert.deepEqual(conflict, { id: 'c4', name: 'a/b' });
    });

    it('別のプロジェクトのキャンバスにはぶつからない', () => {
        const conflict = findCanvasNameConflict({
            tree, canvases: CANVASES, projectId: 'p2', name: 'sword', toNameKey: toCanvasNameKey
        });
        assert.equal(conflict, null);
    });

    it('excludeId の自分自身は除く', () => {
        const conflict = findCanvasNameConflict({
            tree, canvases: CANVASES, projectId: 'p1', name: 'Hero', excludeId: 'c1', toNameKey: toCanvasNameKey
        });
        assert.equal(conflict, null);
    });

    it('ぶつからなければ null', () => {
        const conflict = findCanvasNameConflict({
            tree, canvases: CANVASES, projectId: 'p1', name: 'new', toNameKey: toCanvasNameKey
        });
        assert.equal(conflict, null);
    });

    it('置き場所が無いキャンバスは一番目のプロジェクトにあるとみなして比べる', () => {
        const conflict = findCanvasNameConflict({
            tree, canvases: [...CANVASES, { id: 'c9', name: 'orphan' }],
            projectId: 'p1', name: 'ORPHAN', toNameKey: toCanvasNameKey
        });
        assert.deepEqual(conflict, { id: 'c9', name: 'orphan' });
    });

    it('引数を書き換えない', () => {
        const copy = JSON.stringify(CANVASES);
        findCanvasNameConflict({
            tree, canvases: CANVASES, projectId: 'p1', name: 'x', toNameKey: toCanvasNameKey
        });
        assert.equal(JSON.stringify(CANVASES), copy);
    });
});

describe('CanvasNameRules.findFolderNameConflict', () => {
    const tree = makeTree();

    it('同じ親のフォルダと大文字小文字を除いて比べる', () => {
        const conflict = findFolderNameConflict({ tree, parentId: 'p1', name: ' HEROES ' });
        assert.deepEqual(conflict, { id: 'f1', name: 'Heroes' });
    });

    it('別の親のフォルダにはぶつからない', () => {
        assert.equal(findFolderNameConflict({ tree, parentId: 'f1', name: 'heroes' }), null);
        assert.equal(findFolderNameConflict({ tree, parentId: 'p2', name: 'Boss' }), null);
    });

    it('excludeId の自分自身は除く', () => {
        assert.equal(findFolderNameConflict({ tree, parentId: 'p1', name: 'heroes', excludeId: 'f1' }), null);
    });
});

describe('CanvasNameRules.findProjectNameConflict', () => {
    const tree = makeTree();

    it('ほかのプロジェクトと大文字小文字を除いて比べる', () => {
        assert.deepEqual(findProjectNameConflict({ tree, name: 'game b' }), { id: 'p2', name: 'Game B' });
    });

    it('excludeId の自分自身は除く', () => {
        assert.equal(findProjectNameConflict({ tree, name: 'GAME A', excludeId: 'p1' }), null);
    });

    it('ぶつからなければ null', () => {
        assert.equal(findProjectNameConflict({ tree, name: 'Game C' }), null);
    });
});

describe('CanvasNameRules.findMoveConflict', () => {
    it('同じプロジェクトの中のキャンバスの移動はぶつからない', () => {
        const tree = makeTree();
        const conflict = findMoveConflict({
            tree, canvases: CANVASES, nodeId: 'c1', parentId: 'f1', toNameKey: toCanvasNameKey
        });
        assert.equal(conflict, null);
    });

    it('別のプロジェクトへのキャンバスの移動で同じ名前にぶつかる', () => {
        const tree = makeTree();
        const conflict = findMoveConflict({
            tree, canvases: CANVASES, nodeId: 'c1', parentId: 'p2', toNameKey: toCanvasNameKey
        });
        assert.deepEqual(conflict, { kind: 'canvas', name: 'hero' });
    });

    it('別のプロジェクトへのキャンバスの移動で名前が違えば移せる', () => {
        const tree = makeTree();
        const conflict = findMoveConflict({
            tree, canvases: CANVASES, nodeId: 'c2', parentId: 'f3', toNameKey: toCanvasNameKey
        });
        assert.equal(conflict, null);
    });

    it('別のプロジェクトへのフォルダの移動で中のキャンバスがぶつかる（入れ子の中も見る）', () => {
        const tree = makeTree();
        const canvases = [...CANVASES, { id: 'c6', name: 'A_B' }];
        const tree2 = {
            ...tree,
            folders: tree.folders.filter((folder) => folder.id !== 'f3'),
            canvasParents: { ...tree.canvasParents, c6: 'p2' }
        };
        const conflict = findMoveConflict({
            tree: tree2, canvases, nodeId: 'f1', parentId: 'p2', toNameKey: toCanvasNameKey
        });
        assert.deepEqual(conflict, { kind: 'canvas', name: 'a/b' });
    });

    it('フォルダを移し先の同名のフォルダの親へ移すと folder', () => {
        const tree = makeTree();
        const conflict = findMoveConflict({
            tree, canvases: CANVASES, nodeId: 'f1', parentId: 'p2', toNameKey: toCanvasNameKey
        });
        assert.deepEqual(conflict, { kind: 'folder', name: 'Heroes' });
    });

    it('フォルダを今の親へ移しても自分自身とはぶつからない', () => {
        const tree = makeTree();
        const conflict = findMoveConflict({
            tree, canvases: CANVASES, nodeId: 'f1', parentId: 'p1', toNameKey: toCanvasNameKey
        });
        assert.equal(conflict, null);
    });

    it('移す物どうしの重複は見ない', () => {
        const tree = {
            projects: [{ id: 'p1', name: 'A' }, { id: 'p2', name: 'B' }],
            folders: [{ id: 'f1', name: 'dir', parentId: 'p1' }],
            canvasParents: { x1: 'f1', x2: 'f1' }
        };
        const canvases = [{ id: 'x1', name: 'dup' }, { id: 'x2', name: 'DUP' }];
        const conflict = findMoveConflict({
            tree, canvases, nodeId: 'f1', parentId: 'p2', toNameKey: toCanvasNameKey
        });
        assert.equal(conflict, null);
    });

    it('プロジェクトは移せないので null', () => {
        const tree = makeTree();
        const conflict = findMoveConflict({
            tree, canvases: CANVASES, nodeId: 'p1', parentId: 'p2', toNameKey: toCanvasNameKey
        });
        assert.equal(conflict, null);
    });
});

describe('CanvasNameRules.nextProjectName / nextFolderName', () => {
    it('1が空いていれば「プロジェクト 1」', () => {
        assert.equal(nextProjectName(makeTree()), 'プロジェクト 1');
    });

    it('使われていれば最小の空き番号（大文字小文字・空白の違いもぶつかる）', () => {
        const tree = makeTree();
        tree.projects.push({ id: 'p3', name: 'プロジェクト 1' }, { id: 'p4', name: ' プロジェクト 3 ' });
        assert.equal(nextProjectName(tree), 'プロジェクト 2');
    });

    it('「フォルダ 1」が空いていれば1、同じ親のフォルダだけを見る', () => {
        const tree = makeTree();
        tree.folders.push({ id: 'f4', name: 'フォルダ 1', parentId: 'p1' });
        assert.equal(nextFolderName(tree, 'p1'), 'フォルダ 2');
        assert.equal(nextFolderName(tree, 'p2'), 'フォルダ 1');
        assert.equal(nextFolderName(tree, 'f1'), 'フォルダ 1');
    });

    it('フォルダ名の大文字小文字違いもぶつかる', () => {
        const tree = makeTree();
        tree.folders.push({ id: 'f4', name: 'フォルダ 1', parentId: 'p1' });
        tree.folders.push({ id: 'f5', name: 'フォルダ 2', parentId: 'p1' });
        assert.equal(nextFolderName(tree, 'p1'), 'フォルダ 3');
    });
});

describe('CanvasNameRules.suggestNumberedName', () => {
    it('「hero」→「hero 2」', () => {
        assert.equal(suggestNumberedName('hero', () => false), 'hero 2');
    });

    it('「hero 2」が使われていれば「hero 3」', () => {
        const taken = new Set(['hero 2']);
        assert.equal(suggestNumberedName('hero', (name) => taken.has(name)), 'hero 3');
    });

    it('元の名前は正規化する', () => {
        assert.equal(suggestNumberedName('  hero  ', () => false), 'hero 2');
    });

    it('足した結果が100文字を超えるときは元の名前を切り詰めて100文字に収める', () => {
        const result = suggestNumberedName('a'.repeat(100), () => false);
        assert.equal(Array.from(result).length, 100);
        assert.equal(result, `${'a'.repeat(98)} 2`);
    });

    it('切り詰めで末尾に空白が残るときはそれも除く', () => {
        const base = `${'a'.repeat(97)} bb`;
        const result = suggestNumberedName(base, () => false);
        assert.equal(result, `${'a'.repeat(97)} 2`);
    });

    it('サロゲートペアを分断しない', () => {
        const result = suggestNumberedName('😀'.repeat(100), () => false);
        assert.equal(result, `${'😀'.repeat(98)} 2`);
    });
});

describe('CanvasNameRules.nextUntitledCanvasName', () => {
    const tree = makeTree();
    const args = { tree, projectId: 'p1', toNameKey: toCanvasNameKey };

    it('キャンバスが無ければ「無題 1」', () => {
        assert.equal(nextUntitledCanvasName({ ...args, canvases: [] }), '無題 1');
    });

    it('別のプロジェクトの「無題 1」は数えない', () => {
        const canvases = [{ id: 'c3', name: '無題 1' }];
        assert.equal(nextUntitledCanvasName({ ...args, canvases }), '無題 1');
    });

    it('同じプロジェクトの「無題 1」「無題 2」があれば「無題 3」（フォルダの中も数える）', () => {
        const canvases = [{ id: 'c1', name: '無題 1' }, { id: 'c2', name: '無題 2' }];
        assert.equal(nextUntitledCanvasName({ ...args, canvases }), '無題 3');
    });

    it('欠けた番号は最小のものを使う', () => {
        const canvases = [{ id: 'c1', name: '無題 2' }];
        assert.equal(nextUntitledCanvasName({ ...args, canvases }), '無題 1');
    });

    it('書き出すファイル名が同じになる名前（大文字小文字・「/」と「_」）もぶつかる', () => {
        const canvases = [{ id: 'c1', name: '無題 1' }, { id: 'c2', name: '無題 2' }];
        const upper = (name) => name.toUpperCase();
        assert.equal(
            nextUntitledCanvasName({ ...args, canvases, toNameKey: (name) => upper(toCanvasNameKey(name)) }),
            '無題 3'
        );
        const slashed = [{ id: 'c1', name: '無題 1' }];
        assert.equal(nextUntitledCanvasName({ ...args, canvases: slashed }), '無題 2');
    });
});
