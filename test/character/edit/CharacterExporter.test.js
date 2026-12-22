/**
 * 責務: CharacterExporter（キャラクターファイル・一式の zip・プロジェクトのzip用の組み立ての手順）を、偽の依存を通して検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CharacterExporter } from '../../../js/character/edit/CharacterExporter.js';

/**
 * パーツを作る。
 * @param {string} canvasId - 元のキャンバスの識別子
 * @param {Object} [extra] - 上書きする値
 * @returns {Object} パーツ
 */
function part(canvasId, extra = {}) {
    return { id: 'p-' + canvasId, canvasId, canvasName: 'old-' + canvasId, name: null, visible: true, ...extra };
}

/**
 * 偽の依存と記録を作る。
 * @param {Object} [options] - 指定
 * @param {Array<Object>} [options.records] - キャラクターの記録
 * @param {Array<{id: string, name: string}>} [options.canvases] - キャンバスの一覧
 * @param {Object} [options.results] - 識別子ごとの `readCanvasDocument` の結果
 * @returns {{exporter: CharacterExporter, log: string[], downloads: Array<Object>, textCalls: Array<Array<Object>>}} 検証用の材料（`textCalls` は `toCharacterModuleText` に渡った `characterAnchors`）
 */
function makeWorld({ records = [], canvases = [], results = {} } = {}) {
    const log = [];
    const downloads = [];
    const textCalls = [];
    const exporter = new CharacterExporter({
        characterLibrary: {
            listDocuments: () => records,
            listProjectDocuments: () => records
        },
        canvasLibrary: {
            getState: () => ({ canvases }),
            readCanvasDocument: async (id) => {
                log.push('read:' + id);
                return results[id] === undefined ? null : results[id];
            }
        },
        buildSpriteModule: (items) => {
            log.push('build:' + items.join(','));
            return { text: 'JS(' + items.join(',') + ')', bounds: items.length === 0 ? null : { minX: 0, minY: 0, maxX: items.length, maxY: 1 } };
        },
        toCharacterModuleText: ({ parts, characterAnchors }) => {
            textCalls.push(characterAnchors);
            return 'CHAR:' + parts.map((p) => String(p.spriteFileName)).join('|');
        },
        findCharacterAnchorParentPart: (parts, parentId) => {
            log.push('find:' + parentId);
            return parts.find((entry) => entry.id === parentId) || null;
        },
        toCharacterAnchorWorldPose: (parent, relative) => {
            log.push('pose');
            return { x: relative.x + (parent === null ? 0 : 100), y: relative.y, angle: relative.angle };
        },
        fileIO: {
            toSpriteModuleFileName: (name) => name.replace(/^[+#_\s]+/, '') + '.js',
            toCharacterModuleFileName: (name) => '+' + name + '.js',
            toZipFolderName: (name) => 'DATE_' + name,
            downloadCharacterModule: (text, name) => downloads.push({ kind: 'char', text, name }),
            downloadZip: (entries, name, modifiedAt) => downloads.push({ kind: 'zip', entries, name, modifiedAt })
        },
        toNameKey: (name) => name.replace(/^[+#_\s]+/, '').toLowerCase()
    });
    return { exporter, log, downloads, textCalls };
}

/**
 * 全部読めた `readCanvasDocument` の結果を作る。
 * @param {Array<string>} items - 図形の代わりの値
 * @returns {Object} 読み込み結果
 */
const ok = (items) => ({ ok: true, items, shapes: items.slice(), skipped: [] });

describe('CharacterExporter.exportCharacter', () => {
    const canvases = [{ id: 'a', name: 'arm' }, { id: 'b', name: 'body' }, { id: 'h', name: 'hidden' }];
    const record = {
        id: 'c1', name: 'hero',
        document: { parts: [part('a'), part('b'), part('h', { visible: false }), part('a')] }
    };

    it('表示するパーツのキャンバスを1回ずつ順に読み、キャラクターファイル1つをダウンロードする', async () => {
        const { exporter, log, downloads } = makeWorld({
            records: [record], canvases, results: { a: ok(['A1']), b: ok(['B1', 'B2']) }
        });
        const result = await exporter.exportCharacter({ characterId: 'c1', openCanvas: { id: null, items: [] } });
        assert.deepEqual(log, ['read:a', 'build:A1', 'read:b', 'build:B1,B2']);
        assert.equal(result.downloaded, true);
        assert.deepEqual(result.missingPartNames, []);
        assert.equal(result.exportedRecord, record);
        assert.deepEqual(downloads, [{ kind: 'char', text: 'CHAR:arm.js|body.js|null|arm.js', name: 'hero' }]);
    });

    it('開いているキャンバスは最初の await の前に組み立て、readCanvasDocument を使わない', async () => {
        const { exporter, log } = makeWorld({ records: [record], canvases, results: { b: ok(['B']) } });
        const promise = exporter.exportCharacter({ characterId: 'c1', openCanvas: { id: 'a', items: ['OPEN'] } });
        assert.equal(log[0], 'build:OPEN');
        await promise;
        assert.deepEqual(log, ['build:OPEN', 'read:b', 'build:B']);
    });

    it('絵を読めない表示するパーツは描かない印にして知らせる', async () => {
        const { exporter, downloads } = makeWorld({ records: [record], canvases, results: { a: ok(['A']) } });
        const result = await exporter.exportCharacter({ characterId: 'c1', openCanvas: { id: null, items: [] } });
        assert.equal(result.downloaded, true);
        assert.deepEqual(result.missingPartNames, ['body']);
        assert.equal(downloads[0].text, 'CHAR:arm.js|null|null|arm.js');
    });

    it('使うキャンバスに同じファイル名になる物が2つ以上あれば何も作らない', async () => {
        const dup = [{ id: 'a', name: 'arm' }, { id: 'b', name: '+arm' }];
        const rec = { id: 'c1', name: 'hero', document: { parts: [part('a'), part('b')] } };
        const { exporter, log, downloads } = makeWorld({ records: [rec], canvases: dup });
        const result = await exporter.exportCharacter({ characterId: 'c1', openCanvas: { id: null, items: [] } });
        assert.equal(result.downloaded, false);
        assert.deepEqual(result.blockedCanvasNames, ['arm', '+arm']);
        assert.deepEqual(log, []);
        assert.deepEqual(downloads, []);
    });

    it('記録が無ければ何もしない', async () => {
        const { exporter, downloads } = makeWorld({ records: [record], canvases });
        const result = await exporter.exportCharacter({ characterId: 'zzz', openCanvas: { id: null, items: [] } });
        assert.equal(result.downloaded, false);
        assert.equal(result.exportedRecord, null);
        assert.deepEqual(downloads, []);
    });

    it('記録の中身・一覧を書き換えない', async () => {
        const rec = JSON.parse(JSON.stringify(record));
        const { exporter } = makeWorld({ records: [rec], canvases, results: { a: ok(['A']), b: ok(['B']) } });
        await exporter.exportCharacter({ characterId: 'c1', openCanvas: { id: null, items: [] } });
        assert.deepEqual(rec, record);
    });
});

describe('CharacterExporter.exportCharacterSet', () => {
    const canvases = [{ id: 'a', name: 'arm' }, { id: 'b', name: 'body' }, { id: 'h', name: 'hidden' }, { id: 'u', name: 'unused' }];
    const record = {
        id: 'c1', name: 'hero',
        document: { parts: [part('a'), part('b'), part('h', { visible: false })] }
    };

    it('フォルダ・キャラクターファイル・使うキャンバス（隠したパーツの分も）の順に zip へ入れ、使わないキャンバスは入れない', async () => {
        const { exporter, downloads } = makeWorld({
            records: [record], canvases, results: { a: ok(['A']), b: ok(['B']), h: ok(['H']), u: ok(['U']) }
        });
        const result = await exporter.exportCharacterSet({ characterId: 'c1', openCanvas: { id: null, items: [] } });
        assert.equal(result.downloaded, true);
        assert.equal(downloads.length, 1);
        const zip = downloads[0];
        assert.equal(zip.kind, 'zip');
        assert.equal(zip.name, 'hero');
        assert.ok(zip.modifiedAt instanceof Date);
        assert.deepEqual(zip.entries, [
            { path: 'DATE_hero/', content: null },
            { path: 'DATE_hero/+hero.js', content: 'CHAR:arm.js|body.js|null' },
            { path: 'DATE_hero/arm.js', content: 'JS(A)' },
            { path: 'DATE_hero/body.js', content: 'JS(B)' },
            { path: 'DATE_hero/hidden.js', content: 'JS(H)' }
        ]);
        assert.deepEqual(result.incompleteCanvasNames, []);
        assert.deepEqual(result.exportedCanvasIds, ['a', 'b', 'h']);
    });

    it('読めなかった・一部だけ読めたキャンバスを知らせ、読めない物は入れず、全部入った物だけ exportedCanvasIds に入れる', async () => {
        const partial = { ok: true, items: ['P'], shapes: ['P'], skipped: [{}] };
        const { exporter, downloads } = makeWorld({
            records: [record], canvases, results: { a: partial, b: null, h: { ok: true, items: [], shapes: [], skipped: [] } }
        });
        const result = await exporter.exportCharacterSet({ characterId: 'c1', openCanvas: { id: null, items: [] } });
        assert.deepEqual(result.incompleteCanvasNames, ['arm', 'body']);
        assert.deepEqual(result.exportedCanvasIds, ['h']);
        assert.deepEqual(result.missingPartNames, ['body']);
        assert.deepEqual(downloads[0].entries.map((entry) => entry.path), ['DATE_hero/', 'DATE_hero/+hero.js', 'DATE_hero/arm.js', 'DATE_hero/hidden.js']);
    });

    it('開いているキャンバスは最初の await の前に組み立て、読まない。exportedCanvasIds に入る', async () => {
        const { exporter, log } = makeWorld({ records: [record], canvases, results: { b: ok(['B']), h: ok(['H']) } });
        const promise = exporter.exportCharacterSet({ characterId: 'c1', openCanvas: { id: 'h', items: ['OPEN'] } });
        assert.equal(log[0], 'build:OPEN');
        const result = await promise;
        assert.ok(!log.includes('read:h'));
        assert.deepEqual(result.exportedCanvasIds, ['b', 'h']);
        assert.deepEqual(result.incompleteCanvasNames, ['arm']);
    });

    it('隠したパーツのキャンバスに同じファイル名になる物があれば書き出さない', async () => {
        const dup = [{ id: 'a', name: 'arm' }, { id: 'h', name: '#arm' }];
        const rec = { id: 'c1', name: 'hero', document: { parts: [part('a'), part('h', { visible: false })] } };
        const { exporter, downloads } = makeWorld({ records: [rec], canvases: dup });
        const result = await exporter.exportCharacterSet({ characterId: 'c1', openCanvas: { id: null, items: [] } });
        assert.equal(result.downloaded, false);
        assert.deepEqual(result.blockedCanvasNames, ['arm', '#arm']);
        assert.deepEqual(downloads, []);
    });
});

describe('CharacterExporter.planProject / buildProjectFiles', () => {
    const canvases = [{ id: 'a', name: 'arm' }, { id: 'b', name: 'body' }, { id: 'x', name: '+arm' }];
    const records = [
        { id: 'c1', name: 'hero', document: { parts: [part('a'), part('b')] } },
        { id: 'c2', name: 'clash', document: { parts: [part('a'), part('x')] } },
        { id: 'c3', name: 'ghost', document: { parts: [part('a'), part('zz', { name: '幽霊' })] } }
    ];

    it('同じ名前のキャンバスがあるキャラクターを除き、読むキャンバスは重ならない', () => {
        const { exporter, log } = makeWorld({ records, canvases });
        const plan = exporter.planProject({ projectId: 'p', openCanvas: { id: 'b', items: ['OPEN'] } });
        assert.deepEqual(plan.included.map((r) => r.id), ['c1', 'c3']);
        assert.deepEqual(plan.blocked, [{ characterName: 'clash', canvasNames: ['arm', '+arm'] }]);
        assert.deepEqual(plan.canvasIds, ['a', 'b']);
        assert.deepEqual(log, ['build:OPEN']);
        assert.equal(plan.openSprite.id, 'b');
    });

    it('キャンバスは1つにつき1回だけ読み、絵が無いパーツを知らせる', async () => {
        const { exporter, log } = makeWorld({ records, canvases, results: { a: ok(['A']) } });
        const plan = exporter.planProject({ projectId: 'p', openCanvas: { id: 'b', items: ['OPEN'] } });
        const files = await exporter.buildProjectFiles(plan);
        assert.deepEqual(log, ['build:OPEN', 'read:a', 'build:A']);
        assert.deepEqual([...files.texts.keys()], ['c1', 'c3']);
        assert.equal(files.texts.get('c1'), 'CHAR:arm.js|body.js');
        assert.equal(files.texts.get('c3'), 'CHAR:arm.js|null');
        assert.deepEqual(files.missingParts, [{ characterName: 'ghost', partNames: ['幽霊'] }]);
    });
});

describe('CharacterExporter のアンカーの組み立て', () => {
    const canvases = [{ id: 'a', name: 'arm' }, { id: 'b', name: 'body' }];
    const withAnchors = {
        id: 'c1', name: 'hero',
        document: {
            parts: [part('a'), part('b')],
            anchors: [
                { id: 'anchor-1', name: 'gun', parentId: 'p-b', x: 5, y: 6, angle: 30 },
                { id: 'anchor-2', name: 'root', parentId: null, x: 1, y: 2, angle: 0 }
            ]
        }
    };
    const expected = [
        { name: 'gun', world: { x: 105, y: 6, angle: 30 }, parentPartIndex: 1, local: { x: 5, y: 6, angle: 30 } },
        { name: 'root', world: { x: 1, y: 2, angle: 0 }, parentPartIndex: null, local: { x: 1, y: 2, angle: 0 } }
    ];

    it('キャラクターだけ・一式・プロジェクトのzipの3つの道で、同じアンカーが渡る', async () => {
        const results = { a: ok(['A']), b: ok(['B']) };
        const one = makeWorld({ records: [withAnchors], canvases, results });
        await one.exporter.exportCharacter({ characterId: 'c1', openCanvas: { id: null, items: [] } });
        const set = makeWorld({ records: [withAnchors], canvases, results });
        await set.exporter.exportCharacterSet({ characterId: 'c1', openCanvas: { id: null, items: [] } });
        const project = makeWorld({ records: [withAnchors], canvases, results });
        await project.exporter.buildProjectFiles(project.exporter.planProject({ projectId: 'p', openCanvas: { id: null, items: [] } }));
        assert.deepEqual(one.textCalls, [expected]);
        assert.deepEqual(set.textCalls, [expected]);
        assert.deepEqual(project.textCalls, [expected]);
    });

    it('アンカーの無い記録では空の並びが渡り、注入の2つの関数は呼ばれない', async () => {
        const noAnchors = { id: 'c1', name: 'hero', document: { parts: [part('a')] } };
        const { exporter, log, textCalls } = makeWorld({ records: [noAnchors], canvases, results: { a: ok(['A']) } });
        await exporter.exportCharacter({ characterId: 'c1', openCanvas: { id: null, items: [] } });
        assert.deepEqual(textCalls, [[]]);
        assert.equal(log.some((line) => line === 'pose' || line.startsWith('find:')), false);
    });
});
