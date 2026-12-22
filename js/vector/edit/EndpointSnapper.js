/**
 * 責務: 吸い付きの照会（結合する吸い付き・吸い付くだけ）と、吸い付いた端点での描き足し・結合・閉じる操作、ペン・曲線のツールで続けて引く線の付いてくる先を動かす・点を打つ・最後の点を消す・終える操作、
 * ペンの押したまま引く押下の手順（始める・見せる・確定する・取りやめる）、フリーハンドの跡を当てはめた線の確定のモデルへの反映と、終えた結果の線を選ぶことを、規則（`shapes/EndpointSnapRules`・`shapes/PathJoinRules`・`shapes/VertexSnapRules`・`shapes/DrawnLinePressRules`・`shapes/FreehandRules`）に従って行う手順を担う。
 * 吸い付くだけの結果は結合として扱わない関門`#toUsableSnap`を持つ。DOMに触れない。
 */
import {
    SNAP_TOLERANCE_SCREEN_PX,
    isSnapDrawShapeType,
    resolveEndpointHandle,
    findSnapTarget,
    isDrawnStartSnap,
    findDrawnLineSnapTarget,
    findFreehandSnapTarget
} from '../shapes/EndpointSnapRules.js';
import {
    JOIN_TOLERANCE_SCREEN_PX,
    planDrawnLineJoin,
    planEndpointDragJoin,
    isDrawnLineShape,
    addDrawnPoint,
    removeLastDrawnPoint,
    moveDrawnTip,
    buildFinishedDrawnLine,
    getLastDrawnPoint,
    isOnLastDrawnPoint,
    canCloseDrawnLine,
    acceptsDrawnHandleDrag,
    applyDrawnLinePress,
    getDrawnTip,
    isDrawnLineTool,
    listDrawnPointHandleNames,
    lineEndpointHandleOf
} from '../../common/shapes/PathJoinRules.js';
import { DRAWN_LINE_PRESS_ACTION, resolveDrawnLinePress } from '../../common/shapes/DrawnLinePressRules.js';
import {
    isVertexSnap,
    findVertexSnapTarget,
    chooseSnapTarget,
    isVertexSnapDrawStartShapeType,
    isVertexSnapDrawEndShapeType
} from '../shapes/VertexSnapRules.js';
import { isFreehandTool, resolveFreehandFitLengths, buildFreehandPath, buildFreehandClosedPath } from '../../common/shapes/FreehandRules.js';

/**
 * ペンの押下の種類（`beginDrawnLinePress`の結果）。`InputTracker`は`anchor`・`withHandles`だけを読み、ほかは不透明に`EndpointSnapper`へ渡し返す。
 * `withHandles`が偽（最後の点の上で押す`FINISH`）なら、`InputTracker`はヒゲを見せない（当たらないヒゲを見せない）。
 * @typedef {Object} DrawnLinePress
 * @property {string} action `DRAWN_LINE_PRESS_ACTION`の値（`DrawnLinePressRules`が決める。`InputTracker`は読まない）
 * @property {boolean} withHandles 押したまま引いたときにヒゲを引く・見せるか（`FINISH`なら偽）
 * @property {{x: number, y: number}|null} anchor ヒゲの根元（作成途中の線の付いてくる線の先`T`＝押した所。吸い付き・丸め済み）
 * @property {Object|null} joinTarget つながる押下のときの、押した端点の吸い付き（不透明な値）。それ以外はnull
 * @property {string} tool ツールの種類（不透明な値）
 * @property {Object} draft 押した時点の作成途中の線（不透明な値。取りやめで戻す先）
 */

/**
 * 吸い付きの照会（結合する吸い付き・吸い付くだけ）と、吸い付いた端点での描き足し・結合・閉じる操作の反映と、フリーハンドの跡を当てはめた線の確定を行うクラス。
 * `VectorEditorSetup`が生成して`InputTracker`へ注入する（`InputTracker`は注入されたものを呼ぶだけ）。
 *
 * 依存の制約:
 *   - importは`../shapes/EndpointSnapRules.js`・`../../common/shapes/PathJoinRules.js`・`../shapes/VertexSnapRules.js`・`../../common/shapes/DrawnLinePressRules.js`・`../../common/shapes/FreehandRules.js`のみ（`edit/`の例外）。
 *     VectorModel・HistoryManagerはimportせず、インスタンスを注入で受け取る。`model`は`getShapes`（変えられなくなった図形の判定だけ）・`getEditableShapes`・`getDraftShape`・`cancelDraft`・`replaceShape`・`replaceDraft`・`commitDraft`・`setSelection`（終えた結果の線を選ぶ）・`startDraft`（フリーハンドの確定の前の仮の作成途中の図形だけ）のみ使う（`updateDraft`は使わない）。
 *   - InputTrackerには依存しない。DOMに触れない。
 *   - 省ける注入`applyNewShapeFillGradient(shapeId)`は、`#commitDrawnShape`が`commitDraft`の直後・`commitEdit`の前に確定した図形のidで1回呼ぶ（`VectorEditorSetup`が`ShapeStyleEditor.applyNewShapeFillGradient`をつなぐ。今の塗りのグラデーションの置き方はここでは知らない）。
 *   - 吸い付く先・結合の対象は変えられる図形（`model.getEditableShapes()`）だけ。隠れている・ロックされている図形の端点・頂点には吸い付かず、結合・描き足しもしない。
 *   - 吸い付くだけ（`VertexSnap`）は結合に使わない。`#toUsableSnap`が`null`と同じに扱うため、`commitDrawnLine`・`clickDrawnLine`・`finishDrawnLine`・`joinDraggedEndpoint`では結合・描き足し・閉じるにならない。
 *   - 図形種別の分岐・図形固有のプロパティ名・idの形式・操作モードの知識を持たない（読むのは共通プロパティ`id`のみ）。
 *   - `try/catch`を持たない。
 *
 * 吸い付きと記録の時点: 吸い付きは座標（と結合の相手）を決めるだけで、それ自体は別の編集操作にならない。
 *   記録の時点は吸い付きの有無で変わらず、頂点のドラッグは閾値超過の`beginEdit`から`InputTracker`の`#finishLeftDrag`の`commitEdit`まで、
 *   線を引くのは終えるとき（`#reflectDrawnJoin`・`#commitDrawnShape`）、弧・矩形・円は`commitDraft`の前後（`InputTracker`）。
 *
 * 吸い付きを使う場面と持たないもの:
 *   - 吸い付きを使うのは、図形作成モードの描き始め・2つ目の点・線を引いている途中、頂点のハンドルのドラッグだけ（`InputTracker`の呼び出し箇所）。
 *     フリーハンドは、押した時点（`findDrawStartSnap`。結合する吸い付きだけ）・引いている間と離した時点（`findFreehandSnap`。端点と、一度離れたあとの始点）で吸い付く。吸い付くだけ（ほかの図形の頂点）は使わない。
 *   - 持たないもの: 結合する吸い付き（端点への吸い付き）の対象を広げること、選択（`V`）の本体のドラッグ・外枠のハンドルの拡大縮小・回転・矢印キー・位置の数値入力での吸い付き、
 *     区間の上（線の途中）・図形の中心（円・弧の中心を除く）・外枠の角・グリッドの交点への吸い付き、吸い付く先を示す線（ガイド）の表示、
 *     吸い付きのオン・オフの切り替え・吸い付く距離の設定、分割した直後の重なった端の点を結合させずに動かす特別な扱い、
 *     描き始めが端点のときの、その線の頂点への吸い付くだけ（`findDrawnLinePointSnap`は描き始めの線の点を候補にしない）。
 *   - 描いている間に元の線を含めた結合後の形を見せる仕組みを持たない（結合は終えるときの`#reflectDrawnJoin`で初めてモデルへ反映する）。
 *   - 線を引く手順は、`Enter`や`Ctrl`＋クリックでの線の終了・線を引いている途中の「やり直し」で点を戻す仕組みを持たない
 *     （点を戻すのは取り消しの`removeDrawnLinePoint`。やり直しは`InputTracker.abortOngoingOperation`が作成途中の線を捨てる）。
 *     ドラッグによるフリーハンドの線は`commitFreehandLine`が、当てはめた結果を、吸い付きに応じて閉じる・描き足す・つなぐ・開いた新しいパスとして確定する。
 *
 * 前提（呼び出し側の責務）:
 *   - `commitDrawnLine`は作成途中の線があるときに呼ぶ。`commitFreehandLine`は作成途中の図形が無いときに呼ぶ（仮の作成途中の図形を自分で作って確定する。吸い付きは省いてよく、省くと吸い付きなし）。
 *   - 線を引く手順のメソッド（`findDrawnLineSnap`・`getDrawnLineLastPoint`・`moveDrawnLineTip`・`clickDrawnLine`・`finishDrawnLine`・`removeDrawnLinePoint`）は、
 *     作成途中の線があるとき（`isDrawingLine()`が真のとき）に呼ぶ。
 *   - 押下の手順は`acceptsDrawnLinePress`が真のツールだけ、`beginDrawnLinePress`（押した時点）→`previewDrawnLinePress`（引いている間。何度でも）→
 *     `finishDrawnLinePress`（離したとき）か`cancelDrawnLinePress`（中断）の順に呼ぶ。待機から押すときは、呼び出し側が描き始めの作成途中の線を作った後で`beginDrawnLinePress`を呼ぶ。
 *   - ヒゲの値（`handles`・`startHandle`）は、押したまま引くペンだけが非`null`で渡す。ツールの種類による扱いの違いは`PathJoinRules`が持つ（ここでは値をそのまま渡す）。
 *   - `joinDraggedEndpoint`は呼び出し側が開いた編集操作の中で、選択モードのときに呼ぶ（記録の確定も呼び出し側）。
 *   - 新しい照会（`findDrawStartSnap`・`findDrawEndSnap`・`findDrawnLinePointSnap`・`findFreehandSnap`・`findVertexDragSnap`・`isVertexSnap`・`isDrawnLineTool`・`getDrawnLineAnchorSource`）は`InputTracker`が呼ぶ。
 *     `findDrawnLinePointSnap`は作成途中の線があるときに呼ぶ（無ければ`null`）。
 *
 * 通知の回数（照会）: 押したら・離したらどうなるかの照会（`resolveDrawnLineClickAction`・`isExtendingSnap`・`resolveFreehandEndAction`・`canJoinDraggedEndpoint`）、新しい照会・`isVertexSnap`・`isDrawnLineTool`・`isFreehandTool`・`getDrawnLineAnchorSource`・`findFreehandSnap`・今の照会（`findDrawSnap`・`findDragSnap`・`findDrawnLineSnap`）はモデル・記録先を変えず、通知しない。
 *
 * 通知の回数: `commitDrawnLine`は`cancelDraft`（1回）と`replaceShape`（1回）と、確定したときの`setSelection`（1回。計画が`null`のときは加わらない）。`joinDraggedEndpoint`は`replaceShape`（1回）。
 *   `clickDrawnLine`は点を打つとき`replaceDraft`（1回）、閉じるとき`replaceDraft`と`commitDraft`（各1回）と`setSelection`（1回）、つながって終えるとき`commitDrawnLine`と同じ。
 *   開いたまま終えるときは`finishDrawnLine(startSnap)`に任せるため、下の`finishDrawnLine`の行と同じ（吸い付きなしなら`replaceDraft`と`commitDraft`と`setSelection`、描き始めが端点なら`cancelDraft`と`replaceShape`と`setSelection`、打った点が始点だけなら`cancelDraft`のみ）。
 *   `finishDrawnLine`は点が始点だけのとき`cancelDraft`（1回）、吸い付きなしで終えるとき`replaceDraft`と`commitDraft`（各1回）と`setSelection`（1回）、描き始めが端点のとき`cancelDraft`と`replaceShape`（各1回）と`setSelection`（1回。計画が`null`のときは`cancelDraft`のみ）。
 *   `removeDrawnLinePoint`は`replaceDraft`（1回）または`cancelDraft`（1回）。
 *   `moveDrawnLineTip`は`replaceDraft`（1回。作成途中の線が続けて引く線の形でなければ何も呼ばない）。
 *   `commitFreehandLine`は、閉じる・吸い付きなしのとき`startDraft`・`replaceDraft`・`commitDraft`・`setSelection`の各1回（記録は1件）、
 *   描き足し・つなぐときは`replaceShape`・`setSelection`の各1回（記録は1件。作成途中の図形が無いので`cancelDraft`は何もしない）、作れないときは0回。
 *   `previewDrawnLinePress`・`cancelDrawnLinePress`は`replaceDraft`（各1回。記録しない）。`finishDrawnLinePress`は`start`・`addPoint`で`replaceDraft`（1回）、
 *   `close`で`replaceDraft`と`commitDraft`（各1回）と`setSelection`（1回）、`join`で`commitDrawnLine`と同じ、`finish`で`finishDrawnLine`と同じ。記録は確定の1件だけ。
 *
 * 終えた結果の選択: 線を終える2つの共通の手順（`#commitDrawnShape`・`#reflectDrawnJoin`。`commitFreehandLine`はどちらも通る）は、記録の確定（`commitEdit`）の後に結果の図形だけを`model.setSelection([id], { keepsCollapsed: true })`で選ぶ
 *   （作成モードのペン・曲線のツール・フリーハンドで描いたパスを選んだままにするため。記録の中身は変わらない）。四角・円・弧は`InputTracker`が`commitDraft`を直接呼ぶためここを通らず、何も選ばない。
 */
