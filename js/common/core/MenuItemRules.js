/**
 * 責務：メニューの項目の定義と、項目ごとの押せる/押せない・✓の規則、キャンバスの管理のロック（メニューの新規・開くと、キャンバスの一覧の行のボタン（プロジェクトの行の📤・🗑・名前のダブルクリックで出す名前の欄・プロジェクトの一覧の切り替え・プロジェクト・フォルダの行の📤・🗑と下端の＋キャンバス・＋フォルダ・プロジェクトの一覧の「プロジェクト新規作成」を含む）と、キャンバスの一覧の行のドラッグが共有する。キャラクターパレットの＋キャラクター・🗑・名前の欄も同じ判定を使う）。
 * 状態を持たず、DOMにも触れない。importは`ItemListRules`の`isListLocked`と`UnderlayToolRules`の`acceptsShapePaste`だけ。`wiring/VectorMenuItemSource`・`VectorEditorSetup`・`CharacterEditorSetup`（`isCanvasManageLocked`のみ）・`CharacterMenuItemRules`（キャラクターエディタのメニューが共通の項目を取り出す）から使う。`palette/MenuBar`は型の形を揃えるだけでimportしない。
 * `core/`に置く理由は`SidePanelLayoutRules`の先頭と同じ。`KeyboardShortcuts`の対応表はimportしない（対応表と項目のキーの表記・呼ぶ注入の関数名は`MenuItemRules.test.js`が突き合わせる）。
 */
import { isListLocked } from './ItemListRules.js';
import { acceptsShapePaste } from './UnderlayToolRules.js';

/**
 * メニューの項目の定義。
 * @typedef {Object} MenuItemDefinition
 * @property {'item'} kind 項目であること
 * @property {string} id 項目のid
 * @property {string} label 表示する名前
 * @property {string|null} keyLabel 表示するキーの文字列（`Ctrl`表記。キーの無い項目は`null`）
 * @property {string|null} keyAction `keyLabel`のキーで`KeyboardShortcuts`が呼ぶ注入の関数の名前（キーの無い項目は`null`）
 * @property {*} keyArg `keyAction`の引数（無ければ`undefined`）
 * @property {string|null} command `null`なら押したとき`keyAction`（`keyArg`）の注入の関数を呼ぶ。文字列なら各エディタの組み立てが注入する`commands`のその名前の関数を呼ぶ
 * @property {boolean} checkable ✓を出す項目なら`true`
 * @property {string|null} title 項目の`title`（付けない項目は`null`）
 */

/**
 * メニューの区切りの線の定義。
 * @typedef {Object} MenuSeparatorDefinition
 * @property {'separator'} kind 区切りであること
 */

/**
 * メニュー1つの定義。
 * @typedef {Object} MenuDefinition
 * @property {string} id メニューのid（`'file'`・`'edit'`・`'path'`・`'view'`）
 * @property {string} label メニューの名前
 * @property {ReadonlyArray<MenuItemDefinition|MenuSeparatorDefinition>} entries 項目と区切りの並び
 */

/**
 * 項目の状態を求めるための照会の値の組。
 * @typedef {Object} MenuItemFacts
 * @property {{loading: boolean, busy: boolean, canManage: boolean}} fileState `canvasFileOperations.getState()`の3つ
 * @property {number} visibleShapeCount 見えている図形の数（model.getVisibleShapes().length）
 * @property {boolean} canUndo 履歴に取り消せるものがあるか
 * @property {boolean} hasDraftShape 作成途中の図形があるか
 * @property {boolean} canRedo 履歴にやり直せるものがあるか
 * @property {boolean} canCut 切り取れるか
 * @property {boolean} canCopy コピー・複製できるか
 * @property {boolean} isClipboardEmpty クリップボードが空か
 * @property {string} mode 今の操作モード（`inputTracker.getMode()`。貼り付けが「下絵」ツール中は押せないことの判定に使う）
 * @property {boolean} canDelete 削除できるか
 * @property {boolean} canTransform 反転できるか
 * @property {boolean} canJoin 結合できるか
 * @property {boolean} canSplit 頂点で分割できるか
 * @property {boolean} canDeleteSegments 区間を消せるか
 * @property {boolean} canConvertToPath パスに変換できるか
 * @property {boolean} canGroup フォルダにまとめられるか
 * @property {boolean} canUngroup フォルダを解除できるか
 * @property {boolean} canToggleCompound 複合パスを切り替えられるか
 * @property {{bringToFront: boolean, bringForward: boolean, sendBackward: boolean, sendToBack: boolean}} canReorder 重なり順の4操作が働くか
 * @property {boolean} hasUnderlay 開いているキャンバスに下絵があるか
 * @property {{outline: boolean, darkBackground: boolean, gridVisible: boolean, underlayVisible: boolean, dimUnselected: boolean, floatWindowsVisible: boolean}} display `displayState.getState()`のうちベクターエディタのメニューが読む6つ（キャラクターエディタだけの`characterAnchorLinksVisible`は読まない。渡されても見ない）
 */

