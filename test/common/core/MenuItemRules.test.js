/**
 * 責務：core/MenuItemRulesのメニューの項目の定義・押せる/押せないと✓の規則・キャンバスの管理のロックを検証する。
 * 表示するキーと対応表の突き合わせは、偽のdocumentを置いたKeyboardShortcutsのkeydownで行い、置いた値はafterで元に戻す。
 */
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { MENU_DEFINITIONS, isCanvasManageLocked, resolveMenuItemStates } from '../../../js/common/core/MenuItemRules.js';
import { isListLocked } from '../../../js/common/core/ItemListRules.js';
import { KeyboardShortcuts } from '../../../js/common/core/KeyboardShortcuts.js';
import { CHARACTER_MENU_DEFINITIONS } from '../../../js/character/core/CharacterMenuItemRules.js';
import { EDITOR_MODE } from '../../../js/common/core/EditorModeRules.js';
import { SOUND_MENU_DEFINITIONS } from '../../../js/sound/core/SoundMenuItemRules.js';

/** 表の項目idと表示する名前の並び（区切りは'-'）。 @type {Object<string, Array<[string, string]|string>>} */
const EXPECTED_LAYOUT = {
    file: [['newCanvas', '新規'], ['openFile', '開く'], ['importFile', 'インポート'], '-', ['exportSprite', '出力（JS）'], ['exportPng', '出力（PNG）'], ['exportProjectZip', '開いているプロジェクトをzipで保存する'], '-', ['loadUnderlay', '下絵を読み込む'], ['removeUnderlay', '下絵を外す'], '-', ['eraseSavedData', '保存データをすべて消去する']],
    edit: [
        ['undo', '取り消し'], ['redo', 'やり直し'], '-',
        ['cut', '切り取り'], ['copy', 'コピー'], ['paste', '貼り付け'], ['pasteInPlace', '同じ位置に貼り付け'], '-',
        ['duplicate', '複製'], ['delete', '削除'], '-',
        ['selectAll', 'すべて選択'], ['invertSelection', '選択の反転'], '-',
        ['flipHorizontal', '横に反転'], ['flipVertical', '縦に反転'],
    ],
    path: [
        ['join', '結合'], ['splitAtVertices', '分割'], ['deleteSegments', '区間を消す'], ['convertToPath', 'パスに変換'], '-',
        ['group', 'フォルダにまとめる'], ['ungroup', 'フォルダの解除'], '-',
        ['compound', '複合パス'], '-',
        ['bringToFront', '最前面へ'], ['bringForward', '前へ'], ['sendBackward', '後ろへ'], ['sendToBack', '最背面へ'],
    ],
    view: [
        ['outline', 'アウトライン'], ['background', '背景（黒）'], ['grid', 'グリッド'], ['underlay', '下絵'], ['dimUnselected', '選択パス以外を半透明にする'], '-',
        ['zoomIn', '拡大'], ['zoomOut', '縮小'], ['resetView', '表示のリセット'], ['fitView', '全体を画面に収める'], '-',
        ['hidePanels', 'パネルを隠す'],
    ],
};

/** 全項目の定義（区切りを除く）。 @type {Array<Object>} */
const ALL_ITEMS = MENU_DEFINITIONS.flatMap((menu) => menu.entries.filter((entry) => entry.kind === 'item'));

/**
 * すべて偽（押せない）の照会の値の組を作り、overridesで上書きする。
 * @param {Object} [overrides] 上書きする値
 * @returns {Object} MenuItemFacts
 */