export class EndpointSnapper {
    /**
     * 図形一式と作成途中の図形を保持するモデル。
     * @type {import('../../common/core/VectorModel.js').VectorModel}
     */
    #model;

    /**
     * 編集操作の開始・確定を受け取る記録先（実体はVectorEditorSetupが注入するHistoryManager）。
     * @type {import('./ShapeInserter.js').EditRecorder}
     */
    #editRecorder;

    /**
     * 画面上の長さをワールド座標の長さへ換算する注入関数。呼び出しのたびに使う。
     * @type {(length: number) => number}
     */
    #screenLengthToWorld;

    /**
     * フリーハンドの精度（画面上のpx）を返す注入関数。確定のたびに使う。省かれたときは`undefined`。
     * @type {(() => number)|undefined}
     */
    #getFreehandTolerance;

    /**
     * 描き終えた図形のidを受け取り、今の塗りのグラデーションを置く注入関数（実体はShapeStyleEditor）。省かれたときは何もしない関数。
     * @type {(shapeId: string) => void}
     */
    #applyNewShapeFillGradient;

    /**
     * @param {Object} deps - 依存オブジェクト
     * @param {import('../../common/core/VectorModel.js').VectorModel} deps.model - 図形一式と作成途中の図形を保持するモデル
     * @param {import('./ShapeInserter.js').EditRecorder} deps.editRecorder - 編集操作の記録先（実体はHistoryManager）
     * @param {(length: number) => number} deps.screenLengthToWorld - 画面上の長さ→ワールド座標の長さの換算関数
     * @param {() => number} [deps.getFreehandTolerance] - フリーハンドの精度（当てはめの許容誤差。画面上のpx）を呼び出しのたびに返す関数。
     *     省くと許容誤差が数でなくなり、当てはめが`null`になって線を作らない（`commitFreehandLine`が`false`）
     * @param {(shapeId: string) => void} [deps.applyNewShapeFillGradient] - 描き終えた図形のidを渡して今の塗りのグラデーションを置かせる関数（`#commitDrawnShape`の編集操作の中で1回呼ぶ）。省くと何もしない
     */
    constructor({ model, editRecorder, screenLengthToWorld, getFreehandTolerance, applyNewShapeFillGradient }) {
        this.#model = model;
        this.#editRecorder = editRecorder;
        this.#screenLengthToWorld = screenLengthToWorld;
        this.#getFreehandTolerance = getFreehandTolerance;
        this.#applyNewShapeFillGradient = applyNewShapeFillGradient ?? (() => {});
    }

    /**
     * ペン・曲線のツール・フリーハンドで描き始めるときの吸い付く端点を照会する。
     * `isSnapDrawShapeType(shapeType)`が偽（ペン・曲線のツール・フリーハンド以外）なら`screenLengthToWorld`も呼ばず`null`。
     * 真なら`findSnapTarget(model.getEditableShapes(), point, screenLengthToWorld(SNAP_TOLERANCE_SCREEN_PX))`。
     * 結合する吸い付きだけの照会。`InputTracker`は`findDrawStartSnap`を呼び、その中で使われる。
     * @param {*} shapeType 描く図形種別（不透明な値として規則へ渡す）
     * @param {{x: number, y: number}} point 照会する点（ワールド座標）
     * @returns {import('../shapes/EndpointSnapRules.js').SnapTarget|null} 吸い付く端点。無ければnull
     */
    findDrawSnap(shapeType, point) {
        if (!isSnapDrawShapeType(shapeType)) {
            return null;
        }
        return findSnapTarget(
            this.#model.getEditableShapes(),
            point,
            this.#screenLengthToWorld(SNAP_TOLERANCE_SCREEN_PX)
        );
    }

    /**
     * 描き始め（図形作成モードのIDLEの`mousemove`の表示と1点目のクリック）の吸い付き先を照会する。
     *
     * 処理順:
     *   1. `joinSnap = findDrawSnap(shapeType, point)`（ペン・曲線のツール・フリーハンドだけ結果が出る）。
     *   2. `isVertexSnapDrawStartShapeType(shapeType)`が偽なら`joinSnap`を返す（フリーハンドは偽なので、結合する吸い付きだけが返る）。
     *   3. 真なら`chooseSnapTarget(point, joinSnap, findVertexSnapTarget(model.getEditableShapes(), point, screenLengthToWorld(SNAP_TOLERANCE_SCREEN_PX), []))`。
     *
     * モデル・記録先を変えない。`InputTracker`が呼ぶ。
     * @param {*} shapeType 描く図形種別（不透明な値として規則へ渡す）
     * @param {{x: number, y: number}} point 照会する点（ワールド座標。丸めていないカーソル位置）
     * @returns {import('../shapes/EndpointSnapRules.js').SnapTarget|import('../shapes/VertexSnapRules.js').VertexSnap|null} 吸い付き先。無ければnull
     */
    findDrawStartSnap(shapeType, point) {
        const joinSnap = this.findDrawSnap(shapeType, point);
        if (!isVertexSnapDrawStartShapeType(shapeType)) {
            return joinSnap;
        }
        return chooseSnapTarget(
            point,
            joinSnap,
            findVertexSnapTarget(
                this.#model.getEditableShapes(),
                point,
                this.#screenLengthToWorld(SNAP_TOLERANCE_SCREEN_PX),
                []
            )
        );
    }

