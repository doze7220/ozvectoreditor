/**
 * 責務: CanvasZipExporter（プロジェクト・フォルダの zip の手順）の公開APIを、偽の canvasLibrary・fileIO を通して検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CanvasZipExporter } from '../../js/edit/CanvasZipExporter.js';
import { buildCanvasTreeRows } from '../../js/edit/CanvasTreeRules.js';
import { DocumentFileIO } from '../../js/io/DocumentFileIO.js';

const realFileIO = new DocumentFileIO();

/**
 * 構成のプロジェクト1つ（フォルダ `背景` の中に `bg`、直下に `ship`・`hero`）の材料を作る。
 * @returns {{tree: object, canvases: Array<{id: string, name: string}>}} 構成とキャンバス
 */
function makeWorld() {
    return {
        tree: {
            projects: [{ id: 'p1', name: 'バトリティア' }],
            folders: [{ id: 'f1', name: '背景', parentId: 'p1' }],
            canvasParents: { 'c-bg': 'f1', 'c-ship': 'p1', 'c-hero': 'p1' }
        },
        canvases: [
            { id: 'c-bg', name: 'bg' },
            { id: 'c-ship', name: 'ship' },
            { id: 'c-hero', name: 'hero' }
        ]
    };
}

/**
 * 偽の canvasLibrary と fileIO と呼び出しの記録を作る。
 * @param {Object} [options] - 指定
 * @param {Object} [options.results] - 識別子ごとの `readCanvasDocument` の結果
 * @param {string} [options.issue] - `getState().issue`
 * @param {boolean} [options.noContainer] - `describeContainer` が `null` を返す
 * @param {Function} [options.downloadZip] - 差し替えるダウンロード
 * @param {string} [options.containerKind] - 入れ物の種類
 * @returns {{exporter: CanvasZipExporter, log: Array, downloads: Array}} 検証用の材料
 */
function setup({ results = {}, issue = null, noContainer = false, downloadZip = null, containerKind = 'project' } = {}) {
    const world = makeWorld();
    const log = [];
    const downloads = [];
    const rows = buildCanvasTreeRows({
        tree: world.tree, canvases: world.canvases, collapsedIds: [], openCanvasId: 'c-ship', projectId: 'p1'
    });
    const canvasLibrary = {
        describeContainer: (id) => {
            if (noContainer) return null;
            if (containerKind === 'folder') return { kind: 'folder', id: 'f1', name: '背景', rows };
            return { kind: 'project', id, name: 'バトリティア', rows };
        },
        readCanvasDocument: async (id) => {
            log.push('read:' + id);
            return Object.hasOwn(results, id) ? results[id] : null;
        },
        getState: () => ({ issue })
    };
    const fileIO = {
        toFolderName: (name) => realFileIO.toFolderName(name),
        toSpriteModuleFileName: (name) => realFileIO.toSpriteModuleFileName(name),
        toZipPathKey: (path) => realFileIO.toZipPathKey(path),
        downloadZip: downloadZip ?? ((entries, name, date) => { log.push('download'); downloads.push({ entries, name, date }); })
    };
    return { exporter: new CanvasZipExporter({ canvasLibrary, fileIO }), log, downloads };
}

/**
 * 記録の読み込み結果の偽を作る。
 * @param {string} mark - `items` の印
 * @param {number} [skipped] - 読めなかった図形の件数
 * @param {number} [shapeCount] - 読めた図形の数
 * @returns {object} 結果
 */
function okResult(mark, skipped = 0, shapeCount = 1) {
    return { ok: true, items: [mark], shapes: new Array(shapeCount).fill({}), skipped: new Array(skipped).fill({}) };
}

/**
 * `items` の印を返す偽の組み立て（呼ばれた順を log に残す）。
 * @param {Array} log - 呼ばれた順の記録
 * @returns {(items: Array) => string} 偽の組み立て
 */
function makeToModuleText(log) {
    return (items) => {
        log.push('text:' + items[0]);
        return 'JS(' + items[0] + ')';
    };
}

