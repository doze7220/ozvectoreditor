/**
 * 責務：キャラクターエディタのメニューの項目の定義（ベクターエディタと同じ項目の取り出しと、キャラクターエディタだけの項目：新規キャラクター・出力（JS）・出力（キャラクター一式・zip）・親のリンク）と、項目ごとの押せる/押せない・✓の規則。
 * 状態を持たず、DOMにも触れない。共通の項目は`MenuItemRules`の定義・規則から取り出し、名前・キー・`title`を書き写さない。`wiring/MenuBarWiring`（`itemSource`）・`CharacterEditorSetup`から使う。
 */
import { MENU_DEFINITIONS, isCanvasManageLocked, resolveMenuItemStates } from '../../common/core/MenuItemRules.js';
import { isListLocked } from '../../common/core/ItemListRules.js';

/**
 * 別のメニューから項目を取り出して並べる指定（`pickMenu`の項目の指定の1つ）。
 * @typedef {Object} PickFrom
 * @property {string} menuId 取り出し元のメニューのid（`MENU_DEFINITIONS`の`id`）
 * @property {string} itemId 取り出す項目のid
 */

/**
 * `pickMenu`の項目の指定で、別のメニュー（`menuId`）の項目を指す。
 * @param {string} menuId 取り出し元のメニューのid
 * @param {...string} itemIds 取り出す項目のid（並べる順）
 * @returns {PickFrom[]} 項目の指定の並び（`pickMenu`の項目の並びへ展開して使う）
 */
function fromMenu(menuId, ...itemIds) {
    return itemIds.map((itemId) => ({ menuId, itemId }));
}

/**
 * ベクターエディタのメニューの定義から項目を取り出して、並べたメニューの定義を作る。
 * 項目の指定は、`null`（区切り）・文字列（`menuId`のメニューの項目のid）・`fromMenu`の結果（別のメニューの項目。キャラクターエディタの編集のメニューの重なり順の4つは「パス」のメニューから取り出す）・
 * 項目の定義（`kind: 'item'`のオブジェクト。キャラクターエディタだけの項目をそのまま置く）。
 * 項目・メニューが無ければ、起動時に定義の食い違いを見つけるため`Error`を投げる。
 * @param {string} menuId 作るメニューのid（`MENU_DEFINITIONS`の`id`。名前と、文字列の指定の取り出し元）
 * @param {ReadonlyArray<string|null|PickFrom|Readonly<import('../../common/core/MenuItemRules.js').MenuItemDefinition>>} picks 項目の指定
 * @returns {Readonly<import('../../common/core/MenuItemRules.js').MenuDefinition>} 凍結したメニューの定義
 * @throws {Error} メニュー・項目が`MENU_DEFINITIONS`に無いとき
 */
function pickMenu(menuId, picks) {
    const findMenu = (id) => {
        const found = MENU_DEFINITIONS.find((menu) => menu.id === id);
        if (found === undefined) {
            throw new Error(`CharacterMenuItemRules: MENU_DEFINITIONSにメニュー ${id} がありません`);
        }
        return found;
    };
    const source = findMenu(menuId);
    const separator = source.entries.find((entry) => entry.kind === 'separator');
    const entries = picks.map((pick) => {
        if (pick === null) {
            return separator;
        }
        if (typeof pick === 'object' && pick.kind === 'item') {
            return pick;
        }
        const fromId = typeof pick === 'string' ? menuId : pick.menuId;
        const itemId = typeof pick === 'string' ? pick : pick.itemId;
        const found = findMenu(fromId).entries.find((entry) => entry.kind === 'item' && entry.id === itemId);
        if (found === undefined) {
            throw new Error(`CharacterMenuItemRules: メニュー ${fromId} に項目 ${itemId} がありません`);
        }
        return found;
    });
    return Object.freeze({ id: source.id, label: source.label, entries: Object.freeze(entries) });
}

/**
 * キャラクターエディタだけの項目「新規キャラクター」。名前の文字は`index.html`の「＋キャラクター」のボタンと同じ呼び名。
 * @type {Readonly<import('../../common/core/MenuItemRules.js').MenuItemDefinition>}
 */
