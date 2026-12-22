/**
 * 責務：CharacterImporter が、キャラクターファイルのアンカーを往復で同じ名前・親・相対の値・並びに戻し、親の番号のずれ・壊れた値・捨てる名前・上書き・識別子を決まりどおりに扱うことを、
 * 実物の書き出し・読み取り・規則・識別子の発行の口と偽の一覧で検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CharacterImporter } from '../../../js/character/edit/CharacterImporter.js';
import { CharacterAnchorEditor } from '../../../js/character/edit/CharacterAnchorEditor.js';
import { assembleCharacterModuleParts, assembleModuleCharacterAnchors } from '../../../js/character/edit/CharacterExportRules.js';
import { findCharacterAnchorParentPart, toCharacterAnchorWorldPose } from '../../../js/character/core/CharacterAnchorRules.js';
import { CharacterModuleExporter } from '../../../js/character/io/CharacterModuleExporter.js';
import { FileContentReader } from '../../../js/common/io/FileContentReader.js';
import * as serializer from '../../../js/character/io/CharacterSerializer.js';
import { DocumentFileIO, toCanvasNameKey } from '../../../js/common/io/DocumentFileIO.js';

/** キャラクターファイルの読み取り1件（`main.js`が渡すものと同じ形）。 */
const FILE_KINDS = [{ kind: 'character', label: 'キャラクターファイル', readText: (text) => CharacterModuleExporter.readModuleText(text) }];

const CANVASES = [{ id: 'cv-1', name: '腕' }, { id: 'cv-2', name: 'Leg' }];
const SPRITES = new Map([
    ['cv-1', { bounds: { minX: 0, minY: 0, maxX: 10, maxY: 20 } }],
    ['cv-2', { bounds: { minX: -5, minY: -5, maxX: 5, maxY: 5 } }]
]);

/**
 * 書き出し用のパーツを作る。
 * @param {object} base - `createPart` に渡す値
 * @param {object} [extra] - 上書きする値
 * @returns {object}
 */
function makePart(base, extra = {}) {
    return { ...serializer.createPart({ x: 0, y: 0, ...base }), ...extra };
}

const PARTS = [
    makePart({ id: 'p1', canvasId: 'cv-1', canvasName: '腕', x: 10, y: 20 }, { rotation: 30 }),
    makePart({ id: 'p2', canvasId: 'cv-2', canvasName: 'Leg' }, { visible: false }),
    makePart({ id: 'p3', canvasId: 'zzz', canvasName: 'Ghost', x: 7, y: 8 })
];

/**
 * アンカーを作る。
 * @param {string} id - 識別子
 * @param {string} name - 名前
 * @param {string|null} parentId - 親のパーツの識別子
 * @param {number} x - 相対のx
 * @param {number} y - 相対のy
 * @param {number} angle - 相対の角度
 * @returns {object}
 */
function makeAnchor(id, name, parentId, x, y, angle) {
    return serializer.createCharacterAnchor({ id, name, parentId, x, y, angle });
}

const ANCHORS = [
    makeAnchor('a1', 'root', null, 5, 6, 30),
    makeAnchor('a2', 'on_arm', 'p1', 1.5, -2, 15),
    makeAnchor('a3', 'on_hidden', 'p2', 3, 4, -45),
    makeAnchor('a4', 'on_ghost', 'p3', 0.25, 0.5, 90)
];

/**
 * 書き出す（実物の組み立て）。
 * @param {object[]} parts - パーツ
 * @param {object[]} characterAnchors - アンカー
 * @returns {string}
 */
function exportText(parts, characterAnchors) {
    const { moduleParts } = assembleCharacterModuleParts({ parts, canvases: CANVASES, sprites: SPRITES, toSpriteFileName: (name) => `${name}.js` });
    return CharacterModuleExporter.toModuleText({
        parts: moduleParts,
        characterAnchors: assembleModuleCharacterAnchors({ parts, characterAnchors, findCharacterAnchorParentPart, toCharacterAnchorWorldPose })
    });
}

/**
 * 読み込み用の依存でテスト対象を作る。
 * @param {object} [options] - `existing`（前からある名前 → 識別子）
 * @returns {{importer: CharacterImporter, saved: object[]}}
 */
