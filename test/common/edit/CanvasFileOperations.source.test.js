/**
 * 責務: 書き出したJS（source入り）・sourceの無いJSの開く・インポートと、開いた後の出力（JS）が、CanvasFileOperationsの手順として`source`から全部戻り、`source`入りで書き出されることを検証する。
 * 実物のVectorModel・ShapeInserter・HistoryManager・SnapshotAdapterを組み合わせ、ダウンロード・キャンバス管理だけ偽物にする。公開APIだけを通す。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CanvasFileOperations } from '../../../js/common/edit/CanvasFileOperations.js';
import { ShapeInserter } from '../../../js/vector/edit/ShapeInserter.js';
import { SnapshotAdapter } from '../../../js/vector/edit/SnapshotAdapter.js';
import { VectorModel } from '../../../js/common/core/VectorModel.js';
import { HistoryManager } from '../../../js/common/core/HistoryManager.js';
import { DocumentSerializer } from '../../../js/common/io/DocumentSerializer.js';
import { CodeExporter } from '../../../js/common/io/CodeExporter.js';
import { Line } from '../../../js/common/shapes/Line.js';
import { Rect } from '../../../js/common/shapes/Rect.js';
import { Ellipse } from '../../../js/common/shapes/Ellipse.js';
import { Path } from '../../../js/common/shapes/Path.js';

/**
 * console.warn を、そのテストの終了時に自動で元へ戻るモックへ置き換えて抑止する。
 * @param {import('node:test').TestContext} t - テストコンテキスト
 * @returns {object} console.warn のモック
 */
function silenceWarn(t) {
    return t.mock.method(console, 'warn', () => {});
}

/**
 * 名前・表示・ロック・フォルダ・閉じたフォルダ・複合パスを持つ元の絵を作る。
 * @returns {object[]} アイテムの入れ子
 */
function sourceItems() {
    return [
        {
            kind: 'group', name: 'フォルダF', visible: true, locked: false, children: [
                { kind: 'shape', shape: new Line(0, 0, 50, 0, '#aa0001', 3, null), name: '線A', visible: true, locked: false },
                {
                    kind: 'group', name: '閉じた中', visible: true, locked: true, collapsed: true, children: [
                        { kind: 'shape', shape: new Rect(0, 10, 40, 50, '#00aa02', 2, '#ffee00'), name: '矩形B', visible: true, locked: true }
                    ]
                }
            ]
        },
        {
            kind: 'group', name: '複合', visible: true, locked: false, compound: true, children: [
                { kind: 'shape', shape: new Rect(100, 0, 140, 40, '#111111', 2, '#222222'), name: '複合1', visible: true, locked: false },
                { kind: 'shape', shape: new Rect(110, 10, 130, 30, '#111111', 2, '#222222'), name: '複合2', visible: true, locked: false }
            ]
        },
        { kind: 'shape', shape: new Rect(200, 0, 240, 40, '#bb0003', 2, null), name: 'かくれ', visible: false, locked: false },
        { kind: 'shape', shape: new Ellipse(100, 100, 160, 140, 'circle', '#0000cc', 2, '#ccddee'), name: '丸', visible: true, locked: true },
        { kind: 'shape', shape: new Ellipse(100, 200, 160, 240, 'arc', '#0000dd', 2, null), name: '弧', visible: true, locked: false },
        {
            kind: 'shape',
            shape: new Path([{ x: 400, y: 0 }, { x: 430, y: 20 }, { x: 460, y: 0 }, { x: 490, y: 20 }], false, '#654321', 2, null, [
                { kind: 'bezier', control1: { x: 410, y: 6.666666666666667 }, control2: { x: 420, y: 13.333333333333332 } },
                { kind: 'bezier', control1: { x: 440, y: 13.333333333333332 }, control2: { x: 450, y: 0 } },
                { kind: 'bezier', control1: { x: 470, y: 0 }, control2: { x: 480, y: 13.333333333333332 } }
            ]),
            name: '曲線', visible: true, locked: false
        }
    ];
}

/**
 * 実物を組み合わせた手順を作る。ダウンロードの内容とキャンバスを開く呼び出しを記録する。
 * @param {object[]} [items] - モデルへ入れるアイテム（既定は1つの矩形）
 * @returns {object} 手順・実物・記録
 */