const NEW_CHARACTER_ITEM = Object.freeze({
    kind: 'item',
    id: 'newCharacter',
    label: '新規キャラクター',
    keyLabel: null,
    keyAction: null,
    keyArg: undefined,
    command: 'createCharacter',
    checkable: false,
    title: null,
});

/**
 * キャラクターエディタだけの項目「出力（JS）」。開いているキャラクターを、キャラクターファイル1つとして書き出す。
 * @type {Readonly<import('../../common/core/MenuItemRules.js').MenuItemDefinition>}
 */
const EXPORT_CHARACTER_ITEM = Object.freeze({
    kind: 'item',
    id: 'exportCharacter',
    label: '出力（JS）',
    keyLabel: null,
    keyAction: null,
    keyArg: undefined,
    command: 'exportCharacter',
    checkable: false,
    title: '開いているキャラクターを、JS（.js）のファイル1つとしてダウンロードします（パーツのJSは含みません。同じフォルダに置いて使います）',
});

/**
 * キャラクターエディタだけの項目「出力（キャラクター一式・zip）」。キャラクターファイルと使っているキャンバスのJSを1つの zip にして書き出す。
 * @type {Readonly<import('../../common/core/MenuItemRules.js').MenuItemDefinition>}
 */
const EXPORT_CHARACTER_SET_ITEM = Object.freeze({
    kind: 'item',
    id: 'exportCharacterSet',
    label: '出力（キャラクター一式・zip）',
    keyLabel: null,
    keyAction: null,
    keyArg: undefined,
    command: 'exportCharacterSet',
    checkable: false,
    title: '開いているキャラクターと、使っているキャンバスのJS（.js）を、フォルダ1つにまとめたzipでダウンロードします',
});

/**
 * キャラクターエディタだけの項目「親のリンク」。アンカーから親（パーツの置いた点・原点）への点線を出す／隠す。キーは`L`（`KeyboardShortcuts`のキャラクターエディタだけのエントリ）。
 * @type {Readonly<import('../../common/core/MenuItemRules.js').MenuItemDefinition>}
 */
const CHARACTER_ANCHOR_LINKS_ITEM = Object.freeze({
    kind: 'item',
    id: 'characterAnchorLinks',
    label: '親のリンク',
    keyLabel: 'L',
    keyAction: 'toggleCharacterAnchorLinks',
    keyArg: undefined,
    command: null,
    checkable: true,
    title: 'アンカーから親（パーツの置いた点・原点）への点線を出す／隠す',
});

/**
 * キャラクターエディタのメニューの定義（ファイル・編集・表示の順）。項目・区切りの並びはこの1か所。
 * ファイル：新規キャラクター・開く・（区切り）・出力（JS）・出力（キャラクター一式・zip）・開いているプロジェクトをzipで保存する・（区切り）・保存データをすべて消去する。編集：取り消し・やり直し・（区切り）・複製・削除・（区切り）・すべて選択・選択の反転・（区切り）・横に反転・縦に反転・（区切り）・最前面へ・前へ・後ろへ・最背面へ。
 * 表示：背景（黒）・グリッド・親のリンク・（区切り）・拡大・縮小・表示のリセット・全体を画面に収める・（区切り）・パネルを隠す。
 * 共通の項目は`MENU_DEFINITIONS`から`id`で取り出す（名前・キー・`title`は書き写さない）。新しく書く項目は`NEW_CHARACTER_ITEM`・`EXPORT_CHARACTER_ITEM`・`EXPORT_CHARACTER_SET_ITEM`・`CHARACTER_ANCHOR_LINKS_ITEM`の4つだけ。
 *
 * 項目を足す手順（後の作業用）：
 * 1. ベクターエディタと同じ項目を使うなら、`pickMenu`の項目の指定の並びへ`MENU_DEFINITIONS`のidを足す（別のメニューにある項目は`fromMenu('path', 'bringToFront')`のように取り出し元のメニューを添える）。キャラクターエディタだけの項目なら、`NEW_CHARACTER_ITEM`と同じ形の定義を書いて、`pickMenu`の項目の指定へその定義をそのまま置く。
 * 2. 項目にキーがあるなら、`KeyboardShortcuts`の`SHORTCUT_BINDINGS`のそのエントリの`modes`へキャラクターエディタを足す（`MenuItemRules.test.js`が項目のキーと突き合わせる）。
 * 3. `command`のある項目は、`CharacterEditorSetup`が`MenuBarWiring`へ渡す`commands`へその名前の関数を足す（キー専用の項目は、`runShortcutAction`が呼ぶ注入の関数）。
 * 4. 押せる/押せない・✓は下の`resolveCharacterMenuItemStates`へ足す（共通の項目は`resolveMenuItemStates`の結果から取り出される）。
 * @type {ReadonlyArray<Readonly<import('../../common/core/MenuItemRules.js').MenuDefinition>>}
 */
