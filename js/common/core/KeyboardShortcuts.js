/**
 * 責務：キーボードショートカットのキー→操作の対応表と、keydownの受理判定（IME変換中・テキスト入力中・修飾キー・
 * Spaceで操作する入力部品（typeがcheckbox・colorのinput。今当たる入力部品は無い）の操作中・ドラッグ中（拡大縮小・回転・グラデーションのハンドルを引く・引き直す・下絵を引く・フリーハンドの線を引く・一覧の行のドラッグ中のcancelの例外を含む）・
 * キーリピート・メニューを開いている間のキーの扱い（注入の照会）・preventDefaultの要否）のみを担う。操作の実体は各エディタの組み立てから注入されたコールバックへ委譲する。
 */

import { OperationMode, CharacterOperationMode } from './InputModes.js';
import { SHAPE_TYPES, ShapeFactory } from './ShapeFactory.js';
import { isTextInputElement, isSpaceOperatedInputElement } from './FocusKeyYieldRules.js';
import { MENU_KEY_ACTION, resolveMenuOpenKey } from './MenuBarRules.js';
import { EDITOR_MODE, isEditorMode } from './EditorModeRules.js';

/**
 * 対応表エントリのShift規則（3値）。本ファイル内でのみ用いる（exportしない）。
 * ・FORBIDDEN：shiftKeyが偽であること（通常のショートカット）
 * ・ANY：shiftKeyを問わない（拡大・縮小。JIS配列のCtrl+Shift+;、US配列のCtrl+Shift+=に対応するため）
 * ・REQUIRED：shiftKeyが真であること（Ctrl+Shift+Zのやり直し、Ctrl+Shift+Vの同じ位置に貼り付け、Ctrl+Shift+Gのフォルダの解除、Shift+矢印キーの10px微調整、Shift+H・Shift+Vの反転）
 * @readonly
 * @enum {string}
 */
const ShiftRule = Object.freeze({
    FORBIDDEN: 'forbidden',
    ANY: 'any',
    REQUIRED: 'required',
});

/**
 * ショートカット対応表の1エントリ（データのみ。操作の実体は持たない）。
 * @typedef {Object} ShortcutBinding
 * @property {string[]} codes 一致とみなすevent.code（物理キー位置）の一覧
 * @property {boolean} ctrl CtrlまたはMeta（⌘）の押下を要するか。true：ctrlKey || metaKeyが真であること、
 *     false：ctrlKey・metaKeyがともに偽であること
 * @property {string} shift Shift規則（ShiftRuleの値）。FORBIDDEN：shiftKeyが偽であること、
 *     ANY：shiftKeyを問わない、REQUIRED：shiftKeyが真であること
 * @property {boolean} repeatable キーリピート（event.repeat）でも実行するか
 * @property {boolean} [preventsDefaultWhenSkipped] ドラッグ中・キーリピート（#handleKeyDownの手順5・6）で実行しなかったときも、preventDefault()だけは行うか
 *     （省くと行わない。ctrl: trueのエントリは、この値によらず行う）
 * @property {string} action 実行する注入コールバック名（ShortcutActionsのプロパティ名）
 * @property {*} [arg] コールバックへ渡す引数（省略時はundefined）
 * @property {ReadonlyArray<string>} [modes] このエントリが働くエディタのモード（EDITOR_MODEの値の並び）。省くとベクターエディタだけ
 */