function createFacts(overrides = {}) {
    return {
        fileState: { loading: false, busy: false, canManage: true },
        visibleShapeCount: 0,
        canUndo: false,
        hasDraftShape: false,
        canRedo: false,
        canCut: false,
        canCopy: false,
        isClipboardEmpty: true,
        canDelete: false,
        canTransform: false,
        canJoin: false,
        canSplit: false,
        canDeleteSegments: false,
        canConvertToPath: false,
        canGroup: false,
        canUngroup: false,
        canToggleCompound: false,
        canReorder: { bringToFront: false, bringForward: false, sendBackward: false, sendToBack: false },
        hasUnderlay: false,
        display: { outline: false, darkBackground: false, gridVisible: false, underlayVisible: false, dimUnselected: false, floatWindowsVisible: true },
        ...overrides,
    };
}

/**
 * loading・busy・canManageの8通りの組み合わせ。
 * @returns {Array<{loading: boolean, busy: boolean, canManage: boolean}>} 8通り
 */
function allFileStates() {
    const states = [];
    for (const loading of [false, true]) {
        for (const busy of [false, true]) {
            for (const canManage of [false, true]) {
                states.push({ loading, busy, canManage });
            }
        }
    }
    return states;
}

describe('MENU_DEFINITIONS 項目の定義', () => {
    it('メニューは4つで、id・名前・順がファイル・編集・パス・表示', () => {
        assert.deepEqual(
            MENU_DEFINITIONS.map((menu) => [menu.id, menu.label]),
            [['file', 'ファイル'], ['edit', '編集'], ['path', 'パス'], ['view', '表示']],
        );
    });

    it('項目のid・名前・順と区切りの位置が表と一致する', () => {
        for (const menu of MENU_DEFINITIONS) {
            const actual = menu.entries.map((entry) => (entry.kind === 'separator' ? '-' : [entry.id, entry.label]));
            assert.deepEqual(actual, EXPECTED_LAYOUT[menu.id], menu.id);
        }
    });

    it('全42項目で、idの重複が無い', () => {
        assert.equal(ALL_ITEMS.length, 42);
        assert.equal(new Set(ALL_ITEMS.map((entry) => entry.id)).size, 42);
    });

    it('checkableは6項目だけ', () => {
        assert.deepEqual(
            ALL_ITEMS.filter((entry) => entry.checkable).map((entry) => entry.id),
            ['outline', 'background', 'grid', 'underlay', 'dimUnselected', 'hidePanels'],
        );
    });

    it('commandの名前は16個', () => {
        assert.deepEqual(
            ALL_ITEMS.filter((entry) => entry.command !== null).map((entry) => entry.command),
            ['createCanvas', 'openFile', 'importFile', 'exportSprite', 'exportPng', 'exportProjectZip', 'loadUnderlay', 'removeUnderlay', 'eraseSavedData', 'deleteSelectionOrVertices',
                'splitAtVertices', 'deleteSegments', 'convertToPath', 'toggleCompound', 'toggleDimUnselected', 'fitView'],
        );
    });

    it('commandがnullの項目はkeyActionを持つ', () => {
        for (const entry of ALL_ITEMS.filter((candidate) => candidate.command === null)) {
            assert.equal(typeof entry.keyAction, 'string', entry.id);
        }
    });

    it('keyLabelがnullの項目はkeyActionもnull', () => {
        for (const entry of ALL_ITEMS.filter((candidate) => candidate.keyLabel === null)) {
            assert.equal(entry.keyAction, null, entry.id);
        }
    });

    it('titleは開く・インポート・出力（JS）・出力（PNG）・開いているプロジェクトをzipで保存する・下絵を読み込む・下絵を外す・保存データをすべて消去するの8つだけが文字列', () => {
        assert.deepEqual(
            ALL_ITEMS.filter((entry) => entry.title !== null).map((entry) => entry.id),
            ['openFile', 'importFile', 'exportSprite', 'exportPng', 'exportProjectZip', 'loadUnderlay', 'removeUnderlay', 'eraseSavedData'],
        );
    });

    it('定義は凍結されている', () => {
        assert.equal(Object.isFrozen(MENU_DEFINITIONS), true);
        for (const menu of MENU_DEFINITIONS) {
            assert.equal(Object.isFrozen(menu), true);
            assert.equal(Object.isFrozen(menu.entries), true);
            for (const entry of menu.entries) {
                assert.equal(Object.isFrozen(entry), true);
            }
        }
    });
});

