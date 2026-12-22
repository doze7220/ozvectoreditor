/**
 * 責務：キャラクターファイルの書き出し（実物）→ 中身での判別 → CharacterImporter の読み込み（偽の一覧）の往復で、配置が同じ値に戻ることを検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CharacterImporter } from '../../../js/character/edit/CharacterImporter.js';
import { assembleCharacterModuleParts } from '../../../js/character/edit/CharacterExportRules.js';
import { CharacterModuleExporter } from '../../../js/character/io/CharacterModuleExporter.js';
import { FileContentReader } from '../../../js/common/io/FileContentReader.js';
import { createPart, readFilePart, readFileCharacterAnchor, createEmptyDocument, readRecord } from '../../../js/character/io/CharacterSerializer.js';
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
    return { ...createPart({ x: 0, y: 0, ...base }), ...extra };
}

const ORIGINAL_PARTS = [
    makePart({ id: 'p1', canvasId: 'cv-1', canvasName: '腕', x: 10, y: 20 }),
    makePart({ id: 'p2', canvasId: 'cv-1', canvasName: '腕', x: -3.5, y: 4 }, { rotation: -30, scaleX: 2, scaleY: 0.5, flipX: true }),
    makePart({ id: 'p3', canvasId: 'cv-2', canvasName: 'Leg' }, { visible: false, name: 'かくした脚' }),
    makePart({ id: 'p4', canvasId: 'cv-2', canvasName: 'Leg', x: 1, y: 1 }, { rotation: 180, flipY: true, name: 'ひだり' }),
    makePart({ id: 'p5', canvasId: 'zzz', canvasName: 'Ghost', x: 7, y: 8 })
];

/**
 * パーツの並びからキャラクターファイルのテキストを書き出す（実物の組み立て）。
 * @param {object[]} parts - パーツ
 * @param {Array<{id: string, name: string}>} canvases - 一覧のキャンバス
 * @returns {string}
 */
function exportText(parts, canvases) {
    const { moduleParts } = assembleCharacterModuleParts({ parts, canvases, sprites: SPRITES, toSpriteFileName: (name) => `${name}.js` });
    return CharacterModuleExporter.toModuleText({ parts: moduleParts });
}

/**
 * 読み込み用の偽の依存でテスト対象を作る。
 * @param {Array<{id: string, name: string}>} canvases - 開いているプロジェクトのキャンバス
 * @returns {{importer: CharacterImporter, created: object[]}}
 */
function setup(canvases) {
    const created = [];
    let seq = 0;
    const importer = new CharacterImporter({
        characterLibrary: {
            getState: () => ({ canManage: true, loading: false, busy: false, openCharacterId: null }),
            checkNewCharacterName: (raw) => ({ name: raw, conflict: null, projectName: 'P', suggestion: null }),
            createCharacterFromFile: async (name, document) => { created.push({ name, document }); return 'c-1'; },
            overwriteCharacterFromFile: async () => true,
            openCharacter: async () => true,
            listDocuments: () => []
        },
        canvasLink: { listProjectCanvases: () => canvases },
        partEditor: { createPartIdIssuer: () => () => `gen-${++seq}`, syncCanvasNames: () => {}, handleDocumentReplaced: () => {} },
        characterAnchorEditor: { createCharacterAnchorIdIssuer: () => () => 'anchor-fake' },
        marks: { markExported: () => {} },
        fileIO: new DocumentFileIO(),
        toNameKey: toCanvasNameKey,
        readFilePart,
        readFileCharacterAnchor,
        createEmptyDocument,
        switchToCharacter: () => {}
    });
    return { importer, created };
}

/**
 * テキストを読んで読み込む。
 * @param {string} text - キャラクターファイルのテキスト
 * @param {Array<{id: string, name: string}>} canvases - 開いているプロジェクトのキャンバス
 * @returns {Promise<{outcome: object, document: object}>}
 */