describe('CanvasZipExporter.exportContainer', () => {
    it('プロジェクトの zip：項目・並び・フォルダの content は null・名前と日時を渡して1回だけダウンロードする', async () => {
        const { exporter, log, downloads } = setup({
            results: { 'c-bg': okResult('bg'), 'c-hero': okResult('hero') }
        });
        const result = await exporter.exportContainer({
            containerId: 'p1', openCanvas: { id: 'c-ship', items: ['ship'] }, toModuleText: makeToModuleText(log)
        });
        assert.deepEqual(result, { downloaded: true, incompleteNames: [], exportedCanvasIds: ['c-bg', 'c-hero', 'c-ship'] });
        assert.equal(downloads.length, 1);
        assert.equal(downloads[0].name, 'バトリティア');
        assert.ok(downloads[0].date instanceof Date);
        assert.deepEqual(downloads[0].entries, [
            { path: '背景/', content: null },
            { path: '背景/bg.js', content: 'JS(bg)' },
            { path: 'hero.js', content: 'JS(hero)' },
            { path: 'ship.js', content: 'JS(ship)' }
        ]);
    });

    it('フォルダの zip はフォルダ名で包む', async () => {
        const { exporter, log, downloads } = setup({ results: { 'c-bg': okResult('bg') }, containerKind: 'folder' });
        const result = await exporter.exportContainer({
            containerId: 'f1', openCanvas: { id: 'c-ship', items: ['ship'] }, toModuleText: makeToModuleText(log)
        });
        assert.deepEqual(result.exportedCanvasIds, ['c-bg']);
        assert.equal(downloads[0].name, '背景');
        assert.deepEqual(downloads[0].entries, [
            { path: '背景/', content: null },
            { path: '背景/bg.js', content: 'JS(bg)' }
        ]);
    });

    it('開いているキャンバスは openCanvas.items で作り、readCanvasDocument を呼ばない。JS は最初の読み出しより前に作る', async () => {
        const { exporter, log } = setup({ results: { 'c-bg': okResult('bg'), 'c-hero': okResult('hero') } });
        await exporter.exportContainer({
            containerId: 'p1', openCanvas: { id: 'c-ship', items: ['ship'] }, toModuleText: makeToModuleText(log)
        });
        assert.ok(!log.includes('read:c-ship'));
        assert.ok(log.indexOf('text:ship') < log.indexOf('read:c-bg'));
        assert.deepEqual(log.filter((entry) => entry.startsWith('read:')), ['read:c-bg', 'read:c-hero']);
    });

    it('読めない（null・ok: false・図形がすべて読めない）は入らず名前が zip の中の並び順で返る', async () => {
        const { exporter, log, downloads } = setup({
            results: { 'c-bg': { ok: false }, 'c-hero': okResult('hero', 2, 0) }
        });
        const result = await exporter.exportContainer({
            containerId: 'p1', openCanvas: { id: 'c-ship', items: ['ship'] }, toModuleText: makeToModuleText(log)
        });
        assert.deepEqual(result.incompleteNames, ['bg', 'hero']);
        assert.deepEqual(result.exportedCanvasIds, ['c-ship']);
        assert.deepEqual(downloads[0].entries.map((entry) => entry.path), ['背景/', 'ship.js']);

        const second = setup({ results: { 'c-hero': okResult('hero') } });
        const result2 = await second.exporter.exportContainer({
            containerId: 'p1', openCanvas: { id: 'c-ship', items: ['ship'] }, toModuleText: makeToModuleText(second.log)
        });
        assert.deepEqual(result2.incompleteNames, ['bg']);
        assert.deepEqual(result2.exportedCanvasIds, ['c-hero', 'c-ship']);
    });

    it('一部だけ読めたは入って名前が返る。空は入って名前は返らない', async () => {
        const { exporter, log, downloads } = setup({
            results: { 'c-bg': okResult('bg', 1, 1), 'c-hero': okResult('hero', 0, 0) }
        });
        const result = await exporter.exportContainer({
            containerId: 'p1', openCanvas: { id: 'c-ship', items: ['ship'] }, toModuleText: makeToModuleText(log)
        });
        assert.deepEqual(result.incompleteNames, ['bg']);
        assert.deepEqual(result.exportedCanvasIds, ['c-hero', 'c-ship']);
        assert.deepEqual(downloads[0].entries.map((entry) => entry.path), ['背景/', '背景/bg.js', 'hero.js', 'ship.js']);
    });

    it("'unavailable' では開いているキャンバスだけで readCanvasDocument を呼ばない（知らせにも出さない）", async () => {
        const { exporter, log, downloads } = setup({ issue: 'unavailable' });
        const result = await exporter.exportContainer({
            containerId: 'p1', openCanvas: { id: 'c-ship', items: ['ship'] }, toModuleText: makeToModuleText(log)
        });
        assert.deepEqual(result, { downloaded: true, incompleteNames: [], exportedCanvasIds: ['c-ship'] });
        assert.ok(!log.some((entry) => entry.startsWith('read:')));
        assert.deepEqual(downloads[0].entries, [
            { path: '背景/', content: null },
            { path: 'ship.js', content: 'JS(ship)' }
        ]);
    });

    it('describeContainer が null なら downloaded: false で downloadZip を呼ばない', async () => {
        const { exporter, log, downloads } = setup({ noContainer: true });
        const result = await exporter.exportContainer({
            containerId: 'zzz', openCanvas: { id: 'c-ship', items: ['ship'] }, toModuleText: makeToModuleText(log)
        });
        assert.deepEqual(result, { downloaded: false, incompleteNames: [], exportedCanvasIds: [] });
        assert.equal(downloads.length, 0);
    });

    it('toModuleText の例外は reject になる', async () => {
        const { exporter } = setup({ results: { 'c-bg': okResult('bg'), 'c-hero': okResult('hero') } });
        await assert.rejects(
            exporter.exportContainer({
                containerId: 'p1', openCanvas: { id: 'c-ship', items: ['ship'] }, toModuleText: () => { throw new Error('text'); }
            }),
            /text/
        );
    });

    it('downloadZip の例外は reject になる', async () => {
        const { exporter, log } = setup({
            results: { 'c-bg': okResult('bg'), 'c-hero': okResult('hero') },
            downloadZip: () => { throw new Error('download'); }
        });
        await assert.rejects(
            exporter.exportContainer({
                containerId: 'p1', openCanvas: { id: 'c-ship', items: ['ship'] }, toModuleText: makeToModuleText(log)
            }),
            /download/
        );
    });
});
