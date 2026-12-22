/**
 * 責務：CanvasZipRules（zip の中身の一覧と記録の読み込み結果の分類）の公開APIを検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { listCanvasZipEntries, listCharacterSetZipEntries, classifyStoredCanvas } from '../../../js/common/edit/CanvasZipRules.js';
import { buildCanvasTreeRows } from '../../../js/common/edit/CanvasTreeRules.js';
import { DocumentFileIO } from '../../../js/common/io/DocumentFileIO.js';

const fileIO = new DocumentFileIO();

/**
 * 構成とキャンバスから、すべてを開いた行を作る。
 * @param {Object} tree - 構成
 * @param {Array<{id: string, name: string}>} canvases - キャンバス
 * @param {string} projectId - 開いているプロジェクト
 * @returns {Array} 行
 */
function rowsOf(tree, canvases, projectId) {
    return buildCanvasTreeRows({ tree, canvases, collapsedIds: [], openCanvasId: null, projectId });
}

/**
 * 実物の `DocumentFileIO` の口を渡して一覧を作る。
 * @param {{kind: string, id: string, name: string}} container - 入れ物
 * @param {Array} rows - 行
 * @returns {Array} 一覧
 */
function list(container, rows) {
    return listCanvasZipEntries({
        container,
        rows,
        toFolderName: (name) => fileIO.toFolderName(name),
        toCanvasFileName: (name) => fileIO.toSpriteModuleFileName(name),
        toPathKey: (path) => fileIO.toZipPathKey(path)
    });
}

/**
 * 一覧のパスだけを取り出す。
 * @param {Array} entries - 一覧
 * @returns {string[]} パス
 */
function paths(entries) {
    return entries.map((entry) => entry.path);
}

/** プロジェクト p1 の直下に、キャンバスだけを置いた構成を作る。 */
function flatProject(names) {
    const canvases = names.map((name, index) => ({ id: 'c' + index, name }));
    const tree = { projects: [{ id: 'p1', name: 'P' }], folders: [], canvasParents: {} };
    for (const canvas of canvases) tree.canvasParents[canvas.id] = 'p1';
    return { tree, canvases };
}