export const CHARACTER_MENU_DEFINITIONS = Object.freeze([
    pickMenu('file', [NEW_CHARACTER_ITEM, 'openFile', null, EXPORT_CHARACTER_ITEM, EXPORT_CHARACTER_SET_ITEM, 'exportProjectZip', null, 'eraseSavedData']),
    pickMenu('edit', ['undo', 'redo', null, 'duplicate', 'delete', null, 'selectAll', 'invertSelection', null, 'flipHorizontal', 'flipVertical', null, ...fromMenu('path', 'bringToFront', 'bringForward', 'sendBackward', 'sendToBack')]),
    pickMenu('view', ['background', 'grid', CHARACTER_ANCHOR_LINKS_ITEM, null, 'zoomIn', 'zoomOut', 'resetView', 'fitView', null, 'hidePanels']),
]);

/**
 * アンカーを選んでいるとき、重なり順の4つを押せなくするために`resolveMenuItemStates`の`canReorder`へ渡す値（全部偽）。
 * @type {Readonly<{bringToFront: boolean, bringForward: boolean, sendBackward: boolean, sendToBack: boolean}>}
 */
const NO_REORDER = Object.freeze({ bringToFront: false, bringForward: false, sendBackward: false, sendToBack: false });

/**
 * キャラクターエディタのメニューの全項目の押せる/押せない・✓を求める（この判定はこの関数の1か所。`palette/MenuBar`は求めた値に従って描くだけ）。
 * 共通の項目は`resolveMenuItemStates`の結果から取り出し、新規キャラクターは`isCanvasManageLocked(characterState)`が偽のとき押せる（`CanvasPalette`のキャンバスの管理のロックと同じ判定）。
 * 出力（JS）・出力（キャラクター一式・zip）は、`characterState`が読み込み中・処理中でなく、開いているキャラクターがある（`openCharacterId`が空でない文字列）とき押せる。
 * 開く・開いているプロジェクトをzipで保存するは、`resolveMenuItemStates`の判定に加えて、`characterState`が読み込み中・処理中でないとき押せる（キャラクター側の処理中に押せない）。開くは`MENU_DEFINITIONS`の`openFile`を取り出した項目で、キャラクターエディタでもキャラクターのファイル・キャンバスのファイルを開く。
 * 取り消し・やり直しは`history`（キャラクターのパーツの履歴）に従い、ベクターエディタの状態（作成途中の図形など）に左右されない。全体を画面に収めるは常に押せる。
 * 複製・削除は`parts.hasSelection`、重なり順の4つは`parts.canReorder`、横・縦に反転は`parts.canFlip`の各値に従う（`resolveMenuItemStates`の`canCopy`・`canDelete`・`canReorder`・`canTransform`へ渡して求める）。すべて選択・選択の反転は常に押せる（ベクターエディタと同じ）。
 * アンカーを選んでいる（`facts.characterAnchors.hasSelection === true`。省くと偽）ときは、複製・削除が押せ、重なり順の4つと横・縦に反転は`parts`に関わらず押せない（アンカーを選んでいる間はパーツを選ばない）。
 * 親のリンクは常に押せ、✓は`facts.display.characterAnchorLinksVisible === true`のとき。
 * 引数を書き換えない。
 * @param {{fileState: {loading: boolean, busy: boolean, canManage: boolean}, display: import('../../common/core/MenuItemRules.js').MenuItemFacts['display'] & {characterAnchorLinksVisible: boolean}, characterState: {loading: boolean, busy: boolean, canManage: boolean, openCharacterId: (string|null)}, history: {canUndo: boolean, canRedo: boolean}, parts: {hasSelection: boolean, canFlip: boolean, canReorder: {bringToFront: boolean, bringForward: boolean, sendBackward: boolean, sendToBack: boolean}}, characterAnchors: {hasSelection: boolean}}} facts
 *     `fileState`：`canvasFileOperations.getState()`の3つ（保存データをすべて消去するの判定）、`display`：`displayState.getState()`の7つ（6つは共通の項目、`characterAnchorLinksVisible`は親のリンクの✓）、`characterState`：`characterFileOperations.getState()`の`loading`・`busy`・`canManage`・`openCharacterId`の4つ（新規キャラクター・開く・出力（JS）・出力（キャラクター一式・zip）・開いているプロジェクトをzipで保存するの判定）、
 *     `history`：キャラクター専用の履歴の`canUndo()`・`canRedo()`（取り消し・やり直しの判定）、
 *     `parts`：`CharacterPartEditor.describeEditState()`の結果（複製・削除・重なり順・反転の判定。省くと全部押せない）、
 *     `characterAnchors`：`CharacterAnchorEditor.describeCharacterAnchorEditState()`の結果（`hasSelection`。複製・削除を押せるようにし、重なり順・反転を押せなくする。省くと偽）
 * @returns {Object<string, import('../../common/core/MenuItemRules.js').MenuItemState>} キャラクターエディタの全項目のidをキーにした新しいオブジェクト
 */
