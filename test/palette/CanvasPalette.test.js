/**
 * 責務：CanvasPaletteを偽の要素で配線し、通知と状態表示の文言・隠した入力欄の配線・行のロックの注入・必須コールバックを検証する。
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

/** 偽のルート要素が解決できるセレクタ。 @type {string[]} */
const SELECTORS = [
    '#canvas-list', '#canvas-notice', '#canvas-open-file-input', '#canvas-import-file-input', '#canvas-underlay-file-input', '#canvas-file-notice'
];

/**
 * 偽のルート要素を作る。`querySelector`は呼ばれたセレクタを記録し、`SELECTORS`以外には`null`を返す。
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
 * 必須のコールバックと規則の関数（`isManageLocked`は常に偽）を作る。
 * @returns {{calls: Object<string, number>, actions: Object<string, Function>}}
 */
function createActions() {
    const calls = {};
    const noop = () => {};
    return {
        calls,
        actions: {
            onOpen: noop,
            onRename: noop,
            onDelete: noop,
            onOpenFile: noop,
            onImportFile: noop,
            onUnderlayFile: noop,
            isManageLocked: () => false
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

describe('CanvasPalette 通知・状態表示の文言と配線', () => {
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

    it('必要な要素がそろえばconsole.warnなしで配線され、隠した入力欄のchangeが配線される', (t) => {
        const { root, warn } = createWired(t);
        assert.equal(warn.mock.callCount(), 0);
        assert.equal(typeof root.elements['#canvas-open-file-input'].listeners.change, 'function');
        assert.equal(typeof root.elements['#canvas-import-file-input'].listeners.change, 'function');
        assert.equal(typeof root.elements['#canvas-underlay-file-input'].listeners.change, 'function');
    });

    it('下絵の入力欄が欠けると、console.warnして配線しない', (t) => {
        const warn = t.mock.method(console, 'warn', () => {});
        const root = createFakeRoot();
        delete root.elements['#canvas-underlay-file-input'];
        const palette = new CanvasPalette(root, createActions().actions);
        assert.equal(warn.mock.callCount(), 1);
        assert.equal(warn.mock.calls[0].arguments[0].includes('#canvas-underlay-file-input'), true);
        assert.doesNotThrow(() => palette.openUnderlayPicker());
        assert.equal(root.elements['#canvas-open-file-input'].listeners.change, undefined);
    });

    it('必須のコールバック（onUnderlayFile）が欠けるとErrorを投げる', (t) => {
        t.mock.method(console, 'warn', () => {});
        const { actions } = createActions();
        delete actions.onUnderlayFile;
        assert.throws(() => new CanvasPalette(createFakeRoot(), actions), /onUnderlayFile/);
    });

    it('消した4つのボタンのidを照会しない', (t) => {
        const { root } = createWired(t);
        for (const selector of ['#canvas-create', '#canvas-export-sprite', '#canvas-open-file', '#canvas-import']) {
            assert.equal(root.queried.includes(selector), false);
        }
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

    it('render：pngExportFailedの文言', (t) => {
        const { palette, root } = createWired(t);
        const notice = root.elements['#canvas-file-notice'];
        palette.render(createState({ fileNotice: { kind: 'pngExportFailed', fileName: null, skippedCount: 0 } }));
        assert.equal(notice.hidden, false);
        assert.equal(notice.textContent, 'PNG（.png）の出力に失敗しました。');
    });

    it('render：下絵の通知2種類の文言', (t) => {
        const { palette, root } = createWired(t);
        const notice = root.elements['#canvas-file-notice'];
        palette.render(createState({ fileNotice: { kind: 'underlayReadFailed', fileName: null, skippedCount: 0 } }));
        assert.equal(notice.hidden, false);
        assert.equal(notice.textContent, '画像を読み込めませんでした。');
        palette.render(createState({ fileNotice: { kind: 'underlaySaveFailed', fileName: null, skippedCount: 0 } }));
        assert.equal(notice.hidden, false);
        assert.equal(notice.textContent, '下絵をブラウザに保存できませんでした。');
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

    it('必須のコールバック（onOpenFile）が欠けるとErrorを投げる', (t) => {
        t.mock.method(console, 'warn', () => {});
        const { actions } = createActions();
        delete actions.onOpenFile;
        assert.throws(() => new CanvasPalette(createFakeRoot(), actions), /onOpenFile/);
    });

    it('isManageLockedが関数でないとErrorを投げる', (t) => {
        t.mock.method(console, 'warn', () => {});
        const { actions } = createActions();
        actions.isManageLocked = true;
        assert.throws(() => new CanvasPalette(createFakeRoot(), actions), /isManageLocked/);
        delete actions.isManageLocked;
        assert.throws(() => new CanvasPalette(createFakeRoot(), actions), /isManageLocked/);
    });
});

describe('CanvasPalette 行のロックは注入のisManageLockedに従う', () => {
    before(() => {
        installGlobal('document', {
            createElement: () => {
                const element = {
                    className: '',
                    dataset: {},
                    disabled: false,
                    textContent: '',
                    title: '',
                    type: '',
                    children: [],
                    classList: { toggle() {} },
                    append(...nodes) { element.children.push(...nodes); }
                };
                return element;
            },
            createDocumentFragment: () => {
                const fragment = { rows: [], appendChild(node) { fragment.rows.push(node); } };
                return fragment;
            }
        });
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

    /**
     * 戻り値を切り替えられる偽の`isManageLocked`を注入したパレットを作り、キャンバス1件の行を描画する。
     * @param {import('node:test').TestContext} t テストコンテキスト
     * @param {boolean} lockedResult `isManageLocked`の戻り値
     * @param {Object} stateOverrides 状態の上書き
     * @returns {{state: Object, args: Array<*>, rows: Array<Object>}} 渡した状態・`isManageLocked`が受けた引数の記録・描画された要素
     */
    function renderOneRow(t, lockedResult, stateOverrides) {
        t.mock.method(console, 'warn', () => {});
        const args = [];
        const { actions } = createActions();
        actions.isManageLocked = (state) => { args.push(state); return lockedResult; };
        const root = createFakeRoot();
        const result = { rows: null };
        root.elements['#canvas-list'].replaceChildren = (fragment) => { result.rows = fragment.rows; };
        const palette = new CanvasPalette(root, actions);
        const state = createState({
            canvases: [{ id: 'c1', name: 'A', updatedAt: 1, isOpen: true }],
            ...stateOverrides
        });
        palette.render(state);
        return { state, args, rows: result.rows };
    }

    it('isManageLockedがrenderに渡した同じ状態で呼ばれ、戻り値が真なら行の3つのボタンは押せない', (t) => {
        const { state, args, rows } = renderOneRow(t, true, {});
        assert.equal(args.length, 1);
        assert.equal(args[0], state);
        assert.equal(rows[0].children.length, 3);
        assert.deepEqual(rows[0].children.map((button) => button.disabled), [true, true, true]);
    });

    it('戻り値が偽なら3つとも押せる。busyが真でも戻り値に従う（式を持たない）', (t) => {
        const { rows } = renderOneRow(t, false, { busy: true });
        assert.deepEqual(rows[0].children.map((button) => button.disabled), [false, false, false]);
    });

    it('canManageが偽でも戻り値が偽なら押せる', (t) => {
        const { rows } = renderOneRow(t, false, { canManage: false, issue: 'unavailable' });
        assert.deepEqual(rows[0].children.map((button) => button.disabled), [false, false, false]);
    });

    it('loadingが真のときは行が作られず、読み込み中の文言が出る', (t) => {
        const { rows } = renderOneRow(t, true, { loading: true });
        assert.equal(rows.length, 1);
        assert.equal(rows[0].textContent, '読み込み中…');
        assert.equal(rows[0].children.length, 0);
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

    it('openUnderlayPicker()は下絵の隠したinputのclick()を1回だけ呼び、ほかの2つのinputは呼ばない', (t) => {
        const { palette, root } = createWired(t);
        palette.openUnderlayPicker();
        assert.equal(root.elements['#canvas-underlay-file-input'].clickCount, 1);
        assert.equal(root.elements['#canvas-open-file-input'].clickCount, 0);
        assert.equal(root.elements['#canvas-import-file-input'].clickCount, 0);
    });

    it('下絵のinputのchangeでonUnderlayFileへファイルを渡し、valueを空にしてblurする。ファイルが無ければ呼ばない', (t) => {
        t.mock.method(console, 'warn', () => {});
        const root = createFakeRoot();
        const received = [];
        const { actions } = createActions();
        actions.onUnderlayFile = (file) => { received.push(file); };
        new CanvasPalette(root, actions);
        const input = root.elements['#canvas-underlay-file-input'];
        const file = { name: 'c.png' };
        input.files = [file];
        input.value = 'c.png';
        input.listeners.change();
        assert.deepEqual(received, [file]);
        assert.equal(input.value, '');
        assert.equal(input.blurCount, 1);
        input.files = [];
        input.listeners.change();
        assert.deepEqual(received, [file]);
    });

    it('2つのメソッドはinputのフォーカスを外さない（blurはchangeのときだけ）', (t) => {
        const { palette, root } = createWired(t);
        palette.openFilePicker();
        palette.openImportPicker();
        assert.equal(root.elements['#canvas-open-file-input'].blurCount, 0);
        assert.equal(root.elements['#canvas-import-file-input'].blurCount, 0);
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
        assert.doesNotThrow(() => palette.openUnderlayPicker());
    });
});