function setup(items = [{ kind: 'shape', shape: new Rect(0, 0, 10, 10, '#112233', 2, null) }]) {
    const model = new VectorModel();
    model.replaceAllShapes(items);
    const adapter = new SnapshotAdapter({ model, shouldRestoreSelection: () => true });
    const history = new HistoryManager({
        capture: () => adapter.capture(),
        restore: (snapshot) => adapter.restore(snapshot)
    });
    const inserter = new ShapeInserter({ model, editRecorder: history });
    const downloads = [];
    const opened = [];
    const fileIO = {
        /**
         * @param {{name: string}} file - ファイルの偽物
         * @returns {string} ファイル名
         */
        getFileName: (file) => file.name,
        /**
         * @param {{text: string}} file - ファイルの偽物
         * @returns {Promise<string>} 中身
         */
        readText: (file) => Promise.resolve(file.text),
        /**
         * @param {string} name - ファイル名
         * @returns {string} キャンバス名
         */
        toCanvasName: (name) => name,
        /**
         * @param {string} text - JSの中身
         * @param {string} name - 名前
         * @returns {void}
         */
        downloadSpriteModule: (text, name) => {
            downloads.push({ name, text });
        }
    };
    const canvasLibrary = {
        /**
         * @returns {object} 状態
         */
        getState: () => ({
            loading: false, busy: false, canManage: true, openCanvasId: 'c', openCanvasName: 'C',
            canvases: [], issue: null, hasSaveProblem: false
        }),
        /**
         * @returns {void}
         */
        onChange: () => {},
        /**
         * @param {string} name - 候補の名前
         * @returns {{name: string, conflict: null, projectName: string, suggestion: null}} ぶつからない結果
         */
        checkNewCanvasName: (name) => ({ name, conflict: null, projectName: '', suggestion: null }),
        /**
         * @returns {{canvasId: string|null, historyToken: number}} 書き出した時点の偽物
         */
        captureExportPoint: () => ({ canvasId: 'canvas-a', historyToken: 0 }),
        /**
         * @returns {void}
         */
        markExported: () => {},
        /**
         * @param {string} name - 名前
         * @param {object[]} received - 渡されたアイテム
         * @returns {Promise<boolean>} 常に true
         */
        createCanvasFromShapes: (name, received) => {
            opened.push({ name, items: received });
            return Promise.resolve(true);
        }
    };
    const ops = new CanvasFileOperations({ fileIO, canvasLibrary, inserter, model, prepareInsert: () => {} });
    return { ops, model, history, downloads, opened };
}

/**
 * アイテムの入れ子を、作業データの`shapes`部分のJSON文字列にする（順序・値の比較用）。
 * @param {object[]} items - アイテムの入れ子
 * @returns {string} JSON文字列
 */
function shapesJson(items) {
    return JSON.stringify(DocumentSerializer.serialize(items).shapes);
}

/**
 * 作業データのJSON文字列から`"id"`の値を除く（取り込みで振り直されるidを比べないため）。
 * @param {string} json - JSON文字列
 * @returns {string} idの値を除いたJSON文字列
 */
function withoutIds(json) {
    return json.replace(/"id":"[^"]*",/g, "");
}

/**
 * 元の絵を`exportSprite()`で出力したJSのテキストと、そのときのモデルのアイテムの作業データ（`shapes`のJSON）を返す。
 * @returns {{text: string, expected: string}} 出力のテキストと、元のモデルの`shapes`のJSON
 */
function exportedSource() {
    const h = setup(sourceItems());
    h.ops.exportSprite();
    return { text: h.downloads[0].text, expected: shapesJson(h.model.getItems()) };
}

/**
 * 出力のテキストから`source`を除いた、`source`の無いJSのテキストを作る。
 * @param {string} text - 出力（JS）のテキスト
 * @returns {string} `source`の無いJSのテキスト
 */
function withoutSourceText(text) {
    const { source: omitted, ...rest } = JSON.parse(CodeExporter.extractSpriteDataText(text));
    return CodeExporter.toModuleText(rest);
}

/**
 * アイテムの入れ子を深さ優先で平らにする（フォルダも含む）。
 * @param {object[]} items - アイテムの入れ子
 * @returns {object[]} 平らにしたアイテム
 */
function flatten(items) {
    return items.flatMap((item) => (item.kind === 'group' ? [item, ...flatten(item.children)] : [item]));
}