/**
 * 各エディタの組み立てから注入する操作コールバック群。isDragging・isCancelableDrag以外はショートカットの操作の実体であり、
 * 戻り値true＝受理（preventDefault()する）、false＝受理せず（preventDefault()しない）を表す。
 * @typedef {Object} ShortcutActions
 * @property {() => boolean} isDragging ドラッグ中（InputTrackerのDragTrackerセッション中、一覧の行のドラッグ中、または右のパネルの列の境目のドラッグ中。閾値以前を含む）か。受理判定専用
 * @property {() => boolean} isCancelableDrag Esc（cancel）で中断できるドラッグ＝拡大縮小・回転・グラデーションのハンドルを引く・引き直す・下絵を引く・フリーハンドの線を引くドラッグ（InputModesのCANCELABLE_DRAG_STATES）、または一覧の行のドラッグの最中か（閾値以前を含む）。受理判定専用。
 *     真の間は、cancelだけがShift・Alt・Ctrl（Meta）の押下を問わずisDraggingによる不実行を受けず呼ばれる（findCancelableDragBinding）
 * @property {(mode: string) => boolean} setMode 操作モード（OperationModeの値）へ切り替える
 *     （ペン・曲線のツールで線を引いている途中なら、描いた分を残して終えてから切り替える）
 * @property {() => boolean} selectPenFamilyTool `P`でペンの仲間のツールを選ぶ（今のツールの次の仲間。判定は`ToolRules`の`resolvePenFamilyTool`。
 *     線を引いている途中なら、描いた分を残して終えてから切り替える）。常にtrue
 * @property {(type: string) => boolean} setShapeType 図形種別（SHAPE_TYPESの値）へ切り替える（図形作成モード以外では図形作成モードへも切り替える。
 *     ペン・曲線のツールで線を引いている途中なら、描いた分を残して終えてから切り替える）
 * @property {(direction: 1|-1) => boolean} zoomStep 表示中キャンバスの中心基準で1刻み拡大（1）・縮小（-1）する
 * @property {() => boolean} resetView ビュー変換をリセットする
 * @property {() => boolean} cancel 作成途中の図形の破棄、または選択解除を行う
 *     （ペン・曲線のツールで線を引いている途中は、描いた分を開いたまま残して終える）。
 *     キャラクターエディタでは、引いているアンカー（印・矢印の先・親のリンクの端）を引き始めに戻し（記録しない）、引いていなければアンカーの選択も外す（パーツの選択の解除と同じ）。
 *     Escで中断できるドラッグ中（isCancelableDragが真）は、修飾キーを問わず呼ばれ、引き始めの形に戻して中断する。一覧の行のドラッグ（図形の一覧の並べ替え・キャンバスの一覧の移動）中も同じく呼ばれ、並び・置き場所を変えずに取りやめる
 *     サウンドでは、鳴っている音と待っている鳴らす要求を止め、常にtrue（開いているメニューをEscで閉じるのは呼ぶ前の受理判定で、そのときは呼ばれない）。
 * @property {() => boolean} selectAll 変えられる図形を全て選択する（選択モード以外では選択モードへ切り替えた後）
 *     キャラクターエディタでは、表示しているパーツを全て選択する（キャンバス移動のツールでは先に選択のツールへ）。選択は履歴・保存に入れず、常にtrue
 * @property {() => boolean} deleteSelection 選択中の変えられる図形と選んでいるフォルダを削除する（頂点の選択では選んだ点を消す。振り分けは注入された実体の側）
 *     （ペン・曲線のツールで線を引いている途中は、代わりに最後の点を消す。始点だけならやめる）
 *     キャラクターエディタでは、アンカーを選んでいるときはそのアンカーを削除し、そうでなければ選んでいるパーツを（隠したものも）削除する（元のキャンバスは消さない）。削除した場合のみtrue
 *     サウンドでは、選んでいる音の削除を始め（確認を挟む。受理はSoundLibrary）、結果を待たず常にtrue
 * @property {(direction: 1|-1) => boolean} moveSoundSelection サウンドだけ（↑・↓）。音の一覧の選択を1つ上（-1）か下（1）へ移す。
 *     端で止まって移らないときも常にtrue（ブラウザの画面の送りを起こさないため）
 * @property {() => boolean} toggleSoundPlay サウンドだけ（Space）。選んでいる音を鳴らすか止める（何をするかは注入された実体の側）。
 *     音を選んでいないときも常にtrue（ブラウザの画面の送りを起こさないため）
 * @property {() => boolean} join 選択中の線を結合する（頂点3つ以上の開いたパス・弧の1本を閉じる・2本を1本の開いたパスにする）。
 *     結合した場合のみtrue（結合できない選択ではfalse）
 * @property {() => boolean} bringToFront 選択中の図形を最前面へ移す。並びを変えた場合のみtrue
 *     （何も選んでいない・すでに最前面・ドラッグ中ではfalse）
 *     キャラクターエディタでは、選んでいるパーツ（隠したものも）の重なり順を変える（bringForward・sendBackward・sendToBackも同じ）
 * @property {() => boolean} bringForward 選択中の図形を1つ手前へ移す。並びを変えた場合のみtrue
 *     （何も選んでいない・すでに最前面・ドラッグ中ではfalse）
 * @property {() => boolean} sendBackward 選択中の図形を1つ後ろへ移す。並びを変えた場合のみtrue
 *     （何も選んでいない・すでに最背面・ドラッグ中ではfalse）
 * @property {() => boolean} sendToBack 選択中の図形を最背面へ移す。並びを変えた場合のみtrue
 *     （何も選んでいない・すでに最背面・ドラッグ中ではfalse）
 * @property {() => boolean} undo 直前の編集操作を取り消す。ペン・曲線のツールで線を引いている途中なら、最後の点を消すだけで履歴は変化させない。
 *     それ以外の作成途中の図形があれば、その破棄のみを行い履歴は変化させない。
 *     取り消せる履歴がなくても、ドラッグ中でなければ常にtrue（ブラウザ標準のCtrl+Zを起こさないため）。
 *     キャラクターエディタでは、キャラクターのパーツの履歴（ベクターエディタとは別）を1つ取り消し、常にtrue
 * @property {() => boolean} redo 取り消した編集操作をやり直す。作成途中の図形があれば破棄したうえでやり直す。
 *     やり直せる履歴がなくても、ドラッグ中でなければ常にtrue（ブラウザ標準のCtrl+Y等を起こさないため）。
 *     キャラクターエディタでは、キャラクターのパーツの履歴（ベクターエディタとは別）を1つやり直し、常にtrue
 * @property {() => boolean} copy 選択集合の図形をクリップボードへ記録する。記録した場合のみtrue
 *     （選択集合が空ならfalse＝ページ上の文字の標準のコピーを妨げない）
 * @property {() => boolean} cut 選択集合の図形をクリップボードへ記録して削除する。切り取った場合のみtrue
 *     （選択集合が空・削除の非受理ならfalse）
 * @property {() => boolean} paste クリップボードの図形を貼り付ける。クリップボードが空なら何もしない（操作モードも切り替えない）。
 *     選択モード以外では選択モードへ切り替えてから貼り付ける。クリップボードが空でも常にtrue（ブラウザ標準の貼り付けを起こさないため。
 *     ドラッグ中は受理判定（#handleKeyDownの手順5）によりそもそも呼ばれない）。
 *     「下絵」ツール中は図形を貼らず常にfalse（preventDefaultさせず、ブラウザのpasteイベントを届かせて画像を下絵にするため）。
 *     paste・pasteInPlace・duplicateはドラッグ中を自ら判定しない（undo・redoはコールバックの中で判定する）。
 *     ボタン等ショートカット以外から呼ぶ場合は、呼び出し側でドラッグ中かを判定すること
 * @property {() => boolean} pasteInPlace クリップボードの図形を元と同じ位置に貼り付ける（Ctrl+Shift+V。貼り付けのずらしの段数は読まず変えない）。
 *     クリップボードが空なら何もしない（操作モードも切り替えない）。選択モード以外では選択モードへ切り替えてから貼り付ける。
 *     クリップボードが空でも常にtrue（ブラウザ標準の書式なし貼り付けを起こさないため。ドラッグ中・キーリピートは受理判定により呼ばれない）。
 *     「下絵」ツール中は何もせず常にtrue（書式なし貼り付けのpasteイベントで下絵にならないようにするため）
 * @property {() => boolean} invertSelection 選択を反転する（Ctrl+I。変えられる図形のうち選択されていないものを選択する）。
 *     選択モード以外では選択モードへ切り替えた後（ペン・曲線ツール・フリーハンドで描いたパスを選んでいるときは選択が保たれてその反転になり、ほかのモードからは選択が空になって結果は全選択）。編集操作として記録しない。
 *     図形0個でも常にtrue（ブラウザ標準のCtrl+I（Firefoxのページの情報等）を起こさないため）
 *     キャラクターエディタでは、表示しているパーツのうち選んでいないものを選ぶ（キャンバス移動のツールでは先に選択のツールへ）。選択は履歴・保存に入れず、常にtrue
 * @property {() => boolean} duplicate 選択集合の図形をその場で複製する。ブラウザ標準のブックマーク追加を抑止するため常にtrue。
 *     ドラッグ中を自ら判定せず、ドラッグ中は受理判定により呼ばれないだけ（ショートカット以外から呼ぶ場合の注意はpasteと同じ）
 *     キャラクターエディタでは、アンカーを選んでいるときはそのアンカーの写しを足して写しを選び、そうでなければ選んでいるパーツ（隠したものも）を元のパーツのすぐ手前へ複製して写しを選ぶ。常にtrue
 * @property {() => boolean} resetColors 線を黒・塗りを白にする（D。選択中の図形があればその変えられる図形へ記録し、直前に使った値も更新する。
 *     選択がなければ直前に使った値だけ更新して記録しない。太さは変えない）。操作モードは切り替えず、どの状態でも働く。
 *     ブラウザ標準の動作を起こさないよう常にtrue（ドラッグ中・キーリピートは受理判定により呼ばれない）
 * @property {() => boolean} toggleOutline アウトライン表示を切り替える。表示の状態を切り替えるだけで常にtrue
 * @property {() => boolean} toggleBackground 背景の白/黒を切り替える。表示の状態を切り替えるだけで常にtrue
 * @property {() => boolean} toggleGrid グリッドの表示を切り替える。表示の状態を切り替えるだけで常にtrue
 * @property {() => boolean} toggleCharacterAnchorLinks キャラクターエディタだけ（L）。アンカーから親への点線の表示を切り替える。表示の状態を切り替えるだけで常にtrue
 * @property {() => boolean} toggleUnderlay 下絵の表示を切り替える（B）。表示の状態を切り替えるだけで常にtrue
 * @property {() => boolean} toggleFloatWindows 左のツールバー・右のパネルの列・?devの確認用ウィンドウをまとめて隠す/出す。表示の状態を切り替えるだけで常にtrue
 * @property {() => boolean} startEyedropper スポイトの待ち受けを始める（I。左のツールバーのスポイトのボタンと同一経路）。
 *     選択モード以外では選択モードへ切り替えた後に始める。すでに待ち受け中でも何も変わらず、常にtrue
 *     （ドラッグ中・キーリピートは受理判定により呼ばれない）
 * @property {() => boolean} startUnderlayTool 「下絵」ツールを選び、下絵を表示にする（U。左のツールバーの「下絵」のボタンと同一経路）。常にtrue
 * @property {(delta: {dx: number, dy: number}) => boolean} nudgeSelection 選んでいる図形または頂点を、受け取った移動量（ワールド座標のpx）だけ動かす。
 *     動かした場合のみtrue（動かす対象がないときはfalse＝ブラウザ側の既定の動きを妨げない）
 *     キャラクターエディタでは、アンカーを選んでいるときはそのアンカーを、そうでなければ選んでいて表示しているパーツを動かす（続けた分は1件にまとめる）
 * @property {() => boolean} flipHorizontal 選んでいる図形を、基準点を通る縦の線を軸に左右に反転する（Shift+H。オプションバーの横の反転のボタンと同一経路）。
 *     反転した場合のみtrue（選択（V）で図形を選んでいない・外枠が求まらない・ドラッグ中はfalse＝preventDefault()しない）
 *     キャラクターエディタでは、選んでいて表示しているパーツを反転する（1枚は元のキャンバスの原点を通る縦の線、複数は全体の外枠の中心を通る縦の線。ツールによらず働く。反転した場合のみtrue）
 * @property {() => boolean} flipVertical 選んでいる図形を、基準点を通る横の線を軸に上下に反転する（Shift+V。オプションバーの縦の反転のボタンと同一経路）。
 *     反転した場合のみtrue（選択（V）で図形を選んでいない・外枠が求まらない・ドラッグ中はfalse＝preventDefault()しない）
 *     キャラクターエディタでは、選んでいて表示しているパーツを反転する（1枚は元のキャンバスの原点を通る横の線、複数は全体の外枠の中心を通る横の線。ツールによらず働く。反転した場合のみtrue）
 * @property {() => boolean} group 選んでいるまとまり（図形・フォルダ）を新しいフォルダにまとめる（Ctrl+G。⌘+G）。
 *     ドラッグ中は実行せず、実行した後も（まとめられなくても）ブラウザの標準の動作を起こさないよう常にtrue
 * @property {() => boolean} ungroup 選んでいるフォルダを解除して中身を1段外へ出す（Ctrl+Shift+G。⌘+Shift+G）。
 *     ドラッグ中は実行せず、実行した後も（解除できなくても）ブラウザの標準の動作を起こさないよう常にtrue
 */