function setup(options = {}) {
    const saved = [];
    let seq = 0;
    const existing = options.existing ?? {};
    const importer = new CharacterImporter({
        characterLibrary: {
            getState: () => ({ canManage: true, loading: false, busy: false, openCharacterId: null }),
            checkNewCharacterName: (raw) => ({ name: raw, conflict: existing[raw] ? { id: existing[raw], name: raw } : null, projectName: 'P', suggestion: null }),
            createCharacterFromFile: async (name, document) => { saved.push({ name, document }); return 'c-1'; },
            overwriteCharacterFromFile: async (id, document) => { saved.push({ id, document }); return true; },
            openCharacter: async () => true,
            listDocuments: () => []
        },
        canvasLink: { listProjectCanvases: () => CANVASES },
        partEditor: { createPartIdIssuer: () => () => `gen-${++seq}`, syncCanvasNames: () => {}, handleDocumentReplaced: () => {} },
        characterAnchorEditor: new CharacterAnchorEditor({}),
        marks: { markExported: () => {} },
        fileIO: new DocumentFileIO(),
        toNameKey: toCanvasNameKey,
        readFilePart: serializer.readFilePart,
        readFileCharacterAnchor: serializer.readFileCharacterAnchor,
        createEmptyDocument: serializer.createEmptyDocument,
        switchToCharacter: () => {}
    });
    return { importer, saved };
}

/**
 * テキストを読んで読み込む。
 * @param {string} text - キャラクターファイルのテキスト
 * @param {object} [options] - `setup` の引数
 * @returns {Promise<{outcome: object, document: object}>}
 */
async function importText(text, options = {}) {
    const { kind, result } = FileContentReader.readFileText(text, FILE_KINDS);
    assert.equal(kind, 'character');
    assert.equal(result.status, 'ok');
    const { importer, saved } = setup(options);
    const outcome = await importer.importCharacter({ fileName: '+hero.js', read: result, resolveConflict: async () => ({ action: 'overwrite' }) });
    assert.equal(outcome.status, 'imported');
    return { outcome, document: saved[0].document };
}

/**
 * 書き出したテキストの中のデータを書き換えたテキストを作る。
 * @param {string} text - 書き出したテキスト
 * @param {(data: object) => void} edit - データを書き換える関数
 * @returns {string}
 */
function editData(text, edit) {
    const json = CharacterModuleExporter.extractCharacterDataText(text);
    const data = JSON.parse(json);
    edit(data);
    return text.replace(json, JSON.stringify(data));
}

/**
 * 読み込んだアンカーの、比べる値（識別子を除く）。親は読み込んだパーツの番号に直す。
 * @param {object} document - 読み込んだ中身
 * @returns {object[]}
 */
function summarize(document) {
    return document.anchors.map((anchor) => ({
        name: anchor.name,
        parentIndex: anchor.parentId === null ? null : document.parts.findIndex((part) => part.id === anchor.parentId),
        x: anchor.x, y: anchor.y, angle: anchor.angle
    }));
}

describe('CharacterImporter アンカー 往復', () => {
    it('名前・親・相対の値・並びが戻る（隠した・絵が無いパーツの子も）', async () => {
        const { document } = await importText(exportText(PARTS, ANCHORS));
        assert.deepEqual(summarize(document), [
            { name: 'root', parentIndex: null, x: 5, y: 6, angle: 30 },
            { name: 'on_arm', parentIndex: 0, x: 1.5, y: -2, angle: 15 },
            { name: 'on_hidden', parentIndex: 1, x: 3, y: 4, angle: -45 },
            { name: 'on_ghost', parentIndex: 2, x: 0.25, y: 0.5, angle: 90 }
        ]);
    });

    it('もう一度書き出すと同じテキストになる', async () => {
        const text = exportText(PARTS, ANCHORS);
        const { document } = await importText(text);
        assert.equal(exportText(document.parts, document.anchors), text);
    });

    it('読めないパーツがファイルの parts にあって番号がずれても、正しい親に付く', async () => {
        const text = editData(exportText(PARTS, ANCHORS), (data) => {
            data.parts.unshift(5);
            for (const anchor of Object.values(data.anchors)) {
                if (anchor.parent !== null) anchor.parent += 1;
            }
        });
        const { outcome, document } = await importText(text);
        assert.equal(outcome.droppedCount, 1);
        assert.deepEqual(summarize(document).map((entry) => entry.parentIndex), [null, 0, 1, 2]);
    });
});