describe('CanvasZipRules.listCanvasZipEntries', () => {
    const tree = {
        projects: [{ id: 'p1', name: 'A' }, { id: 'p2', name: 'B' }],
        folders: [
            { id: 'f1', name: '背景', parentId: 'p1' },
            { id: 'f2', name: '英雄', parentId: 'p1' },
            { id: 'f3', name: '武器', parentId: 'f2' },
            { id: 'f4', name: '空', parentId: 'p1' },
            { id: 'f5', name: 'x', parentId: 'p2' }
        ],
        canvasParents: { c1: 'p1', c2: 'f1', c3: 'f3', c4: 'f2', c5: 'p2', c6: 'f5' }
    };
    const canvases = [
        { id: 'c1', name: 'ship' },
        { id: 'c2', name: 'sky' },
        { id: 'c3', name: 'sword' },
        { id: 'c4', name: 'hero' },
        { id: 'c5', name: 'other' },
        { id: 'c6', name: 'inner' },
        { id: 'c7', name: 'orphan' }
    ];

    it('プロジェクトは包まず、直下のフォルダ・キャンバスが一番上になる（並びは各段でフォルダが先）', () => {
        const rows = rowsOf(tree, canvases, 'p1');
        const entries = list({ kind: 'project', id: 'p1', name: 'バトリティア' }, rows);
        assert.deepEqual(paths(entries), [
            '英雄/', '英雄/武器/', '英雄/武器/sword.js', '英雄/hero.js',
            '空/',
            '背景/', '背景/sky.js',
            'orphan.js', 'ship.js'
        ]);
    });

    it('置き場所の無いキャンバスは一番目のプロジェクトへみなされて入り、ほかのプロジェクトの行は入らない', () => {
        const rows = rowsOf(tree, canvases, 'p1');
        const entries = list({ kind: 'project', id: 'p1', name: 'バトリティア' }, rows);
        assert.ok(paths(entries).includes('orphan.js'));
        assert.ok(!paths(entries).some((path) => path.includes('other') || path.includes('inner')));
    });

    it('フォルダの zip はフォルダ名のフォルダ1つで包み、入れ物の外の行は入らない', () => {
        const rows = rowsOf(tree, canvases, 'p1');
        const entries = list({ kind: 'folder', id: 'f2', name: '英雄' }, rows);
        assert.deepEqual(paths(entries), ['英雄/', '英雄/武器/', '英雄/武器/sword.js', '英雄/hero.js']);
    });

    it('入れ子のフォルダの zip は、その入れ物の中だけを包みの下に置く', () => {
        const rows = rowsOf(tree, canvases, 'p1');
        const entries = list({ kind: 'folder', id: 'f3', name: '武器' }, rows);
        assert.deepEqual(paths(entries), ['武器/', '武器/sword.js']);
    });

    it('種類・識別子・元のキャンバス名を持つ（フォルダの項目は kind と path だけ）', () => {
        const rows = rowsOf(tree, canvases, 'p1');
        const entries = list({ kind: 'folder', id: 'f3', name: '武器' }, rows);
        assert.deepEqual(entries, [
            { kind: 'folder', path: '武器/' },
            { kind: 'canvas', id: 'c3', name: 'sword', path: '武器/sword.js' }
        ]);
    });

    it('空のフォルダも項目になる', () => {
        const rows = rowsOf(tree, canvases, 'p1');
        const entries = list({ kind: 'project', id: 'p1', name: 'バトリティア' }, rows);
        assert.ok(entries.some((entry) => entry.kind === 'folder' && entry.path === '空/'));
    });

    it('中身が無いプロジェクトは項目0個、中身が無いフォルダの zip は包みだけ', () => {
        const empty = { projects: [{ id: 'p1', name: 'P' }], folders: [{ id: 'f1', name: 'A', parentId: 'p1' }], canvasParents: {} };
        const rows = rowsOf(empty, [], 'p1');
        assert.deepEqual(list({ kind: 'project', id: 'p2', name: 'none' }, []), []);
        assert.deepEqual(paths(list({ kind: 'folder', id: 'f1', name: 'A' }, rows)), ['A/']);
    });

    it('名前の変え方（使えない文字・空の名前）を当てる', () => {
        const { tree: t, canvases: c } = flatProject(['a:b', '???']);
        const entries = list({ kind: 'project', id: 'p1', name: 'P' }, rowsOf(t, c, 'p1'));
        assert.deepEqual(paths(entries), [fileIO.toSpriteModuleFileName('???'), fileIO.toSpriteModuleFileName('a:b')].sort((a, b) => paths(entries).indexOf(a) - paths(entries).indexOf(b)));
        assert.ok(paths(entries).every((path) => !/[:?]/.test(path)));
        assert.ok(paths(entries).includes('無題.js'));
    });

    it('日本語の名前はそのまま使う', () => {
        const { tree: t, canvases: c } = flatProject(['宇宙船']);
        const entries = list({ kind: 'project', id: 'p1', name: 'P' }, rowsOf(t, c, 'p1'));
        assert.deepEqual(paths(entries), ['宇宙船.js']);
    });

    it('同じパスのキャンバスは ` (2)`・` (3)` を付ける', () => {
        const { tree: t, canvases: c } = flatProject(['ship', 'Ship', 'SHIP']);
        const entries = list({ kind: 'project', id: 'p1', name: 'P' }, rowsOf(t, c, 'p1'));
        const sorted = paths(entries).slice().sort();
        assert.equal(entries.length, 3);
        assert.equal(new Set(paths(entries).map((path) => path.toLowerCase())).size, 3);
        assert.ok(sorted.some((path) => /\(2\)\.js$/.test(path)));
        assert.ok(sorted.some((path) => /\(3\)\.js$/.test(path)));
    });

    it('同じパスの2つ目には ` (2)`、元の名前は name に残る', () => {
        const { tree: t, canvases: c } = flatProject(['ship', 'Ship']);
        const entries = list({ kind: 'project', id: 'p1', name: 'P' }, rowsOf(t, c, 'p1'));
        const second = entries[1];
        assert.match(second.path, /^(ship|Ship) \(2\)\.js$/);
        assert.equal(second.name, second.path.startsWith('Ship') ? 'Ship' : 'ship');
    });

    it('既にある `ship (2)` とぶつかったら次の番号になる', () => {
        const { tree: t, canvases: c } = flatProject(['ship', 'ship (2)', 'SHIP']);
        const entries = list({ kind: 'project', id: 'p1', name: 'P' }, rowsOf(t, c, 'p1'));
        const lower = paths(entries).map((path) => path.toLowerCase());
        assert.equal(new Set(lower).size, 3);
        // 並びは ship → SHIP → ship (2)。SHIP が `(2)` を使うので、名前が `ship (2)` のキャンバスは `ship (2) (2).js` になる
        assert.deepEqual(paths(entries), ['ship.js', 'SHIP (2).js', 'ship (2) (2).js']);
    });

    it('同じパスのフォルダは合わせて項目を1つにし、中身のぶつかりに番号を付ける', () => {
        const merged = {
            projects: [{ id: 'p1', name: 'P' }],
            folders: [
                { id: 'f1', name: 'bg', parentId: 'p1' },
                { id: 'f2', name: 'BG', parentId: 'p1' }
            ],
            canvasParents: { c1: 'f1', c2: 'f2', c3: 'f2' }
        };
        const cs = [{ id: 'c1', name: 'a' }, { id: 'c2', name: 'A' }, { id: 'c3', name: 'b' }];
        const entries = list({ kind: 'project', id: 'p1', name: 'P' }, rowsOf(merged, cs, 'p1'));
        const folders = entries.filter((entry) => entry.kind === 'folder');
        assert.equal(folders.length, 1);
        const files = entries.filter((entry) => entry.kind === 'canvas').map((entry) => entry.path);
        assert.equal(files.length, 3);
        assert.ok(files.every((path) => path.startsWith(folders[0].path)));
        assert.equal(new Set(files.map((path) => path.toLowerCase())).size, 3);
    });

    it('フォルダとファイルのパスがぶつかったら番号を付ける', () => {
        const clash = {
            projects: [{ id: 'p1', name: 'P' }],
            folders: [{ id: 'f1', name: 'a.js', parentId: 'p1' }],
            canvasParents: { c1: 'p1' }
        };
        const entries = list({ kind: 'project', id: 'p1', name: 'P' }, rowsOf(clash, [{ id: 'c1', name: 'a' }], 'p1'));
        assert.deepEqual(paths(entries), ['a.js/', 'a (2).js']);
    });

    it('ファイル名に `.` が無いときは末尾に番号を付ける', () => {
        const entries = listCanvasZipEntries({
            container: { kind: 'project', id: 'p1', name: 'P' },
            rows: [
                { id: 'c1', kind: 'canvas', name: 'x', ancestorIds: ['p1'] },
                { id: 'c2', kind: 'canvas', name: 'X', ancestorIds: ['p1'] }
            ],
            toFolderName: (name) => name,
            toCanvasFileName: (name) => name,
            toPathKey: (path) => path.toLowerCase()
        });
        assert.deepEqual(paths(entries), ['x', 'X (2)']);
    });

    it('同じ名前のフォルダに合わせた先でも、親が違えば別のフォルダになる', () => {
        const nested = {
            projects: [{ id: 'p1', name: 'P' }],
            folders: [
                { id: 'f1', name: 'a', parentId: 'p1' },
                { id: 'f2', name: 'a', parentId: 'f1' }
            ],
            canvasParents: {}
        };
        const entries = list({ kind: 'project', id: 'p1', name: 'P' }, rowsOf(nested, [], 'p1'));
        assert.deepEqual(paths(entries), ['a/', 'a/a/']);
    });

    it('引数を書き換えない', () => {
        const rows = rowsOf(tree, canvases, 'p1');
        const before = JSON.stringify(rows);
        list({ kind: 'project', id: 'p1', name: 'バトリティア' }, rows);
        assert.equal(JSON.stringify(rows), before);
    });
});