/**
 * メニューを開いている間のキーの扱いの注入。どちらも省ける（省いたらisMenuOpenは常に偽、closeMenuは何もしない）。
 * @typedef {Object} MenuKeyGate
 * @property {() => boolean} [isMenuOpen] メニューを開いているか
 * @property {() => void} [closeMenu] メニューを閉じる（開いている間のEsc（cancelのエントリ）で呼ぶ）
 */

/**
 * 矢印キーによる微調整の1回あたりの移動量（ワールド座標のpx）。Shiftなしが1px、Shiftありが10px。
 * スナップの設定には関係しない。矢印キーのエントリの組み立て（NUDGE_DIRECTIONSとの組み合わせ）でのみ用いる（exportしない）。
 * 動く量（1px・Shiftで10px）の定義はここ1か所だけで、ほかに同じ値を書かない。
 * ここでのShiftは「10px動かす」の意味だけを持ち、移動方向の限定（Shift+ドラッグ）とは別。
 * @type {Readonly<{normal: number, shift: number}>}
 */
const NUDGE_STEPS = Object.freeze({ normal: 1, shift: 10 });

/**
 * 矢印キーの4方向（event.codeと移動の符号）。上が縦方向のマイナス、下が縦方向のプラス、左が横方向のマイナス、
 * 右が横方向のプラスで、画面の見た目と一致する。矢印キーのエントリの組み立てでのみ用いる（exportしない）。
 * 4方向の符号の定義はここ1か所だけで、ほかに同じ値を書かない。
 * @type {ReadonlyArray<Readonly<{code: string, x: number, y: number}>>}
 */
const NUDGE_DIRECTIONS = Object.freeze([
    Object.freeze({ code: 'ArrowLeft', x: -1, y: 0 }),
    Object.freeze({ code: 'ArrowRight', x: 1, y: 0 }),
    Object.freeze({ code: 'ArrowUp', x: 0, y: -1 }),
    Object.freeze({ code: 'ArrowDown', x: 0, y: 1 }),
]);

/**
 * キャンバスを持つエディタのモード（ベクターエディタ・キャラクターエディタ）の並び。その両方で働くエントリの`modes`の値。本ファイル内でのみ用いる（exportしない）。
 * @type {ReadonlyArray<string>}
 */
const CANVAS_EDITOR_MODES = Object.freeze([EDITOR_MODE.VECTOR, EDITOR_MODE.CHARACTER]);

/**
 * すべてのエディタのモードの並び。どのモードでも働くエントリの`modes`の値。本ファイル内でのみ用いる（exportしない）。
 * @type {ReadonlyArray<string>}
 */
const ALL_EDITOR_MODES = Object.freeze([...CANVAS_EDITOR_MODES, EDITOR_MODE.SOUND]);

/**
 * 対応表のエントリが、そのモードで働くかを返す（`modes`を省いたエントリはベクターエディタだけ。この判定はここ1か所）。
 * @param {Readonly<ShortcutBinding>} binding 対応表のエントリ
 * @param {string} mode エディタのモード（EDITOR_MODEの値）
 * @returns {boolean} 働くならtrue
 */
function worksInMode(binding, mode) {
    return (binding.modes ?? [EDITOR_MODE.VECTOR]).includes(mode);
}