async function importText(text, canvases) {
    const { kind, result } = FileContentReader.readFileText(text, FILE_KINDS);
    assert.equal(kind, 'character');
    assert.equal(result.status, 'ok');
    const { importer, created } = setup(canvases);
    const outcome = await importer.importCharacter({ fileName: '+hero.js', read: result, resolveConflict: async () => ({ action: 'cancel' }) });
    return { outcome, document: created[0] ? created[0].document : null };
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

describe('CharacterImporter 往復', () => {
    it('並び・名前・表示・位置・角度・倍率・反転・canvasName が同じ値に戻る', async () => {
        const text = exportText(ORIGINAL_PARTS, CANVASES);
        const { outcome, document } = await importText(text, CANVASES);
        assert.equal(outcome.status, 'imported');
        assert.equal(document.parts.length, ORIGINAL_PARTS.length);
        const keys = ['name', 'canvasName', 'visible', 'x', 'y', 'rotation', 'scaleX', 'scaleY', 'flipX', 'flipY'];
        document.parts.forEach((part, index) => {
            for (const key of keys) {
                assert.deepEqual(part[key], ORIGINAL_PARTS[index][key], `${index}:${key}`);
            }
        });
    });

    it('同じキャンバスの2回使いは同じキャンバスへつながり、絵が無いパーツだけ missing になる', async () => {
        const { outcome, document } = await importText(exportText(ORIGINAL_PARTS, CANVASES), CANVASES);
        assert.equal(document.parts[0].canvasId, 'cv-1');
        assert.equal(document.parts[1].canvasId, 'cv-1');
        assert.equal(document.parts[2].canvasId, 'cv-2');
        assert.deepEqual(outcome.missingPartNames, ['Ghost']);
        assert.equal(outcome.droppedCount, 0);
    });

    it('もう一度書き出すと同じテキストになる', async () => {
        const text = exportText(ORIGINAL_PARTS, CANVASES);
        const { document } = await importText(text, CANVASES);
        assert.equal(exportText(document.parts, CANVASES), text);
    });

    it('壊れた値・範囲の外の値のパーツは捨てず、保存したキャラクターと同じ値に直り、捨てた数に入らない', async () => {
        const text = editData(exportText(ORIGINAL_PARTS, CANVASES), (data) => {
            Object.assign(data.parts[0], { x: 'bad', y: null, rotation: 540, scaleX: -1, scaleY: 1e9, flipX: 'yes', visible: 3, name: '' });
        });
        const { outcome, document } = await importText(text, CANVASES);
        assert.equal(outcome.droppedCount, 0);
        const stored = readRecord({
            id: 'r', name: 'r', projectId: '', updatedAt: 0,
            document: {
                format: createEmptyDocument().format, version: createEmptyDocument().version,
                parts: [{ id: 'q', canvasId: 'cv-1', canvasName: '腕', x: 'bad', y: null, rotation: 540, scaleX: -1, scaleY: 1e9, flipX: 'yes', visible: 3, name: '' }]
            }
        }).document.parts[0];
        for (const key of ['name', 'visible', 'x', 'y', 'rotation', 'scaleX', 'scaleY', 'flipX', 'flipY']) {
            assert.deepEqual(document.parts[0][key], stored[key], key);
        }
    });

    it('パーツとして読めない要素だけを捨てて数える', async () => {
        const text = editData(exportText(ORIGINAL_PARTS, CANVASES), (data) => {
            data.parts.splice(1, 0, 5, null, { canvasName: '' });
        });
        const { outcome, document } = await importText(text, CANVASES);
        assert.equal(outcome.droppedCount, 3);
        assert.equal(document.parts.length, ORIGINAL_PARTS.length);
    });

    it('名前の比べ方が同じ別の綴りのキャンバスにつなぎ、名前は今の名前になる', async () => {
        const { document } = await importText(exportText(ORIGINAL_PARTS, CANVASES), [{ id: 'cv-7', name: 'LEG' }]);
        assert.equal(document.parts[2].canvasId, 'cv-7');
        assert.equal(document.parts[2].canvasName, 'LEG');
        assert.equal(document.parts[0].canvasName, '腕');
    });
});