/**
 * 項目1つの状態。
 * @typedef {Object} MenuItemState
 * @property {boolean} enabled 押せるか
 * @property {boolean} checked ✓を出すか（`checkable`の項目だけ値を持ち、ほかは`false`）
 */

/**
 * 項目の定義を作る。
 * @param {string} id 項目のid
 * @param {string} label 表示する名前
 * @param {string|null} keyLabel 表示するキー
 * @param {string|null} keyAction キーで呼ぶ注入の関数の名前
 * @param {*} keyArg `keyAction`の引数
 * @param {{command?: string|null, checkable?: boolean, title?: string|null}} [extra] 省くと`null`・`false`・`null`
 * @returns {Readonly<MenuItemDefinition>} 凍結した項目の定義
 */
function item(id, label, keyLabel, keyAction, keyArg, { command = null, checkable = false, title = null } = {}) {
    return Object.freeze({ kind: 'item', id, label, keyLabel, keyAction, keyArg, command, checkable, title });
}

/**
 * 区切りの定義。
 * @type {Readonly<MenuSeparatorDefinition>}
 */
const SEPARATOR = Object.freeze({ kind: 'separator' });

/**
 * メニュー1つの定義を作る。
 * @param {string} id メニューのid
 * @param {string} label メニューの名前
 * @param {Array<MenuItemDefinition|MenuSeparatorDefinition>} entries 項目と区切りの並び
 * @returns {Readonly<MenuDefinition>} 凍結したメニューの定義
 */
function menu(id, label, entries) {
    return Object.freeze({ id, label, entries: Object.freeze(entries) });
}

/**
 * メニューの定義（ファイル・編集・パス・表示の順）。項目・区切りの並びはこの1か所。
 * 取り消し・やり直し・削除・結合と、新規・出力（JS）・出力（PNG）・開いているプロジェクトをzipで保存する・開く・インポート・下絵を読み込む・下絵を外す・保存データをすべて消去するは、ボタンを持たずメニューの項目だけで行う（`index.html`にこれらのボタンは無く、`CanvasPalette`のパネルにもボタンの段は無い）。
 * ステータスバー・オプションバー・左のツールバーのボタンの移動と、この定義にない項目の追加（キーの割り当ての追加・変更を含む）は無い。
 * @type {ReadonlyArray<Readonly<MenuDefinition>>}
 */