    /**
     * 弧・矩形・円のツールの2つ目の点（`DRAWING`の`mousemove`）の吸い付き先（吸い付くだけ）を照会する。
     * `isVertexSnapDrawEndShapeType(shapeType)`が偽なら`screenLengthToWorld`も呼ばず`null`。
     * 真なら`findVertexSnapTarget(model.getEditableShapes(), point, screenLengthToWorld(SNAP_TOLERANCE_SCREEN_PX), [])`。
     * 結合する吸い付きは返さない。モデル・記録先を変えない。`InputTracker`が呼ぶ。
     * @param {*} shapeType 描く図形種別（不透明な値として規則へ渡す）
     * @param {{x: number, y: number}} point 照会する点（ワールド座標。丸めていないカーソル位置）
     * @returns {import('../shapes/VertexSnapRules.js').VertexSnap|null} 吸い付く頂点。無ければnull
     */
    findDrawEndSnap(shapeType, point) {
        if (!isVertexSnapDrawEndShapeType(shapeType)) {
            return null;
        }
        return findVertexSnapTarget(
            this.#model.getEditableShapes(),
            point,
            this.#screenLengthToWorld(SNAP_TOLERANCE_SCREEN_PX),
            []
        );
    }

    /**
     * 線を引いている途中の`mousemove`の吸い付き先（結合する吸い付きと吸い付くだけ）を照会する。
     *
     * 処理順:
     *   1. 作成途中の図形が無ければ`null`。
     *   2. `joinSnap = findDrawnLineSnap(startSnap, point)`。
     *   3. 除く図形＝`#toUsableSnap(startSnap)`が`null`・`undefined`でも始点への吸い付きでもない（描き始めが端点）なら`[その図形のid]`、それ以外は`[]`。
     *      （描き始めが端点なら描き足しの結果はその線になるため、その線の点は吸い付くだけの候補にしない。候補にすると、描き始めの端点と自分の始点には吸い付かない結合する吸い付きの扱いと食い違う□を出してしまう）
     *      描き始めが吸い付くだけ・吸い付き無しの線は新しい線で、作成途中の線は`getEditableShapes()`に入らないため、自分の打った点は吸い付くだけの候補にならない。
     *      描き始めた位置の頂点には、カーソルがそこから吸い付く距離以内にある間□が出る（そこでクリックすると「最後の点と重なる」で終える・やめる。`clickDrawnLine`の3.）。
     *   4. `chooseSnapTarget(point, joinSnap, findVertexSnapTarget(model.getEditableShapes(), point, screenLengthToWorld(SNAP_TOLERANCE_SCREEN_PX), 除く図形))`。
     *
     * モデル・記録先を変えない。`InputTracker`が呼ぶ。
     * @param {import('../../common/shapes/PathJoinRules.js').EndpointRef|import('../shapes/VertexSnapRules.js').VertexSnap|null} startSnap 描き始めの吸い付き（吸い付くだけなら無いものとして扱う）
     * @param {{x: number, y: number}} point 照会する点（ワールド座標。丸めていないカーソル位置）
     * @returns {import('../shapes/EndpointSnapRules.js').SnapTarget|import('../shapes/EndpointSnapRules.js').DrawnStartSnap|import('../shapes/VertexSnapRules.js').VertexSnap|null} 吸い付き先。無ければnull
     */
    findDrawnLinePointSnap(startSnap, point) {
        const drawn = this.#model.getDraftShape();
        if (drawn === null || drawn === undefined) {
            return null;
        }
        const joinSnap = this.findDrawnLineSnap(startSnap, point);
        const extending = this.#toExtendingSnap(startSnap);
        const excluded = extending === null ? [] : [extending.shapeId];
        return chooseSnapTarget(
            point,
            joinSnap,
            findVertexSnapTarget(
                this.#model.getEditableShapes(),
                point,
                this.#screenLengthToWorld(SNAP_TOLERANCE_SCREEN_PX),
                excluded
            )
        );
    }

    /**
     * フリーハンドで線を引いている間（と離した時点）の吸い付き先（結合する吸い付き）を照会する。作成途中の図形を持たないので跡で照会する。
     *
     * 処理順:
     *   1. `usable = #toUsableSnap(startSnap)`（吸い付くだけ・変えられなくなった図形の端点は`null`と同じ）。
     *   2. `findFreehandSnapTarget(model.getEditableShapes(), trace, point, screenLengthToWorld(SNAP_TOLERANCE_SCREEN_PX), usable)`を返す
     *      （端点は描き始めの端点を除く。始点は描き始めに吸い付いておらず、一度離れたあとだけ候補）。
     * 吸い付くだけ（ほかの図形の頂点）は混ぜない。モデル・記録先を変えず、`trace`も書き換えない。`InputTracker`が呼ぶ。
     * @param {import('../../common/shapes/PathJoinRules.js').EndpointRef|import('../shapes/VertexSnapRules.js').VertexSnap|null} startSnap 描き始めの吸い付き
     * @param {Array<{x: number, y: number}>} trace フリーハンドの跡（ワールド座標）
     * @param {{x: number, y: number}} point 照会する点（ワールド座標。丸めていないカーソル位置）
     * @returns {import('../shapes/EndpointSnapRules.js').SnapTarget|import('../shapes/EndpointSnapRules.js').DrawnStartSnap|null} 吸い付き先。無ければnull
     */
    findFreehandSnap(startSnap, trace, point) {
        return findFreehandSnapTarget(
            this.#model.getEditableShapes(),
            trace,
            point,
            this.#screenLengthToWorld(SNAP_TOLERANCE_SCREEN_PX),
            this.#toUsableSnap(startSnap)
        );
    }

    /**
     * 頂点のハンドルのドラッグの更新での吸い付き先（結合する吸い付きと吸い付くだけ）を照会する。
     *
     * 処理順:
     *   1. `dragged`が`null`でなければ`joinSnap = findDragSnap(dragged, point)`、`null`なら`joinSnap = null`
     *      （動かす点が2つ以上・端点でない点では結合する吸い付きを照会しない）。
     *   2. `chooseSnapTarget(point, joinSnap, findVertexSnapTarget(model.getEditableShapes(), point, screenLengthToWorld(SNAP_TOLERANCE_SCREEN_PX), movingShapeIds))`。
     *
     * 吸い付くだけで2つの図形の点を重ねた後、その点を少しだけドラッグすると、重なっているもう一方の図形の点（距離0）に吸い付いたまま動かない
     * （吸い付く距離より遠くへ動かすと離れる。両方が結合できる線の端点なら、離すと`joinDraggedEndpoint`で結合する。離したまま少し動かすには`Ctrl`で吸い付きを止める。`Ctrl`の判定は`InputTracker`）。
     *
     * モデル・記録先を変えない。`InputTracker`が呼ぶ。
     * @param {{shapeId: *, end: 'start'|'end'}|null} dragged 動かす点が1つで端点のハンドルのときの端点。それ以外はnull
     * @param {Array<*>} movingShapeIds 動かしている点を持つ図形のid（重なりを許す。これらの図形の点は吸い付くだけの候補にしない）
     * @param {{x: number, y: number}} point 照会する点（ワールド座標。丸めていないカーソル位置）
     * @returns {import('../shapes/EndpointSnapRules.js').SnapTarget|import('../shapes/VertexSnapRules.js').VertexSnap|null} 吸い付き先。無ければnull
     */
    findVertexDragSnap(dragged, movingShapeIds, point) {
        const joinSnap = dragged === null || dragged === undefined ? null : this.findDragSnap(dragged, point);
        return chooseSnapTarget(
            point,
            joinSnap,
            findVertexSnapTarget(
                this.#model.getEditableShapes(),
                point,
                this.#screenLengthToWorld(SNAP_TOLERANCE_SCREEN_PX),
                movingShapeIds
            )
        );
    }

    /**
     * ペン・曲線のツールかを返す（`PathJoinRules.isDrawnLineTool`の結果）。モデル・記録先を変えない。
     * `InputTracker`が、持ち替えで選択を保つかの規則へ渡す真偽値を求めるために呼ぶ。
     * @param {*} tool ツールの種類（図形種別。解釈せず規則へ渡す）
     * @returns {boolean} ペン・曲線のツールなら真
     */
    isDrawnLineTool(tool) {
        return isDrawnLineTool(tool);
    }

    /**
     * フリーハンドのツールかを返す（`FreehandRules.isFreehandTool`の結果）。モデル・記録先を変えない。
     * `InputTracker`が、フリーハンドの押下の振り分けと持ち替えで選択を保つかの規則へ渡す真偽値を求めるために呼ぶ。
     * @param {*} tool ツールの種類（図形種別。解釈せず規則へ渡す）
     * @returns {boolean} フリーハンドのツールなら真
     */
    isFreehandTool(tool) {
        return isFreehandTool(tool);
    }