export function resolveCharacterMenuItemStates(facts) {
    const characterAnchorSelected = facts.characterAnchors?.hasSelection === true;
    const commonStates = resolveMenuItemStates({
        fileState: facts.fileState,
        display: facts.display,
        canUndo: facts.history?.canUndo === true,
        canRedo: facts.history?.canRedo === true,
        canCopy: facts.parts?.hasSelection === true || characterAnchorSelected,
        canDelete: facts.parts?.hasSelection === true || characterAnchorSelected,
        canReorder: characterAnchorSelected ? NO_REORDER : facts.parts?.canReorder,
        canTransform: !characterAnchorSelected && facts.parts?.canFlip === true
    });
    const characterState = facts.characterState ?? {};
    const hasOpenCharacter = typeof characterState.openCharacterId === 'string' && characterState.openCharacterId !== '';
    /** @type {Object<string, import('../../common/core/MenuItemRules.js').MenuItemState>} */
    const states = {};
    for (const definition of CHARACTER_MENU_DEFINITIONS) {
        for (const entry of definition.entries) {
            if (entry.kind !== 'item') {
                continue;
            }
            if (entry.id === NEW_CHARACTER_ITEM.id) {
                states[entry.id] = { enabled: !isCanvasManageLocked(characterState), checked: false };
            } else if (entry.id === EXPORT_CHARACTER_ITEM.id || entry.id === EXPORT_CHARACTER_SET_ITEM.id) {
                states[entry.id] = { enabled: !isListLocked(characterState) && hasOpenCharacter, checked: false };
            } else if (entry.id === CHARACTER_ANCHOR_LINKS_ITEM.id) {
                states[entry.id] = { enabled: true, checked: facts.display?.characterAnchorLinksVisible === true };
            } else if (entry.id === 'exportProjectZip' || entry.id === 'openFile') {
                states[entry.id] = { enabled: commonStates[entry.id].enabled && !isListLocked(characterState), checked: false };
            } else {
                states[entry.id] = { enabled: commonStates[entry.id].enabled, checked: commonStates[entry.id].checked };
            }
        }
    }
    return states;
}