/**
 * ショートカットの対応表（キー→操作の対応はここ1箇所のみで定義する）。
 * ・図形種別のエントリはSHAPE_TYPESのうち数字キーを持つ種別から生成する（数字キーの無い種別＝`getToolDigit`が`null`。フリーハンドは項を作らない。Digit{n}/Numpad{n} → n = ShapeFactory.getToolDigit(type)。1＝ペン・2＝曲線ツール・3＝弧・4＝矩形・5＝円）。
 *   数字は`ShapeFactory`の対応表の`digit`が決め、`index.html`のボタンのtitleと手動で揃える。
 * ・画面の移動（スペースパン）はInputTracker・CharacterInputTrackerが持つので、キャンバスを持つモードにはSpaceを含めない（同一キーを二重に解釈しないため）。
 *   サウンドにはキャンバスが無く、取り合わないので、サウンドだけのSpaceのエントリ（toggleSoundPlay）を持つ。押し続けたときの繰り返しで画面が送られないよう、
 *   このエントリにはpreventsDefaultWhenSkippedを付ける。
 * ・同一のcode・修飾キーの組み合わせに一致するエントリが、同じモードの中で2件以上存在しないこと（#findBindingは最初の一致を返す）。
 * ・新しいショートカットはエントリの追加（＋必要なら注入コールバックの追加）で対応する。
 * ・モードごとのキー：表は1つのまま、エントリの`modes`（働くエディタのモードの並び。EDITOR_MODEの値）で働くモードを決める。省くとベクターエディタだけ。
 *   KeyboardShortcutsは第3引数の`mode`（省くとベクターエディタ）のエントリだけを使い、注入コールバックの有無の検査もその範囲で行う。
 *   キャラクターエディタでもそのキーを働かせるには、エントリに`modes: CANVAS_EDITOR_MODES`を足す（両方で働く）。キャラクターエディタだけのキーは`modes: [EDITOR_MODE.CHARACTER]`のエントリを足す。
 *   サウンドで働くのは、cancel・deleteSelection（`modes: ALL_EDITOR_MODES`）と、サウンドだけのmoveSoundSelection（↑・↓）・toggleSoundPlay（Space）だけ。
 *   キャラクターエディタのメニューの項目のキー（core/CharacterMenuItemRulesの項目の元のキー）は、テスト（MenuItemRules.test.js）が`modes`にCHARACTERを持つエントリと突き合わせる。
 * ・修飾キー規則：Shiftはshiftプロパティの3値（ShiftRule）で指定する。通常はFORBIDDEN、拡大・縮小のみANY、
 *   やり直しのCtrl+Shift+Zと同じ位置に貼り付けのCtrl+Shift+V、フォルダの解除のCtrl+Shift+G、10px微調整のShift+矢印キー（4つ）、反転のShift+H・Shift+VのみREQUIRED。
 *   矢印キー（ArrowLeft・ArrowRight・ArrowUp・ArrowDown）はShiftの有無で1px（FORBIDDEN）と10px（REQUIRED）に排他的に分かれる
 *   （ctrl: falseのみ。Ctrl付き・Alt付きの矢印キーは一致せず、ブラウザ・OSの操作のまま。サウンドでは↑・↓のShiftなしだけがmoveSoundSelectionに一致し、ほかの矢印キーは一致しない）。KeyZはShiftの有無で取り消し（FORBIDDEN）とやり直し（REQUIRED）に排他的に分かれる。
 *   KeyVはctrlの値とShift規則でV単体（ctrl: false・FORBIDDEN。選択モードへの切り替え）・Ctrl+V（ctrl: true・FORBIDDEN。貼り付け）・
 *   Ctrl+Shift+V（ctrl: true・REQUIRED。同じ位置に貼り付け）・Shift+V（ctrl: false・REQUIRED。縦に反転）の4通りに排他的に区別される。
 *   KeyPはP単体のみ（ctrl: false・FORBIDDEN。引数なしのselectPenFamilyToolを呼び、ペンの仲間のツールを選ぶ。「直前の図形のツールへ戻る」は無い）。
 *   KeyHはShiftの有無でH単体（FORBIDDEN。キャンバス移動への切り替え）とShift+H（REQUIRED。横に反転）の2通りに排他的に分かれる（ctrl: falseのみ。Ctrl+Hは一致しない）。
 *   KeyIはctrlの値でI単体（ctrl: false。スポイトの待ち受けを始める）とCtrl+I（ctrl: true。選択の反転）に排他的に分かれる（いずれもFORBIDDEN）。
 *   KeyDはctrlの値でD単体（ctrl: false。線を黒・塗りを白にする）とCtrl+D（ctrl: true。複製）に排他的に分かれる（いずれもFORBIDDEN）。
 *   KeyZ・KeyX・KeyCも同様にctrlの値で区別される（Z・X・C単体＝表示の切り替え：ctrl: false、Ctrl+Z（取り消し）・Ctrl+X（切り取り）・Ctrl+C（コピー）：ctrl: true）。
 *   KeyUはU単体のみ（ctrl: false。「下絵」ツールを選ぶ）。Ctrl+Uは一致しない。
 *   KeyBはB単体のみ（ctrl: false。下絵の表示の切り替え）。Ctrl+Bは一致しない。
 *   KeyAはctrlの値でA単体（ctrl: false。ベクターエディタでは頂点の選択モードへの切り替え、キャラクターエディタではアンカーのツールへの切り替え＝`modes`で分かれる別のエントリ）とCtrl+A（ctrl: true。全選択）に排他的に分かれる（いずれもFORBIDDEN）。
 *   KeyLはL単体のみ（ctrl: false・FORBIDDEN。キャラクターエディタだけ＝`modes`。アンカーから親への点線の表示の切り替え）。ベクターエディタでは働かない。Ctrl+L（ブラウザのアドレス欄）・Shift+Lは一致しない。
 *   KeyFはF単体のみ（ctrl: false・FORBIDDEN。塗りつぶしツールのモードへの切り替え）。Ctrl+F（ブラウザの検索）・Shift+Fは一致しない。
 *   KeyZのCtrl付きはShiftで取り消し・やり直しに分かれるが、Ctrlなしは単体（FORBIDDEN）のみでShift+Zは一致しない。
 *   KeyGはctrlの値でG単体（ctrl: false・FORBIDDEN。グラデーションのモードへの切り替え）とCtrl付きに分かれ、Ctrl付きはShiftの有無でCtrl+G（FORBIDDEN。フォルダにまとめる）とCtrl+Shift+G（REQUIRED。フォルダの解除）に排他的に分かれる（Shift+Gは一致しない）。
 * ・Tab（左のツールバー・右のパネルの列・?devの確認用ウィンドウをまとめて隠す/出す）は、テキスト入力扱いの欄（太さの欄・テキスト欄＝受理判定の手順2）と
 *   Spaceで操作する入力部品（手順4）にフォーカスがある間は何もせず、ブラウザのフォーカスの移動になる。ボタン・フォーカスなしでは実行され、
 *   受理するためpreventDefault()されてフォーカスは移らない。Shift+Tabは一致せず（FORBIDDEN）ブラウザのフォーカスの移動、
 *   Ctrl+Tabはctrlが一致せず、Alt+Tabは#findBindingがnullを返す。
 * ・割り当てないキー：表示を画面全体に収めるキー・100%で表示する専用のキー（Ctrl+1）・選択中の図形だけを画面に収める操作は無い
 *   （Ctrl+0のresetViewは表示倍率を1.0へ戻し、ワールド原点をキャンバス中央へ置く）。
 *   Ctrl＋矢印・Alt＋矢印は割り当てない（ブラウザ・OSの操作を通すため一致させない）。Shift＋矢印は「10px動かす」で占めているため、方向の限定など別の操作は割り当てられない。
 *   ハサミのツール・点を足す専用のツール・点を足す・消すキー・分割・区間を消す・開くのキーは無い
 *   （点を足すのは、頂点の選択で選んでいる図形の区間を押す、消すのはDelete・Backspace・メニューの「削除」、分割等はボタンだけ）。
 * ・index.htmlの各ボタンのtitle属性（例：「選択 (V)」「横に反転 (Shift+H)」）はこの表と手動で一致させている。
 *   メニューの項目の表示するキー（core/MenuItemRulesのkeyLabel）はこの表とテスト（MenuItemRules.test.js）で突き合わせる。
 * @type {ReadonlyArray<Readonly<ShortcutBinding>>}
 */