/** 仮の値を置く前のglobalThisのプロパティの記述子（キー→記述子またはundefined）。 @type {Map<string, PropertyDescriptor|undefined>} */
const savedDescriptors = new Map();

/** KeyboardShortcutsが登録したkeydownハンドラ。 @type {Function|null} */
let keydownHandler = null;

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
 * keyLabelの文字列を、押すキー（code・ctrlKey・shiftKey）へ読み直す。
 * @param {string} keyLabel 表示するキー（例：`Ctrl+Shift+V`・`Ctrl++`・`Delete`・`Z`）
 * @returns {{code: string, ctrlKey: boolean, shiftKey: boolean}} 押すキー
 */
function parseKeyLabel(keyLabel) {
    let rest = keyLabel;
    let ctrlKey = false;
    let shiftKey = false;
    if (rest.startsWith('Ctrl+') && rest.length > 'Ctrl+'.length) {
        ctrlKey = true;
        rest = rest.slice('Ctrl+'.length);
    }
    if (rest.startsWith('Shift+') && rest.length > 'Shift+'.length) {
        shiftKey = true;
        rest = rest.slice('Shift+'.length);
    }
    let code = rest;
    if (rest === '+') {
        code = 'NumpadAdd';
    } else if (rest === '-') {
        code = 'NumpadSubtract';
    } else if (/^[A-Z]$/.test(rest)) {
        code = `Key${rest}`;
    } else if (/^[0-9]$/.test(rest)) {
        code = `Digit${rest}`;
    }
    return { code, ctrlKey, shiftKey };
}

/**
 * 呼ばれた名前と引数を記録する注入コールバック群を作る（isDragging・isCancelableDragは偽）。
 * @returns {{actions: Object, calls: Array<{name: string, arg: *}>}} コールバック群と記録
 */
function createRecordingActions() {
    const calls = [];
    const actions = new Proxy({}, {
        /**
         * プロパティ参照のトラップ。名前と引数を記録する関数を返す。
         * @param {Object} target 対象（未使用）
         * @param {string|symbol} name 参照されたプロパティ名
         * @returns {Function} コールバック
         */
        get(target, name) {
            return (arg) => {
                if (name === 'isDragging' || name === 'isCancelableDrag') {
                    return false;
                }
                calls.push({ name, arg });
                return true;
            };
        },
    });
    return { actions, calls };
}