describe('CanvasZipRules.listCanvasZipEntries のキャラクターの項目', () => {
    /**
     * キャラクターを渡して一覧を作る。
     * @param {{kind: string, id: string, name: string}} container - 入れ物
     * @param {Array} rows - 行
     * @param {Array<{id: string, name: string}>} [characters] - キャラクター
     * @returns {Array} 一覧
     */
    function listWith(container, rows, characters) {
        return listCanvasZipEntries({
            container,
            rows,
            toFolderName: (name) => fileIO.toFolderName(name),
            toCanvasFileName: (name) => fileIO.toSpriteModuleFileName(name),
            toPathKey: (path) => fileIO.toZipPathKey(path),
            characters,
            toCharacterFileName: (name) => fileIO.toCharacterModuleFileName(name)
        });
    }

    it('プロジェクトの一番上へ、キャンバスの後ろに並びのまま出す', () => {
        const { tree, canvases } = flatProject(['ship']);
        const rows = rowsOf(tree, canvases, 'p1');
        const entries = listWith({ kind: 'project', id: 'p1', name: 'P' }, rows, [{ id: 'h2', name: 'zed' }, { id: 'h1', name: 'hero' }]);
        assert.deepEqual(entries, [
            { kind: 'canvas', id: 'c0', name: 'ship', path: 'ship.js' },
            { kind: 'character', id: 'h2', name: 'zed', path: '+zed.js' },
            { kind: 'character', id: 'h1', name: 'hero', path: '+hero.js' }
        ]);
    });

    it('キャンバスと同じパス・キャラクター同士の同じパスには、キャンバスと同じ番号の付け方をする', () => {
        const { tree, canvases } = flatProject(['+hero']);
        const rows = rowsOf(tree, canvases, 'p1');
        const entries = listWith({ kind: 'project', id: 'p1', name: 'P' }, rows, [{ id: 'h1', name: 'a' }, { id: 'h2', name: 'A' }]);
        const characterPaths = entries.filter((entry) => entry.kind === 'character').map((entry) => entry.path);
        assert.equal(new Set(characterPaths.map((path) => path.toLowerCase())).size, 2);
        assert.ok(characterPaths.some((path) => /\(2\)\.js$/.test(path)));
    });

    it('フォルダの zip では包みの下に入る', () => {
        const { tree, canvases } = flatProject([]);
        const entries = listWith({ kind: 'folder', id: 'f9', name: 'F' }, rowsOf(tree, canvases, 'p1'), [{ id: 'h1', name: 'hero' }]);
        assert.deepEqual(paths(entries), ['F/', 'F/+hero.js']);
    });

    it('characters が無い・空のときは今と同じ並び', () => {
        const { tree, canvases } = flatProject(['b', 'a']);
        const rows = rowsOf(tree, canvases, 'p1');
        const container = { kind: 'project', id: 'p1', name: 'P' };
        const base = list(container, rows);
        assert.deepEqual(listWith(container, rows, undefined), base);
        assert.deepEqual(listWith(container, rows, []), base);
    });

    it('characters を書き換えない', () => {
        const { tree, canvases } = flatProject(['ship']);
        const characters = [{ id: 'h1', name: 'hero' }];
        const before = JSON.stringify(characters);
        listWith({ kind: 'project', id: 'p1', name: 'P' }, rowsOf(tree, canvases, 'p1'), characters);
        assert.equal(JSON.stringify(characters), before);
    });
});