describe('CanvasFileOperations: 書き出したJS（source入り）を開く', () => {
    it('開くとtrueで、開いたアイテムの作業データが元のモデルと等しく、通知が出ない', async (t) => {
        silenceWarn(t);
        const { text, expected } = exportedSource();
        const h = setup();
        assert.equal(await h.ops.openFile({ name: 'out.js', text }), true);
        assert.equal(h.opened.length, 1);
        assert.equal(shapesJson(h.opened[0].items), expected);
        assert.equal(h.ops.getState().fileNotice, null);
        const opened = flatten(h.opened[0].items);
        const names = opened.map((i) => i.name);
        for (const name of ['フォルダF', '閉じた中', '複合', 'かくれ', '矩形B', '曲線']) {
            assert.equal(names.includes(name), true, name);
        }
        const hidden = opened.find((i) => i.name === 'かくれ');
        assert.equal(hidden.visible, false);
        assert.equal(opened.find((i) => i.name === '丸').locked, true);
        assert.equal(opened.find((i) => i.name === '閉じた中').collapsed, true);
        assert.equal(opened.find((i) => i.name === '複合').compound, true);
        const curve = opened.find((i) => i.name === '曲線').shape.toJSON();
        assert.equal('corners' in curve, false);
        assert.deepEqual(curve.segments.map((segment) => segment.kind), ['bezier', 'bezier', 'bezier']);
        assert.deepEqual(curve.segments[1].control2, { x: 450, y: 0 });
    });
});

describe('CanvasFileOperations: 書き出したJS（source入り）のインポート', () => {
    it('フォルダごと入り、追加した図形だけが選ばれ、通知が無く、取り消し1回で元どおり・やり直しで戻る', async (t) => {
        silenceWarn(t);
        const { text, expected } = exportedSource();
        const h = setup();
        const beforeIds = h.model.getShapes().map((s) => s.id);
        const before = shapesJson(h.model.getItems());
        assert.equal(await h.ops.importFile({ name: 'out.js', text }), true);
        assert.equal(h.ops.getState().fileNotice, null);
        const items = h.model.getItems();
        assert.equal(items.length, 1 + 6, '元の1つと、取り込んだ6つ（フォルダ2つ・図形4つ）');
        assert.equal(withoutIds(shapesJson(items.slice(1))), withoutIds(expected), '取り込んだ分はidだけ振り直される');
        const imported = flatten(items.slice(1));
        assert.equal(imported.find((i) => i.name === 'かくれ').visible, false);
        assert.equal(imported.find((i) => i.name === '丸').locked, true);
        assert.equal(imported.find((i) => i.name === '複合').compound, true);
        assert.equal(imported.find((i) => i.name === '閉じた中').collapsed, true, '閉じたフォルダは閉じたまま');
        const addedIds = h.model.getShapes().map((s) => s.id).filter((id) => !beforeIds.includes(id));
        assert.deepStrictEqual([...h.model.getSelectedIds()].sort(), [...addedIds].sort());
        const after = shapesJson(h.model.getItems());
        assert.equal(h.history.undo(), true);
        assert.equal(shapesJson(h.model.getItems()), before);
        assert.equal(h.history.canUndo(), false, '記録は1件');
        assert.equal(h.history.redo(), true);
        assert.equal(shapesJson(h.model.getItems()), after);
    });
});

describe('CanvasFileOperations: 開いたキャンバスからの出力（JS）はsource入り', () => {
    /**
     * 開いたキャンバスに相当する手順を作る（開いて渡されたアイテムを新しいモデルへ入れる）。
     * @param {string} text - 開くテキスト
     * @param {string} name - ファイル名
     * @returns {Promise<object>} 開いた絵を持つ手順
     */
    async function openedSetup(text, name) {
        const h = setup();
        assert.equal(await h.ops.openFile({ name, text }), true);
        return setup(h.opened[0].items);
    }

    /**
     * 出力（JS）して、出力のデータに`source`があり、開いたモデルの作業データと等しいことを確かめる。
     * @param {object} h - 開いた絵を持つ手順
     * @returns {void}
     */
    function assertExportKeepsSource(h) {
        h.ops.exportSprite();
        const data = JSON.parse(CodeExporter.extractSpriteDataText(h.downloads[0].text));
        assert.equal(Object.hasOwn(data, 'source'), true);
        assert.deepStrictEqual(data.source, DocumentSerializer.serialize(h.model.getItems()));
    }

    it('sourceの無いJSを開いて出力（JS）すると、sourceがあり、開いたモデルの作業データと等しい', async (t) => {
        silenceWarn(t);
        const text = withoutSourceText(exportedSource().text);
        assert.equal(text.includes('"source"'), false);
        assertExportKeepsSource(await openedSetup(text, 'old.js'));
    });

    it('source入りのJSを開いて出力（JS）しても、sourceがあり、開いたモデルの作業データと等しい', async (t) => {
        silenceWarn(t);
        const text = exportedSource().text;
        assertExportKeepsSource(await openedSetup(text, 'w.js'));
    });
});