    /**
     * フリーハンドの跡を当てはめた線として確定する（閉じる・描き足し・つなぐ・開いた新しい線）。記録は1件。
     * 吸い付くだけ（ほかの図形の頂点）・スナップは使わない（`#toUsableSnap`が吸い付くだけを`null`にする）。
     *
     * 処理順:
     *   1. `startSnap`・`endSnap`を`#toUsableSnap`に通す。`lengths = resolveFreehandFitLengths(screenLengthToWorld, getFreehandTolerance())`。
     *   2. `endSnap`が始点への吸い付き（`isDrawnStartSnap`）で`startSnap`が`null`なら、`buildFreehandClosedPath(trace, lengths)`。
     *      作れたら`startDraft`（結果の始点）→`#commitDrawnShape(閉じたパス)`で`true`（表の10。点3つ以上の閉じた新しい図形）。作れなければ`endSnap = null`として続ける（開いた新しい線）。
     *      `startSnap`が`null`でないときの始点への吸い付きは`null`と同じに扱う。
     *   3. 各吸い付きの相手を`model.getEditableShapes()`から`shapeId`で探す。無ければその吸い付きを`null`にする（跡を捨てず開いた線にする）。
     *      あれば`{ point: 吸い付いた端点の座標, handle: lineEndpointHandleOf(相手.toJSON(), 端) }`（つなぎ目の向きは`buildFreehandPath`が決める）。
     *   4. 両方`null`なら`buildFreehandPath(trace, lengths)` → `startDraft` → `#commitDrawnShape`（表の15の描き始めの吸い付きなし・16。開いた新しい線）。
     *   5. それ以外は`buildFreehandPath(trace, lengths, { start, end })`（描き始め・描き終えの点は端点の座標に合わせる。`null`なら`false`）→
     *      `#reflectDrawnJoin(path, startSnap, endSnap, tool)`（`planDrawnLineJoin`はツールの種類の表のフリーハンドの行。許容距離は`JOIN_TOLERANCE_SCREEN_PX`）。結果の真偽値を返す。
     *
     * 表（`InputTracker`の離したとき）との対応: 10＝2.の閉じた形、11＝描き始めのみ吸い付き（描き足し。Aのid・位置を保つ）、12＝描き終えのみ吸い付き（逆向きに描き足し）、
     * 13＝両方が同じ線Aのもう一方の端（Aが閉じる）、14＝両方が別の線（A・跡・Bが1本。基準は重なり順で奥の線・新しいid）、
     * 15＝`Ctrl`の離した側は呼び出し側が`null`を渡す、16＝両方`null`（開いた新しい線）。いずれも記録は1件で、結果の図形だけを選ぶ。
     * 計画が`null`（足せる点が無い等）のときは何も作らず`false`（ペンと同じ。作成途中の図形は捨てる）。作成途中の図形は同じ呼び出しの中で作って確定するので、画面には出ない。`trace`は書き換えない。
     * @param {Array<{x: number, y: number}>} trace フリーハンドの跡（ワールド座標）
     * @param {*} tool ツールの種類（解釈せず`startDraft`・`planDrawnLineJoin`へ渡す）
     * @param {import('../shapes/EndpointSnapRules.js').SnapTarget|import('../shapes/VertexSnapRules.js').VertexSnap|null} [startSnap] 描き始めの吸い付き。省くと吸い付きなし
     * @param {import('../shapes/EndpointSnapRules.js').SnapTarget|import('../shapes/EndpointSnapRules.js').DrawnStartSnap|import('../shapes/VertexSnapRules.js').VertexSnap|null} [endSnap] 描き終えの吸い付き。省くと吸い付きなし
     * @returns {boolean} 線を作って確定したか（作れないときfalse）
     */
    commitFreehandLine(trace, tool, startSnap = null, endSnap = null) {
        startSnap = this.#toUsableSnap(startSnap);
        endSnap = this.#toUsableSnap(endSnap);
        const lengths = resolveFreehandFitLengths(this.#screenLengthToWorld, this.#getFreehandTolerance?.());
        if (this.#closesFreehand(startSnap, endSnap)) {
            const closed = buildFreehandClosedPath(trace, lengths);
            if (closed !== null) {
                this.#startAndCommitFreehand(closed, tool);
                return true;
            }
            endSnap = null;
        }
        const { start, end } = this.#toFreehandJoints(startSnap, endSnap);
        if (start === null && end === null) {
            const path = buildFreehandPath(trace, lengths);
            if (path === null) {
                return false;
            }
            this.#startAndCommitFreehand(path, tool);
            return true;
        }
        const path = buildFreehandPath(trace, lengths, { start, end });
        if (path === null) {
            return false;
        }
        return this.#reflectDrawnJoin(path, start === null ? null : startSnap, end === null ? null : endSnap, tool);
    }

    /**
     * フリーハンドの描き終えが始点への吸い付きで、描き始めに吸い付いていない（＝閉じた線にする）かを返す。条件の持ち主（`commitFreehandLine`と`resolveFreehandEndAction`が共用）。
     * モデル・記録先を変えない。
     * @param {*} startSnap 描き始めの吸い付き（`#toUsableSnap`を通したもの）
     * @param {*} endSnap 描き終えの吸い付き（`#toUsableSnap`を通したもの）
     * @returns {boolean} 閉じる条件なら真（跡から当てはめが作れるかは見ない）
     */
    #closesFreehand(startSnap, endSnap) {
        return isDrawnStartSnap(endSnap) && (startSnap === null || startSnap === undefined);
    }

    /**
     * フリーハンドの両端の吸い付きから、つなぐ端（`#toFreehandJoint`）を作る。始点への吸い付きは`null`と同じに扱う。条件の持ち主（`commitFreehandLine`と`resolveFreehandEndAction`が共用）。
     * モデル・記録先を変えない。
     * @param {*} startSnap 描き始めの吸い付き（`#toUsableSnap`を通したもの）
     * @param {*} endSnap 描き終えの吸い付き（`#toUsableSnap`を通したもの）
     * @returns {{start: (Object|null), end: (Object|null)}} 両端のつなぐ端。無ければ`null`
     */
    #toFreehandJoints(startSnap, endSnap) {
        const end = isDrawnStartSnap(endSnap) ? null : endSnap;
        return { start: this.#toFreehandJoint(startSnap), end: this.#toFreehandJoint(end) };
    }