describe('CanvasZipRules.listCharacterSetZipEntries', () => {
    const args = {
        character: { id: 'h1', name: 'hero' },
        canvases: [{ id: 'c2', name: 'sword' }, { id: 'c1', name: '+body' }],
        toWrapFolderName: (name) => name + '_20260101',
        toCharacterFileName: (name) => fileIO.toCharacterModuleFileName(name),
        toCanvasFileName: (name) => fileIO.toSpriteModuleFileName(name)
    };

    it('包みのフォルダ・キャラクターファイル・キャンバスの順で出す', () => {
        assert.deepEqual(listCharacterSetZipEntries(args), [
            { kind: 'folder', path: 'hero_20260101/' },
            { kind: 'character', id: 'h1', name: 'hero', path: 'hero_20260101/+hero.js' },
            { kind: 'canvas', id: 'c2', name: 'sword', path: 'hero_20260101/sword.js' },
            { kind: 'canvas', id: 'c1', name: '+body', path: 'hero_20260101/body.js' }
        ]);
    });

    it('キャンバスが無くても包みとキャラクターファイルは出す', () => {
        assert.deepEqual(paths(listCharacterSetZipEntries({ ...args, canvases: [] })), ['hero_20260101/', 'hero_20260101/+hero.js']);
    });

    it('引数を書き換えない', () => {
        const snapshot = JSON.stringify({ character: args.character, canvases: args.canvases });
        listCharacterSetZipEntries(args);
        assert.equal(JSON.stringify({ character: args.character, canvases: args.canvases }), snapshot);
    });
});

describe('CanvasZipRules.classifyStoredCanvas', () => {
    it('null・ok が偽は unreadable', () => {
        assert.equal(classifyStoredCanvas(null), 'unreadable');
        assert.equal(classifyStoredCanvas({ ok: false }), 'unreadable');
        assert.equal(classifyStoredCanvas({ ok: false, shapes: [1], skipped: [] }), 'unreadable');
    });

    it('図形がすべて読めないときは unreadable', () => {
        assert.equal(classifyStoredCanvas({ ok: true, shapes: [], skipped: [{}] }), 'unreadable');
    });

    it('図形も読めなかった図形も0件なら empty', () => {
        assert.equal(classifyStoredCanvas({ ok: true, shapes: [], skipped: [] }), 'empty');
    });

    it('一部だけ読めたときは partial', () => {
        assert.equal(classifyStoredCanvas({ ok: true, shapes: [{}], skipped: [{}] }), 'partial');
    });

    it('すべて読めたときは all', () => {
        assert.equal(classifyStoredCanvas({ ok: true, shapes: [{}, {}], skipped: [] }), 'all');
    });
});