export const MENU_DEFINITIONS = Object.freeze([
    menu('file', 'ファイル', [
        item('newCanvas', '新規', null, null, undefined, { command: 'createCanvas' }),
        item('openFile', '開く', null, null, undefined, {
            command: 'openFile',
            title: '本アプリで出力したJS（.js）を開きます（キャンバスは新しいキャンバスとして、キャラクターのファイルはキャラクターとして開きます）',
        }),
        item('importFile', 'インポート', null, null, undefined, {
            command: 'importFile',
            title: '本アプリで出力したJS（.js）の図形を、開いているキャンバスへ追加します',
        }),
        SEPARATOR,
        item('exportSprite', '出力（JS）', null, null, undefined, {
            command: 'exportSprite',
            title: 'エディタで開き直せる作業データ入りのスプライトを、JS（.js）のファイルとしてダウンロードします',
        }),
        item('exportPng', '出力（PNG）', null, null, undefined, {
            command: 'exportPng',
            title: '絵全体（隠した図形を除く）を、指定の幅・高さのPNG（.png）の画像としてダウンロードします',
        }),
        item('exportProjectZip', '開いているプロジェクトをzipで保存する', null, null, undefined, {
            command: 'exportProjectZip',
            title: '開いているプロジェクトのすべてのキャンバスを、フォルダの構成のままJS（.js）にして、zip 1つでダウンロードします。キャラクターのファイルもzipの一番上に入れます（エディタで開き直すための控えです。パーツがフォルダに分かれているので、そのままではゲームで読めません）',
        }),
        SEPARATOR,
        item('loadUnderlay', '下絵を読み込む', null, null, undefined, {
            command: 'loadUnderlay',
            title: '画像（PNG・JPEGなど）を下絵として、図形の後ろに表示します',
        }),
        item('removeUnderlay', '下絵を外す', null, null, undefined, {
            command: 'removeUnderlay',
            title: '開いているキャンバスの下絵を消します（取り消せません）',
        }),
        SEPARATOR,
        item('eraseSavedData', '保存データをすべて消去する', null, null, undefined, {
            command: 'eraseSavedData',
            title: 'ブラウザに保存しているキャンバス・キャラクター・音・プロジェクト・フォルダ・下絵・覚えている設定をすべて消去します（取り消せません）',
        }),
    ]),
    menu('edit', '編集', [
        item('undo', '取り消し', 'Ctrl+Z', 'undo', undefined),
        item('redo', 'やり直し', 'Ctrl+Y', 'redo', undefined),
        SEPARATOR,
        item('cut', '切り取り', 'Ctrl+X', 'cut', undefined),
        item('copy', 'コピー', 'Ctrl+C', 'copy', undefined),
        item('paste', '貼り付け', 'Ctrl+V', 'paste', undefined),
        item('pasteInPlace', '同じ位置に貼り付け', 'Ctrl+Shift+V', 'pasteInPlace', undefined),
        SEPARATOR,
        item('duplicate', '複製', 'Ctrl+D', 'duplicate', undefined),
        item('delete', '削除', 'Delete', 'deleteSelection', undefined, { command: 'deleteSelectionOrVertices' }),
        SEPARATOR,
        item('selectAll', 'すべて選択', 'Ctrl+A', 'selectAll', undefined),
        item('invertSelection', '選択の反転', 'Ctrl+I', 'invertSelection', undefined),
        SEPARATOR,
        item('flipHorizontal', '横に反転', 'Shift+H', 'flipHorizontal', undefined),
        item('flipVertical', '縦に反転', 'Shift+V', 'flipVertical', undefined),
    ]),
    menu('path', 'パス', [
        item('join', '結合', 'J', 'join', undefined),
        item('splitAtVertices', '分割', null, null, undefined, { command: 'splitAtVertices' }),
        item('deleteSegments', '区間を消す', null, null, undefined, { command: 'deleteSegments' }),
        item('convertToPath', 'パスに変換', null, null, undefined, { command: 'convertToPath' }),
        SEPARATOR,
        item('group', 'フォルダにまとめる', 'Ctrl+G', 'group', undefined),
        item('ungroup', 'フォルダの解除', 'Ctrl+Shift+G', 'ungroup', undefined),
        SEPARATOR,
        item('compound', '複合パス', null, null, undefined, { command: 'toggleCompound' }),
        SEPARATOR,
        item('bringToFront', '最前面へ', 'Home', 'bringToFront', undefined),
        item('bringForward', '前へ', 'PageUp', 'bringForward', undefined),
        item('sendBackward', '後ろへ', 'PageDown', 'sendBackward', undefined),
        item('sendToBack', '最背面へ', 'End', 'sendToBack', undefined),
    ]),
    menu('view', '表示', [
        item('outline', 'アウトライン', 'Z', 'toggleOutline', undefined, { checkable: true }),
        item('background', '背景（黒）', 'X', 'toggleBackground', undefined, { checkable: true }),
        item('grid', 'グリッド', 'C', 'toggleGrid', undefined, { checkable: true }),
        item('underlay', '下絵', 'B', 'toggleUnderlay', undefined, { checkable: true }),
        item('dimUnselected', '選択パス以外を半透明にする', null, null, undefined, { command: 'toggleDimUnselected', checkable: true }),
        SEPARATOR,
        item('zoomIn', '拡大', 'Ctrl++', 'zoomStep', 1),
        item('zoomOut', '縮小', 'Ctrl+-', 'zoomStep', -1),
        item('resetView', '表示のリセット', 'Ctrl+0', 'resetView', undefined),
        item('fitView', '全体を画面に収める', null, null, undefined, { command: 'fitView' }),
        SEPARATOR,
        item('hidePanels', 'パネルを隠す', 'Tab', 'toggleFloatWindows', undefined, { checkable: true }),
    ]),
]);

/**
 * キャンバスの管理（新規・開く・一覧の行の開く/📤/🗑（プロジェクト・フォルダの行の📤・🗑を含む）・上のプロジェクトの行の📤・🗑・名前のダブルクリックで出す名前の欄・プロジェクトの一覧の切り替え・下端の＋キャンバス・＋フォルダ・プロジェクトの一覧の「プロジェクト新規作成」）をロックする状態かを判定する。
 * メニューの新規・開くの項目の判定と、`CanvasPalette`の行のボタン・下端の2つのボタンの`disabled`（`VectorEditorSetup`が`actions.isManageLocked`へ注入）と、キャンバスの一覧の行のドラッグ（`VectorEditorSetup`が`CanvasListRowDrag`の`isLocked`へ注入）と、`CharacterPalette`の＋キャラクター・行の📤・🗑・名前の欄（`CharacterEditorSetup`が`isManageLocked`へ注入）の1か所。
 * @param {{loading: boolean, busy: boolean, canManage: boolean}} fileState `loading`・`busy`・`canManage`を読む（ほかの項目を持つ値を渡してもよい）
 * @returns {boolean} ロック中なら`true`（`isListLocked(fileState)`が真、または`canManage`が`true`でないとき）
 */
