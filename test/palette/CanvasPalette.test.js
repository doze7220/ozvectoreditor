/**
 * 責務：CanvasPaletteを偽の要素で配線し、出力ボタンが「出力（JS）」の1つであること・通知と状態表示の文言・押せる状態・必須コールバックを検証する。
 * renderが使うdocumentの仮の値をglobalThisへ置き、置いた値はafterで元に戻す。
 */
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { CanvasPalette } from '../../js/palette/CanvasPalette.js';

/** 仮の値を置く前のglobalThisのプロパティの記述子（キー→記述子またはundefined）。 @type {Map<string, PropertyDescriptor|undefined>} */
const savedDescriptors = new Map();

/**
 * globalThisへ値を置く（元の記述子を控える）。
 * @param {string} name プロパティ名
 * @param {*} value 置く値
 */
function installGlobal(name, value) {
    savedDescriptors.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
    Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
}

/**
 * 偽の要素を作る（addEventListenerで受けた関数を記録する素のオブジェクト）。
 * @returns {{listeners: Object<string, Function>, blurCount: number, clickCount: number, disabled: boolean, hidden: boolean, textContent: string, value: string, files: Array, addEventListener: Function, blur: Function, click: Function, replaceChildren: Function}}
 */
function createFakeElement() {
    const element = {
        listeners: {},
        blurCount: 0,
        clickCount: 0,
        disabled: false,
        hidden: false,
        textContent: '',
        value: '',
        files: [],
        addEventListener(type, listener) {
            element.listeners[type] = listener;
        },
        blur() {
            element.blurCount += 1;
        },
        click() {
            element.clickCount += 1;
        },
        replaceChildren() {}
    };
    return element;
}

/** 偽のルート要素が解決できるセレクタ（`#canvas-export`は含めない）。 @type {string[]} */
const SELECTORS = [
    '#canvas-create', '#canvas-list', '#canvas-notice', '#canvas-export-sprite',
    '#canvas-open-file', '#canvas-import', '#canvas-open-file-input', '#canvas-import-file-input', '#canvas-file-notice'
];

/**
 * 偽のルート要素を作る。`querySelector`は呼ばれたセレクタを記録し、`SELECTORS`以外（`#canvas-export`を含む）には`null`を返す。
 * @returns {{queried: string[], elements: Object<string, Object>, querySelector: Function}}
 */
function createFakeRoot() {
    const elements = {};
    for (const selector of SELECTORS) {
        elements[selector] = createFakeElement();
    }
    const root = {
        queried: [],
        elements,
        querySelector(selector) {
            root.queried.push(selector);
            return Object.hasOwn(elements, selector) ? elements[selector] : null;
        }
    };
    return root;
}

/**
 * 必須のコールバックを記録する関数で作る（`onExport`は渡さない）。
 * @returns {{calls: Object<string, number>, actions: Object<string, Function>}}
 */
function createActions() {
    const calls = { onExportSprite: 0 };
    const noop = () => {};
    return {
        calls,
        actions: {
            onOpen: noop,
            onCreate: noop,
            onRename: noop,
            onDelete: noop,
            onExportSprite: () => { calls.onExportSprite += 1; },
            onOpenFile: noop,
            onImportFile: noop
        }
    };
}

/**
 * 配線したパレットと偽のルート要素を作る（`console.warn`は呼ばれた回数を記録する）。
 * @param {import('node:test').TestContext} t テストコンテキスト
 * @returns {{palette: CanvasPalette, root: ReturnType<typeof createFakeRoot>, calls: Object<string, number>, warn: *}}
 */
function createWired(t) {
    const warn = t.mock.method(console, 'warn', () => {});
    const root = createFakeRoot();
    const { actions, calls } = createActions();
    const palette = new CanvasPalette(root, actions);
    return { palette, root, calls, warn };
}