const SHORTCUT_BINDINGS = Object.freeze([
    { codes: ['KeyV'], ctrl: false, shift: ShiftRule.FORBIDDEN, repeatable: false, modes: CANVAS_EDITOR_MODES, action: 'setMode', arg: OperationMode.SELECT },
    { codes: ['KeyP'], ctrl: false, shift: ShiftRule.FORBIDDEN, repeatable: false, action: 'selectPenFamilyTool' },
    { codes: ['KeyH'], ctrl: false, shift: ShiftRule.FORBIDDEN, repeatable: false, modes: CANVAS_EDITOR_MODES, action: 'setMode', arg: OperationMode.PAN },
    { codes: ['KeyA'], ctrl: false, shift: ShiftRule.FORBIDDEN, repeatable: false, action: 'setMode', arg: OperationMode.VERTEX },
    { codes: ['KeyA'], ctrl: false, shift: ShiftRule.FORBIDDEN, repeatable: false, modes: [EDITOR_MODE.CHARACTER], action: 'setMode', arg: CharacterOperationMode.CHARACTER_ANCHOR },
    { codes: ['KeyG'], ctrl: false, shift: ShiftRule.FORBIDDEN, repeatable: false, action: 'setMode', arg: OperationMode.GRADIENT },
    { codes: ['KeyF'], ctrl: false, shift: ShiftRule.FORBIDDEN, repeatable: false, action: 'setMode', arg: OperationMode.FILL },
    ...SHAPE_TYPES.filter((type) => ShapeFactory.getToolDigit(type) !== null).map((type) => ({
        codes: [`Digit${ShapeFactory.getToolDigit(type)}`, `Numpad${ShapeFactory.getToolDigit(type)}`],
        ctrl: false,
        shift: ShiftRule.FORBIDDEN,
        repeatable: false,
        action: 'setShapeType',
        arg: type,
    })),
    { codes: ['Digit0', 'Numpad0'], ctrl: true, shift: ShiftRule.FORBIDDEN, repeatable: false, modes: CANVAS_EDITOR_MODES, action: 'resetView' },
    { codes: ['Equal', 'Semicolon', 'NumpadAdd'], ctrl: true, shift: ShiftRule.ANY, repeatable: true, modes: CANVAS_EDITOR_MODES, action: 'zoomStep', arg: 1 },
    { codes: ['Minus', 'NumpadSubtract'], ctrl: true, shift: ShiftRule.ANY, repeatable: true, modes: CANVAS_EDITOR_MODES, action: 'zoomStep', arg: -1 },
    { codes: ['Escape'], ctrl: false, shift: ShiftRule.FORBIDDEN, repeatable: false, modes: ALL_EDITOR_MODES, action: 'cancel' },
    { codes: ['KeyA'], ctrl: true, shift: ShiftRule.FORBIDDEN, repeatable: false, modes: CANVAS_EDITOR_MODES, action: 'selectAll' },
    { codes: ['Delete', 'Backspace'], ctrl: false, shift: ShiftRule.FORBIDDEN, repeatable: false, modes: ALL_EDITOR_MODES, action: 'deleteSelection' },
    // 選択中の線の結合。キーリピートでは実行しない
    { codes: ['KeyJ'], ctrl: false, shift: ShiftRule.FORBIDDEN, repeatable: false, action: 'join' },
    // 重なり順の変更。前へ・後ろへは押しっぱなしで連続実行できるようrepeatable: true、最前面へ・最背面へは繰り返さない。
    // actionを4つに分けるのはcore/がedit/の操作の値（ShapeOrderOperation）を知らないため（wiring/VectorShortcutActionsがperformShapeOrderへつなぐ）
    { codes: ['Home'], ctrl: false, shift: ShiftRule.FORBIDDEN, repeatable: false, modes: CANVAS_EDITOR_MODES, action: 'bringToFront' },
    { codes: ['PageUp'], ctrl: false, shift: ShiftRule.FORBIDDEN, repeatable: true, modes: CANVAS_EDITOR_MODES, action: 'bringForward' },
    { codes: ['PageDown'], ctrl: false, shift: ShiftRule.FORBIDDEN, repeatable: true, modes: CANVAS_EDITOR_MODES, action: 'sendBackward' },
    { codes: ['End'], ctrl: false, shift: ShiftRule.FORBIDDEN, repeatable: false, modes: CANVAS_EDITOR_MODES, action: 'sendToBack' },
    // 取り消し・やり直し（押しっぱなしで連続実行できるようrepeatable: true）
    { codes: ['KeyZ'], ctrl: true, shift: ShiftRule.FORBIDDEN, repeatable: true, modes: CANVAS_EDITOR_MODES, action: 'undo' },
    { codes: ['KeyZ'], ctrl: true, shift: ShiftRule.REQUIRED, repeatable: true, modes: CANVAS_EDITOR_MODES, action: 'redo' },
    { codes: ['KeyY'], ctrl: true, shift: ShiftRule.FORBIDDEN, repeatable: true, modes: CANVAS_EDITOR_MODES, action: 'redo' },
    // コピー・切り取り（キーリピートでは実行しない）・貼り付け・複製（押しっぱなしで連続実行できるようrepeatable: true）
    { codes: ['KeyC'], ctrl: true, shift: ShiftRule.FORBIDDEN, repeatable: false, action: 'copy' },
    { codes: ['KeyX'], ctrl: true, shift: ShiftRule.FORBIDDEN, repeatable: false, action: 'cut' },
    { codes: ['KeyV'], ctrl: true, shift: ShiftRule.FORBIDDEN, repeatable: true, action: 'paste' },
    { codes: ['KeyD'], ctrl: true, shift: ShiftRule.FORBIDDEN, repeatable: true, modes: CANVAS_EDITOR_MODES, action: 'duplicate' },
    // 同じ位置に貼り付け（Ctrl+Shift+V。Ctrl+V（FORBIDDEN）と排他的）・選択の反転（Ctrl+I）。キーリピートでは実行しない
    { codes: ['KeyV'], ctrl: true, shift: ShiftRule.REQUIRED, repeatable: false, action: 'pasteInPlace' },
    { codes: ['KeyI'], ctrl: true, shift: ShiftRule.FORBIDDEN, repeatable: false, modes: CANVAS_EDITOR_MODES, action: 'invertSelection' },
    // フォルダにまとめる（Ctrl+G）・フォルダの解除（Ctrl+Shift+G。Shift規則で排他的）。キーリピートでは実行しない
    { codes: ['KeyG'], ctrl: true, shift: ShiftRule.FORBIDDEN, repeatable: false, action: 'group' },
    { codes: ['KeyG'], ctrl: true, shift: ShiftRule.REQUIRED, repeatable: false, action: 'ungroup' },
    // 表示の切り替え（アウトライン・背景の白/黒・グリッド・下絵。キーリピートでは実行しない）
    { codes: ['KeyZ'], ctrl: false, shift: ShiftRule.FORBIDDEN, repeatable: false, action: 'toggleOutline' },
    { codes: ['KeyX'], ctrl: false, shift: ShiftRule.FORBIDDEN, repeatable: false, modes: CANVAS_EDITOR_MODES, action: 'toggleBackground' },
    { codes: ['KeyC'], ctrl: false, shift: ShiftRule.FORBIDDEN, repeatable: false, modes: CANVAS_EDITOR_MODES, action: 'toggleGrid' },
    { codes: ['KeyL'], ctrl: false, shift: ShiftRule.FORBIDDEN, repeatable: false, modes: [EDITOR_MODE.CHARACTER], action: 'toggleCharacterAnchorLinks' },
    { codes: ['KeyB'], ctrl: false, shift: ShiftRule.FORBIDDEN, repeatable: false, action: 'toggleUnderlay' },
    // 左のツールバー・右のパネルの列・?devの確認用ウィンドウをまとめて隠す/出す（キーリピートでは実行しない）
    { codes: ['Tab'], ctrl: false, shift: ShiftRule.FORBIDDEN, repeatable: false, modes: CANVAS_EDITOR_MODES, action: 'toggleFloatWindows' },
    // 線を黒・塗りを白にする（D。Ctrl+D（複製）とctrlの値で排他的）。キーリピートでは実行しない
    { codes: ['KeyD'], ctrl: false, shift: ShiftRule.FORBIDDEN, repeatable: false, action: 'resetColors' },
    // スポイトの待ち受けを始める（I。Ctrl+I（選択の反転）とctrlの値で排他的）。キーリピートでは実行しない
    { codes: ['KeyI'], ctrl: false, shift: ShiftRule.FORBIDDEN, repeatable: false, action: 'startEyedropper' },
    // 「下絵」ツールを選ぶ（U。Ctrl+Uは一致しない）。キーリピートでは実行しない
    { codes: ['KeyU'], ctrl: false, shift: ShiftRule.FORBIDDEN, repeatable: false, action: 'startUnderlayTool' },
    // 矢印キーによる微調整（選んでいる図形・頂点を動かす）。Shiftなしが1px、Shift併用が10px（NUDGE_STEPS）。
    // 左・右が横方向のマイナス・プラス、上・下が縦方向のマイナス・プラス（NUDGE_DIRECTIONS）。押しっぱなしで連続して動くようrepeatable: true。
    // コールバックは方向によらずnudgeSelection1つで、移動量をargで渡す。Ctrl（⌘）付きのエントリは作らず（ブラウザ・OSの操作を通す）、Alt付きは#findBindingが常に不一致
    ...NUDGE_DIRECTIONS.flatMap((direction) => [
        { step: NUDGE_STEPS.normal, shift: ShiftRule.FORBIDDEN },
        { step: NUDGE_STEPS.shift, shift: ShiftRule.REQUIRED },
    ].map(({ step, shift }) => ({
        codes: [direction.code],
        ctrl: false,
        shift,
        repeatable: true,
        modes: CANVAS_EDITOR_MODES,
        action: 'nudgeSelection',
        arg: Object.freeze({ dx: direction.x * step, dy: direction.y * step }),
    }))),
    // サウンドの音の一覧の選択を移す（↑・↓。押しっぱなしで続けて移るようrepeatable: true）。矢印キーの微調整とはmodesで分かれる
    { codes: ['ArrowUp'], ctrl: false, shift: ShiftRule.FORBIDDEN, repeatable: true, modes: [EDITOR_MODE.SOUND], action: 'moveSoundSelection', arg: -1 },
    { codes: ['ArrowDown'], ctrl: false, shift: ShiftRule.FORBIDDEN, repeatable: true, modes: [EDITOR_MODE.SOUND], action: 'moveSoundSelection', arg: 1 },
    // サウンドの選んでいる音を鳴らす・止める（Space）。キーリピートでは実行せず、画面の送りだけを止める
    { codes: ['Space'], ctrl: false, shift: ShiftRule.FORBIDDEN, repeatable: false, preventsDefaultWhenSkipped: true, modes: [EDITOR_MODE.SOUND], action: 'toggleSoundPlay' },
    // 反転（Shift+H＝横に反転、Shift+V＝縦に反転）。H（キャンバス移動）・V（選択）とはShift規則で、Ctrl+V・Ctrl+Shift+Vとはctrlの値で排他的。
    // キーリピートでは実行しない。actionを2つに分けるのはcore/がedit/の反転の軸（FLIP_AXIS）を知らないため（wiring/VectorShortcutActionsがperformFlipへつなぐ）
    { codes: ['KeyH'], ctrl: false, shift: ShiftRule.REQUIRED, repeatable: false, modes: CANVAS_EDITOR_MODES, action: 'flipHorizontal' },
    { codes: ['KeyV'], ctrl: false, shift: ShiftRule.REQUIRED, repeatable: false, modes: CANVAS_EDITOR_MODES, action: 'flipVertical' },
].map((binding) => Object.freeze(binding)));

