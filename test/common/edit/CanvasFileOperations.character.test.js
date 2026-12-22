/**
 * 責務: CanvasFileOperationsの開く・インポートでのキャラクターファイルの扱い（中身での判別・口への受け渡し・知らせ・処理中の後の表示）を、
 * 注入する依存の偽物と公開APIのみを通して検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CanvasFileOperations } from '../../../js/common/edit/CanvasFileOperations.js';
import { DocumentSerializer } from '../../../js/common/io/DocumentSerializer.js';
import { CharacterModuleExporter } from '../../../js/character/io/CharacterModuleExporter.js';
import { SpriteSerializer } from '../../../js/common/io/SpriteSerializer.js';
import { CodeExporter } from '../../../js/common/io/CodeExporter.js';
import { Line } from '../../../js/common/shapes/Line.js';

const PARTS = [{
    part: { name: null, visible: true, x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1, flipX: false, flipY: false },
    canvasName: 'arm',
    spriteFileName: 'arm.js',
    spriteBounds: { minX: 0, minY: 0, maxX: 1, maxY: 1 },
}];

/** キャラクターファイルの中身。 */
const CHARACTER_TEXT = CharacterModuleExporter.toModuleText({ parts: PARTS });

/** 今より新しい版のキャラクターファイルの中身。 */
const NEWER_TEXT = (() => {
    const json = CharacterModuleExporter.extractCharacterDataText(CHARACTER_TEXT);
    const data = JSON.parse(json);
    data.formatVersion = 9999;
    return CHARACTER_TEXT.replace(json, JSON.stringify(data));
})();

/** キャンバスの`source`入りのスプライトのJSの中身。 */
const CANVAS_TEXT = CodeExporter.toModuleText({ ...SpriteSerializer.serialize([]), source: DocumentSerializer.serialize([new Line(0, 0, 10, 10, '#000000', 2)]) });

/** 本アプリが書き出したスプライトのJSの中身。 */
const SPRITE_TEXT = CodeExporter.toModuleText(SpriteSerializer.serialize([new Line(0, 0, 10, 10, '#000000', 2)]));

/** キャラクターファイルの読み取り1件（`main.js`が渡すものと同じ形）。 */
const FILE_KINDS = [{ kind: 'character', label: 'キャラクターファイル', readText: (text) => CharacterModuleExporter.readModuleText(text) }];

/**
 * 依存の偽物と記録を作る。
 * @param {Object} [options] 振る舞いの指定
 * @param {boolean} [options.withReader] `characterReader`を渡すか
 * @param {string} [options.outcome] `openCharacterFile`の結果
 * @param {boolean} [options.readerThrows] `openCharacterFile`が例外を投げるか
 * @returns {Object} `ops`と記録
 */
function createHarness({ withReader = true, outcome = 'opened', readerThrows = false } = {}) {
    const log = { created: [], inserted: 0, opened: [], shown: [], busyAtShow: [], busyAtOpen: [] };
    const fileIO = {
        getFileName: (file) => file.name,
        readText: (file) => Promise.resolve(file.text),
        toCanvasName: (name) => name.replace(/\.[^.]+$/, ''),
    };
    const canvasLibrary = {
        getState: () => ({
            loading: false, busy: false, canManage: true, openCanvasId: 'c', openCanvasName: 'C',
            canvases: [], issue: null, hasSaveProblem: false,
        }),
        onChange: () => {},
        checkNewCanvasName: (name) => ({ name, conflict: null, projectName: 'P', suggestion: null }),
        createCanvasFromShapes: (name, items, options) => {
            log.created.push({ name, options });
            return Promise.resolve(true);
        },
        overwriteCanvasFromShapes: () => Promise.resolve(true),
    };
    const inserter = {
        insertDocument: () => {
            log.inserted += 1;
            return { ok: true, insertedIds: ['a'], skipped: [] };
        },
    };
    let ops = null;
    const characterReader = withReader ? {
        openCharacterFile: (info) => {
            log.opened.push(info);
            log.busyAtOpen.push(ops.getState().busy);
            if (readerThrows) {
                return Promise.reject(new Error('x'));
            }
            return Promise.resolve(outcome);
        },
        showOpenedCharacter: () => {
            log.shown.push(true);
            log.busyAtShow.push(ops.getState().busy);
            return false;
        },
    } : undefined;
    ops = new CanvasFileOperations({
        fileIO, canvasLibrary, inserter, model: { getItems: () => [] },
        prepareInsert: () => {}, askNameConflict: () => Promise.resolve('cancel'), promptCanvasName: () => null,
        characterReader,
        fileKinds: FILE_KINDS,
    });
    return { ops, log };
}

