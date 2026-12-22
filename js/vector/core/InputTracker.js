/**
 * 責務：ユーザー入力（図形作成（ペンでは点を打って続けて引く・押したまま引いてヒゲを出す・フリーハンドでは押して引いた跡を集めて補助へ渡す）・選択・範囲選択・本体ドラッグ・ハンドルドラッグ・頂点の複数選択とまとめ移動・外枠のハンドルでの拡大縮小・外枠の角の外側での回転・「下絵」ツールでの下絵の移動・拡大縮小（位置・倍率は注入の口へ渡すだけ）・頂点の選択でのヒゲを引く操作・Altの入口（頂点の選択・ペン）の押下の振り分けと点の切り替えのドラッグ・パン・ズーム。キーはスペースパンのみ）の解釈と
 * Model・ビュー変換への反映（修飾キーの読み取りは、規則の関数へ渡すこと、Ctrlを今働くツール（Ctrlの間だけ選択と頂点の選択を入れ替えたもの）の規則（ModeSwapRules）へ渡すこと、Altで注入された複製を呼ぶかを決めること、Ctrlの間に吸い付き（結合する吸い付き・吸い付くだけ）の照会を省くこと（選択・頂点の選択のドラッグでは、持ち替えに使ったCtrlを押し続けている間を除く。ModeSwapRules.isSnapSuppressed）、Shiftで線を引いている途中の向きを限定するかを決めること、ペンのヒゲのドラッグでShift・Alt・Ctrlを規則の関数（resolvePenHandles・resolveUnitSnapStep）へ渡すこと、拡大縮小のドラッグでShift・Alt・Ctrlを規則の関数へ渡すこと、回転のドラッグでShiftを規則の関数へ渡すこと、グラデーションのドラッグでShift・Ctrlを規則の関数へ渡すこと、下絵のドラッグでShift・Altを規則の関数へ渡すこと、塗りつぶしツールのクリックでShift・Altを規則の関数（resolveFillClickAction）へ渡すこと、ヒゲのドラッグでShift・Ctrlを規則の関数（resolveBezierHandleDragPoint・resolveUnitSnapStep）へ、Altを図形のcreateWithBezierHandleへ渡すことにだけ使う。待ち受け中のクリックと塗りつぶしツールのモードのクリックは当たった図形のidを注入された補助へ渡すだけ）、状態依存の操作（一括削除・取消・全選択・進行中操作の中断・線を引いている途中の最後の点の削除と終える）の公開、編集操作の開始・確定の通知（注入された記録先へ）、
 * および入力状態に応じたカーソル形状のキャンバスへの適用（形の判定は規則の関数へ渡すだけで本クラスは持たない）を担う。グラデーションのモードのホバー・クリックの選択・ハンドルの当たりは注入された位置を規則へ渡すだけ。
 */

import { DragTracker } from '../../common/core/DragTracker.js';
import { resolveWheelZoomFactor, toCanvasScreenPoint, isPanPress } from '../../common/core/CanvasInputRules.js';
import { InputState, OperationMode, CANCELABLE_DRAG_STATES } from '../../common/core/InputModes.js';
import { resolveEffectiveMode, dropsVertexSelection, startsWithSwapCtrl, keepsSwapCtrl, isSnapSuppressed, isReadoutSnapSuppressed } from '../../common/core/ModeSwapRules.js';
import { isTextInputElement, isSpaceYieldedElement } from '../../common/core/FocusKeyYieldRules.js';
import { SHAPE_TYPES } from '../../common/core/ShapeFactory.js';
import { classifyPointHit, classifyPenAltPointHit, findFillToolHit } from '../../common/core/PointHitRules.js';
import { resolveFillClickAction } from './FillToolRules.js';
import { collectVertexHandlesInRect, collectDrawnLineHandles } from '../../common/core/VertexHandleRules.js';
import { resolvePressAction, resolveVertexPressAction, resolveGradientPressAction, resolvePenPressAction } from './PressActionRules.js';
import { keepsSelectionOnModeChange, keepsSelectionOnShapeTypeChange } from './SelectionKeepRules.js';
import { resolveCursorScene, resolveHasLeftLastPoint } from '../../common/core/CursorSceneRules.js';
import { resolveSceneCursor } from '../../common/core/CursorShapeRules.js';
import { hitTestUnderlay, resolveUnderlayDragChange } from '../../common/core/UnderlayDragRules.js';
import { hitTestGradientHandle, resolveGradientHandleDragPoint, resolveGradientRedrawLine } from './GradientToolRules.js';
import { resolveUserClickSelection, resolveMarqueeSelection, resolveVertexMarqueeSelection, resolveVertexClickSelection, resolveGradientPlaceSelection } from '../../common/core/SelectionRules.js';
import { DELETE_ROUTE, resolveDeleteRoute, resolveDoubleClickToggleTarget, resolveInsertionMarker } from './VertexEditRules.js';
import { collectBezierHandles, hitTestBezierHandle, resolveBezierHandleDragPoint } from './BezierHandleRules.js';
import { resolvePenHandles, penHandleViewOf } from './PenHandleRules.js';
import { constrainMoveDirection } from '../../common/core/MoveDirectionRules.js';
import { buildVertexDragUpdates } from './VertexDragRules.js';
import { resolveUnitSnapStep, roundPointToUnit, roundMoveDeltaAtReferenceToUnit, roundConstrainedPointFromOriginToUnit } from '../../common/core/UnitSnapRules.js';
import { resolveReferencePointPosition } from '../../common/core/ReferencePointRules.js';
import { collectScaleFrame, hitTestScaleHandle, computeBoundsScale, toScaleTransform } from '../../common/core/ScaleHandleRules.js';
import { hitTestRotationZone, computeRotationCenter, computeRotationAngle, toRotationTransform } from '../../common/core/RotationRules.js';

/**
 * 当たり分類（#classifyPoint）の結果。ホバー・押下・クリック・カーソル形状の判定で共通に用いる。
 * 型の正本はPointHitRules.jsのPointHit（handleもbodyIdもnullなら空白）。ここでは同じ名前の型の別名を定義し、本ファイルのJSDocから参照できるようにする。
 * @typedef {import('../../common/core/PointHitRules.js').PointHit} PointHit
 */

/**
 * クリックとドラッグを区別する移動量の閾値。スクリーン座標のCSSピクセル。
 * 左ドラッグ（ハンドルドラッグ・本体ドラッグ・範囲選択・拡大縮小・回転）は、押下点からの移動距離がこれを超えた時点で初めて実際の操作を開始する
 * （DragTracker.begin()のthresholdとして渡す。パンには用いない）。
 * @type {number}
 */
const DRAG_START_THRESHOLD = 3;

/**
 * 編集操作（図形一式を変化させる利用者の1回の操作）の開始・確定を受け取る記録先。
 * 実体はmain.jsが注入するHistoryManager（本ファイルはHistoryManager.jsをimportせず、この2メソッドのみを呼ぶ）。
 * `edit/ShapeInserter.js`に同じ内容の定義がある（二重定義。形を変える場合は両方を揃えること）。
 * @typedef {Object} EditRecorder
 * @property {() => void} beginEdit 編集操作の開始を宣言する（その時点の状態を「前の状態」として記録する）
 * @property {() => boolean} commitEdit 編集操作の確定を宣言する（前後で図形一式が変化していれば1件として記録しtrue）
 */

/**
 * 記録先が注入されなかった場合の既定値（何も記録しない）。InputTrackerのコンストラクタ第4引数の省略時に用いる。
 * @type {EditRecorder}
 */
const NO_EDIT_RECORDER = Object.freeze({
    beginEdit() {},
    commitEdit() {
        return false;
    },
});

/**
 * 吸い付き（結合する吸い付き＝端点への吸い付き・吸い付くだけ＝ほかの図形の頂点への吸い付き）の照会と反映、およびフリーハンドの跡を当てはめた線の確定を委ねる補助
 * （実体はmain.jsが注入するedit/EndpointSnapper。本ファイルはedit/をimportしない）。
 * 吸い付き結果（SnapTarget・DrawnStartSnap・VertexSnap）は`x`・`y`（ワールド座標）だけを読み、他のプロパティ（kindを含む）は解釈せずそのまま補助へ返す
 * （結合する吸い付きか吸い付くだけかは補助のisVertexSnapへ問い合わせる）。
 * @typedef {Object} EndpointSnapAssist
 * @property {(shapeType: string, point: {x: number, y: number}) => ({x: number, y: number}|null)} findDrawStartSnap
 *     描き始め（図形作成モードのIDLEのmousemoveの表示と1点目のクリック）で、描く図形種別とワールド座標で吸い付く点を照会する
 *     （結合する吸い付き・吸い付くだけのうち近い方。吸い付かない種別・範囲外はnull）
 * @property {(shapeType: string, point: {x: number, y: number}) => ({x: number, y: number}|null)} findDrawEndSnap
 *     弧・矩形・円のツールの2つ目の点（DRAWINGのmousemove）で吸い付く点を照会する（吸い付くだけだけ。矩形以外・範囲外はnull）
 * @property {(snap: Object|null) => boolean} isVertexSnap
 *     吸い付き結果が吸い付くだけか（表示を、枠が太く中に白い点が残る四角にするかの問い合わせ。結果の種類は本クラスが解釈しない）。既定はfalse
 * @property {(shapeId: string, handleName: string) => ('start'|'end'|null)} resolveDragEndpoint
 *     ハンドルが結合できる線の端点のハンドルなら'start'/'end'、それ以外はnull
 * @property {(dragged: ({shapeId: string, end: string}|null), movingShapeIds: string[], point: {x: number, y: number}) => ({x: number, y: number}|null)} findVertexDragSnap
 *     頂点のハンドルのドラッグ中に吸い付く点を照会する。draggedは動かす点が1つで端点のハンドルのときだけ（結合する吸い付きも照会する）、
 *     それ以外はnull（吸い付くだけだけ）。movingShapeIdsは動かしている点を持つ図形のid（その図形の頂点は吸い付くだけの候補にしない）
 * @property {(startSnap: Object|null, endSnap: Object|null, tool: string) => boolean} commitDrawnLine
 *     描き終えを反映する（両方nullなら何もせずfalse。それ以外は作成途中の図形を破棄して反映しtrue）。`tool`は今の図形種別（解釈せず補助へ渡す）
 * @property {(dragged: {shapeId: string, end: string}, snap: Object) => boolean} joinDraggedEndpoint
 *     ドラッグした端点の結合・閉じるを反映する（開いている編集操作の中で行い、記録は呼び出し側）
 * @property {() => boolean} isDrawingLine 線を引いている途中か（作成途中の図形がペン・曲線のツールの線か）。既定は常にfalse
 *     （補助が注入されないときは今の2クリックの直線のまま動き、以下の項目は呼ばれない）
 * @property {(startSnap: Object|null, point: {x: number, y: number}) => ({x: number, y: number}|null)} findDrawnLinePointSnap
 *     線を引いている途中の吸い付きを照会する（結合する吸い付き＝描き始めの端点を除き、条件を満たせば作成途中の線の始点も対象、
 *     および吸い付くだけ）。既定はnull。結果の種類の項目（kind）は解釈せず、そのまま補助へ返す
 * @property {() => ({x: number, y: number}|null)} getDrawnLineLastPoint 最後に打った点（Shiftで向きを限定する基準点）。なければnull。既定はnull
 * @property {(point: {x: number, y: number}, tool: string) => void} moveDrawnLineTip
 *     線を引いている途中の、付いてくる線の先（作成途中の線の末尾の頂点）を動かす（曲線のツールは引っ張る点も求め直す）。`tool`は今の図形種別（解釈せず補助へ渡す）。既定は何もしない
 *     （補助が無いときは`isDrawingLine`が偽で、この項目は呼ばれない）
 * @property {(startSnap: Object|null, endSnap: Object|null, tool: string, startHandle?: ({x: number, y: number}|null)) => boolean} clickDrawnLine
 *     線を引いている途中のクリックを反映する（`tool`は今の図形種別。解釈せず補助へ渡す。`startHandle`は控えてある始点の外側のヒゲ）。点を打って引き続けるならtrue、終えた（閉じる・開いたまま・つながる）ならfalse。既定はfalse
 * @property {(startSnap: Object|null, tool: string, startHandle?: ({x: number, y: number}|null)) => void} finishDrawnLine 線を開いたまま終える（Esc・ツールの切り替え。`tool`は今の図形種別。`startHandle`は控えてある始点の外側のヒゲ）。既定は何もしない
 * @property {(tool: string) => boolean} removeDrawnLinePoint 最後の点を消す（`tool`は今の図形種別）。引き続けるならtrue、始点だけだったのでやめたならfalse。既定はfalse
 * @property {(tool: string) => boolean} acceptsDrawnLinePress 押したまま引く操作を受けるツールか（ペンだけ真）。既定は偽（押したまま引く操作を始めない）
 * @property {(tool: string, startSnap: Object|null, endSnap: Object|null, starting: boolean) => ({anchor: ({x: number, y: number}|null), withHandles: boolean}|null)} beginDrawnLinePress
 *     押下の種類を求める（`starting`＝待機からの押下。作成途中の線を作った後に呼ぶ）。`InputTracker`は`anchor`・`withHandles`だけを読み、ほかは不透明に補助へ渡し返す。受けないツール・作成途中の線が無いときはnull。既定はnull
 * @property {(press: Object, handles: Object|null) => void} previewDrawnLinePress
 *     押したまま引いている間の見た目を作成途中の線へ反映する（記録しない。`handles`は`resolvePenHandles`の結果）。既定は何もしない
 * @property {(press: Object, handles: Object|null, startSnap: Object|null, startHandle: ({x: number, y: number}|null)) => {drawing: boolean, startHandle: ({x: number, y: number}|null)}} finishDrawnLinePress
 *     離したときの確定（記録は補助側）。`drawing`が真なら線を引き続け、`startHandle`を新しい始点の外側のヒゲの控えにする。既定は`{ drawing: false, startHandle: null }`
 * @property {(press: Object) => void} cancelDrawnLinePress 押したまま引く操作の中断で、押した時点の作成途中の線へ戻す（記録しない）。既定は何もしない
 * @property {(tool: string) => boolean} isDrawnLineTool
 *     図形種別がペン・曲線のツールか（ツールの持ち替えで選択を保つかの規則へ渡す真偽値。図形種別は解釈せず補助へ渡す）。既定は常に偽
 * @property {(tool: string) => boolean} isFreehandTool
 *     図形種別がフリーハンドのツールか（図形種別は解釈せず補助へ渡す。続けて引く線のツール`isDrawnLineTool`とは別。フリーハンドでは吸い付き（結合する吸い付きだけ）・Ctrlを使い、丸め・Shift・Altを使わない）。既定は常に偽
 * @property {(startSnap: Object|null, trace: Array<{x: number, y: number}>, point: {x: number, y: number}) => (Object|null)} findFreehandSnap
 *     フリーハンドを引いている間（離す時点を含む）の描き終えの吸い付きを照会する（`startSnap`は描き始めの吸い付き、`trace`は今までの跡で書き換えない、`point`は丸めていないカーソル位置。
 *     結果の種類は解釈せずそのまま補助へ返す）。既定はnull
 * @property {(trace: Array<{x: number, y: number}>, tool: string, startSnap?: (Object|null), endSnap?: (Object|null)) => boolean} commitFreehandLine
 *     フリーハンドの跡（ワールド座標の点の並び。書き換えない）と描き始め・描き終えの吸い付き（解釈せずそのまま渡す）を渡して当てはめた線を確定させる
 *     （当てはめ・閉じる・描き足し・つなぐの判定、記録・確定した図形の選択は補助側。`tool`は今の図形種別で解釈せず補助へ渡す）。
 *     作れて確定したらtrue、作れなければ何もせずfalse。既定は何もせず偽
 * @property {(startSnap: Object|null) => {sourceShapeId: (*|null), placedHandleNames: string[]}} getDrawnLineAnchorSource
 *     線を引いている途中に出す点の元の照会（`sourceShapeId`＝描き足す元の線の図形id・描き足しでなければnull、`placedHandleNames`＝作成途中の線の打った点のハンドル名）。
 *     `startSnap`は描き始めの吸い付き（解釈せず補助へ渡す）。モデルを変えない。既定は `{ sourceShapeId: null, placedHandleNames: [] }`
 * @property {(endSnap: Object|null) => ({action: string, withHandles: boolean}|null)} resolveDrawnLineClickAction
 *     線を引いている途中でクリックしたら起きること（カーソルの場面用の照会。モデル・記録先を変えない）。`action`は`'close'`・`'join'`・`'finish'`・`'addPoint'`（解釈せず場面の規則へ渡す）。作成途中の線が無ければnull。既定はnull
 * @property {(snap: Object|null) => boolean} isExtendingSnap
 *     描き始めの吸い付きが、今ある線への描き足しになるか（カーソルの場面用の照会。吸い付きの結果の種類は解釈しない）。既定は常にfalse
 * @property {(startSnap: Object|null, endSnap: Object|null) => ('close'|'join'|null)} resolveFreehandEndAction
 *     フリーハンドを描き終えたら閉じる・つなぐになるか（カーソルの場面用の照会。モデル・記録先を変えない）。既定は常にnull
 * @property {(dragged: ({shapeId: string, end: string}|null), snap: (Object|null)) => boolean} canJoinDraggedEndpoint
 *     ドラッグしている端点が、吸い付き先とつながる（結合・閉じる）計画ができるか（カーソルの場面用の照会。モデル・記録先を変えない）。既定は常にfalse
 */

/**
 * 吸い付きの補助が注入されなかった場合の既定値（吸い付かない）。InputTrackerのコンストラクタ第5引数の省略時に用いる。
 * 照会は常にnull、isVertexSnap・commitDrawnLine・joinDraggedEndpointは常にfalse、線を引いている途中かは常にfalse（今の2クリックの直線のまま）。
 * isDrawnLineTool・isFreehandToolは常にfalse（持ち替えで選択を保たない・フリーハンドを始めない）、findFreehandSnapは常にnull、commitFreehandLineは何もせずfalse、getDrawnLineAnchorSourceは `{ sourceShapeId: null, placedHandleNames: [] }`、
 * カーソルの場面用の照会は常に「起きない」（resolveDrawnLineClickAction・resolveFreehandEndActionはnull、isExtendingSnap・canJoinDraggedEndpointはfalse）。
 * 補助が無いときは曲線のツールの作成途中の線も`model.updateDraft`（`Path.updateDraftEnd`＝`setVertex`の追従）で動き、引っ張る点を求め直さない
 * （`startDraft`の始点に重なった2点から作るため、引っ張る点は最初2つとも始点と同じ座標。`setVertex`が終点の側の`control2`を終点の動いた差分だけ一緒に動かすので、
 * `control1`＝始点・`control2`＝終点の直線の形の`'bezier'`の区間1つのパスで確定する。版8の正しいデータ）。
 * 求め直す処理を足さないのは、点を通る曲線の式を`PathJoinRules`の外（図形クラス）へ出さないため。本番では`main.js`が`EndpointSnapper`を補助として注入するので、この経路は通らない。
 * @type {EndpointSnapAssist}
 */
const NO_SNAP_ASSIST = Object.freeze({
    findDrawStartSnap() {
        return null;
    },
    findDrawEndSnap() {
        return null;
    },
    isVertexSnap() {
        return false;
    },
    resolveDragEndpoint() {
        return null;
    },
    findVertexDragSnap() {
        return null;
    },
    commitDrawnLine() {
        return false;
    },
    joinDraggedEndpoint() {
        return false;
    },
    isDrawingLine() {
        return false;
    },
    findDrawnLinePointSnap() {
        return null;
    },
    getDrawnLineLastPoint() {
        return null;
    },
    moveDrawnLineTip() {},
    clickDrawnLine() {
        return false;
    },
    finishDrawnLine() {},
    removeDrawnLinePoint() {
        return false;
    },
    acceptsDrawnLinePress() {
        return false;
    },
    beginDrawnLinePress() {
        return null;
    },
    previewDrawnLinePress() {},
    finishDrawnLinePress() {
        return { drawing: false, startHandle: null };
    },
    cancelDrawnLinePress() {},
    isDrawnLineTool() {
        return false;
    },
    isFreehandTool() {
        return false;
    },
    findFreehandSnap() {
        return null;
    },
    commitFreehandLine() {
        return false;
    },
    getDrawnLineAnchorSource() {
        return { sourceShapeId: null, placedHandleNames: [] };
    },
    resolveDrawnLineClickAction() {
        return null;
    },
    isExtendingSnap() {
        return false;
    },
    resolveFreehandEndAction() {
        return null;
    },
    canJoinDraggedEndpoint() {
        return false;
    },
});

/**
 * 入力の解釈の外へ委ねる補助の束（実体はmain.jsが注入する。本ファイルはedit/をimportしない）。
 * 項目ごとに、関数でなければ既定へ置き換える（省略は正当なためconsole.warnは出さない）。
 * @typedef {Object} InputAssist
 * @property {() => void} duplicateSelection 選択中の図形を同じ位置に複製して複製だけを選択する。
 *     Alt+ドラッグの閾値超過時、ドラッグの編集操作（beginEdit済み）の中で呼ばれ、記録しない。既定は何もしない（複製しない）
 * @property {() => boolean} isPickingShape クリックした図形を外へ渡す待ち受け中か。真の間、選択モード・IDLEの左ボタンの押下は何も始めず、
 *     クリックは当たった図形のidを pickShape へ渡すだけで選択を変えず、カーソルは'cell'になる。外枠とハンドルは待ち受け中も出たままで、押下だけが何も始めない。
 *     取り込んだ直後・待ち受けを始めた直後のカーソルの形は、次の描画フレームの判定し直し（refreshPointer）で決まる（待ち受けの開始・終了は、変更の通知（styleEyedropper.onChange）がmain.jsの判定し直しの予約を呼ぶ）。
 *     選択モード以外から待ち受けを始めるときは、先に選択モードへ切り替える setMode（呼び出し側のmain.jsのensureSelectMode経由）が判定し直しを要求する。判定し直しは次の描画フレームで走るので、待ち受けを始めた後の状態で決まり、'cell'になる。既定は常に偽（待ち受けなし）
 * @property {(shapeId: string) => void} pickShape 待ち受け中にクリックした図形のidを外へ渡す（handleClickが当たった本体がある場合だけ呼ぶ）。
 *     既定は何もしない。渡した先で何をするか（待ち受けの終了を含む）は本クラスは知らない
 * @property {() => (number|null)} getUnitSnapStep スナップ（座標（`Shift`で向きを限定して動かすときなどは移動量）を刻みの倍数へ丸めること。端点への吸い付きとは別）の今効いている刻みの照会
 *     （`null`＝丸めない）。追従・クリックのたびに呼ぶ（コンストラクタからは呼ばない）。戻り値は検証せずUnitSnapRulesの関数へ渡す（正の有限の数値以外は丸めない扱い）。
 *     既定は常に`null`（丸めない）
 * @property {() => ({minX: number, minY: number, maxX: number, maxY: number}|null)} getSelectionFrameBounds 選択中の変えられる図形の外枠
 *     （線の太さを含まない。外枠のハンドルの元）の照会。変えられる選択なしは`null`。外枠のハンドルの当たり・押下・カーソルのたびに呼ぶ。
 *     戻り値は検証せずScaleHandleRulesの関数へ渡す。本体ドラッグの押下（#beginLeftDragのMOVING_SELECTION）でも1回呼び、
 *     ReferencePointRulesのresolveReferencePointPositionへ渡す（`null`なら本体ドラッグは移動量の丸め）。既定は常に`null`（外枠のハンドルなし）
 * @property {() => (string|null)} getReferencePoint 基準点の名前の照会。回転のドラッグの押下（#beginRotateSelection）と本体ドラッグの押下（#beginLeftDragのMOVING_SELECTION）で
 *     それぞれ1回呼び、戻り値は検証せずRotationRulesのcomputeRotationCenter・ReferencePointRulesのresolveReferencePointPositionへ渡す。拡大縮小の経路は基準点を使わない（呼ばない）。既定は常に`null`（外枠の中心）
 * @property {() => void} deleteSelectedItems 選んでいる図形・フォルダの削除の実体（deleteSelectionが受理した後に1回だけ呼ぶ）。
 *     履歴の記録（beginEdit／commitEdit）は実体の側が挟み、本クラスは挟まない。既定は何もしない
 * @property {(shapeId: string, point: {x: number, y: number}, tolerance: number) => ({shapeId: string, handle: string}|null)} insertVertexAt 頂点の選択で区間を押したとき、
 *     図形（shapeId）の区間の上のpoint（ワールド座標）に点を足す実体（handleMouseDownが#beginVertexInsertionで、記録先のbeginEdit()の後に1回だけ呼ぶ。toleranceはワールド換算の許容幅）。
 *     履歴の記録は挟まない（本クラスが開いた編集操作の中で呼ぶ。点を入れてから引いて離すまでを1件にするため）。足したら足した点、足せなければnull。既定は常にnull（足さない）
 * @property {(shapeId: string, point: {x: number, y: number}, tolerance: number) => (import('./PressActionRules.js').InsertionLocation|null)} locateVertexInsertion 区間を押したときに点が入る位置と、その位置の区間の接線の向きの照会
 *     （純粋な照会。図形・選択・履歴を変えない。押下の判定と#vertexInsertionQueryのlocateで呼ぶ）。点が入らない所はnull。既定は常にnull
 * @property {() => boolean} hasRemovableVertices 選んでいる頂点のうち消せるものがあるかの照会（頂点の選択のときのメニューの「削除」の押せる・押せないと、削除の受理に使う）。既定は常に偽
 * @property {() => boolean} removeSelectedVertices 選んでいる頂点を消す実体（deleteSelectionOrVerticesが受理した後に1回だけ呼ぶ）。
 *     履歴の記録は実体の側が挟み、本クラスは挟まない。消したらtrue。既定は常にfalse（消さない）
 * @property {() => (import('./GradientToolRules.js').GradientHandles|null)} getGradientHandles グラデーションのハンドルの位置の照会。グラデーションのモードの
 *     当たり・押下・カーソル・クリックのたびに呼ぶ（コンストラクタからは呼ばない）。反映先のハンドルを出すときだけ値、出さないときは`null`。
 *     戻り値は検証せずGradientToolRulesの関数へ渡す。既定は常に`null`（ハンドルなし）
 * @property {() => boolean} beginGradientDrag グラデーションのドラッグ（ハンドルを引く・引き直す）が閾値を超えた時点で、beginEditより前に1回呼ぶ。
 *     反映先と元の値を控え、引けるときだけ真（偽なら本クラスは編集操作を開かず、以後の追従は何もしない）。既定は常に`false`
 * @property {(shapeId: string) => boolean} canPlaceGradient グラデーションのツールで図形の上から引いて閾値を超えた時点で、選択を変える前に1回呼ぶ純粋な照会。
 *     その図形1つを選んだ後にグラデーションを置ける（反映先の塗りの図形がある）なら真。図形・選択・今の塗り・記録は変えない。既定は常に`false`
 * @property {(handle: ('start'|'end'), point: {x: number, y: number}) => void} previewGradientHandle ハンドルを引いている追従のたびに、
 *     引いているハンドル名と新しい位置（ワールド座標）を渡して映す。既定は何もしない
 * @property {(start: {x: number, y: number}, end: {x: number, y: number}) => void} previewGradientRedraw 引き直している追従のたびに、
 *     引き直しの両端（ワールド座標。スナップ・Shiftの後）を渡して映す。既定は何もしない
 * @property {(restore: boolean) => void} endGradientDrag グラデーションのドラッグを放す（偽）・中断する（真。引き始めの値へ戻す）ときに1回呼ぶ
 *     （beginGradientDragが真だったときだけ）。履歴の記録（beginEdit／commitEdit）は本クラスが挟み、実体は挟まない。既定は何もしない
 * @property {() => (import('../../common/core/UnderlayToolRules.js').UnderlayDrawView|null)} getUnderlayView 下絵の描く内容の照会。下絵のモードの押下・カーソルのたびに呼ぶ
 *     （コンストラクタからは呼ばない）。戻り値は検証せずUnderlayDragRulesの関数へ渡す。既定は常に`null`（下絵なし）
 * @property {() => boolean} beginUnderlayDrag 下絵のドラッグが閾値を超えた時点で1回呼ぶ。引き始めを控え、引けるときだけ真
 *     （偽なら以後の追従・離す・中断は何もしない）。編集操作は開かない。既定は常に`false`
 * @property {(change: import('../../common/core/UnderlayDragRules.js').UnderlayDragChange) => void} previewUnderlayDrag 追従のたびに変化を渡して映す
 *     （位置・倍率に直して範囲に収めるのは実体の側）。既定は何もしない
 * @property {(restore: boolean) => void} endUnderlayDrag 下絵のドラッグを放す（偽。覚える）・中断する（真。引き始めへ戻す）ときに1回呼ぶ
 *     （beginUnderlayDragが真だったときだけ）。履歴の記録はしない。既定は何もしない
 * @property {(shapeId: string, handle: string, selects: boolean) => boolean} retractAnchorAt 点の切り替え（頂点の選択・ペンのAltの入口）で、点を押して動かさずに離したときに1回呼ぶ。
 *     点のヒゲをしまう実体（履歴の記録は実体の側が挟む。`selects`が真なら操作した図形・点を選ぶ）。変えたらtrue。既定は常にfalse
 * @property {(shapeId: string, handle: string, selects: boolean) => boolean} beginAnchorPull 点の切り替えのドラッグが閾値を超えた時点で、beginEditより前に1回呼ぶ。
 *     元の図形・点を控え、引けるときだけ真（偽なら本クラスは編集操作を開かず、以後の追従は何もしない）。既定は常に`false`
 * @property {(point: {x: number, y: number}) => void} previewAnchorPull 点の切り替えのドラッグの追従のたびに、引いた先（ワールド座標）を渡して映す（記録しない）。既定は何もしない
 * @property {() => void} endAnchorPull 点の切り替えのドラッグを放す・中断するときに1回呼ぶ（beginAnchorPullが真だったときだけ。控えを消す）。既定は何もしない
 * @property {(shapeId: string, handle: string) => boolean} canConvertAnchorAt その点が点の切り替えの効く点（変えられるパスの点）かの照会（純粋な照会）。ペンのAltの入口の判定に使う。既定は常にfalse
 * @property {(shapeId: string, handle: string) => boolean} toggleAnchorAt 頂点の選択で点をダブルクリックしたとき（handleDoubleClickが規則の結果を受けて1回だけ呼ぶ）、
 *     その点の角⇔なめらかを切り替える実体（ヒゲのある点はヒゲをしまって角に、ヒゲの無い点は前後の点を結ぶ向きのヒゲを出してなめらかに。履歴の記録は実体の側が挟み、取り消し1件）。
 *     変えたらtrue。既定は常にfalse（切り替えない）
 * @property {() => void} notifyFreehandTraceChange フリーハンドの跡が変わった・消えたことを外へ伝える（引いている間はモデルが変わらないので再描画のきっかけに使う）。
 *     跡そのものは`getFreehandTraceView`で照会させる。既定は何もしない
 * @property {() => void} notifyInsertionMarkerChange 点が入る位置の印が変わった・消えたことを外へ伝える（マウスを動かしても図形が変わらないので再描画のきっかけに使う）。
 *     印そのものは`getInsertionMarkerView`で照会させる。既定は何もしない
 * @property {() => void} notifyEffectiveModeChange 今働くツール（`Ctrl`の間だけ選択と頂点の選択を入れ替えたもの。`getEffectiveMode()`）が変わったことを外へ伝える（点・ヒゲ・外枠の表示が今働くツールで決まるので再描画のきっかけに使う。
 *     変わったときだけ呼ぶ）。今の値そのものは`getEffectiveMode()`で照会させる。既定は何もしない
 * @property {(shapeId: string) => boolean} paintFill 塗りつぶしツールのモードのクリック（修飾キーなし）で、当たった先の図形のidを渡して今の塗りで塗る実体。
 *     履歴の記録は実体の側が挟む。変えたらtrue。既定は常にfalse（何もしない）
 * @property {(shapeId: string) => boolean} paintStroke 塗りつぶしツールのモードのShift＋クリックで、図形のidを渡して今の線にする実体。既定は常にfalse
 * @property {(shapeId: string) => boolean} pickFill 塗りつぶしツールのモードのAlt＋クリックで、図形のidを渡して図形の塗りを今の塗りに拾う実体（図形・履歴は変えない）。既定は常にfalse
 * @property {(shapeId: string) => boolean} pickStroke 塗りつぶしツールのモードのShift＋Alt＋クリックで、図形のidを渡して図形の線を今の線に拾う実体（図形・履歴は変えない）。既定は常にfalse
 * @property {(shapeId: string) => void} applyNewShapeFillGradient 描き終えて確定した図形（handleClickのDRAWINGの確定）のidを、
 *     commitDraftの直後・commitEditの前に渡し、今の塗りのグラデーションをその図形へ置かせる実体（記録は呼び出し側の編集操作の中。入れ子にしない）。既定は何もしない
 * @property {() => void} requestPointerRefresh カーソルの形などの判定し直し（refreshPointer）の要求。操作の終わり・モードや図形種別の切り替えなどで呼ぶ
 *     （実体はmain.jsのPointerRefreshScheduler.request。次の描画フレームに1回へまとめて、refreshPointerを呼ばせる）。既定は何もしない（判定し直さない）
 * @property {(scene: import('../../common/core/CursorSceneRules.js').CursorScene, baseCursor: string) => string} resolveCursorValue 場面と、形の表（CursorShapeRules.resolveSceneCursor）で得た今の形を渡し、キャンバスへ当てるcursorの値を返す口
 *     （実体はmain.jsが注入するCursorSpriteWiring.resolveCursor。絵があれば絵の値の後ろに今の形をつないだ値、無ければ今の形）。
 *     #updateCursorのたびに呼ぶ。コンストラクタの中の#updateCursor()からも呼ばれるため、注入する実体はInputTrackerの生成より前に作っておく。既定は今の形（baseCursor）をそのまま返す
 * @property {() => boolean} isEditorActive 今、このエディタ（ベクターエディタ）が入力を受けてよいかの照会。偽の間は`keydown`（Space）を解釈しない（preventDefaultもしない）。
 *     2つのモードがdocumentのkeydownを取り合わないためのもの。`keyup`・`blur`・`mouseup`では見ない（押したままモードが切り替わり、切り替え先で離したときに、
 *     こちらに「押している」控えが残らないよう、離す側の処理は常に控えを解く）。既定は常に真（省くと動きは変わらない）
 */

/**
 * 第7引数の補助が注入されなかった場合の既定値（複製しない・待ち受けなし・図形を渡さない・丸めない・外枠のハンドルなし・回転の中心は外枠の中心・削除しない・点を足さない（nullを返す）・点が入る位置なし・グラデーションのハンドルなし・グラデーションのドラッグを始めない・図形の上から引いてもグラデーションを置けない・下絵なし・下絵のドラッグを始めない・点の切り替えのドラッグを始めない・点の切り替えの効く点なし・ダブルクリックで切り替えない・フリーハンドの跡の変化を伝えない・点が入る位置の印の変化を伝えない・今働くツールの変化を伝えない・塗る／線を変える／拾うは何もせず偽・描き終えた図形に今の塗りのグラデーションを置かない・カーソルの形などの判定し直しを要求しない・カーソルの値は今の形のまま・常に入力を受けてよい）。
 * @type {InputAssist}
 */
const NO_INPUT_ASSIST = Object.freeze({
    duplicateSelection() {},
    isPickingShape() {
        return false;
    },
    pickShape() {},
    getUnitSnapStep() {
        return null;
    },
    getSelectionFrameBounds() {
        return null;
    },
    getReferencePoint() {
        return null;
    },
    deleteSelectedItems() {},
    insertVertexAt() {
        return null;
    },
    locateVertexInsertion() {
        return null;
    },
    hasRemovableVertices() {
        return false;
    },
    removeSelectedVertices() {
        return false;
    },
    getGradientHandles() {
        return null;
    },
    beginGradientDrag() {
        return false;
    },
    canPlaceGradient() {
        return false;
    },
    previewGradientHandle() {},
    previewGradientRedraw() {},
    endGradientDrag() {},
    getUnderlayView() {
        return null;
    },
    beginUnderlayDrag() {
        return false;
    },
    previewUnderlayDrag() {},
    endUnderlayDrag() {},
    retractAnchorAt() {
        return false;
    },
    beginAnchorPull() {
        return false;
    },
    previewAnchorPull() {},
    endAnchorPull() {},
    canConvertAnchorAt() {
        return false;
    },
    toggleAnchorAt() {
        return false;
    },
    notifyFreehandTraceChange() {},
    notifyInsertionMarkerChange() {},
    notifyEffectiveModeChange() {},
    paintFill() {
        return false;
    },
    paintStroke() {
        return false;
    },
    pickFill() {
        return false;
    },
    pickStroke() {
        return false;
    },
    applyNewShapeFillGradient() {},
    requestPointerRefresh() {},
    resolveCursorValue(scene, baseCursor) {
        return baseCursor;
    },
    isEditorActive() {
        return true;
    },
});

/**
 * マウスイベントでCtrl（macOSの⌘を含む）が押されているかを読み取る。
 * 用途は、スナップの一時無効（Ctrlの間は丸めない）、吸い付き（結合する吸い付き・吸い付くだけ）の省略。
 * ただし選択・頂点の選択のドラッグでは、持ち替えに使ったCtrlを押し続けている間は止めない（本関数の値をModeSwapRules.isSnapSuppressedへ渡して決める。InputTrackerの#isDragSnapSuppressed）。
 * main.jsがCanvasCursorTracker・ModifierKeyTracker（keydown・keyupのイベントでも呼ばれる）などへ注入するためexportする（Ctrl（⌘を含む）の読み取りを二重に定義しないため）。
 * カーソルの場面に使うCtrlの読み取りで、ショートカットのCtrlはKeyboardShortcutsが別に読む。
 * 選択に足す・外す操作はCtrlではなくShift（event.shiftKey）で行う（macOSのCtrl＋クリックがブラウザの右クリックの扱いになる問題もこれで避ける）。
 * @param {MouseEvent} event
 * @returns {boolean} ctrlKeyまたはmetaKeyが真ならtrue
 */
export function hasCtrlModifier(event) {
    return Boolean(event.ctrlKey || event.metaKey);
}

/**
 * マウスイベントから、場面に使う修飾キー（Shift・Alt・Ctrl。Ctrlは⌘を含む＝hasCtrlModifier）の今の状態を新しいオブジェクトで読み取る。
 * InputTrackerの#pointerModifiersの書き込みのうち、イベントから読む所（handleMouseMove・handleMouseDown）だけが使う（refreshPointerはModifierKeyTrackerの値を受け取る）。
 * @param {MouseEvent} event
 * @returns {{shift: boolean, alt: boolean, ctrl: boolean}} 各修飾キーが押されているか
 */
function readPointerModifiers(event) {
    return { shift: Boolean(event.shiftKey), alt: Boolean(event.altKey), ctrl: hasCtrlModifier(event) };
}

/**
 * キャンバスのマウス入力とスペースキー（スペースパン）を解釈し、VectorModelの対応APIを呼び出す状態遷移マシン
 * （IDLE / DRAWING / DRAGGING_HANDLE / MOVING_SELECTION / MARQUEE_SELECTING / SCALING_SELECTION / ROTATING_SELECTION / DRAGGING_BEZIER_HANDLE ほか。値の定義はInputModes.js）。操作モード（currentMode）と
 * 図形種別（currentShapeType）を独立した状態として保持し、操作モード・入力状態・当たり分類（#classifyPoint）を
 * 照会の結果にして、CursorSceneRules.resolveCursorSceneとCursorShapeRules.resolveSceneCursorを通して得た今の形を、注入された補助（resolveCursorValue）でカーソルの値（絵が無ければ今の形のまま）にしてキャンバスのカーソルへ適用する（場面の判定も形の表も絵も本クラスは持たない）。
 * 当たり分類はホバー・押下・クリック・カーソル形状の判定で共用する。
 * 操作モードは2つの値を持つ。元のツール（currentMode・getMode。setModeだけが書き、`Ctrl`では変わらない）と、今働くツール（#effectiveMode・getEffectiveMode。`Ctrl`（⌘を含む）を押している間だけ選択と頂点の選択がもう一方として働く。
 * 決め方はModeSwapRulesの関数だけが持ち、本クラスは`Ctrl`・カーソルがキャンバスの中か・待ち受け中かを渡して控えるだけ。書くのは#applyEffectiveModeとsetModeだけ）。
 * 当たり・押下・クリック・表示（main.jsの点・ヒゲ・外枠）・カーソルの場面は今働くツールを読み、削除・全選択・Esc・ショートカット・一覧・位置の欄・微調整は元のツールを読む。
 * 今働くツールは、待機中のmousemove・mouseleave・判定し直し（refreshPointer）で求め直し、左ボタンの押下（#beginPress）で決めてから、ボタンを離した次の描画フレームの判定し直しまで変えない（押下の控え#pressMode。click・dblclickは#resumePressModeで押したツールに合わせる）。
 * 元のツールも今働くツールも選択のときは点の選択を空にする（#applyEffectiveMode）。
 * 押下時の分岐（何を始めるか）はPressActionRules.resolvePressActionの関数へ渡すだけで本クラスは持たない。
 * フォーカスしている要素の判定（テキスト入力中・Spaceを部品に譲る要素）はFocusKeyYieldRulesの関数へ渡すだけで本クラスは持たない。
 * パン（中ボタンドラッグ・スペース＋左ドラッグ・キャンバス移動モードの左ドラッグ）は、DRAWINGを保持したまま
 * 行えるよう、InputStateとは直交するprivateフラグ（パン中：#isPanning、スペース押下中：#isSpacePressed）で表現する。
 * パンと左ドラッグ（ハンドルドラッグ・本体ドラッグ・範囲選択・拡大縮小・回転）のライフサイクル（開始ボタン・移動量閾値・直前位置・
 * window capture購読による追従/終了・blur時の中断・終了直後のclick抑止）は、本クラスが生成・所有するDragTracker（#drag）へ
 * 委譲し、本クラスはドラッグの意味の解釈（パン量、頂点変形・選択集合の平行移動・範囲選択・拡大縮小・回転のModel反映）のみを行う。
 * ズーム・パンによる表示の変更はViewTransformへ委譲する。
 * 修飾キー（Ctrl＝ctrlKey||metaKey）の読み取りは行うが、クリック・範囲選択の次の選択の決定はSelectionRulesの関数へ渡すだけで本クラスは持たない。足す・外す操作はShift（event.shiftKey）で読む
 * （結果の反映は#applySelectionChangeが受け渡す。頂点の選択のモードの範囲選択の確定では、範囲に入る頂点の組の収集をVertexHandleRulesへ、
 * 頂点の選択の次の状態の決定をSelectionRulesの頂点用の規則へ渡し、結果の反映は#applyVertexSelectionChangeが受け渡す）。
 * 本体ドラッグ（MOVING_SELECTION）では、追従のたびのイベントのshiftKeyとCtrl（hasCtrlModifier）も読み取るが、
 * 移動方向の限定はMoveDirectionRules、丸め（スナップ。Ctrlの間は丸めない。持ち替えに使ったCtrlを押し続けている間を除く＝ModeSwapRules.isSnapSuppressed）はUnitSnapRulesの関数へ渡すだけで本クラスは持たない。
 * 押下時に外枠の基準点を1回だけ求めて控え、目標の移動量は基準点がスナップの目に乗るようにUnitSnapRulesの関数で丸める
 * （Shiftの横・縦は動かす軸だけ、斜めは移動量の丸め）。図形へは目標の移動量と反映済みの移動量の差分を渡す。
 * ペンの押したまま引く操作は、handleMouseDownの(5-1)でDragTrackerのセッション（閾値・click抑止'whenMoved'）を始め、待機でも線を引いている途中でも受ける
 * （動かさなければクリックと同じ道筋。引いている間はキーを受けない）。押した所・ヒゲの控え（#penPress・#drawStartHandle）は作業用フィールドで、
 * ヒゲの向き・長さ（resolvePenHandles）・押下の判定と反映（補助のbeginDrawnLinePress・previewDrawnLinePress・finishDrawnLinePress・cancelDrawnLinePress）は規則と補助へ渡すだけで、本クラスは持たない。
 * ペン・曲線のツールで線を引いている途中（DRAWINGで、注入された補助のisDrawingLine()が真）は、mousemove・click・Escの枝で補助の線を引く手順
 * （findDrawnLinePointSnap・getDrawnLineLastPoint・clickDrawnLine・finishDrawnLine・removeDrawnLinePoint）を呼ぶだけで、打った点の並び・終える／閉じる／最後の点かの判定は
 * 持たない（点の並びはVectorModelの作成途中の図形だけが持ち、作業用フィールドも足さない）。付いてくる線の先は、吸い付けば端点の座標、吸い付かずShiftなら
 * 最後の点を基準にMoveDirectionRulesで限定した移動量をUnitSnapRulesのroundConstrainedPointFromOriginToUnitで丸めた位置、それ以外は今のroundPointToUnit。
 * Shiftを見るのはそのmousemoveイベント（キーの購読なし）。
 * Space以外のキー（ショートカット）は解釈しない。削除・取消・全選択・進行中操作の中断・線を引いている途中の終える／最後の点の削除は状態依存の公開メソッド
 * （finishLineDrawing・removeLastLinePoint・deleteLastLinePointOrSelectionを含む）として提供し、
 * メニューの「削除」・ショートカット（KeyboardShortcuts）・切り取り（`ClipboardController.cut()`へ`main.js`が注入）・作業データの復元・取り消し/やり直しの前処理からはmain.js経由で呼び出される。
 * 編集操作（図形の作成・一括削除・選択集合の平行移動・ハンドルによる変形・外枠のハンドルでの拡大縮小・回転）は、変更処理を注入された記録先（EditRecorder）の
 * beginEdit()／commitEdit()で挟んで開始・確定を伝える（履歴の保持・適用は行わない。記録先はコンストラクタ第4引数）。
 * 範囲選択・クリック選択・全選択・選択解除・ホバー・パン・ズーム・モード/図形種別の切り替えは編集操作として伝えない。
 * キャンバスのmouseleaveは、点が入る位置の印を消すことと、待機中に今働くツールを元のツールへ戻すことの2つのために購読し（handleMouseLeave）、カーソルがキャンバスの外へ出てもホバーの強調は今までどおり解除しない（ホバーの強調がキャンバスの外で残る）。
 * 頂点の選択のモードで選んでいる図形の区間の上にマウスを置くと、押したときに点が入る位置の印を出す（表示専用の控え#insertionMarkerとgetInsertionMarkerView。出すかは押下の表の結果から
 * VertexEditRules.resolveInsertionMarkerが決める）。印が変わるたびに注入のnotifyInsertionMarkerChangeで外へ伝える。
 * Shiftが効くのは、本体ドラッグの移動方向の限定・拡大縮小の比率の保持・回転の15度刻み・ペン・曲線のツールで線を引いている途中の付いてくる線の先・グラデーションのハンドルを引く向きと引き直す向きの限定だけで、
 * 頂点のハンドルのドラッグ・図形の作成（線を引いている途中の付いてくる線の先を除く）・パンには効かない。
 * このほか、クリックと範囲選択の確定では、選択（図形・頂点）に足す・外す操作の印として、確定の時点のイベントのShiftを読む（SelectionRulesの関数のadditiveへ渡す）。
 * Alt+ドラッグの複製は選択集合の中の図形の本体を押したときだけ始まる。選択集合の外の図形の本体の上の押下は（Altを押していても）何も始めない。
 * Shift+クリックは、一覧から選んだ変えられない図形の選択を保ったまま、当たった変えられる図形を足す・外す。
 * スナップの丸めを当てるのは入力の入口（図形の作成で打つ点・本体の移動・頂点のドラッグ・拡大縮小）だけで、既存の図形の座標
 * （開いただけ・スナップを切り替えただけでは変わらない）・読み込み・出力・貼り付け・複製のずらし量には当てない。
 * フリーハンド（図形作成モードで補助のisFreehandTool(currentShapeType)が真）は、押して引いている間の跡（ワールド座標の点の並び）を作業用フィールド#freehandTraceだけが持ち
 * （状態DRAWING_FREEHAND。VectorModel・作業データ・履歴に入れない）、getFreehandTraceViewで照会させる（呼び出し元はmain.jsのrenderCurrentStateだけ）。跡が変わるたびに注入のnotifyFreehandTraceChangeで外へ伝える。
 * 離す（閾値を超えて引いた場合）と跡と描き始め・描き終えの吸い付きを補助のcommitFreehandLineへ渡すだけで、当てはめ・閉じるかの判定・つなぐ向き・確定・記録・選択は補助の側が担い本クラスは持たない。
 * 吸い付き（結合する吸い付きだけ。押す・引く・離すときに補助のfindDrawStartSnap・findFreehandSnapを照会し、吸い付く所に表示を出す）とCtrl（押下・追従・解放のイベントで読み、その側の照会をしない）は使う。
 * スナップの丸め・Shift・Altは使わない（押した所・跡の点はカーソルのワールド座標のまま）。Esc・フォーカスの外れ・setMode・abortOngoingOperationによる中断では跡と吸い付きを捨てて何も作らない（記録しない）。
 * 閾値以内で離したとき（クリックだけ）も何も作らない。押した時点で図形・フォルダの選択があれば外す（描き込む先は残る）。
 * 吸い付きの照会と反映（結合する吸い付き＝ペン・曲線のツールで描くときの描き足し・結合・閉じる、吸い付くだけ＝ほかの図形の頂点に合わせるだけで結合しない）と、フリーハンドの跡を当てはめた線の確定は、
 * 注入された補助（EndpointSnapAssist。コンストラクタ第5引数）へ委ね、本クラスは呼ぶ場面の配線と吸い付きの表示（model.setSnapPoint/clearSnapPoint。
 * 結合する吸い付きか吸い付くだけかの別は補助のisVertexSnapへ問い合わせて渡す）の設定・消去のみを行う。
 * Ctrl（hasCtrlModifier）を押している間は、この吸い付きを照会せず表示も消す（図形作成の描き始めのclick・描いている途中と図形作成モードのIDLEのmousemove、
 * フリーハンドの押下・追従・解放、頂点のハンドルのドラッグ中。照会結果がnullのときと同じ経路を通る）。ただし頂点のハンドルのドラッグ中は、
 * 持ち替えに使ったCtrlを押し続けている間を除く（#isDragSnapSuppressed。その間は照会して吸い付く）。
 * 吸い付きの規則（探索・距離・候補の選び方）・結果の組み立て・描く図形種別の判定は持たない。
 * 選択集合は、図形作成モードでもペン・曲線ツール・フリーハンドで描き終えたパス（と持ち替えで保った選択）があるときは空でない。描き始め（#beginDrawing）で前の選択を外す（描き込む先は残る）ので、
 * 描いている途中・描き終える時点の選択集合は空。ツールを持ち替えたとき選択集合を保つかはSelectionKeepRulesへ渡すだけで、本クラスは判定を持たず結果に従って外す・保つだけ。
 * 線を引いている途中の点（作成途中の線の打った点・描き足す元の線の点）の照会はgetDrawnLineAnchorView（VertexHandleRulesのcollectDrawnLineHandlesへ補助の結果を渡すだけ。判定は持たない）。
 * 図形の作成で打つ点（描き始め・描いている途中の終点）は、吸い付かなかったときだけUnitSnapRulesのroundPointToUnitで
 * スナップの刻みへ丸める（吸い付いたときはその座標をそのまま使う。Ctrlの間・スナップOFFでは丸めない。図形種別の分岐は持たない）。
 * 頂点のハンドルのドラッグ（DRAGGING_HANDLE）では、吸い付かなかったとき、追従のたびにカーソル位置をUnitSnapRulesの関数で丸めた位置を、
 * 押したハンドル（アンカー）の目標にする（Ctrlの間は丸めない。持ち替えに使ったCtrlを押し続けている間を除く）。押下時のハンドル位置（図形のgetHandlePositionを
 * 図形種別によらずポリモーフィックに呼んで得る）は、ほかの頂点を同じ量だけ動かす基準。
 * 頂点の数によらず（1つのときも）、アンカーの移動量（目標−押下時の位置）を、押下時に組み立てた各頂点の押下時の位置へ足して、
 * 全頂点の更新（座標の組み立てはVertexDragRulesのbuildVertexDragUpdates）をmodel.updateVerticesへ1回で渡す（updateVertexは使わない。
 * 結合する吸い付き（端点への吸い付き）はドラッグする頂点が1つで端点のハンドルのときだけ、吸い付くだけは押した頂点（アンカー）について頂点の数によらず働く）。
 * 図形種別の分岐・図形固有のプロパティ名は持たない。
 * 当たり分類の規則（ハンドル・本体の優先順位）はPointHitRules.classifyPointHitに委ねる。#classifyPointは、操作モードからハンドルを当たりに含めるか
 * （includeHandles。頂点の選択のモードのみ真）を決めて渡し、結果をそのまま返す（頂点のハンドルだけに絞り込むのはPointHitRulesの側）
 * （塗った内側を当たりに含めるかは、コンストラクタ第6引数で注入された照会に従う）。
 * 頂点の選択のモード（OperationMode.VERTEX）では、頂点のハンドルのクリックでShiftの有無により頂点の選択へ足す・外す・その頂点だけに選び直し、
 * 範囲選択（MARQUEE_SELECTING）で範囲に入る頂点をまとめて選び、選んだ頂点のハンドルのドラッグで選んだ頂点をまとめて動かす
 * （選択の次の状態の決定はSelectionRules、押下時の分岐はPressActionRulesへ渡す）。
 * 頂点の選択のモードでは、選んだ点のヒゲ（曲線の曲がり方の引っ張る点）の先も押して引ける（DRAGGING_BEZIER_HANDLE）。出すヒゲ・当たり・引いた先はBezierHandleRulesの関数、引いた結果の図形は図形のcreateWithBezierHandleが作り、
 * 本クラスは押した時点の図形を#bezierHandleDragに控え、追従のたびのイベントのShift・Ctrl・Altを渡して、控えの図形から作った新しい図形をreplaceShapesKeepingIdsで差し替えるだけ（吸い付きは照会しない。閾値超過でbeginEdit・離すとcommitEditの1件。Escでは戻さない）。
 * ヒゲの先の押下は点（ほかの図形の点を含む）より優先し、範囲選択はヒゲを選ばない。
 * 頂点の選択のモードで、選んでいる図形の区間を押すと、そこに点が入る（形は変わらない。押下の判定はresolveVertexPressActionのinsertVertex。照会は#vertexInsertionQuery）。
 * 押したまま引けば、入れた点をそのまま動かせる（#beginVertexInsertion。押した時点で記録先のbeginEdit()を呼んで#isEditOpenを立て、補助のinsertVertexAtで点を入れ、
 * 入れた点を対象に#beginLeftDragでDRAGGING_HANDLEを始める。閾値超過時の#onLeftDragStartは開き直さず、離す・中断の#finishLeftDragがcommitEdit()する）。点を入れてから離すまでが取り消し1件で、引かずに離しても1件（点を入れただけ）。
 * Alt＋クリックの入口（頂点の選択・ペン）の押下の判定表はPressActionRulesのresolveVertexPressAction・resolvePenPressActionが持ち、
 * 本クラスは当たり（#classifyPenAltPoint・#findBezierHandle）を渡して結果を補助（retractAnchorAt・beginAnchorPull・previewAnchorPull・endAnchorPull・canConvertAnchorAt）や
 * 点の切り替えのドラッグ（PULLING_ANCHOR_HANDLES。控えは#anchorPull）へ振り分けるだけで、判定・ヒゲの計算は持たない。
 * 入力の解釈の外へ委ねる補助（InputAssist。コンストラクタ第7引数。項目はduplicateSelection・isPickingShape・pickShape・getUnitSnapStep・getSelectionFrameBounds・getReferencePoint・deleteSelectedItems・insertVertexAt・locateVertexInsertion・hasRemovableVertices・removeSelectedVertices・getGradientHandles・beginGradientDrag・canPlaceGradient・previewGradientHandle・previewGradientRedraw・endGradientDrag・getUnderlayView・beginUnderlayDrag・previewUnderlayDrag・endUnderlayDrag・retractAnchorAt・beginAnchorPull・previewAnchorPull・endAnchorPull・canConvertAnchorAt・toggleAnchorAt・notifyFreehandTraceChange・notifyInsertionMarkerChange・notifyEffectiveModeChange・paintFill・paintStroke・pickFill・pickStroke・applyNewShapeFillGradient・requestPointerRefresh。省略時は下絵なし・下絵のドラッグを始めない）も注入される。
 * 塗りつぶしツールのモード（OperationMode.FILL）では、IDLEのホバー・クリックの当たりを#findFillToolHit（PointHitRulesのfindFillToolHitへ見えている図形・変えられる図形・許容誤差などを渡すだけ）で求め、
 * 左ボタンの押下はDragTrackerのセッション（閾値・click抑止'whenMoved'）だけを始めて状態を変えない（引いた後のclickは抑止され何も塗られない）。クリックは当たった先の図形のidを、
 * FillToolRulesのresolveFillClickActionが返した種類（修飾キーShift・Altを規則へ渡すだけ）に応じて注入されたpaintFill・paintStroke・pickFill・pickStrokeへ渡すだけで、選択は変えず、塗り・拾いの内容は知らない。
 * 描き終えて確定した図形（handleClickのDRAWINGの確定）は、commitDraftの直後・commitEditの前に注入されたapplyNewShapeFillGradientへidを渡すだけ（今の塗りのグラデーションの置き方は知らない）。
 * グラデーションのモード（OperationMode.GRADIENT）のホバー・クリックの選択は選択モードと同じ（resolveUserClickSelection）で、グラデーションのハンドルの上のクリックは選択を変えない。
 * ハンドルの当たりは、注入されたgetGradientHandles()の位置をGradientToolRulesのhitTestGradientHandleへ渡すだけ（グラデーションの値は知らない）。外枠・回転の範囲・頂点のハンドルは出さない。
 * グラデーションのモードでは、グラデーションのハンドルを押して引く（DRAGGING_GRADIENT_HANDLE）か、ハンドル以外を押して引くと引き直す（REDRAWING_GRADIENT）。
 * 押下で何を始めるかはPressActionRules.resolveGradientPressActionが決め（第2引数に押した所の#classifyPointの本体の当たりbodyIdを渡す）、押下の時点のハンドルの位置・ハンドル名・押した位置・置く先の図形のid（targetId）を#gradientDragに控える。
 * 図形の上から引いた（targetIdがある）ときは、閾値を超えた時点で注入されたcanPlaceGradientが真なら、SelectionRules.resolveGradientPlaceSelectionの結果でその図形1つだけを選び（#applySelectionChange。押す前の選択はselectionBeforeに控える）、
 * 選んだ後の選択を引き直す。偽なら選択も変えず何もしない。図形の無い所から引いた（targetIdがnull）ときは選択を変えず今の選択を引き直す。離すと置いた図形が選ばれたまま。取り消しで選択は置いた図形のまま（選択の変更は履歴に積まない）。
 * 閾値を超えた時点で注入されたbeginGradientDragが真を返したときだけ編集操作を開き（偽なら何も開かず以後の追従も何もしない）、追従のたびに
 * GradientToolRulesの関数（resolveGradientHandleDragPoint・resolveGradientRedrawLine。Shift・Ctrlはそのmousemove・wheelのイベントで読んで渡す。位置の計算・丸めは規則）が返した位置を
 * 注入されたpreviewGradientHandle・previewGradientRedrawへ渡すだけ（グラデーションの値の組み立ては知らない）。離すと注入されたendGradientDrag(false)で確定して取り消し1件、
 * 中断（Escのcancel・blur・setMode・abortOngoingOperation）はendGradientDrag(true)で引き始めの値へ戻し、図形の上から引いて選択を変えていたときは選択も押す前へ戻して（model.setSelection）記録しない。閾値以内で離したときは何も変えず記録もしない
 * （離した後のclickで選ぶ。ハンドルの上のclickは選択を変えない）。引き直しで引いている途中の線はgetGradientDrawView()が控えから返す。
 * 下絵のモード（OperationMode.UNDERLAY）では、押下の当たり（UnderlayDragRules.hitTestUnderlay。注入されたgetUnderlayView()の下絵の描く内容と押下点を渡す）が角・本体のときだけ
 * 下絵のドラッグ（DRAGGING_UNDERLAY）を始め、追従のたびにresolveUnderlayDragChangeの変化を注入されたpreviewUnderlayDragへ渡すだけ。下絵の位置・倍率・範囲は知らず、編集操作として伝えない
 * （押下時の当たり・四角・押した位置は#underlayDragに控える）。図形の当たり分類・選択・ホバーには触れない。Shiftは下絵の本体の移動の向きの限定、Altは角の中心からの拡大縮小に、追従のたびのイベントで読んで渡す。
 * 離すと注入されたendUnderlayDrag(false)で覚え、中断（Escのcancel・blur・setMode・abortOngoingOperation）はendUnderlayDrag(true)で引き始めへ戻す（どちらも記録しない）。
 * 頂点の選択のモードで点をダブルクリックすると、その点の角⇔なめらかが切り替わる（handleDoubleClick）。押下ごとに#vertexPressesへ控えを1件足し（引かずに点のドラッグを始めた押下だけ押した点を持つ）、
 * 当たり分類の結果と控えをVertexEditRulesのresolveDoubleClickToggleTargetへ渡して、点が返ったときだけ補助のtoggleAnchorAtを呼ぶ（切り替えの計算・記録は持たない）。
 * 削除の入口（deleteSelectionOrVertices・canDeleteSelectionOrVertices）の振り分けはVertexEditRulesのresolveDeleteRouteへ渡し、頂点の選択のモードでは補助のremoveSelectedVertices・hasRemovableVerticesを呼ぶだけ（点の削除の計算・記録は持たない）。
 * 選択モードで選んだ変えられる図形の外枠のハンドル（外枠の出し方・位置・当たり・倍率と動かない点の計算・スナップの当て方・変換の組み立てはScaleHandleRulesの関数。
 * 本クラスは持たない）を押して引くと拡大縮小（SCALING_SELECTION）になる。押下の時点の選択中の変えられる図形のインスタンスを#scaleDragに控え、追従のたびに
 * 規則の関数が返した変換を控えの図形へ当てて（図形のcreateTransformed）、VectorModel.replaceShapesKeepingIdsで同じidの位置へ差し替えるだけ。
 * 離すと確定して取り消し1件、中断（Escのcancel・blur・setMode・abortOngoingOperation）では控えのインスタンスへ戻して記録しない（ほかの左ドラッグは中断しても反映済みの変化が残り1件として確定する）。
 * 選択モードで外枠の角の外側の回転の範囲（当たり・角度・変換・カーソルの向きはRotationRulesの関数。本クラスは持たない）を押して引くと回転（ROTATING_SELECTION）になる。
 * 押下の時点の外枠・回転の中心・押した位置・選択中の変えられる図形のインスタンス・直前の角度を#rotateDragに控え、追従のたびに規則の関数が返した角度の変換を控えの図形へ当てて
 * （図形のcreateTransformed）、同じくreplaceShapesKeepingIdsで差し替えるだけ（Shiftは追従のたびのイベントで読んで規則の関数へ渡す。Alt・Ctrlは読まない）。
 * 離す・中断では、控え（#rotateDrag）を消してから図形の差し替えを通知する（離したときは今の図形のインスタンスのまま、中断は控えのインスタンスへ戻す。
 * 回している間の外枠はgetRotationDragView()の控えから描かれるため、縦横の外枠へ戻すための再描画を今のmodel.onChangeの経路で起こす）。離して取り消し1件（取り消し1回で回す前に戻り、選択は回す前のまま）、中断は記録しない。
 * 閾値以内で離したときは図形を変えず記録もしない。
 * キャンバスのドラッグについての「Escで中断できるドラッグか」の判定は公開のisScalingSelection()の1か所（対象の状態の一覧はInputModesのCANCELABLE_DRAG_STATES）。
 * main.jsがKeyboardShortcutsのisCancelableDragへ注入する照会には、これに一覧の行のドラッグの照会（ItemListWiring）が並ぶ（本クラスは行のドラッグを知らない）。
 * Altを押して始めた本体ドラッグで移動量が閾値を超えた時点（beginEdit()の後）に、
 * 注入された複製を呼ぶだけで、複製の仕方・idの採番は知らない。
 * 「クリックした図形を外へ渡す待ち受け」（isPickingShape）の間は、選択モード・IDLEの左ボタンの押下で何も始めず、
 * クリックは当たった図形のidをpickShapeへ渡すだけ（選択は変えない。Ctrlも見ない）で、カーソルは'cell'になる。
 * 渡した図形を何に使うか・待ち受けの開始と終了は知らない（図形のスタイルのプロパティも読まない）。
 * メソッドは区切りコメントで「公開API（モード・図形種別）」「公開API（状態依存の操作：削除・取消・全選択・中断）」「イベントハンドラ」「左ドラッグ」「パン」「当たり分類」
 * 「座標取得」「カーソル形状」の順に整理している。
 */
export class InputTracker {
    /**
     * パン中か。パンの開始時に立て、DragTrackerのセッション終了（onEnd）・中断（onCancel）時に#finishPan()で解除する。
     * パンを開始したボタン・直前のカーソル位置（スクリーン座標）はDragTrackerのセッションが保持する。
     * @type {boolean}
     */
    #isPanning = false;

    /**
     * スペースキー押下中か。押下中は左ドラッグでパンする。keyup・window blurで解除する。
     * @type {boolean}
     */
    #isSpacePressed = false;

    /**
     * 範囲選択の押下点。ワールド座標。選択矩形の固定側の頂点。
     * MARQUEE_SELECTING状態への遷移時に記憶し、#finishLeftDrag()でnullに戻す。
     * VectorModelの選択矩形（描画用の派生値）は、毎回この値と現在のカーソル位置から再設定する（Model側の値を読み返さない）。
     * @type {{x: number, y: number} | null}
     */
    #marqueeAnchor = null;

    /**
     * 本体ドラッグ（MOVING_SELECTION）の押下点。ワールド座標。移動量（押した位置からの移動量）の基準。
     * 寿命はMOVING_SELECTIONの押下（#beginLeftDrag）から#finishLeftDrag()まで（それ以外の状態ではnull）。
     * @type {{x: number, y: number} | null}
     */
    #moveOrigin = null;

    /**
     * 本体ドラッグ（MOVING_SELECTION）で、すでに図形へ反映した移動量（ワールド座標。押した位置からの移動量を加工した後の値）。
     * 押下時は{ dx: 0, dy: 0 }。更新のたびに「新しい目標の移動量 − この値」の差分だけをmoveShapesへ渡し、目標の移動量で置き換える。
     * 寿命はMOVING_SELECTIONの押下（#beginLeftDrag）から#finishLeftDrag()まで（それ以外の状態ではnull）。
     * @type {{dx: number, dy: number} | null}
     */
    #appliedMoveDelta = null;

    /**
     * 本体ドラッグ（MOVING_SELECTION）の押下時に、注入のgetSelectionFrameBounds()の外枠とgetReferencePoint()の基準点の名前から
     * ReferencePointRules.resolveReferencePointPositionで求めた基準点の位置（ワールド座標）。スナップで目に乗せる点で、
     * 押下時の1回だけ求める（動かしている途中は外枠も動くため追従では求め直さない）。
     * 外枠がnullならnull（移動量の丸めで動かす退避）。寿命は#moveOriginと同じ。作業データ・履歴・保存先に入れない。
     * @type {{x: number, y: number} | null}
     */
    #unitSnapMoveReference = null;

    /**
     * ドラッグのライフサイクル管理（コンストラクタで生成・所有）。パンと左ドラッグ（ハンドルドラッグ・本体ドラッグ・範囲選択・拡大縮小・回転）が利用する。
     * セッションは同時に1つのみ。
     * click抑止フラグの所有者もこのインスタンスである。
     * @type {DragTracker}
     */
    #drag;

    /**
     * 編集操作の開始・確定の記録先（コンストラクタ第4引数。省略時はNO_EDIT_RECORDER＝何も記録しない）。
     * @type {EditRecorder}
     */
    #editRecorder;

    /**
     * 左ドラッグ（MOVING_SELECTION・DRAGGING_HANDLE・SCALING_SELECTION・ROTATING_SELECTION・グラデーションの2つのドラッグ）で、閾値超過時（#onLeftDragStart）に記録先のbeginEdit()を呼んだか。
     * 立っていれば#finishLeftDrag()（終了・中断の共通の後始末）でcommitEdit()を呼んで下ろす。範囲選択では立てない。
     * 区間を押して点を入れる押下（#beginVertexInsertion）だけは、閾値超過を待たず押した時点で（beginEdit()の後に）立てる（点を入れてから離すまでを1件にするため）。
     * #onLeftDragStartは既に立っていればbeginEdit()を呼ばない。
     * @type {boolean}
     */
    #isEditOpen = false;

    /**
     * 吸い付きの照会と反映を委ねる補助（コンストラクタ第5引数。省略時はNO_SNAP_ASSIST＝吸い付かない）。
     * @type {EndpointSnapAssist}
     */
    #snapAssist;

    /**
     * 塗った内側を当たりに含めないかの照会（コンストラクタ第6引数。真なら含めない。省略時は常に含める）。
     * #classifyPointがclassifyPointHitへ渡す直前に呼ぶ。
     * @type {() => boolean}
     */
    #isFillHitExcluded;

    /**
     * 入力の解釈の外へ委ねる補助（コンストラクタ第7引数。項目ごとに関数でなければNO_INPUT_ASSISTの項目）。
     * @type {InputAssist}
     */
    #inputAssist;

    /**
     * 直前のclickがドラッグ直後の抑止（DragTracker.consumeSuppressedClick()が真）だったか。handleClickの冒頭で更新し、
     * handleDoubleClickが規則（VertexEditRules.resolveDoubleClickToggleTarget）へ渡すだけに使う（2回目のクリックが抑止されたときは点を切り替えない）。
     * @type {boolean}
     */
    #lastClickSuppressed = false;

    /**
     * 押下の控え（ダブルクリックで点を切り替えるかの判定の材料。古い順で最大2件）。handleMouseDownの冒頭でボタン・モードによらず`{ vertex: null }`を1件足し（2件を超えたら古いものを捨てる）、
     * 頂点の選択の枝（今働くツールが頂点の選択の押下。元のツールが選択でも`Ctrl`で入れ替わっていれば入る）でdragSelectedVertices・selectVertexAndDragを始められたときだけ、その最後の1件のvertexを押した点（{shapeId, handle}の写し）にする。
     * 閾値を超えて引いて離した（#onLeftDragEndのmoved）・中断した（#onLeftDragCancel）DRAGGING_HANDLEでは最後の1件のvertexをnullに戻し、setModeで空にする。
     * 寿命はこのインスタンスの間だけで、作業データ・履歴・保存先・VectorModelに入れない。handleDoubleClickが規則へ渡すだけに使う。
     * @type {Array<{vertex: ({shapeId: string, handle: string}|null)}>}
     */
    #vertexPresses = [];

    /**
     * 本体ドラッグ（MOVING_SELECTION）を押した時点のAltキーの状態（event.altKey）。真なら閾値超過時（#onLeftDragStart）に
     * 選択中の図形を複製してから動かす。押した後のAltは見ない（途中で切り替わらない）。#beginMoveSelectionで立て、#finishLeftDrag()で下ろす。
     * ドラッグ中だけの作業用フィールドで、この記憶と移動量の作業用フィールド（#moveOrigin・#appliedMoveDelta・#unitSnapMoveReference）は作業データ・履歴・ブラウザの保存先に入れない。
     * @type {boolean}
     */
    #duplicateOnMove = false;

    /**
     * 描き始めたときに吸い付いていた点（handleClickのIDLE・図形作成モードで照会した結果。吸い付いていなければnull。
     * 吸い付くだけの結果も入る）。描き終えのcommitDrawnLineへ渡す。#resetSnapState()でnullに戻す。
     * @type {Object|null}
     */
    #drawStartSnap = null;

    /**
     * 描いている途中の直前のmousemoveで吸い付いていた点（吸い付いていなければnull。吸い付くだけの結果も入る）。
     * 描き終えの端点として使う（クリック位置で取り直さない。作成途中の終点は直前のmousemoveの位置で確定しており、
     * 取り直すと吸い付きなしの直線の終点が変わるため）。Ctrl（hasCtrlModifier）で吸い付きの照会を省くのはmousemoveだけなので、
     * 吸い付いた状態で止めてからCtrlを押してクリックしても、保持した直前の照会結果で結合・描き足しになる（マウスを動かせば外れる）。
     * #resetSnapState()でnullに戻す。
     * @type {Object|null}
     */
    #drawEndSnap = null;

    /**
     * 待機から押したまま引いて描き始めたときの、始点の外側のヒゲ（入る側の先。`finishDrawnLinePress`の`start`が返した控え。なければnull）。
     * 値は解釈せず、`clickDrawnLine`・`finishDrawnLine`・`finishDrawnLinePress`へ渡し返すだけ（閉じる区間・描き足しの相手の区間へ当てるのは補助）。
     * 描き始め（クリック・押下の`onStart`）と#resetSnapState()でnullに戻す。作業データ・履歴・ブラウザの保存先に入れない。
     * @type {{x: number, y: number}|null}
     */
    #drawStartHandle = null;

    /**
     * 押したまま引く操作（ペン。DragTrackerのセッション）の控え。押下（#beginPenPress）から終了・中断までの間だけ値を持ち、それ以外はnull。
     * `starting`＝待機からの押下か／`pressPoint`・`ctrl`＝押した所のワールド座標と押した時点のCtrl（`onStart`の描き始めの吸い付き・丸めに使う）／
     * `started`＝閾値を超えて`onStart`が走ったか／`press`＝補助の`beginDrawnLinePress`の結果（`anchor`・`withHandles`だけを読み、ほかは不透明に補助へ渡し返す）／
     * `handles`＝直前の`resolvePenHandles`の結果（なければnull）／`scene`＝押した時点のカーソルの場面（#resolveCursorSceneで押下の直前に決めた値。
     * 引いている間の#updateCursorがheldSceneとして規則へ渡し、押した時点の形のまま保つ）。作業データ・履歴・ブラウザの保存先に入れない。
     * @type {{starting: boolean, pressPoint: {x: number, y: number}, ctrl: boolean, started: boolean, press: (Object|null), handles: (Object|null), scene: Object}|null}
     */
    #penPress = null;

    /**
     * 線を引いている間（ペン・曲線のツール）の、最後に点を打った後、クリックすると終える所から一度外れたかの控え。カーソルの場面（`drawFinish`を出す時）のためだけに使う。
     * 値の更新：描き始め（#beginDrawing）・点を打って引き続ける（handleClick・#onPenPressEnd）・押したまま引くのをやめて前の線へ戻る（#onPenPressCancel）・線を終えた／捨てた（#resetSnapState）でfalse、
     * 最後の点を消して引き続ける（removeLastLinePoint）でtrue、線を引いている途中に場面を決めるとき（#resolveCursorScene）はCursorSceneRules.resolveHasLeftLastPointの結果。
     * クリックの処理（clickDrawnLineへ渡す値）はこの控えを見ない（打った直後のクリックは今のとおり終える）。作業データ・履歴・ブラウザの保存先に入れない。
     * @type {boolean}
     */
    #hasLeftLastPoint = false;

    /**
     * 端点のハンドルのドラッグ中の、ドラッグしている端点（{ shapeId, end }。#beginLeftDragのDRAGGING_HANDLE開始時に
     * 注入された補助のresolveDragEndpointで解決した結果。端点のハンドルでなければnull）。結合する吸い付きのためだけに使い、
     * 吸い付くだけは動かす点の数・端点かによらない。#resetSnapState()でnullに戻す。
     * @type {Object|null}
     */
    #dragEndpoint = null;

    /**
     * 端点のハンドルのドラッグ中の直前の更新で吸い付いていた端点（吸い付いていなければnull）。
     * 離したときのjoinDraggedEndpointへ渡す（離す時点では照会し直さないため、吸い付いた状態で止めてからCtrlを押して離しても、
     * この保持した結果で結合・閉じるになる。マウスを動かせば外れる）。#resetSnapState()でnullに戻す。
     * @type {Object|null}
     */
    #dragSnap = null;

    /**
     * 頂点のハンドルのドラッグ（DRAGGING_HANDLE）を始めた時点の、そのハンドルの位置（ワールド座標。図形がまだ動いていない時点の
     * shape.getHandlePositionの結果。位置が得られなければnull）。ほかの選んだ頂点を押した点と同じ量だけ動かすための、
     * 押した点の移動量の基準（buildVertexDragUpdatesのanchorOrigin）。
     * #beginLeftDragで設定（それ以外の押下ではnull）し、#finishLeftDrag()でnullに戻す。
     * DRAGGING_HANDLEと寿命が同じ作業用フィールドで、状態の所有者を分けるときも遷移のたびに消す対応を崩さない。
     * nullのときはほかの頂点の移動量が0になる（押した点だけが動く）。
     * @type {{x: number, y: number}|null}
     */
    #unitSnapHandleOrigin = null;

    /**
     * 頂点のハンドルのドラッグ（DRAGGING_HANDLE）で動かす頂点それぞれの、押下時の位置と頂点インデックス（アンカー＝押した頂点を含む）。
     * 押下した頂点が頂点の選択に含まれていればその全体、含まれていなければ押した頂点1つだけを、#beginLeftDragで組み立てる。
     * 頂点インデックス（shape.getVertexIndexForHandle）と位置（shape.getHandlePosition）は押下の時点に1回だけ求める（追従では求め直さない。
     * ドラッグ中に図形が入れ替わる経路は無く、押下時に求めた頂点インデックスは追従でも有効）。
     * 図形が見つからない組・位置が得られない組は含めない（ただしアンカーは位置が得られなくても含め、その場合x・yはnull）。
     * 寿命は#unitSnapHandleOriginと同じ：#beginLeftDragで設定（DRAGGING_HANDLE以外の押下では空配列）し、#finishLeftDrag()で空配列に戻す
     * （状態の所有者を分けるときも遷移のたびに消す対応を崩さない）。
     * @type {Array<{shapeId: string, handle: string, vertexIndex: (number|null), x: (number|null), y: (number|null)}>}
     */
    #vertexDragOrigins = [];

    /**
     * 外枠のハンドルでの拡大縮小（SCALING_SELECTION）の控え。handle＝引いているハンドル名、bounds＝押下時の外枠（線を含まない）、
     * originals＝押下時に選択中だった図形のインスタンス（描画順。変えられないため引き始めの形として毎回の計算の元・中断で戻す先になる）、
     * lastScale＝直前に当てた{ scaleX, scaleY }（引き始めは{ 1, 1 }。規則の関数のpreviousへ渡す）。
     * #beginScaleSelectionで設定（それ以外の押下ではnull）し、#finishLeftDrag()でnullに戻す（状態の所有者を分けるときも遷移のたびに消す対応を崩さない）。
     * @type {{handle: string, bounds: {minX: number, minY: number, maxX: number, maxY: number}, originals: Array<Object>, lastScale: {scaleX: number, scaleY: number}}|null}
     */
    #scaleDrag = null;

    /**
     * 外枠の角の外側での回転（ROTATING_SELECTION）の控え。corner＝押した角の名前、frame＝押下時の外枠（collectScaleFrameの結果そのもの）、
     * center＝回転の中心、origin＝押した位置、originals＝押下時に選択中だった図形のインスタンス（描画順。引き始めの形として毎回の計算の元・中断で戻す先になる）、
     * rawAngle＝直前の丸めない角度（規則の関数のpreviousRawへ渡す）、angle＝直前に当てた角度（getRotationDragViewが返す）。
     * #beginRotateSelectionで設定（それ以外の押下ではnull）し、#finishLeftDrag()で必ずnullに戻す（離す・中断では差し替えの通知の前にnullにする。
     * 状態の所有者を分けるときも遷移のたびに消す対応を崩さない）。
     * 回した角度・回している間の外枠は、この控えだけが持つ（保存しない・履歴に入れない・作業データに入れない・VectorModelに持たせない）。
     * 回した結果は図形の座標そのものに入り、回した角度は図形に残らない。
     * @type {{corner: string, frame: Object, center: {x: number, y: number}, origin: {x: number, y: number}, originals: Array<Object>, rawAngle: number, angle: number}|null}
     */
    #rotateDrag = null;

    /**
     * グラデーションのドラッグ（DRAGGING_GRADIENT_HANDLE・REDRAWING_GRADIENT）の控え。kind＝'handle'（ハンドルを引く）・'redraw'（引き直す）、
     * handle＝引いているハンドル名（'redraw'ではnull）、handles＝押下時のハンドルの位置（getGradientHandlesの結果そのもの。'redraw'では使わない）、
     * pressPoint＝押した位置（ワールド座標）、targetId＝置く先の図形のid（図形の上から引いた'redraw'のとき。ハンドルを引く・何も無い所から引くときはnull）、
     * selectionBefore＝閾値を超えた時点で選択を変えたときだけ控える押す前の選択（{ids, groupIds}。変えていない間はnull。中断で戻す）、
     * active＝閾値を超えて注入のbeginGradientDragが真を返したか（偽の間は追従・確定・中断で何もしない）、
     * line＝引き直しで引いている途中の線の両端（スナップ・Shiftの後。getGradientDrawViewが返す。'handle'・追従前はnull）。
     * #beginGradientDragで設定（それ以外の押下ではnull）し、#finishLeftDrag()で必ずnullに戻す（放す・中断では注入のendGradientDragより前にnullにする。
     * 状態の所有者を分けるときも遷移のたびに消す対応を崩さない）。
     * 引いた値・引いている途中の線はこの控えだけが持つ（保存しない・履歴に入れない・作業データに入れない・VectorModelに持たせない）。
     * @type {{kind: ('handle'|'redraw'), handle: ('start'|'end'|null), handles: (import('./GradientToolRules.js').GradientHandles|null), pressPoint: {x: number, y: number}, targetId: (string|null), selectionBefore: ({ids: Array<string>, groupIds: Array<string>}|null), active: boolean, line: ({start: {x: number, y: number}, end: {x: number, y: number}}|null)}|null}
     */
    #gradientDrag = null;

    /**
     * 下絵のドラッグ（DRAGGING_UNDERLAY）の控え。target＝押下の当たり（hitTestUnderlayの結果）、rect＝押下時の下絵の四角（{x, y, width, height}の写し）、
     * pressPoint＝押した位置（ワールド座標）、active＝閾値を超えて注入のbeginUnderlayDragが真を返したか（偽の間は追従・確定・中断で何もしない）。
     * #beginUnderlayDragで設定（それ以外の押下ではnull）し、#finishLeftDrag()で必ずnullに戻す（放す・中断では注入のendUnderlayDragより前にnullにする）。
     * 下絵の位置・倍率は持たない（持ち主は注入の先）。
     * @type {{target: import('../../common/core/UnderlayDragRules.js').UnderlayDragTarget, rect: {x: number, y: number, width: number, height: number}, pressPoint: {x: number, y: number}, active: boolean}|null}
     */
    #underlayDrag = null;

    /**
     * ヒゲを引くドラッグ（DRAGGING_BEZIER_HANDLE）の控え。original＝押した時点のヒゲの図形のインスタンス（追従のたびにここから新しい図形を作る＝引いた側の判定も押した時点の図形で行う）、
     * name＝引いているヒゲの名前（解釈せず図形へそのまま返す）、anchor・tip＝押した時点のヒゲの付け根の点と先の位置、pressPoint＝押した位置（ワールド座標）。Altは追従のたびのイベントだけで読んで図形へ渡す。
     * #beginBezierHandleDragで設定（それ以外の押下ではnull）し、#finishLeftDrag()で必ずnullに戻す（状態の所有者を分けるときも遷移のたびに消す対応を崩さない）。
     * 引いた結果は図形（VectorModel）が持ち、この控えは保存しない・履歴に入れない・作業データに入れない。
     * @type {{original: Object, name: string, anchor: {x: number, y: number}, tip: {x: number, y: number}, pressPoint: {x: number, y: number}}|null}
     */
    #bezierHandleDrag = null;

    /**
     * 点の切り替えのドラッグ（PULLING_ANCHOR_HANDLES）の控え。shapeId・handle＝押した点、selects＝操作した図形・点を選ぶか（ペンのAltの入口は偽）、
     * anchor＝押した時点の点の位置（ワールド座標。引いた先の計算の基準。押した所は控えない）、active＝閾値を超えて補助のbeginAnchorPullが真を返したか（偽の間は追従・確定・中断で何もしない）、
     * converts＝押した時点の補助のcanConvertAnchorAtの結果（カーソルの形を決めるためだけに使う。引いている間は求め直さない）。
     * #beginAnchorConvertで設定（それ以外の押下ではnull）し、#finishLeftDrag()で必ずnullに戻す。引いた結果は図形（VectorModel）が持ち、この控えは保存しない・履歴に入れない・作業データに入れない。
     * @type {{shapeId: string, handle: string, selects: boolean, anchor: {x: number, y: number}, active: boolean, converts: boolean}|null}
     */
    #anchorPull = null;

    /**
     * フリーハンド（DRAWING_FREEHAND。DragTrackerのセッション）で押して引いている間の跡（ワールド座標の点の並び。丸めない）。
     * 押下（#beginFreehand）から離す・中断までの間だけ値を持ち、それ以外はnull。離す・中断では状態をIDLEへ戻す前にnullにする。
     * 作業データ・履歴・ブラウザの保存先・VectorModelに入れない。照会はgetFreehandTraceView（閾値を超えた後だけ写しを返す）。
     * @type {Array<{x: number, y: number}>|null}
     */
    #freehandTrace = null;

    /**
     * 頂点の選択のモードで、選んでいる図形の区間の上にマウスを置いたときの、点が入る位置の印（表示専用の控え）。point＝入る位置、tangent＝その位置の区間の接線の向き（長さ1）。
     * 出すかは規則（VertexEditRules.resolveInsertionMarker。押下の表の結果から決める）が決め、本フィールドは結果を控えるだけ（#setInsertionMarkerだけが書く）。
     * 出さないときはnull。押す・モードの切り替え・キャンバスの外へ出る・Space（パン）を押すで消える。
     * 作業データ・履歴・ブラウザの保存先・VectorModelに入れない。照会はgetInsertionMarkerView。
     * @type {{point: {x: number, y: number}, tangent: {x: number, y: number}}|null}
     */
    #insertionMarker = null;

    /**
     * 場面（カーソルの形・ホバー・印）に使う修飾キーの控え。書くのはドラッグ中でないときのmousemove（handleMouseMove）・mousedownの先頭（handleMouseDown）・判定し直し（refreshPointer。ModifierKeyTrackerの値）で、
     * ドラッグ中は書かない（ドラッグ中の修飾キーで待機中の判定は変わらない）。待機中の更新（#updateIdlePointer）へ渡し、
     * 塗りつぶしツールのカーソルの動作は#updateCursorがこの控えから直接決める（押している間は押した時点の形のまま）。
     * 押す・引く・離す・クリックの判定はこの控えを使わず、それぞれのイベントの値を使う（結果を変えないため）。
     * @type {{shift: boolean, alt: boolean, ctrl: boolean}}
     */
    #pointerModifiers = { shift: false, alt: false, ctrl: false };

    /**
     * 今働くツール（`Ctrl`の間だけ選択と頂点の選択を入れ替えたもの。OperationModeの値）の唯一の値。元のツール（currentMode・getMode）が選択・頂点の選択のとき、
     * `Ctrl`・キャンバスの中・待ち受け中でないかから決まる（決め方は`ModeSwapRules.resolveEffectiveMode`だけが持ち、本クラスは渡すだけ）。
     * 当たり・押下・表示（点・ヒゲ・外枠）・カーソルの場面はすべてこれを読む（読む所の一覧は各メソッドのJSDoc）。削除・全選択・Esc・ショートカット・一覧・位置の欄は元のツールを読む。
     * 書くのは#applyEffectiveModeとsetModeだけ。初期値は選択。作業データ・履歴・ブラウザの保存先・VectorModelに入れない。
     * @type {'select'|'create'|'pan'|'vertex'|'fill'|'gradient'|'underlay'}
     */
    #effectiveMode = OperationMode.SELECT;

    /**
     * 最後の左ボタンの押下（#beginPress）で決めた今働くツールと、そのボタンがまだ押されているか。続くclick・dblclickが押したときと同じツールで処理されるための控え。
     * イベントの順：
     * mousedown（左。パンにならないもの）で#beginPressが決め`isDown`を真にする → 引いている間のmousemove・wheel・修飾キーの変化・mouseleaveでは今働くツールを変えない（#drag.isActive()か`isDown`で#syncEffectiveModeが返る）
     * → mouseup（windowのcapture。DragTrackerの購読が先に#onLeftDragEnd・#finishLeftDragを走らせ、続いて#releasePressが`isDown`を偽にして判定し直しを予約する。今働くツールはここでは戻さない）
     * → click・dblclick（#resumePressModeで押したツールに合わせ直してから処理する）→ 次の描画フレームのrefreshPointerが今の`Ctrl`・カーソル位置から求め直す。
     * clickが来ない終わり方（キャンバスの外で離す・blur・mouseupの取りこぼし）も#releasePressで`isDown`が偽になり、戻すのは描画フレームなので必ず戻る。setModeはnullにする。
     * 作業データ・履歴・ブラウザの保存先・VectorModelに入れない。
     * @type {{mode: string, isDown: boolean}|null}
     */
    #pressMode = null;

    /**
     * 持ち替えに使った`Ctrl`を押し続けているか。押下（#beginPress）で「入れ替わって始めたか」（ModeSwapRules.startsWithSwapCtrl）に決め、
     * 修飾キーの変化（observeModifiers。main.jsがModifierKeyTrackerの変化から同期に呼ぶ）で更新する（ModeSwapRules.keepsSwapCtrl。一度偽になったら押し直しても戻らない）。
     * 真の間は、選択・頂点の選択のドラッグの`Ctrl`がスナップ・吸い付きを止めない（#isDragSnapSuppressed・isReadoutSnapSuppressed）。
     * 作業データ・履歴・ブラウザの保存先・VectorModelに入れない。
     * @type {boolean}
     */
    #isSwapCtrlHeld = false;

    /**
     * 最後にキャンバスのカーソルへ当てたCSS cursorの値（#updateCursorが、変わったときだけ代入するための控え。まだ当てていないときはnull）。
     * @type {string|null}
     */
    #appliedCursor = null;

    /**
     * @param {HTMLCanvasElement} canvas - イベントをリッスンするキャンバス
     * @param {Object} model - 図形データを管理するVectorModelインスタンス
     * @param {ViewTransform} viewTransform - スクリーン⇔ワールド変換とズーム・パンを担うビュー変換
     * @param {EditRecorder} [editRecorder=NO_EDIT_RECORDER] - 編集操作の開始・確定を受け取る記録先（実体はmain.jsが注入する
     *     HistoryManager）。省略時は何も記録しない
     * @param {EndpointSnapAssist} [snapAssist=NO_SNAP_ASSIST] - 吸い付き（結合する吸い付き・吸い付くだけ）の照会と反映、およびフリーハンドの跡を当てはめた線の確定を委ねる補助（実体はmain.jsが注入する
     *     EndpointSnapper）。省略時は吸い付かない
     * @param {() => boolean} [isFillHitExcluded=() => false] - 塗った内側を当たりに含めないかの照会（真なら含めない。
     *     当たり分類のたびに呼ぶ）。省略時は常に含める。関数でなければ`console.warn`して既定（常に含める）を使う。
     *     切り替えた直後のホバーの強調・カーソルの形は、main.jsの判定し直しの予約（切り替えの変更の通知から次の描画フレームに1回。refreshPointer）で決まる
     * @param {InputAssist} [inputAssist=NO_INPUT_ASSIST] - 入力の解釈の外へ委ねる補助（実体はmain.jsが注入する）。
     *     項目（duplicateSelection・isPickingShape・pickShape・getUnitSnapStep・getSelectionFrameBounds・getReferencePoint・deleteSelectedItems・insertVertexAt・locateVertexInsertion・hasRemovableVertices・removeSelectedVertices・getGradientHandles・beginGradientDrag・canPlaceGradient・previewGradientHandle・previewGradientRedraw・endGradientDrag・getUnderlayView・beginUnderlayDrag・previewUnderlayDrag・endUnderlayDrag・retractAnchorAt・beginAnchorPull・previewAnchorPull・endAnchorPull・canConvertAnchorAt・toggleAnchorAt・notifyFreehandTraceChange・notifyInsertionMarkerChange・notifyEffectiveModeChange・paintFill・paintStroke・pickFill・pickStroke・applyNewShapeFillGradient・requestPointerRefresh・resolveCursorValue）ごとに、関数でなければ既定へ置き換える（`console.warn`は出さない）。
     *     省略時は次のとおり動作する（複製しない・図形を渡す待ち受けなし・丸めない・外枠のハンドルなし・回転の中心は外枠の中心・削除の実体は何もしない・点を足さない・点が入る位置なし・グラデーションのハンドルなし・グラデーションのドラッグを始めない・図形の上から引いてもグラデーションを置けない・下絵なし・下絵のドラッグを始めない・点の切り替えのドラッグを始めない・点の切り替えの効く点なし・ダブルクリックで切り替えない・フリーハンドの跡の変化を伝えない・点が入る位置の印の変化を伝えない・今働くツールの変化を伝えない・塗る／線を変える／拾うは何もしない・描き終えた図形に今の塗りのグラデーションを置かない・カーソルの形などの判定し直しを要求しない・カーソルの値は今の形のまま）
     */
    constructor(canvas, model, viewTransform, editRecorder = NO_EDIT_RECORDER, snapAssist = NO_SNAP_ASSIST, isFillHitExcluded = () => false, inputAssist = NO_INPUT_ASSIST) {
        this.canvas = canvas;
        this.model = model;
        this.#editRecorder = editRecorder;
        this.#snapAssist = snapAssist;
        if (typeof isFillHitExcluded === 'function') {
            this.#isFillHitExcluded = isFillHitExcluded;
        } else {
            console.warn('InputTracker: isFillHitExcluded が関数ではないため、塗った内側を常に当たりに含めます');
            this.#isFillHitExcluded = () => false;
        }
        this.#inputAssist = {
            duplicateSelection: typeof inputAssist?.duplicateSelection === 'function'
                ? () => inputAssist.duplicateSelection()
                : NO_INPUT_ASSIST.duplicateSelection,
            isPickingShape: typeof inputAssist?.isPickingShape === 'function'
                ? () => inputAssist.isPickingShape()
                : NO_INPUT_ASSIST.isPickingShape,
            pickShape: typeof inputAssist?.pickShape === 'function'
                ? (shapeId) => inputAssist.pickShape(shapeId)
                : NO_INPUT_ASSIST.pickShape,
            getUnitSnapStep: typeof inputAssist?.getUnitSnapStep === 'function'
                ? () => inputAssist.getUnitSnapStep()
                : NO_INPUT_ASSIST.getUnitSnapStep,
            getSelectionFrameBounds: typeof inputAssist?.getSelectionFrameBounds === 'function'
                ? () => inputAssist.getSelectionFrameBounds()
                : NO_INPUT_ASSIST.getSelectionFrameBounds,
            getReferencePoint: typeof inputAssist?.getReferencePoint === 'function'
                ? () => inputAssist.getReferencePoint()
                : NO_INPUT_ASSIST.getReferencePoint,
            deleteSelectedItems: typeof inputAssist?.deleteSelectedItems === 'function'
                ? () => inputAssist.deleteSelectedItems()
                : NO_INPUT_ASSIST.deleteSelectedItems,
            insertVertexAt: typeof inputAssist?.insertVertexAt === 'function'
                ? (shapeId, point, tolerance) => inputAssist.insertVertexAt(shapeId, point, tolerance)
                : NO_INPUT_ASSIST.insertVertexAt,
            locateVertexInsertion: typeof inputAssist?.locateVertexInsertion === 'function'
                ? (shapeId, point, tolerance) => inputAssist.locateVertexInsertion(shapeId, point, tolerance)
                : NO_INPUT_ASSIST.locateVertexInsertion,
            hasRemovableVertices: typeof inputAssist?.hasRemovableVertices === 'function'
                ? () => inputAssist.hasRemovableVertices()
                : NO_INPUT_ASSIST.hasRemovableVertices,
            removeSelectedVertices: typeof inputAssist?.removeSelectedVertices === 'function'
                ? () => inputAssist.removeSelectedVertices()
                : NO_INPUT_ASSIST.removeSelectedVertices,
            getGradientHandles: typeof inputAssist?.getGradientHandles === 'function'
                ? () => inputAssist.getGradientHandles()
                : NO_INPUT_ASSIST.getGradientHandles,
            beginGradientDrag: typeof inputAssist?.beginGradientDrag === 'function'
                ? () => inputAssist.beginGradientDrag()
                : NO_INPUT_ASSIST.beginGradientDrag,
            canPlaceGradient: typeof inputAssist?.canPlaceGradient === 'function'
                ? (shapeId) => inputAssist.canPlaceGradient(shapeId)
                : NO_INPUT_ASSIST.canPlaceGradient,
            previewGradientHandle: typeof inputAssist?.previewGradientHandle === 'function'
                ? (handle, point) => inputAssist.previewGradientHandle(handle, point)
                : NO_INPUT_ASSIST.previewGradientHandle,
            previewGradientRedraw: typeof inputAssist?.previewGradientRedraw === 'function'
                ? (start, end) => inputAssist.previewGradientRedraw(start, end)
                : NO_INPUT_ASSIST.previewGradientRedraw,
            endGradientDrag: typeof inputAssist?.endGradientDrag === 'function'
                ? (restore) => inputAssist.endGradientDrag(restore)
                : NO_INPUT_ASSIST.endGradientDrag,
            getUnderlayView: typeof inputAssist?.getUnderlayView === 'function'
                ? () => inputAssist.getUnderlayView()
                : NO_INPUT_ASSIST.getUnderlayView,
            beginUnderlayDrag: typeof inputAssist?.beginUnderlayDrag === 'function'
                ? () => inputAssist.beginUnderlayDrag()
                : NO_INPUT_ASSIST.beginUnderlayDrag,
            previewUnderlayDrag: typeof inputAssist?.previewUnderlayDrag === 'function'
                ? (change) => inputAssist.previewUnderlayDrag(change)
                : NO_INPUT_ASSIST.previewUnderlayDrag,
            endUnderlayDrag: typeof inputAssist?.endUnderlayDrag === 'function'
                ? (restore) => inputAssist.endUnderlayDrag(restore)
                : NO_INPUT_ASSIST.endUnderlayDrag,
            retractAnchorAt: typeof inputAssist?.retractAnchorAt === 'function'
                ? (shapeId, handle, selects) => inputAssist.retractAnchorAt(shapeId, handle, selects)
                : NO_INPUT_ASSIST.retractAnchorAt,
            beginAnchorPull: typeof inputAssist?.beginAnchorPull === 'function'
                ? (shapeId, handle, selects) => inputAssist.beginAnchorPull(shapeId, handle, selects)
                : NO_INPUT_ASSIST.beginAnchorPull,
            previewAnchorPull: typeof inputAssist?.previewAnchorPull === 'function'
                ? (point) => inputAssist.previewAnchorPull(point)
                : NO_INPUT_ASSIST.previewAnchorPull,
            endAnchorPull: typeof inputAssist?.endAnchorPull === 'function'
                ? () => inputAssist.endAnchorPull()
                : NO_INPUT_ASSIST.endAnchorPull,
            canConvertAnchorAt: typeof inputAssist?.canConvertAnchorAt === 'function'
                ? (shapeId, handle) => inputAssist.canConvertAnchorAt(shapeId, handle)
                : NO_INPUT_ASSIST.canConvertAnchorAt,
            toggleAnchorAt: typeof inputAssist?.toggleAnchorAt === 'function'
                ? (shapeId, handle) => inputAssist.toggleAnchorAt(shapeId, handle)
                : NO_INPUT_ASSIST.toggleAnchorAt,
            notifyFreehandTraceChange: typeof inputAssist?.notifyFreehandTraceChange === 'function'
                ? () => inputAssist.notifyFreehandTraceChange()
                : NO_INPUT_ASSIST.notifyFreehandTraceChange,
            notifyInsertionMarkerChange: typeof inputAssist?.notifyInsertionMarkerChange === 'function'
                ? () => inputAssist.notifyInsertionMarkerChange()
                : NO_INPUT_ASSIST.notifyInsertionMarkerChange,
            notifyEffectiveModeChange: typeof inputAssist?.notifyEffectiveModeChange === 'function'
                ? () => inputAssist.notifyEffectiveModeChange()
                : NO_INPUT_ASSIST.notifyEffectiveModeChange,
            paintFill: typeof inputAssist?.paintFill === 'function'
                ? (shapeId) => inputAssist.paintFill(shapeId)
                : NO_INPUT_ASSIST.paintFill,
            paintStroke: typeof inputAssist?.paintStroke === 'function'
                ? (shapeId) => inputAssist.paintStroke(shapeId)
                : NO_INPUT_ASSIST.paintStroke,
            pickFill: typeof inputAssist?.pickFill === 'function'
                ? (shapeId) => inputAssist.pickFill(shapeId)
                : NO_INPUT_ASSIST.pickFill,
            pickStroke: typeof inputAssist?.pickStroke === 'function'
                ? (shapeId) => inputAssist.pickStroke(shapeId)
                : NO_INPUT_ASSIST.pickStroke,
            applyNewShapeFillGradient: typeof inputAssist?.applyNewShapeFillGradient === 'function'
                ? (shapeId) => inputAssist.applyNewShapeFillGradient(shapeId)
                : NO_INPUT_ASSIST.applyNewShapeFillGradient,
            requestPointerRefresh: typeof inputAssist?.requestPointerRefresh === 'function'
                ? () => inputAssist.requestPointerRefresh()
                : NO_INPUT_ASSIST.requestPointerRefresh,
            resolveCursorValue: typeof inputAssist?.resolveCursorValue === 'function'
                ? (scene, baseCursor) => inputAssist.resolveCursorValue(scene, baseCursor)
                : NO_INPUT_ASSIST.resolveCursorValue,
            isEditorActive: typeof inputAssist?.isEditorActive === 'function'
                ? () => inputAssist.isEditorActive()
                : NO_INPUT_ASSIST.isEditorActive,
        };

        /**
         * スクリーン⇔ワールド座標変換とズーム・パンを担うビュー変換（main.jsが生成・注入）。
         * 変換式は本クラスに持たず、すべてこのインスタンスへ委譲する。
         * @type {ViewTransform}
         */
        this.viewTransform = viewTransform;

        /**
         * 現在の内部状態（InputStateの値：IDLE / DRAWING / DRAGGING_HANDLE / MOVING_SELECTION / MARQUEE_SELECTING / SCALING_SELECTION / ROTATING_SELECTION / DRAGGING_GRADIENT_HANDLE / REDRAWING_GRADIENT / DRAGGING_UNDERLAY / DRAGGING_BEZIER_HANDLE / PULLING_ANCHOR_HANDLES / DRAWING_FREEHAND）。状態遷移マシンの起点。
         * @type {string}
         */
        this.state = InputState.IDLE;

        /**
         * 現在の元のツール（操作モード。OperationModeの値。`Ctrl`では変わらない。今働くツールは#effectiveMode・getEffectiveMode()）。
         * 状態依存の公開操作（deleteSelection/cancelDraftOrClearSelection/selectAll）の受理可否・setMode・getModeはこれを読む。
         * handleMouseMove/handleMouseDown/handleClickの入力解釈は、選択・頂点の選択以外では今働くツールと同じ値になる。setMode()経由でのみ更新する。
         * @type {'select'|'create'|'pan'|'vertex'|'fill'|'gradient'|'underlay'}
         */
        this.currentMode = OperationMode.SELECT;

        /**
         * 図形作成モードで作成する図形種別（SHAPE_TYPESのいずれか）。setShapeType()経由でのみ更新する。
         * 操作モードの切り替えではリセットされないため、図形作成モードへ戻った際は前回の種別へ復帰する。
         * 初期値はSHAPE_TYPESの先頭要素（ツールパレットの最初の図形のボタン）。
         * @type {string}
         */
        this.currentShapeType = SHAPE_TYPES[0];

        /**
         * DRAGGING_HANDLE状態中に操作している頂点ハンドルの名前（押下時の各図形のhitTestHandleの戻り値）。
         * 押下時に記憶する（アンカー＝押した頂点のハンドル名）。頂点インデックスへの解決（shape.getVertexIndexForHandle()）は
         * 追従ではなく押下の時点（#beginLeftDragの#vertexDragOriginsの組み立て）で1回だけ行う。
         * IDLE/DRAWING/MOVING_SELECTION/MARQUEE_SELECTING/SCALING_SELECTION/ROTATING_SELECTION状態では未使用（null）。
         * @type {string|null}
         */
        this.activeHandle = null;

        /**
         * DRAGGING_HANDLE状態中に操作している図形のid（単一。頂点ハンドルが属する図形）。
         * IDLE/DRAWING/MOVING_SELECTION/MARQUEE_SELECTING/SCALING_SELECTION/ROTATING_SELECTION状態では未使用（null）。
         * @type {string|null}
         */
        this.activeShapeId = null;

        /**
         * 当たり判定（図形本体のhitTest・ハンドルのhitTestHandle共通）の許容誤差。
         * 画面上（スクリーン座標）のピクセル単位。当たり判定時は#getWorldHitTolerance()で
         * ワールド換算して渡す（表示倍率によらず画面上で一定の判定幅になる）。
         * 値は線の結合の許容距離（js/common/shapes/PathJoinRules.jsのJOIN_TOLERANCE_SCREEN_PX）と同じ5pxだが、別の定義（片方を変えても他方は変わらない）。
         * @type {number}
         */
        this.hitTolerance = 5;

        // パン・左ドラッグの追従・終了検知（windowへのcapture購読）とblur時の中断はDragTrackerが担う
        // （キャンバスのmouseupは購読しない）。DragTrackerへはスクリーン座標の取得関数のみを渡す（一方向の依存）。
        this.#drag = new DragTracker((event) => this.getScreenCoordinate(event));

        // ドラッグのセッションを始めない押下（選んでいない図形の上・Shift＋選んでいない点・待ち受け中）もあり、DragTrackerだけでは左ボタンを離したことが分からないため、
        // InputTrackerもwindowのmouseupを購読する。DragTrackerの購読（上の生成）より後に登録するので、ドラッグの終了処理（#onLeftDragEnd・#finishLeftDrag）の後に走る
        window.addEventListener('mouseup', (event) => {
            if (event.button === 0) {
                this.#releasePress();
            }
        }, true);

        this.canvas.addEventListener('mousemove', this.handleMouseMove.bind(this));
        this.canvas.addEventListener('mousedown', this.handleMouseDown.bind(this));
        this.canvas.addEventListener('click', this.handleClick.bind(this));
        this.canvas.addEventListener('dblclick', this.handleDoubleClick.bind(this));
        // mouseleaveは、点が入る位置の印を消すことと、待機中に今働くツールを元のツールへ戻すことの2つのために購読する（ホバーの強調は解除しない）
        this.canvas.addEventListener('mouseleave', this.handleMouseLeave.bind(this));
        // preventDefault()でページスクロール・ブラウザズームを抑止するため、passive: falseで購読する
        this.canvas.addEventListener('wheel', this.handleWheel.bind(this), { passive: false });
        document.addEventListener('keydown', this.handleKeyDown.bind(this));
        document.addEventListener('keyup', this.handleKeyUp.bind(this));

        // タブ切替等でkeyupを取りこぼした場合に、スペース押下状態を残留させない
        // （ドラッグ（パン・左ドラッグ）の中断はDragTracker自身のblur購読が担う）
        window.addEventListener('blur', this.#handleWindowBlur.bind(this));

        this.#updateCursor();
    }

    // ---- 公開API（モード・図形種別） ----

    /**
     * 操作モードを切り替える。
     * OperationModeに定義されていない値が渡された場合はconsole.warnを出して何もしない
     * （内部状態・選択集合・カーソルは一切変更しない）。
     * 有効な値の場合は常に（同じモードの再指定でも）、以下の順に処理する（モード切り替え時に前モードの状態が残留することを防ぐため）。
     * (1)進行中操作の中断（#abortOngoingOperation()。abortOngoingOperation()と同一の処理）：ドラッグセッション
     * （パン・左ドラッグ・ペンの押したまま引く操作。閾値以前を含む）中であればDragTracker.cancel()で中断し（onCancel経由で、パンは#finishPan()、
     * 左ドラッグは#onLeftDragCancel()によりIDLEへ戻る。拡大縮小・回転（SCALING_SELECTION・ROTATING_SELECTION）は控えの図形のインスタンスへ、グラデーションのドラッグ（DRAGGING_GRADIENT_HANDLE・REDRAWING_GRADIENT）は引き始めの値へ（図形の上から引いて選択を変えていたときは選択も押す前へ）戻して記録しない。
     * 下絵のドラッグ（DRAGGING_UNDERLAY）は注入のendUnderlayDrag(true)で引き始めに戻す（記録しない）。
     * ほかの左ドラッグの頂点・位置の変更は確定済みのまま残り、範囲選択は選択矩形を破棄して確定しない。
     * ペンの押したまま引く操作は#onPenPressCancelが、待機から引き始めていれば作成途中を捨てて待機へ、線を引いている途中から引き始めていれば押した時点の線へ戻す。記録しない。
     * フリーハンドの線を引くドラッグ（DRAWING_FREEHAND）は#onFreehandCancelが跡を捨てて待機へ戻す。何も作らず記録しない）、
     * なおIDLE以外の状態（作成途中）であればcancelDraft()で作成途中の図形を破棄してIDLE状態へ戻す（ペンの押したまま引く操作で押した時点の線へ戻した場合も、続けてここで捨てる）。
     * 中断した左ドラッグのうち拡大縮小・回転・グラデーションのドラッグ以外（本体ドラッグ・ハンドル変形）で頂点・位置の変化が残った場合は、#finishLeftDrag()で
     * 1件の編集操作として記録先へ確定する（選択集合のクリアより前のため、記録される選択集合は操作中のもの）。
     * 作成途中の図形の破棄・範囲選択の中断・拡大縮小・回転・グラデーションのドラッグの中断は編集操作として伝えない（編集操作は開いても前後が同じなので記録されない）。
     * (2)currentMode（元のツール）と今働くツール（#effectiveMode）を新しいモードへ直接置き、押下の控え（#pressMode）をnullにする（続くclearSelection・clearHoveredの通知で再描画される。
     * 押したままの`Ctrl`による入れ替えは、末尾の判定し直しの要求から次の描画フレームのrefreshPointerが、新しい元のツールから求め直す。描画フレームは画面が描かれる前に走るので、間の表示は見えない）、(3)選択集合・ホバー状態のクリア、(4)カーソルの形の判定し直しの要求（#requestPointerRefresh。次の描画フレームのrefreshPointerで決まる）。
     * (3)の選択集合は、持ち替えの規則（SelectionKeepRules.keepsSelectionOnModeChange。切り替える前の操作モード・図形種別がペン・曲線ツールか・フリーハンドかを渡す）が
     * 保つと決めたときは図形の選択・選んでいるフォルダをそのまま残し、頂点の選択だけを空にする（clearSelectedVertices）。保つかの正本は
     * SelectionKeepRules.keepsSelectionOnModeChange（塗りつぶしツールのモードへ・から選択・頂点の選択へを含む。判定表はそちらを読む）で、本メソッドは結果に従って外す（clearSelection）・保つだけ。
     * main.jsのツールの切り替えは先にfinishLineDrawing()で描いた分を終える（終えた線は補助が選ぶ）ので、描いている途中の持ち替えでも終えた線を選んだまま持ち替わる。
     * 作成途中の図形の破棄（cancelDraftの変更通知）は選択集合・ホバーのクリアより前に行われる。
     * 図形種別（currentShapeType）は変更しない。点が入る位置の印は(1)の後（有効な値のとき）に必ず消し（#setInsertionMarker(null)。モードが変わると前のモードの印が残らないため）、押下の控え（#vertexPresses）も空にする（モードをまたいでダブルクリックの切り替えにならないため）。
     * @param {'select'|'create'|'pan'|'vertex'|'fill'|'gradient'|'underlay'} mode 切り替え先の操作モード（OperationModeの値）
     */
    setMode(mode) {
        if (!Object.values(OperationMode).includes(mode)) {
            console.warn(`InputTracker.setMode: 未知の操作モードのため無視します: ${mode}`);
            return;
        }

        const keepsSelection = keepsSelectionOnModeChange({
            fromMode: this.currentMode,
            fromDrawnLineTool: this.#snapAssist.isDrawnLineTool(this.currentShapeType),
            fromFreehandTool: this.#snapAssist.isFreehandTool(this.currentShapeType),
            toMode: mode,
        });

        this.#abortOngoingOperation();

        this.#setInsertionMarker(null);
        this.#vertexPresses = [];
        this.#pressMode = null;
        this.currentMode = mode;
        this.#effectiveMode = mode;

        if (keepsSelection) {
            if (this.model.getSelectedVertices().length > 0) {
                this.model.clearSelectedVertices();
            }
        } else {
            this.model.clearSelection();
        }
        // 無条件で呼ぶ（#showHoverにしない）：この通知は再描画・オプションバーの同期のきっかけでもある。
        // 選択を保つ切り替えで頂点の選択が空のとき、setModeが必ず出すmodel.onChangeはこれだけで、操作モードを読む描画・同期（main.jsのrenderCurrentStateなど）がこの通知に頼る。
        this.model.clearHovered();

        this.#requestPointerRefresh();
    }

    /**
     * 図形作成モードで作成する図形種別を切り替える。
     * SHAPE_TYPESに含まれない値が渡された場合はconsole.warnを出して何もしない。
     * 有効な値の場合はcurrentShapeTypeを更新し、作成途中の図形（DRAWING状態）があれば
     * cancelDraft()で破棄してIDLE状態へ戻す。最後に、描いていなくても常に#resetSnapState()で
     * 吸い付きの状態と表示を消す（種別が変わると前の種別の照会結果が残るため）。
     * 操作モード・ホバー状態は変更しない（図形作成モード中に呼ばれても
     * モードは'create'のまま維持される）。カーソルの形は直接当てず、最後に判定し直しを要求する（#requestPointerRefresh。次の描画フレームで決まる）。選択集合は、切り替え先がペン・曲線ツール・フリーハンドのとき（SelectionKeepRules.keepsSelectionOnShapeTypeChange）は保ち、
     * それ以外（四角・円・弧など）のとき、選択（図形の選択か選んでいるフォルダ）があればclearSelection()で外す（描き込む先は残る）。
     * @param {string} type 切り替え先の図形種別（SHAPE_TYPESのいずれか）
     */
    setShapeType(type) {
        if (!SHAPE_TYPES.includes(type)) {
            console.warn(`InputTracker.setShapeType: 未知の図形種別のため無視します: ${type}`);
            return;
        }

        this.currentShapeType = type;

        if (this.state === InputState.DRAWING) {
            this.model.cancelDraft();
            this.state = InputState.IDLE;
        }

        this.#resetSnapState();

        if (!keepsSelectionOnShapeTypeChange(this.#snapAssist.isDrawnLineTool(type), this.#snapAssist.isFreehandTool(type)) && this.#hasSelection()) {
            this.model.clearSelection();
        }

        this.#requestPointerRefresh();
    }

    /**
     * 現在の元のツール（操作モード。`Ctrl`の間の入れ替えでは変わらない）を返す。UI側がバリデーション後の実際の内部状態を読み返して表示を同期するために用いる。
     * 押し込み・オプションバー・ショートカット・一覧・位置の欄・微調整・削除・全選択・Escは、これを読む（今働くツールはgetEffectiveMode）。
     * @returns {'select'|'create'|'pan'|'vertex'|'fill'|'gradient'|'underlay'} 現在の元のツール（OperationModeの値）
     */
    getMode() {
        return this.currentMode;
    }

    /**
     * 今働くツール（`Ctrl`の間だけ選択と頂点の選択を入れ替えたもの。決め方は`ModeSwapRules.resolveEffectiveMode`）を返す。
     * 読むのは、点・ヒゲ・外枠の表示を決めるmain.jsのrenderCurrentStateだけ（当たり・押下・カーソルは本クラスの中で#effectiveModeを読む）。
     * 元のツールはgetMode。
     * @returns {'select'|'create'|'pan'|'vertex'|'fill'|'gradient'|'underlay'} 今働くツール（OperationModeの値）
     */
    getEffectiveMode() {
        return this.#effectiveMode;
    }

    /**
     * 修飾キーの変化を受けて、持ち替えに使った`Ctrl`を押し続けているかを更新する（#isSwapCtrlHeld。決め方はModeSwapRules.keepsSwapCtrl）。
     * main.jsがModifierKeyTrackerの変化から同期に呼ぶ（描画フレームへまとめると、1フレームの間に離して押し直したのを見落とすため）。
     * wheelからは呼ばない（ピンチのctrlKeyを`Ctrl`と誤認しないため）。
     * @param {{shift: boolean, alt: boolean, ctrl: boolean}} modifiers 修飾キーの今の状態
     */
    observeModifiers(modifiers) {
        this.#isSwapCtrlHeld = keepsSwapCtrl(this.#isSwapCtrlHeld, modifiers.ctrl);
    }

    /**
     * ステータスバーの座標のスナップを`Ctrl`が止めるか（決め方はModeSwapRules.isReadoutSnapSuppressed）。
     * 元のツール・待ち受け中・左ドラッグ中か・持ち替えに使った`Ctrl`を押し続けているかを規則へ渡すだけ。
     * @param {boolean} ctrl `Ctrl`（`⌘`を含む）を押しているか
     * @returns {boolean} 止めるなら真
     */
    isReadoutSnapSuppressed(ctrl) {
        return isReadoutSnapSuppressed({
            baseMode: this.currentMode,
            isPickingShape: this.#inputAssist.isPickingShape(),
            isLeftDragging: this.#isLeftDragState(),
            ctrl,
            isSwapCtrlHeld: this.#isSwapCtrlHeld,
        });
    }

    /**
     * 現在記憶している図形種別を返す。UI側がバリデーション後の実際の内部状態を読み返して表示を同期するために用いる。
     * @returns {string} 現在の図形種別（SHAPE_TYPESのいずれか）
     */
    getShapeType() {
        return this.currentShapeType;
    }

    // ---- 公開API（状態依存の操作：削除・取消・全選択・中断） ----

    /**
     * ドラッグ中かを返す。ドラッグ中＝パン・左ドラッグ（ハンドルドラッグ・本体ドラッグ・範囲選択・拡大縮小・回転・ペンの押したまま引く操作・フリーハンドの線を引くドラッグ）の
     * DragTrackerセッション中（閾値以前を含む）。ショートカットの受理判定（KeyboardShortcuts）に用いる。
     * @returns {boolean} ドラッグ中ならtrue
     */
    isDragging() {
        return this.#drag.isActive();
    }

    /**
     * 外枠のハンドルでの拡大縮小・外枠の角の外側での回転・グラデーションのハンドルを引く・引き直すドラッグ（SCALING_SELECTION・ROTATING_SELECTION・DRAGGING_GRADIENT_HANDLE・REDRAWING_GRADIENT。押下から離す・中断まで。閾値以前を含む。
     * Escで中断して引き始めの形・値に戻すドラッグ）と、フリーハンドの線を引くドラッグ（DRAWING_FREEHAND。Escで跡を捨てて何も作らない）の最中かを返す。
     * **キャンバスのドラッグについての「Escで中断できるドラッグか」の判定の唯一の箇所**（main.jsがKeyboardShortcutsのisCancelableDragへ、一覧の行のドラッグの照会と並べて注入し、
     * cancelDraftOrClearSelectionの(1)もこのメソッドを呼ぶ。ほかの箇所でstateをこの判定のために直接比べない）。
     * 対象の入力状態の一覧はInputModesのCANCELABLE_DRAG_STATES（メソッド名は`isScalingSelection`だが、拡大縮小・回転・グラデーションの2つ・下絵のドラッグ・フリーハンドの線を引くドラッグを含む）。
     * @returns {boolean} 拡大縮小・回転・グラデーション・下絵・フリーハンドの線を引くドラッグ中ならtrue
     */
    isScalingSelection() {
        return CANCELABLE_DRAG_STATES.includes(this.state);
    }

    /**
     * 回転のドラッグ（ROTATING_SELECTION）で閾値を超えて回している間の、回している外枠の表示用の控えを返す（読み取り専用の照会。呼び出し元はmain.jsのrenderCurrentStateだけ）。
     * 外枠の傾け方・位置は規則（RotationRulesのresolveDisplayedScaleFrame）が求め、本メソッドは控えを渡すだけ。
     * 閾値以前（図形がまだ回っていない）・回転のドラッグでないとき・控えがないときはnull。
     * 返す控えは保存・履歴・VectorModelに持たせず、InputTrackerのドラッグ中（#rotateDrag）だけが持つ。
     * @returns {{frame: Object, center: {x: number, y: number}, angle: number}|null} 押下時の外枠（控えのそのまま）・回転の中心の写し・直前に当てた角度。回していなければnull
     */
    getRotationDragView() {
        if (this.state !== InputState.ROTATING_SELECTION || !this.#isEditOpen || this.#rotateDrag === null) {
            return null;
        }
        const drag = this.#rotateDrag;
        return { frame: drag.frame, center: { x: drag.center.x, y: drag.center.y }, angle: drag.angle };
    }

    /**
     * グラデーションの引き直し（REDRAWING_GRADIENT）で閾値を超えて引いている間の、引いている途中の線の両端を返す（読み取り専用の照会。呼び出し元はmain.jsのrenderCurrentStateだけ）。
     * 線の両端は追従のたびに#applyGradientUpdateが規則（GradientToolRulesのresolveGradientRedrawLine。スナップ・Shiftの後の位置）から求めて控えたもので、本メソッドは写しを渡すだけ。
     * 引き直しでないとき・閾値以前・反映先が無く編集操作を開かなかったとき・まだ追従していないときはnull。
     * 返す線は保存・履歴・VectorModelに持たせず、InputTrackerのドラッグ中（#gradientDrag）だけが持つ。
     * @returns {{start: {x: number, y: number}, end: {x: number, y: number}}|null} 引いている途中の線の両端の写し。引いていなければnull
     */
    getGradientDrawView() {
        if (this.state !== InputState.REDRAWING_GRADIENT || !this.#isEditOpen || this.#gradientDrag?.line == null) {
            return null;
        }
        const { start, end } = this.#gradientDrag.line;
        return { start: { x: start.x, y: start.y }, end: { x: end.x, y: end.y } };
    }

    /**
     * フリーハンドで押して引いている間の跡を返す（読み取り専用の照会。呼び出し元はmain.jsのrenderCurrentStateだけ。getGradientDrawViewの形にならう）。
     * 状態がDRAWING_FREEHANDで控え（#freehandTrace）があり、DragTrackerのセッションが閾値を超えて動いている（hasMoved()が真）ときだけ点の写しを返し、それ以外はnull
     * （閾値以内の間・クリックだけの間は跡を出さない）。返す跡は保存・履歴・VectorModelに持たせず、InputTrackerのドラッグ中（#freehandTrace）だけが持つ。
     * @returns {Array<{x: number, y: number}>|null} 跡のワールド座標の点の写し。引いていなければnull
     */
    getFreehandTraceView() {
        if (this.state !== InputState.DRAWING_FREEHAND || this.#freehandTrace === null || !this.#drag.hasMoved()) {
            return null;
        }
        return this.#freehandTrace.map((point) => ({ x: point.x, y: point.y }));
    }

    /**
     * 頂点の選択のモードで選んでいる図形の区間の上にマウスを置いたときの、点が入る位置の印を返す（読み取り専用の照会。呼び出し元はmain.jsのrenderCurrentStateだけ）。
     * 印は#insertionMarker（表示専用の控え）が持ち、本メソッドは写しを渡すだけ。出さないときはnull。
     * 返す印は保存・履歴・VectorModelに持たせず、InputTrackerの#insertionMarkerだけが持つ。
     * @returns {{point: {x: number, y: number}, tangent: {x: number, y: number}}|null} 入る位置と接線の向き（長さ1）の写し。出さないときはnull
     */
    getInsertionMarkerView() {
        if (this.#insertionMarker === null) {
            return null;
        }
        const { point, tangent } = this.#insertionMarker;
        return { point: { x: point.x, y: point.y }, tangent: { x: tangent.x, y: tangent.y } };
    }

    /**
     * キャンバスのmouseleaveのハンドラ。点が入る位置の印を消し（キャンバスの外へ出たら消す）、待機中なら今働くツールを元のツールへ戻す（#syncEffectiveMode(false, false)。
     * 押している間・ドラッグ中は#syncEffectiveModeの中で返るので、外へ出ても始めたツールのまま）。
     * ホバーの強調・カーソル形状は今までどおり変えない（解除しない）。
     */
    handleMouseLeave() {
        this.#setInsertionMarker(null);
        this.#syncEffectiveMode(false, false);
    }

    /**
     * 今働くツールを置き換える唯一の道筋（setModeを除く）。次の値に置き、変わったときは点が入る位置の印を消し（選択の待機中の枝は印を消さないため、ここで必ず消す）、
     * 注入のnotifyEffectiveModeChangeで変わったことを外へ伝える（点・ヒゲ・外枠の表示の再描画のきっかけ）。
     * 点の選択の後始末は、元のツールも今働くツールも選択のときは点の選択を空にする（空なら通知しない。ModeSwapRules.dropsVertexSelection）。
     * 「入れ替えが終わった」という遷移ではなく「元のツールも今働くツールも選択」という状態で決めるのは、click・dblclickが後から点を選んでも外し漏れないようにするため
     * （選択の間は点の選択がもともと空なのでふだんは何も起きない。元のツールが頂点の選択のときは、始まり・終わりのどちらでも偽なので消えない。
     * 図形の選択から外れた図形の点は、setSelectionByUserの決まりで落ちる）。履歴には積まない。
     * @param {string} next 次の今働くツール（OperationModeの値）
     */
    #applyEffectiveMode(next) {
        const changed = next !== this.#effectiveMode;
        this.#effectiveMode = next;
        if (changed) {
            this.#setInsertionMarker(null);
        }
        if (dropsVertexSelection(this.currentMode, next) && this.model.getSelectedVertices().length > 0) {
            this.model.clearSelectedVertices();
        }
        if (changed) {
            this.#inputAssist.notifyEffectiveModeChange();
        }
    }

    /**
     * 待機中の今働くツールの求め直し（決め方はModeSwapRules.resolveEffectiveMode）。ドラッグ中・左ボタンを押している間は変えない。
     * @param {boolean} ctrl `Ctrl`（`⌘`を含む）を押しているか
     * @param {boolean} isInsideCanvas カーソルがキャンバスの中か
     */
    #syncEffectiveMode(ctrl, isInsideCanvas) {
        if (this.#drag.isActive() || this.#pressMode?.isDown) {
            return;
        }
        this.#applyEffectiveMode(resolveEffectiveMode({
            baseMode: this.currentMode,
            ctrl,
            isInsideCanvas,
            isPickingShape: this.#inputAssist.isPickingShape(),
        }));
    }

    /**
     * 左ボタンの押下で今働くツールを決める（handleMouseDownで、パンの判定・左ボタン以外を返す判定の後、ほかの枝の前）。
     * そのイベントの`Ctrl`で決め、押下の控え（#pressMode）に入れて`isDown`を真にする。
     * @param {boolean} ctrl 押下のイベントの`Ctrl`（`⌘`を含む）
     */
    #beginPress(ctrl) {
        const mode = resolveEffectiveMode({
            baseMode: this.currentMode,
            ctrl,
            isInsideCanvas: true,
            isPickingShape: this.#inputAssist.isPickingShape(),
        });
        this.#pressMode = { mode, isDown: true };
        this.#isSwapCtrlHeld = startsWithSwapCtrl(this.currentMode, mode);
        this.#applyEffectiveMode(mode);
    }

    /**
     * ドラッグの`Ctrl`がスナップ・吸い付きを止めるか（選択・頂点の選択のドラッグの追従で使う。決め方はModeSwapRules.isSnapSuppressed）。
     * 持ち替えに使った`Ctrl`を押し続けている間は止めない。入れ替えなしで始めたドラッグは今までどおり`Ctrl`の間だけ止める。
     * @param {MouseEvent} event 追従のイベント（mousemoveまたはwheel）
     * @returns {boolean} 止めるなら真
     */
    #isDragSnapSuppressed(event) {
        return isSnapSuppressed(hasCtrlModifier(event), this.#isSwapCtrlHeld);
    }

    /**
     * click・dblclickの先頭で、間に描画フレームが挟まって今働くツールが戻っていても、押したツールに合わせ直す（合わせ直したときは判定し直しを要求する）。
     */
    #resumePressMode() {
        if (this.#pressMode === null || this.#pressMode.mode === this.#effectiveMode) {
            return;
        }
        this.#applyEffectiveMode(this.#pressMode.mode);
        this.#requestPointerRefresh();
    }

    /**
     * 左ボタンが離れた（windowのmouseup・blur・待機中のmousemoveのbuttons）。押している間でなければ何もしない。
     * 押下の控えの`isDown`を偽にして判定し直しを要求する（今働くツールはここでは戻さず、次の描画フレームのrefreshPointerが戻す）。
     */
    #releasePress() {
        if (!this.#pressMode?.isDown) {
            return;
        }
        this.#pressMode.isDown = false;
        this.#requestPointerRefresh();
    }

    /**
     * 点が入る位置の印の控え（#insertionMarker）を入れ替える。今の値と同じ（どちらもnull、またはpoint・tangentのx・yがすべて同じ）なら何もしない。
     * 違えば入れて、注入のnotifyInsertionMarkerChangeで変わったことを外へ伝える（マウスを動かしても図形が変わらないので再描画のきっかけにする）。
     * 控えは渡された値の写しを持つ。
     * @param {{point: {x: number, y: number}, tangent: {x: number, y: number}}|null} next 新しい印。出さないときはnull
     */
    #setInsertionMarker(next) {
        const current = this.#insertionMarker;
        if (current === null && next === null) {
            return;
        }
        if (
            current !== null && next !== null &&
            current.point.x === next.point.x && current.point.y === next.point.y &&
            current.tangent.x === next.tangent.x && current.tangent.y === next.tangent.y
        ) {
            return;
        }
        this.#insertionMarker = next === null
            ? null
            : { point: { x: next.point.x, y: next.point.y }, tangent: { x: next.tangent.x, y: next.tangent.y } };
        this.#inputAssist.notifyInsertionMarkerChange();
    }

    /**
     * 図形・フォルダの削除（deleteSelection()）を今受理するかの照会。状態・選択・記録先を変えない。
     * 受理条件「選択モード・塗りつぶしツールのモード・グラデーションのモード・図形作成モード かつ IDLE状態 かつ ドラッグ中でない かつ 消えるものが1つ以上（model.hasRemovableSelection()。隠れた・ロックされたものだけの選択は受理しない）」はこのメソッドでのみ判定する。
     * 図形作成モードで選択が空でないのはペン・曲線ツール・フリーハンドで描いたパスを選んでいるときだけ（四角・円・弧の間は選択が空で消えるものが無いため受理しない）。
     * deleteSelection()は本メソッドの結果で受理を決める（キーの経路と同じ判定）。切り取りの押せる/押せない（ClipboardController.canCut()の依存canDeleteSelection）にも使う。
     * @returns {boolean} 今deleteSelection()が受理されるならtrue
     */
    canDeleteSelection() {
        if (
            (this.currentMode !== OperationMode.SELECT && this.currentMode !== OperationMode.FILL && this.currentMode !== OperationMode.GRADIENT && this.currentMode !== OperationMode.CREATE) ||
            this.state !== InputState.IDLE ||
            this.#drag.isActive()
        ) {
            return false;
        }
        return this.model.hasRemovableSelection();
    }

    /**
     * 選択集合のうち消えるもの（変えられる図形・フォルダ。変えられないものは残る）を一括削除する。
     * 受理条件は`canDeleteSelection()`でのみ判定する（選択モード・塗りつぶしツールのモード・グラデーションのモード・図形作成モード（ペン・曲線ツール・フリーハンドで描いたパスを選んでいるとき） かつ IDLE状態 かつ ドラッグ中でない かつ 消えるものが1つ以上）。
     * 受理時は補助のdeleteSelectedItems()を呼ぶだけ（実体はmain.jsが注入するGroupEditor.removeSelection()）。非受理時は何もしない。
     * 履歴の記録（beginEdit／commitEdit）・削除の実行は補助の実体が行い、本メソッドは記録先を呼ばない・deleteShapesも呼ばない。
     * メニューの「削除」（main.js）・Delete/Backspaceショートカット（KeyboardShortcuts→main.jsの注入コールバック）・
     * 切り取り（`ClipboardController.cut()`へ`main.js`が注入）の唯一の「図形・フォルダの」削除経路であり、呼び出し側で条件を重複判定しないこと。
     * 頂点の選択のモードで選んだ点を消す経路は別の公開メソッドdeleteSelectionOrVertices（本メソッドは頂点の選択では何もしない）。
     * ドラッグ中（パン中を含む）は受け付けない（ドラッグ対象の図形が消えたまま追従が続くことを防ぐため）。
     * @returns {boolean} 削除を受理したらtrue（呼び出し側はtrueのときのみpreventDefault()する）
     */
    deleteSelection() {
        if (!this.canDeleteSelection()) {
            return false;
        }

        this.#inputAssist.deleteSelectedItems();
        return true;
    }

    /**
     * 作成途中の図形の破棄、または選択解除を行う。Escショートカットの実体。以下の順に判定する。
     * (1)ドラッグ中（パン・左ドラッグ。閾値以前を含む）の場合：拡大縮小・回転・グラデーション・下絵のドラッグ中・フリーハンドの線を引くドラッグ中（isScalingSelection()が真。下絵のドラッグは注入のendUnderlayDrag(true)で引き始めに戻す。フリーハンドは#onFreehandCancelが跡を捨てる。記録しない）なら、
     * DragTracker.cancel({ suppressClick: true })で中断し（#onLeftDragCancelが控えの図形のインスタンス・グラデーションの引き始めの値（図形の上から引いて変えた選択を含む）へ戻して記録しない。
     * 中断の後に離したときのclickを1回抑止する）trueを返す。それ以外のドラッグ（パン・本体ドラッグ・ハンドル変形・範囲選択）は何もしない（false）。
     * (2)DRAWING状態なら、線を引いている途中（ペン・曲線のツール）は注入された補助のfinishDrawnLine(#drawStartSnap)で開いたまま終えて残し
     * （打った点が始点だけなら何も残さない）、それ以外はcancelDraft()で作成途中の図形を破棄する。どちらもIDLE状態へ戻し、
     * #resetSnapState()で吸い付きの状態と表示を消す（変更通知は補助・cancelDraftに従う）。線を引いている途中は開いたまま終え、終えた結果のパスは補助が選ぶ。
     * (3)頂点の選択が1つ以上あれば、clearSelectedVertices()で頂点の選択だけを空にする（図形の選択・頂点の表示はそのまま）。
     * (4)選択モード・頂点の選択のモード・塗りつぶしツールのモード・グラデーションのモード かつ IDLE状態 なら、setSelectionByUser([])で全解除する（描き込む先も無しになる。
     * 選択も描き込む先も無ければ何もせず偽が返る。変更通知1回）。
     * (4-2)図形作成モード かつ IDLE状態 かつ 選択（図形の選択か選んでいるフォルダ）があれば、clearSelection()で外してtrue（ペン・曲線ツール・フリーハンドで描いたパスの選択を外す）。
     * setSelectionByUser([])は描き込む先も無しにするため使わず、描き込む先を残すclearSelectionを使う（描き込む先は今と変えない）。選択が無ければfalse（preventDefaultしない）。
     * (5)それ以外は何もしない。
     * @returns {boolean} (1)の拡大縮小・回転・グラデーションのドラッグの中断・(2)(3)(4)(4-2)を実行（(4)は選択か描き込む先が変わった）したらtrue。falseの場合、呼び出し側はpreventDefault()しない
     */
    cancelDraftOrClearSelection() {
        if (this.#drag.isActive()) {
            if (this.isScalingSelection()) {
                this.#drag.cancel({ suppressClick: true });
                return true;
            }
            return false;
        }

        if (this.state === InputState.DRAWING) {
            if (this.#snapAssist.isDrawingLine()) {
                this.#finishDrawnLine();
                return true;
            }
            this.model.cancelDraft();
            this.state = InputState.IDLE;
            this.#resetSnapState();
            return true;
        }

        if (this.model.getSelectedVertices().length > 0) {
            this.model.clearSelectedVertices();
            return true;
        }

        if (
            (this.currentMode === OperationMode.SELECT || this.currentMode === OperationMode.VERTEX || this.currentMode === OperationMode.FILL || this.currentMode === OperationMode.GRADIENT) &&
            this.state === InputState.IDLE
        ) {
            return this.model.setSelectionByUser([]);
        }

        if (this.currentMode === OperationMode.CREATE && this.state === InputState.IDLE && this.#hasSelection()) {
            this.model.clearSelection();
            return true;
        }

        return false;
    }

    /**
     * 変えられる図形（隠れてもロックされてもいない図形）を全て選択する。受理条件「選択モード かつ IDLE状態 かつ ドラッグ中でない」。
     * 受理時は変えられる図形のidで選択集合を置き換える（setSelection。変更通知1回。図形0個なら空集合で置き換え）。
     * 選択モード以外からの全選択は、呼び出し側（main.js）が先にapplyModeで選択モードへ切り替える
     * （本クラスはmain.jsの関数を呼ばない）。
     * 対象は範囲選択・クリック・選択の反転と同じく変えられる図形だけ（VectorModel.getEditableShapes）。複合パスは見ず、図形ごとに判定する（選ぶidの組は複合パスの構成に依らない）。
     * @returns {boolean} 受理したらtrue
     */
    selectAll() {
        if (this.currentMode !== OperationMode.SELECT || this.state !== InputState.IDLE || this.#drag.isActive()) {
            return false;
        }

        this.model.setSelection(this.model.getEditableShapes().map((shape) => shape.id));
        return true;
    }

    /**
     * 進行中の入力操作を強制中断する。図形一式の入れ替え（VectorModel.replaceAllShapes）の前処理として、
     * 作業データの復元時、および取り消し・やり直し（履歴の適用）の前処理としてmain.jsから呼ばれる。
     * 中断した左ドラッグのうち拡大縮小・回転・グラデーションのドラッグ以外（本体ドラッグ・ハンドル変形）で頂点・位置の変化が残った場合は、#finishLeftDrag()で
     * 1件の編集操作として記録先へ確定する（中断で残った変化も単独で取り消せるようにするため）。
     * 作成途中の図形の破棄・範囲選択の中断・拡大縮小・回転・グラデーションのドラッグの中断は編集操作として伝えない（編集操作は開いても前後が同じなので記録されない）。
     * 受理条件：常に受け付ける（どの操作モード・入力状態からでも呼べる。何も進行していなければ何もしない）。
     * 中断するもの（setModeの中断処理と同一。#abortOngoingOperation()）：
     * ・パン・左ドラッグ（ハンドルドラッグ・本体ドラッグ・範囲選択・拡大縮小・回転・グラデーションのドラッグ。閾値以前を含む）のドラッグセッション。
     *   範囲選択は選択矩形を破棄して確定しない。拡大縮小・回転は控えの図形のインスタンスへ、グラデーションのドラッグは引き始めの値（図形の上から引いて変えた選択を含む）へ戻す（記録しない）。
     *   下絵のドラッグは注入のendUnderlayDrag(true)で引き始めに戻す（記録しない）。
     *   それ以外は、ドラッグ中に反映済みの頂点・位置は取り消さず残る。
     *   ペンの押したまま引く操作（閾値以前を含む）も中断する（#onPenPressCancel。待機から引き始めていれば作成途中を捨てて待機へ、線を引いている途中から引き始めていれば押した時点の線へ戻す。記録しない。続く#abortOngoingOperationの(2)が作成途中を捨てる）。
     *   フリーハンドの線を引くドラッグ（閾値以前を含む）も中断する（#onFreehandCancel。跡を捨てて待機へ戻す。何も作らず記録しない）。
     * ・作成途中の図形（cancelDraft()で破棄してIDLE状態へ戻す）。
     * 変更しないもの：操作モード・図形種別・選択集合・ホバー状態（これらのクリアは呼び出し側・replaceAllShapesの責務）、
     * スペース押下状態（キーの物理状態であり進行中操作ではないため）。
     * 最後にカーソルの形の判定し直しを要求する（#requestPointerRefresh。次の描画フレームで決まる）。
     * `performUndo`は先に`removeLastLinePoint()`を呼ぶため、線を引いている途中にここへは来ない。ここで捨てた作成途中の図形（ペン・曲線のツール以外）の有無を
     * `performUndo`（`main.js`）がこの戻り値で判定している。中断する対象を増やす場合は`performUndo`の判定を見直す。
     * @returns {boolean} 何かを中断したらtrue（何も進行していなければfalse）
     */
    abortOngoingOperation() {
        const aborted = this.#abortOngoingOperation();
        this.#requestPointerRefresh();
        return aborted;
    }

    /**
     * ツールの切り替えの前処理。線を引いている途中（#isDrawingLine()）なら、描いた分を開いたまま残して終える（#finishDrawnLine()。
     * 打った点が始点だけなら何も残さない）。そうでなければ何もしない。
     * ドラッグ中かは見ない：線を引いている途中のドラッグはDRAWINGを保ったままのパンだけで、ツールパレットのボタンの経路
     * （main.jsのselectTool → toolActions）はドラッグ中かを見ないため、パン中に押されても描いた分を残すためである。
     * パンのドラッグそのものは中断しない（続くsetModeの#abortOngoingOperationがDragTracker.cancel()で中断し、#finishPan()が走る。
     * 図形作成モードのまま図形のツールを選ぶ経路はsetModeを通らないため、パンは離すまで続く）。
     * カーソルの判定し直しは要求しない（続くsetMode、またはパンの終わりの#finishPan()が要求する）。
     * 呼び出し元はmain.jsのツールの切り替えの経路だけ。次の経路は本メソッドを通らず、setMode・abortOngoingOperationが線を捨てる：
     * ensureSelectModeの経路（全選択・貼り付け・同じ位置に貼り付け・選択の反転）・prepareSwitch・prepareInsert・performRedo・onImport。
     * @returns {boolean} 線を引いている途中で終えたらtrue（それ以外は何もせずfalse）
     */
    finishLineDrawing() {
        if (!this.#isDrawingLine()) {
            return false;
        }
        this.#finishDrawnLine();
        return true;
    }

    /**
     * 線を引いている途中の最後の点を消す（取り消しとBackspace/Deleteの共通）。
     * ドラッグ中、または線を引いている途中でなければ何もせずfalse（ドラッグ中を除くのは、取り消しはperformUndoが、キーはKeyboardShortcutsが
     * ドラッグ中は受け付けないため、パン中に点を消す経路は無いことによる）。
     * 注入された補助のremoveDrawnLinePoint()が真（引き続ける）なら、#drawEndSnapをnull・表示を消す（消した点に合わせた照会結果が古くなるため。
     * 次のmousemoveで照会し直す）。点を消した後、付いてくる線の先は消す前の位置のままで、照会結果と表示は消える（キーのイベントはカーソル位置を持たないため）。
     * 最後の点を消した直後にマウスを動かさずクリックすると、その位置に点が打たれる（吸い付かない。吸い付きの照会結果が無いため）。
     * 偽（始点だけだったのでやめた）ならIDLE状態へ戻し#resetSnapState()で消す。記録先には触れない。
     * 引き続けるときは#hasLeftLastPointをtrueにする（消した後は最後の点の上に付いてくる線の先が無く、「終える」の場面を出してよいため）。
     * 呼び出し元はmain.jsのperformUndoとdeleteLastLinePointOrSelection。
     * @returns {boolean} 最後の点を消した（または引くのをやめた）ならtrue
     */
    removeLastLinePoint() {
        if (this.#drag.isActive() || !this.#isDrawingLine()) {
            return false;
        }
        if (this.#snapAssist.removeDrawnLinePoint(this.currentShapeType)) {
            this.#drawEndSnap = null;
            this.#showSnap(null);
            this.#hasLeftLastPoint = true;
        } else {
            this.state = InputState.IDLE;
            this.#resetSnapState();
        }
        return true;
    }

    /**
     * 削除の入口（メニューの「削除」・Delete/Backspace）の振り分け。操作モードがVertexEditRules.resolveDeleteRouteでDELETE_ROUTE.VERTICES（頂点の選択）なら、
     * IDLE状態かつドラッグ中でなく、補助のhasRemovableVertices()が真のときだけ補助のremoveSelectedVertices()を呼んでtrue（ほかはfalse）。
     * DELETE_ROUTE.ITEMS（それ以外のモード）ならdeleteSelection()の結果をそのまま返す（受理するのは選択モード・塗りつぶしツールのモード・グラデーションのモード・図形作成モード。作成モードで選択が空でないのはペン・曲線ツール・フリーハンドで描いたパスを選んでいるときだけ）。履歴の記録・点の削除の計算は補助の実体が行い、本メソッドは持たない。
     * @returns {boolean} 受理したらtrue（呼び出し側はtrueのときのみpreventDefault()する）
     */
    deleteSelectionOrVertices() {
        if (resolveDeleteRoute(this.currentMode) === DELETE_ROUTE.VERTICES) {
            if (this.state !== InputState.IDLE || this.#drag.isActive() || !this.#inputAssist.hasRemovableVertices()) {
                return false;
            }
            this.#inputAssist.removeSelectedVertices();
            return true;
        }
        return this.deleteSelection();
    }

    /**
     * 削除の入口が今受理できるかの照会（メニューの「削除」の押せる・押せないの唯一の照会）。VertexEditRules.resolveDeleteRouteがVERTICES（頂点の選択）なら
     * 補助のhasRemovableVertices()、ITEMS（それ以外）ならmodel.hasRemovableSelection()。
     * @returns {boolean} 削除できる対象があればtrue
     */
    canDeleteSelectionOrVertices() {
        if (resolveDeleteRoute(this.currentMode) === DELETE_ROUTE.VERTICES) {
            return this.#inputAssist.hasRemovableVertices();
        }
        return this.model.hasRemovableSelection();
    }

    /**
     * Backspace/Deleteキー（KeyboardShortcutsのdeleteSelection）の実体。線を引いている途中なら最後の点を消し（removeLastLinePoint）、
     * それ以外は削除の入口の振り分け（deleteSelectionOrVertices。頂点の選択では選んだ点の削除、ほかは選択集合の一括削除のdeleteSelection）へ進む。
     * deleteSelection()の中身は変えない（図形・フォルダの削除と切り取りで共有する唯一の削除経路のため）。
     * メニューの「削除」（deleteSelectionOrVertices）・切り取り（deleteSelection）はどちらもIDLE状態でだけ受理するため、線を引いている途中の点は消さない
     * （点を消すのは本メソッドのremoveLastLinePointの経路だけ）。
     * @returns {boolean} 受理したらtrue（呼び出し側はtrueのときのみpreventDefault()する）
     */
    deleteLastLinePointOrSelection() {
        return this.removeLastLinePoint() || this.deleteSelectionOrVertices();
    }

    /**
     * 進行中の入力操作の中断処理の本体（setMode・abortOngoingOperationが共用する）。以下の順に処理する。
     * (1)ドラッグセッション（パン・左ドラッグ・ペンの押したまま引く操作・フリーハンドの線を引くドラッグ。閾値以前を含む）中であればDragTracker.cancel()で中断する
     * （onCancel経由で、パンは#finishPan()、左ドラッグは#onLeftDragCancel()によりIDLEへ戻る。拡大縮小・回転は控えの図形のインスタンスへ、グラデーションのドラッグは引き始めの値（図形の上から引いて変えた選択を含む）へ、下絵のドラッグは注入のendUnderlayDrag(true)で引き始めへ戻って記録されない。
     * ほかの左ドラッグは反映済みの変化が残る。ペンの押したまま引く操作は#onPenPressCancelが戻す：待機から引き始めていれば作成途中を捨てて待機へ、線を引いている途中から引き始めていれば押した時点の線へ。記録しない。フリーハンドの線を引くドラッグは#onFreehandCancelが跡を捨てて待機へ戻す。何も作らず記録しない）。
     * (2)なおIDLE以外の状態（DRAWING。作成途中のままパンしていた場合・ペンで線を引いている途中から引き始めて押した時点の線へ戻した場合を含む）であれば、cancelDraft()で作成途中の図形を
     * 破棄してIDLE状態へ戻す。
     * (3)最後に、何も進行していなくても常に#resetSnapState()で吸い付きの状態と表示を消す（戻り値には影響させない）。
     * カーソルの形の判定し直しの要求は呼び出し側で行う（setModeはモード更新後に1回だけ要求するため）。
     * @returns {boolean} 何かを中断したらtrue
     */
    #abortOngoingOperation() {
        let aborted = false;

        if (this.#drag.isActive()) {
            this.#drag.cancel();
            aborted = true;
        }

        if (this.state !== InputState.IDLE) {
            this.model.cancelDraft();
            this.state = InputState.IDLE;
            aborted = true;
        }

        this.#resetSnapState();

        return aborted;
    }

    /**
     * 吸い付きの結果を表示に反映する。snapがあればmodel.setSnapPoint(snap.x, snap.y, 補助のisVertexSnap(snap))、なければmodel.clearSnapPoint()。
     * x・yだけを読み、他のプロパティ（kindを含む）は解釈しない（吸い付くだけか＝枠が太く中に白い点が残る四角にするかは補助へ問い合わせる）。
     * @param {{x: number, y: number}|null} snap 吸い付いた点（結合する吸い付き・吸い付くだけ。吸い付いていなければnull）
     */
    #showSnap(snap) {
        if (snap) {
            this.model.setSnapPoint(snap.x, snap.y, this.#snapAssist.isVertexSnap(snap));
        } else {
            this.model.clearSnapPoint();
        }
    }

    /**
     * ホバーの強調を今のものと違うときだけ更新する（変わらないときは通知しない）。使うのは#updateIdlePointerの中だけ
     * （setMode・#onLeftDragStart・#beginPanのclearHovered()は無条件で呼ぶ。通知が再描画・同期のきっかけを兼ねるため）。
     * @param {string|null} id ホバーする図形のid（なければnull）
     */
    #showHover(id) {
        if (this.model.getHoveredId() === id) {
            return;
        }
        if (id === null) {
            this.model.clearHovered();
        } else {
            this.model.setHovered(id);
        }
    }

    /**
     * 選択モードの押下点で、何を始めるかの照会（PressActionRules.resolvePressActionへ渡すだけ。モデル・状態を変えない）。
     * 押下（handleMouseDown）と同じ引数・同じ表を使う。
     * @param {Object} hit #classifyPointの結果
     * @param {string|null} scaleHandle 押下点の外枠のハンドル名（なければnull）
     * @param {string|null} rotationCorner 押下点の回転の範囲の角の名前（なければnull。外枠のハンドルがあるときはnull）
     * @returns {Object|null} resolvePressActionの結果（何も始めないときはnull）
     */
    #querySelectPress(hit, scaleHandle, rotationCorner) {
        return resolvePressAction(hit, (id) => this.model.isSelected(id), scaleHandle, rotationCorner);
    }

    /**
     * 頂点の選択のモードの押下点で、何を始めるかの照会（PressActionRules.resolveVertexPressActionへ渡すだけ。モデル・状態を変えない）。
     * 押下（handleMouseDown）と点が入る位置の印（#updateIdlePointer）が同じ引数・同じ表を使う。
     * @param {{x: number, y: number}} point 押下点（ワールド座標）
     * @param {Object} hit #classifyPointの結果
     * @param {string|null} bezierHandle 押下点のヒゲの先（#findBezierHandle）
     * @param {boolean} additive Shiftが押されているか（選択に足す・外す操作か）
     * @param {boolean} alt Altが押されているか
     * @returns {Object|null} resolveVertexPressActionの結果（何も始めないときはnull）
     */
    #queryVertexPress(point, hit, bezierHandle, additive, alt) {
        return resolveVertexPressAction(
            hit,
            (shapeId, handle) => this.model.isVertexSelected(shapeId, handle),
            additive,
            bezierHandle,
            alt,
            this.#vertexInsertionQuery(point),
        );
    }

    /**
     * グラデーションのモードの押下点で、何を始めるかの照会（hitTestGradientHandleの当たりと、呼び出し側が渡す本体の当たりをPressActionRules.resolveGradientPressActionへ渡すだけ。
     * モデル・状態を変えない）。当たり分類は本メソッドで行わず、呼び出し側（handleMouseDown・#updateIdlePointer）が1回の操作で1回だけ#classifyPointして渡す。
     * @param {{x: number, y: number}} point 押下点（ワールド座標）
     * @param {Array} handles 注入された補助が返すグラデーションのハンドル（getGradientHandles）
     * @param {string|null|undefined} bodyId 押下点の#classifyPointの本体の当たり（bodyId）
     * @returns {Object|null} resolveGradientPressActionの結果
     */
    #queryGradientPress(point, handles, bodyId) {
        const handle = hitTestGradientHandle(handles, point, this.#getWorldHitTolerance());
        return resolveGradientPressAction(handle, bodyId);
    }

    /**
     * 図形作成モードのペンの押下点で、何を始めるかの照会（#classifyPenAltPointの当たりをPressActionRules.resolvePenPressActionへ渡すだけ。モデル・状態を変えない）。
     * 押下（handleMouseDown）と同じ引数・同じ表を使う。待機か（this.state）は今の状態を読む。
     * @param {boolean} altKey Altが押されているか
     * @param {{x: number, y: number}} point 押下点（ワールド座標）
     * @returns {Object} resolvePenPressActionの結果（convertAnchor・penPress）
     */
    #queryPenPress(altKey, point) {
        return resolvePenPressAction(
            altKey,
            this.state === InputState.IDLE,
            this.#classifyPenAltPoint(point),
            (shapeId, handle) => this.#inputAssist.canConvertAnchorAt(shapeId, handle),
        );
    }

    /**
     * 図形の選択か選んでいるフォルダが1つ以上あるか（model.getSelectedIds()・model.getSelectedGroupIds()を読むだけ。何も変えない）。
     * @returns {boolean} 図形かフォルダが1つ以上選ばれていればtrue
     */
    #hasSelection() {
        return this.model.getSelectedIds().length > 0 || this.model.getSelectedGroupIds().length > 0;
    }

    /**
     * 線を引いている途中か。DRAWING状態で、かつ注入された補助のisDrawingLine()が真（作成途中の図形がペン・曲線のツールの線）。
     * @returns {boolean} 線を引いている途中ならtrue
     */
    #isDrawingLine() {
        return this.state === InputState.DRAWING && this.#snapAssist.isDrawingLine();
    }

    /**
     * 線を開いたまま終える（EscとfinishLineDrawingが共有）。補助のfinishDrawnLine(#drawStartSnap, ツールの種類, #drawStartHandle)を呼び、IDLE状態へ戻して
     * #resetSnapState()で吸い付きの状態と表示を消す。
     */
    #finishDrawnLine() {
        this.#snapAssist.finishDrawnLine(this.#drawStartSnap, this.currentShapeType, this.#drawStartHandle);
        this.state = InputState.IDLE;
        this.#resetSnapState();
    }

    /**
     * 線を引いている途中の、吸い付かなかったときの付いてくる線の先を求める。刻みはresolveUnitSnapStep(getUnitSnapStep(), suppressed)。
     * Shiftが押されていて最後の点（補助のgetDrawnLineLastPoint()）があれば、最後の点を基準にMoveDirectionRulesのconstrainMoveDirectionで
     * 限定した移動量をroundConstrainedPointFromOriginToUnitで丸めた位置（Ctrlの間も限定は働き、丸めだけが止まる）。
     * それ以外（Shiftなし、または最後の点が無い）はroundPointToUnit。Shiftを見るのはこのmousemoveイベント（キーの購読は足さない）。
     * 作成のドラッグでShiftを読むのはここ（線を引いている途中の向きの限定）だけで、Shiftで矩形・楕円を正方形・正円にすることは無い。
     * @param {{x: number, y: number}} point 丸めていないカーソル位置（ワールド座標）
     * @param {MouseEvent} event mousemoveイベント（shiftKeyを読む）
     * @param {boolean} suppressed Ctrlが押されているか（真なら丸めない）
     * @returns {{x: number, y: number}} 付いてくる線の先（ワールド座標）
     */
    #resolveDrawnLineEnd(point, event, suppressed) {
        const step = resolveUnitSnapStep(this.#inputAssist.getUnitSnapStep(), suppressed);
        const origin = event.shiftKey ? this.#snapAssist.getDrawnLineLastPoint() : null;
        if (origin) {
            return roundConstrainedPointFromOriginToUnit(origin, constrainMoveDirection(point.x - origin.x, point.y - origin.y), step);
        }
        return roundPointToUnit(point, step);
    }

    /**
     * 吸い付きの作業用フィールド（#drawStartSnap・#drawEndSnap・#drawStartHandle・#dragEndpoint・#dragSnap）をnullに戻し、
     * 表示もmodel.clearSnapPoint()で消す（表示を消す責任は本クラスにある）。
     * 作業用フィールドの寿命は入力状態（DRAWING・DRAWING_FREEHAND・DRAGGING_HANDLE）と同じで、状態の所有者を分けるときも遷移のたびに消す対応を崩さない。
     * 押したまま引く操作の控え（#penPress）は消さない（寿命は押下から終了・中断までで、#onPenPressEnd・#onPenPressCancelが消す）。
     * 線を引いた後の「一度外れたか」の控え（#hasLeftLastPoint）もfalseに戻す。
     */
    #resetSnapState() {
        this.#hasLeftLastPoint = false;
        this.#drawStartSnap = null;
        this.#drawEndSnap = null;
        this.#drawStartHandle = null;
        this.#dragEndpoint = null;
        this.#dragSnap = null;
        this.model.clearSnapPoint();
    }

    // ---- イベントハンドラ（キャンバス・document・windowの購読先） ----

    /**
     * mousemoveイベントのハンドラ。ドラッグ中でなければ、まず場面に使う修飾キーを#pointerModifiersへ控える。
     * 続けて、event.buttonsに左ボタンが無ければ押下の控えを終え（#releasePress。mouseupの取りこぼしの救済）、そのイベントの`Ctrl`で今働くツールを求め直す（#syncEffectiveMode(ctrl, true)。
     * 左ボタンを押している間は変えない）。以下の「選択モード」「頂点の選択のモード」は今働くツール（#effectiveMode）で読む。
     * 待機中（IDLE）の枝は、ワールド座標と控えた修飾キーを#updateIdlePointerへ渡す（以下の待機中の説明の実体はそちら。ホバーは変わるときだけ通知する）。
     * IDLE状態かつ選択モード・頂点の選択のモード・グラデーションのモード中のみ、カーソル位置を#classifyPointで1回だけ当たり分類し、その結果を
     * ホバー更新（bodyIdがあればModelへホバー登録、なければホバー解除）とカーソル形状の更新で共用する
     * （グラデーションのモードでは、外枠・回転の範囲は調べず、グラデーションの押下の表（#queryGradientPress。ハンドルの当たりを含む）の結果だけをカーソル形状へ渡す。
     * 選択モードでは外枠のハンドル（#findScaleHandle）・回転の範囲を、頂点の選択のモードではカーソルの下のヒゲの先（#findBezierHandle）を、カーソル形状へ渡す。ホバーは外枠のハンドルの下でも、
     * 回転の範囲（外枠の角の外側）の上でも解除せず、図形の本体のホバーの強調を出す。クリックした図形を外へ渡す待ち受け中（isPickingShapeが真）も同じ。
     * このホバー・カーソルの形は、Ctrl自体では変えない。変わるのは`Ctrl`で今働くツールが入れ替わったときだけ）
     * 頂点の選択のモードでは、カーソルへ渡したのと同じ当たり・ヒゲの先・Shift（足す・外す操作。modifiers.shift。このmousemoveイベントで見る）・Altと#vertexInsertionQuery(カーソル位置)でresolveVertexPressActionを呼び、
     * その結果をVertexEditRules.resolveInsertionMarkerへ渡して得た点が入る位置の印を#setInsertionMarkerへ入れる（押したときに点が入る条件と同じ表の結果から決めるので、条件を書き写さない）。
     * IDLE状態かつ塗りつぶしツールのモード中は、カーソル位置の#findFillToolHit（手前から最初に見えている図形。選択集合を優先しない）がnullでなければそのbodyIdをホバーへ登録し、nullならホバーを解除して、カーソルの形を当てて終わる
     * （外枠・回転の範囲・当たり分類は調べない。塗る先はクリックの時点で求め直す）。
     * IDLE状態かつ下絵のモード中は、カーソル位置の下絵の当たり（#findUnderlayTarget）だけをカーソル形状へ渡す（図形の当たり分類・ホバーは行わない）。
     * （それ以外のモードのIDLE状態では、#updateCursor()でカーソルの形だけを当てる）。
     * DRAWING状態では、丸めていないカーソル位置で吸い付きを照会して（弧・矩形・円は補助のfindDrawEndSnap。吸い付くだけは矩形だけ）
     * #drawEndSnapに保持・表示し、作成中の図形の終点を
     * 吸い付いていれば吸い付いた点の座標をそのまま、吸い付かなかったときだけカーソル位置をスナップの刻みで丸めた位置
     * （roundPointToUnit。スナップOFFでは丸めずカーソル位置）に追従させる。
     * 終点の追従の後は#updateCursor()で場面を当てる（線を引いている途中も同じ）。
     * Ctrl（hasCtrlModifier）を見るのはこのmousemoveイベント。Ctrlの間は吸い付きを照会せず（照会結果がnullのときと同じ経路で
     * 保持をnull・表示を消す）、スナップでも丸めない。
     * 線を引いている途中（ペン・曲線のツール。補助のisDrawingLine()が真）は、先頭の枝で補助のfindDrawnLinePointSnap(#drawStartSnap, 丸めていないカーソル位置)を照会して
     * #drawEndSnapに保持・表示し、付いてくる線の先を、吸い付けばその座標、吸い付かなければ#resolveDrawnLineEnd（Shiftなら最後の点を基準に
     * 向きを限定して丸める。それ以外は今のroundPointToUnit）に、補助のmoveDrawnLineTipで追従させる（曲線のツールは引っ張る点も補助が求め直す）。吸い付いたときは限定もスナップもしない。Shiftを見るのはこのmousemoveイベント。
     * IDLE状態かつ図形作成モード中は、描く図形種別で補助のfindDrawStartSnapにより吸い付きを照会して表示を更新し、押したら起きること（ペンの点の切り替え・描き足し）を#updateCursorへ渡してカーソルの場面も更新する
     * （ペン・曲線・フリーハンド・矩形・円・弧のツールで働く。Ctrlの間は照会せず表示を消す）。
     * Modelへ渡す座標・当たり判定に用いる座標はすべてワールド座標（getWorldCoordinate由来）。
     * ドラッグセッション中（パン・左ドラッグ・ペンの押したまま引く操作。閾値以前を含む）は何もしない。追従はDragTrackerのonMoveが担い
     * （パンは#beginPan、左ドラッグは#applyLeftDragUpdate）、ホバー判定・作成途中図形の更新は走らせない。
     * パン中はカーソル下のワールド点がカーソルに追従するため、パン終了後の次のmousemoveから作成途中図形の終点は
     * カーソルに追従する。
     * @param {MouseEvent} event
     */
    handleMouseMove(event) {
        if (this.#drag.isActive()) {
            return;
        }

        this.#pointerModifiers = readPointerModifiers(event);

        // mouseupの取りこぼし（キャンバスの外のウィンドウで離したなど）は、左ボタンが無いことで押下の控えを終える
        if (typeof event.buttons === 'number' && (event.buttons & 1) === 0) {
            this.#releasePress();
        }
        this.#syncEffectiveMode(this.#pointerModifiers.ctrl, true);

        if (this.state === InputState.DRAWING) {
            const point = this.getWorldCoordinate(event);
            const suppressed = hasCtrlModifier(event);
            if (this.#snapAssist.isDrawingLine()) {
                const lineSnap = suppressed ? null : this.#snapAssist.findDrawnLinePointSnap(this.#drawStartSnap, point);
                this.#drawEndSnap = lineSnap;
                this.#showSnap(lineSnap);
                const lineEnd = lineSnap ? lineSnap : this.#resolveDrawnLineEnd(point, event, suppressed);
                this.#snapAssist.moveDrawnLineTip(lineEnd, this.currentShapeType);
                this.#updateCursor();
                return;
            }
            const snap = suppressed ? null : this.#snapAssist.findDrawEndSnap(this.currentShapeType, point);
            this.#drawEndSnap = snap;
            this.#showSnap(snap);
            const end = snap ? snap : roundPointToUnit(point, resolveUnitSnapStep(this.#inputAssist.getUnitSnapStep(), suppressed));
            this.model.updateDraft(end.x, end.y);
            this.#updateCursor();
            return;
        }

        if (this.state !== InputState.IDLE) {
            return;
        }

        this.#updateIdlePointer(this.getWorldCoordinate(event), this.#pointerModifiers);
    }

    /**
     * マウスを動かさなくても、カーソルの下の今の場面の形・ホバーの強調・点が入る位置の印・描き始めの吸い付きの表示にそろえる（判定し直し）。
     * 公開だが、呼ぶのはmain.jsの判定し直しの予約（PointerRefreshScheduler。図形・選択・表示・ツール・修飾キーなどの変更の通知と、操作の終わりの#requestPointerRefreshから次の描画フレームに1回）の中だけ。
     * (1)ドラッグ・パン・ペンやフリーハンドの押したまま引く操作（#drag.isActive()。閾値以前を含む）の間は何もせず返る（形はドラッグの種類で決まり、追従のたびに当てている）。
     * (2)場面に使う修飾キーの控え（#pointerModifiers）をmodifiersで更新し、続けて今働くツールを今の`Ctrl`・カーソルがキャンバスの中か（screenPointがあるか）から求め直す（#syncEffectiveMode。
     * 左ボタンを押している間は変えない。変わったときは再描画が要求され、元のツールが選択のときは点の選択の後始末もここで行う）。以後の当たり・場面はこの値を読むので、表示と食い違わない。
     * (3)線を引いている途中などのDRAWINGは、#updateCursor()だけを当てる（付いてくる線の先・#drawEndSnap・吸い付きの表示・モデルには触れない）。
     * (4)screenPointがnull（キャンバスの外・未取得）なら、当たり不明の場面の形だけを当てる（ホバー・印・吸い付きの表示には触れない）。
     * (5)それ以外は、今のビュー変換でワールド座標にして#updateIdlePointerを呼ぶ（mousemoveの待機中の枝と同じ道筋）。
     * 変わるのは今働くツール・ホバー・印・待機中の吸い付きの表示・カーソルの形と、元のツールも今働くツールも選択のときの点の選択の後始末（空にするだけ。履歴に積まない）で、図形・図形の選択・作業データには触れない。
     * @param {{x: number, y: number}|null} screenPoint キャンバス左上基準のスクリーン座標（CanvasCursorTrackerの最後のカーソル位置。キャンバスの外・未取得はnull）
     * @param {{shift: boolean, alt: boolean, ctrl: boolean}} modifiers 今の修飾キー（ModifierKeyTracker.getState()の値）
     */
    refreshPointer(screenPoint, modifiers) {
        if (this.#drag.isActive()) {
            return;
        }

        this.#pointerModifiers = { shift: modifiers.shift === true, alt: modifiers.alt === true, ctrl: modifiers.ctrl === true };

        this.#syncEffectiveMode(this.#pointerModifiers.ctrl, screenPoint !== null && screenPoint !== undefined);

        if (this.state !== InputState.IDLE) {
            this.#updateCursor();
            return;
        }

        if (screenPoint === null || screenPoint === undefined) {
            this.#updateCursor();
            return;
        }

        const point = this.viewTransform.screenToWorld(screenPoint.x, screenPoint.y);
        this.#updateIdlePointer(point, this.#pointerModifiers);
    }

    /**
     * 待機中（IDLE状態。ドラッグ・線を引いている途中でない）のカーソルの下の状態の更新（ホバー・点が入る位置の印・描き始めの吸い付きの表示・カーソルの形）。
     * mousemoveの待機中の枝の実体で、道筋はここ1つ（引数は今のカーソルのワールド座標と、場面に使う修飾キー）。以下の「〜のモード」はすべて今働くツール（#effectiveMode。`Ctrl`の間の入れ替えを含む）で読む（呼び出し側が先に#syncEffectiveModeで求め直し済み）。
     * 図形作成モードは描く図形種別で補助のfindDrawStartSnapを照会して吸い付きの表示を更新し、押したら起きること（ペンの点の切り替え・描き足し）を#updateCursorへ渡してカーソルの場面も更新する（modifiers.ctrlの間は照会せず表示を消す）。
     * 塗りつぶしツールのモードは#findFillToolHitの結果でホバーを更新してカーソルの形を当てる（カーソルの動作は当たりによらず#pointerModifiersから#updateCursorが決める。外枠・回転の範囲・当たり分類は調べない）。
     * 下絵のモードは#findUnderlayTargetだけをカーソルへ渡す（ホバーは触れない）。
     * 選択・頂点の選択・グラデーションのモードは#classifyPointを1回だけ行い、その結果をホバーとカーソルで共用する
     * （グラデーションは押下の表（#queryGradientPress）の結果だけ、頂点の選択は#findBezierHandleと、押したときに点が入る位置の印、選択は外枠のハンドル・回転の範囲を調べる）。
     * 頂点の選択の印は、押下と同じ表（#queryVertexPress）の結果から決める（modifiers.shift・modifiers.alt）。
     * ホバーは#showHoverで、変わるときだけ通知する。ほかのモード（パンなど）は#updateCursor()でカーソルの形だけを当てる。IDLEでなければ何もしない。
     * @param {{x: number, y: number}} point カーソルのワールド座標
     * @param {{shift: boolean, alt: boolean, ctrl: boolean}} modifiers 場面に使う修飾キー（Shiftは頂点の選択の印の押下の表にだけ使う）
     */
    #updateIdlePointer(point, modifiers) {
        if (this.state !== InputState.IDLE) {
            return;
        }

        if (this.#effectiveMode === OperationMode.CREATE) {
            const startSnap = modifiers.ctrl ? null : this.#snapAssist.findDrawStartSnap(this.currentShapeType, point);
            this.#showSnap(startSnap);
            const penAction = this.#snapAssist.acceptsDrawnLinePress(this.currentShapeType) ? this.#queryPenPress(modifiers.alt, point) : null;
            this.#updateCursor({
                press: {
                    action: penAction,
                    bodyId: null,
                    duplicates: false,
                    converts: false,
                    extendsLine: this.#snapAssist.isExtendingSnap(startSnap),
                },
            });
            return;
        }

        if (this.#effectiveMode === OperationMode.FILL) {
            const fillHit = this.#findFillToolHit(point);
            this.#showHover(fillHit !== null ? fillHit.bodyId : null);
            this.#updateCursor();
            return;
        }

        if (this.#effectiveMode === OperationMode.UNDERLAY) {
            this.#updateCursor({ underlayTarget: this.#findUnderlayTarget(point) });
            return;
        }

        if (this.#effectiveMode !== OperationMode.SELECT && this.#effectiveMode !== OperationMode.VERTEX && this.#effectiveMode !== OperationMode.GRADIENT) {
            // 位置で決まる照会のないモード（パンなど）。形はパン・Spaceの場面だけで決まるので、判定し直しでも当て直す（同じ値なら何もしない）
            this.#updateCursor();
            return;
        }

        const hit = this.#classifyPoint(point);

        this.#showHover(hit.bodyId ? hit.bodyId : null);

        if (this.#effectiveMode === OperationMode.GRADIENT) {
            const gradientAction = this.#queryGradientPress(point, this.#inputAssist.getGradientHandles(), hit.bodyId);
            this.#updateCursor({ press: { action: gradientAction, bodyId: hit.bodyId ?? null, duplicates: false, converts: false, extendsLine: false } });
            return;
        }

        if (this.#effectiveMode === OperationMode.VERTEX) {
            const bezierHandle = this.#findBezierHandle(point);
            const markerAction = this.#queryVertexPress(point, hit, bezierHandle, modifiers.shift, modifiers.alt);
            const converts = markerAction !== null && markerAction.type === 'convertAnchor'
                && this.#inputAssist.canConvertAnchorAt(markerAction.target.shapeId, markerAction.target.handle);
            this.#updateCursor({ press: { action: markerAction, bodyId: hit.bodyId ?? null, duplicates: false, converts, extendsLine: false } });
            this.#setInsertionMarker(resolveInsertionMarker({
                mode: this.#effectiveMode,
                state: this.state,
                isDragging: this.#drag.isActive(),
                isSpacePressed: this.#isSpacePressed,
                action: markerAction,
            }));
            return;
        }

        const scaleHandle = this.#findScaleHandle(point)?.handle ?? null;
        const rotationCorner = scaleHandle === null ? (this.#findRotationZone(point)?.corner ?? null) : null;
        const selectAction = this.#querySelectPress(hit, scaleHandle, rotationCorner);
        this.#updateCursor({ press: { action: selectAction, bodyId: hit.bodyId ?? null, duplicates: modifiers.alt, converts: false, extendsLine: false } });
    }

    /**
     * mousedownイベントのハンドラ。以下の順に判定する。
     * (1)前回のドラッグのclick抑止フラグの残留をDragTracker.clearSuppressedClick()で解除し、押下の控え（#vertexPresses）へ`{ vertex: null }`を1件足し、点が入る位置の印を消す（押したら消える。ボタン・モードによらず。ドラッグ・範囲選択・パン中は出ない）。
     * 控えのvertexは、頂点の選択の枝でdragSelectedVertices・selectVertexAndDragのドラッグを始められたときだけ押した点にする（ダブルクリックで点を切り替える判定の材料。ほかの押下はnullのまま）。
     * (2)中ボタンはpreventDefault()（オートスクロール抑止）したうえで、ドラッグセッション中でなければパンを開始して終了する
     * （セッション中＝パン中・左ドラッグ中はパンせず終了）。
     * (3)ドラッグセッション中（パン・左ドラッグ。閾値以前を含む）なら何もしない（セッションは同時に1つのみ）。
     * (4)左ボタンでスペース押下中またはキャンバス移動モードならパンを開始する。パンはDRAWING状態・作成途中図形を保持したまま行う。
     * (5)左ボタン以外（右ボタン等）なら何もしない（右ボタンで左ドラッグを開始しない）。
     * (5-1)図形作成モードで、注入された補助のacceptsDrawnLinePress(図形種別)が真（ペン）かつ、待機（IDLE）か線を引いている途中なら、押下点の当たり（#classifyPenAltPoint。選んでいないとみなして分類する。描いたパスを選んでいても当たりは今と同じ）をPressActionRules.resolvePenPressAction
     * （Alt・待機か・当たり・補助のcanConvertAnchorAtを渡す。表はそのJSDoc）へ渡し、convertAnchor（線を引いていない間のAltで変えられるパスの点を押した）なら#beginAnchorConvert（選ばない）へ、
     * penPress（上記以外のすべて。線を引いている途中を含む）なら押したまま引く操作の押下（#beginPenPress）を始めて終了する
     * （(5a)のIDLEでなければ何もしない判定より前。DRAWINGの押下も受けるため）。DragTrackerのセッション（閾値DRAG_START_THRESHOLD・click抑止'whenMoved'）だけを始め、状態は変えない。
     * 動かさずに離せば何もせず、続くclickで今のhandleClickの道筋（角の点を打つ・閉じる・終える・つながる）になる。引いている間はキーを受けない（KeyboardShortcutsのisDragging）。
     * (5-2)図形作成モードで、IDLE状態かつ注入された補助のisFreehandTool(図形種別)が真（フリーハンド）なら、#beginFreehandでフリーハンドの跡を集める押下を始めて終了する
     * （(5a)のIDLEでなければ何もしない判定より前。吸い付き（結合する吸い付きだけ）の照会とCtrlは#beginFreehandが扱い、丸め・Shift・Altは見ない）。
     * (5a)IDLEでなければ何もしない。IDLE状態かつ塗りつぶしツールのモード中は、#beginFillPressでDragTrackerのセッション（閾値DRAG_START_THRESHOLD・click抑止'whenMoved'。コールバックは何もしない）だけを始めて終了する
     * （状態・選択・ホバーは変えない。当たり分類・isPickingShapeは見ない。閾値を超えて引いた後のclickは抑止され、動かさずに離せばhandleClickが塗る・拾う）。
     * IDLE状態かつ頂点の選択のモード中は、押下点を#classifyPointで当たり分類し（頂点のハンドルだけに絞り込み済み）、
     * 押下点のヒゲの先（#findBezierHandle）とともに、何を始めるかはPressActionRules.resolveVertexPressAction（判定表はそのJSDocを参照。Shiftは頂点が選ばれていないときに何も始めないかの判定にだけ使う）が決め、
     * 判定にはAltを第5引数として渡し、convertAnchor（Altで押した点）は#beginAnchorConvert（選ぶ）へ振り分ける。
     * dragBezierHandle（ヒゲの先は点・ほかの図形の点より優先。頂点の選択は変えない）なら#beginBezierHandleDragでヒゲを引くドラッグ（DRAGGING_BEZIER_HANDLE。Alt・Shiftは追従のたびのイベントで読み、Escで戻さない）を開始し、
     * dragSelectedVerticesなら#beginLeftDragでハンドルのドラッグ（選んでいる頂点すべて）を開始し、
     * selectVertexAndDragならsetSelectedVertices([そのハンドル])でその頂点だけを選び直してから同じドラッグを開始し、
     * insertVertex（選んでいる図形の区間。点なし・ヒゲの先なし・Shiftなし）なら#beginVertexInsertionで、記録先のbeginEdit()→補助のinsertVertexAt→入れた点のドラッグ開始の順に点を入れる（Altは見ない）、
     * marquee（本体の上・空白）なら#beginLeftDragで範囲選択（MARQUEE_SELECTING）を開始し、nullなら何もしない。isPickingShapeは見ない。
     * 判定の第6引数には#vertexInsertionQuery(押下点)を渡す（区間を押して点を入れるかの判定の表の受け渡しだけ。判定・計算は持たない）。
     * (5a')IDLE状態かつグラデーションのモード中は、押下点のグラデーションのハンドル（hitTestGradientHandle。注入された位置を規則へ渡すだけ）の当たりと、
     * 押下点の#classifyPointの本体の当たり（bodyId。ホバー・クリックで選ばれる図形と同じ）から、何を始めるかをPressActionRules.resolveGradientPressActionが決める
     * （判定表はそのJSDocを参照。ハンドルが先で、isPickingShapeは見ない）。
     * dragGradientHandleならハンドルを引くドラッグ（DRAGGING_GRADIENT_HANDLE）、redrawGradient（ハンドルが無い。targetId＝押した図形のid、図形が無ければnull）なら引き直しのドラッグ（REDRAWING_GRADIENT）を
     * #beginGradientDragで開始する。押した時点では選択を変えない（図形を選ぶのは閾値を超えた時点の#startGradientDrag）。閾値以内で離した場合は離した後のclickで判定する（ハンドルの上のclickは選択を変えない）。
     * (5a'')IDLE状態かつ下絵のモード中は、注入された下絵の描く内容と押下点をUnderlayDragRules.hitTestUnderlayへ渡し（角→本体→外。当たり分類・isPickingShapeは見ない＝図形は選ばない）、
     * 当たれば#beginUnderlayDragで下絵のドラッグ（DRAGGING_UNDERLAY）を開始し、外れ（下絵が無い・非表示・外）なら何もしない。
     * (5b)頂点の選択・塗りつぶしツール・グラデーション・下絵のモードと選択モード以外（図形作成モード等）なら何もしない（塗りつぶしツールは(5a)で押下を扱い済み）。
     * (5c)IDLE状態かつ選択モード中で、注入された補助のisPickingShape()が真（クリックした図形を外へ渡す待ち受け中）なら、
     * 当たり分類の前に何もせず終了する（左ボタンの押下で何も始めない。(2)(4)のパンは先に判定済みのため働く）。
     * (6)IDLE状態かつ選択モード中のみ、押下点（ワールド座標）を#classifyPointで当たり分類し、何を始めるかの分岐はPressActionRules.resolvePressActionが決める。
     * 外枠のハンドル（#findScaleHandle）に当たっていればその名前をresolvePressActionの第3引数へ渡し（図形の本体より優先。scaleSelectionなら#beginScaleSelectionで拡大縮小を開始する）、
     * 外枠のハンドルに当たっていなければ#findRotationZoneで回転の範囲（外枠の角の外側）を調べ、その角の名前をresolvePressActionの第4引数へ渡す
     * （rotateSelectionなら#beginRotateSelectionで回転を開始する。図形の本体より優先。Alt・Ctrlは見ない＝複製を立てない）。
     * 結果を今の非公開メソッドへ振り分ける（左ドラッグは#beginLeftDragで開始し、閾値以内で離した場合は離した後のclickで判定する。
     * MOVING_SELECTIONは#beginMoveSelection経由で開始し、開始できたときに押した時点のevent.altKeyを記憶する
     * （Alt+ドラッグの複製の判定。Altを見るのは押した時点だけで、頂点のハンドル・範囲選択・拡大縮小・回転では記憶しない））。
     * 分岐の表（外枠のハンドル・回転の範囲・選択集合内の本体・選択集合外の本体・空白）はPressActionRules.resolvePressActionのJSDocを参照。
     * スペース押下中・中ボタン・キャンバス移動モードは(2)(4)のパン判定が先に成立するため、範囲選択は起きない。
     * 手順の最初（(2)のパン・左ボタン以外の判定の後、ほかの枝の前）に、そのイベントの`Ctrl`で今働くツールを#beginPressが決め、(3)以降の「選択モード」「頂点の選択のモード」などはすべて今働くツール（#effectiveMode）で読む（元のツールが選択で`Ctrl`を押して押したときは、頂点の選択の押下になる）。
     * この分岐の表は、選択モードでは修飾キーで変えない（足す・外すのShiftは閾値以内で離した後のclickと範囲選択の確定でのみ見る）。頂点の選択のモードでは、Shiftは頂点が選ばれていないときの押下の判定にだけ使う。
     * @param {MouseEvent} event
     */
    handleMouseDown(event) {
        if (!this.#drag.isActive()) {
            this.#pointerModifiers = readPointerModifiers(event);
        }
        this.#drag.clearSuppressedClick();
        this.#vertexPresses.push({ vertex: null });
        if (this.#vertexPresses.length > 2) {
            this.#vertexPresses.shift();
        }
        this.#setInsertionMarker(null);

        if (event.button === 1) {
            event.preventDefault();
            if (!this.#drag.isActive()) {
                this.#beginPan(event);
            }
            return;
        }

        if (this.#drag.isActive()) {
            return;
        }

        if (event.button === 0 && isPanPress({ button: event.button, isSpacePressed: this.#isSpacePressed, mode: this.#effectiveMode })) {
            // パンの押下は今働くツールを決めない。前の押下の控えが残ると、続くclickで古いツールへ合わせ直してしまうため捨てる
            this.#pressMode = null;
            this.#beginPan(event);
            return;
        }

        if (event.button !== 0) {
            return;
        }

        this.#beginPress(this.#pointerModifiers.ctrl);

        if (this.#effectiveMode === OperationMode.CREATE && this.#snapAssist.acceptsDrawnLinePress(this.currentShapeType) && (this.state === InputState.IDLE || this.#isDrawingLine())) {
            const penPoint = this.getWorldCoordinate(event);
            const penAction = this.#queryPenPress(event.altKey, penPoint);
            if (penAction.type === 'convertAnchor') {
                this.#beginAnchorConvert(event, penPoint, penAction.target, penAction.selects);
            } else {
                this.#beginPenPress(event);
            }
            return;
        }

        if (this.#effectiveMode === OperationMode.CREATE && this.state === InputState.IDLE && this.#snapAssist.isFreehandTool(this.currentShapeType)) {
            this.#beginFreehand(event);
            return;
        }

        if (this.state !== InputState.IDLE) {
            return;
        }

        if (this.#effectiveMode === OperationMode.FILL) {
            this.#beginFillPress(event);
            return;
        }

        if (this.#effectiveMode === OperationMode.UNDERLAY) {
            const point = this.getWorldCoordinate(event);
            const view = this.#inputAssist.getUnderlayView();
            const target = hitTestUnderlay(view, point, this.viewTransform.getScale());
            if (target === null) {
                return;
            }
            this.#beginUnderlayDrag(event, point, target, view);
            return;
        }

        if (this.#effectiveMode === OperationMode.GRADIENT) {
            const point = this.getWorldCoordinate(event);
            const handles = this.#inputAssist.getGradientHandles();
            this.#beginGradientDrag(event, point, this.#queryGradientPress(point, handles, this.#classifyPoint(point).bodyId), handles);
            return;
        }

        if (this.#effectiveMode === OperationMode.VERTEX) {
            const point = this.getWorldCoordinate(event);
            const hit = this.#classifyPoint(point);
            const vertexAction = this.#queryVertexPress(point, hit, this.#findBezierHandle(point), Boolean(event.shiftKey), Boolean(event.altKey));
            if (vertexAction === null) {
                return;
            }
            if (vertexAction.type === 'dragBezierHandle') {
                this.#beginBezierHandleDrag(event, point, vertexAction.target);
            } else if (vertexAction.type === 'convertAnchor') {
                this.#beginAnchorConvert(event, point, vertexAction.target, vertexAction.selects);
            } else if (vertexAction.type === 'dragSelectedVertices') {
                if (this.#beginLeftDrag(event, InputState.DRAGGING_HANDLE, point, vertexAction.target)) {
                    this.#recordVertexPress(vertexAction.target);
                }
            } else if (vertexAction.type === 'selectVertexAndDrag') {
                this.model.setSelectedVertices([{ shapeId: vertexAction.target.shapeId, handle: vertexAction.target.handle }]);
                if (this.#beginLeftDrag(event, InputState.DRAGGING_HANDLE, point, vertexAction.target)) {
                    this.#recordVertexPress(vertexAction.target);
                }
            } else if (vertexAction.type === 'insertVertex') {
                this.#beginVertexInsertion(event, point, vertexAction);
            } else if (vertexAction.type === 'marquee') {
                this.#beginLeftDrag(event, InputState.MARQUEE_SELECTING, point);
            }
            return;
        }

        if (this.#effectiveMode !== OperationMode.SELECT) {
            return;
        }

        if (this.#inputAssist.isPickingShape()) {
            return;
        }

        const point = this.getWorldCoordinate(event);
        const hit = this.#classifyPoint(point);

        const scaleHit = this.#findScaleHandle(point);
        const rotationHit = scaleHit ? null : this.#findRotationZone(point);
        const action = this.#querySelectPress(hit, scaleHit ? scaleHit.handle : null, rotationHit ? rotationHit.corner : null);
        if (action === null) {
            return;
        }

        if (action.type === 'scaleSelection') {
            this.#beginScaleSelection(event, point, scaleHit);
        } else if (action.type === 'rotateSelection') {
            this.#beginRotateSelection(event, point, rotationHit);
        } else if (action.type === 'moveSelection') {
            this.#beginMoveSelection(event, point);
        } else if (action.type === 'marquee') {
            this.#beginLeftDrag(event, InputState.MARQUEE_SELECTING, point);
        }
    }

    /**
     * clickイベントのハンドラ。
     * 抑止の判定の直後に#resumePressMode()を呼び、間に描画フレームが挟まって今働くツールが戻っていても、押したときのツールに合わせ直してから処理する
     * （以下の「選択モード」「頂点の選択のモード」「塗りつぶしツールのモード」「グラデーションのモード」「図形作成モード」は今働くツール（#effectiveMode）で読む。選択・頂点の選択以外では元のツールと同じ値）。
     * ペンの押したまま引く操作（handleMouseDownの(5-1)）で閾値を超えて動かして離した後のclickは、DragTrackerのclick抑止（'whenMoved'）で1回だけ無視する（上の冒頭）。動かさずに離した（閾値以内）ときは抑止せず、次の道筋になる（クリック＝角の点）。
     * DRAWING状態で線を引いている途中（ペン・曲線のツール。補助のisDrawingLine()が真）は、補助のclickDrawnLine(#drawStartSnap, #drawEndSnap, 図形種別, #drawStartHandle)へ委ねる
     * （閉じる・開いたまま終える・つながる・点を打つの判定と反映・記録は補助側）。戻り値が偽（終えた）ならIDLE状態へ戻して#resetSnapState()、
     * 真（点を打って引き続ける）なら#drawEndSnapをnull・表示を消し（次のmousemoveで照会し直す）、#hasLeftLastPointをfalseにする（打った直後は「終える」の場面を出さない。クリックの処理はこの控えを見ない）。
     * 打つ点の位置はクリック位置で取り直さず、直前のmousemoveで決めた付いてくる線の先（吸い付けばその座標、吸い付かなければ#resolveDrawnLineEndの位置）。次の段落以降はペン・曲線のツール以外のDRAWING状態の説明。
     * DRAWING状態（ペン・曲線のツール以外）では、まず注入された吸い付きの補助のcommitDrawnLine(#drawStartSnap, #drawEndSnap)を呼ぶ
     * （描き終えの端点は、クリック位置で取り直さず直前のmousemoveで照会した#drawEndSnapを使う。吸い付いた状態で止めてからCtrlを押してクリックしても、
     * Ctrlを見るのはmousemoveなので保持した結果で結合になる）。
     * trueなら補助が反映済み（記録も補助側）。falseのときだけ、作成中の図形を確定登録する。
     * 確定登録は、記録先のbeginEdit() → 作成途中の図形（model.getDraftShape()）を控える → commitDraft({ atInsertTarget: true })（行の上ならその行のすぐ上・フォルダの中ならその一番上か一番下へ入り、描き込む先が無ければいちばん外側の末尾。
     * idはこの呼び出しで控えた図形に付く） → 控えた図形があれば注入された補助のapplyNewShapeFillGradient(その図形のid)（今の塗りのグラデーションの置き方は補助の側。開いた編集操作の中で呼ぶので取り消しは1件のまま） → commitEdit()の順に呼び、図形の作成を1件の編集操作として伝える
     * （作成の開始・作成途中の破棄は伝えない）。その後IDLE状態へ遷移し、#resetSnapState()で吸い付きの状態と表示を消す。
     * IDLE状態かつ図形作成モード中の描き始めは、丸めていないクリック位置で吸い付きを照会し（ホバー状態は参照しない）、
     * 結果を#drawStartSnapに保持・表示し、吸い付いていれば端点の座標をそのまま、吸い付かなかったときだけクリック位置を
     * スナップの刻みで丸めた位置（roundPointToUnit。スナップOFFでは丸めずクリック位置）でstartDraftする。
     * 丸めは描き始め・描いている途中の終点（mousemove）・線のツールの打つ点のそれぞれに当たり、図形種別の分岐は持たない。吸い付かず、スナップが有効でCtrlを押さないとき、
     * 直線は両端・矩形は4隅・円と弧は中心と半径・曲線のパスは打った点のそれぞれが単位の倍数になる。
     * Ctrl（hasCtrlModifier）を見るのはこのclickイベント。Ctrlの間は吸い付きを照会せず（照会結果がnullのときと同じ経路）、丸めもしない。
     * IDLE状態かつ選択モード中では、クリック位置を#classifyPointで当たり分類し（ホバー状態は参照しない）、
     * 当たり分類の直後・外枠のハンドルの判定より前に、注入された補助のisPickingShape()が真（クリックした図形を外へ渡す待ち受け中）なら、
     * 当たった本体のid（hit.bodyId）があればpickShape(bodyId)を呼び、いずれにしても終了する（選択は変えない。Ctrlも見ない。
     * 空白では何もしない）。待ち受けでなければ、
     * 外枠のハンドル（#findScaleHandle）の上なら何もしない（押して閾値以内で離しただけ・Shift+クリックで選択を変えない）。
     * それ以外は、選択集合・当たった本体のid・
     * Shiftの有無（event.shiftKey。見るのはclickイベント＝確定の時点）をSelectionRulesのresolveUserClickSelectionへ渡し、結果を#applySelectionChangeで反映する。
     * Shiftなし：図形の本体上ならその図形のみの単一選択（setSelectionByUser([bodyId])）、空白なら選択の有無によらず全解除（setSelectionByUser([])。描き込む先も無しになる）。
     * Shiftあり：本体上なら選択集合へ1つ追加、選択中の図形なら外す（ほかの選択は残る）。空白では何もしない（解除しない）。
     * 押下時の分岐（handleMouseDown）はShiftで変えないため、選択中の図形をShiftで押して閾値以内で離すと、このclickで「選択中なら外す」になる
     * （閾値を超えて動かした場合は移動し、直後のclickは抑止される）。
     * IDLE状態の頂点の選択のモード中では、クリック位置を#classifyPointで当たり分類し（ホバー状態は参照しない）、
     * Shiftの有無（event.shiftKey。見るのはこのclickイベント＝確定の時点）を読む。判定の順は次のとおり。
     * 頂点のハンドル上なら、現在の頂点の選択・当たった頂点・ShiftをSelectionRulesのresolveVertexClickSelectionへ渡し、結果を#applyVertexSelectionChangeで反映する
     * （図形の選択は変えない。Shiftなし：その頂点のみの単一選択。Shiftあり：未選択なら頂点の選択へ追加、選択中なら外す）。
     * ハンドル上でなくShiftありなら、resolveUserClickSelection(選択集合, bodyId, true)の結果を#applySelectionChangeで反映して終わる
     * （本体上なら図形の選択へ追加・解除、空白なら規則がnullを返し何もしない。頂点の選択は空にしない）。
     * ハンドル上でなくShiftなしなら、clearSelectedVertices()の後にresolveUserClickSelection(選択集合, bodyId, false)の結果を#applySelectionChangeで反映する
     * （本体上ならその図形のみの単一選択、空白なら選択の有無によらず全解除）。
     * 図形の選択から外れた図形の頂点は、VectorModelが頂点の選択から落とす。通知は頂点の選択の変更と図形の選択の変更で別々に起こり得る（最大2回で、
     * 再描画も2回になるが見た目・結果に違いは無い。Shiftありの本体のクリックは頂点の選択を空にしないため1回）。2回になるのは頂点の選択と図形の選択をVectorModelの別々のメソッドで変えるためで、
     * 1回にまとめるにはVectorModelへ専用のメソッドが要る。
     * 押下の判定表（PressActionRules）は、選ばれている頂点についてはShiftで変えないため、選ばれている頂点をShiftで押して閾値以内で離すと、このclickで選択から外れる。
     * これは意図したふるまいで、ガード処理（押下でShiftを見て分岐を変える・clickを抑止する等）は置かない（閾値を超えて動かした場合は移動し、直後のclickはconsumeSuppressedClick()で抑止されるため選択は変わらない）。
     * IDLE状態かつ図形作成モード中では、補助のfindDrawStartSnapで描き始めの吸い付き（結合する吸い付き・吸い付くだけ）を照会して#drawStartSnapに保持・表示し
     * （Ctrlの間は照会しない）、Modelへ新規図形作成の開始を指示してDRAWING状態へ遷移する（吸い付けばその座標、吸い付かなければスナップで丸めた位置から始める）。
     * 作成する図形のtypeには、現在記憶している図形種別（currentShapeType）をそのまま使用し、
     * 作成開始位置はクリック位置のワールド座標とする。
     * IDLE状態かつ塗りつぶしツールのモード中では、クリック位置の#findFillToolHit（PointHitRules.findFillToolHit。選択集合を優先しない）がnullなら何もしない（ロックされた図形・一番下が変えられない複合パス・空白）。
     * そうでなければ、event.shiftKey・event.altKeyをFillToolRules.resolveFillClickActionへ渡して得た種類（paintFill・paintStroke・pickFill・pickStroke）に応じて、注入された補助の同名の項目へ当たりのtargetIdを渡すだけ
     * （塗り・拾いの内容と履歴の記録は補助の側。選択は変えない。Ctrlは見ない）。
     * IDLE状態かつグラデーションのモード中では、クリック位置を#classifyPointで当たり分類し、グラデーションのハンドル（#findGradientHandle）の上なら何もしない
     * （押して閾値以内で離しただけ・Shift+クリックで選択を変えない）。それ以外は選択モードと同じく、選択集合・当たった本体のid・Shiftの有無を
     * resolveUserClickSelectionへ渡して#applySelectionChangeで反映する（スポイトの待ち受け中かは見ない。待ち受けは選択モードへ切り替えてから始まる）。
     * ただし図形種別がフリーハンド（補助のisFreehandTool(currentShapeType)が真）のときは描き始めない（防御。押下の'always'のclick抑止で通常は来ない。#beginDrawingを呼ばない）。
     * 選択モード・頂点の選択のモード・塗りつぶしツールのモード・グラデーションのモード・図形作成モード以外のモード（キャンバス移動モード・下絵のモード）では、IDLE状態のクリックを無視する。
     * 左ボタンのパン（スペース＋左ドラッグ・キャンバス移動モード）終了直後、閾値を超えて動かした左ドラッグの
     * 終了直後、およびEscで中断した拡大縮小・回転・グラデーションのドラッグの後（閾値以内でも。cancelDraftOrClearSelectionの(1)）のclickは、
     * DragTrackerのclick抑止フラグをconsumeSuppressedClick()で消費したうえで1回だけ無視する
     * （作成開始・確定・選択・選択解除を起こさない）。それ以外で左ドラッグを閾値以内で離した場合のclickは抑止せず、上記の通常処理を行う
     * （外枠のハンドル上で離した場合は選択集合を維持し、選択集合内の図形の本体上で離した場合はその図形のみの単一選択になる）。
     * 回転の範囲（外枠の角の外側）で押して閾値以内で離した場合も同じで、回転は始まらず、#isEditOpenが偽のため確定の処理も走らない。
     * 選択集合そのものを見る箇所（押下の判定のisSelected・クリックの次の選択・範囲選択の今の選択・カーソルの形）と、id引きのgetShapes()
     * （頂点のドラッグの始まり・追従・回転の終わり）は、変えられる図形に絞らない（理由はクラスのJSDocのShift+クリックの段落）。
     * @param {MouseEvent} event
     */
    handleClick(event) {
        this.#lastClickSuppressed = this.#drag.consumeSuppressedClick();
        if (this.#lastClickSuppressed) {
            return;
        }

        this.#resumePressMode();

        if (this.state === InputState.DRAWING) {
            if (this.#snapAssist.isDrawingLine()) {
                if (this.#snapAssist.clickDrawnLine(this.#drawStartSnap, this.#drawEndSnap, this.currentShapeType, this.#drawStartHandle)) {
                    this.#drawEndSnap = null;
                    this.#showSnap(null);
                    this.#hasLeftLastPoint = false;
                } else {
                    this.state = InputState.IDLE;
                    this.#resetSnapState();
                }
                return;
            }
            if (!this.#snapAssist.commitDrawnLine(this.#drawStartSnap, this.#drawEndSnap, this.currentShapeType)) {
                this.#editRecorder.beginEdit();
                const draftShape = this.model.getDraftShape();
                this.model.commitDraft({ atInsertTarget: true });
                if (draftShape) {
                    this.#inputAssist.applyNewShapeFillGradient(draftShape.id);
                }
                this.#editRecorder.commitEdit();
            }
            this.state = InputState.IDLE;
            this.#resetSnapState();
            return;
        }

        if (this.state !== InputState.IDLE) {
            return;
        }

        const { x, y } = this.getWorldCoordinate(event);

        if (this.#effectiveMode === OperationMode.FILL) {
            const fillHit = this.#findFillToolHit({ x, y });
            if (fillHit === null) {
                return;
            }
            const fillAction = resolveFillClickAction(event.shiftKey, event.altKey);
            if (fillAction.type === 'paintFill') {
                this.#inputAssist.paintFill(fillHit.targetId);
            } else if (fillAction.type === 'paintStroke') {
                this.#inputAssist.paintStroke(fillHit.targetId);
            } else if (fillAction.type === 'pickFill') {
                this.#inputAssist.pickFill(fillHit.targetId);
            } else if (fillAction.type === 'pickStroke') {
                this.#inputAssist.pickStroke(fillHit.targetId);
            }
            return;
        }

        if (this.#effectiveMode === OperationMode.SELECT) {
            const hit = this.#classifyPoint({ x, y });
            if (this.#inputAssist.isPickingShape()) {
                if (hit.bodyId) {
                    this.#inputAssist.pickShape(hit.bodyId);
                }
                return;
            }
            if (this.#findScaleHandle({ x, y }) !== null) {
                return;
            }
            this.#applySelectionChange(
                resolveUserClickSelection(this.model.getSelectedIds(), hit.bodyId, Boolean(event.shiftKey)),
                Boolean(event.shiftKey),
            );
            return;
        }

        if (this.#effectiveMode === OperationMode.GRADIENT) {
            const hit = this.#classifyPoint({ x, y });
            if (this.#findGradientHandle({ x, y }) !== null) {
                return;
            }
            this.#applySelectionChange(
                resolveUserClickSelection(this.model.getSelectedIds(), hit.bodyId, Boolean(event.shiftKey)),
                Boolean(event.shiftKey),
            );
            return;
        }

        if (this.#effectiveMode === OperationMode.VERTEX) {
            const hit = this.#classifyPoint({ x, y });
            const additive = Boolean(event.shiftKey);
            if (hit.handle) {
                this.#applyVertexSelectionChange(
                    resolveVertexClickSelection(
                        this.model.getSelectedVertices(),
                        { shapeId: hit.handle.shapeId, handle: hit.handle.handle },
                        additive,
                    ),
                );
                return;
            }
            if (additive) {
                this.#applySelectionChange(resolveUserClickSelection(this.model.getSelectedIds(), hit.bodyId, true), true);
                return;
            }
            this.model.clearSelectedVertices();
            this.#applySelectionChange(resolveUserClickSelection(this.model.getSelectedIds(), hit.bodyId, false), false);
            return;
        }

        if (this.#effectiveMode === OperationMode.CREATE) {
            if (this.#snapAssist.isFreehandTool(this.currentShapeType)) {
                return;
            }
            this.#beginDrawing({ x, y }, hasCtrlModifier(event));
        }
    }

    /**
     * 図形作成の描き始め（handleClickのIDLE・図形作成モードの描き始めと、ペンの押したまま引く操作の#onPenPressStartが共有する）。
     * 丸めていない位置で補助のfindDrawStartSnapにより吸い付きを照会して#drawStartSnapに保持・表示し（`suppressed`＝Ctrlの間は照会しない）、
     * 吸い付けばその座標、吸い付かなければroundPointToUnitで丸めた位置（Ctrlの間・スナップOFFでは丸めない）からmodel.startDraftし、DRAWING状態へ遷移する。
     * #drawStartHandle（始点の外側のヒゲの控え）はnullに戻し、#hasLeftLastPointもfalseにする（描き始めた直後は「終える」の場面を出さない）。
     * 先頭で、選択（図形の選択か選んでいるフォルダ）があれば前の選択を外してから描き始める（clearSelection。描き込む先は残る。描いている途中・終える時点の選択集合を空に保つため。
     * ペン・曲線ツール・フリーハンドで描いたパスを選んだまま描き始めると、そのパスの選択は外れ、描いている線の点の表示に替わる。
     * フリーハンドの押下は本メソッドを通らず、#beginFreehandが同じく選択を外す）。
     * @param {{x: number, y: number}} point 押した位置（ワールド座標。丸めていない）
     * @param {boolean} suppressed 押した時点のCtrlの有無（真なら吸い付きの照会・丸めを省く）
     */
    #beginDrawing(point, suppressed) {
        if (this.#hasSelection()) {
            this.model.clearSelection();
        }
        const snap = suppressed ? null : this.#snapAssist.findDrawStartSnap(this.currentShapeType, point);
        this.#drawStartSnap = snap;
        this.#drawStartHandle = null;
        this.#hasLeftLastPoint = false;
        this.#showSnap(snap);
        const start = snap ? snap : roundPointToUnit(point, resolveUnitSnapStep(this.#inputAssist.getUnitSnapStep(), suppressed));
        this.model.startDraft(start.x, start.y, this.currentShapeType);
        this.state = InputState.DRAWING;
    }

    /**
     * ペンの押したまま引く操作の押下。DragTrackerのセッション（threshold: DRAG_START_THRESHOLD・suppressClick: 'whenMoved'）を始め、
     * 押した所のワールド座標・Ctrl・待機からの押下か（starting）を#penPressへ控える。状態は変えない（新しい入力の状態は足さない。作成途中の線は閾値を超えた#onPenPressStartで作る）。
     * 動かさずに離せば#onPenPressEndは何もせず、続くclickで今のhandleClickの道筋になる。判定・ヒゲの計算は持たない（規則と補助を呼ぶだけ）。
     * @param {MouseEvent} event ドラッグを開始したmousedownイベント
     */
    #beginPenPress(event) {
        const started = this.#drag.begin(
            event,
            {
                onStart: () => this.#onPenPressStart(),
                onMove: (e) => this.#onPenPressMove(e),
                onEnd: (e, moved) => this.#onPenPressEnd(moved),
                onCancel: () => this.#onPenPressCancel(),
            },
            { threshold: DRAG_START_THRESHOLD, suppressClick: 'whenMoved' },
        );
        if (!started) {
            return;
        }
        const starting = this.state === InputState.IDLE;
        const pressPoint = this.getWorldCoordinate(event);
        const ctrl = hasCtrlModifier(event);
        // 押した時点の場面（引いている間の形はこれで保つ）。待機からは今のカーソル位置で押したら始まること（#updateIdlePointerの描き始めの枝と同じ照会）、
        // 線を引いている途中は控え（#drawEndSnap）と付いてくる線の先から決まる（probeは使われない）。#penPressはまだ無いので、heldSceneは入らない。
        const scene = this.#resolveCursorScene(starting
            ? {
                press: {
                    action: this.#queryPenPress(event.altKey, pressPoint),
                    bodyId: null,
                    duplicates: false,
                    converts: false,
                    extendsLine: this.#snapAssist.isExtendingSnap(ctrl ? null : this.#snapAssist.findDrawStartSnap(this.currentShapeType, pressPoint)),
                },
            }
            : null);
        this.#penPress = {
            starting,
            pressPoint,
            ctrl,
            started: false,
            press: null,
            handles: null,
            scene,
        };
    }

    /**
     * ペンの押したまま引く操作が閾値を超えた時点（DragTrackerのonStart）。待機からの押下なら#beginDrawingで描き始める（押した所・押した時点のCtrlで）。
     * 続けて、補助のbeginDrawnLinePress(図形種別, #drawStartSnap, 待機からならnull・そうでなければ#drawEndSnap, 待機からか)の結果を#penPressへ控える。
     */
    #onPenPressStart() {
        const penPress = this.#penPress;
        if (penPress === null) {
            return;
        }
        penPress.started = true;
        if (penPress.starting) {
            this.#beginDrawing(penPress.pressPoint, penPress.ctrl);
        }
        penPress.press = this.#snapAssist.beginDrawnLinePress(
            this.currentShapeType,
            this.#drawStartSnap,
            penPress.starting ? null : this.#drawEndSnap,
            penPress.starting,
        );
    }

    /**
     * ペンの押したまま引く操作の追従（DragTrackerのonMove）。ヒゲの向き・長さはPenHandleRulesのresolvePenHandlesが求める
     * （constrain＝Shift・breakSmooth＝Alt・step＝resolveUnitSnapStep(刻み, Ctrl)を渡すだけ。Shift・Alt・Ctrlを読むのは追従のたびの本イベント）。
     * 結果を控え、補助のpreviewDrawnLinePress(press, handles)で作成途中の線へ反映する（記録しない）。
     * @param {MouseEvent} event 追従のmousemoveイベント
     */
    #onPenPressMove(event) {
        const penPress = this.#penPress;
        if (penPress === null || penPress.press === null || penPress.press.anchor === null) {
            return;
        }
        const handles = resolvePenHandles({
            anchor: penPress.press.anchor,
            pressPoint: penPress.pressPoint,
            pointer: this.getWorldCoordinate(event),
            constrain: event.shiftKey,
            step: resolveUnitSnapStep(this.#inputAssist.getUnitSnapStep(), hasCtrlModifier(event)),
            breakSmooth: event.altKey,
            previous: penPress.handles,
        });
        penPress.handles = handles;
        this.#snapAssist.previewDrawnLinePress(penPress.press, handles);
    }

    /**
     * ペンの押したまま引く操作の終了（DragTrackerのonEnd）。控え（#penPress）を先に消す（ヒゲの表示を止める）。
     * 動かさずに離した（moved偽）・押下の種類が無い場合は何もしない（続くclickで今のhandleClickの道筋）。
     * 動かして離したときは、補助のfinishDrawnLinePress(press, handles, #drawStartSnap, #drawStartHandle)の結果の
     * startHandleを#drawStartHandleへ入れ、drawingが偽（終えた）ならIDLE状態へ戻して#resetSnapState()、
     * 真（線を引き続ける）なら#drawEndSnapをnull・表示を消し（次のmousemoveで照会し直す）、#hasLeftLastPointをfalseにする（打った直後は「終える」の場面を出さない）。
     * @param {boolean} moved 閾値を超えて動かしたか
     */
    #onPenPressEnd(moved) {
        const penPress = this.#penPress;
        this.#penPress = null;
        if (penPress === null || !moved || penPress.press === null) {
            this.#requestPointerRefresh();
            return;
        }
        const result = this.#snapAssist.finishDrawnLinePress(penPress.press, penPress.handles, this.#drawStartSnap, this.#drawStartHandle);
        if (result.drawing) {
            this.#drawStartHandle = result.startHandle;
            this.#drawEndSnap = null;
            this.#showSnap(null);
            this.#hasLeftLastPoint = false;
        } else {
            this.state = InputState.IDLE;
            this.#resetSnapState();
        }
        this.#requestPointerRefresh();
    }

    /**
     * ペンの押したまま引く操作の中断（DragTrackerのonCancel。window の blur・setMode・abortOngoingOperationの#abortOngoingOperation）。
     * 戻し先（どれも記録しない）：閾値以内（#onPenPressStartの前）は何もしない／待機から引き始めた後は作成途中を捨てて（model.cancelDraft()）IDLE・#resetSnapState()（描き始めの点も残さない）／
     * 線を引いている途中から引き始めた後は、補助のcancelDrawnLinePress(press)で押した時点の線へ戻してDRAWINGのまま、#drawEndSnapをnull・表示を消し、#hasLeftLastPointをfalseにする（#drawStartHandleは押す前の値のまま）。
     * どの場合も控え（#penPress）を消す。setMode・abortOngoingOperationの経路では、続く#abortOngoingOperationの(2)が作成途中を捨てて待機へ戻す。
     */
    #onPenPressCancel() {
        const penPress = this.#penPress;
        this.#penPress = null;
        if (penPress === null || !penPress.started) {
            this.#requestPointerRefresh();
            return;
        }
        if (penPress.starting) {
            this.model.cancelDraft();
            this.state = InputState.IDLE;
            this.#resetSnapState();
            this.#requestPointerRefresh();
            return;
        }
        if (penPress.press !== null) {
            this.#snapAssist.cancelDrawnLinePress(penPress.press);
        }
        this.#drawEndSnap = null;
        this.#showSnap(null);
        this.#hasLeftLastPoint = false;
        this.#requestPointerRefresh();
    }

    /**
     * フリーハンドの押下（図形作成モードのIDLEで補助のisFreehandTool(図形種別)が真のときだけhandleMouseDownが呼ぶ）。
     * DragTrackerのセッション（threshold: DRAG_START_THRESHOLD・suppressClick: 'always'。閾値以内で離しても続くclickで描き始めない）を始め、始められたときだけ、
     * 選択（図形の選択か選んでいるフォルダ）があればclearSelection()で外し（描き込む先は残る。#beginDrawingと同じく、描いている間・描き終える時点の選択集合を空に保つため。
     * #beginDrawingは通らず、フリーハンドの押下がここで同じく選択を外す）、跡を[押した所のワールド座標]で始めて状態をDRAWING_FREEHANDにする。
     * 押した所はカーソルのワールド座標のまま控える（丸めない・吸い付いても跡の先頭は動かさない。端点に合わせるのは確定する補助の側）。roundPointToUnitによる丸め・Shift・Altは使わない。
     * 吸い付き（描き始めの側）：押下のmousedownのCtrl（hasCtrlModifier）が無ければ補助のfindDrawStartSnap(図形種別, 押した所)の結果を#drawStartSnapに控えて表示し、
     * Ctrlがあれば照会せず控えをnull（新しい線として描く）にする。#drawEndSnapはnullにする。
     * @param {MouseEvent} event ドラッグを開始したmousedownイベント
     */
    #beginFreehand(event) {
        const started = this.#drag.begin(
            event,
            {
                onMove: (e) => this.#onFreehandMove(e),
                onEnd: (e, moved) => this.#onFreehandEnd(e, moved),
                onCancel: () => this.#onFreehandCancel(),
            },
            { threshold: DRAG_START_THRESHOLD, suppressClick: 'always' },
        );
        if (!started) {
            return;
        }
        if (this.#hasSelection()) {
            this.model.clearSelection();
        }
        const point = this.getWorldCoordinate(event);
        this.#drawStartSnap = hasCtrlModifier(event) ? null : this.#snapAssist.findDrawStartSnap(this.currentShapeType, point);
        this.#drawEndSnap = null;
        this.#showSnap(this.#drawStartSnap);
        this.#freehandTrace = [point];
        this.state = InputState.DRAWING_FREEHAND;
    }

    /**
     * フリーハンドの追従（DragTrackerのonMove。閾値を超えた後だけ呼ばれる）。カーソルのワールド座標（丸めない）を跡の末尾へ足した後、
     * 吸い付き（引いている間の描き終えの側）：追従のmousemoveのCtrl（hasCtrlModifier）が無ければ補助のfindFreehandSnap(#drawStartSnap, 跡, カーソル位置)の結果を#drawEndSnapに控えて表示し、
     * Ctrlがあれば照会せず控えをnull・表示を消す。その後、注入のnotifyFreehandTraceChangeで跡が変わったことを伝える（引いている間はモデルが変わらないため再描画のきっかけにする）。
     * 最後にカーソルの形を当てる（#updateCursorが#drawStartSnap・#drawEndSnapから、離したら閉じる・つなぐかを場面へ渡す）。
     * @param {MouseEvent} event 追従のmousemoveイベント
     */
    #onFreehandMove(event) {
        if (this.#freehandTrace === null) {
            return;
        }
        const point = this.getWorldCoordinate(event);
        this.#freehandTrace.push(point);
        this.#drawEndSnap = hasCtrlModifier(event) ? null : this.#snapAssist.findFreehandSnap(this.#drawStartSnap, this.#freehandTrace, point);
        this.#showSnap(this.#drawEndSnap);
        this.#inputAssist.notifyFreehandTraceChange();
        this.#updateCursor();
    }

    /**
     * フリーハンドの終了（DragTrackerのonEnd）。控え（#freehandTrace）を先に取り出してnullにし、状態をIDLEへ戻す。
     * 閾値以内で離した（moved偽）ときは跡を捨てるだけで何も作らない・記録しない（選択は押した時点で外れたまま）。
     * 閾値を超えて離した（moved真）ときは、離した所を跡の末尾へ足し、描き終えの吸い付きを、解放のイベントのCtrl（hasCtrlModifier）が無ければ
     * 離した所で補助のfindFreehandSnap(#drawStartSnap, 跡, 離した所)を照会し直した結果、Ctrlがあれば照会せずnullにして（最後のmousemoveの結果は使わない）、
     * 図形種別が今もフリーハンドなら補助のcommitFreehandLine(跡, 図形種別, #drawStartSnap, 描き終えの吸い付き)へ渡す
     * （当てはめ・閉じるかの判定・つなぐ向き・確定・記録・選択は補助の側。結果が作れなければ何も起きない）。
     * どの場合も、最後に#resetSnapState()で吸い付きの控えと表示を消し、跡を消す再描画のためnotifyFreehandTraceChangeを呼び（moved真のときだけ）、カーソルの形の判定し直しを要求する（#requestPointerRefresh）。
     * @param {MouseEvent} event 解放とみなしたイベント
     * @param {boolean} moved 閾値を超えて動かしたか
     */
    #onFreehandEnd(event, moved) {
        const trace = this.#freehandTrace;
        this.#freehandTrace = null;
        this.state = InputState.IDLE;
        if (trace !== null && moved) {
            const point = this.getWorldCoordinate(event);
            trace.push(point);
            if (this.#snapAssist.isFreehandTool(this.currentShapeType)) {
                const endSnap = hasCtrlModifier(event) ? null : this.#snapAssist.findFreehandSnap(this.#drawStartSnap, trace, point);
                this.#snapAssist.commitFreehandLine(trace, this.currentShapeType, this.#drawStartSnap, endSnap);
            }
            this.#resetSnapState();
            this.#inputAssist.notifyFreehandTraceChange();
        } else {
            this.#resetSnapState();
        }
        this.#requestPointerRefresh();
    }

    /**
     * フリーハンドの中断（DragTrackerのonCancel。Escのcancel・window の blur・setMode・abortOngoingOperationの#abortOngoingOperation）。
     * 跡を捨てて（#freehandTraceをnull）状態をIDLEへ戻し、#resetSnapState()で吸い付きの控えと表示を消し、何も作らない・記録しない。跡を消す再描画のためnotifyFreehandTraceChangeを呼び、カーソルの形の判定し直しを要求する（#requestPointerRefresh）。
     */
    #onFreehandCancel() {
        this.#freehandTrace = null;
        this.state = InputState.IDLE;
        this.#resetSnapState();
        this.#inputAssist.notifyFreehandTraceChange();
        this.#requestPointerRefresh();
    }

    /**
     * 押したまま引いている間に出すヒゲの一覧（main.jsのrenderCurrentStateがbezierHandlesへ続けて渡す）。
     * ペンの押したまま引く操作の間で、押下の種類のwithHandlesが真（最後の点の上で押して引く＝終える操作では偽。当たらないヒゲを見せない）のときだけ、
     * PenHandleRulesのpenHandleViewOf(anchor, 直前のヒゲ)の結果を返す。それ以外は空配列（判定はせず、補助の結果のwithHandlesを読むだけ）。
     * @returns {Array<{anchor: {x: number, y: number}, tip: {x: number, y: number}}>} 描くヒゲ（出る側・入る側の順。先が点と同じ座標のものは出さない）
     */
    getDrawnLineHandleView() {
        const penPress = this.#penPress;
        if (penPress === null || penPress.press === null || !penPress.press.withHandles || penPress.press.anchor === null || penPress.handles === null) {
            return [];
        }
        return penHandleViewOf(penPress.press.anchor, penPress.handles);
    }

    /**
     * 線を引いている途中に出す点の一覧（main.jsのrenderCurrentStateがdraftVertexHandlesへ渡す。読み取り専用の照会で、呼び出し元はそこだけ）。
     * 線を引いている途中（#isDrawingLine）でなければ空配列。そうなら補助のgetDrawnLineAnchorSource(#drawStartSnap)の結果
     * （描き足す元の線のid・打った点のハンドル名）を、VertexHandleRules.collectDrawnLineHandles(model.getEditableShapes(), model.getDraftShape(), …)へ渡した結果を返す。
     * 打った点の並び・描き足しかは判定しない（補助と規則へ渡すだけ）。モデル・状態は変えない。
     * @returns {Array<{shapeId: (string|null), handles: Array<{x: number, y: number, selected: boolean}>}>} 描く点の一覧（selectedはすべて偽）
     */
    getDrawnLineAnchorView() {
        if (!this.#isDrawingLine()) {
            return [];
        }
        const source = this.#snapAssist.getDrawnLineAnchorSource(this.#drawStartSnap);
        return collectDrawnLineHandles(this.model.getEditableShapes(), this.model.getDraftShape(), source.sourceShapeId, source.placedHandleNames);
    }

    /**
     * キャンバスのdblclickイベントのハンドラ。頂点の選択のモードで点をダブルクリックしたとき、その点の角⇔なめらかを切り替える入口。
     * 先頭で#resumePressMode()を呼び、押したときのツールに合わせ直してから判定する。
     * クリックと同じ当たり分類（#classifyPoint・同じ許容幅）の結果を、今働くツール（#effectiveMode）・入力状態・ドラッグ中か・直前のclickが抑止されたか（#lastClickSuppressed）・押下の控え（#vertexPresses）と共に
     * VertexEditRules.resolveDoubleClickToggleTargetへ渡し、点が返ったときだけ補助のtoggleAnchorAt(図形id, ハンドル名)を呼ぶ。
     * 切り替わるのは、2回とも引かずに点のドラッグを始めた押下（dragSelectedVertices・selectVertexAndDrag）で同じ点を押したときだけ。
     * 区間のダブルクリックは1回目の押下で点が入り（控えのvertexはnull）、2回目はその点の押下になるので切り替わらない。どちらかの押下で閾値を超えて引いたとき、
     * Shift＋選んでいない点・Altの押下（点のドラッグにならない）のときも切り替わらない。修飾キーはここでは見ない。
     * 計算・判定・履歴の記録は持たない（切り替えられるか・切り替えた形・取り消し1件の記録は補助の実体の側）。切り替えた後に#updateCursorは呼ばない（カーソルの形は点の上のままで変わらない）。
     * InputTrackerの単体テストは無く、dblclickの購読・本メソッド・deleteSelectionOrVertices・canDeleteSelectionOrVerticesはnode --testで確かめられない
     * （規則はtest/vector/core/VertexEditRules.test.js、編集の手順はtest/vector/edit/PathVertexEditor*.test.js）。ブラウザのダブルクリックの判定（間隔・位置）と
     * メニューの「削除」の押せない見た目はテストプレイで確かめる範囲。
     * 1回目と2回目で今働くツールが違えば、今働くツールが選択の押下は`vertex`がnullなので切り替わらない（VertexEditRulesの判定は変えない）。
     * @param {MouseEvent} event
     */
    handleDoubleClick(event) {
        this.#resumePressMode();
        const point = this.getWorldCoordinate(event);
        const target = resolveDoubleClickToggleTarget({
            mode: this.#effectiveMode,
            state: this.state,
            isDragging: this.#drag.isActive(),
            clickSuppressed: this.#lastClickSuppressed,
            hit: this.#classifyPoint(point),
            presses: this.#vertexPresses,
        });
        if (target === null) {
            return;
        }
        this.#inputAssist.toggleAnchorAt(target.shapeId, target.handle);
    }

    /**
     * 押下の控えの最後の1件（handleMouseDownが今足したもの）のvertexを、引かずに点のドラッグを始めた点（{shapeId, handle}の写し）にする。
     * @param {{shapeId: string, handle: string}} target 押した点
     */
    #recordVertexPress(target) {
        this.#vertexPresses[this.#vertexPresses.length - 1].vertex = { shapeId: target.shapeId, handle: target.handle };
    }

    /**
     * 押下の控えの最後の1件のvertexをnullに戻す（閾値を超えて引いた・中断した点のドラッグは、ダブルクリックの切り替えの材料にしない）。
     */
    #clearLastVertexPress() {
        if (this.#vertexPresses.length > 0) {
            this.#vertexPresses[this.#vertexPresses.length - 1].vertex = null;
        }
    }

    /**
     * keydownイベントのハンドラ。documentへ購読する（<canvas>要素はデフォルトでフォーカスを
     * 持てずキーボードイベントを受け取れないため）。
     * keydownはSpace（スペースパン）のみを解釈し、操作モードによらず#handleSpaceKeyDownへ委譲する。
     * それ以外のキー（Delete/Backspaceを含む）はKeyboardShortcutsが担当し、同一キーを二重に解釈しない。
     * @param {KeyboardEvent} event
     */
    handleKeyDown(event) {
        // 今のモードでないとき（キャラクターエディタの間）は何もしない。keyup・blur・mouseupは止めない（isEditorActiveの説明）
        if (!this.#inputAssist.isEditorActive()) {
            return;
        }
        if (event.code !== 'Space') {
            return;
        }
        this.#handleSpaceKeyDown(event);
    }

    /**
     * keyupイベントのハンドラ。documentへ購読する。
     * Spaceキーの解放時のみ、スペース押下状態を解除してカーソルの形の判定し直しを要求する（#requestPointerRefresh）。
     * テキスト入力中（isTextInputElement）でもSpaceを部品に譲る要素（isSpaceYieldedElement。
     * checkbox・colorのinputとON/OFFのボタン）でもなければ
     * preventDefault()する（フォーカス中のボタンのスペース解放による誤クリックの抑止。部品の操作は妨げない）。
     * 欄にフォーカスがあっても押下状態の解除・判定し直しの要求は常に行う（残留防止）。
     * 解放時点でパンのドラッグ中だった場合、そのドラッグはマウスボタンを離すまで継続する
     * （ドラッグ途中で選択・作成の挙動に切り替わる不整合を避けるため）。
     * @param {KeyboardEvent} event
     */
    handleKeyUp(event) {
        if (event.code !== 'Space') {
            return;
        }

        if (!isTextInputElement(document.activeElement) && !isSpaceYieldedElement(document.activeElement)) {
            event.preventDefault();
        }

        this.#isSpacePressed = false;
        this.#requestPointerRefresh();
    }

    /**
     * wheelイベントのハンドラ。キャンバスへ{ passive: false }で購読する。
     * ページスクロール・Ctrl+ホイールのブラウザズームをpreventDefault()で抑止したうえで、
     * カーソル位置を中心にズームする（ViewTransform.zoomAt()へ委譲。倍率のクランプ・再描画通知も同クラスが担う）。
     * 操作モード・入力状態によらず常に有効（DRAWING・左ドラッグ中も、カーソル下のワールド点は不変）。
     * ズーム方向はdeltaYの符号のみで決め（負：拡大、正：縮小）、大きさは用いない。deltaYが0（横スクロールのみ）なら何もしない。
     * ズーム中心はスクリーン座標（getScreenCoordinate由来）。ズーム後のホバー・カーソルの形は、viewTransform.onChangeがmain.jsの判定し直しの予約を呼び、次の描画フレームのrefreshPointerで決まる。
     * ズームでは、描いている途中・図形作成モードのIDLEの吸い付きを照会し直さず表示も消さないため、ズームの後も表示が残る（作成途中の終点・保持した端点も更新されない）。
     * 端点のハンドルを閾値を超えてドラッグしている最中だけは#applyLeftDragUpdateで照会し直し、吸い付く距離を表示倍率で換算し直すため、吸い付きが外れて表示が消えることがある。
     * 左ドラッグ中（閾値超過後）は、ズーム直後にホイールイベントの座標で#applyLeftDragUpdateを呼び、
     * ドラッグ対象をズーム後のカーソル位置へ追従し直す（パン中・閾値以前は何もしない。本体ドラッグではホイールイベントの
     * shiftKeyで移動方向を限定する。本体ドラッグ・頂点のハンドルのドラッグのどちらでも、ctrlKey・metaKey（Ctrl）が
     * 押されていれば丸めを省き、端点のハンドルのドラッグでは端点への吸い付きの照会も省く。持ち替えに使ったCtrlを押し続けている間を除く＝ModeSwapRules.isSnapSuppressed。
     * wheelは#isSwapCtrlHeldを更新しない）。範囲選択中は、押下点のワールド位置を
     * 固定したまま選択矩形をズーム後のカーソル位置まで伸ばし直す。拡大縮小のドラッグ中は、ホイールイベントのshiftKey・altKey・Ctrlで
     * 倍率を求め直して追従し直す。回転のドラッグ中は、ホイールイベントのshiftKey（15度刻み）で角度を求め直して追従し直す
     * （回転ではaltKey・Ctrlは使わない）。
     * 下絵のドラッグ中は、ホイールイベントのshiftKey・altKeyで変化を求め直して追従し直す。
     * @param {WheelEvent} event
     */
    handleWheel(event) {
        event.preventDefault();

        const factor = resolveWheelZoomFactor(event.deltaY);
        if (factor === null) {
            return;
        }

        const { x, y } = this.getScreenCoordinate(event);
        this.viewTransform.zoomAt(x, y, factor);

        if (this.#drag.hasMoved() && this.#isLeftDragState()) {
            this.#followLeftDrag(event);
        }
    }

    /**
     * windowのblurイベントのハンドラ（タブ切替・ウィンドウ非アクティブ化）。
     * keyupを取りこぼしても状態が残らないよう、スペース押下状態を解除してカーソルの形の判定し直しを要求する（#requestPointerRefresh）。
     * 左ボタンを押している間の控え（#pressMode）も終える（#releasePress。今働くツールは次の描画フレームの判定し直しで元のツールへ戻る。ModifierKeyTrackerもblurで偽に戻る）。
     * ドラッグ（パン・左ドラッグ）の中断（とclick抑止フラグの解除）はDragTracker自身のblur購読が担うため、ここでは扱わない。
     */
    #handleWindowBlur() {
        this.#isSpacePressed = false;
        this.#releasePress();
        this.#requestPointerRefresh();
    }

    // ---- 左ドラッグ（ハンドルドラッグ・選択集合の平行移動・範囲選択・拡大縮小・回転・グラデーションのドラッグ） ----

    /**
     * 現在のInputStateが左ドラッグ（DragTrackerのセッションで追従する選択モードのドラッグ）の状態かを返す。
     * DRAGGING_HANDLE・MOVING_SELECTION・MARQUEE_SELECTING・SCALING_SELECTION・ROTATING_SELECTION・DRAGGING_GRADIENT_HANDLE・REDRAWING_GRADIENT・DRAGGING_UNDERLAY・DRAGGING_BEZIER_HANDLE・PULLING_ANCHOR_HANDLES。パン（InputStateと直交する）は含まない。
     * 足さないと#applyLeftDragUpdateが先頭で返り、ヒゲの追従が動かない（ズーム直後の追従のし直しと、カーソルの規則へ渡すisLeftDragStateでも使われる）。
     * @returns {boolean}
     */
    #isLeftDragState() {
        return (
            this.state === InputState.DRAGGING_HANDLE ||
            this.state === InputState.DRAGGING_BEZIER_HANDLE ||
            this.state === InputState.MOVING_SELECTION ||
            this.state === InputState.MARQUEE_SELECTING ||
            this.state === InputState.SCALING_SELECTION ||
            this.state === InputState.ROTATING_SELECTION ||
            this.state === InputState.DRAGGING_GRADIENT_HANDLE ||
            this.state === InputState.REDRAWING_GRADIENT ||
            this.state === InputState.DRAGGING_UNDERLAY ||
            this.state === InputState.PULLING_ANCHOR_HANDLES
        );
    }

    /**
     * 押下点にある外枠のハンドルを探す（受け渡しのみ。外枠の出し方・当たりはScaleHandleRulesの関数）。
     * collectScaleFrame(今働くツール（#effectiveMode）, 注入された補助のgetSelectionFrameBounds(), 表示倍率)の結果をhitTestScaleHandleへ渡すだけ。
     * @param {{x: number, y: number}} point 判定位置（ワールド座標）
     * @returns {{handle: string, bounds: {minX: number, minY: number, maxX: number, maxY: number}}|null} 当たったハンドル名と外枠（当たらなければnull）
     */
    #findScaleHandle(point) {
        const viewScale = this.viewTransform.getScale();
        const frame = this.#collectCurrentScaleFrame();
        const handle = hitTestScaleHandle(frame, point, viewScale);
        return handle === null ? null : { handle, bounds: frame.bounds };
    }

    /**
     * 今の外枠（ハンドルの出し方を含む）を求める（受け渡しのみ。collectScaleFrame(今働くツール（#effectiveMode）, 注入された補助のgetSelectionFrameBounds(), 表示倍率)）。
     * 外枠のハンドルの当たり（#findScaleHandle）と回転の範囲の当たり（#findRotationZone）で共用する。
     * @returns {import('../../common/core/ScaleHandleRules.js').ScaleFrame} 今の外枠
     */
    #collectCurrentScaleFrame() {
        return collectScaleFrame(this.#effectiveMode, this.#inputAssist.getSelectionFrameBounds(), this.viewTransform.getScale());
    }

    /**
     * 押下点が外枠の角の外側の回転の範囲かを調べる（受け渡しのみ。当たりはRotationRulesのhitTestRotationZone）。
     * @param {{x: number, y: number}} point 判定位置（ワールド座標）
     * @returns {{corner: string, frame: Object}|null} 当たった角の名前と、そのとき使った外枠（#collectCurrentScaleFrameの結果）。当たらなければnull
     */
    #findRotationZone(point) {
        const frame = this.#collectCurrentScaleFrame();
        const corner = hitTestRotationZone(frame, point, this.viewTransform.getScale());
        return corner === null ? null : { corner, frame };
    }

    /**
     * 点の上にあるグラデーションのハンドル（始点・終点）を探す（受け渡しのみ。当たりはGradientToolRulesのhitTestGradientHandle）。
     * 注入された補助のgetGradientHandles()（ハンドルの位置。出さないときはnull）と、画面上の許容幅のワールド換算（#getWorldHitTolerance）を規則の関数へ渡すだけ。
     * グラデーションの値は知らない（位置は注入で受け取る）。
     * @param {{x: number, y: number}} point 判定位置（ワールド座標）
     * @returns {'start'|'end'|null} 当たったハンドル名（当たらなければnull）
     */
    #findGradientHandle(point) {
        return hitTestGradientHandle(this.#inputAssist.getGradientHandles(), point, this.#getWorldHitTolerance());
    }

    /**
     * 点の上にある下絵の当たり（角のハンドル・本体）を探す（受け渡しのみ。当たりはUnderlayDragRulesのhitTestUnderlay）。
     * 注入された補助のgetUnderlayView()（下絵の描く内容。無ければnull）と、表示倍率を規則の関数へ渡すだけ。
     * 下絵の位置・倍率は知らない（注入で受け取る）。
     * @param {{x: number, y: number}} point 判定位置（ワールド座標）
     * @returns {ReturnType<typeof hitTestUnderlay>} 当たり（角か本体。外・下絵なしはnull）
     */
    #findUnderlayTarget(point) {
        return hitTestUnderlay(this.#inputAssist.getUnderlayView(), point, this.viewTransform.getScale());
    }

    /**
     * 頂点の選択の押下の判定（PressActionRules.resolveVertexPressAction）の第6引数＝区間を押して点を入れるかの照会を組み立てる。
     * 選んでいる図形かはモデルの選択（isSelected）、点が入る位置は注入された補助のlocateVertexInsertion(図形id, 押下点, ワールド換算の許容幅)へ渡すだけで、判定・計算は持たない。
     * @param {{x: number, y: number}} point 押下点（ワールド座標）
     * @returns {import('./PressActionRules.js').VertexInsertionQuery}
     */
    #vertexInsertionQuery(point) {
        return {
            isSelected: (id) => this.model.isSelected(id),
            locate: (shapeId) => this.#inputAssist.locateVertexInsertion(shapeId, point, this.#getWorldHitTolerance()),
        };
    }

    /**
     * 頂点の選択で区間を押したとき（insertVertex）の押下。点を入れてから引いて離すまでを取り消し1件にするため、次の順に並べる。
     * (1)記録先のbeginEdit()、(2)補助のinsertVertexAt(図形id, 押下点, 許容幅)で点を入れる（記録しない。足した点か、足せなければnullを返す）、
     * (3)nullならcommitEdit()して終える（何も変わらなければ記録されない）、(4)#isEditOpenを立ててから、入れた点を対象に#beginLeftDrag（DRAGGING_HANDLE・離した後のclickは常に抑止）で
     * 引いて動かすドラッグを始める。始められなければcommitEdit()して#isEditOpenを下ろす。閾値超過時の#onLeftDragStartは#isEditOpenが立っているのでbeginEdit()を呼ばず、
     * 離す・中断の#finishLeftDragがcommitEdit()する。
     * @param {MouseEvent} event ドラッグを開始したmousedownイベント
     * @param {{x: number, y: number}} point 押下点（ワールド座標）
     * @param {{shapeId: string}} action resolveVertexPressActionの結果（type: 'insertVertex'）
     */
    #beginVertexInsertion(event, point, action) {
        this.#editRecorder.beginEdit();
        const inserted = this.#inputAssist.insertVertexAt(action.shapeId, point, this.#getWorldHitTolerance());
        if (inserted === null) {
            this.#editRecorder.commitEdit();
            return;
        }
        this.#isEditOpen = true;
        if (!this.#beginLeftDrag(event, InputState.DRAGGING_HANDLE, point, inserted, true)) {
            this.#editRecorder.commitEdit();
            this.#isEditOpen = false;
        }
    }

    /**
     * 左ドラッグ（頂点ハンドルのドラッグ、選択集合の平行移動、範囲選択、外枠のハンドルでの拡大縮小、外枠の角の外側での回転、グラデーションのハンドルを引く・引き直すドラッグ、頂点の選択でヒゲを引くドラッグ、または下絵を引くドラッグ）を開始する。handleMouseDownから左ボタン押下時に呼ばれる。
     * DragTrackerのセッションを閾値DRAG_START_THRESHOLD（スクリーンpx）・click抑止'whenMoved'（閾値を超えて動かした場合のみ
     * 直後のclickを抑止）で開始し、成功した場合のみ次を記憶してnextStateへ遷移し、カーソル形状を更新する。
     * MARQUEE_SELECTINGなら押下点#marqueeAnchor、MOVING_SELECTIONなら押下点#moveOriginと反映済みの移動量#appliedMoveDelta（{ dx: 0, dy: 0 }）、
     * および押下時の外枠の基準点の位置#unitSnapMoveReference（注入の外枠・基準点の名前の照会から1回だけ求める。外枠がnullならnull）、
     * DRAGGING_HANDLEなら操作対象（アンカー）のハンドル名・図形idと、そのハンドルの押下時の位置#unitSnapHandleOrigin
     * （図形のgetHandlePositionの結果。位置が得られなければnull。DRAGGING_HANDLE以外の押下ではnullにする）、
     * および動かす頂点すべての押下時の位置と頂点インデックス#vertexDragOrigins（頂点の選択にtargetと同じ組が含まれていればその全体、
     * 含まれていなければtarget1つだけ。図形が無い組・位置が得られない組は飛ばす。ただしアンカーは位置が得られなくても残す。
     * DRAGGING_HANDLE以外の押下では空配列にする）。
     * 閾値以内では図形・選択矩形は変化しない。
     * 点の切り替えのドラッグ（PULLING_ANCHOR_HANDLES）と、区間を押して点を入れたドラッグ（suppressClickAlwaysが真。#beginVertexInsertion）だけは、離した後のclickを動かしたかによらず抑止する（suppressClick: 'always'。押した時点で点を操作しており、続くclickで点を選び直させない）。
     * 追従（onMove）は#applyLeftDragUpdate、開始（onStart）は#onLeftDragStart、
     * 終了（onEnd：左ボタンの解放）は#onLeftDragEnd、中断（onCancel：blur・setMode・abortOngoingOperation・Esc（cancelDraftOrClearSelectionの(1)。拡大縮小・回転・グラデーション・下絵のドラッグ中のみ））は#onLeftDragCancelが担う。
     * DRAGGING_HANDLEで開始できたときは、注入された補助のresolveDragEndpoint(図形id, ハンドル名)で端点のハンドルかを解決し、
     * 端点なら#dragEndpoint（{ shapeId, end }）に、そうでなければnullにする（頂点の番号の規約は補助側が持つ）。
     * この解決は#vertexDragOriginsが1つだけのときに限る（頂点を2つ以上動かすときは結合する吸い付きをせず、#dragEndpointはnullのまま。
     * 吸い付くだけは#dragEndpointによらず#applyLeftDragUpdateが押した頂点について照会する）。
     * @param {MouseEvent} event ドラッグを開始したmousedownイベント
     * @param {'DRAGGING_HANDLE'|'MOVING_SELECTION'|'MARQUEE_SELECTING'|'SCALING_SELECTION'|'ROTATING_SELECTION'|'DRAGGING_GRADIENT_HANDLE'|'REDRAWING_GRADIENT'|'DRAGGING_UNDERLAY'|'DRAGGING_BEZIER_HANDLE'|'PULLING_ANCHOR_HANDLES'} nextState 遷移先の状態（InputStateの値。SCALING_SELECTION・ROTATING_SELECTION・グラデーションの2つ・DRAGGING_UNDERLAY・DRAGGING_BEZIER_HANDLEでは#moveOrigin等は
     *     nullのまま、#vertexDragOriginsは空のまま。#scaleDrag・#rotateDrag・#gradientDrag・#underlayDrag・#bezierHandleDragは呼び出し側の#beginScaleSelection・#beginRotateSelection・#beginGradientDrag・#beginUnderlayDrag・#beginBezierHandleDragが先に設定する）
     * @param {{x: number, y: number}} point 押下点（ワールド座標）
     * @param {{shapeId: string, handle: string} | null} [target=null] DRAGGING_HANDLEの操作対象（頂点ハンドルが属する図形のid（単一）と
     *     ハンドル名）。MOVING_SELECTION（選択集合のうち変えられる図形が対象）・MARQUEE_SELECTING・SCALING_SELECTION・ROTATING_SELECTIONでは不要
     * @param {boolean} [suppressClickAlways=false] 真なら、離した後のclickを動かしたかによらず抑止する（区間を押して点を入れたドラッグ用。PULLING_ANCHOR_HANDLESは常に抑止）
     * @returns {boolean} 開始できたか（DragTrackerがセッション中で開始できなかった場合はfalseで、何も記憶・遷移しない）
     */
    #beginLeftDrag(event, nextState, point, target = null, suppressClickAlways = false) {
        const started = this.#drag.begin(
            event,
            {
                onStart: () => this.#onLeftDragStart(),
                onMove: (e) => this.#followLeftDrag(e),
                onEnd: (e, moved) => this.#onLeftDragEnd(e, moved),
                onCancel: () => this.#onLeftDragCancel(),
            },
            { threshold: DRAG_START_THRESHOLD, suppressClick: nextState === InputState.PULLING_ANCHOR_HANDLES || suppressClickAlways ? 'always' : 'whenMoved' },
        );
        if (!started) {
            return false;
        }

        const isMarquee = nextState === InputState.MARQUEE_SELECTING;
        this.activeHandle = target?.handle ?? null;
        this.activeShapeId = target?.shapeId ?? null;
        const isMoving = nextState === InputState.MOVING_SELECTION;
        this.#moveOrigin = isMoving ? point : null;
        this.#appliedMoveDelta = isMoving ? { dx: 0, dy: 0 } : null;
        const moveFrame = isMoving ? this.#inputAssist.getSelectionFrameBounds() : null;
        this.#unitSnapMoveReference = moveFrame
            ? resolveReferencePointPosition(moveFrame, this.#inputAssist.getReferencePoint())
            : null;
        this.#marqueeAnchor = isMarquee ? point : null;
        this.#dragEndpoint = null;
        this.#dragSnap = null;
        this.#unitSnapHandleOrigin = null;
        this.#vertexDragOrigins = [];
        if (nextState === InputState.DRAGGING_HANDLE && target) {
            const selected = this.model.getSelectedVertices();
            const group = selected.some((v) => v.shapeId === target.shapeId && v.handle === target.handle)
                ? selected
                : [{ shapeId: target.shapeId, handle: target.handle }];
            const shapes = this.model.getShapes();
            for (const v of group) {
                const isAnchor = v.shapeId === target.shapeId && v.handle === target.handle;
                const shape = shapes.find((s) => s.id === v.shapeId);
                if (!shape) {
                    continue;
                }
                const position = shape.getHandlePosition(v.handle);
                if (isAnchor) {
                    this.#unitSnapHandleOrigin = position;
                }
                if (!position && !isAnchor) {
                    continue;
                }
                this.#vertexDragOrigins.push({
                    shapeId: v.shapeId,
                    handle: v.handle,
                    vertexIndex: shape.getVertexIndexForHandle(v.handle),
                    x: position ? position.x : null,
                    y: position ? position.y : null,
                });
            }
            if (this.#vertexDragOrigins.length === 1) {
                const end = this.#snapAssist.resolveDragEndpoint(target.shapeId, target.handle);
                this.#dragEndpoint = end ? { shapeId: target.shapeId, end } : null;
            }
        }
        this.state = nextState;
        this.#updateCursor();
        return true;
    }

    /**
     * 選択集合の平行移動のドラッグ（MOVING_SELECTION。選択中の図形の本体）を開始する。handleMouseDownから呼ばれる。
     * 押した時点のevent.altKeyを#duplicateOnMoveへ#beginLeftDragの前に記憶する（閾値超過時に#onLeftDragStartが複製を呼ぶ。押した後のAltは見ない。
     * #beginLeftDrag内の#updateCursorが押した直後から複製の形（copy）にするため先に立てる）。#beginLeftDragが始められなければ偽へ戻す
     * （下ろすのは今と同じ#finishLeftDragの1か所で、#beginLeftDragの中では下ろしていない）。
     * 以後の追従（MOVING_SELECTION）では、端点への吸い付き（吸い付くだけも）を照会しない。
     * @param {MouseEvent} event ドラッグを開始したmousedownイベント
     * @param {{x: number, y: number}} point 押下点（ワールド座標）
     */
    #beginMoveSelection(event, point) {
        this.#duplicateOnMove = Boolean(event.altKey);
        if (!this.#beginLeftDrag(event, InputState.MOVING_SELECTION, point)) {
            this.#duplicateOnMove = false;
        }
    }

    /**
     * 外枠のハンドルでの拡大縮小のドラッグ（SCALING_SELECTION。回転は#beginRotateSelection）を開始する。handleMouseDownから呼ばれる。
     * #scaleDragに引くハンドル名・押下時の外枠・押下時に選択中の変えられる図形のインスタンス（描画順）・直前の倍率（{ scaleX: 1, scaleY: 1 }）を控えてから
     * #beginLeftDragを呼ぶ（#beginLeftDrag内の#updateCursorがハンドルの向きのカーソルにするため先に控える）。開始できなければ#scaleDragをnullへ戻す。
     * Altの複製の記憶（#duplicateOnMove）は立てない（Altは追従のたびに外枠の中心を動かさない指定として読む）。
     * @param {MouseEvent} event ドラッグを開始したmousedownイベント
     * @param {{x: number, y: number}} point 押下点（ワールド座標）
     * @param {{handle: string, bounds: {minX: number, minY: number, maxX: number, maxY: number}}} scaleHit 押したハンドルと外枠（#findScaleHandleの結果）
     */
    #beginScaleSelection(event, point, scaleHit) {
        this.#scaleDrag = {
            handle: scaleHit.handle,
            bounds: scaleHit.bounds,
            originals: this.model.getEditableSelectedShapes(),
            lastScale: { scaleX: 1, scaleY: 1 },
        };
        if (!this.#beginLeftDrag(event, InputState.SCALING_SELECTION, point)) {
            this.#scaleDrag = null;
        }
    }

    /**
     * 外枠の角の外側での回転のドラッグ（ROTATING_SELECTION）を開始する。handleMouseDownから呼ばれる。
     * #rotateDragに押した角・押下時の外枠・回転の中心（引き始めの外枠の上の基準点。RotationRulesのcomputeRotationCenterへ入力の補助のgetReferencePointの戻り値を渡して求める）・押した位置・押下時に選択中の変えられる図形のインスタンス（描画順）・
     * 直前の角度（丸めない角度・当てた角度とも0）を控えてから#beginLeftDragを呼ぶ（#beginLeftDrag内の#updateCursorが回転のカーソルにするため先に控える）。
     * 開始できなければ#rotateDragをnullへ戻す。Alt・Ctrlは見ない（#duplicateOnMoveを立てない）。
     * @param {MouseEvent} event ドラッグを開始したmousedownイベント
     * @param {{x: number, y: number}} point 押下点（ワールド座標）
     * @param {{corner: string, frame: Object}} rotationHit 押した角と外枠（#findRotationZoneの結果）
     */
    #beginRotateSelection(event, point, rotationHit) {
        this.#rotateDrag = {
            corner: rotationHit.corner,
            frame: rotationHit.frame,
            center: computeRotationCenter(rotationHit.frame, this.#inputAssist.getReferencePoint()),
            origin: point,
            originals: this.model.getEditableSelectedShapes(),
            rawAngle: 0,
            angle: 0,
        };
        if (!this.#beginLeftDrag(event, InputState.ROTATING_SELECTION, point)) {
            this.#rotateDrag = null;
        }
    }

    /**
     * グラデーションのドラッグ（ハンドルを引く・引き直す）を開始する。handleMouseDownのグラデーションのモードの枝から呼ばれる。
     * #gradientDragに種類（dragGradientHandle→'handle'・redrawGradient→'redraw'）・引くハンドル名（引き直しではnull）・押下時のハンドルの位置・押した位置・
     * 置く先の図形のid（targetId＝action.targetId ?? null。ハンドルを引くときはnull）・selectionBefore=null（閾値を超えて選択を変えたときだけ#startGradientDragが控える）・active=false・線なしを控えてから
     * #beginLeftDragを呼ぶ（#beginLeftDrag内の#updateCursorがカーソルを決めるため先に控える）。開始できなければ#gradientDragをnullへ戻す。
     * Alt・Ctrl・Shiftは押下では見ない（Shift・Ctrlは追従のたびのイベントで読む）。
     * @param {MouseEvent} event ドラッグを開始したmousedownイベント
     * @param {{x: number, y: number}} point 押下点（ワールド座標）
     * @param {import('./PressActionRules.js').GradientPressAction} action 始める操作（PressActionRulesのresolveGradientPressActionの結果）
     * @param {import('./GradientToolRules.js').GradientHandles|null} handles 押下時のハンドルの位置（#inputAssist.getGradientHandles()の結果。引き直しでは使わない）
     */
    #beginGradientDrag(event, point, action, handles) {
        const isHandle = action.type === 'dragGradientHandle';
        this.#gradientDrag = {
            kind: isHandle ? 'handle' : 'redraw',
            handle: isHandle ? action.handle : null,
            handles,
            pressPoint: point,
            targetId: isHandle ? null : (action.targetId ?? null),
            selectionBefore: null,
            active: false,
            line: null,
        };
        const nextState = isHandle ? InputState.DRAGGING_GRADIENT_HANDLE : InputState.REDRAWING_GRADIENT;
        if (!this.#beginLeftDrag(event, nextState, point)) {
            this.#gradientDrag = null;
        }
    }

    /**
     * 下絵のドラッグ（下絵の本体・角のハンドルを引く）を開始する。handleMouseDownの下絵のモードの枝から呼ばれる。
     * #underlayDragに押下の当たり・押下時の下絵の四角（写し）・押した位置・active=falseを控えてから
     * #beginLeftDragを呼ぶ（#beginLeftDrag内の#updateCursorがカーソルを決めるため先に控える）。開始できなければ#underlayDragをnullへ戻す。
     * Alt・Ctrl・Shiftは押下では見ない（Shift・Altは追従のたびのイベントで読む）。
     * @param {MouseEvent} event ドラッグを開始したmousedownイベント
     * @param {{x: number, y: number}} point 押下点（ワールド座標）
     * @param {import('../../common/core/UnderlayDragRules.js').UnderlayDragTarget} target 押下の当たり（hitTestUnderlayの結果。nullでないもの）
     * @param {{x: number, y: number, width: number, height: number}} view 押下時の下絵の描く内容（四角の欄だけ読んで写す）
     */
    #beginUnderlayDrag(event, point, target, view) {
        this.#underlayDrag = {
            target,
            rect: { x: view.x, y: view.y, width: view.width, height: view.height },
            pressPoint: point,
            active: false,
        };
        if (!this.#beginLeftDrag(event, InputState.DRAGGING_UNDERLAY, point)) {
            this.#underlayDrag = null;
        }
    }

    /**
     * ヒゲの先を引くドラッグ（DRAGGING_BEZIER_HANDLE）を開始する。handleMouseDownの頂点の選択のモードの枝から呼ばれる。
     * #bezierHandleDragに、押した時点の図形のインスタンス（model.getEditableShapes()のうちヒゲの図形のid。無ければ開始しない）・ヒゲの名前（規則・図形へそのまま渡すだけで解釈しない）・
     * 付け根の点と先の押下時の位置・押した位置を控えてから#beginLeftDragを呼ぶ（#beginLeftDrag内の#updateCursorがカーソルを決めるため先に控える）。開始できなければ#bezierHandleDragをnullへ戻す。
     * 頂点の選択は変えない。Alt・Shiftは押下では見ない（追従のたびのイベントで読む）。
     * 寿命は#beginLeftDragの成功から#finishLeftDrag()まで（それ以外の状態ではnull）。
     * @param {MouseEvent} event ドラッグを開始したmousedownイベント
     * @param {{x: number, y: number}} point 押下点（ワールド座標）
     * @param {import('./BezierHandleRules.js').BezierHandleView} handle 押したヒゲ（#findBezierHandleの結果）
     */
    #beginBezierHandleDrag(event, point, handle) {
        const original = this.model.getEditableShapes().find((shape) => shape.id === handle.shapeId);
        if (!original) {
            return;
        }
        this.#bezierHandleDrag = {
            original,
            name: handle.name,
            anchor: { x: handle.anchor.x, y: handle.anchor.y },
            tip: { x: handle.tip.x, y: handle.tip.y },
            pressPoint: point,
        };
        if (!this.#beginLeftDrag(event, InputState.DRAGGING_BEZIER_HANDLE, point)) {
            this.#bezierHandleDrag = null;
        }
    }

    /**
     * 点の上にあるヒゲの先を探す（受け渡しのみ。出すヒゲはBezierHandleRulesのcollectBezierHandles、当たりはhitTestBezierHandle）。
     * collectBezierHandles(今働くツール（#effectiveMode）, model.getEditableShapes(), model.getSelectedIds(), model.getSelectedVertices())の結果と、
     * 画面上の許容幅のワールド換算（#getWorldHitTolerance）を規則の関数へ渡すだけ。頂点の選択のモード以外では規則が空の一覧を返すためnullになる。
     * @param {{x: number, y: number}} point 判定位置（ワールド座標）
     * @returns {import('./BezierHandleRules.js').BezierHandleView|null} 当たったヒゲ（当たらなければnull）
     */
    #findBezierHandle(point) {
        const handles = collectBezierHandles(
            this.#effectiveMode,
            this.model.getEditableShapes(),
            this.model.getSelectedIds(),
            this.model.getSelectedVertices(),
        );
        return hitTestBezierHandle(handles, point, this.#getWorldHitTolerance());
    }

    /**
     * 点の切り替えの押下（頂点の選択のAlt・ペンのAltの入口が共有）。押した点の図形（model.getEditableShapes()のうちtargetのid）の
     * getHandlePositionを点の位置として#anchorPullへ控え（位置が無ければ何もしない）、#beginLeftDragでPULLING_ANCHOR_HANDLESのドラッグを始める
     * （開始できなければ#anchorPullをnullへ戻す。閾値以前を含み、離した後のclickは抑止される）。押した所は控えない。判定・計算は持たない。
     * @param {MouseEvent} event ドラッグを開始したmousedownイベント
     * @param {{x: number, y: number}} point 押下点（ワールド座標）
     * @param {{shapeId: string, handle: string}} target 押した点（当たり分類のhandle）
     * @param {boolean} selects 操作した図形・点を選ぶか（ペンのAltの入口は偽）
     */
    #beginAnchorConvert(event, point, target, selects) {
        const shape = this.model.getEditableShapes().find((s) => s.id === target.shapeId);
        const position = shape ? shape.getHandlePosition(target.handle) : null;
        if (!position) {
            return;
        }
        this.#anchorPull = {
            shapeId: target.shapeId,
            handle: target.handle,
            selects,
            anchor: { x: position.x, y: position.y },
            active: false,
            converts: this.#inputAssist.canConvertAnchorAt(target.shapeId, target.handle),
        };
        if (!this.#beginLeftDrag(event, InputState.PULLING_ANCHOR_HANDLES, point)) {
            this.#anchorPull = null;
        }
    }

    /**
     * 左ドラッグの移動量が閾値を超えた時点の処理（DragTrackerのonStart）。
     * 状態がMOVING_SELECTION（本体ドラッグ）・DRAGGING_HANDLE（ハンドル変形）・SCALING_SELECTION（拡大縮小）・ROTATING_SELECTION（回転）・DRAGGING_BEZIER_HANDLE（ヒゲを引く）のときのみ、記録先の
     * beginEdit()を呼んで#isEditOpenを立てる（まだ図形は動いていない時点の状態が「前の状態」になる。確定は#finishLeftDrag()）。
     * ただし#isEditOpenが既に立っていれば（区間を押して点を入れた押下が#beginVertexInsertionで押した時点に開いている）beginEdit()を呼ばず、その編集操作を続ける
     * （beginEdit()は入れ子にできないため。点を入れてから引いて離すまでを1件にする）。
     * その後、MOVING_SELECTIONかつ#duplicateOnMove（Alt+ドラッグ）なら注入された補助のduplicateSelection()を呼ぶ
     * （開いた編集操作の中で複製し、以後の追従は複製を動かす。閾値以内で離したときは本メソッドが呼ばれないため複製しない）。
     * DRAGGING_GRADIENT_HANDLE・REDRAWING_GRADIENTでは、先に#startGradientDrag（図形の上から引いたときは置けるかの照会と選択の変更、そのあと注入された補助のbeginGradientDrag()＝反映先と元の値の控え）を呼び、真のときだけ
     * #gradientDrag.activeを立ててbeginEdit()・#isEditOpenを立てる（偽なら編集操作を開かず、以後の追従・確定・中断は何もしない。beginEditは選択を変えた後なので、履歴の「前の状態」の選択は置いた図形になる）。
     * DRAGGING_UNDERLAYでは、注入された補助のbeginUnderlayDrag()（引き始めの控え）を呼び、結果を#underlayDrag.activeへ入れる
     * （編集操作として伝えない＝beginEditは呼ばず#isEditOpenも立てない。偽なら以後の追従・確定・中断は何もしない）。
     * PULLING_ANCHOR_HANDLESでは、先に注入された補助のbeginAnchorPull(図形id, ハンドル名, selects)を呼び、真のときだけ#anchorPull.activeを立ててbeginEdit()・#isEditOpenを立てる
     * （偽なら編集操作を開かず、以後の追従・確定・中断は何もしない）。
     * MARQUEE_SELECTING（範囲選択）では呼ばない（編集操作ではないため）。閾値以内で離した場合は本メソッドが呼ばれないため記録しない。
     * 状態は押下時（#beginLeftDrag）に遷移済みである（DragTracker.begin()はonStartを同期的に呼ばず、閾値超過時のmousemoveで呼ぶ）。
     * あわせて、押下前のホバー表示が古いまま残らないようホバー状態をクリアし、カーソル形状を更新する。
     */
    #onLeftDragStart() {
        if (this.state === InputState.MOVING_SELECTION || this.state === InputState.DRAGGING_HANDLE || this.state === InputState.SCALING_SELECTION || this.state === InputState.ROTATING_SELECTION || this.state === InputState.DRAGGING_BEZIER_HANDLE) {
            if (!this.#isEditOpen) {
                this.#editRecorder.beginEdit();
                this.#isEditOpen = true;
            }
            if (this.state === InputState.MOVING_SELECTION && this.#duplicateOnMove) {
                this.#inputAssist.duplicateSelection();
            }
        }
        if (this.#gradientDrag !== null && (this.state === InputState.DRAGGING_GRADIENT_HANDLE || this.state === InputState.REDRAWING_GRADIENT)) {
            this.#gradientDrag.active = this.#startGradientDrag(this.#gradientDrag);
            if (this.#gradientDrag.active) {
                this.#editRecorder.beginEdit();
                this.#isEditOpen = true;
            }
        }
        if (this.#underlayDrag !== null && this.state === InputState.DRAGGING_UNDERLAY) {
            this.#underlayDrag.active = this.#inputAssist.beginUnderlayDrag();
        }
        if (this.#anchorPull !== null && this.state === InputState.PULLING_ANCHOR_HANDLES) {
            const pull = this.#anchorPull;
            pull.active = this.#inputAssist.beginAnchorPull(pull.shapeId, pull.handle, pull.selects);
            if (pull.active) {
                this.#editRecorder.beginEdit();
                this.#isEditOpen = true;
            }
        }
        this.model.clearHovered();
        this.#updateCursor();
    }

    /**
     * グラデーションのドラッグが閾値を超えた時点の開始（#onLeftDragStartから、beginEditより前に1回呼ぶ）。
     * (1)drag.targetIdがnull（ハンドルを引く・図形の無い所から引く）なら、選択は変えず注入されたbeginGradientDrag()の結果を返す。
     * (2)注入されたcanPlaceGradient(targetId)が偽（反映先の塗りの図形が無い）なら、選択も変えずfalseを返す（以後の追従・離す・中断は何もしない）。
     * (3)押す前の選択（model.getSelectedIds()・getSelectedGroupIds()）をSelectionRules.resolveGradientPlaceSelectionへ渡し、結果がnullでなければ
     * drag.selectionBeforeへ控えてから#applySelectionChange(change, false)で選択をその図形1つだけにする（クリックで選ぶときと同じ口。足し引きはしない）。
     * (4)注入されたbeginGradientDrag()（反映先は変えた後の選択）を呼び、真ならtrue。偽なら（(2)で確かめているので通常は起きない）#restoreGradientSelectionで選択を戻してfalseを返す。
     * @param {{targetId: (string|null), selectionBefore: ({ids: Array<string>, groupIds: Array<string>}|null)}} drag 控え（#gradientDrag。selectionBeforeを書き込む）
     * @returns {boolean} 引けるとき（編集操作を開いてよいとき）だけtrue
     */
    #startGradientDrag(drag) {
        if (drag.targetId === null) {
            return this.#inputAssist.beginGradientDrag();
        }
        if (!this.#inputAssist.canPlaceGradient(drag.targetId)) {
            return false;
        }
        const before = { ids: this.model.getSelectedIds(), groupIds: this.model.getSelectedGroupIds() };
        const change = resolveGradientPlaceSelection(before.ids, drag.targetId);
        if (change !== null) {
            drag.selectionBefore = before;
            this.#applySelectionChange(change, false);
        }
        if (this.#inputAssist.beginGradientDrag()) {
            return true;
        }
        this.#restoreGradientSelection(drag);
        return false;
    }

    /**
     * グラデーションのドラッグで変えた選択を押す前へ戻す（中断の#endGradientDragIfActiveから）。drag.selectionBeforeがnull（選択を変えていない）なら何もしない。
     * あれば取り消しの復元（SnapshotAdapter.restore）と同じ口model.setSelection(ids, { groupIds, keepsCollapsed: true })で戻し、控えをnullにする（選択の変更は履歴に積まない）。
     * @param {{selectionBefore: ({ids: Array<string>, groupIds: Array<string>}|null)}} drag 控え（selectionBeforeを書き換える）
     */
    #restoreGradientSelection(drag) {
        if (drag.selectionBefore === null) {
            return;
        }
        const { ids, groupIds } = drag.selectionBefore;
        drag.selectionBefore = null;
        this.model.setSelection(ids, { groupIds, keepsCollapsed: true });
    }

    /**
     * 左ドラッグの追従の道筋（DragTrackerのonMove、およびドラッグ中のhandleWheelから呼ばれる。追従はここ1つ）。
     * #applyLeftDragUpdateで図形・控えを更新した後に#updateCursorを呼び、回している角度・つながる相手の有無などの今の控えから形を当て直す
     * （当てるのは変わったときだけ。閾値以前の追従は呼ばれない）。
     * @param {MouseEvent} event カーソル位置と修飾キーを持つ追従のイベント（mousemoveまたはwheel）
     */
    #followLeftDrag(event) {
        this.#applyLeftDragUpdate(event);
        this.#updateCursor();
    }

    /**
     * 左ドラッグの追従処理（DragTrackerのonMove、およびドラッグ中のhandleWheelから呼ばれる）。
     * InputStateで処理を振り分けるディスパッチャ（図形種別の分岐ではない）：
     * MOVING_SELECTIONなら押した位置（#moveOrigin）からの移動量（ワールド座標）を求め、#resolveMoveDeltaで加工した目標の移動量と
     * 反映済みの移動量（#appliedMoveDelta）との差分を選択集合のうち変えられる図形へ一括で渡し（moveShapes。更新1回につき1回で、差分0でも呼ぶ。
     * 変更通知は1回）、反映済みの移動量を目標の移動量へ更新する。閾値分の移動量は閾値超過時の最初の更新でまとめて反映される。
     * Shiftを見るのは追従のたびの本イベント（mousemove・ドラッグ中のwheelのshiftKey。キーの購読はしない）。
     * Ctrlも同じイベントで見る（#resolveMoveDeltaが丸めを省く。持ち替えに使ったCtrlを押し続けている間を除く＝#isDragSnapSuppressed）。目標の移動量は、#resolveMoveDeltaが押下時に控えた外枠の基準点（#unitSnapMoveReference）をスナップの目に乗せる量にする。
     * ズーム直後のwheelでも同じ式で、ズーム後のカーソル位置へ追従し直す（Shiftを押している間は限定されたまま）。
     * MARQUEE_SELECTINGなら押下点（#marqueeAnchor）と現在のカーソル位置（いずれもワールド座標）を対角2点として
     * 選択矩形をModelへ設定する（正規化しない。選択集合は確定時まで変更しない）。
     * SCALING_SELECTIONなら#applyScaleUpdateへ振り分ける（Shift・Alt・Ctrlは追従のたびの本イベントで読む）。
     * ROTATING_SELECTIONなら#applyRotateUpdateへ振り分ける（Shiftは追従のたびの本イベントで読む。Alt・Ctrlは読まない）。
     * DRAGGING_GRADIENT_HANDLE・REDRAWING_GRADIENTなら#applyGradientUpdateへ振り分ける（Shift・Ctrlは追従のたびの本イベントで読む。Altは読まない）。
     * DRAGGING_UNDERLAYなら#applyUnderlayUpdateへ振り分ける（Shift・Altは追従のたびの本イベントで読む。Ctrlは読まない）。
     * DRAGGING_BEZIER_HANDLEなら#applyBezierHandleUpdateへ振り分ける（Shift・Ctrl・Altは追従のたびの本イベントで読む。吸い付きは照会しない）。
     * PULLING_ANCHOR_HANDLESなら#applyAnchorPullUpdateへ振り分ける（Shift・Ctrlは追従のたびの本イベントで読む。Altは読まない）。
     * DRAGGING_HANDLEなら、押下時に#vertexDragOriginsへ記憶した頂点インデックス・位置を使い（追従では解決し直さない）、
     * 動かす頂点すべてをmodel.updateVertices()へ1回で渡す（変更通知は1回。選択集合は変更しない）。
     * 対象図形が存在しない、またはアンカー（押した頂点）が#vertexDragOriginsに無い場合は何もしない。
     * アンカー（押した頂点）の行き先は以下のとおり求め、アンカーにはその行き先そのものを渡す（移動量の足し算を通さない。
     * origin+(target-origin)は浮動小数でtargetと厳密に一致しないため。頂点が1つだけのときの結果が前半と完全に同じになる要点）。
     * ほかの頂点には、アンカーの移動量（アンカーの行き先-#unitSnapHandleOrigin。#unitSnapHandleOriginがnullなら0）を
     * それぞれの押下時の位置へ足した座標を渡す（選んでいる頂点すべてが同じだけ動く）。
     * 頂点を渡す前に、動かす点の数・端点かによらず注入された補助のfindVertexDragSnap(#dragEndpoint, 動かしている点を持つ図形のid, カーソル位置)で
     * 吸い付きを照会して#dragSnapに保持・表示し、吸い付いていればその点の座標、いなければ、スナップの刻みで丸めたカーソル位置（丸めない条件は下）を頂点の座標にする（Ctrlの間は照会せず吸い付かない。持ち替えに使ったCtrlを押し続けている間を除く＝#isDragSnapSuppressed）。
     * 結合する吸い付き（端点への吸い付き）は動かす点が1つで端点のハンドルのとき（#dragEndpointがあるとき）だけで、吸い付くだけは押した点（アンカー）について常に照会する
     * （結果の種類は解釈しない）。結合する吸い付きを動かす点が1つのときに限るのは、2つ以上をまとめて動かして意図せず結合しないため
     * （吸い付くだけは結合しないので、この目的は保たれる）。座標の組はVertexDragRulesのbuildVertexDragUpdatesで組み立てる。
     * 吸い付かなかったときは、カーソル位置をスナップの刻みで丸めた位置（roundPointToUnit。Ctrlの間（持ち替えに使ったCtrlを押し続けている間を除く）・スナップOFFでは丸めずカーソル位置）を押した点の座標にする。
     * #unitSnapHandleOriginがnull（通常は通らない退避）のときは、ほかの頂点の移動量が0になり、押した点だけが動く。Shiftは頂点のハンドルには効かせない。
     * トラックパッドのピンチはctrlKeyが真のwheelとして届くため、ドラッグ中のピンチの直後の追従のし直し（handleWheelから）だけは
     * 丸めず端点へも吸い付かない状態になり、次のmousemoveで戻る（許容）。
     * @param {MouseEvent} event カーソル位置とshiftKey・ctrlKey・metaKeyを持つイベント（window captureのmousemove、またはwheel。shiftKeyはMOVING_SELECTIONの移動方向の限定・DRAGGING_UNDERLAYの本体の移動の向きの限定とSCALING_SELECTIONの比率の保持に、altKeyはSCALING_SELECTIONの中心からの拡大縮小・DRAGGING_UNDERLAYの角の中心からの拡大縮小にのみ（ROTATING_SELECTIONの15度刻みにもshiftKey）、Ctrlの有無は丸め・吸い付きの照会の省略に使う）
     */
    #applyLeftDragUpdate(event) {
        if (!this.#isLeftDragState()) {
            return;
        }

        const { x, y } = this.getWorldCoordinate(event);

        if (this.state === InputState.MARQUEE_SELECTING) {
            this.model.setSelectionRect(this.#marqueeAnchor.x, this.#marqueeAnchor.y, x, y);
            return;
        }

        if (this.state === InputState.SCALING_SELECTION) {
            this.#applyScaleUpdate(event, { x, y });
            return;
        }

        if (this.state === InputState.ROTATING_SELECTION) {
            this.#applyRotateUpdate(event, { x, y });
            return;
        }

        if (this.state === InputState.DRAGGING_GRADIENT_HANDLE || this.state === InputState.REDRAWING_GRADIENT) {
            this.#applyGradientUpdate(event, { x, y });
            return;
        }

        if (this.state === InputState.DRAGGING_UNDERLAY) {
            this.#applyUnderlayUpdate(event, { x, y });
            return;
        }

        if (this.state === InputState.DRAGGING_BEZIER_HANDLE) {
            this.#applyBezierHandleUpdate(event, { x, y });
            return;
        }

        if (this.state === InputState.PULLING_ANCHOR_HANDLES) {
            this.#applyAnchorPullUpdate(event, { x, y });
            return;
        }

        if (this.state === InputState.MOVING_SELECTION) {
            const target = this.#resolveMoveDelta({ dx: x - this.#moveOrigin.x, dy: y - this.#moveOrigin.y }, event);
            const applied = this.#appliedMoveDelta;
            this.model.moveShapes(this.model.getEditableSelectedIds(), target.dx - applied.dx, target.dy - applied.dy);
            this.#appliedMoveDelta = target;
            return;
        }

        const shape = this.model.getShapes().find((s) => s.id === this.activeShapeId);
        if (!shape) {
            return;
        }
        const anchor = this.#vertexDragOrigins.find((o) => o.shapeId === this.activeShapeId && o.handle === this.activeHandle);
        if (!anchor) {
            return;
        }
        const suppressed = this.#isDragSnapSuppressed(event);
        let target = { x, y };
        let snap = null;
        snap = suppressed ? null : this.#snapAssist.findVertexDragSnap(this.#dragEndpoint, this.#vertexDragOrigins.map((o) => o.shapeId), target);
        this.#dragSnap = snap;
        this.#showSnap(snap);
        if (snap) {
            target = snap;
        } else {
            target = roundPointToUnit(
                target,
                resolveUnitSnapStep(this.#inputAssist.getUnitSnapStep(), suppressed),
            );
        }
        this.model.updateVertices(buildVertexDragUpdates(this.#vertexDragOrigins, anchor, target, this.#unitSnapHandleOrigin));
    }

    /**
     * 本体ドラッグの「押した位置からの移動量」を加工して目標の移動量にする（**押した位置からの移動量を加工する唯一の箇所**）。
     * 順序は 移動量 → Shiftなら横・縦・斜め45°の直線へ限定（MoveDirectionRulesのconstrainMoveDirection）→ スナップの丸め
     * （UnitSnapRulesのroundMoveDeltaAtReferenceToUnit。押下時に控えた基準点#unitSnapMoveReferenceが目に乗るように丸める。
     * 横・縦の限定では動かす軸だけ乗せ、斜めは両軸を同じ量（刻みの倍数）。基準点が無いときは移動量の丸め）。
     * 丸めの刻みは注入された補助のgetUnitSnapStep()を、Ctrl（hasCtrlModifier。追従のイベントで見る）と組み合わせて
     * UnitSnapRulesのresolveUnitSnapStepで決める（Ctrlの間は丸めない。持ち替えに使ったCtrlを押し続けている間を除く＝#isDragSnapSuppressed。Shiftの限定は効く）。
     * 押した位置からの移動量を毎回の追従のイベントで求め直すため、途中でShiftを離すとカーソルの位置へ戻り、押すとその時点から限定される。
     * @param {{dx: number, dy: number}} rawDelta 押した位置からの移動量（ワールド座標）
     * @param {MouseEvent} event カーソル位置とshiftKey・ctrlKey・metaKeyを持つ追従のイベント（mousemoveまたはwheel）
     * @returns {{dx: number, dy: number}} 加工後の目標の移動量
     */
    #resolveMoveDelta(rawDelta, event) {
        const step = resolveUnitSnapStep(this.#inputAssist.getUnitSnapStep(), this.#isDragSnapSuppressed(event));
        const constrained = Boolean(event.shiftKey);
        const delta = constrained ? constrainMoveDirection(rawDelta.dx, rawDelta.dy) : rawDelta;
        return roundMoveDeltaAtReferenceToUnit(this.#unitSnapMoveReference, delta, constrained, step);
    }

    /**
     * 拡大縮小のドラッグの追従（#applyLeftDragUpdateから）。倍率と動かない点の計算・スナップの当て方・変換の組み立ては規則の関数
     * （ScaleHandleRulesのcomputeBoundsScale・toScaleTransform）へ渡すだけ。刻みはresolveUnitSnapStep(getUnitSnapStep(), #isDragSnapSuppressed。持ち替えに使ったCtrlを押し続けている間は止めない)、
     * keepAspectはevent.shiftKey、fromCenterはevent.altKey（いずれも追従のイベントで読む）、previousは#scaleDrag.lastScale。
     * Shift・Alt・Ctrlは、押した・離しただけでは切り替わらず、次の追従のイベント（mousemoveまたはドラッグ中のwheel）で変わる。
     * 求めた倍率でlastScaleを更新し、押下時のインスタンス（originals）それぞれにcreateTransformedで変換を当てた新しい図形を、
     * model.replaceShapesKeepingIdsで同じidの位置へ1回で差し替える（変更通知1回。引き始めの図形から毎回求めるため誤差がたまらない）。
     * @param {MouseEvent} event カーソル位置とshiftKey・altKey・ctrlKey・metaKeyを持つ追従のイベント（mousemoveまたはwheel）
     * @param {{x: number, y: number}} point 丸めていないカーソル位置（ワールド座標）
     */
    #applyScaleUpdate(event, point) {
        const drag = this.#scaleDrag;
        if (drag === null) {
            return;
        }
        const scale = computeBoundsScale({
            handle: drag.handle,
            bounds: drag.bounds,
            pointer: point,
            keepAspect: Boolean(event.shiftKey),
            fromCenter: Boolean(event.altKey),
            step: resolveUnitSnapStep(this.#inputAssist.getUnitSnapStep(), this.#isDragSnapSuppressed(event)),
            previous: drag.lastScale,
        });
        drag.lastScale = { scaleX: scale.scaleX, scaleY: scale.scaleY };
        this.#replaceWithTransformed(drag.originals, toScaleTransform(scale));
    }

    /**
     * 回転のドラッグの追従（#applyLeftDragUpdateから）。角度の計算・丸めは規則の関数（RotationRulesのcomputeRotationAngle・toRotationTransform）へ渡すだけ。
     * previousRawは#rotateDrag.rawAngle、snapToStepはevent.shiftKey（追従のイベントで読む。Alt・Ctrlは読まない＝スナップを当てない）。
     * Shiftは押した・離しただけでは切り替わらず、次の追従のイベントで反映される。
     * 控え（rawAngle・angle）を先に更新してから（描画がgetRotationDragViewで新しい角度を読むため）、押下時のインスタンスから毎回求めた回転を#replaceWithTransformedで差し替える。
     * @param {MouseEvent} event カーソル位置とshiftKeyを持つ追従のイベント（mousemoveまたはwheel）
     * @param {{x: number, y: number}} point カーソル位置（ワールド座標）
     */
    #applyRotateUpdate(event, point) {
        const drag = this.#rotateDrag;
        if (drag === null) {
            return;
        }
        const result = computeRotationAngle({
            center: drag.center,
            origin: drag.origin,
            pointer: point,
            previousRaw: drag.rawAngle,
            snapToStep: Boolean(event.shiftKey),
        });
        drag.rawAngle = result.raw;
        drag.angle = result.angle;
        this.#replaceWithTransformed(drag.originals, toRotationTransform(drag.center, drag.angle));
    }

    /**
     * ヒゲを引くドラッグの追従（#applyLeftDragUpdateから）。#bezierHandleDragが無いときは何もしない。
     * 引いている先の計算（つかんだずれ・Shiftの45°・スナップの丸め）は規則の関数（BezierHandleRulesのresolveBezierHandleDragPoint）へ渡すだけ。
     * Shift（constrain）・刻み（resolveUnitSnapStep(getUnitSnapStep(), #isDragSnapSuppressed。Ctrlの有無。持ち替えに使ったCtrlを押し続けている間を除く)）・Alt（図形のcreateWithBezierHandleの第4引数breakSmooth）は、追従のたびのイベントから読む
     * （引いている間に押した・離したときも次の動きから効く。キーだけを押し替えても次に動かすまで見た目は変わらない）。吸い付きは照会しない。
     * 押下時の図形のインスタンス（#bezierHandleDrag.original）から毎回新しい図形を作り、model.replaceShapesKeepingIdsで同じidの位置へ差し替える（頂点の選択は保たれる）。
     * 作れなかった（nullが返った）ときは差し替えない。
     * @param {MouseEvent} event カーソル位置とshiftKey・altKey・ctrlKey・metaKeyを持つイベント（mousemoveまたはwheel）
     * @param {{x: number, y: number}} pointer カーソル位置（ワールド座標）
     */
    #applyBezierHandleUpdate(event, pointer) {
        const drag = this.#bezierHandleDrag;
        if (drag === null) {
            return;
        }
        const point = resolveBezierHandleDragPoint({
            anchor: drag.anchor,
            tip: drag.tip,
            pressPoint: drag.pressPoint,
            pointer,
            constrain: Boolean(event.shiftKey),
            step: resolveUnitSnapStep(this.#inputAssist.getUnitSnapStep(), this.#isDragSnapSuppressed(event)),
        });
        const next = drag.original.createWithBezierHandle(drag.name, point.x, point.y, Boolean(event.altKey));
        if (next === null) {
            return;
        }
        this.model.replaceShapesKeepingIds([{ id: drag.original.id, shape: next }]);
    }

    /**
     * 点の切り替えのドラッグの追従（#applyLeftDragUpdateから）。#anchorPullが無い・activeが偽なら何もしない。
     * 引いた先はBezierHandleRulesのresolveBezierHandleDragPointに、tip・pressPointとも点の位置（#anchorPull.anchor）を渡して求める
     * （目標が「点＋（カーソル−点）」＝カーソルそのものになり、出る側のヒゲの向きが点から今のカーソルへ向く。押した所を渡すと押した位置のずれだけ向きがずれる）。
     * Shift（constrain）・刻み（resolveUnitSnapStep(getUnitSnapStep(), #isDragSnapSuppressed。Ctrlの有無。持ち替えに使ったCtrlを押し続けている間を除く)）は追従のたびのイベントから読み、規則へ渡すだけ。ヒゲを引く計算は持たず、結果を補助のpreviewAnchorPullへ渡す。
     * @param {MouseEvent} event カーソル位置とshiftKey・ctrlKey・metaKeyを持つイベント（mousemoveまたはwheel）
     * @param {{x: number, y: number}} pointer カーソル位置（ワールド座標）
     */
    #applyAnchorPullUpdate(event, pointer) {
        const pull = this.#anchorPull;
        if (pull === null || !pull.active) {
            return;
        }
        const point = resolveBezierHandleDragPoint({
            anchor: pull.anchor,
            tip: pull.anchor,
            pressPoint: pull.anchor,
            pointer,
            constrain: Boolean(event.shiftKey),
            step: resolveUnitSnapStep(this.#inputAssist.getUnitSnapStep(), this.#isDragSnapSuppressed(event)),
        });
        this.#inputAssist.previewAnchorPull(point);
    }

    /**
     * 押下時のインスタンスそれぞれにcreateTransformedで変換を当てた新しい図形を、model.replaceShapesKeepingIdsで同じidの位置へ1回で差し替える
     * （変更通知1回。拡大縮小・回転の追従で共有する。引き始めの図形から毎回求めるため誤差がたまらない）。
     * @param {Array<Object>} originals 押下時に選択中だった図形のインスタンス（描画順）
     * @param {Object} transform 当てる変換（ShapeGeometryのアフィン変換の形）
     */
    #replaceWithTransformed(originals, transform) {
        this.model.replaceShapesKeepingIds(
            originals.map((shape) => ({ id: shape.id, shape: shape.createTransformed(transform) })),
        );
    }

    /**
     * グラデーションのドラッグの追従（#applyLeftDragUpdateから）。#gradientDragが無い・activeが偽（反映先が無く編集操作を開かなかった）なら何もしない。
     * 引く点・引き直しの線の計算（つかんだずれ・Shiftの向きの限定・スナップの丸め）は規則の関数（GradientToolRulesのresolveGradientHandleDragPoint・resolveGradientRedrawLine）へ渡すだけ。
     * 読むのは追従のイベントのShift（event.shiftKey）と刻み（resolveUnitSnapStep(getUnitSnapStep(), Ctrlの有無)）で、Altは読まない。
     * ハンドルを引くときは求めた点を注入されたpreviewGradientHandleへ渡す。引き直しは、求めた線を先に#gradientDrag.lineへ控えてから（描画がgetGradientDrawViewで新しい線を読むため）
     * 注入されたpreviewGradientRedrawへ両端を渡す。
     * @param {MouseEvent} event カーソル位置とshiftKey・ctrlKey・metaKeyを持つイベント
     * @param {{x: number, y: number}} pointer カーソル位置（ワールド座標）
     */
    #applyGradientUpdate(event, pointer) {
        const drag = this.#gradientDrag;
        if (drag === null || !drag.active) {
            return;
        }
        const step = resolveUnitSnapStep(this.#inputAssist.getUnitSnapStep(), hasCtrlModifier(event));
        const constrain = Boolean(event.shiftKey);
        if (drag.kind === 'handle') {
            const point = resolveGradientHandleDragPoint({
                handles: drag.handles,
                handle: drag.handle,
                pressPoint: drag.pressPoint,
                pointer,
                constrain,
                step,
            });
            this.#inputAssist.previewGradientHandle(drag.handle, point);
            return;
        }
        const line = resolveGradientRedrawLine({ pressPoint: drag.pressPoint, pointer, constrain, step });
        drag.line = line;
        this.#inputAssist.previewGradientRedraw(line.start, line.end);
    }

    /**
     * 下絵のドラッグの追従（#applyLeftDragUpdateから）。#underlayDragが無い・activeが偽（引き始めを控えなかった）なら何もしない。
     * 変化の計算（移動量・倍率に掛ける率と動かない点。Shiftの向きの限定・Altの中心固定を含む）は規則の関数（UnderlayDragRulesのresolveUnderlayDragChange）へ渡すだけで、
     * 結果を注入されたpreviewUnderlayDragへ渡す（押下時の四角から毎回求める）。読むのは追従のイベントのShift（event.shiftKey）とAlt（event.altKey）で、Ctrlは読まない（スナップなし）。
     * @param {MouseEvent} event カーソル位置とshiftKey・altKeyを持つイベント
     * @param {{x: number, y: number}} pointer カーソル位置（ワールド座標）
     */
    #applyUnderlayUpdate(event, pointer) {
        const drag = this.#underlayDrag;
        if (drag === null || !drag.active) {
            return;
        }
        const change = resolveUnderlayDragChange({
            target: drag.target,
            rect: drag.rect,
            pressPoint: drag.pressPoint,
            pointer,
            constrain: Boolean(event.shiftKey),
            fromCenter: Boolean(event.altKey),
        });
        this.#inputAssist.previewUnderlayDrag(change);
    }

    /**
     * 控えのインスタンスを同じidの位置へ戻す（拡大縮小・回転の中断で引き始めの形に戻す。変更通知1回）。
     * @param {Array<Object>} originals 押下時に選択中だった図形のインスタンス（描画順）
     */
    #restoreOriginals(originals) {
        this.model.replaceShapesKeepingIds(originals.map((shape) => ({ id: shape.id, shape })));
    }

    /**
     * 左ドラッグの終了処理（DragTrackerのonEnd：開始ボタン（左）の解放、またはbuttonsによる解放の検知）。
     * MARQUEE_SELECTINGかつ閾値を超えて動かしていた場合のみ#commitMarqueeで範囲選択を確定し、その後#finishLeftDragで後始末する。
     * 閾値以内で離した範囲選択は何も確定しない（直後のclickが通常の空白クリック＝全解除として処理される）。
     * DRAGGING_HANDLEで閾値を超えて動かし、#dragEndpointと#dragSnap（離す直前に吸い付いていた点）がともにあるときは、
     * #finishLeftDragの前に注入された補助のjoinDraggedEndpoint(#dragEndpoint, #dragSnap)を呼ぶ（結合・閉じる）。
     * #dragSnapが吸い付くだけの結果のときは補助が結合せずfalseを返す（本クラスは種類を解釈しない）。
     * この反映は閾値超過時にbeginEdit()済みの編集操作の中で行われ、#finishLeftDragのcommitEdit()で頂点の移動とあわせて1件になる。
     * 吸い付いていなければ頂点を動かしただけで終わる（中断の#onLeftDragCancelでは結合しない）。
     * ROTATING_SELECTIONで閾値を超えて動かし（#isEditOpen）#rotateDragがあるときは、#finishLeftDragの前に#rotateDragをnullにしてから、
     * 今の図形（model.getShapes()のうち控えのoriginalsと同じidのインスタンスそのもの）を同じインスタンスのままreplaceShapesKeepingIdsへ渡して1回通知する
     * （図形は変わらない。回している間の外枠の表示を回した後の形を囲む縦横の外枠へ戻すための再描画で、今のmodel.onChangeの経路を使う。
     * commitEditは前後の作業データで比べるため記録は1件のまま）。
     * DRAGGING_GRADIENT_HANDLE・REDRAWING_GRADIENTで#gradientDrag.activeが真（閾値を超えて反映先を控えた）ときは、#finishLeftDragの前に#gradientDragをnullにしてから
     * 注入された補助のendGradientDrag(false)を呼ぶ（確定。引き直しの線を消すための再描画の通知を、線の控えを消した後に起こすため。commitEditは#finishLeftDragで1件）。
     * DRAGGING_UNDERLAYで#underlayDrag.activeが真のときは、#finishLeftDragの前に#underlayDragをnullにしてから注入された補助のendUnderlayDrag(false)を呼ぶ（離して覚える。記録しない）。
     * PULLING_ANCHOR_HANDLES（点の切り替え）は#endAnchorPullIfPullingが、動かさずに離したら補助のretractAnchorAt、動かして引いていたら補助のendAnchorPullを呼ぶ。
     * DRAGGING_HANDLEで閾値を超えて動かして離したときは、押下の控え（#vertexPresses）の最後の1件のvertexをnullに戻す（引いた押下はダブルクリックの切り替えにならない）。
     * @param {MouseEvent} event 終了のきっかけとなったイベント（通常はmouseup。buttons検知時はmousemove）。範囲選択のShiftはこのイベントから読む
     * @param {boolean} moved 閾値を超えて動かしたか
     */
    #onLeftDragEnd(event, moved) {
        if (this.state === InputState.DRAGGING_HANDLE && moved) {
            this.#clearLastVertexPress();
        }
        if (this.state === InputState.MARQUEE_SELECTING && moved) {
            this.#commitMarquee(event);
        }
        if (this.state === InputState.DRAGGING_HANDLE && moved && this.#dragEndpoint && this.#dragSnap) {
            this.#snapAssist.joinDraggedEndpoint(this.#dragEndpoint, this.#dragSnap);
        }
        if (this.state === InputState.ROTATING_SELECTION && this.#isEditOpen && this.#rotateDrag !== null) {
            const originals = this.#rotateDrag.originals;
            this.#rotateDrag = null;
            const currentShapes = this.model.getShapes();
            const entries = [];
            for (const original of originals) {
                const current = currentShapes.find((shape) => shape.id === original.id);
                if (current) {
                    entries.push({ id: current.id, shape: current });
                }
            }
            this.model.replaceShapesKeepingIds(entries);
        }
        this.#endGradientDragIfActive(false);
        this.#endUnderlayDragIfActive(false);
        this.#endAnchorPullIfPulling(moved);
        this.#finishLeftDrag();
    }

    /**
     * 左ドラッグの中断処理（DragTrackerのonCancel：window blur・setMode・abortOngoingOperation・Esc（cancelDraftOrClearSelectionの(1)。拡大縮小・回転・グラデーション・下絵のドラッグ中のみ）による強制中断）。
     * MARQUEE_SELECTINGなら選択矩形を破棄するのみで選択集合は変更しない（確定しない）。
     * SCALING_SELECTIONで閾値超過（beginEdit済み＝#isEditOpen）なら、#finishLeftDragの前に控えのインスタンス（#scaleDrag.originals）を
     * model.replaceShapesKeepingIdsで同じidの位置へ戻して引き始めの形にする（commitEditは前後が同じため記録されない。閾値以前は何も変えていないため戻さない）。
     * ROTATING_SELECTIONで閾値超過（#isEditOpen）なら、#rotateDragをnullにしてから控えのインスタンス（originals）を同じく戻す（回している間の外枠を残さないため控えを先に消す）。
     * DRAGGING_GRADIENT_HANDLE・REDRAWING_GRADIENTで#gradientDrag.activeが真なら、#gradientDragをnullにしてから注入された補助のendGradientDrag(true)で引き始めの値へ戻し、
     * 図形の上から引いて選択を変えていたときは続けて#restoreGradientSelectionで選択も押す前へ戻す
     * （commitEditは前後が同じため記録されない。反映先を控えなかったときは何もしない）。
     * DRAGGING_UNDERLAYで#underlayDrag.activeが真なら、#underlayDragをnullにしてから注入された補助のendUnderlayDrag(true)で引き始めへ戻す（記録しない）。
     * PULLING_ANCHOR_HANDLES（点の切り替え）で#anchorPull.activeが真なら、補助のendAnchorPull()で控えを消す（変化は戻さず、#finishLeftDragで1件として確定される。ヒゲを引くドラッグと同じ）。
     * DRAGGING_HANDLEなら、押下の控え（#vertexPresses）の最後の1件のvertexをnullに戻す（中断した押下はダブルクリックの切り替えにならない）。
     * それ以外（本体ドラッグ・ハンドル変形・ヒゲを引くDRAGGING_BEZIER_HANDLE）は反映済みの変化を取り消さず、#finishLeftDragで1件として確定される（Escは中断に入れず、ヒゲの引きを戻さない）。その後#finishLeftDragで後始末する。
     */
    #onLeftDragCancel() {
        if (this.state === InputState.DRAGGING_HANDLE) {
            this.#clearLastVertexPress();
        }
        if (this.state === InputState.MARQUEE_SELECTING) {
            this.model.clearSelectionRect();
        }
        if (this.state === InputState.SCALING_SELECTION && this.#isEditOpen && this.#scaleDrag !== null) {
            this.#restoreOriginals(this.#scaleDrag.originals);
        }
        if (this.state === InputState.ROTATING_SELECTION && this.#isEditOpen && this.#rotateDrag !== null) {
            const originals = this.#rotateDrag.originals;
            this.#rotateDrag = null;
            this.#restoreOriginals(originals);
        }
        this.#endGradientDragIfActive(true);
        this.#endUnderlayDragIfActive(true);
        if (this.#anchorPull !== null && this.#anchorPull.active) {
            this.#inputAssist.endAnchorPull();
        }
        this.#finishLeftDrag();
    }

    /**
     * 点の切り替えのドラッグの離したときの処理（#onLeftDragEndから、#finishLeftDragの前に呼ぶ）。点の切り替えのドラッグ（#anchorPullがあり状態がPULLING_ANCHOR_HANDLES）でなければ何もしない。
     * 動かさずに離した（movedが偽）なら、補助のretractAnchorAt(図形id, ハンドル名, selects)を呼ぶ（記録は実体の側）。
     * 動かして離した（movedが真）なら、引いていた（activeが真）ときだけ補助のendAnchorPull()を呼ぶ（記録は#finishLeftDragのcommitEdit）。
     * @param {boolean} moved 閾値を超えて動かしたか
     */
    #endAnchorPullIfPulling(moved) {
        const pull = this.#anchorPull;
        if (pull === null || this.state !== InputState.PULLING_ANCHOR_HANDLES) {
            return;
        }
        if (!moved) {
            this.#inputAssist.retractAnchorAt(pull.shapeId, pull.handle, pull.selects);
        } else if (pull.active) {
            this.#inputAssist.endAnchorPull();
        }
    }

    /**
     * グラデーションのドラッグが映していれば（#gradientDrag.activeが真）、#gradientDragを先にnullにしてから注入された補助のendGradientDrag(restore)を1回呼ぶ
     * （#onLeftDragEnd・#onLeftDragCancelから、#finishLeftDragの前に呼ぶ。線の控えを消してから補助が起こす再描画の通知で、引き直しの線が消える）。
     * restoreが真（中断）なら、補助のendGradientDrag(true)の後に#restoreGradientSelectionで図形の上から引いて変えた選択も押す前へ戻す（偽＝離すでは選択を戻さない。置いた図形が選ばれたまま）。
     * グラデーションのドラッグでない・反映先を控えなかった（active偽）ときは何もしない。
     * @param {boolean} restore 偽なら放して確定、真なら中断して引き始めの値（と選択）へ戻す
     */
    #endGradientDragIfActive(restore) {
        const drag = this.#gradientDrag;
        if (drag === null || !drag.active) {
            return;
        }
        this.#gradientDrag = null;
        this.#inputAssist.endGradientDrag(restore);
        if (restore) {
            this.#restoreGradientSelection(drag);
        }
    }

    /**
     * 下絵のドラッグが映していれば（#underlayDrag.activeが真）、#underlayDragを先にnullにしてから注入された補助のendUnderlayDrag(restore)を1回呼ぶ
     * （#onLeftDragEnd・#onLeftDragCancelから、#finishLeftDragの前に呼ぶ）。下絵のドラッグでない・引き始めを控えなかった（active偽）ときは何もしない。履歴の記録はしない。
     * @param {boolean} restore 偽なら放して覚える、真なら中断して引き始めへ戻す
     */
    #endUnderlayDragIfActive(restore) {
        if (this.#underlayDrag === null || !this.#underlayDrag.active) {
            return;
        }
        this.#underlayDrag = null;
        this.#inputAssist.endUnderlayDrag(restore);
    }

    /**
     * 範囲選択を確定する。#onLeftDragEndから、閾値を超えて動かした範囲選択の終了時にのみ呼ばれる。
     * 押下点（#marqueeAnchor）と終了位置（イベントのワールド座標。キャンバス外で離してもキャンバス左上基準で求まる）から
     * 選択矩形を正規化し（**矩形の正規化を行う唯一の箇所**。Modelの選択矩形・描画側では正規化しない）、
     * 変えられる図形（隠れてもロックされてもいない図形）のshape.intersectsRect(minX, minY, maxX, maxY)（ワールド座標・正規化済み）をポリモーフィックに呼んで、
     * 輪郭線が矩形に掛かる図形のidを求め（複合パスは見ず、図形ごとに判定する。複合パスの当たりはクリック・押下・ホバー・カーソルの当たり分類#classifyPointだけ）、選択集合・求めたid・Shiftの有無（event.shiftKey。見るのは終了のイベント＝確定の時点）を
     * SelectionRulesのresolveMarqueeSelectionへ渡し、結果を#applySelectionChangeで反映する。図形種別の分岐は持たない。
     * Shiftなし：選択集合を置き換える（0件なら空集合）。Shiftあり：選択集合へ追加する（重複しない。0件なら選択を変えない）。
     * Modelへの変更通知は選択矩形の破棄と選択集合の置き換えの2回（図形数に比例しない。Shiftありで0件のときは選択の通知なし）。
     * 頂点の選択のモード（今働くツール#effectiveModeがOperationMode.VERTEX。範囲選択を押した時点の値のまま。離した時点ではまだ戻っていない）では、上記の正規化（本メソッド1箇所のみ）の後、
     * VertexHandleRulesのcollectVertexHandlesInRect（変えられる図形のうち選択中の図形の頂点だけ）で範囲に入る頂点の組を集め、選択矩形を破棄してから、
     * 頂点の選択・集めた組・Shiftの有無をSelectionRulesのresolveVertexMarqueeSelectionへ渡し、結果を#applyVertexSelectionChangeで反映して終わる。
     * この枝ではintersectsRect・resolveMarqueeSelectionを呼ばず、図形の選択を変えない。
     * 通知は選択矩形の破棄と頂点の選択の変更（変更がある場合のみ）で、選択モードの枝と同じ最大2回。
     * @param {MouseEvent} event 範囲選択を終了したイベント（通常はmouseup。buttons検知による終了時はmousemove）。Shiftはこのイベントから読む
     */
    #commitMarquee(event) {
        const anchor = this.#marqueeAnchor;
        const end = this.getWorldCoordinate(event);

        const minX = Math.min(anchor.x, end.x);
        const maxX = Math.max(anchor.x, end.x);
        const minY = Math.min(anchor.y, end.y);
        const maxY = Math.max(anchor.y, end.y);

        if (this.#effectiveMode === OperationMode.VERTEX) {
            const handles = collectVertexHandlesInRect(
                this.model.getEditableShapes(),
                this.model.getSelectedIds(),
                minX,
                minY,
                maxX,
                maxY,
            );
            this.model.clearSelectionRect();
            this.#applyVertexSelectionChange(
                resolveVertexMarqueeSelection(this.model.getSelectedVertices(), handles, Boolean(event.shiftKey)),
            );
            return;
        }

        const ids = this.model
            .getEditableShapes()
            .filter((shape) => shape.intersectsRect(minX, minY, maxX, maxY))
            .map((shape) => shape.id);

        this.model.clearSelectionRect();
        this.#applySelectionChange(
            resolveMarqueeSelection(this.model.getSelectedIds(), ids, Boolean(event.shiftKey)),
            Boolean(event.shiftKey),
        );
    }

    /**
     * 選択の規則（SelectionRules）が返した結果をModelへ反映する（受け渡しのみ。判定は持たない）。
     * 利用者が選ぶ・外す操作の入口（model.setSelectionByUser）へ渡す。
     * 第2引数は、呼び出し側が選択の規則へ渡したShiftの値で、フォルダを選んでいる状態を「選び直す／足す」の区別としてそのまま渡す。
     * @param {import('../../common/core/SelectionRules.js').SelectionChange|null} change nullなら何もしない、'clear'ならsetSelectionByUser([], { additive })、'set'ならsetSelectionByUser(change.ids, { additive })
     * @param {boolean} additive 呼び出し側が選択の規則へ渡したShiftの値（足す操作か）
     */
    #applySelectionChange(change, additive) {
        if (change === null) {
            return;
        }
        this.model.setSelectionByUser(change.type === 'clear' ? [] : change.ids, { additive });
    }

    /**
     * 頂点の選択の規則（SelectionRulesの頂点用の関数）が返した結果をModelへ反映する（受け渡しのみ。判定は持たない）。
     * @param {import('../../common/core/SelectionRules.js').VertexSelectionChange} change nullなら何もしない、'clear'ならclearSelectedVertices()、'set'ならsetSelectedVertices(change.vertices)
     */
    #applyVertexSelectionChange(change) {
        if (change === null) {
            return;
        }
        if (change.type === 'clear') {
            this.model.clearSelectedVertices();
            return;
        }
        this.model.setSelectedVertices(change.vertices);
    }

    /**
     * 左ドラッグの終了・中断時の後始末（#onLeftDragEnd・#onLeftDragCancelから呼ばれる）。
     * IDLE状態へ戻し、作業用フィールド（activeHandle・activeShapeId・#moveOrigin・#appliedMoveDelta・#unitSnapMoveReference・#marqueeAnchor・#unitSnapHandleOrigin・#scaleDrag・#rotateDrag・#gradientDrag・#underlayDrag・#bezierHandleDrag・#anchorPull）をnullに、#vertexDragOriginsを空配列に、#duplicateOnMoveをfalseにして、
     * カーソルの形の判定し直しを要求する（#requestPointerRefresh）。ドラッグ中に反映した変更（頂点・位置）はここでは取り消さない（拡大縮小・回転の中断だけは呼び出し前の#onLeftDragCancelで引き始めの形に戻してある。回転の離す・中断は呼び出し前に#rotateDragを消して図形の差し替えを通知済み）。
     * 範囲選択の確定・選択矩形の破棄は呼び出し前に済ませること。click抑止フラグの管理はDragTrackerが担う。
     * 冒頭で、#isEditOpenが立っていれば（閾値超過時にbeginEdit()済みの移動・変形・拡大縮小・回転・ヒゲを引く・グラデーションのドラッグと、押した時点にbeginEdit()済みの区間を押して点を入れたドラッグ
     * （点を入れてから離す・中断するまでが1件。引かずに離しても1件）。下絵のドラッグは編集操作として伝えないため含まない）記録先のcommitEdit()を呼んで下ろす
     * （編集操作の終了・中断の共通の確定箇所。拡大縮小・回転以外の中断で残った変化も1件として記録される。拡大縮小・回転の中断は呼び出し前に引き始めの形へ戻してあり、
     * 結果が開始前と同一なら記録先は記録しない）。
     * 確定の後、#resetSnapState()で吸い付きの作業用フィールド（#dragEndpoint・#dragSnapを含む）と表示を消す。
     */
    #finishLeftDrag() {
        if (this.#isEditOpen) {
            this.#editRecorder.commitEdit();
            this.#isEditOpen = false;
        }
        this.#resetSnapState();
        this.#unitSnapHandleOrigin = null;
        this.#vertexDragOrigins = [];
        this.state = InputState.IDLE;
        this.activeHandle = null;
        this.activeShapeId = null;
        this.#moveOrigin = null;
        this.#appliedMoveDelta = null;
        this.#unitSnapMoveReference = null;
        this.#duplicateOnMove = false;
        this.#marqueeAnchor = null;
        this.#scaleDrag = null;
        this.#rotateDrag = null;
        this.#gradientDrag = null;
        this.#underlayDrag = null;
        this.#bezierHandleDrag = null;
        this.#anchorPull = null;
        this.#requestPointerRefresh();
    }

    // ---- パン（中ボタンドラッグ・スペース＋左ドラッグ・キャンバス移動モード） ----

    /**
     * パンのドラッグを開始する。handleMouseDownから呼ばれる。
     * DragTrackerのセッションを閾値0・click抑止'always'（左ボタンのパン後のclickは移動の有無によらず抑止。
     * 中ボタンはDragTracker側の規則によりclick抑止しない）で開始し、パン中フラグを立て、
     * 選択モード中のホバー表示が古いまま残らないようホバー状態をクリアして、カーソルをgrabbingにする。
     * 追従（onMove）では現在位置と直前位置の差分（スクリーン座標。キャンバス外でもキャンバス左上基準）を
     * ViewTransform.panBy()へ渡す（再描画通知は同クラスが担う）。開始ボタンの解放（onEnd）・
     * blur/setMode/abortOngoingOperationによる中断（onCancel）で#finishPan()する。
     * InputState（DRAWING状態）・作成途中図形には触れない。
     * DragTrackerがセッション中で開始できなかった場合は何もしない。
     * 開始できたときは吸い付きの表示の点もmodel.clearSnapPoint()で消す（パン中は表示が古くなるため）。
     * DRAWINGの#drawEndSnapは作成途中の図形の終点と対応させるため残す（表示だけを消す）。
     * @param {MouseEvent} event パンを開始したmousedownイベント
     */
    #beginPan(event) {
        const started = this.#drag.begin(
            event,
            {
                onMove: (e, screen, prevScreen) =>
                    this.viewTransform.panBy(screen.x - prevScreen.x, screen.y - prevScreen.y),
                onEnd: () => this.#finishPan(),
                onCancel: () => this.#finishPan(),
            },
            { threshold: 0, suppressClick: 'always' },
        );
        if (!started) {
            return;
        }

        this.#isPanning = true;
        this.model.clearHovered();
        this.model.clearSnapPoint();
        this.#updateCursor();
    }

    /**
     * パンの終了処理。DragTrackerのonEnd（開始ボタンの解放）・onCancel（blur・setMode・abortOngoingOperationによる中断）から呼ばれる。
     * パン中フラグを解除し、カーソルの形の判定し直しを要求する（#requestPointerRefresh。click抑止フラグの管理はDragTrackerが担う）。
     */
    #finishPan() {
        this.#isPanning = false;
        this.#requestPointerRefresh();
    }

    /**
     * handleKeyDownから委譲されるSpaceキー押下の処理。
     * テキスト入力中（isTextInputElement）、またはSpaceを部品に譲る要素（isSpaceYieldedElement。
     * checkbox・colorのinputとON/OFFのボタン）にフォーカスがあるなら、文字入力・部品の操作を妨げないため何もしない（preventDefaultもしない）。
     * それ以外はpreventDefault()（ページスクロール、およびフォーカス中のボタンのスペース押下による誤クリックの抑止）し、
     * 初回押下時のみスペース押下状態にして、点が入る位置の印を消し（押せばパンになるため）、カーソルの形の判定し直しを要求する（#requestPointerRefresh。キーリピートでは状態を二重に変えない）。
     * @param {KeyboardEvent} event
     */
    #handleSpaceKeyDown(event) {
        if (isTextInputElement(document.activeElement) || isSpaceYieldedElement(document.activeElement)) {
            return;
        }

        event.preventDefault();

        if (this.#isSpacePressed) {
            return;
        }

        this.#isSpacePressed = true;
        this.#setInsertionMarker(null);
        this.#requestPointerRefresh();
    }

    // ---- 当たり分類 ----

    /**
     * 指定位置の当たり分類を行う。ホバー（handleMouseMove）・押下（handleMouseDown）・クリック（handleClick）・
     * カーソル形状（#updateCursor）で共通に用いる（クリック時に古いホバー状態へ依存しないため）。
     * 規則の正本はPointHitRules.classifyPointHit。本メソッドはモデルの変えられる図形の配列（getEditableShapes。隠れた・ロックされた図形は当たらず素通りになる）・選択中かの照会・座標・許容誤差を渡して結果を返すだけで、
     * 図形のメソッド（hitTest・hitTestHandle・hitTestFill）を直接呼ばない。規則の要約：
     * ・ハンドル：選択集合の図形を対象に、図形配列の後ろ（前面）から最初に当たった頂点のハンドル（頂点でないハンドルは当たりにせず、奥の図形へ進む）。
     * ・本体：選択集合の図形の輪郭を手前優先で優先し、なければ手前から輪郭または塗った内側（選択集合の内側を優先しない）。
     *   塗った内側を当たりに含めるかは、注入された照会（#isFillHitExcluded）の否定をそのまま渡して決める（含めないときは輪郭だけ）。
     * ・ハンドルを当たりに含めるのは、今働くツール（#effectiveMode）が頂点の選択のときだけ（includeHandles。選択モードでは含めず、handleは常にnull）。
     * ・複合パスの中の図形の塗った内側は、第8引数にmodel.getCompoundPaths()を渡して規則（PointHitRules・CompoundPathRules）に判定させる（穴は素通り）。
     * ・切り抜かれる図形は見えている所だけで当たる（第9引数にmodel.getClipLayers()を渡す。見えていない所は素通り）。
     * 許容誤差は#getWorldHitTolerance()（画面上hitTolerance pxのワールド換算値）。
     * @param {{x: number, y: number}} point 判定位置（ワールド座標）
     * @returns {PointHit} 当たり分類の結果（handle・bodyIdともnullなら空白）
     */
    #classifyPoint(point) {
        return classifyPointHit(
            this.model.getEditableShapes(),
            (id) => this.model.isSelected(id),
            point.x,
            point.y,
            this.#getWorldHitTolerance(),
            !this.#isFillHitExcluded(),
            this.#effectiveMode === OperationMode.VERTEX,
            this.model.getCompoundPaths(),
            this.model.getClipLayers()
        );
    }

    /**
     * 指定位置のペンのAltの入口用の当たり分類を行う（受け渡しのみ。規則の正本はPointHitRules.classifyPenAltPointHit）。
     * モデルの変えられる図形の配列（getEditableShapes）・選択中かの照会・座標・許容誤差（#getWorldHitTolerance）・切り抜きの層（model.getClipLayers()）を渡して結果を返すだけ。
     * 選択中かの照会には常に「何も選んでいない」を渡す（作成モードの選択集合の有無で当たりを変えないため）。点は選んでいない図形のものも対象、区間は輪郭だけ。#classifyPointと違い操作モードは見ない。
     * @param {{x: number, y: number}} point 判定位置（ワールド座標）
     * @returns {PointHit} 当たり分類の結果（handleが点、bodyIdが区間。ともにnullなら空白）
     */
    #classifyPenAltPoint(point) {
        return classifyPenAltPointHit(
            this.model.getEditableShapes(),
            () => false,
            point.x,
            point.y,
            this.#getWorldHitTolerance(),
            this.model.getClipLayers(),
        );
    }

    /**
     * 指定位置の塗りつぶしツールの当たりを求める（受け渡しのみ。規則の正本はPointHitRules.findFillToolHit。ホバーとクリックが同じ入口を呼ぶので食い違わない）。
     * 見えている図形（model.getVisibleShapes。ロックされた図形を含む）・変えられる図形（model.getEditableShapes）・座標・許容誤差（#getWorldHitTolerance）・
     * 塗った内側を含めるか（#isFillHitExcludedの否定）・複合パス（model.getCompoundPaths()）・切り抜きの層（model.getClipLayers()）を渡して結果を返すだけ。
     * 選択集合は見ない（優先しない）。
     * @param {{x: number, y: number}} point 判定位置（ワールド座標）
     * @returns {import('../../common/core/PointHitRules.js').FillToolHit | null} 当たり（bodyIdはホバーの強調、targetIdは塗る・変える・拾う先）。当たらない・変えられない図形ならnull
     */
    #findFillToolHit(point) {
        return findFillToolHit(
            this.model.getVisibleShapes(),
            this.model.getEditableShapes(),
            point.x,
            point.y,
            this.#getWorldHitTolerance(),
            !this.#isFillHitExcluded(),
            this.model.getCompoundPaths(),
            this.model.getClipLayers(),
        );
    }

    /**
     * 塗りつぶしツールのモードの左ボタンの押下。DragTrackerのセッション（threshold: DRAG_START_THRESHOLD・suppressClick: 'whenMoved'）だけを始め、状態・選択・図形は変えない
     * （コールバックは何もしない。ペンの押したまま引く操作の押下#beginPenPressと同じ形）。閾値を超えて引いた後のclickは抑止され、何も塗られない（範囲選択にもならない）。
     * 動かさずに離せば続くclickをhandleClickが解釈する。
     * 離す・中断するときは、押している間の控え（修飾キー）で決まっていた形を判定し直す（#requestPointerRefresh）。
     * @param {MouseEvent} event ドラッグを開始したmousedownイベント
     */
    #beginFillPress(event) {
        this.#drag.begin(
            event,
            {
                onEnd: () => this.#requestPointerRefresh(),
                onCancel: () => this.#requestPointerRefresh(),
            },
            { threshold: DRAG_START_THRESHOLD, suppressClick: 'whenMoved' },
        );
    }

    // ---- 座標取得 ----

    /**
     * マウスイベントから、キャンバス左上基準のスクリーン座標（CSSピクセル）を取得する。
     * CSSズームによる表示位置のずれを吸収する。ワールド座標が必要な場合はgetWorldCoordinateを用いる。
     * キャンバス外のイベントに対しても、キャンバス左上基準の座標を返す。
     * @param {MouseEvent} event
     * @returns {{x: number, y: number}} スクリーン座標
     */
    getScreenCoordinate(event) {
        return toCanvasScreenPoint(this.canvas, event);
    }

    /**
     * マウスイベントから、図形データが扱うワールド座標を取得する。
     * getScreenCoordinateで得たスクリーン座標をViewTransform.screenToWorldで逆変換するのみ（変換式は持たない）。
     * @param {MouseEvent} event
     * @returns {{x: number, y: number}} ワールド座標
     */
    getWorldCoordinate(event) {
        const { x, y } = this.getScreenCoordinate(event);
        return this.viewTransform.screenToWorld(x, y);
    }

    /**
     * 当たり判定の許容誤差（画面上hitTolerance px）を、現在の表示倍率でワールド長へ換算して返す。
     * hitTest/hitTestHandleの第3引数に用いる。
     * @returns {number} ワールド座標系での許容誤差
     */
    #getWorldHitTolerance() {
        return this.viewTransform.screenLengthToWorld(this.hitTolerance);
    }

    // ---- カーソル形状 ----

    /**
     * 現在の入力状態と照会の結果を場面の規則（CursorSceneRules.resolveCursorScene）へ渡し、得た場面を形の表（CursorShapeRules.resolveSceneCursor）で今の形にして、
     * 場面と今の形を注入された補助（resolveCursorValue。絵があれば絵の値の後ろに今の形をつないだ値、無ければ今の形のまま）へ渡して得たCSS cursorの値を、
     * 前に当てた値と違うときだけキャンバス要素へ当てる（ブラウザが値の書き方を変えるので、要素から読まずに#appliedCursorへ控える）。
     * 場面の条件も形の表も本クラスは持たず、渡す材料を集めるだけ。DOMへの適用は本クラスが担う。
     * probeは待機中のカーソル位置の照会の結果で、#updateIdlePointerだけが渡す（引数なしは当たり不明。どの照会も渡らず、パン・スペース・待ち受け・状態だけで決まる）。
     * 塗りつぶしツールのモード（OperationMode.FILL）の動作（fillAction）は位置・当たりによらないので、probeでなく#pointerModifiersから
     * resolveFillClickActionで毎回求める（引数なしで呼ばれたとき＝押している間・当たり不明のときも同じ控えから決まり、押している間は押した時点の形のまま）。
     * 線を引いている途中（#isDrawingLine）は、補助のresolveDrawnLineClickAction(#drawEndSnap)の結果の種類を`lineClick`として渡す（付いてくる線の先と#drawEndSnapから決まる）。
     * フリーハンドで引いている間（DRAWING_FREEHAND）は、補助のresolveFreehandEndAction(#drawStartSnap, #drawEndSnap)の結果（'close'・'join'・null）を`lineClick`として渡す。
     * ドラッグ中の控え（drag）は、拡大縮小で引いているハンドル（#scaleDrag）・回転で押した角と今当てている角度（#rotateDrag。外枠を傾ける控えと同じ値）・下絵のドラッグで押した所（#underlayDrag）・
     * 複製するか（#duplicateOnMove）・点の切り替えが押した時点で成り立つか（#anchorPull.converts。控えが無いときは真）・端点のハンドルを引いて今つながる相手があるか
     * （DRAGGING_HANDLEのとき、補助のcanJoinDraggedEndpoint(#dragEndpoint, #dragSnap)）を渡す。
     * ペンの押したまま引く操作の間（#penPressがある）は、押した時点の場面（#penPress.scene）をheldSceneとして渡す。
     * 材料を集めて場面を決める部分は#resolveCursorSceneにある（押下の時点の場面を控えるためにも使う。線を引いている途中の「一度外れたか」の控え#hasLeftLastPointもそこで更新する）。
     * @param {{press?: Object|null, underlayTarget?: Object|null}|null} [probe=null]
     *     待機中のカーソル位置の照会の結果（press＝押したら始まること、underlayTarget＝下絵の当たり。省略は不明）
     */
    #updateCursor(probe = null) {
        const scene = this.#resolveCursorScene(probe);
        const cursor = this.#inputAssist.resolveCursorValue(scene, resolveSceneCursor(scene));
        if (cursor !== this.#appliedCursor) {
            this.canvas.style.cursor = cursor;
            this.#appliedCursor = cursor;
        }
    }

    /**
     * カーソルの形の判定し直しを、注入された補助（requestPointerRefresh。実体は次の描画フレームに1回へまとめる）へ要求する。
     * 引数なしの#updateCursor()（当たり不明の場面）を直接当てると、カーソルの下の場面と違う形（一瞬の矢印など）が出るため、
     * 操作の終わり・モードの切り替えなどはここから要求し、フレームが来るまでは前の形のまま置く。
     * ドラッグ・パン中（#drag.isActive()）はrefreshPointerが何もせず返るので、その間に呼ばれた場合（ペン・フリーハンドの途中のSpaceなど）は従来どおり#updateCursor()も呼ぶ。
     * ドラッグ・パンを始める所（#beginLeftDrag・#onLeftDragStart・#beginPan）とコンストラクタは、その場で#updateCursor()を呼ぶのでここは通らない。
     */
    #requestPointerRefresh() {
        if (this.#drag.isActive()) {
            this.#updateCursor();
        }
        this.#inputAssist.requestPointerRefresh();
    }

    /**
     * 今の入力の控えと照会の結果（probe）から、カーソルの場面を規則（resolveCursorScene）で1つ決めて返す（DOMには触れない）。
     * #updateCursorと#beginPenPress（押した時点の場面の控え）だけが呼ぶ。渡す材料の意味は#updateCursorのJSDocのとおり。
     * 線を引いている途中の枝では、lineClickを求めた直後に#hasLeftLastPointをCursorSceneRules.resolveHasLeftLastPointで更新し、規則へhasLeftLastPointとして渡す
     * （「終える」は最後に点を打った後に一度外れて戻ったときだけ場面にする。クリックの処理はこの控えを見ない）。
     * @param {{press?: Object|null, underlayTarget?: Object|null}|null} probe 待機中のカーソル位置の照会の結果（nullは不明）
     * @returns {Object} 場面（CursorScene。{ name, tool, handle, corner, angle }）
     */
    #resolveCursorScene(probe) {
        const dragging = this.#isLeftDragState();
        let lineClick = null;
        if (this.state === InputState.DRAWING_FREEHAND) {
            lineClick = this.#snapAssist.resolveFreehandEndAction(this.#drawStartSnap, this.#drawEndSnap);
        } else if (this.#isDrawingLine()) {
            lineClick = this.#snapAssist.resolveDrawnLineClickAction(this.#drawEndSnap)?.action ?? null;
            this.#hasLeftLastPoint = resolveHasLeftLastPoint(this.#hasLeftLastPoint, lineClick);
        }
        return resolveCursorScene({
            isPanning: this.#isPanning,
            isSpacePressed: this.#isSpacePressed,
            isLeftDragState: dragging,
            mode: this.#effectiveMode,
            state: this.state,
            tool: this.currentShapeType,
            isPickingShape: () => this.#inputAssist.isPickingShape(),
            press: probe?.press ?? null,
            underlayTarget: probe?.underlayTarget ?? null,
            fillAction: this.#effectiveMode === OperationMode.FILL
                ? resolveFillClickAction(this.#pointerModifiers.shift, this.#pointerModifiers.alt)
                : null,
            lineClick,
            hasLeftLastPoint: this.#hasLeftLastPoint,
            drag: {
                handle: this.#scaleDrag !== null ? this.#scaleDrag.handle : null,
                corner: this.#rotateDrag !== null ? this.#rotateDrag.corner : null,
                angle: this.#rotateDrag !== null ? this.#rotateDrag.angle : 0,
                underlayTarget: this.#underlayDrag !== null ? this.#underlayDrag.target : null,
                duplicates: this.#duplicateOnMove,
                converts: this.#anchorPull !== null ? this.#anchorPull.converts : true,
                joins: this.state === InputState.DRAGGING_HANDLE && this.#snapAssist.canJoinDraggedEndpoint(this.#dragEndpoint, this.#dragSnap),
            },
            heldScene: this.#penPress !== null ? this.#penPress.scene : null,
        });
    }
}