/**
 * 対応表のcancel（Esc）のエントリ。Escで中断できるドラッグ・一覧の行のドラッグ中の例外（findCancelableDragBinding）が返す唯一のエントリで、
 * キーの識別はこのエントリのcodesから取る（'Escape'をほかの箇所に書き写さない）。exportしない。
 * @type {Readonly<ShortcutBinding>}
 */
const CANCEL_BINDING = SHORTCUT_BINDINGS.find((binding) => binding.action === 'cancel');

/**
 * Escで中断できるドラッグ（拡大縮小・回転・グラデーション・下絵・フリーハンドの線のドラッグ＝InputModesのCANCELABLE_DRAG_STATES）・一覧の行のドラッグ中のcancel（Esc）の例外の判定（この判定はここ1箇所のみ）。#findBindingの照合より前に使われる。
 * event.codeがcancelのエントリのcodesに含まれ、かつisCancelableDrag()が真のときだけcancelのエントリを返す。
 * Shift・Alt・Ctrl・Metaとevent.repeatは読まない（Escで中断できるドラッグ中は修飾キーを押したままでも中断できるようにするため。
 * 今の#findBindingはAlt押下で常に不一致、cancelはctrl: false・shift: FORBIDDENのため、その照合では拾えない）。
 * documentに触れず、eventを書き換えない。対応表の照合（#findBinding）の結果には影響しない。
 * node --testで確かめるためにexportする（呼び出し元は#handleKeyDownとテストだけ）。
 * Windowsでは、Ctrl+Esc・Alt+Esc・Ctrl+Shift+EscをOSが先に使い、ページにkeydownが届かないことがある。
 * その場合はウィンドウのフォーカスが外れた中断として、DragTrackerのblurの中断で同じく引き始めの形に戻る。
 * @param {{code: string}} event keydownイベント（codeのみ読む）
 * @param {() => boolean} isCancelableDrag Escで中断できるドラッグの最中かの照会。codeが一致したときだけ1回呼ぶ
 * @returns {Readonly<ShortcutBinding> | null} cancelのエントリ（例外が当たらなければnull）
 */