describe('CanvasFileOperations 開く（ファイル）のキャラクターファイル', () => {
    it('キャラクターファイル：口へ fileName と読み取り結果を渡し、opened なら true・知らせなし・キャンバスを作らない', async () => {
        const { ops, log } = createHarness();
        assert.equal(await ops.openFile({ name: '+hero.js', text: CHARACTER_TEXT }), true);
        assert.equal(log.opened.length, 1);
        assert.equal(log.opened[0].fileName, '+hero.js');
        assert.equal(log.opened[0].read.status, 'ok');
        assert.equal(log.created.length, 0);
        assert.equal(ops.getState().fileNotice, null);
        assert.equal(log.busyAtOpen[0], true);
    });

    it('ファイル名の頭の印が無くても中身で見分ける', async () => {
        const { ops, log } = createHarness();
        assert.equal(await ops.openFile({ name: 'hero.js', text: CHARACTER_TEXT }), true);
        assert.equal(log.opened.length, 1);
    });

    it('結果ごとの知らせ：canceled は知らせなし・false、unavailable／failed／ほかは対応する知らせ', async () => {
        const table = [
            ['canceled', null],
            ['unavailable', 'characterUnavailable'],
            ['failed', 'characterOpenFailed'],
            ['unknown', 'characterOpenFailed'],
        ];
        for (const [outcome, kind] of table) {
            const { ops } = createHarness({ outcome });
            assert.equal(await ops.openFile({ name: '+hero.js', text: CHARACTER_TEXT }), false, outcome);
            const notice = ops.getState().fileNotice;
            assert.equal(notice?.kind ?? null, kind, outcome);
            if (kind !== null) {
                assert.equal(notice.fileName, '+hero.js');
            }
        }
    });

    it('口が例外を投げたら characterOpenFailed', async (t) => {
        t.mock.method(console, 'warn', () => {});
        const { ops } = createHarness({ readerThrows: true });
        assert.equal(await ops.openFile({ name: '+hero.js', text: CHARACTER_TEXT }), false);
        assert.equal(ops.getState().fileNotice?.kind, 'characterOpenFailed');
    });

    it('新しい版：口を呼ばず characterVersionUnsupported', async (t) => {
        t.mock.method(console, 'warn', () => {});
        const { ops, log } = createHarness();
        assert.equal(await ops.openFile({ name: '+hero.js', text: NEWER_TEXT }), false);
        assert.equal(log.opened.length, 0);
        assert.equal(ops.getState().fileNotice?.kind, 'characterVersionUnsupported');
    });

    it('口が無いときは readFailed（今までと同じ）', async () => {
        const { ops } = createHarness({ withReader: false });
        assert.equal(await ops.openFile({ name: '+hero.js', text: CHARACTER_TEXT }), false);
        assert.equal(ops.getState().fileNotice?.kind, 'readFailed');
    });

    it('処理中を終えた後に showOpenedCharacter を呼ぶ（呼んだ時点で busy が偽）', async () => {
        const { ops, log } = createHarness();
        await ops.openFile({ name: '+hero.js', text: CHARACTER_TEXT });
        assert.equal(log.shown.length, 1);
        assert.equal(log.busyAtShow[0], false);
    });

    it('キャンバスのファイルを開いても今までどおり（キャンバスを作り、口は呼ばない）', async () => {
        const { ops, log } = createHarness();
        assert.equal(await ops.openFile({ name: 'a.js', text: CANVAS_TEXT }), true);
        assert.equal(log.created.length, 1);
        assert.equal(log.opened.length, 0);
    });

    it('頭の印が付いていても中身がスプライトならキャンバス +hero として開く', async () => {
        const { ops, log } = createHarness();
        assert.equal(await ops.openFile({ name: '+hero.js', text: SPRITE_TEXT }), true);
        assert.equal(log.opened.length, 0);
        assert.equal(log.created.length, 1);
        assert.equal(log.created[0].name, '+hero');
    });

    it('読めないファイルは readFailed', async (t) => {
        t.mock.method(console, 'warn', () => {});
        const { ops, log } = createHarness();
        assert.equal(await ops.openFile({ name: 'x.js', text: 'hello' }), false);
        assert.equal(ops.getState().fileNotice?.kind, 'readFailed');
        assert.equal(log.opened.length, 0);
    });
});

describe('CanvasFileOperations インポートのキャラクターファイル', () => {
    it('キャラクターファイル：characterNotImportable・false・図形に触れず口も呼ばない', async () => {
        const { ops, log } = createHarness();
        assert.equal(await ops.importFile({ name: '+hero.js', text: CHARACTER_TEXT }), false);
        assert.equal(ops.getState().fileNotice?.kind, 'characterNotImportable');
        assert.equal(ops.getState().fileNotice?.fileName, '+hero.js');
        assert.equal(log.inserted, 0);
        assert.equal(log.opened.length, 0);
    });

    it('新しい版も characterNotImportable', async (t) => {
        t.mock.method(console, 'warn', () => {});
        const { ops, log } = createHarness();
        assert.equal(await ops.importFile({ name: '+hero.js', text: NEWER_TEXT }), false);
        assert.equal(ops.getState().fileNotice?.kind, 'characterNotImportable');
        assert.equal(log.inserted, 0);
    });

    it('口が無くても characterNotImportable', async () => {
        const { ops } = createHarness({ withReader: false });
        assert.equal(await ops.importFile({ name: '+hero.js', text: CHARACTER_TEXT }), false);
        assert.equal(ops.getState().fileNotice?.kind, 'characterNotImportable');
    });

    it('キャンバスのファイルのインポートは今までと同じ', async () => {
        const { ops, log } = createHarness();
        assert.equal(await ops.importFile({ name: 'a.js', text: CANVAS_TEXT }), true);
        assert.equal(log.inserted, 1);
        assert.equal(ops.getState().fileNotice, null);
    });
});