describe('MENU_DEFINITIONS 表示するキーと対応表の突き合わせ', () => {
    before(() => {
        installGlobal('HTMLInputElement', class HTMLInputElement {});
        installGlobal('HTMLTextAreaElement', class HTMLTextAreaElement {});
        installGlobal('HTMLElement', class HTMLElement {});
        installGlobal('document', {
            activeElement: null,
            /**
             * 偽のdocumentのaddEventListener。keydownのハンドラだけを保持する。
             * @param {string} type - イベントの種類
             * @param {(event: object) => void} handler - 登録されたハンドラ
             * @returns {void}
             */
            addEventListener(type, handler) {
                if (type === 'keydown') {
                    keydownHandler = handler;
                }
            },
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
        keydownHandler = null;
    });

    it('全keyLabelのキーのkeydownで、keyAction・keyArgの注入の関数が1回呼ばれpreventDefaultされる', () => {
        let checked = 0;
        for (const entry of ALL_ITEMS.filter((candidate) => candidate.keyLabel !== null)) {
            const { actions, calls } = createRecordingActions();
            new KeyboardShortcuts(actions);
            let prevented = false;
            const { code, ctrlKey, shiftKey } = parseKeyLabel(entry.keyLabel);
            keydownHandler({
                code,
                ctrlKey,
                shiftKey,
                altKey: false,
                metaKey: false,
                repeat: false,
                isComposing: false,
                /**
                 * 偽のイベントのpreventDefault。呼ばれたことを記録する。
                 * @returns {void}
                 */
                preventDefault() {
                    prevented = true;
                },
            });
            assert.deepEqual(calls, [{ name: entry.keyAction, arg: entry.keyArg }], entry.id);
            assert.equal(prevented, true, entry.id);
            checked += 1;
        }
        assert.equal(checked, 27);
    });

    it('キャラクターのメニューのキーのある項目は、キャラクターのモードのkeydownで、keyAction・keyArgの注入の関数が1回呼ばれpreventDefaultされる', () => {
        let checked = 0;
        const items = CHARACTER_MENU_DEFINITIONS.flatMap((menu) => menu.entries.filter((entry) => entry.kind === 'item' && entry.keyLabel !== null));
        for (const entry of items) {
            const { actions, calls } = createRecordingActions();
            new KeyboardShortcuts(actions, {}, { mode: EDITOR_MODE.CHARACTER });
            let prevented = false;
            const { code, ctrlKey, shiftKey } = parseKeyLabel(entry.keyLabel);
            keydownHandler({
                code,
                ctrlKey,
                shiftKey,
                altKey: false,
                metaKey: false,
                repeat: false,
                isComposing: false,
                /**
                 * 偽のイベントのpreventDefault。呼ばれたことを記録する。
                 * @returns {void}
                 */
                preventDefault() {
                    prevented = true;
                },
            });
            assert.deepEqual(calls, [{ name: entry.keyAction, arg: entry.keyArg }], entry.id);
            assert.equal(prevented, true, entry.id);
            checked += 1;
        }
        assert.equal(checked, 19);
    });

    it('サウンドのメニューのキーのある項目は、サウンドのモードのkeydownで、keyAction・keyArgの注入の関数が1回呼ばれpreventDefaultされる', () => {
        let checked = 0;
        const items = SOUND_MENU_DEFINITIONS.flatMap((menu) => menu.entries.filter((entry) => entry.kind === 'item' && entry.keyLabel !== null));
        for (const entry of items) {
            const { actions, calls } = createRecordingActions();
            new KeyboardShortcuts(actions, {}, { mode: EDITOR_MODE.SOUND });
            let prevented = false;
            const { code, ctrlKey, shiftKey } = parseKeyLabel(entry.keyLabel);
            keydownHandler({
                code,
                ctrlKey,
                shiftKey,
                altKey: false,
                metaKey: false,
                repeat: false,
                isComposing: false,
                /**
                 * 偽のイベントのpreventDefault。呼ばれたことを記録する。
                 * @returns {void}
                 */
                preventDefault() {
                    prevented = true;
                },
            });
            assert.deepEqual(calls, [{ name: entry.keyAction, arg: entry.keyArg }], entry.id);
            assert.equal(prevented, true, entry.id);
            checked += 1;
        }
        assert.equal(checked, 1);
    });
});

describe('isCanvasManageLocked', () => {
    it('全8通りで、今のCanvasPaletteの式 busy || !canManage || loading と同じ値', () => {
        for (const fileState of allFileStates()) {
            const expected = fileState.busy || !fileState.canManage || fileState.loading;
            assert.equal(isCanvasManageLocked(fileState), expected, JSON.stringify(fileState));
        }
    });

    it('fileStateの3つ以外の項目を持つ値を渡しても結果は変わらない', () => {
        for (const fileState of allFileStates()) {
            const extended = { ...fileState, canvases: [{ id: 'a' }], issue: null, fileNotice: null };
            assert.equal(isCanvasManageLocked(extended), isCanvasManageLocked(fileState));
        }
    });

    it('canManageがtrue以外（undefined等）ならロック中', () => {
        assert.equal(isCanvasManageLocked({ loading: false, busy: false }), true);
        assert.equal(isCanvasManageLocked({ loading: false, busy: false, canManage: 1 }), true);
    });
});

describe('resolveMenuItemStates', () => {
    it('全項目のidがそろい、各値は{enabled, checked}の真偽値', () => {
        const states = resolveMenuItemStates(createFacts());
        assert.deepEqual(Object.keys(states).sort(), ALL_ITEMS.map((entry) => entry.id).sort());
        for (const state of Object.values(states)) {
            assert.equal(typeof state.enabled, 'boolean');
            assert.equal(typeof state.checked, 'boolean');
        }
    });

    it('fileStateの全8通りで、新規・開くは!isCanvasManageLocked、インポート・出力（JS）は!isListLocked', () => {
        for (const fileState of allFileStates()) {
            const states = resolveMenuItemStates(createFacts({ fileState }));
            const label = JSON.stringify(fileState);
            assert.equal(states.newCanvas.enabled, !isCanvasManageLocked(fileState), label);
            assert.equal(states.openFile.enabled, !isCanvasManageLocked(fileState), label);
            assert.equal(states.importFile.enabled, !isListLocked(fileState), label);
            assert.equal(states.exportSprite.enabled, !isListLocked(fileState), label);
        }
    });

    it('開いているプロジェクトをzipで保存するは、fileStateの全8通りで !isListLocked（canManage・見えている図形の数によらない）', () => {
        for (const fileState of allFileStates()) {
            for (const visibleShapeCount of [0, 1, 5]) {
                const states = resolveMenuItemStates(createFacts({ fileState, visibleShapeCount }));
                assert.equal(states.exportProjectZip.enabled, !isListLocked(fileState), `${JSON.stringify(fileState)} ${visibleShapeCount}`);
            }
        }
        const unmanageable = resolveMenuItemStates(createFacts({ fileState: { loading: false, busy: false, canManage: false } }));
        assert.equal(unmanageable.exportProjectZip.enabled, true);
    });

    it('下絵を読み込むは、fileStateの全8通りで !isListLocked（canManageによらない）', () => {
        for (const fileState of allFileStates()) {
            const states = resolveMenuItemStates(createFacts({ fileState }));
            assert.equal(states.loadUnderlay.enabled, !isListLocked(fileState), JSON.stringify(fileState));
        }
    });

    it('保存データをすべて消去するは、fileStateの全8通りで !isListLocked（canManageによらない）', () => {
        for (const fileState of allFileStates()) {
            const states = resolveMenuItemStates(createFacts({ fileState }));
            assert.equal(states.eraseSavedData.enabled, !isListLocked(fileState), JSON.stringify(fileState));
        }
        const unmanageable = resolveMenuItemStates(createFacts({ fileState: { loading: false, busy: false, canManage: false } }));
        assert.equal(unmanageable.eraseSavedData.enabled, true);
    });

    it('下絵を外すはhasUnderlayがtrueのときだけ押せる（true以外は押せない）', () => {
        assert.equal(resolveMenuItemStates(createFacts({ hasUnderlay: true })).removeUnderlay.enabled, true);
        assert.equal(resolveMenuItemStates(createFacts({ hasUnderlay: false })).removeUnderlay.enabled, false);
        assert.equal(resolveMenuItemStates(createFacts({ hasUnderlay: 1 })).removeUnderlay.enabled, false);
        const withoutFact = createFacts();
        delete withoutFact.hasUnderlay;
        assert.equal(resolveMenuItemStates(withoutFact).removeUnderlay.enabled, false);
    });

    it('出力（PNG）は、fileStateの全8通りで !isListLocked && visibleShapeCount > 0', () => {
        for (const fileState of allFileStates()) {
            for (const visibleShapeCount of [0, 1, 5]) {
                const states = resolveMenuItemStates(createFacts({ fileState, visibleShapeCount }));
                assert.equal(
                    states.exportPng.enabled,
                    !isListLocked(fileState) && visibleShapeCount > 0,
                    `${JSON.stringify(fileState)} ${visibleShapeCount}`,
                );
            }
        }
    });

    it('出力（PNG）は、visibleShapeCountが0・未指定・数でないとき押せず、1以上で押せる', () => {
        assert.equal(resolveMenuItemStates(createFacts({ visibleShapeCount: 0 })).exportPng.enabled, false);
        const withoutCount = createFacts();
        delete withoutCount.visibleShapeCount;
        assert.equal(resolveMenuItemStates(withoutCount).exportPng.enabled, false);
        for (const value of ['1', null, true, NaN]) {
            assert.equal(resolveMenuItemStates(createFacts({ visibleShapeCount: value })).exportPng.enabled, false, String(value));
        }
        assert.equal(resolveMenuItemStates(createFacts({ visibleShapeCount: 1 })).exportPng.enabled, true);
    });

    it('busyでは4つとも押せず、canManage偽では新規・開くだけ押せず、loadingでは4つとも押せない', () => {
        const fileItems = ['newCanvas', 'openFile', 'importFile', 'exportSprite'];
        const busy = resolveMenuItemStates(createFacts({ fileState: { loading: false, busy: true, canManage: true } }));
        const unavailable = resolveMenuItemStates(createFacts({ fileState: { loading: false, busy: false, canManage: false } }));
        const loading = resolveMenuItemStates(createFacts({ fileState: { loading: true, busy: false, canManage: true } }));
        const normal = resolveMenuItemStates(createFacts());
        for (const id of fileItems) {
            assert.equal(busy[id].enabled, false, `busy ${id}`);
            assert.equal(loading[id].enabled, false, `loading ${id}`);
            assert.equal(normal[id].enabled, true, `normal ${id}`);
        }
        assert.deepEqual(
            fileItems.map((id) => unavailable[id].enabled),
            [false, false, true, true],
        );
    });

    it('取り消しはcanUndoかhasDraftShapeの一方で押せ、どちらも偽なら押せない', () => {
        assert.equal(resolveMenuItemStates(createFacts()).undo.enabled, false);
        assert.equal(resolveMenuItemStates(createFacts({ canUndo: true })).undo.enabled, true);
        assert.equal(resolveMenuItemStates(createFacts({ hasDraftShape: true })).undo.enabled, true);
    });

    it('やり直しはcanRedo、切り取り・コピー・削除・結合等は対応する照会のとおり', () => {
        const pairs = [
            ['redo', 'canRedo'], ['cut', 'canCut'], ['copy', 'canCopy'], ['duplicate', 'canCopy'], ['delete', 'canDelete'],
            ['flipHorizontal', 'canTransform'], ['flipVertical', 'canTransform'],
            ['join', 'canJoin'], ['splitAtVertices', 'canSplit'], ['deleteSegments', 'canDeleteSegments'],
            ['convertToPath', 'canConvertToPath'],
            ['group', 'canGroup'], ['ungroup', 'canUngroup'], ['compound', 'canToggleCompound'],
        ];
        for (const [id, factName] of pairs) {
            assert.equal(resolveMenuItemStates(createFacts())[id].enabled, false, `${id} 偽`);
            assert.equal(resolveMenuItemStates(createFacts({ [factName]: true }))[id].enabled, true, `${id} 真`);
        }
    });

    it('貼り付け・同じ位置に貼り付けはisClipboardEmptyが偽のときだけ押せる', () => {
        const empty = resolveMenuItemStates(createFacts({ isClipboardEmpty: true }));
        const filled = resolveMenuItemStates(createFacts({ isClipboardEmpty: false }));
        assert.equal(empty.paste.enabled, false);
        assert.equal(empty.pasteInPlace.enabled, false);
        assert.equal(filled.paste.enabled, true);
        assert.equal(filled.pasteInPlace.enabled, true);
    });

    it('「下絵」ツール中はクリップボードが空でなくても貼り付け・同じ位置に貼り付けが押せない', () => {
        const underlay = resolveMenuItemStates(createFacts({ isClipboardEmpty: false, mode: 'underlay' }));
        const select = resolveMenuItemStates(createFacts({ isClipboardEmpty: false, mode: 'select' }));
        const noMode = resolveMenuItemStates(createFacts({ isClipboardEmpty: false }));
        assert.equal(underlay.paste.enabled, false);
        assert.equal(underlay.pasteInPlace.enabled, false);
        assert.equal(select.paste.enabled, true);
        assert.equal(select.pasteInPlace.enabled, true);
        assert.equal(noMode.paste.enabled, true);
        assert.equal(noMode.pasteInPlace.enabled, true);
    });

    it('重なり順の4項目はcanReorderの対応する値のとおり', () => {
        const states = resolveMenuItemStates(createFacts({
            canReorder: { bringToFront: true, bringForward: false, sendBackward: true, sendToBack: false },
        }));
        assert.deepEqual(
            ['bringToFront', 'bringForward', 'sendBackward', 'sendToBack'].map((id) => states[id].enabled),
            [true, false, true, false],
        );
    });

    it('常に押せる項目は、すべての照会が偽でも押せる', () => {
        const states = resolveMenuItemStates(createFacts());
        for (const id of ['selectAll', 'invertSelection', 'outline', 'background', 'grid', 'underlay', 'dimUnselected', 'zoomIn', 'zoomOut', 'resetView', 'fitView', 'hidePanels']) {
            assert.equal(states[id].enabled, true, id);
        }
    });

    it('✓は表示の6項目だけで、floatWindowsVisibleは反転して✓になる', () => {
        const off = resolveMenuItemStates(createFacts());
        for (const id of Object.keys(off)) {
            assert.equal(off[id].checked, false, `既定 ${id}`);
        }
        const on = resolveMenuItemStates(createFacts({
            display: { outline: true, darkBackground: true, gridVisible: true, underlayVisible: true, dimUnselected: true, floatWindowsVisible: false },
        }));
        for (const id of Object.keys(on)) {
            assert.equal(on[id].checked, ['outline', 'background', 'grid', 'underlay', 'dimUnselected', 'hidePanels'].includes(id), `全部ON ${id}`);
        }
        const one = resolveMenuItemStates(createFacts({
            display: { outline: false, darkBackground: true, gridVisible: false, underlayVisible: true, dimUnselected: false, floatWindowsVisible: true },
        }));
        assert.deepEqual(
            ['outline', 'background', 'grid', 'underlay', 'dimUnselected', 'hidePanels'].map((id) => one[id].checked),
            [false, true, false, true, false, false],
        );
    });

    it('true以外の値は偽として扱う', () => {
        const states = resolveMenuItemStates(createFacts({
            canUndo: 1, canRedo: 'true', canCut: {}, canCopy: undefined, canDelete: null, canJoin: 'yes',
            canReorder: { bringToFront: 1 },
            display: { outline: 1, darkBackground: 'true', gridVisible: undefined, underlayVisible: 'yes', dimUnselected: 1, floatWindowsVisible: true },
        }));
        for (const id of ['undo', 'redo', 'cut', 'copy', 'delete', 'join', 'bringToFront']) {
            assert.equal(states[id].enabled, false, id);
        }
        assert.equal(states.outline.checked, false);
        assert.equal(states.background.checked, false);
        assert.equal(states.grid.checked, false);
        assert.equal(states.underlay.checked, false);
        assert.equal(states.dimUnselected.checked, false);
    });

    it('引数を書き換えず、呼ぶたびに新しいオブジェクトを返す', () => {
        const facts = createFacts({ canUndo: true });
        const snapshot = JSON.stringify(facts);
        const first = resolveMenuItemStates(facts);
        const second = resolveMenuItemStates(facts);
        assert.equal(JSON.stringify(facts), snapshot);
        assert.notEqual(first, second);
        assert.notEqual(first.undo, second.undo);
    });
});