describe('CharacterImporter アンカー 親が見つからない・壊れた値', () => {
    it('範囲の外・番号でない・読めずに捨てた要素を指す親は、x・y・angle を相対の値にした原点の子になる', async () => {
        const text = editData(exportText(PARTS, ANCHORS), (data) => {
            data.parts[1] = null;
            data.anchors.on_arm.parent = 99;
            data.anchors.on_hidden.parent = 1;
            data.anchors.on_ghost.parent = 'x';
        });
        const { outcome, document } = await importText(text);
        assert.equal(outcome.droppedCount, 1);
        const byName = Object.fromEntries(document.anchors.map((anchor) => [anchor.name, anchor]));
        const data = JSON.parse(CharacterModuleExporter.extractCharacterDataText(text));
        for (const name of ['on_arm', 'on_hidden', 'on_ghost']) {
            assert.equal(byName[name].parentId, null, name);
            assert.deepEqual([byName[name].x, byName[name].y, byName[name].angle], [data.anchors[name].x, data.anchors[name].y, data.anchors[name].angle], name);
        }
    });

    it('親が見つからず値も壊れていれば既定の値、壊れた相対の値・範囲の外の角度は保存したキャラクターを読むときと同じ値になる', async () => {
        const text = editData(exportText(PARTS, ANCHORS), (data) => {
            Object.assign(data.anchors.root, { parent: 99, x: 'bad', y: null, angle: 'bad' });
            Object.assign(data.anchors.on_arm, { localX: 'bad', localY: null, localAngle: 540 });
        });
        const { document } = await importText(text);
        const stored = serializer.readRecord({
            id: 'r', name: 'r', projectId: '', updatedAt: 0,
            document: {
                format: serializer.createEmptyDocument().format, version: serializer.createEmptyDocument().version, parts: [],
                anchors: [
                    { id: 'q1', name: 'root', parentId: null, x: 'bad', y: null, angle: 'bad' },
                    { id: 'q2', name: 'on_arm', parentId: null, x: 'bad', y: null, angle: 540 }
                ]
            }
        }).document.anchors;
        assert.deepEqual([document.anchors[0].x, document.anchors[0].y, document.anchors[0].angle], [stored[0].x, stored[0].y, stored[0].angle]);
        assert.deepEqual([document.anchors[1].x, document.anchors[1].y, document.anchors[1].angle], [stored[1].x, stored[1].y, stored[1].angle]);
    });

    it('名前の合わないアンカーを捨てて数える', async () => {
        const text = editData(exportText(PARTS, ANCHORS), (data) => {
            data.anchors['1bad'] = { x: 0, y: 0, angle: 0, parent: null, localX: 0, localY: 0, localAngle: 0 };
            data.anchors['with space'] = { x: 0, y: 0, angle: 0, parent: null, localX: 0, localY: 0, localAngle: 0 };
            data.anchors.nul = null;
        });
        const { outcome, document } = await importText(text);
        assert.equal(outcome.droppedCharacterAnchorCount, 3);
        assert.equal(document.anchors.length, ANCHORS.length);
    });

    it('anchors の無いファイル（前の形）はアンカーの無いキャラクターになる', async () => {
        const text = editData(exportText(PARTS, ANCHORS), (data) => { delete data.anchors; });
        const { outcome, document } = await importText(text);
        assert.deepEqual(document.anchors, []);
        assert.equal(outcome.droppedCharacterAnchorCount, 0);
        assert.equal(document.parts.length, PARTS.length);
    });
});

describe('CharacterImporter アンカー 上書き・識別子', () => {
    it('上書きでもアンカーはファイルの物になり、無ければ空で、上書き前のアンカーは残らない', async () => {
        const withAnchors = await importText(exportText(PARTS, ANCHORS), { existing: { hero: 'old-1' } });
        assert.equal(withAnchors.document.anchors.length, ANCHORS.length);
        const without = await importText(exportText(PARTS, []), { existing: { hero: 'old-1' } });
        assert.deepEqual(without.document.anchors, []);
    });

    it('識別子がパーツの識別子ともほかのアンカーとも重ならず、readRecord に通してもアンカーが減らない', async () => {
        const { document } = await importText(exportText(PARTS, ANCHORS));
        const ids = [...document.parts.map((part) => part.id), ...document.anchors.map((anchor) => anchor.id)];
        assert.equal(new Set(ids).size, ids.length);
        const record = serializer.readRecord({ id: 'r', name: 'r', projectId: '', updatedAt: 0, document });
        assert.equal(record.document.anchors.length, ANCHORS.length);
    });
});