/**
 * 描画に使う最小の状態を作る。
 * @param {Object} [overrides] 上書きする項目
 * @returns {Object} `render`へ渡す状態（`canvases`は空配列）
 */
function createState(overrides = {}) {
    return {
        loading: false,
        busy: false,
        canManage: true,
        openCanvasId: null,
        openCanvasName: null,
        canvases: [],
        issue: null,
        hasSaveProblem: false,
        fileNotice: null,
        ...overrides
    };
}

describe('CanvasPalette 出力のボタンは「出力（JS）」の1つ', () => {
    before(() => {
        installGlobal('document', { createDocumentFragment: () => ({ appendChild() {} }) });
    });

    after(() => {
        for (const [name, descriptor] of savedDescriptors) {
            if (descriptor === undefined) {
                delete globalThis[name];
            } else {
                Object.defineProperty(globalThis, name, descriptor);
            }
        }
        savedDescriptors.clear();
    });

    it('onExportを渡さずに作っても例外にならず、console.warnは呼ばれず配線される', (t) => {
        const { root, warn } = createWired(t);
        assert.equal(warn.mock.callCount(), 0);
        assert.equal(typeof root.elements['#canvas-export-sprite'].listeners.click, 'function');
    });

    it('#canvas-exportを照会せず、#canvas-export-spriteを照会する', (t) => {
        const { root } = createWired(t);
        assert.equal(root.queried.includes('#canvas-export'), false);
        assert.equal(root.queried.includes('#canvas-export-sprite'), true);
    });

    it('出力（JS）のボタンのclickでonExportSpriteが1回呼ばれ、ボタンのフォーカスを外す', (t) => {
        const { root, calls } = createWired(t);
        const button = root.elements['#canvas-export-sprite'];
        button.listeners.click();
        assert.equal(calls.onExportSprite, 1);
        assert.equal(button.blurCount, 1);
    });

    it('render：kindがexportFailedの通知は表示しない', (t) => {
        const { palette, root } = createWired(t);
        palette.render(createState({ fileNotice: { kind: 'exportFailed', fileName: null, skippedCount: 0 } }));
        const notice = root.elements['#canvas-file-notice'];
        assert.equal(notice.hidden, true);
        assert.equal(notice.textContent, '');
    });

    it('render：spriteExportFailedとreadFailedの文言', (t) => {
        const { palette, root } = createWired(t);
        const notice = root.elements['#canvas-file-notice'];
        palette.render(createState({ fileNotice: { kind: 'spriteExportFailed', fileName: null, skippedCount: 0 } }));
        assert.equal(notice.hidden, false);
        assert.equal(notice.textContent, 'JS（.js）の出力に失敗しました。');
        palette.render(createState({ fileNotice: { kind: 'readFailed', fileName: 'a.js', skippedCount: 0 } }));
        assert.equal(notice.hidden, false);
        assert.equal(notice.textContent, 'a.js を読み込めませんでした。本アプリで出力したJS（.js）、または作業ファイル（.ozve.json）か確認してください。');
    });

    it('render：issueのwriteFailedの文言は「出力（JS）」を含み「作業ファイル」を含まない', (t) => {
        const { palette, root } = createWired(t);
        palette.render(createState({ issue: 'writeFailed' }));
        const notice = root.elements['#canvas-notice'];
        assert.equal(notice.hidden, false);
        assert.equal(notice.textContent, '保存に失敗しました。最新の変更は保存されていない可能性があります。「出力（JS）」でファイルに残せます。');
        assert.equal(notice.textContent.includes('出力（JS）'), true);
        assert.equal(notice.textContent.includes('作業ファイル'), false);
    });

    it('render：busyのとき出力（JS）・インポートは押せず、そうでなければ押せる（unavailableでも押せる）', (t) => {
        const { palette, root } = createWired(t);
        const exportButton = root.elements['#canvas-export-sprite'];
        const importButton = root.elements['#canvas-import'];
        palette.render(createState({ busy: true }));
        assert.equal(exportButton.disabled, true);
        assert.equal(importButton.disabled, true);
        palette.render(createState({ canManage: false, issue: 'unavailable' }));
        assert.equal(exportButton.disabled, false);
        assert.equal(importButton.disabled, false);
    });

    it('必須のコールバック（onExportSprite）が欠けるとErrorを投げる', (t) => {
        t.mock.method(console, 'warn', () => {});
        const { actions } = createActions();
        delete actions.onExportSprite;
        assert.throws(() => new CanvasPalette(createFakeRoot(), actions), /onExportSprite/);
    });
});