export function isCanvasManageLocked(fileState) {
    return isListLocked(fileState) || fileState.canManage !== true;
}

/**
 * 全項目の押せる/押せない・✓を求める（この判定はこの関数の1か所だけで行う。`palette/MenuBar`は求めた値に従って描くだけ）。引数を書き換えない。`true`以外の値は偽として扱う（`fileState`の`loading`・`busy`は`isListLocked`の扱いに従う）。
 * すべて選択・選択の反転・アウトライン・背景（黒）・グリッド・下絵・拡大・縮小・表示のリセット・パネルを隠すは常に押せる
 * （キーが常に受理するため。押しても何も変わらないことがある。拡大・縮小は倍率の上限・下限でも押せる）。
 * キーの無い全体を画面に収める・選択パス以外を半透明にするも常に押せる（キーの受理とは関係なく、押したときの表示の切り替え・調整が常にできるため）。
 * 開いているプロジェクトをzipで保存するは出力（JS）と同じ（読み込み中・処理中でない。`canManage`・見えている図形の数は見ない）。
 * 出力（PNG）は出力（JS）が押せる条件に加え、見えている図形が1つ以上のとき押せる。
 * 貼り付け・同じ位置に貼り付けはクリップボードが空でなく、かつ「下絵」ツール中でないとき押せる。
 * 下絵を読み込む・保存データをすべて消去するはインポートと同じ（読み込み中・処理中でない。`canManage`は見ない）、下絵を外すは開いているキャンバスに下絵があるとき（`hasUnderlay`）押せる。
 * @param {MenuItemFacts} facts 照会の値の組
 * @returns {Object<string, MenuItemState>} 全項目のidをキーにした新しいオブジェクト
 */
export function resolveMenuItemStates(facts) {
    const fileState = facts.fileState ?? {};
    const canReorder = facts.canReorder ?? {};
    const display = facts.display ?? {};
    const manageEnabled = !isCanvasManageLocked(fileState);
    const listEnabled = !isListLocked(fileState);
    const pasteEnabled = facts.isClipboardEmpty === false && acceptsShapePaste(facts.mode);
    const canTransform = facts.canTransform === true;

    /** 項目idごとの押せるかの値。 @type {Object<string, boolean>} */
    const enabledById = {
        newCanvas: manageEnabled,
        openFile: manageEnabled,
        importFile: listEnabled,
        exportSprite: listEnabled,
        exportProjectZip: listEnabled,
        exportPng: listEnabled && typeof facts.visibleShapeCount === 'number' && facts.visibleShapeCount > 0,
        loadUnderlay: listEnabled,
        eraseSavedData: listEnabled,
        removeUnderlay: facts.hasUnderlay === true,
        undo: facts.canUndo === true || facts.hasDraftShape === true,
        redo: facts.canRedo === true,
        cut: facts.canCut === true,
        copy: facts.canCopy === true,
        paste: pasteEnabled,
        pasteInPlace: pasteEnabled,
        duplicate: facts.canCopy === true,
        delete: facts.canDelete === true,
        selectAll: true,
        invertSelection: true,
        flipHorizontal: canTransform,
        flipVertical: canTransform,
        join: facts.canJoin === true,
        splitAtVertices: facts.canSplit === true,
        deleteSegments: facts.canDeleteSegments === true,
        convertToPath: facts.canConvertToPath === true,
        group: facts.canGroup === true,
        ungroup: facts.canUngroup === true,
        compound: facts.canToggleCompound === true,
        bringToFront: canReorder.bringToFront === true,
        bringForward: canReorder.bringForward === true,
        sendBackward: canReorder.sendBackward === true,
        sendToBack: canReorder.sendToBack === true,
        outline: true,
        background: true,
        grid: true,
        underlay: true,
        dimUnselected: true,
        zoomIn: true,
        zoomOut: true,
        resetView: true,
        fitView: true,
        hidePanels: true,
    };

    /** ✓の値を持つ項目idごとの値。 @type {Object<string, boolean>} */
    const checkedById = {
        outline: display.outline === true,
        background: display.darkBackground === true,
        grid: display.gridVisible === true,
        underlay: display.underlayVisible === true,
        dimUnselected: display.dimUnselected === true,
        hidePanels: display.floatWindowsVisible === false,
    };

    /** @type {Object<string, MenuItemState>} */
    const states = {};
    for (const definition of MENU_DEFINITIONS) {
        for (const entry of definition.entries) {
            if (entry.kind !== 'item') {
                continue;
            }
            states[entry.id] = {
                enabled: enabledById[entry.id],
                checked: entry.checkable ? checkedById[entry.id] : false,
            };
        }
    }
    return states;
}
