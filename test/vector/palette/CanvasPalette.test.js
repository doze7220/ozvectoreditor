/**
 * 責務：CanvasPaletteを偽の要素で配線し、通知と状態表示の文言・隠した入力欄の配線・行のロックの注入・必須コールバックを検証する。
 * renderが使うdocumentの仮の値をglobalThisへ置き、置いた値はafterで元に戻す。
 */
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { CanvasPalette, buildEraseUnexportedLead } from '../../../js/vector/palette/CanvasPalette.js';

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
        title: '',
        dataset: {},
        classes: {},
        classList: { toggle(name, force) { element.classes[name] = Boolean(force); } },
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
        replaceChildren(...nodes) { element.children = nodes; },
        setAttribute(name, value) { element.attributes[name] = value; },
        attributes: {},
        style: {},
        children: [],
        contains: () => false,
        getBoundingClientRect: () => ({ left: 10, right: 210, top: 20, bottom: 44, width: 200, height: 24 })
    };
    return element;
}

/** 偽のルート要素が解決できるセレクタ。 @type {string[]} */
const SELECTORS = [
    '#canvas-list', '#canvas-notice', '#canvas-open-file-input', '#canvas-import-file-input', '#canvas-underlay-file-input', '#canvas-file-notice',
    '#canvas-tree-notice', '#canvas-list-add-canvas', '#canvas-list-add-folder',
    '#canvas-project-bar', '#canvas-project-name', '#canvas-project-label', '#canvas-project-export', '#canvas-project-delete',
    '#canvas-project-menu', '#canvas-project-backdrop'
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
        classes: {},
        classList: { toggle(name, force) { root.classes[name] = Boolean(force); } },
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
            onExportCanvas: noop,
            onExportContainer: noop,
            onDelete: noop,
            onSwitchProject: noop,
            onToggle: noop,
            onRenameNode: noop,
            onDeleteNode: noop,
            countProjectCharacters: () => 0,
            countProjectSounds: () => 0,
            describeCanvasUsage: () => '',
            onCreateCanvas: noop,
            onCreateProject: noop,
            onCreateFolder: noop,
            onRowPress: noop,
            consumeSuppressedClick: () => false,
            onOpenFile: noop,
            onImportFile: noop,
            onUnderlayFile: noop,
            isManageLocked: () => false,
            resolveNameEditKey: (key, isComposing) => {
                if (isComposing) {
                    return null;
                }
                return key === 'Enter' ? 'commit' : (key === 'Escape' ? 'cancel' : null);
            },
            isDoublePress: () => false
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
 * 一覧の1行のデータ（`CanvasTreeRow`）を作る。
 * @param {Object} overrides 上書きする項目
 * @returns {Object}
 */
function createRowData(overrides) {
    return {
        id: 'c1', kind: 'canvas', name: 'A', depth: 1, ancestorIds: [], collapsed: false, isEmpty: true,
        isOpen: false, draggable: true, deletable: true, ...overrides
    };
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
        rows: [],
        treeNotice: null,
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
        assert.equal(notice.textContent, 'a.js を読み込めませんでした。本アプリで出力したJS（.js）か確認してください。');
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

    it('render：保存データの消去の失敗の文言', (t) => {
        const { palette, root } = createWired(t);
        const notice = root.elements['#canvas-file-notice'];
        palette.render(createState({ fileNotice: { kind: 'savedDataEraseFailed', fileName: null, skippedCount: 0 } }));
        assert.equal(notice.hidden, false);
        assert.equal(notice.textContent, '保存データを消去できませんでした。');
    });

    it('render：プロジェクトの音の削除の失敗の文言', (t) => {
        const { palette, root } = createWired(t);
        const notice = root.elements['#canvas-file-notice'];
        palette.render(createState({ fileNotice: { kind: 'projectSoundsDeleteFailed', fileName: null, skippedCount: 0 } }));
        assert.equal(notice.hidden, false);
        assert.equal(notice.textContent, 'プロジェクトは削除しましたが、中の音を削除できませんでした。残った音は一番目のプロジェクトに表示されます。');
    });

    it('render：キャラクターのファイルの4つの知らせの文', (t) => {
        const { palette, root } = createWired(t);
        const notice = root.elements['#canvas-file-notice'];
        const expected = {
            characterVersionUnsupported: 'h.js は新しい版のキャラクターのファイルのため、読み込めません。エディタを新しくしてください。',
            characterUnavailable: 'ブラウザに保存できないため、h.js のキャラクターを開けません。',
            characterOpenFailed: 'h.js のキャラクターを開けませんでした。',
            characterNotImportable: 'h.js はキャラクターのファイルのため、キャンバスへインポートできません（「開く」で開けます）。'
        };
        for (const [kind, text] of Object.entries(expected)) {
            palette.render(createState({ fileNotice: { kind, fileName: 'h.js', skippedCount: 0 } }));
            assert.equal(notice.hidden, false);
            assert.equal(notice.textContent, text);
        }
    });

    it('render：zipExportFailedの文言', (t) => {
        const { palette, root } = createWired(t);
        const notice = root.elements['#canvas-file-notice'];
        palette.render(createState({ fileNotice: { kind: 'zipExportFailed', fileName: null, skippedCount: 0 } }));
        assert.equal(notice.hidden, false);
        assert.equal(notice.textContent, 'zipで保存できませんでした。');
    });

    it('render：zipIncompleteの文言（1個・5個は全部、6個以上は5個とほかn個、配列でなければ名前なし）', (t) => {
        const { palette, root } = createWired(t);
        const notice = root.elements['#canvas-file-notice'];
        const head = '読めなかったため、次のキャンバスはzipに全部を入れられませんでした：';
        const cases = [
            [['A'], 'A'],
            [['A', 'B', 'C', 'D', 'E'], 'A、B、C、D、E'],
            [['A', 'B', 'C', 'D', 'E', 'F'], 'A、B、C、D、E、ほか1個'],
            [['A', 'B', 'C', 'D', 'E', 'F', 'G'], 'A、B、C、D、E、ほか2個'],
        ];
        for (const [canvasNames, expected] of cases) {
            palette.render(createState({ fileNotice: { kind: 'zipIncomplete', fileName: null, skippedCount: 0, canvasNames } }));
            assert.equal(notice.hidden, false);
            assert.equal(notice.textContent, head + expected);
        }
        for (const canvasNames of [undefined, 'A', []]) {
            palette.render(createState({ fileNotice: { kind: 'zipIncomplete', fileName: null, skippedCount: 0, canvasNames } }));
            assert.equal(notice.textContent, '');
        }
    });

    it('render：zipIncompleteのキャラクターの文（1個・5個・6個以上のほかn個）と、3つの文が「。」でつながる順', (t) => {
        const { palette, root } = createWired(t);
        const notice = root.elements['#canvas-file-notice'];
        const blockedHead = '同じ名前のキャンバスがあるため書き出せません：';
        const missingHead = '絵が無いため、描かれないパーツがあります：';
        const render = (extra) => palette.render(createState({ fileNotice: { kind: 'zipIncomplete', fileName: null, skippedCount: 0, ...extra } }));
        render({ blockedCharacters: [{ characterName: 'hero', canvasNames: ['a'] }] });
        assert.equal(notice.textContent, `${blockedHead}hero（a）`);
        render({ missingParts: [{ characterName: 'hero', partNames: ['A', 'B', 'C', 'D', 'E'] }, { characterName: 'mage', partNames: ['x'] }] });
        assert.equal(notice.textContent, `${missingHead}hero（A、B、C、D、E）、mage（x）`);
        render({ missingParts: [{ characterName: 'hero', partNames: ['A', 'B', 'C', 'D', 'E', 'F', 'G'] }] });
        assert.equal(notice.textContent, `${missingHead}hero（A、B、C、D、E、ほか2個）`);
        render({ blockedCharacters: [{ characterName: 'hero', canvasNames: ['a', 'A'] }], missingParts: 'x' });
        assert.equal(notice.textContent, `${blockedHead}hero（a、A）`);
        render({
            canvasNames: ['K'],
            blockedCharacters: [{ characterName: 'hero', canvasNames: ['a'] }],
            missingParts: [{ characterName: 'mage', partNames: ['arm'] }]
        });
        assert.equal(
            notice.textContent,
            `読めなかったため、次のキャンバスはzipに全部を入れられませんでした：K。${blockedHead}hero（a）。${missingHead}mage（arm）`
        );
    });

    it('confirmEraseSavedData：2段階の確認（1回目のキャンセルで2回目を出さず、両方OKでtrue。文面）', () => {
        const messages = [];
        let answers = [false];
        installGlobal('window', { confirm: (message) => { messages.push(message); return answers.shift(); } });
        const palette = new CanvasPalette(createFakeRoot(), createActions().actions);
        assert.equal(palette.confirmEraseSavedData(), false);
        assert.equal(messages.length, 1);
        answers = [true, false];
        assert.equal(palette.confirmEraseSavedData(), false);
        assert.equal(messages.length, 3);
        answers = [true, true];
        assert.equal(palette.confirmEraseSavedData(), true);
        assert.equal(messages.length, 5);
        assert.equal(messages[3], 'ブラウザに保存しているキャンバス・キャラクター・音・プロジェクト・フォルダ・下絵・覚えている設定をすべて消去します。必要なプロジェクトは、先に「ファイル」→「開いているプロジェクトをzipで保存する」で、プロジェクトごとに書き出してください。音はzipに入りません（元のファイルを残しておいてください）。消去しますか？');
        assert.equal(messages[4], '本当に消去しますか？この操作は取り消せません。');
    });

    it('confirmEraseSavedData：引数が空なら今の文面のまま。1件以上なら1回目の先頭にbuildEraseUnexportedLeadの戻り値と空行を足す。1回目のキャンセルで2回目を出さない', () => {
        const messages = [];
        let answers = [true, true, true, true, true, false];
        installGlobal('window', { confirm: (message) => { messages.push(message); return answers.shift(); } });
        const palette = new CanvasPalette(createFakeRoot(), createActions().actions);
        palette.confirmEraseSavedData();
        palette.confirmEraseSavedData([]);
        const baseMessage = messages[0];
        assert.equal(messages[2], baseMessage);
        const unexported = [{ projectName: 'P', canvasName: 'A' }, { projectName: 'P', canvasName: 'B' }];
        assert.equal(palette.confirmEraseSavedData(unexported), false);
        assert.equal(messages.length, 6);
        assert.equal(messages[4], `${buildEraseUnexportedLead(unexported)}\n\n${baseMessage}`);
        assert.equal(messages[4].startsWith('編集後に書き出していないキャンバスがあります（2個）。\nP / A\nP / B\n\n'), true);
        assert.equal(messages[5], '本当に消去しますか？この操作は取り消せません。');
        answers = [false];
        assert.equal(palette.confirmEraseSavedData(unexported), false);
        assert.equal(messages.length, 7);
    });

    it('buildEraseUnexportedLead：配列でない・空なら空文字列。1件・10件はほかなし、11件以上は先頭10個とほかm個。引数を書き換えない', () => {
        assert.equal(buildEraseUnexportedLead(undefined), '');
        assert.equal(buildEraseUnexportedLead(null), '');
        assert.equal(buildEraseUnexportedLead('x'), '');
        assert.equal(buildEraseUnexportedLead([]), '');
        const make = (count) => Array.from({ length: count }, (_, i) => ({ projectName: 'P', canvasName: `C${i + 1}` }));
        assert.equal(buildEraseUnexportedLead(make(1)), '編集後に書き出していないキャンバスがあります（1個）。\nP / C1');
        const ten = buildEraseUnexportedLead(make(10)).split('\n');
        assert.equal(ten.length, 11);
        assert.equal(ten[0], '編集後に書き出していないキャンバスがあります（10個）。');
        assert.equal(ten[10], 'P / C10');
        const eleven = make(11);
        const snapshot = JSON.stringify(eleven);
        const lines = buildEraseUnexportedLead(eleven).split('\n');
        assert.equal(lines.length, 12);
        assert.equal(lines[0], '編集後に書き出していないキャンバスがあります（11個）。');
        assert.deepEqual(lines.slice(1, 11), eleven.slice(0, 10).map((e) => `${e.projectName} / ${e.canvasName}`));
        assert.equal(lines[11], 'ほか1個');
        assert.equal(JSON.stringify(eleven), snapshot);
        assert.equal(buildEraseUnexportedLead(make(15)).split('\n').pop(), 'ほか5個');
    });

    it('buildEraseUnexportedLead：キャラクターの段（キャラクターだけ・両方・上限を超える・0件）', () => {
        const makeChars = (count) => Array.from({ length: count }, (_, i) => ({ projectName: 'P', characterName: `H${i + 1}` }));
        const canvases = [{ projectName: 'P', canvasName: 'A' }];
        assert.equal(buildEraseUnexportedLead([], []), '');
        assert.equal(buildEraseUnexportedLead(undefined, undefined), '');
        assert.equal(buildEraseUnexportedLead(canvases, []), '編集後に書き出していないキャンバスがあります（1個）。\nP / A');
        assert.equal(buildEraseUnexportedLead(undefined, makeChars(1)), '編集後に書き出していないキャラクターがあります（1個）。\nP / H1');
        assert.equal(buildEraseUnexportedLead([], 'x'), '');
        assert.equal(
            buildEraseUnexportedLead(canvases, makeChars(2)),
            '編集後に書き出していないキャンバスがあります（1個）。\nP / A\n編集後に書き出していないキャラクターがあります（2個）。\nP / H1\nP / H2'
        );
        const twelve = makeChars(12);
        const snapshot = JSON.stringify(twelve);
        const lines = buildEraseUnexportedLead([], twelve).split('\n');
        assert.equal(lines.length, 12);
        assert.equal(lines[0], '編集後に書き出していないキャラクターがあります（12個）。');
        assert.equal(lines[10], 'P / H10');
        assert.equal(lines[11], 'ほか2個');
        assert.equal(JSON.stringify(twelve), snapshot);
    });

    it('confirmEraseSavedData：キャラクターだけでも1回目の先頭に文面と空行を足す', () => {
        const messages = [];
        let answers = [true, true, true, false];
        installGlobal('window', { confirm: (message) => { messages.push(message); return answers.shift(); } });
        const palette = new CanvasPalette(createFakeRoot(), createActions().actions);
        palette.confirmEraseSavedData();
        const baseMessage = messages[0];
        const characters = [{ projectName: 'P', characterName: 'hero' }];
        assert.equal(palette.confirmEraseSavedData([], characters), false);
        assert.equal(messages[2], `${buildEraseUnexportedLead([], characters)}\n\n${baseMessage}`);
        assert.equal(messages[2].startsWith('編集後に書き出していないキャラクターがあります（1個）。\nP / hero\n\n'), true);
    });

    it('confirmDropFiles：開く／インポートの文面（個数入り）をwindow.confirmへ渡し、結果をそのまま返す', () => {
        const messages = [];
        let answer = true;
        installGlobal('window', { confirm: (message) => { messages.push(message); return answer; } });
        const palette = new CanvasPalette(createFakeRoot(), createActions().actions);
        assert.equal(palette.confirmDropFiles({ count: 11, isImport: false }), true);
        answer = false;
        assert.equal(palette.confirmDropFiles({ count: 12, isImport: true }), false);
        assert.deepEqual(messages, [
            '11個のファイルを開きます。よろしいですか？',
            '12個のファイルを今のキャンバスへインポートします。よろしいですか？'
        ]);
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

    it('必須のコールバック（木の操作・書き出しの📤）が欠けるとErrorを投げる', (t) => {
        t.mock.method(console, 'warn', () => {});
        for (const name of ['onExportCanvas', 'onExportContainer', 'onToggle', 'onRenameNode', 'onDeleteNode', 'countProjectCharacters', 'countProjectSounds', 'describeCanvasUsage', 'onCreateCanvas', 'onCreateProject', 'onCreateFolder', 'onRowPress', 'consumeSuppressedClick']) {
            const { actions } = createActions();
            actions[name] = 'x';
            assert.throws(() => new CanvasPalette(createFakeRoot(), actions), new RegExp(name));
        }
    });

    it('新しい3つの要素のどれかが欠けると、console.warnして配線しない', (t) => {
        const warn = t.mock.method(console, 'warn', () => {});
        for (const selector of ['#canvas-tree-notice', '#canvas-list-add-canvas', '#canvas-list-add-folder']) {
            const root = createFakeRoot();
            delete root.elements[selector];
            const palette = new CanvasPalette(root, createActions().actions);
            assert.equal(root.elements['#canvas-open-file-input'].listeners.change, undefined);
            assert.doesNotThrow(() => palette.render(createState()));
        }
        assert.equal(warn.mock.callCount(), 3);
    });

    it('プロジェクトの行の5つの要素のどれかが欠けると、console.warnして配線しない', (t) => {
        const warn = t.mock.method(console, 'warn', () => {});
        const selectors = ['#canvas-project-bar', '#canvas-project-name', '#canvas-project-label', '#canvas-project-export', '#canvas-project-delete'];
        for (const selector of selectors) {
            const root = createFakeRoot();
            delete root.elements[selector];
            const palette = new CanvasPalette(root, createActions().actions);
            assert.equal(root.elements['#canvas-open-file-input'].listeners.change, undefined);
            assert.doesNotThrow(() => palette.render(createState()));
        }
        assert.equal(warn.mock.callCount(), 5);
    });

    it('render：名前の決まりの知らせ5種類の文言。無ければ非表示', (t) => {
        const { palette, root } = createWired(t);
        const notice = root.elements['#canvas-tree-notice'];
        const cases = [
            [{ kind: 'canvasNameTaken', name: 'a' }, '同じプロジェクトに同じ名前のキャンバスがあります。'],
            [{ kind: 'folderNameTaken', name: 'a' }, '同じ場所に同じ名前のフォルダがあります。'],
            [{ kind: 'projectNameTaken', name: 'a' }, '同じ名前のプロジェクトがあります。'],
            [{ kind: 'moveCanvasNameTaken', name: 'hero' }, '移し先のプロジェクトに同じ名前のキャンバスがあります（hero）。'],
            [{ kind: 'moveFolderNameTaken', name: 'items' }, '移し先に同じ名前のフォルダがあります（items）。']
        ];
        for (const [treeNotice, text] of cases) {
            palette.render(createState({ treeNotice }));
            assert.equal(notice.hidden, false);
            assert.equal(notice.textContent, text);
        }
        palette.render(createState({ treeNotice: null }));
        assert.equal(notice.hidden, true);
        assert.equal(notice.textContent, '');
        palette.render(createState({ treeNotice: { kind: 'unknown', name: 'a' } }));
        assert.equal(notice.hidden, true);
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

    it('resolveNameEditKeyが関数でないとErrorを投げる', (t) => {
        t.mock.method(console, 'warn', () => {});
        const { actions } = createActions();
        actions.resolveNameEditKey = true;
        assert.throws(() => new CanvasPalette(createFakeRoot(), actions), /resolveNameEditKey/);
        delete actions.resolveNameEditKey;
        assert.throws(() => new CanvasPalette(createFakeRoot(), actions), /resolveNameEditKey/);
    });

    it('isDoublePressが関数でないとErrorを投げる', (t) => {
        t.mock.method(console, 'warn', () => {});
        const { actions } = createActions();
        actions.isDoublePress = true;
        assert.throws(() => new CanvasPalette(createFakeRoot(), actions), /isDoublePress/);
        delete actions.isDoublePress;
        assert.throws(() => new CanvasPalette(createFakeRoot(), actions), /isDoublePress/);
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
                    classes: {},
                    style: { values: {}, setProperty(name, value) { element.style.values[name] = value; } },
                    classList: { toggle(name, force) { element.classes[name] = Boolean(force); } },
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
            rows: [createRowData({ id: 'c1', kind: 'canvas', name: 'A', isOpen: true })],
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

describe('CanvasPalette 木の行・操作・帯のボタン', () => {
    before(() => {
        installGlobal('document', {
            activeElement: null,
            addEventListener() {},
            removeEventListener() {},
            createElement: (tag) => {
                const element = {
                    tag,
                    className: '',
                    dataset: {},
                    disabled: false,
                    hidden: false,
                    value: '',
                    textContent: '',
                    title: '',
                    type: '',
                    parent: null,
                    children: [],
                    classes: {},
                    listeners: {},
                    blurCount: 0,
                    focusCount: 0,
                    selectCount: 0,
                    style: { values: {}, setProperty(name, value) { element.style.values[name] = value; } },
                    classList: { toggle(name, force) { element.classes[name] = Boolean(force); } },
                    append(...nodes) {
                        for (const node of nodes) { node.parent = element; }
                        element.children.push(...nodes);
                    },
                    before(...nodes) {
                        const siblings = element.parent.children;
                        for (const node of nodes) { node.parent = element.parent; }
                        siblings.splice(siblings.indexOf(element), 0, ...nodes);
                    },
                    after(...nodes) {
                        const siblings = element.parent.children;
                        for (const node of nodes) { node.parent = element.parent; }
                        siblings.splice(siblings.indexOf(element) + 1, 0, ...nodes);
                    },
                    remove() {
                        if (element.parent) {
                            element.parent.children.splice(element.parent.children.indexOf(element), 1);
                            element.parent = null;
                        }
                    },
                    addEventListener(type, listener) { element.listeners[type] = listener; },
                    blur() { element.blurCount += 1; },
                    focus() { element.focusCount += 1; },
                    select() { element.selectCount += 1; }
                };
                return element;
            },
            createDocumentFragment: () => {
                const fragment = { rows: [], appendChild(node) { fragment.rows.push(node); } };
                return fragment;
            }
        });
        installGlobal('Element', class {});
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

    const TREE_ROWS = [
        createRowData({ id: 'folder-1', kind: 'folder', name: 'F', depth: 0, collapsed: true, isEmpty: false }),
        createRowData({ id: 'folder-2', kind: 'folder', name: 'G', depth: 1, collapsed: false, isEmpty: true }),
        createRowData({ id: 'c1', kind: 'canvas', name: 'A', depth: 1, isOpen: true })
    ];

    /**
     * `renderTree`が注入する既定の`isDoublePress`の戻り値（名前の欄を出す補助が、押下を1回だけダブルクリックと見分けさせるために真にする）。
     * @type {boolean}
     */
    let forceDoublePress = false;

    /** 開いているプロジェクト（上のプロジェクトの行の元。`CanvasLibraryState.project`）。 */
    const PROJECT = { id: 'project-1', name: 'P', deletable: false };

    /**
     * 木の行を描画したパレットを作る（`replaceChildren`で受けた行を返す）。
     * @param {import('node:test').TestContext} t テストコンテキスト
     * @param {Object} actionOverrides 注入するコールバックの上書き
     * @param {Object} stateOverrides 状態の上書き
     * @returns {{palette: CanvasPalette, root: Object, rows: Array<Object>}}
     */
    function renderTree(t, actionOverrides = {}, stateOverrides = {}) {
        t.mock.method(console, 'warn', () => {});
        const { actions } = createActions();
        actions.isDoublePress = () => forceDoublePress;
        Object.assign(actions, actionOverrides);
        const root = createFakeRoot();
        const result = { rows: null };
        const list = root.elements['#canvas-list'];
        list.replaceChildren = (fragment) => {
            result.rows = fragment.rows;
            list.children = fragment.rows;
            for (const row of fragment.rows) { row.parent = list; }
        };
        const palette = new CanvasPalette(root, actions);
        palette.render(createState({ rows: TREE_ROWS, project: PROJECT, ...stateOverrides }));
        return { palette, root, rows: result.rows };
    }

    /**
     * 行の中のボタンを押したことにして、一覧のclickの委譲を呼ぶ。
     * @param {Object} root 偽のルート要素
     * @param {Object} row 押す行の要素
     * @param {string} action 押すボタンの`data-action`
     * @param {number} [index] 同じ`data-action`が複数あるときの順番
     */
    function pressButton(root, row, action, index = 0) {
        const button = row.children.filter((child) => child.dataset?.action === action)[index];
        const ElementClass = globalThis.Element;
        const target = Object.assign(new ElementClass(), {
            closest: (selector) => (selector.startsWith('button') ? button : row)
        });
        button.closest = () => row;
        root.elements['#canvas-list'].contains = () => true;
        root.elements['#canvas-list'].listeners.click({ target });
        return button;
    }

    it('行の種類ごとのボタン・data-action・深さ・字下げの変数', (t) => {
        const { rows } = renderTree(t);
        assert.equal(rows.length, 3);
        const [folder, emptyFolder, canvas] = rows;
        assert.deepEqual(folder.children.map((c) => c.dataset?.action ?? c.className), ['toggle', 'item-row-folder-icon', 'toggle', 'export', 'delete']);
        assert.deepEqual(canvas.children.map((c) => c.dataset.action), ['open', 'export', 'delete']);
        assert.deepEqual(rows.map((r) => r.style.values['--canvas-row-depth']), ['0', '1', '1']);
        assert.deepEqual(rows.map((r) => r.dataset.nodeKind), ['folder', 'folder', 'canvas']);
        assert.deepEqual(rows.map((r) => r.dataset.nodeId), ['folder-1', 'folder-2', 'c1']);
        assert.equal(canvas.classes.current, true);
        assert.equal(folder.classes.current, false);
        assert.equal(folder.children[0].textContent, '▸');
        assert.equal(emptyFolder.children[0].textContent, '▾');
        assert.equal(folder.children[0].classes['is-collapsed'], true);
        assert.equal(emptyFolder.children[0].classes['is-collapsed'], false);
        assert.equal(folder.children[0].classes['is-empty'], false);
        assert.equal(emptyFolder.children[0].classes['is-empty'], true);
        assert.equal(folder.children[2].textContent, 'F');
        assert.equal(folder.children[2].title, 'F');
        assert.deepEqual(folder.children.slice(3).map((c) => [c.textContent, c.title]), [['📤', 'zipで書き出す'], ['🗑', '削除']]);
        assert.deepEqual(canvas.children.slice(1).map((c) => [c.textContent, c.title]), [['📤', 'JS（.js）で書き出す'], ['🗑', '削除']]);
    });

    it('書き出していない変更の印：キャンバスの名前のボタンだけ「*名前」とis-unexported（titleは名前のまま）。名前の欄の初めの値に*は無い', (t) => {
        const { rows, root } = renderTree(t, {}, { rows: [
            createRowData({ id: 'folder-1', kind: 'folder', name: 'F', depth: 0, unexported: false }),
            createRowData({ id: 'c1', name: 'A', unexported: true }),
            createRowData({ id: 'c2', name: 'B', unexported: false })
        ] });
        const marked = rows[1].children[0];
        assert.equal(marked.textContent, '*A');
        assert.equal(marked.title, 'A');
        assert.equal(marked.className.split(' ').includes('is-unexported'), true);
        const plain = rows[2].children[0];
        assert.equal(plain.textContent, 'B');
        assert.equal(plain.className, 'tool-btn canvas-row-open');
        assert.equal(rows[0].children[2].textContent, 'F');
        assert.equal(rows[0].children[2].className, 'tool-btn canvas-row-open');
        const input = openNameEdit(root, rows[1]);
        assert.equal(input.value, 'A');
    });

    it('ロック中も三角とフォルダの名前は押せ、開く・📤・🗑・帯のボタンは押せない', (t) => {
        const { rows, root } = renderTree(t, { isManageLocked: () => true });
        for (const row of rows.slice(0, 2)) {
            assert.equal(row.children[0].disabled, false);
            assert.equal(row.children[2].disabled, false);
            assert.equal(row.children[3].disabled, true);
            assert.equal(row.children[4].disabled, true);
        }
        assert.deepEqual(rows[2].children.map((c) => c.disabled), [true, true, true]);
        assert.equal(root.elements['#canvas-list-add-canvas'].disabled, true);
        assert.equal(root.elements['#canvas-list-add-folder'].disabled, true);
    });

    it('ロックされていなくても、deletableが偽の🗑だけ押せない。帯のボタンは押せる', (t) => {
        const { rows, root } = renderTree(t, {}, { rows: [
            createRowData({ id: 'folder-1', kind: 'folder', name: 'F', depth: 0, deletable: false }),
            ...TREE_ROWS.slice(1)
        ] });
        assert.equal(rows[0].children[4].disabled, true);
        assert.equal(rows[0].children[3].disabled, false);
        assert.equal(rows[1].children[4].disabled, false);
        assert.equal(rows[2].children[2].disabled, false);
        assert.equal(root.elements['#canvas-list-add-canvas'].disabled, false);
        assert.equal(root.elements['#canvas-list-add-folder'].disabled, false);
    });

    it('三角・名前（フォルダ）でonToggle、キャンバスの名前でonOpen', (t) => {
        const calls = [];
        const { rows, root } = renderTree(t, {
            onToggle: (id) => calls.push(['toggle', id]),
            onOpen: (id) => calls.push(['open', id])
        });
        pressButton(root, rows[0], 'toggle', 0);
        pressButton(root, rows[0], 'toggle', 1);
        pressButton(root, rows[2], 'open');
        assert.deepEqual(calls, [['toggle', 'folder-1'], ['toggle', 'folder-1'], ['open', 'c1']]);
    });

    /**
     * 一覧の行の名前をダブルクリックして名前の欄を出す（欄の要素は名前のボタンの直後の子）。
     * `renderTree`の既定の`isDoublePress`を押下1回だけ真にして、名前の押下と`mouseup`を送る（`isDoublePress`を上書きしたパレットでは使えない）。
     * @param {Object} root 偽のルート要素
     * @param {Object} row 行の要素
     * @returns {Object|undefined} 出た欄の偽の要素（出なければ`undefined`）
     */
    function openNameEdit(root, row) {
        forceDoublePress = true;
        try {
            pressName(root, row);
        } finally {
            forceDoublePress = false;
        }
        releaseOn(root, row);
        return row.children.find((child) => child.className === 'canvas-row-name-input');
    }

    /**
     * 欄へキー入力を送る。
     * @param {Object} input 欄の偽の要素
     * @param {string} key `KeyboardEvent.key`
     * @param {boolean} [isComposing] 変換中か
     * @returns {{key: string, isComposing: boolean, prevented: number, stopped: number}} 渡したイベント
     */
    function pressKey(input, key, isComposing = false) {
        const event = {
            key, isComposing, prevented: 0, stopped: 0,
            preventDefault() { event.prevented += 1; },
            stopPropagation() { event.stopped += 1; }
        };
        input.listeners.keydown(event);
        return event;
    }

    it('名前のダブルクリック：欄が出る（今の名前・名前のボタンはhidden・直後に入る・focus・select）。Enterで未加工の文字列のままonRename／onRenameNode、欄が除かれ名前のボタンが戻る', (t) => {
        const calls = [];
        const { rows, root } = renderTree(t, {
            onRename: (id, name) => calls.push(['rename', id, name]),
            onRenameNode: (id, name) => calls.push(['renameNode', id, name])
        });
        const folderInput = openNameEdit(root, rows[0]);
        assert.equal(folderInput.tag, 'input');
        assert.equal(folderInput.type, 'text');
        assert.equal(folderInput.spellcheck, false);
        assert.equal(folderInput.autocomplete, 'off');
        assert.equal(folderInput.value, 'F');
        assert.equal('maxlength' in folderInput, false);
        assert.equal(folderInput.focusCount, 1);
        assert.equal(folderInput.selectCount, 1);
        const folderName = rows[0].children[2];
        assert.equal(folderName.hidden, true);
        assert.equal(rows[0].children.indexOf(folderInput), 3);
        folderInput.value = '  new F  ';
        const event = pressKey(folderInput, 'Enter');
        assert.equal(event.prevented, 1);
        assert.equal(event.stopped, 1);
        assert.deepEqual(calls, [['renameNode', 'folder-1', '  new F  ']]);
        assert.equal(rows[0].children.includes(folderInput), false);
        assert.equal(folderName.hidden, false);

        const canvasInput = openNameEdit(root, rows[2]);
        assert.equal(canvasInput.value, 'A');
        assert.equal(rows[2].children.indexOf(canvasInput), 1);
        canvasInput.value = 'B';
        pressKey(canvasInput, 'Enter');
        assert.deepEqual(calls, [['renameNode', 'folder-1', '  new F  '], ['rename', 'c1', 'B']]);
    });

    it('欄：Escで何も呼ばず欄を除く（preventDefault・stopPropagation）。blurで確定し、確定・取りやめの後のblurでは二重に呼ばない', (t) => {
        const calls = [];
        const { rows, root } = renderTree(t, { onRename: (id, name) => calls.push(['rename', id, name]) });
        const first = openNameEdit(root, rows[2]);
        first.value = 'x';
        const esc = pressKey(first, 'Escape');
        assert.equal(esc.prevented, 1);
        assert.equal(esc.stopped, 1);
        first.listeners.blur();
        assert.deepEqual(calls, []);
        assert.equal(rows[2].children[0].hidden, false);

        const second = openNameEdit(root, rows[2]);
        second.value = 'y';
        second.listeners.blur();
        assert.deepEqual(calls, [['rename', 'c1', 'y']]);
        second.listeners.blur();
        assert.deepEqual(calls, [['rename', 'c1', 'y']]);

        const third = openNameEdit(root, rows[2]);
        pressKey(third, 'Enter');
        third.listeners.blur();
        assert.equal(calls.length, 2);
    });

    it('欄：isComposingのEnter・Esc、ほかのキーでは何も起きない', (t) => {
        const calls = [];
        const { rows, root } = renderTree(t, { onRename: (id, name) => calls.push([id, name]) });
        const input = openNameEdit(root, rows[2]);
        const keys = [pressKey(input, 'Enter', true), pressKey(input, 'Escape', true), pressKey(input, 'a'), pressKey(input, 'Tab')];
        for (const event of keys) {
            assert.equal(event.prevented, 0);
            assert.equal(event.stopped, 0);
        }
        assert.deepEqual(calls, []);
        assert.equal(rows[2].children.includes(input), true);
        assert.equal(rows[2].children[0].hidden, true);
    });

    it('欄：編集中に別の行の名前をダブルクリックすると先に確定する。ロック中は出ない', (t) => {
        const calls = [];
        const { rows, root } = renderTree(t, { onRename: (id, name) => calls.push(['rename', id, name]), onRenameNode: (id, name) => calls.push(['renameNode', id, name]) });
        const first = openNameEdit(root, rows[2]);
        first.value = 'edited';
        const second = openNameEdit(root, rows[0]);
        assert.deepEqual(calls, [['rename', 'c1', 'edited']]);
        assert.equal(rows[2].children.includes(first), false);
        assert.equal(rows[0].children.includes(second), true);

        const locked = renderTree(t, { isManageLocked: () => true });
        // ロック中は名前のダブルクリックでも欄は出ない
        assert.equal(openNameEdit(locked.root, locked.rows[2]), undefined);
        assert.equal(openNameEdit(locked.root, locked.rows[0]), undefined);
    });

    it('render：編集中の行があれば同じ欄・同じ行の要素が残り（除かれず入れ直されず）、ほかの行は新しく作られ並びどおり。入力中の文字は残る', (t) => {
        const { palette, rows, root } = renderTree(t);
        const list = root.elements['#canvas-list'];
        // 一覧の子の配列（rows）は偽の要素の中で書き換わるので、先に控える
        const [oldFirst, , keptRow] = rows;
        const input = openNameEdit(root, keptRow);
        input.value = 'typing';
        const removed = [];
        const keptRemove = keptRow.remove;
        keptRow.remove = () => { removed.push('kept'); keptRemove(); };
        const newRows = [
            createRowData({ id: 'folder-1', kind: 'folder', name: 'F2', depth: 0, collapsed: false, isEmpty: false }),
            createRowData({ id: 'c1', kind: 'canvas', name: 'A2', depth: 2, isOpen: false }),
            createRowData({ id: 'c2', kind: 'canvas', name: 'N', depth: 0 })
        ];
        palette.render(createState({ rows: newRows, project: PROJECT }));
        assert.deepEqual(removed, []);
        assert.equal(list.children.length, 3);
        assert.equal(list.children[1], keptRow);
        assert.deepEqual(list.children.map((r) => r.dataset.nodeId), ['folder-1', 'c1', 'c2']);
        assert.notEqual(list.children[0], oldFirst);
        assert.equal(keptRow.children.includes(input), true);
        assert.equal(input.value, 'typing');
        assert.equal(keptRow.classes.current, false);
        assert.equal(keptRow.style.values['--canvas-row-depth'], '2');
        const newName = keptRow.children[0];
        assert.equal(newName.textContent, 'A2');
        assert.equal(newName.hidden, true);
        assert.deepEqual(keptRow.children.map((c) => c.dataset?.action ?? 'input'), ['open', 'input', 'export', 'delete']);
        // 確定すると新しい名前のボタンが戻る
        pressKey(input, 'Enter');
        assert.equal(newName.hidden, false);
    });

    it('render：編集中の行が無くなる・loadingなら、欄を除き何も呼ばない。名前のボタンは戻らなくてよい（行ごと作り直す）', (t) => {
        const calls = [];
        const { palette, rows, root } = renderTree(t, { onRename: () => calls.push('rename'), onRenameNode: () => calls.push('renameNode') });
        const list = root.elements['#canvas-list'];
        const input = openNameEdit(root, rows[2]);
        palette.render(createState({ rows: TREE_ROWS.slice(0, 2), project: PROJECT }));
        assert.deepEqual(calls, []);
        assert.equal(rows[2].children.includes(input), false);
        assert.equal(list.children.length, 2);
        input.listeners.blur();
        assert.deepEqual(calls, []);

        palette.render(createState({ rows: TREE_ROWS, project: PROJECT }));
        const row = list.children[2];
        const input2 = openNameEdit(root, row);
        palette.render(createState({ loading: true, rows: [], project: PROJECT }));
        assert.deepEqual(calls, []);
        assert.equal(row.children.includes(input2), false);
        input2.listeners.blur();
        assert.deepEqual(calls, []);
    });

    /**
     * プロジェクトの名前のボタンをダブルクリックして欄を出す（偽の名前のボタンに`after`を足して欄を受ける。`renderTree`の既定の`isDoublePress`を押下1回だけ真にする）。
     * @param {Object} root 偽のルート要素
     * @returns {{input: Object, nameButton: Object, placed: Array<Object>}} 欄と名前のボタンと入れた欄の並び
     */
    function openProjectNameEdit(root) {
        const nameButton = root.elements['#canvas-project-name'];
        const placed = [];
        nameButton.after = (input) => placed.push(input);
        forceDoublePress = true;
        try {
            nameButton.listeners.mousedown({ button: 0, timeStamp: 100, clientX: 3, clientY: 4, preventDefault() {} });
        } finally {
            forceDoublePress = false;
        }
        return { input: placed[0], nameButton, placed };
    }

    it('プロジェクトの名前のダブルクリック：欄が出て（今の名前・名前のボタンはhidden）、Enterで未加工のままonRenameNode(projectId, text)、Escは呼ばない', (t) => {
        const calls = [];
        const { root } = renderTree(t, { onRenameNode: (id, name) => calls.push(['renameNode', id, name]) });
        const { input, nameButton, placed } = openProjectNameEdit(root);
        assert.equal(placed.length, 1);
        assert.equal(input.className, 'canvas-row-name-input');
        assert.equal(input.value, 'P');
        assert.equal(nameButton.hidden, true);
        assert.equal(input.focusCount, 1);
        assert.equal(input.selectCount, 1);
        input.value = ' Q ';
        pressKey(input, 'Enter');
        assert.deepEqual(calls, [['renameNode', 'project-1', ' Q ']]);
        assert.equal(nameButton.hidden, false);
        const second = openProjectNameEdit(root);
        pressKey(second.input, 'Escape');
        assert.equal(calls.length, 1);
        assert.equal(second.nameButton.hidden, false);
    });

    it('プロジェクトの名前のダブルクリック：ロック中・projectがnullでは欄が出ない', (t) => {
        const locked = renderTree(t, { isManageLocked: () => true });
        assert.equal(openProjectNameEdit(locked.root).placed.length, 0);
        const none = renderTree(t, {}, { project: null });
        assert.equal(openProjectNameEdit(none.root).placed.length, 0);
    });

    it('render：プロジェクトの編集中にprojectがnull・別の識別子なら確定せずに終える。同じ識別子なら欄が残る', (t) => {
        const calls = [];
        const { palette, root } = renderTree(t, { onRenameNode: () => calls.push('renameNode') });
        const same = openProjectNameEdit(root);
        palette.render(createState({ rows: TREE_ROWS, project: { id: 'project-1', name: 'P3', deletable: false } }));
        assert.equal(same.nameButton.hidden, true);
        same.input.listeners.blur();
        assert.deepEqual(calls, ['renameNode']);

        const other = openProjectNameEdit(root);
        palette.render(createState({ rows: TREE_ROWS, project: { id: 'project-9', name: 'Z', deletable: false } }));
        assert.equal(other.nameButton.hidden, false);
        other.input.listeners.blur();
        assert.deepEqual(calls, ['renameNode']);

        const third = openProjectNameEdit(root);
        palette.render(createState({ rows: TREE_ROWS, project: null }));
        assert.equal(third.nameButton.hidden, false);
        third.input.listeners.blur();
        assert.deepEqual(calls, ['renameNode']);
    });

    it('promptCanvasName：window.prompt の文言と初めの値を渡し、結果をそのまま返す', (t) => {
        const prompts = [];
        let answer = 'hero 2';
        installGlobal('window', {
            prompt: (message, initial) => { prompts.push([message, initial]); return answer; },
            confirm: () => true
        });
        const { palette } = renderTree(t, {});
        assert.equal(palette.promptCanvasName('hero 2'), 'hero 2');
        answer = null;
        assert.equal(palette.promptCanvasName('x'), null);
        assert.deepEqual(prompts, [['キャンバス名を入力してください', 'hero 2'], ['キャンバス名を入力してください', 'x']]);
    });

    it('🗑：種類ごとのconfirmの文言、OKでonDelete／onDeleteNode、キャンセルでは呼ばない', (t) => {
        const calls = [];
        const messages = [];
        let answer = true;
        installGlobal('window', {
            prompt: () => null,
            confirm: (message) => { messages.push(message); return answer; }
        });
        const { rows, root } = renderTree(t, {
            onDelete: (id) => calls.push(['delete', id]),
            onDeleteNode: (id) => calls.push(['deleteNode', id])
        });
        pressButton(root, rows[0], 'delete');
        pressButton(root, rows[2], 'delete');
        answer = false;
        pressButton(root, rows[0], 'delete');
        assert.deepEqual(messages, [
            'フォルダ「F」を中身ごと削除しますか？この操作は取り消せません。',
            'キャンバス「A」を削除しますか？この操作は取り消せません。',
            'フォルダ「F」を中身ごと削除しますか？この操作は取り消せません。'
        ]);
        assert.deepEqual(calls, [['deleteNode', 'folder-1'], ['delete', 'c1']]);
    });

    it('キャンバス・フォルダの🗑：describeCanvasUsageの文を「削除しますか？」の後・「この操作は取り消せません。」の前に入れ、行の識別子を渡す。空なら今の文のまま', (t) => {
        const calls = [];
        const messages = [];
        installGlobal('window', {
            prompt: () => null,
            confirm: (message) => { messages.push(message); return true; }
        });
        let note = 'キャラクター「a」「b」で使っています。';
        const { rows, root } = renderTree(t, {
            describeCanvasUsage: (id) => { calls.push(id); return note; }
        });
        pressButton(root, rows[0], 'delete');
        pressButton(root, rows[2], 'delete');
        note = '';
        pressButton(root, rows[2], 'delete');
        assert.deepEqual(messages, [
            'フォルダ「F」を中身ごと削除しますか？キャラクター「a」「b」で使っています。この操作は取り消せません。',
            'キャンバス「A」を削除しますか？キャラクター「a」「b」で使っています。この操作は取り消せません。',
            'キャンバス「A」を削除しますか？この操作は取り消せません。'
        ]);
        assert.deepEqual(calls, ['folder-1', 'c1', 'c1']);
    });

    it('プロジェクトの🗑：describeCanvasUsageは呼ばず、文は変わらない', (t) => {
        const calls = [];
        const messages = [];
        installGlobal('window', {
            prompt: () => null,
            confirm: (message) => { messages.push(message); return true; }
        });
        const { root } = renderTree(t, {
            describeCanvasUsage: () => { calls.push('usage'); return 'X'; }
        }, { project: { id: 'project-2', name: 'P2', deletable: true } });
        root.elements['#canvas-project-delete'].listeners.click();
        assert.deepEqual(calls, []);
        assert.deepEqual(messages, ['プロジェクト「P2」を中身ごと削除しますか？この操作は取り消せません。']);
    });

    it('プロジェクトの行：名前をtextContentとtitleで出し、nullなら空・data-node-idなし・3つのボタンは押せない', (t) => {
        const { palette, root } = renderTree(t);
        const bar = root.elements['#canvas-project-bar'];
        assert.equal(root.elements['#canvas-project-label'].textContent, 'P');
        assert.equal(root.elements['#canvas-project-name'].title, 'P');
        assert.equal(bar.dataset.nodeId, 'project-1');
        assert.equal(root.elements['#canvas-project-name'].disabled, false);
        assert.equal(root.elements['#canvas-project-export'].disabled, false);
        assert.equal(root.elements['#canvas-project-delete'].disabled, true);
        palette.render(createState({ loading: true, project: null }));
        assert.equal(root.elements['#canvas-project-label'].textContent, '');
        assert.equal(root.elements['#canvas-project-name'].title, '');
        assert.equal(Object.hasOwn(bar.dataset, 'nodeId'), false);
        for (const selector of ['#canvas-project-name', '#canvas-project-export', '#canvas-project-delete']) {
            assert.equal(root.elements[selector].disabled, true);
        }
    });

    it('プロジェクトの行：ロック中は📤・🗑が押せず名前のボタンは押せる。deletableが真なら🗑は押せる', (t) => {
        const locked = renderTree(t, { isManageLocked: () => true }, { project: { id: 'p', name: 'P', deletable: true } });
        assert.equal(locked.root.elements['#canvas-project-name'].disabled, false);
        assert.equal(locked.root.elements['#canvas-project-export'].disabled, true);
        assert.equal(locked.root.elements['#canvas-project-delete'].disabled, true);
        const open = renderTree(t, {}, { project: { id: 'p', name: 'P', deletable: true } });
        assert.equal(open.root.elements['#canvas-project-export'].disabled, false);
        assert.equal(open.root.elements['#canvas-project-delete'].disabled, false);
    });

    it('プロジェクトの行の🗑：確認の文言、OKでonDeleteNode(projectId)、キャンセルでは呼ばない。deletableが偽なら確認も出さない', (t) => {
        const calls = [];
        const messages = [];
        let answer = true;
        installGlobal('window', {
            prompt: () => null,
            confirm: (message) => { messages.push(message); return answer; }
        });
        const { root } = renderTree(t, { onDeleteNode: (id) => calls.push(['deleteNode', id]) }, { project: { id: 'project-2', name: 'P2', deletable: true } });
        const button = root.elements['#canvas-project-delete'];
        button.listeners.click();
        answer = false;
        button.listeners.click();
        assert.deepEqual(messages, [
            'プロジェクト「P2」を中身ごと削除しますか？この操作は取り消せません。',
            'プロジェクト「P2」を中身ごと削除しますか？この操作は取り消せません。'
        ]);
        assert.deepEqual(calls, [['deleteNode', 'project-2']]);
        const undeletable = renderTree(t, { onDeleteNode: (id) => calls.push(['deleteNode', id]) });
        undeletable.root.elements['#canvas-project-delete'].listeners.click();
        assert.equal(messages.length, 2);
        assert.equal(calls.length, 1);
    });

    it('プロジェクトの🗑：確認の前にcountProjectCharactersを呼び、1件以上なら「キャラクター n件も消えます。」を足し、0件なら足さない', (t) => {
        const calls = [];
        const messages = [];
        installGlobal('window', {
            prompt: () => null,
            confirm: (message) => { messages.push(message); return true; }
        });
        let count = 3;
        const { root } = renderTree(t, {
            countProjectCharacters: (id) => { calls.push(['count', id]); return count; },
            onDeleteNode: (id) => calls.push(['deleteNode', id])
        }, { project: { id: 'project-2', name: 'P2', deletable: true } });
        root.elements['#canvas-project-delete'].listeners.click();
        count = 0;
        root.elements['#canvas-project-delete'].listeners.click();
        assert.deepEqual(messages, [
            'プロジェクト「P2」を中身ごと削除しますか？キャラクター 3件も消えます。この操作は取り消せません。',
            'プロジェクト「P2」を中身ごと削除しますか？この操作は取り消せません。'
        ]);
        assert.deepEqual(calls, [['count', 'project-2'], ['deleteNode', 'project-2'], ['count', 'project-2'], ['deleteNode', 'project-2']]);
    });

    it('プロジェクトの🗑：countProjectCharactersがnullなら確認も削除も呼ばない', (t) => {
        const calls = [];
        installGlobal('window', {
            prompt: () => null,
            confirm: () => { calls.push('confirm'); return true; }
        });
        const { root } = renderTree(t, {
            countProjectCharacters: () => null,
            onDeleteNode: (id) => calls.push(['deleteNode', id])
        }, { project: { id: 'project-2', name: 'P2', deletable: true } });
        root.elements['#canvas-project-delete'].listeners.click();
        assert.deepEqual(calls, []);
    });

    it('プロジェクトの🗑：キャラクターと音の数を並べ、0件の物は出さない', (t) => {
        const messages = [];
        installGlobal('window', {
            /**
             * 名前の入力は使わない。
             * @returns {null}
             */
            prompt: () => null,
            /**
             * 文を記録して取りやめる。
             * @param {string} message 確認の文
             * @returns {boolean}
             */
            confirm: (message) => { messages.push(message); return false; }
        });
        let counts = [0, 0];
        const { root } = renderTree(t, {
            /**
             * キャラクターの数を返す。
             * @returns {number}
             */
            countProjectCharacters: () => counts[0],
            /**
             * 音の数を返す。
             * @returns {number}
             */
            countProjectSounds: () => counts[1]
        }, { project: { id: 'project-2', name: 'P2', deletable: true } });
        for (const next of [[2, 0], [0, 5], [2, 5], [0, 0]]) {
            counts = next;
            root.elements['#canvas-project-delete'].listeners.click();
        }
        assert.deepEqual(messages, [
            'プロジェクト「P2」を中身ごと削除しますか？キャラクター 2件も消えます。この操作は取り消せません。',
            'プロジェクト「P2」を中身ごと削除しますか？音 5件も消えます。この操作は取り消せません。',
            'プロジェクト「P2」を中身ごと削除しますか？キャラクター 2件・音 5件も消えます。この操作は取り消せません。',
            'プロジェクト「P2」を中身ごと削除しますか？この操作は取り消せません。'
        ]);
    });

    it('プロジェクトの🗑：countProjectSoundsがnullなら確認も削除も呼ばない', (t) => {
        const calls = [];
        installGlobal('window', {
            /**
             * 名前の入力は使わない。
             * @returns {null}
             */
            prompt: () => null,
            /**
             * 呼ばれたことを記録する。
             * @returns {boolean}
             */
            confirm: () => { calls.push('confirm'); return true; }
        });
        const { root } = renderTree(t, {
            /**
             * キャラクターの数を返す。
             * @returns {number}
             */
            countProjectCharacters: () => 3,
            /**
             * 数えられない状態を返す。
             * @returns {null}
             */
            countProjectSounds: () => null,
            /**
             * 削除の呼び出しを記録する。
             * @param {string} id 識別子
             * @returns {number}
             */
            onDeleteNode: (id) => calls.push(['deleteNode', id])
        }, { project: { id: 'project-2', name: 'P2', deletable: true } });
        root.elements['#canvas-project-delete'].listeners.click();
        assert.deepEqual(calls, []);
    });

    it('フォルダ・キャンバスの🗑：countProjectCharacters・countProjectSoundsを呼ばない', (t) => {
        const calls = [];
        installGlobal('window', {
            prompt: () => null,
            confirm: () => true
        });
        const { rows, root } = renderTree(t, {
            countProjectCharacters: () => { calls.push('count'); return 5; },
            countProjectSounds: () => { calls.push('soundCount'); return 5; },
            onDelete: (id) => calls.push(['delete', id]),
            onDeleteNode: (id) => calls.push(['deleteNode', id])
        });
        pressButton(root, rows[0], 'delete');
        pressButton(root, rows[2], 'delete');
        assert.deepEqual(calls, [['deleteNode', 'folder-1'], ['delete', 'c1']]);
    });

    it('プロジェクトの行の📤・🗑：projectがnullなら何も呼ばない', (t) => {
        const calls = [];
        installGlobal('window', {
            prompt: () => { calls.push('prompt'); return 'x'; },
            confirm: () => { calls.push('confirm'); return true; }
        });
        const { root } = renderTree(t, { onExportContainer: () => calls.push('exportContainer') }, { project: null });
        root.elements['#canvas-project-export'].listeners.click();
        root.elements['#canvas-project-delete'].listeners.click();
        assert.deepEqual(calls, []);
    });

    it('プロジェクトの行の📤：clickでblurしてからonExportContainer(projectId)を呼ぶ', (t) => {
        const calls = [];
        const { root } = renderTree(t, { onExportContainer: (id) => calls.push(['exportContainer', id]) });
        const button = root.elements['#canvas-project-export'];
        assert.equal(button.disabled, false);
        button.listeners.click();
        assert.equal(button.blurCount, 1);
        assert.deepEqual(calls, [['exportContainer', 'project-1']]);
    });

    it('📤：キャンバスの行はonExportCanvas(id)、フォルダの行はonExportContainer(id)を呼び、blurする。戻り値は待たない', (t) => {
        const calls = [];
        const { rows, root } = renderTree(t, {
            onExportCanvas: (id) => { calls.push(['exportCanvas', id]); return new Promise(() => {}); },
            onExportContainer: (id) => calls.push(['exportContainer', id])
        });
        const canvasButton = pressButton(root, rows[2], 'export');
        const folderButton = pressButton(root, rows[0], 'export');
        assert.deepEqual(calls, [['exportCanvas', 'c1'], ['exportContainer', 'folder-1']]);
        assert.equal(canvasButton.blurCount, 1);
        assert.equal(folderButton.blurCount, 1);
    });

    it('📤：ロック中は押せず（disabled）、押されても呼ばない', (t) => {
        const calls = [];
        const { rows, root } = renderTree(t, {
            isManageLocked: () => true,
            onExportCanvas: (id) => calls.push(['exportCanvas', id]),
            onExportContainer: (id) => calls.push(['exportContainer', id])
        });
        assert.equal(rows[2].children[1].disabled, true);
        assert.equal(rows[0].children[3].disabled, true);
        pressButton(root, rows[2], 'export');
        pressButton(root, rows[0], 'export');
        assert.deepEqual(calls, []);
    });

    /**
     * 行の中の要素の上で`mousedown`したことにして、一覧のmousedownの委譲を呼ぶ。
     * @param {Object} root 偽のルート要素
     * @param {Object} row 押す行の要素
     * @param {string|null} action 押すボタンの`data-action`（行の空いている所なら`null`）
     * @returns {Object} 渡したイベント
     */
    function mouseDownOn(root, row, action) {
        const button = action === null ? null : row.children.filter((child) => child.dataset?.action === action)[0];
        const target = Object.assign(new globalThis.Element(), {
            closest: (selector) => {
                if (selector === '.canvas-row-name-input') {
                    return null;
                }
                return selector.startsWith('button') ? (button ?? null) : row;
            }
        });
        const event = { target, button: 0 };
        root.elements['#canvas-list'].contains = () => true;
        root.elements['#canvas-list'].listeners.mousedown(event);
        return event;
    }

    it('mousedown：名前の欄の中ではonRowPressを呼ばない', (t) => {
        const calls = [];
        const { rows, root } = renderTree(t, { onRowPress: (id) => calls.push(id) });
        const input = openNameEdit(root, rows[2]);
        const target = Object.assign(new globalThis.Element(), {
            closest: (selector) => (selector === '.canvas-row-name-input' ? input : rows[2])
        });
        root.elements['#canvas-list'].contains = () => true;
        root.elements['#canvas-list'].listeners.mousedown({ target, button: 0 });
        assert.deepEqual(calls, []);
        mouseDownOn(root, rows[2], null);
        assert.deepEqual(calls, ['c1']);
    });

    it('mousedown：draggableの行の名前・三角・空き（📤・🗑の上を除く）でonRowPress(id, event)を呼ぶ。draggableでない行・📤・🗑では呼ばない', (t) => {
        const calls = [];
        const { rows, root } = renderTree(t, { onRowPress: (id, event) => calls.push([id, event]) }, { rows: [
            createRowData({ id: 'folder-0', kind: 'folder', name: 'Z', depth: 0, draggable: false }),
            ...TREE_ROWS
        ] });
        mouseDownOn(root, rows[0], 'toggle');
        const folder = mouseDownOn(root, rows[1], 'toggle');
        const canvasOpen = mouseDownOn(root, rows[3], 'open');
        const canvasSpace = mouseDownOn(root, rows[3], null);
        mouseDownOn(root, rows[3], 'export');
        mouseDownOn(root, rows[3], 'delete');
        mouseDownOn(root, rows[1], 'export');
        mouseDownOn(root, rows[1], 'delete');
        assert.deepEqual(calls, [['folder-1', folder], ['c1', canvasOpen], ['c1', canvasSpace]]);
    });

    /**
     * `isDoublePress`の偽物を作る（呼ばれた引数を記録し、`answers`の順に結果を返す。尽きたら偽）。
     * @param {boolean[]} answers 返す結果の並び
     * @returns {{calls: Array<Array<*>>, isDoublePress: Function}}
     */
    function createDoublePressFake(answers) {
        const calls = [];
        const queue = [...answers];
        return {
            calls,
            isDoublePress: (previous, current) => {
                calls.push([previous, current]);
                return queue.shift() ?? false;
            }
        };
    }

    /**
     * 行の名前のボタン（`.canvas-row-open`）を返す。
     * @param {Object} row 行の要素
     * @returns {Object}
     */
    function nameButtonOf(row) {
        return row.children.find((child) => typeof child.className === 'string' && child.className.includes('canvas-row-open'));
    }

    /**
     * 名前のボタンの上で`mousedown`したことにして、一覧のmousedownの委譲を呼ぶ（座標・時刻つき）。
     * @param {Object} root 偽のルート要素
     * @param {Object} row 行の要素
     * @param {{time?: number, x?: number, y?: number}} [position] `timeStamp`・クライアント座標
     * @returns {{prevented: number}} 渡したイベント
     */
    function pressName(root, row, position = {}) {
        const button = nameButtonOf(row);
        const target = Object.assign(new globalThis.Element(), {
            closest: (selector) => {
                if (selector === '.canvas-row-name-input') {
                    return null;
                }
                return selector.startsWith('button') ? button : row;
            }
        });
        const event = {
            target, button: 0, timeStamp: position.time ?? 100, clientX: position.x ?? 5, clientY: position.y ?? 6,
            prevented: 0, preventDefault() { event.prevented += 1; }
        };
        root.elements['#canvas-list'].contains = () => true;
        root.elements['#canvas-list'].listeners.mousedown(event);
        return event;
    }

    /**
     * 行の要素そのものの上で`mousedown`したことにして、一覧のmousedownの委譲を呼ぶ（名前のボタンが押せない行の押下の届き方）。
     * @param {Object} root 偽のルート要素
     * @param {Object} row 行の要素（`dataset.nodeId`だけを使う）
     * @param {{time?: number}} [position] `timeStamp`
     * @returns {{prevented: number}} 渡したイベント
     */
    function pressRowElement(root, row, position = {}) {
        const target = Object.assign(new globalThis.Element(), { dataset: { nodeId: row.dataset.nodeId } });
        target.closest = (selector) => (selector.startsWith('button') || selector === '.canvas-row-name-input' ? null : target);
        const event = {
            target, button: 0, timeStamp: position.time ?? 100, clientX: 5, clientY: 6,
            prevented: 0, preventDefault() { event.prevented += 1; }
        };
        root.elements['#canvas-list'].contains = () => true;
        root.elements['#canvas-list'].listeners.mousedown(event);
        return event;
    }

    /**
     * 行の上で`mouseup`したことにして、一覧のmouseupの委譲を呼ぶ。
     * @param {Object} root 偽のルート要素
     * @param {Object} row 離した所を含む行の要素
     * @param {number} [button] 離したボタン
     */
    function releaseOn(root, row, button = 0) {
        const target = Object.assign(new globalThis.Element(), { closest: () => row });
        root.elements['#canvas-list'].contains = () => true;
        root.elements['#canvas-list'].listeners.mouseup({ target, button });
    }

    /**
     * 行の中の名前の欄を返す（無ければ`undefined`）。
     * @param {Object} row 行の要素
     * @returns {Object|undefined}
     */
    function inputOf(row) {
        return row.children.find((child) => child.className === 'canvas-row-name-input');
    }

    /**
     * マイクロタスクとタイマーを一巡させる（`Promise`の終わりを待つ）。
     * @returns {Promise<void>}
     */
    function settle() {
        return new Promise((resolve) => setImmediate(resolve));
    }

    it('ダブルクリック：2回目の押下でpreventDefault・onRowPressを呼ばず、続くmouseupで欄が出る。isDoublePressへ1回目・2回目の記録を渡す', (t) => {
        const fake = createDoublePressFake([false, true]);
        const pressed = [];
        const { rows, root } = renderTree(t, { isDoublePress: fake.isDoublePress, onRowPress: (id) => pressed.push(id) });
        const first = pressName(root, rows[2], { time: 100, x: 5, y: 6 });
        assert.equal(first.prevented, 0);
        assert.deepEqual(pressed, ['c1']);
        const second = pressName(root, rows[2], { time: 200, x: 7, y: 8 });
        assert.equal(second.prevented, 1);
        assert.deepEqual(pressed, ['c1']);
        assert.equal(inputOf(rows[2]), undefined);
        releaseOn(root, rows[2]);
        const input = inputOf(rows[2]);
        assert.equal(input.value, 'A');
        assert.equal(input.focusCount, 1);
        assert.deepEqual(fake.calls, [
            [null, { id: 'c1', time: 100, x: 5, y: 6 }],
            [{ id: 'c1', time: 100, x: 5, y: 6 }, { id: 'c1', time: 200, x: 7, y: 8 }]
        ]);
    });

    it('ダブルクリック：2回目と見分けた後の3回目は1回目として扱う（previousがnull）', (t) => {
        const fake = createDoublePressFake([false, true, false]);
        const { rows, root } = renderTree(t, { isDoublePress: fake.isDoublePress });
        pressName(root, rows[2]);
        pressName(root, rows[2]);
        releaseOn(root, rows[2]);
        pressName(root, rows[2]);
        assert.equal(fake.calls[2][0], null);
    });

    it('ダブルクリック：フォルダの名前でも欄が出る（kindはフォルダ）。確定でonRenameNodeを呼ぶ', (t) => {
        const fake = createDoublePressFake([false, true]);
        const calls = [];
        const { rows, root } = renderTree(t, { isDoublePress: fake.isDoublePress, onRenameNode: (id, name) => calls.push([id, name]) });
        pressName(root, rows[0]);
        pressName(root, rows[0]);
        releaseOn(root, rows[0]);
        const input = inputOf(rows[0]);
        input.value = 'F2';
        pressKey(input, 'Enter');
        assert.deepEqual(calls, [['folder-1', 'F2']]);
    });

    it('名前のボタンが押せない行：対象が行の要素そのものの押下は名前の押下になる', (t) => {
        const fake = createDoublePressFake([false, true]);
        const pressed = [];
        const { rows, root } = renderTree(t, { isDoublePress: fake.isDoublePress, onRowPress: (id) => pressed.push(id) });
        nameButtonOf(rows[2]).disabled = true;
        const first = pressRowElement(root, rows[2], { time: 100 });
        assert.equal(first.prevented, 0);
        const second = pressRowElement(root, rows[2], { time: 200 });
        assert.equal(second.prevented, 1);
        assert.equal(fake.calls.length, 2);
        assert.deepEqual(pressed, ['c1']);
        releaseOn(root, rows[2]);
        assert.notEqual(inputOf(rows[2]), undefined);
    });

    it('名前のボタンが押せる行：行の要素そのもの（ボタンの間）の押下は名前の押下にならず、直前の押下が消えてonRowPressは今どおり呼ぶ', (t) => {
        const fake = createDoublePressFake([false, false]);
        const pressed = [];
        const { rows, root } = renderTree(t, { isDoublePress: fake.isDoublePress, onRowPress: (id) => pressed.push(id) });
        pressName(root, rows[2]);
        assert.equal(fake.calls.length, 1);
        pressRowElement(root, rows[2]);
        pressRowElement(root, rows[2]);
        assert.equal(fake.calls.length, 1);
        assert.deepEqual(pressed, ['c1', 'c1', 'c1']);
        pressName(root, rows[2]);
        assert.equal(fake.calls[1][0], null);
        releaseOn(root, rows[2]);
        assert.equal(inputOf(rows[2]), undefined);
    });

    it('三角・フォルダの絵・📤・🗑の上の押下は名前の押下にならず直前の押下が消える（次の名前の押下は1回目）', (t) => {
        const fake = createDoublePressFake([]);
        const { rows, root } = renderTree(t, { isDoublePress: fake.isDoublePress });
        for (const action of ['toggle', 'export', 'delete', null]) {
            pressName(root, rows[0]);
            mouseDownOn(root, rows[0], action);
            pressName(root, rows[0]);
        }
        assert.equal(fake.calls.length, 8);
        // 各回の2つ目の名前の押下の直前の記録は、間の押下で消えている
        assert.deepEqual([1, 3, 5, 7].map((index) => fake.calls[index][0]), [null, null, null, null]);
    });

    it('mouseupの行の識別子が違う・mouseleave・ロック中・左ボタン以外では欄が出ない', (t) => {
        const fake = createDoublePressFake([false, true, false, true, false, true, false, true]);
        const { rows, root } = renderTree(t, { isDoublePress: fake.isDoublePress });
        const list = root.elements['#canvas-list'];
        pressName(root, rows[2]);
        pressName(root, rows[2]);
        releaseOn(root, rows[0]);
        assert.equal(inputOf(rows[2]), undefined);
        assert.equal(inputOf(rows[0]), undefined);
        releaseOn(root, rows[2]);
        assert.equal(inputOf(rows[2]), undefined);

        pressName(root, rows[2]);
        pressName(root, rows[2]);
        list.listeners.mouseleave();
        releaseOn(root, rows[2]);
        assert.equal(inputOf(rows[2]), undefined);

        pressName(root, rows[2]);
        pressName(root, rows[2]);
        releaseOn(root, rows[2], 2);
        assert.equal(inputOf(rows[2]), undefined);

        const locked = renderTree(t, { isDoublePress: createDoublePressFake([false, true]).isDoublePress, isManageLocked: () => true });
        pressName(locked.root, locked.rows[2]);
        pressName(locked.root, locked.rows[2]);
        releaseOn(locked.root, locked.rows[2]);
        assert.equal(inputOf(locked.rows[2]), undefined);
    });

    it('開く処理が終わっていないとき、mouseupでは欄が出ず、成功・false・失敗のどれでも終わった後に出る', async (t) => {
        const outcomes = [
            (resolve) => resolve(true),
            (resolve) => resolve(false),
            (resolve, reject) => reject(new Error('open failed'))
        ];
        for (const settleOpen of outcomes) {
            let finish;
            const opening = new Promise((resolve, reject) => { finish = () => settleOpen(resolve, reject); });
            const fake = createDoublePressFake([false, true]);
            const { rows, root } = renderTree(t, { isDoublePress: fake.isDoublePress, onOpen: () => opening });
            pressButton(root, rows[2], 'open');
            pressName(root, rows[2]);
            pressName(root, rows[2]);
            releaseOn(root, rows[2]);
            assert.equal(inputOf(rows[2]), undefined);
            finish();
            await settle();
            assert.notEqual(inputOf(rows[2]), undefined);
        }
    });

    it('開く処理が既に終わっていれば、mouseupですぐ出る。待つ間に一覧で押下があれば終わっても出ない', async (t) => {
        const done = createDoublePressFake([false, true]);
        const finished = renderTree(t, { isDoublePress: done.isDoublePress, onOpen: () => Promise.resolve(true) });
        pressButton(finished.root, finished.rows[2], 'open');
        await settle();
        pressName(finished.root, finished.rows[2]);
        pressName(finished.root, finished.rows[2]);
        releaseOn(finished.root, finished.rows[2]);
        assert.notEqual(inputOf(finished.rows[2]), undefined);

        let finish;
        const opening = new Promise((resolve) => { finish = () => resolve(true); });
        const waiting = createDoublePressFake([false, true]);
        const { rows, root } = renderTree(t, { isDoublePress: waiting.isDoublePress, onOpen: () => opening });
        pressButton(root, rows[2], 'open');
        pressName(root, rows[2]);
        pressName(root, rows[2]);
        releaseOn(root, rows[2]);
        mouseDownOn(root, rows[2], null);
        finish();
        await settle();
        assert.equal(inputOf(rows[2]), undefined);
    });

    it('フォルダの名前の2回目のclickでonToggleが2回目も呼ばれ、その後のrenderでも欄が残る', (t) => {
        const fake = createDoublePressFake([false, true]);
        const toggles = [];
        const { palette, rows, root } = renderTree(t, { isDoublePress: fake.isDoublePress, onToggle: (id) => toggles.push(id) });
        pressName(root, rows[0]);
        pressButton(root, rows[0], 'toggle', 1);
        pressName(root, rows[0]);
        releaseOn(root, rows[0]);
        const input = inputOf(rows[0]);
        assert.notEqual(input, undefined);
        pressButton(root, rows[0], 'toggle', 1);
        assert.deepEqual(toggles, ['folder-1', 'folder-1']);
        palette.render(createState({ rows: TREE_ROWS, project: PROJECT }));
        assert.equal(rows[0].children.includes(input), true);
    });

    /**
     * プロジェクトの一覧（▾）を押す・開くための準備をして、名前のボタンの`after`を欄の受けにする。
     * @param {Object} root 偽のルート要素
     * @returns {{name: Object, menu: Object, backdrop: Object, placed: Array<Object>}}
     */
    function prepareProject(root) {
        const name = root.elements['#canvas-project-name'];
        const placed = [];
        name.after = (input) => placed.push(input);
        const menu = root.elements['#canvas-project-menu'];
        menu.hidden = true;
        const backdrop = root.elements['#canvas-project-backdrop'];
        backdrop.hidden = true;
        return { name, menu, backdrop, placed };
    }

    /**
     * プロジェクトの名前のボタン・覆いの`mousedown`のイベントを作る。
     * @param {number} time `timeStamp`
     * @returns {{button: number, timeStamp: number, clientX: number, clientY: number, prevented: number, preventDefault: Function}}
     */
    function createProjectPress(time) {
        const event = {
            button: 0, timeStamp: time, clientX: 3, clientY: 4,
            prevented: 0, preventDefault() { event.prevented += 1; }
        };
        return event;
    }

    it('上のプロジェクトの行：名前のボタンの押下の後、覆いの押下でisDoublePressが真なら一覧を閉じて欄が出る。偽なら閉じるだけ', (t) => {
        const fake = createDoublePressFake([false, true, false, false]);
        const { root } = renderTree(t, { isDoublePress: fake.isDoublePress });
        const { name, menu, backdrop, placed } = prepareProject(root);
        name.listeners.mousedown(createProjectPress(100));
        name.listeners.click({ detail: 1 });
        assert.equal(menu.hidden, false);
        const press = createProjectPress(200);
        backdrop.listeners.mousedown(press);
        assert.equal(press.prevented, 1);
        assert.equal(menu.hidden, true);
        assert.equal(placed.length, 1);
        assert.equal(name.hidden, true);
        assert.deepEqual(fake.calls[0], [null, { id: 'project-1', time: 100, x: 3, y: 4 }]);
        assert.deepEqual(fake.calls[1], [{ id: 'project-1', time: 100, x: 3, y: 4 }, { id: 'project-1', time: 200, x: 3, y: 4 }]);

        pressKey(placed[0], 'Escape');
        name.listeners.mousedown(createProjectPress(1000));
        name.listeners.click({ detail: 1 });
        backdrop.listeners.mousedown(createProjectPress(5000));
        assert.equal(menu.hidden, true);
        assert.equal(placed.length, 1);
    });

    it('上のプロジェクトの行：名前のボタンの押下2回で欄が出て、続くclickでは一覧が開かない。次の押下とclickは今どおり開く', (t) => {
        const fake = createDoublePressFake([false, true, false]);
        const { root } = renderTree(t, { isDoublePress: fake.isDoublePress });
        const { name, menu, placed } = prepareProject(root);
        name.listeners.mousedown(createProjectPress(100));
        const second = createProjectPress(200);
        name.listeners.mousedown(second);
        assert.equal(second.prevented, 1);
        assert.equal(placed.length, 1);
        name.listeners.click({ detail: 1 });
        assert.equal(menu.hidden, true);
        assert.notEqual(name.attributes['aria-expanded'], 'true');
        name.listeners.mousedown(createProjectPress(9000));
        name.listeners.click({ detail: 1 });
        assert.equal(menu.hidden, false);
        assert.equal(name.attributes['aria-expanded'], 'true');
    });

    it('上のプロジェクトの行：控えが真のままでもキーボードからのclick（detail 0）は今どおり開閉する。ロック中は欄が出ないが続くclickでは開かない', (t) => {
        const fake = createDoublePressFake([false, true]);
        const { root } = renderTree(t, { isDoublePress: fake.isDoublePress });
        const { name, menu } = prepareProject(root);
        name.listeners.mousedown(createProjectPress(100));
        name.listeners.mousedown(createProjectPress(200));
        name.listeners.click({ detail: 0 });
        assert.equal(menu.hidden, false);

        const lockedFake = createDoublePressFake([false, true]);
        const locked = renderTree(t, { isDoublePress: lockedFake.isDoublePress, isManageLocked: () => true });
        const lockedParts = prepareProject(locked.root);
        lockedParts.name.listeners.mousedown(createProjectPress(100));
        lockedParts.name.listeners.mousedown(createProjectPress(200));
        assert.equal(lockedParts.placed.length, 0);
        lockedParts.name.listeners.click({ detail: 1 });
        assert.equal(lockedParts.menu.hidden, true);
    });

    it('click：consumeSuppressedClickが真なら何も呼ばず、偽なら通常どおり呼ぶ', (t) => {
        const calls = [];
        let suppressed = true;
        const { rows, root } = renderTree(t, {
            consumeSuppressedClick: () => suppressed,
            onToggle: (id) => calls.push(['toggle', id]),
            onOpen: (id) => calls.push(['open', id])
        });
        pressButton(root, rows[0], 'toggle', 1);
        pressButton(root, rows[2], 'open');
        assert.deepEqual(calls, []);
        suppressed = false;
        pressButton(root, rows[2], 'open');
        assert.deepEqual(calls, [['open', 'c1']]);
    });

    it('setDraggedRows・showDropTargetのクラスが、renderで行を作り直した後も当て直される', (t) => {
        const { palette, rows } = renderTree(t);
        palette.setDraggedRows(['folder-1', 'c1', 'unknown']);
        palette.showDropTarget('folder-1');
        assert.deepEqual(rows.map((r) => r.classes.dragging), [true, false, true]);
        assert.deepEqual(rows.map((r) => r.classes['drop-target']), [true, false, false]);
        palette.showDropTarget('folder-2');
        assert.deepEqual(rows.map((r) => r.classes['drop-target']), [false, true, false]);
        palette.showDropTarget(null);
        palette.setDraggedRows([]);
        assert.deepEqual(rows.map((r) => r.classes.dragging), [false, false, false]);
        assert.deepEqual(rows.map((r) => r.classes['drop-target']), [false, false, false]);
    });

    it('showDropTarget(projectId)でプロジェクトの行にdrop-targetが付き、ほかのidや消すと外れる（draggingは付かない）。renderの後も当て直す', (t) => {
        const { palette, root } = renderTree(t);
        const bar = root.elements['#canvas-project-bar'];
        assert.equal(bar.classes['drop-target'], false);
        palette.showDropTarget('project-1');
        assert.equal(bar.classes['drop-target'], true);
        palette.setDraggedRows(['project-1']);
        assert.equal(bar.classes.dragging, undefined);
        palette.render(createState({ rows: TREE_ROWS, project: PROJECT }));
        assert.equal(bar.classes['drop-target'], true);
        palette.showDropTarget('folder-1');
        assert.equal(bar.classes['drop-target'], false);
        palette.showDropTarget('project-1');
        palette.showDropTarget(null);
        assert.equal(bar.classes['drop-target'], false);
        palette.showDropTarget('project-1');
        palette.render(createState({ project: null }));
        assert.equal(bar.classes['drop-target'], false);
    });

    it('render後に控えを当て直す（作り直した行の要素に付く）', (t) => {
        t.mock.method(console, 'warn', () => {});
        const { actions } = createActions();
        const root = createFakeRoot();
        const result = { rows: null };
        root.elements['#canvas-list'].replaceChildren = (fragment) => { result.rows = fragment.rows; };
        const palette = new CanvasPalette(root, actions);
        palette.render(createState({ rows: TREE_ROWS, project: PROJECT }));
        palette.setDraggedRows(['c1']);
        palette.showDropTarget('folder-1');
        const first = result.rows;
        palette.render(createState({ rows: TREE_ROWS, project: PROJECT }));
        assert.notEqual(result.rows, first);
        assert.deepEqual(result.rows.map((r) => r.classes.dragging), [false, false, true]);
        assert.deepEqual(result.rows.map((r) => r.classes['drop-target']), [true, false, false]);
    });

    it('findRowIdAtは位置の下の一覧の行かプロジェクトの行のidを返し、行が無ければnull', (t) => {
        const { palette, root } = renderTree(t);
        const row = { dataset: { nodeId: 'folder-1' } };
        const element = Object.assign(new globalThis.Element(), { closest: () => row });
        globalThis.document.elementFromPoint = () => element;
        root.elements['#canvas-list'].contains = () => true;
        assert.equal(palette.findRowIdAt(1, 2), 'folder-1');
        root.elements['#canvas-list'].contains = () => false;
        assert.equal(palette.findRowIdAt(1, 2), null);
        const bar = root.elements['#canvas-project-bar'];
        const barElement = Object.assign(new globalThis.Element(), { closest: () => bar });
        globalThis.document.elementFromPoint = () => barElement;
        assert.equal(palette.findRowIdAt(1, 2), 'project-1');
        globalThis.document.elementFromPoint = () => null;
        assert.equal(palette.findRowIdAt(1, 2), null);
    });

    it('帯の2つのボタンのclickでblurしてからonCreateCanvas／onCreateFolderを呼ぶ', (t) => {
        const calls = [];
        const { root } = renderTree(t, {
            onCreateCanvas: () => calls.push('canvas'),
            onCreateProject: () => calls.push('project'),
            onCreateFolder: () => calls.push('folder')
        });
        root.elements['#canvas-list-add-canvas'].listeners.click();
        root.elements['#canvas-list-add-folder'].listeners.click();
        assert.deepEqual(calls, ['canvas', 'folder']);
        assert.equal(root.elements['#canvas-list-add-canvas'].blurCount, 1);
        assert.equal(root.elements['#canvas-list-add-folder'].blurCount, 1);
    });
});

describe('CanvasPalette プロジェクトの一覧（▾）', () => {
    /** 偽の`document`が受けた`addEventListener`・`removeEventListener`の記録。 */
    let documentListeners;

    before(() => {
        documentListeners = {};
        installGlobal('document', {
            activeElement: null,
            createElement: () => {
                const element = {
                    className: '', dataset: {}, disabled: false, textContent: '', title: '', type: '', children: [],
                    append(...nodes) { element.children.push(...nodes); }
                };
                return element;
            },
            createDocumentFragment: () => ({ appendChild() {} }),
            addEventListener(type, listener, capture) { documentListeners[type] = { listener, capture }; },
            removeEventListener(type, listener) {
                if (documentListeners[type]?.listener === listener) {
                    delete documentListeners[type];
                }
            }
        });
        installGlobal('Element', class {});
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

    const PROJECT = { id: 'p1', name: 'B', deletable: true };
    const PROJECTS = [
        { id: 'p2', name: 'A', isOpen: false, deletable: true },
        { id: 'p1', name: 'B', isOpen: true, deletable: true }
    ];

    /**
     * 描画済みのパレットを作る。
     * @param {import('node:test').TestContext} t テストコンテキスト
     * @param {Object} actionOverrides 注入するコールバックの上書き
     * @param {Object} stateOverrides 状態の上書き
     * @returns {{palette: CanvasPalette, root: Object, menu: Object, backdrop: Object, name: Object}}
     */
    function setup(t, actionOverrides = {}, stateOverrides = {}) {
        t.mock.method(console, 'warn', () => {});
        const { actions } = createActions();
        Object.assign(actions, actionOverrides);
        const root = createFakeRoot();
        root.elements['#canvas-project-menu'].hidden = true;
        root.elements['#canvas-project-backdrop'].hidden = true;
        const palette = new CanvasPalette(root, actions);
        palette.render(createState({ project: PROJECT, projects: PROJECTS, ...stateOverrides }));
        return {
            palette,
            root,
            menu: root.elements['#canvas-project-menu'],
            backdrop: root.elements['#canvas-project-backdrop'],
            name: root.elements['#canvas-project-name']
        };
    }

    /**
     * 一覧の項目を押したことにして、一覧のclickの委譲を呼ぶ。
     * @param {Object} menu 偽の一覧
     * @param {Object} item 押す項目
     */
    function pressItem(menu, item) {
        const isCreate = item.dataset.action === 'create-project';
        const target = Object.assign(new globalThis.Element(), {
            closest: (selector) => {
                if (selector.includes('create-project')) {
                    return isCreate ? item : null;
                }
                return item.dataset.projectId !== undefined ? item : null;
            }
        });
        menu.listeners.click({ target });
    }

    /**
     * `Esc`の`keydown`を作る。
     * @param {Object} [overrides] 上書きする項目
     * @returns {Object}
     */
    function createEscEvent(overrides = {}) {
        const event = {
            key: 'Escape', defaultPrevented: false, isComposing: false, target: null,
            prevented: 0, stopped: 0,
            preventDefault() { event.prevented += 1; },
            stopPropagation() { event.stopped += 1; },
            ...overrides
        };
        return event;
    }

    it('onSwitchProjectが欠けるとErrorを投げ、一覧か覆いが欠けると配線しない', (t) => {
        const warn = t.mock.method(console, 'warn', () => {});
        assert.throws(() => new CanvasPalette(createFakeRoot(), createActionsWithout('onSwitchProject')), /onSwitchProject/);
        for (const selector of ['#canvas-project-menu', '#canvas-project-backdrop']) {
            const root = createFakeRoot();
            delete root.elements[selector];
            new CanvasPalette(root, createActions().actions);
            assert.equal(root.elements['#canvas-project-name'].listeners.click, undefined);
        }
        assert.equal(warn.mock.callCount(), 2);
    });

    /**
     * 指定のコールバックを除いた操作コールバック群を作る。
     * @param {string} key 除くコールバック名
     * @returns {Object}
     */
    function createActionsWithout(key) {
        const { actions } = createActions();
        delete actions[key];
        return actions;
    }

    it('▾で開くと、項目が渡された順（名前順）で✓は開いているものだけ。位置は行から書き、覆いとクラスを出す', (t) => {
        const { root, menu, backdrop, name } = setup(t);
        assert.equal(menu.hidden, true);
        name.listeners.click();
        assert.equal(menu.hidden, false);
        assert.equal(backdrop.hidden, false);
        assert.equal(root.classes['is-project-menu-open'], true);
        assert.equal(name.attributes['aria-expanded'], 'true');
        assert.equal(name.blurCount, 1);
        // プロジェクトの項目2つ・区切り・「プロジェクト新規作成」の順（最後の2つはprojectIdを持たない）
        assert.deepEqual(menu.children.map((item) => item.dataset.projectId), ['p2', 'p1', undefined, undefined]);
        assert.deepEqual(menu.children.map((item) => item.className), ['menu-item', 'menu-item', 'menu-separator', 'menu-item']);
        const projectItems = menu.children.slice(0, 2);
        assert.deepEqual(projectItems.map((item) => item.children[1].textContent), ['A', 'B']);
        assert.deepEqual(projectItems.map((item) => item.children[0].textContent), ['', '✓']);
        const createItem = menu.children[3];
        assert.equal(createItem.children[1].textContent, 'プロジェクト新規作成');
        assert.equal(createItem.children[0].textContent, '');
        assert.equal(createItem.dataset.action, 'create-project');
        assert.equal(createItem.dataset.nodeId, undefined);
        assert.deepEqual(menu.style, { top: '44px', left: '10px', minWidth: '200px' });
        assert.equal(documentListeners.keydown.capture, true);
    });

    it('もう一度▾を押すと閉じる', (t) => {
        const { root, menu, backdrop, name } = setup(t);
        name.listeners.click();
        name.listeners.click();
        assert.equal(menu.hidden, true);
        assert.equal(backdrop.hidden, true);
        assert.equal(root.classes['is-project-menu-open'], false);
        assert.equal(name.attributes['aria-expanded'], 'false');
        assert.equal(documentListeners.keydown, undefined);
    });

    it('ロック中は開いているもの以外の項目がdisabled、ロックでなければすべて押せる', (t) => {
        const locked = setup(t, { isManageLocked: () => true });
        locked.name.listeners.click();
        assert.deepEqual(locked.menu.children.map((item) => item.disabled), [true, false, false, true]);
        const free = setup(t);
        free.name.listeners.click();
        assert.deepEqual(free.menu.children.map((item) => item.disabled), [false, false, false, false]);
    });

    it('「プロジェクト新規作成」は最後に出て（プロジェクトが1つだけでも）、押すと閉じてからonCreateProject。onSwitchProjectは呼ばない', (t) => {
        const calls = [];
        const { menu, name, backdrop } = setup(t, {
            onCreateProject: () => calls.push(['create', menu.hidden]),
            onSwitchProject: (id) => calls.push(['switch', id])
        }, { projects: [PROJECTS[1]] });
        name.listeners.click();
        assert.deepEqual(menu.children.map((item) => item.className), ['menu-item', 'menu-separator', 'menu-item']);
        pressItem(menu, menu.children[2]);
        assert.deepEqual(calls, [['create', true]]);
        assert.equal(backdrop.hidden, true);
    });

    it('ロック中の「プロジェクト新規作成」はdisabledで、押しても閉じず何も呼ばない', (t) => {
        const calls = [];
        const { menu, name } = setup(t, { onCreateProject: () => calls.push('create'), isManageLocked: () => true });
        name.listeners.click();
        assert.equal(menu.children[3].disabled, true);
        pressItem(menu, menu.children[3]);
        assert.deepEqual(calls, []);
        assert.equal(menu.hidden, false);
    });

    it('ほかの項目を押すと閉じてからonSwitchProject(id)。開いているものは閉じるだけ。disabledは無視', (t) => {
        const calls = [];
        const { menu, name, backdrop } = setup(t, { onSwitchProject: (id) => calls.push(id) });
        name.listeners.click();
        pressItem(menu, menu.children[1]);
        assert.deepEqual(calls, []);
        assert.equal(menu.hidden, true);
        name.listeners.click();
        pressItem(menu, menu.children[0]);
        assert.deepEqual(calls, ['p2']);
        assert.equal(backdrop.hidden, true);
        const locked = setup(t, { onSwitchProject: (id) => calls.push(id), isManageLocked: () => true });
        locked.name.listeners.click();
        pressItem(locked.menu, locked.menu.children[0]);
        assert.deepEqual(calls, ['p2']);
        assert.equal(locked.menu.hidden, false);
    });

    it('覆いのmousedownでpreventDefaultして閉じる', (t) => {
        const { menu, name, backdrop } = setup(t);
        name.listeners.click();
        let prevented = 0;
        backdrop.listeners.mousedown({ preventDefault() { prevented += 1; } });
        assert.equal(prevented, 1);
        assert.equal(menu.hidden, true);
    });

    it('Escで閉じてpreventDefault・stopPropagation。閉じているときは何もしない（購読も無い）', (t) => {
        const { menu, name } = setup(t);
        assert.equal(documentListeners.keydown, undefined);
        name.listeners.click();
        const event = createEscEvent();
        documentListeners.keydown.listener(event);
        assert.equal(event.prevented, 1);
        assert.equal(event.stopped, 1);
        assert.equal(menu.hidden, true);
        assert.equal(documentListeners.keydown, undefined);
    });

    it('Escでも、isComposing・defaultPrevented・dialogの中・Escape以外は見送る', (t) => {
        const { menu, name } = setup(t);
        name.listeners.click();
        const listener = documentListeners.keydown.listener;
        const events = [
            createEscEvent({ isComposing: true }),
            createEscEvent({ defaultPrevented: true }),
            createEscEvent({ target: { closest: (selector) => (selector === 'dialog' ? {} : null) } }),
            createEscEvent({ key: 'a' })
        ];
        for (const event of events) {
            listener(event);
            assert.equal(event.prevented, 0);
            assert.equal(event.stopped, 0);
        }
        assert.equal(menu.hidden, false);
    });

    it('render：開いている間は項目を作り直し、projectがnullなら閉じる', (t) => {
        const { palette, menu, root, name } = setup(t);
        name.listeners.click();
        palette.render(createState({ project: PROJECT, projects: [{ id: 'p3', name: 'C', isOpen: true, deletable: true }] }));
        assert.deepEqual(menu.children.map((item) => item.dataset.projectId), ['p3', undefined, undefined]);
        assert.equal(menu.hidden, false);
        palette.render(createState({ loading: true, project: null, projects: [] }));
        assert.equal(menu.hidden, true);
        assert.equal(root.classes['is-project-menu-open'], false);
        assert.equal(documentListeners.keydown, undefined);
    });

    it('projectがnullのときは名前のボタンのclickでも開かない', (t) => {
        const { menu, name } = setup(t, {}, { project: null, projects: [] });
        name.listeners.click();
        assert.equal(menu.hidden, true);
        assert.equal(documentListeners.keydown, undefined);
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
        const file = { name: 'a.js' };
        input.files = [file];
        input.value = 'a.js';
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