describe('CanvasPalette ファイルの小窓を開く公開メソッド（メニューから呼ぶ入口）', () => {
    it('openFilePicker()は開くの隠したinputのclick()を1回だけ呼び、インポートのinputは呼ばない', (t) => {
        const { palette, root } = createWired(t);
        palette.openFilePicker();
        assert.equal(root.elements['#canvas-open-file-input'].clickCount, 1);
        assert.equal(root.elements['#canvas-import-file-input'].clickCount, 0);
    });

    it('openImportPicker()はインポートの隠したinputのclick()を1回だけ呼び、開くのinputは呼ばない', (t) => {
        const { palette, root } = createWired(t);
        palette.openImportPicker();
        assert.equal(root.elements['#canvas-import-file-input'].clickCount, 1);
        assert.equal(root.elements['#canvas-open-file-input'].clickCount, 0);
    });

    it('2つのメソッドはボタンのフォーカスを外さず、ボタンのclickも呼ばない', (t) => {
        const { palette, root } = createWired(t);
        palette.openFilePicker();
        palette.openImportPicker();
        assert.equal(root.elements['#canvas-open-file'].blurCount, 0);
        assert.equal(root.elements['#canvas-import'].blurCount, 0);
        assert.equal(root.elements['#canvas-open-file'].clickCount, 0);
        assert.equal(root.elements['#canvas-import'].clickCount, 0);
    });

    it('開くのinputのchangeでonOpenFileへファイルを渡し、valueを空にしてblurする', (t) => {
        const warn = t.mock.method(console, 'warn', () => {});
        const root = createFakeRoot();
        const received = [];
        const { actions } = createActions();
        actions.onOpenFile = (file) => { received.push(file); };
        new CanvasPalette(root, actions);
        assert.equal(warn.mock.callCount(), 0);
        const input = root.elements['#canvas-open-file-input'];
        const file = { name: 'a.ozve.json' };
        input.files = [file];
        input.value = 'a.ozve.json';
        input.listeners.change();
        assert.deepEqual(received, [file]);
        assert.equal(input.value, '');
        assert.equal(input.blurCount, 1);
    });

    it('インポートのinputのchangeでonImportFileへファイルを渡し、valueを空にしてblurする。ファイルが無ければ呼ばない', (t) => {
        t.mock.method(console, 'warn', () => {});
        const root = createFakeRoot();
        const received = [];
        const { actions } = createActions();
        actions.onImportFile = (file) => { received.push(file); };
        new CanvasPalette(root, actions);
        const input = root.elements['#canvas-import-file-input'];
        const file = { name: 'b.js' };
        input.files = [file];
        input.value = 'b.js';
        input.listeners.change();
        assert.deepEqual(received, [file]);
        assert.equal(input.value, '');
        assert.equal(input.blurCount, 1);
        input.files = [];
        input.listeners.change();
        assert.deepEqual(received, [file]);
    });

    it('配線していない（要素が見つからない）ときは例外にならず、何もしない', (t) => {
        t.mock.method(console, 'warn', () => {});
        const { actions } = createActions();
        const palette = new CanvasPalette(null, actions);
        assert.doesNotThrow(() => palette.openFilePicker());
        assert.doesNotThrow(() => palette.openImportPicker());
    });
});