export function findCancelableDragBinding(event, isCancelableDrag) {
    if (!CANCEL_BINDING.codes.includes(event.code)) {
        return null;
    }
    return isCancelableDrag() ? CANCEL_BINDING : null;
}

/**
 * documentのkeydownを購読し、対応表（SHORTCUT_BINDINGS）に一致したキーを注入コールバックへ振り分ける。
 * VectorModel・ViewTransform・InputTrackerインスタンス・DOMのボタン要素は参照しない
 * （documentのkeydown購読とdocument.activeElementの読み取りのみ）。keyupは購読しない。
 * 図形種別・操作モードごとの分岐は持たず、action名によるコールバック呼び出しのみを行う。
 * エディタのモード（第3引数`mode`）のエントリだけを使い、注入の照会`isActive`が偽の間は何もしない（preventDefault()もしない）。
 * ドラッグ中は原則として何も実行しないが、Escで中断できるドラッグ（拡大縮小・回転・グラデーション・下絵のドラッグ）・一覧の行のドラッグ中のcancel（Esc）だけは修飾キーを問わず通す
 * （問い合わせは注入されたisCancelableDragのみ。判定はfindCancelableDragBindingの1か所）。
 */
export class KeyboardShortcuts {
    /**
     * 各エディタの組み立てから注入された操作コールバック群。
     * @type {ShortcutActions}
     */
    #actions;

    /**
     * メニューを開いているかの照会（省いたときは常に偽）。
     * @type {() => boolean}
     */
    #isMenuOpen;

    /**
     * メニューを閉じる関数（省いたときは何もしない）。
     * @type {() => void}
     */
    #closeMenu;

    /**
     * このインスタンスのエディタのモード（EDITOR_MODEの値）で働く対応表のエントリ。
     * @type {ReadonlyArray<Readonly<ShortcutBinding>>}
     */
    #bindings;

    /**
     * 今、このインスタンスが働いてよいかの照会（省いたときは常に真）。
     * @type {() => boolean}
     */
    #isActive;