    /**
     * フリーハンドの吸い付きから、相手の線の端のつなぐ端（`FreehandJoint`）を作る。相手が`getEditableShapes()`に無い・吸い付きが無いときは`null`。
     * @param {import('../../common/shapes/PathJoinRules.js').EndpointRef|null|undefined} snap 吸い付き（`#toUsableSnap`を通したもの。始点への吸い付きは渡さない）
     * @returns {{point: {x: number, y: number}, handle: ({x: number, y: number}|null)}|null} つなぐ端
     */
    #toFreehandJoint(snap) {
        if (snap === null || snap === undefined) {
            return null;
        }
        const target = this.#model.getEditableShapes().find((s) => s.id === snap.shapeId);
        if (target === undefined) {
            return null;
        }
        return {
            point: { x: snap.x, y: snap.y },
            handle: lineEndpointHandleOf(target.toJSON(), snap.end)
        };
    }

    /**
     * 当てはめた線を、仮の作成途中の図形（始点は結果の始点）を作ってから確定する（記録は1件）。
     * @param {Object} path `buildFreehandPath`・`buildFreehandClosedPath`の結果
     * @param {*} tool ツールの種類（解釈せず`startDraft`へ渡す）
     */
    #startAndCommitFreehand(path, tool) {
        const start = path.points[0];
        this.#model.startDraft(start.x, start.y, tool);
        this.#commitDrawnShape(path);
    }

    /**
     * 線を引いている途中に点を出すための、描き足しの元の線と打った点を返す。モデル・記録先を変えない。`InputTracker.getDrawnLineAnchorView`が呼ぶ。
     *
     * `sourceShapeId`：`#toUsableSnap(startSnap)`が`null`・`undefined`でも始点への吸い付きでもない（描き始めが端点＝描き足し）ときだけその`shapeId`、それ以外は`null`
     * （`findDrawnLinePointSnap`の「除く図形」と同じ条件）。
     * `placedHandleNames`：作成途中の図形があれば`listDrawnPointHandleNames(作成途中の図形)`、無ければ`[]`。
     * @param {import('../../common/shapes/PathJoinRules.js').EndpointRef|import('../shapes/VertexSnapRules.js').VertexSnap|null} startSnap 描き始めの吸い付き（吸い付くだけ・変えられなくなった図形の端点は`null`と同じ扱い）
     * @returns {{sourceShapeId: (*|null), placedHandleNames: string[]}} 描き足しの元の線のidと、作成途中の線の打った点のハンドル名
     */
    getDrawnLineAnchorSource(startSnap) {
        const extending = this.#toExtendingSnap(startSnap);
        const sourceShapeId = extending === null ? null : extending.shapeId;
        const drawn = this.#model.getDraftShape();
        const placedHandleNames = drawn === null || drawn === undefined ? [] : listDrawnPointHandleNames(drawn);
        return { sourceShapeId, placedHandleNames };
    }

    /**
     * 吸い付きの結果が吸い付くだけ（表示を、枠が太く中に白い点が残る四角にするもの）かを返す。`VertexSnapRules.isVertexSnap`の結果。
     * `InputTracker`が結果の種類を自分で解釈しないための受け渡し。
     * @param {*} snap 吸い付きの結果
     * @returns {boolean} 吸い付くだけなら真
     */
    isVertexSnap(snap) {
        return isVertexSnap(snap);
    }

    /**
     * ドラッグ開始したハンドルが結合できる線の端点のハンドルかを解決する。
     * 図形が`model.getEditableShapes()`に無ければ`null`。あれば`resolveEndpointHandle`の結果。
     * @param {*} shapeId ドラッグしている図形のid
     * @param {*} handleName ドラッグしているハンドル名
     * @returns {'start'|'end'|null} 端点のハンドルなら'start'/'end'、それ以外はnull
     */
    resolveDragEndpoint(shapeId, handleName) {
        const shape = this.#model.getEditableShapes().find((s) => s.id === shapeId);
        if (shape === undefined) {
            return null;
        }
        return resolveEndpointHandle(shape, handleName);
    }

    /**
     * 端点のハンドルのドラッグ中の吸い付く端点を照会する（ドラッグしている端点は対象外）。
     * 結合する吸い付きだけの照会。`InputTracker`は`findVertexDragSnap`を呼び、その中で使われる。
     * @param {{shapeId: *, end: 'start'|'end'}} dragged ドラッグしている端点
     * @param {{x: number, y: number}} point 照会する点（ワールド座標）
     * @returns {import('../shapes/EndpointSnapRules.js').SnapTarget|null} 吸い付く端点。無ければnull
     */
    findDragSnap(dragged, point) {
        return findSnapTarget(
            this.#model.getEditableShapes(),
            point,
            this.#screenLengthToWorld(SNAP_TOLERANCE_SCREEN_PX),
            dragged
        );
    }

    /**
     * 描き終えた線を、吸い付いた端点での描き足し・結合・閉じる操作として反映する。
     * 作成途中の線は点が複数でもよい（付いてくる線の先＝`endSnap`の端点を含む並び）。
     * `endSnap`に`DrawnStartSnap`（始点への吸い付き）を渡してはならない（`clickDrawnLine`が先に扱う）。
     *
     * 処理順:
     *   1. 両方`null`なら何も呼ばず`false`（`screenLengthToWorld`も呼ばない。呼び出し側が吸い付きの無い通常の確定登録（`commitDraft`）を行う）。
     *   2. `#reflectDrawnJoin(作成途中の図形, startSnap, endSnap, tool)`で次の3.〜6.を行う（`finishDrawnLine`と共有）。
     *   3. `planDrawnLineJoin`で計画を作る（許容距離は`screenLengthToWorld(JOIN_TOLERANCE_SCREEN_PX)`）。作成途中の図形が無ければ計画なし。
     *   4. `model.cancelDraft()`で作成途中の線（ペン・曲線のツールの線）を捨てる。
     *   5. 計画が`null`なら何も起きない（`beginEdit`/`commitEdit`を呼ばない）。
     *   6. `editRecorder.beginEdit()` → `model.replaceShape(..., { keepId, removeIds, select: false })` → `editRecorder.commitEdit()` → 結果の図形だけを選ぶ（`#reflectDrawnJoin`）。
     *   7. `true`を返す。
     *
     * @param {import('../../common/shapes/PathJoinRules.js').EndpointRef|import('../shapes/VertexSnapRules.js').VertexSnap|null} startSnap 描き始めの点が吸い付いた端点（吸い付くだけ・変えられなくなった図形の端点は`null`と同じ扱い）
     * @param {import('../../common/shapes/PathJoinRules.js').EndpointRef|import('../shapes/VertexSnapRules.js').VertexSnap|null} endSnap 描き終えの点が吸い付いた端点（吸い付くだけ・変えられなくなった図形の端点は`null`と同じ扱い。`DrawnStartSnap`は渡さない）
     * @param {string} tool ツールの種類（`InputTracker`の図形種別。解釈せず`PathJoinRules`へ渡す）
     * @param {{start: ({x: number, y: number}|null), end: ({x: number, y: number}|null)}} [handles] 相手の線の端点の区間へ当てるヒゲ（絶対座標。ペンのときだけ使う）。省くと当てない
     * @returns {boolean} 反映（または何も起きない扱い）にしたか。両方nullのときだけfalse
     */
    commitDrawnLine(startSnap, endSnap, tool, handles = { start: null, end: null }) {
        startSnap = this.#toUsableSnap(startSnap);
        endSnap = this.#toUsableSnap(endSnap);
        if (startSnap === null && endSnap === null) {
            return false;
        }
        const drawn = this.#model.getDraftShape();
        this.#reflectDrawnJoin(drawn, startSnap, endSnap, tool, handles);
        return true;
    }

    /**
     * 端点のハンドルをドラッグして吸い付いたまま離したときの、結合・閉じる操作を反映する。
     * `beginEdit`/`commitEdit`は呼ばない（呼び出し側が開いた編集操作の中で行い、頂点の移動とあわせて1件になる）。
     *
     * 処理順:
     *   1. `#toUsableSnap(snap)`で結合に使えない吸い付き（吸い付くだけ・変えられなくなった図形の端点）を`null`にする。
     *   2. `planEndpointDragJoin`で計画を作る（許容距離は`screenLengthToWorld(JOIN_TOLERANCE_SCREEN_PX)`）。`null`なら何も呼ばず`false`。
     *   3. `model.replaceShape(..., { keepId, removeIds, select: true })`（結果だけを選択）。`true`を返す。
     *
     * @param {{shapeId: *, end: 'start'|'end'}} dragged ドラッグしていた端点
     * @param {import('../../common/shapes/PathJoinRules.js').EndpointRef|import('../shapes/VertexSnapRules.js').VertexSnap|null} snap 吸い付いた端点（吸い付くだけなら結合しない）
     * @returns {boolean} 反映したか（計画がnullのときfalse）
     */
    joinDraggedEndpoint(dragged, snap) {
        const plan = this.#planDraggedEndpointJoin(dragged, snap);
        if (plan === null) {
            return false;
        }

        this.#model.replaceShape(plan.targetId, plan.path, {
            keepId: plan.keepId,
            removeIds: plan.removeIds,
            select: true
        });
        return true;
    }

    /**
     * 線を引いている途中か（作成途中の図形が続けて引く線の形＝直線、または区間の種類によらず開いたパスか）を返す。
     * ペンの作成途中の線は直線の区間だけの開いたパス（ヒゲがあれば`'bezier'`の区間を含む）、曲線のツールの作成途中の線は`'bezier'`の区間の開いたパス
     * （打った点が1つの間も頂点2つの曲線のパス）。弧・矩形・円の作成途中の図形は当たらない。
     * モデル・記録先を変えない。
     * @returns {boolean} 線を引いている途中ならtrue
     */
    isDrawingLine() {
        const drawn = this.#model.getDraftShape();
        return drawn !== null && drawn !== undefined && isDrawnLineShape(drawn);
    }

    /**
     * 線を引いている途中の吸い付く先（描き始めの端点を除く端点と、作成途中の線の始点）を照会する。
     * 結合する吸い付きだけの照会。`InputTracker`は`findDrawnLinePointSnap`を呼び、その中で使われる。
     *
     * 処理順:
     *   1. 作成途中の図形が無ければ`screenLengthToWorld`も呼ばず`null`。
     *   2. `findDrawnLineSnapTarget(model.getEditableShapes(), 作成途中の図形, point, screenLengthToWorld(SNAP_TOLERANCE_SCREEN_PX), startSnap)`を返す。
     *
     * @param {import('../../common/shapes/PathJoinRules.js').EndpointRef|import('../shapes/VertexSnapRules.js').VertexSnap|null} startSnap 描き始めの点が吸い付いた端点（吸い付くだけ・変えられなくなった図形の端点は`null`と同じ扱い）
     * @param {{x: number, y: number}} point 照会する点（ワールド座標）
     * @returns {import('../shapes/EndpointSnapRules.js').SnapTarget|import('../shapes/EndpointSnapRules.js').DrawnStartSnap|null} 吸い付く先。無ければnull
     */
    findDrawnLineSnap(startSnap, point) {
        startSnap = this.#toUsableSnap(startSnap);
        const drawn = this.#model.getDraftShape();
        if (drawn === null || drawn === undefined) {
            return null;
        }
        return findDrawnLineSnapTarget(
            this.#model.getEditableShapes(),
            drawn,
            point,
            this.#screenLengthToWorld(SNAP_TOLERANCE_SCREEN_PX),
            startSnap
        );
    }

    /**
     * 作成途中の線の最後の点（`Shift`の向きの限定の基準点）を返す。
     * 作成途中の図形が無ければ`null`。あれば`getLastDrawnPoint(作成途中の図形)`。
     * @returns {{x: number, y: number}|null} 最後の点（新しいオブジェクト）。無ければnull
     */
    getDrawnLineLastPoint() {
        const drawn = this.#model.getDraftShape();
        if (drawn === null || drawn === undefined) {
            return null;
        }
        return getLastDrawnPoint(drawn);
    }

    /**
     * 線を引いている途中の、付いてくる線の先（作成途中の線の末尾の頂点）を`point`へ動かす。戻り値なし。
     * `moveDrawnTip(作成途中の図形, point)`で組み立て直した線を`model.replaceDraft`で置き換える（1回。記録先に触れない）。
     * 曲線のツールなら引っ張る点も求め直される。作成途中の図形が無い・続けて引く線の形でなければ何もしない。
     * @param {{x: number, y: number}} point 付いてくる線の先の新しい座標（ワールド座標）
     * @param {string} tool ツールの種類（解釈せず`PathJoinRules`へ渡す）
     */
    moveDrawnLineTip(point, tool) {
        const drawn = this.#model.getDraftShape();
        if (drawn === null || drawn === undefined) {
            return;
        }
        const next = moveDrawnTip(drawn, point, tool);
        if (next === null) {
            return;
        }
        this.#model.replaceDraft(next);
    }

    /**
     * 線を引いている途中のクリックを反映する。
     *
     * 処理順:
     *   1. 作成途中の図形が無ければ`false`。
     *   2. 真偽値を先にすべて求める（`closeTarget`＝`endSnap`が始点への吸い付きで作成途中の線が閉じられる・`onLastPoint`＝付いてくる線の先が最後の点と重なる
     *      （許容距離は`screenLengthToWorld(JOIN_TOLERANCE_SCREEN_PX)`。閉じる場合にも1回換算する）・`joinTarget`＝`endSnap`が`null`でなく始点への吸い付きでもない）。
     *      判定の順は書かず、`resolveDrawnLinePress({ starting: false, closeTarget, onLastPoint, joinTarget, dragged: false })`（判定の表）の`action`で分ける。
     *   3. `CLOSE`なら`#commitDrawnShape(buildFinishedDrawnLine(作成途中の図形, true, tool, startHandle))`（閉じて終える）で`false`。
     *   4. `FINISH`なら`finishDrawnLine(startSnap, tool, startHandle)`（開いたまま終える）で`false`。
     *   5. `JOIN`なら`commitDrawnLine(startSnap, endSnap, tool, { start: startHandle, end: null })`（つながって終える）で`false`。
     *   6. それ以外（`ADD_POINT`。始点への吸い付きでも閉じられないときを含む）は`model.replaceDraft(addDrawnPoint(作成途中の図形, tool))`（点を打つ。記録先に触れない）で`true`。
     *
     * 吸い付くだけ（□）の`endSnap`は`#toUsableSnap`で`null`と同じになるため、`closeTarget`・`joinTarget`が偽になり、`onLastPoint`が真なら`FINISH`、偽なら`ADD_POINT`で点を打つ
     * （付いてくる線の先は直前の`mousemove`で吸い付いた頂点の座標へ動かしてあるため、その位置に点が打たれる）。
     * □の位置で終えるには、同じ位置でもう一度クリックする（`FINISH`）・`Esc`・ツールの切り替え（`finishDrawnLine`で開いたまま終える）。
     * 注意:
     *   - 判定の表で`FINISH`が`JOIN`より先のため、`Ctrl`で吸い付きを止めて端点の上に点を打った直後に、`Ctrl`を離して少し動かしその点でクリックすると、つながらず開いたまま終わる。
     *   - 終えて`false`を返した後は入力が待機状態へ戻るため、閉じる・つながるの1回目で終わった後のダブルクリックの2回目は、新しい線の描き始めになる。
     *
     * @param {import('../../common/shapes/PathJoinRules.js').EndpointRef|import('../shapes/VertexSnapRules.js').VertexSnap|null} startSnap 描き始めの点が吸い付いた端点（吸い付くだけ・変えられなくなった図形の端点は`null`と同じ扱い）
     * @param {import('../shapes/EndpointSnapRules.js').SnapTarget|import('../shapes/EndpointSnapRules.js').DrawnStartSnap|import('../shapes/VertexSnapRules.js').VertexSnap|null} endSnap 直前の照会結果（吸い付くだけ・変えられなくなった図形の端点は`null`と同じ扱い。`DrawnStartSnap`は始点への吸い付き）
     * @param {string} tool ツールの種類（解釈せず`PathJoinRules`へ渡す）
     * @param {{x: number, y: number}|null} [startHandle] 始点の外側のヒゲ（絶対座標。ペンのときだけ使う）。閉じる区間・描き足しの相手の線の端点の区間へ当てる。省くと当てない
     * @returns {boolean} 点を打って引き続けるならtrue、終えた（または何もしなかった）ならfalse
     */
    clickDrawnLine(startSnap, endSnap, tool, startHandle = null) {
        startSnap = this.#toUsableSnap(startSnap);
        endSnap = this.#toUsableSnap(endSnap);
        const drawn = this.#model.getDraftShape();
        if (drawn === null || drawn === undefined) {
            return false;
        }
        const { action } = this.#resolveClickPress(drawn, endSnap);
        if (action === DRAWN_LINE_PRESS_ACTION.CLOSE) {
            this.#commitDrawnShape(buildFinishedDrawnLine(drawn, true, tool, startHandle));
            return false;
        }
        if (action === DRAWN_LINE_PRESS_ACTION.FINISH) {
            this.finishDrawnLine(startSnap, tool, startHandle);
            return false;
        }
        if (action === DRAWN_LINE_PRESS_ACTION.JOIN) {
            this.commitDrawnLine(startSnap, endSnap, tool, { start: startHandle, end: null });
            return false;
        }
        this.#model.replaceDraft(addDrawnPoint(drawn, tool));
        return true;
    }

    /**
     * 押したまま引く操作を受けるツールか（`PathJoinRules.acceptsDrawnHandleDrag`の結果。ペンだけ真）。モデル・記録先を変えない。`InputTracker`が呼ぶ。
     * @param {string} tool ツールの種類（解釈せず`PathJoinRules`へ渡す）
     * @returns {boolean} 受けるツールなら真
     */
    acceptsDrawnLinePress(tool) {
        return acceptsDrawnHandleDrag(tool);
    }

    /**
     * 押下の種類（`DrawnLinePress`）を求める。作成途中の線があるときの押した時点で呼ぶ（待機から押すときは、描き始めの作成途中の線を作った後）。モデル・記録先を変えない。
     *
     * 処理順:
     *   1. 押したまま引く操作を受けないツール・作成途中の図形が無いときは`null`。
     *   2. 真偽値を先にすべて求める（`closeTarget`・`onLastPoint`・`joinTarget`の意味は`clickDrawnLine`と同じ）。`starting`は引数。
     *   3. `resolveDrawnLinePress({ starting, closeTarget, onLastPoint, joinTarget, dragged: true })`の`action`・`withHandles`を持たせる。
     *   4. `anchor`＝`getDrawnTip(作成途中の図形)`（付いてくる線の先＝押した所。吸い付き・丸め済み）。
     *
     * @param {string} tool ツールの種類（解釈せず`PathJoinRules`へ渡す）
     * @param {import('../../common/shapes/PathJoinRules.js').EndpointRef|import('../shapes/VertexSnapRules.js').VertexSnap|null} startSnap 描き始めの点が吸い付いた端点（吸い付くだけ・変えられなくなった図形の端点は`null`と同じ扱い。使わない。`finishDrawnLinePress`へ渡す）
     * @param {import('../shapes/EndpointSnapRules.js').SnapTarget|import('../shapes/EndpointSnapRules.js').DrawnStartSnap|import('../shapes/VertexSnapRules.js').VertexSnap|null} endSnap 押した所の直前の照会結果（待機からの押下は`null`）
     * @param {boolean} starting 待機からの押下か
     * @returns {DrawnLinePress|null} 押下の種類。受けないツール・作成途中の線が無いときはnull
     */
    beginDrawnLinePress(tool, startSnap, endSnap, starting) {
        if (!acceptsDrawnHandleDrag(tool)) {
            return null;
        }
        const drawn = this.#model.getDraftShape();
        if (drawn === null || drawn === undefined) {
            return null;
        }
        endSnap = this.#toUsableSnap(endSnap);
        const { closeTarget, onLastPoint, joinTarget } = this.#resolveLinePressFlags(drawn, endSnap);
        const { action, withHandles } = resolveDrawnLinePress({ starting, closeTarget, onLastPoint, joinTarget, dragged: true });
        return {
            action,
            withHandles,
            anchor: getDrawnTip(drawn),
            joinTarget: joinTarget ? endSnap : null,
            tool,
            draft: drawn
        };
    }

    /**
     * 押したまま引いている間の見た目を作成途中の線へ反映する。`model.replaceDraft(applyDrawnLinePress(押した時点の線, action, handles, tool))`（1回。記録先に触れない）。
     * 押した時点の線から毎回組み立て直す（前回の結果に重ねない）。`FINISH`は線を変えない。
     * @param {DrawnLinePress} press `beginDrawnLinePress`の結果
     * @param {import('../../common/shapes/PathJoinRules.js').PressHandles|null} handles 引いたヒゲ（`PenHandleRules`の結果。`out`・`in`だけ読む）。`null`ならヒゲを当てない
     */
    previewDrawnLinePress(press, handles) {
        const next = applyDrawnLinePress(press.draft, press.action, press.withHandles ? handles : null, press.tool);
        if (next === null) {
            return;
        }
        this.#model.replaceDraft(next);
    }

    /**
     * 押したまま引いて離したときの確定。見た目と同じ`applyDrawnLinePress`の結果を使う。記録は確定の1件だけ。
     *
     * 処理順（`action`ごと）:
     *   - `start`：当てた線で`replaceDraft`（1回）。`drawing: true`・`startHandle`は`handles.in`（始点の外側のヒゲとして控える）。
     *   - `addPoint`：当てた線で`replaceDraft`（1回）。`drawing: true`・`startHandle`は渡された値のまま。
     *   - `close`：`#commitDrawnShape(buildFinishedDrawnLine(当てた線, true, tool, handles.in))`。`drawing: false`。
     *   - `join`：`#reflectDrawnJoin(当てた線, startSnap, press.joinTarget, tool, { start: startHandle, end: handles.out })`。`drawing: false`。
     *   - `finish`：`finishDrawnLine(startSnap, tool, startHandle)`。`drawing: false`。
     * `close`・`join`・`finish`の`startHandle`は渡された値のまま返す。
     *
     * @param {DrawnLinePress} press `beginDrawnLinePress`の結果
     * @param {import('../../common/shapes/PathJoinRules.js').PressHandles|null} handles 離した時点のヒゲ（`PenHandleRules`の結果）
     * @param {import('../../common/shapes/PathJoinRules.js').EndpointRef|import('../shapes/VertexSnapRules.js').VertexSnap|null} startSnap 描き始めの点が吸い付いた端点（吸い付くだけは`null`と同じ扱い）
     * @param {{x: number, y: number}|null} startHandle 控えてある始点の外側のヒゲ
     * @returns {{drawing: boolean, startHandle: ({x: number, y: number}|null)}} `drawing`＝線を引き続けるか、`startHandle`＝新しく控える始点の外側のヒゲ
     */
    finishDrawnLinePress(press, handles, startSnap, startHandle) {
        const applied = applyDrawnLinePress(press.draft, press.action, press.withHandles ? handles : null, press.tool) ?? press.draft;
        if (press.action === DRAWN_LINE_PRESS_ACTION.START) {
            this.#model.replaceDraft(applied);
            const inHandle = handles === null || handles === undefined ? null : { x: handles.in.x, y: handles.in.y };
            return { drawing: true, startHandle: inHandle };
        }
        if (press.action === DRAWN_LINE_PRESS_ACTION.ADD_POINT) {
            this.#model.replaceDraft(applied);
            return { drawing: true, startHandle };
        }
        if (press.action === DRAWN_LINE_PRESS_ACTION.CLOSE) {
            const closed = buildFinishedDrawnLine(applied, true, press.tool, handles === null || handles === undefined ? null : handles.in);
            if (closed === null) {
                this.#model.cancelDraft();
            } else {
                this.#commitDrawnShape(closed);
            }
            return { drawing: false, startHandle };
        }
        if (press.action === DRAWN_LINE_PRESS_ACTION.JOIN) {
            this.#reflectDrawnJoin(
                applied,
                this.#toUsableSnap(startSnap),
                this.#toUsableSnap(press.joinTarget),
                press.tool,
                { start: startHandle, end: handles === null || handles === undefined ? null : handles.out }
            );
            return { drawing: false, startHandle };
        }
        this.finishDrawnLine(startSnap, press.tool, startHandle);
        return { drawing: false, startHandle };
    }

    /**
     * 押したまま引く操作の中断。`model.replaceDraft(press.draft)`で押した時点の作成途中の線へ戻す（1回。記録しない）。
     * 線を引いている途中から引き始めた押下の中断で使う（待機から引き始めた押下の中断は`InputTracker`が`cancelDraft`で待機へ戻す）。
     * @param {DrawnLinePress} press `beginDrawnLinePress`の結果
     */
    cancelDrawnLinePress(press) {
        this.#model.replaceDraft(press.draft);
    }

    /**
     * 線を引いている途中の線を、打った点だけで開いたまま終える（`Esc`・ツールの切り替え・最後の点のクリック）。戻り値なし。
     *
     * 処理順:
     *   1. 作成途中の図形が無ければ何もしない。
     *   2. `buildFinishedDrawnLine(作成途中の図形, false, tool)`が`null`（打った点が始点だけ）なら`model.cancelDraft()`だけ（何も残さない。記録しない）。
     *   3. `startSnap`が`null`なら`#commitDrawnShape(終えた線)`（確定した図形を選ぶ）。
     *   4. それ以外は`#reflectDrawnJoin(終えた線, startSnap, null, tool, { start: startHandle, end: null })`（描き始めの線の続きとして描き足す。計画が`null`なら作成途中の線を捨てるだけ）。
     *      描いた区間の値は、ツールの種類の表に従って終えた線（ペンは区間の値そのまま、曲線のツールは打った点から求め直した値）から読む。
     *
     * @param {import('../../common/shapes/PathJoinRules.js').EndpointRef|import('../shapes/VertexSnapRules.js').VertexSnap|null} startSnap 描き始めの点が吸い付いた端点（吸い付くだけ・変えられなくなった図形の端点は`null`と同じ扱い）
     * @param {string} tool ツールの種類（解釈せず`PathJoinRules`へ渡す）
     * @param {{x: number, y: number}|null} [startHandle] 始点の外側のヒゲ（絶対座標。ペンのときだけ使う）。描き足しの相手の線の端点の区間へ当てる。省くと当てない
     */
    finishDrawnLine(startSnap, tool, startHandle = null) {
        startSnap = this.#toUsableSnap(startSnap);
        const drawn = this.#model.getDraftShape();
        if (drawn === null || drawn === undefined) {
            return;
        }
        const finished = buildFinishedDrawnLine(drawn, false, tool);
        if (finished === null) {
            this.#model.cancelDraft();
            return;
        }
        if (startSnap === null || startSnap === undefined) {
            this.#commitDrawnShape(finished);
            return;
        }
        this.#reflectDrawnJoin(finished, startSnap, null, tool, { start: startHandle, end: null });
    }

    /**
     * 線を引いている途中の最後の点を消す。記録先に触れない。
     *
     * 処理順:
     *   1. 作成途中の図形が無ければ`false`。
     *   2. `removeLastDrawnPoint(作成途中の図形)`が`null`（打った点が始点だけ）なら`model.cancelDraft()`で`false`（引くのをやめる）。
     *   3. それ以外は`model.replaceDraft(消した線)`で`true`。
     *
     * @param {string} tool ツールの種類（解釈せず`PathJoinRules`へ渡す）
     * @returns {boolean} 引き続けるならtrue、やめた（または何もしなかった）ならfalse
     */
    removeDrawnLinePoint(tool) {
        const drawn = this.#model.getDraftShape();
        if (drawn === null || drawn === undefined) {
            return false;
        }
        const next = removeLastDrawnPoint(drawn, tool);
        if (next === null) {
            this.#model.cancelDraft();
            return false;
        }
        this.#model.replaceDraft(next);
        return true;
    }

    /**
     * 線を引いている途中の線を、クリックしたら何が起きるか（`clickDrawnLine`の判定の表の結果）を照会する。
     * 条件は`clickDrawnLine`と共用の`#resolveClickPress`が持つ（ここに書かない）。モデル・記録先を変えず、通知しない。
     * @param {import('../shapes/EndpointSnapRules.js').SnapTarget|import('../shapes/EndpointSnapRules.js').DrawnStartSnap|import('../shapes/VertexSnapRules.js').VertexSnap|null} endSnap 直前の照会結果（`#toUsableSnap`を通す）
     * @returns {{action: string, withHandles: boolean}|null} `resolveDrawnLinePress`の結果（`action`は`DRAWN_LINE_PRESS_ACTION`の値）。作成途中の線が無ければnull
     */
    resolveDrawnLineClickAction(endSnap) {
        const drawn = this.#model.getDraftShape();
        if (drawn === null || drawn === undefined) {
            return null;
        }
        return this.#resolveClickPress(drawn, this.#toUsableSnap(endSnap));
    }

    /**
     * 描き始めの吸い付きが描き足し（端点の線の続き）になるかを照会する。`#toUsableSnap`の後、吸い付きがあり始点への吸い付きでないか。
     * 条件は`#toExtendingSnap`が持つ（`findDrawnLinePointSnap`・`getDrawnLineAnchorSource`と共用）。モデル・記録先を変えず、通知しない。
     * @param {*} snap 吸い付き
     * @returns {boolean} 描き足しになるなら真
     */
    isExtendingSnap(snap) {
        return this.#toExtendingSnap(snap) !== null;
    }

    /**
     * フリーハンドを離したらどうなるか（`commitFreehandLine`の「閉じるか・つなぐか」の分岐）を照会する。跡から当てはめが作れるかまでは見ない。
     * 条件は`#closesFreehand`・`#toFreehandJoints`が持つ（`commitFreehandLine`と共用）。モデル・記録先を変えず、通知しない。
     * @param {*} startSnap 描き始めの吸い付き
     * @param {*} endSnap 描き終えの吸い付き
     * @returns {'close'|'join'|null} 閉じる・つなぐ。どちらでもない（開いた新しい線）ならnull。`'join'`は描き終えに相手の端点があるときだけ（描き始めだけがつながっているときはnull）
     */
    resolveFreehandEndAction(startSnap, endSnap) {
        startSnap = this.#toUsableSnap(startSnap);
        endSnap = this.#toUsableSnap(endSnap);
        if (this.#closesFreehand(startSnap, endSnap)) {
            return 'close';
        }
        const { end } = this.#toFreehandJoints(startSnap, endSnap);
        return end === null ? null : 'join';
    }

    /**
     * 端点のハンドルのドラッグを離したら吸い付いた端点とつながるか（`joinDraggedEndpoint`が反映するか）を照会する。
     * 計画づくりは`joinDraggedEndpoint`と共用の`#planDraggedEndpointJoin`が持つ。`dragged`・`snap`が`null`なら偽。モデル・記録先を変えず、通知しない。
     * @param {{shapeId: *, end: 'start'|'end'}|null} dragged ドラッグしている端点
     * @param {*} snap 吸い付いた端点
     * @returns {boolean} つながるなら真
     */
    canJoinDraggedEndpoint(dragged, snap) {
        if (dragged === null || dragged === undefined || snap === null || snap === undefined) {
            return false;
        }
        return this.#planDraggedEndpointJoin(dragged, snap) !== null;
    }

    /**
     * 端点のドラッグの結合の計画を作る（`joinDraggedEndpoint`と`canJoinDraggedEndpoint`が共用）。`#toUsableSnap`を通し、許容距離は`screenLengthToWorld(JOIN_TOLERANCE_SCREEN_PX)`。
     * モデル・記録先を変えない。
     * @param {{shapeId: *, end: 'start'|'end'}} dragged ドラッグしていた端点
     * @param {*} snap 吸い付いた端点
     * @returns {Object|null} `planEndpointDragJoin`の結果。結合しないならnull
     */
    #planDraggedEndpointJoin(dragged, snap) {
        return planEndpointDragJoin(
            this.#model.getEditableShapes(),
            dragged,
            this.#toUsableSnap(snap),
            this.#screenLengthToWorld(JOIN_TOLERANCE_SCREEN_PX)
        );
    }

    /**
     * 線を引いている途中の線の「閉じる相手か・最後の点の上か・つながる相手か」の3つの真偽値を求める条件の持ち主
     * （`clickDrawnLine`・`beginDrawnLinePress`・`resolveDrawnLineClickAction`が共用）。許容距離は`screenLengthToWorld(JOIN_TOLERANCE_SCREEN_PX)`（閉じる場合にも1回換算する）。
     * モデル・記録先を変えない。
     * @param {Object} drawn 作成途中の図形
     * @param {*} endSnap 直前の照会結果（`#toUsableSnap`を通したもの）
     * @returns {{closeTarget: boolean, onLastPoint: boolean, joinTarget: boolean}} 3つの真偽値
     */
    #resolveLinePressFlags(drawn, endSnap) {
        const closeTarget = isDrawnStartSnap(endSnap) && canCloseDrawnLine(drawn);
        const onLastPoint = isOnLastDrawnPoint(drawn, this.#screenLengthToWorld(JOIN_TOLERANCE_SCREEN_PX));
        const joinTarget = endSnap !== null && endSnap !== undefined && !isDrawnStartSnap(endSnap);
        return { closeTarget, onLastPoint, joinTarget };
    }

    /**
     * クリック（離す）のときの判定の表の結果を求める（`clickDrawnLine`と`resolveDrawnLineClickAction`が共用）。`starting: false`・`dragged: false`。
     * @param {Object} drawn 作成途中の図形
     * @param {*} endSnap 直前の照会結果（`#toUsableSnap`を通したもの）
     * @returns {{action: string, withHandles: boolean}} `resolveDrawnLinePress`の結果
     */
    #resolveClickPress(drawn, endSnap) {
        const { closeTarget, onLastPoint, joinTarget } = this.#resolveLinePressFlags(drawn, endSnap);
        return resolveDrawnLinePress({ starting: false, closeTarget, onLastPoint, joinTarget, dragged: false });
    }

    /**
     * 描き始めの吸い付きが描き足し（端点の線の続き）になるときだけ、その吸い付き（`#toUsableSnap`を通したもの）を返す。条件の持ち主
     * （`isExtendingSnap`・`findDrawnLinePointSnap`・`getDrawnLineAnchorSource`が共用）。モデル・記録先を変えない。
     * @param {*} snap 吸い付き
     * @returns {import('../../common/shapes/PathJoinRules.js').EndpointRef|null} 描き足しになる吸い付き。それ以外はnull
     */
    #toExtendingSnap(snap) {
        const usable = this.#toUsableSnap(snap);
        return usable === null || usable === undefined || isDrawnStartSnap(usable) ? null : usable;
    }

    /**
     * 結合に使えない吸い付きを外す。吸い付くだけ（`VertexSnap`）は`null`にする（結合として扱わない唯一の関門）。
     * 引き始めた後で変えられなくなった図形の端点への吸い付きも外す（線を引いている途中に、一覧の行のドラッグでロックしたフォルダの中へ動かされた場合など）。
     * 吸い付くだけ以外では、`null`・`undefined`・始点への吸い付きはそのまま。`model.getShapes()`にあるのに`model.getEditableShapes()`に無い図形の端点なら`null`。
     * それ以外（今ある変えられる図形・もう無い図形）はそのまま。モデル・記録先を変えない。
     * @param {import('../../common/shapes/PathJoinRules.js').EndpointRef|import('../shapes/EndpointSnapRules.js').DrawnStartSnap|import('../shapes/VertexSnapRules.js').VertexSnap|null|undefined} snap 吸い付き
     * @returns {import('../../common/shapes/PathJoinRules.js').EndpointRef|import('../shapes/EndpointSnapRules.js').DrawnStartSnap|null|undefined} 結合に使える吸い付き。外すときはnull
     */
    #toUsableSnap(snap) {
        if (isVertexSnap(snap)) {
            return null;
        }
        if (snap === null || snap === undefined || isDrawnStartSnap(snap)) {
            return snap;
        }
        const exists = this.#model.getShapes().some((s) => s.id === snap.shapeId);
        if (!exists) {
            return snap;
        }
        const editable = this.#model.getEditableShapes().some((s) => s.id === snap.shapeId);
        return editable ? snap : null;
    }

    /**
     * 吸い付きなしで終えた線を、直前に使った値のスタイル・新しいidで確定する（記録は1件）。
     * `model.replaceDraft(shape)` → `editRecorder.beginEdit()` → `model.commitDraft({ atInsertTarget: true })`（描き込む先（行の上・フォルダの中・一番下）へ入る。描き込む先が無ければ最前面）→
     * `applyNewShapeFillGradient(shape.id)`（編集操作の中。取り消しは1件のまま）→ `editRecorder.commitEdit()` → `model.setSelection([shape.id], { keepsCollapsed: true })`。
     * 今の塗りのグラデーションの置き方は知らない。描き終えた図形のidを渡すだけ（`#reflectDrawnJoin`の描き足し・結合・閉じるでは呼ばない）。
     * 記録の確定の後に、確定した図形だけを選ぶ（記録の中身を変えないため確定の後。描き込む先は確定した図形の行の上のまま。閉じたフォルダは開かない）。
     * @param {Object} shape 終えた線（`buildFinishedDrawnLine`の結果か`buildFreehandPath`の結果）
     */
    #commitDrawnShape(shape) {
        this.#model.replaceDraft(shape);
        this.#editRecorder.beginEdit();
        this.#model.commitDraft({ atInsertTarget: true });
        this.#applyNewShapeFillGradient(shape.id);
        this.#editRecorder.commitEdit();
        this.#model.setSelection([shape.id], { keepsCollapsed: true });
    }

    /**
     * 線を、吸い付いた端点での描き足し・結合・閉じる操作として反映する（`commitDrawnLine`と`finishDrawnLine`が共有）。
     *
     * 処理順:
     *   1. `drawn`が無ければ計画なし。あれば`planDrawnLineJoin`で計画を作る（許容距離は`screenLengthToWorld(JOIN_TOLERANCE_SCREEN_PX)`）。
     *   2. `model.cancelDraft()`で作成途中の線を捨てる。
     *   3. 計画が`null`なら終わる（`beginEdit`/`commitEdit`を呼ばない）。
     *   4. `editRecorder.beginEdit()` → `model.replaceShape(..., { keepId, removeIds, select: false })` → `editRecorder.commitEdit()`。
     *   5. `replaceShape`の戻り値のidが`null`でなければ、記録の確定の後に結果の図形だけを`model.setSelection([id], { keepsCollapsed: true })`で選ぶ
     *      （記録の中身を変えないため確定の後。描き込む先は結果の図形の行の上のまま。閉じたフォルダは開かない）。
     *
     * `select: false`は`replaceShape`自身の選択を使わないという意味（描いている途中は選択が空で、`replaceShape`は描き込む先を結果の図形の行の上にする）。結果は確定の後に5.で選ぶ。
     *
     * @param {Object|null|undefined} drawn 結合できる線（作成途中の図形、または`finishDrawnLine`が組み立てた終えた線）
     * @param {import('../../common/shapes/PathJoinRules.js').EndpointRef|null} startSnap 描き始めの点が吸い付いた端点
     * @param {import('../../common/shapes/PathJoinRules.js').EndpointRef|null} endSnap 描き終えの点が吸い付いた端点
     * @param {string} tool ツールの種類（解釈せず`planDrawnLineJoin`へ渡す）
     * @param {{start: ({x: number, y: number}|null), end: ({x: number, y: number}|null)}} [handles] 相手の線の端点の区間へ当てるヒゲ。押したまま引くペンだけ非`null`を渡す
     * @returns {boolean} 結果の図形で置き換えたか（計画が`null`で何も起きなかったときfalse。`commitFreehandLine`だけが使う）
     */
    #reflectDrawnJoin(drawn, startSnap, endSnap, tool, handles = { start: null, end: null }) {
        const plan = drawn === null || drawn === undefined
            ? null
            : planDrawnLineJoin(
                this.#model.getEditableShapes(),
                drawn,
                startSnap,
                endSnap,
                this.#screenLengthToWorld(JOIN_TOLERANCE_SCREEN_PX),
                tool,
                handles
            );
        this.#model.cancelDraft();
        if (plan === null) {
            return false;
        }

        this.#editRecorder.beginEdit();
        const resultId = this.#model.replaceShape(plan.targetId, plan.path, {
            keepId: plan.keepId,
            removeIds: plan.removeIds,
            select: false
        });
        this.#editRecorder.commitEdit();
        if (resultId !== null && resultId !== undefined) {
            this.#model.setSelection([resultId], { keepsCollapsed: true });
        }
        return true;
    }
}