    /**
     * @param {ShortcutActions} actions - 操作コールバック群。isDragging・isCancelableDragと、`mode`で働く対応表のエントリの全action名が関数であること
     * @param {MenuKeyGate} [menuKeyGate] - メニューを開いている間のキーの扱いの注入（省略可。値があって関数でなければError）
     * @param {{mode?: string, isActive?: () => boolean}} [modeGate] - エディタのモードの注入（省略可）。
     *     `mode`：EDITOR_MODEの値（省くとベクターエディタ）。`isActive`：今働いてよいかの照会（省くと常に真。偽の間はkeydownで何もしない）
     * @throws {Error} 必要なコールバックが欠けている場合（起動時に配線漏れを検出するため）、menuKeyGateの値が関数でない場合、
     *     `mode`が知らない値の場合、`isActive`が関数でない場合
     */
    constructor(actions, menuKeyGate = {}, modeGate = {}) {
        const { mode = EDITOR_MODE.VECTOR, isActive } = modeGate ?? {};
        if (!isEditorMode(mode)) {
            throw new Error(`KeyboardShortcuts: modeが知らない値です: ${String(mode)}`);
        }
        if (isActive !== undefined && typeof isActive !== 'function') {
            throw new Error('KeyboardShortcuts: isActiveは関数で指定してください');
        }
        this.#isActive = isActive ?? (() => true);
        this.#bindings = SHORTCUT_BINDINGS.filter((binding) => worksInMode(binding, mode));
        const requiredNames = new Set(['isDragging', 'isCancelableDrag', ...this.#bindings.map((binding) => binding.action)]);
        const missingNames = [...requiredNames].filter((name) => typeof actions?.[name] !== 'function');
        if (missingNames.length > 0) {
            throw new Error(`KeyboardShortcuts: 操作コールバックが注入されていません: ${missingNames.join(', ')}`);
        }
        this.#actions = actions;

        if (menuKeyGate !== null && typeof menuKeyGate !== 'object') {
            throw new Error('KeyboardShortcuts: menuKeyGateはオブジェクトで指定してください');
        }
        const { isMenuOpen, closeMenu } = menuKeyGate ?? {};
        if ((isMenuOpen !== undefined && typeof isMenuOpen !== 'function') || (closeMenu !== undefined && typeof closeMenu !== 'function')) {
            throw new Error('KeyboardShortcuts: menuKeyGateのisMenuOpen・closeMenuは関数で指定してください');
        }
        this.#isMenuOpen = isMenuOpen ?? (() => false);
        this.#closeMenu = closeMenu ?? (() => {});

        document.addEventListener('keydown', (event) => this.#handleKeyDown(event));
    }

    /**
     * keydownイベントのハンドラ。以下の順で判定する（順序は固定）。
     * 0. 今のモードで働いてよいか（isActive()）が偽なら何もしない（preventDefault()もしない）。
     * 1. IME変換中（event.isComposing）なら何もしない。
     * 2. テキスト入力中（isTextInputElement(document.activeElement)）なら何もしない。
     * 2b. メニューを開いている間（isMenuOpen()が真）は、対応表から一致エントリを探し（#findBinding。Escで中断できるドラッグ中の例外は見ない）、
     *    無ければ何もしない（preventDefault()もしない）。あればresolveMenuOpenKeyの結果がCLOSE（cancelのエントリ）ならcloseMenu()、BLOCKなら何も呼ばず、
     *    どちらもpreventDefault()して終わる（手順3以降へ進まない）。閉じている間は何もしない。
     *    Escでメニューを閉じるだけでcancelの操作（actions.cancel）は呼ばれないため、ペン・曲線のツールで線を引いている途中にメニューを開いてEscで閉じても、線は消えない。
     *    ボタンを押してもフォーカスが移らないブラウザでは、テキスト入力の欄にフォーカスを残したままメニューを開けることがあり、
     *    そのとき手順2が先に効いてEscでメニューが閉じない（欄の外をクリックすれば閉じる）。
     * 3. 一致エントリを求める。まずEscで中断できるドラッグ（拡大縮小・回転・グラデーション・下絵のドラッグ）・一覧の行のドラッグ中のcancelの例外（findCancelableDragBinding。Shift・Alt・Ctrl・Metaを問わず
     *    Escにcancelのエントリを返す）、当たらなければ対応表から探す（#findBinding）。一致なしなら何もしない。
     * 4. ctrl: falseのエントリで、Spaceで操作する入力部品（isSpaceOperatedInputElement(document.activeElement)。
     *    typeがcheckbox・colorのinput。今当たる入力部品は無い）にフォーカスがあるなら何もしない（Ctrl付きのエントリは対象外）。
     *    ON/OFFのボタン（aria-pressedを持つbutton）はこの手順の対象外（Spaceの扱いはInputTrackerが決める）。
     * 5. ドラッグ中（isDragging()が真）なら実行しない。ただし手順3の例外が当たったとき（Escで中断できるドラッグ・一覧の行のドラッグ中のEsc）は実行する
     *    （手順4・6は例外のときもcancelのエントリの値のまま効く＝手順4の入力部品にフォーカスがある間・キーリピートは実行しない。
     *    手順4の入力部品にフォーカスがある間はEscで中断できるドラッグ中でもEscで中断しない。これはドラッグを始めた時点でフォーカスがその入力部品に残っている場合に起こり得る
     *    （今当たる入力部品は無いため、実際には起こらない）。
     * 6. キーリピート（event.repeat）かつrepeatable: falseのエントリなら実行しない。
     * 7. 注入コールバックactions[binding.action](binding.arg)を呼び、trueが返った場合のみpreventDefault()する。
     * preventDefault()の原則：受理した（コールバックがtrueを返した）キーのみpreventDefault()し、受理しなかったキーは
     * preventDefault()しない（IME変換中・テキスト入力中・対応表に一致なし・Spaceで操作する入力部品の操作中・コールバックがfalseを含む）。
     * 例外：ctrl: trueのエントリと、preventsDefaultWhenSkippedを持つエントリが、ドラッグ中（手順5）またはキーリピート（手順6）で実行されなかった場合は、
     * 操作は実行せずpreventDefault()のみ行う（Ctrl+=/-/0/A/Z/Y/C/X/V/D/I/Gでブラウザのズーム・ページ全選択・標準の取り消し/やり直し・
     * 標準のコピー・切り取り・貼り付け（Ctrl+Shift+Vの書式なし貼り付けを含む）・ブックマーク追加・ページの情報・ページ内検索（Ctrl+G）が起きないようにするため。
     * preventsDefaultWhenSkippedは、サウンドのSpaceの押し続けで画面が送られないようにするため）。
     * ほかのctrl: falseのエントリが手順5・6で実行されなかった場合はpreventDefault()もしない。
     * @param {KeyboardEvent} event
     */
    #handleKeyDown(event) {
        // 手順0：今のモードでないインスタンスは何もしない（preventDefault()もしない）
        if (!this.#isActive()) {
            return;
        }
        if (event.isComposing) {
            return;
        }
        if (isTextInputElement(document.activeElement)) {
            return;
        }

        // 手順2b：メニューを開いている間は、対応表に一致したキーをメニューを閉じる（Esc）か無効にする（ほか）だけにする
        if (this.#isMenuOpen()) {
            const menuBinding = this.#findBinding(event);
            if (menuBinding === null) {
                return;
            }
            if (resolveMenuOpenKey({ isCancel: menuBinding === CANCEL_BINDING }) === MENU_KEY_ACTION.CLOSE) {
                this.#closeMenu();
            }
            event.preventDefault();
            return;
        }

        // 手順3：Escで中断できるドラッグ・一覧の行のドラッグ中のcancelの例外（修飾キーを問わない）を先に判定し、当たらなければ対応表の照合
        const dragCancelBinding = findCancelableDragBinding(event, () => this.#actions.isCancelableDrag());
        const binding = dragCancelBinding ?? this.#findBinding(event);
        if (binding === null) {
            return;
        }

        // 手順4：Spaceで操作する入力部品（typeがcheckbox・colorのinput。今当たる入力部品は無い）の操作中、Ctrlなしのショートカットを働かせない
        if (!binding.ctrl && isSpaceOperatedInputElement(document.activeElement)) {
            return;
        }

        // 手順5・6：ドラッグ中（手順3の例外が当たったときを除く）、またはリピート不可エントリのキーリピートは実行しない
        // （例外の判定は手順3のfindCancelableDragBindingの結果を使うだけで、ここに写さない）
        if ((dragCancelBinding === null && this.#actions.isDragging()) || (event.repeat && !binding.repeatable)) {
            if (binding.ctrl || binding.preventsDefaultWhenSkipped) {
                event.preventDefault();
            }
            return;
        }

        if (this.#actions[binding.action](binding.arg) === true) {
            event.preventDefault();
        }
    }

    /**
     * 対応表を走査し、イベントに一致する最初のエントリを返す。キー識別・修飾キー判定はこのメソッドでのみ行う
     * （ただしEscで中断できるドラッグ・一覧の行のドラッグ中のcancel（Esc）の例外はfindCancelableDragBindingが先に判定し、修飾キーを問わない。
     * 例外が当たったときはこのメソッドは呼ばれない。例外が当たらなければ以下の規則のまま）。
     * ・キーはevent.code（物理キー位置）で識別する。event.keyは大文字小文字・Shift併用時の記号化（Shift+1→!）・
     *   キーボード配列・IMEの影響を受けるため用いない（例：JIS配列の;/+キーはkeyが揺れるがcodeはSemicolonで一定）。
     * ・Alt押下時は常に不一致（AltGr＝Ctrl+Altによる文字入力を奪わないため）。
     * ・Meta（⌘）はCtrlと同一視する（macOS対応）。ctrl: trueはctrlKey || metaKeyが真、ctrl: falseは両方が偽であること。
     * ・Shift：エントリのshift（ShiftRule）の3値で判定する。FORBIDDENはshiftKeyが偽であること、
     *   ANY（拡大・縮小のみ）はshiftKeyを問わない（JIS配列のCtrl+Shift+;、US配列のCtrl+Shift+=に対応するため）、
     *   REQUIRED（やり直しのCtrl+Shift+Zと同じ位置に貼り付けのCtrl+Shift+V、フォルダの解除のCtrl+Shift+G、10px微調整のShift+矢印キー、反転のShift+H・Shift+Vのみ）はshiftKeyが真であること。
     * @param {KeyboardEvent} event
     * @returns {Readonly<ShortcutBinding> | null} 一致したエントリ（なければnull）
     */
    #findBinding(event) {
        if (event.altKey) {
            return null;
        }
        const ctrlPressed = event.ctrlKey || event.metaKey;
        return this.#bindings.find((binding) =>
            binding.codes.includes(event.code)
            && binding.ctrl === ctrlPressed
            && KeyboardShortcuts.#matchesShiftRule(binding.shift, event.shiftKey)
        ) ?? null;
    }

    /**
     * Shift規則（ShiftRule）とshiftKeyの押下状態が一致するかを返す。
     * @param {string} rule - エントリのShift規則（ShiftRuleの値）
     * @param {boolean} shiftPressed - event.shiftKey
     * @returns {boolean} ANY：常にtrue、REQUIRED：shiftPressed、FORBIDDEN：!shiftPressed
     *     （ANY・REQUIRED以外の値（shiftの書き忘れ・綴りの誤りを含む）はすべてFORBIDDENとして扱う）
     */
    static #matchesShiftRule(rule, shiftPressed) {
        if (rule === ShiftRule.ANY) {
            return true;
        }
        if (rule === ShiftRule.REQUIRED) {
            return shiftPressed;
        }
        return !shiftPressed;
    }
}
