/**
 * 責務: 吸い付きの照会（結合する吸い付き＝端点・線を引いている途中の始点と、吸い付くだけ＝ほかの図形の頂点）と、吸い付いた端点での描き足し・結合・閉じる操作、
 * 直線・曲線のツールで続けて引く線の付いてくる先を動かす・点を打つ・最後の点を消す・終える操作のモデルへの反映を、規則（`shapes/EndpointSnapRules`・`shapes/PathJoinRules`・`shapes/VertexSnapRules`）に従って行う手順を担う。
 * 吸い付くだけの結果は結合として扱わない関門`#toUsableSnap`を持つ。DOMに触れない。
 */
import {
    SNAP_TOLERANCE_SCREEN_PX,
    isSnapDrawShapeType,
    resolveEndpointHandle,
    findSnapTarget,
    isDrawnStartSnap,
    findDrawnLineSnapTarget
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
    canCloseDrawnLine
} from '../shapes/PathJoinRules.js';
import {
    isVertexSnap,
    findVertexSnapTarget,
    chooseSnapTarget,
    isVertexSnapDrawStartShapeType,
    isVertexSnapDrawEndShapeType
} from '../shapes/VertexSnapRules.js';

/**
 * 吸い付きの照会（結合する吸い付き・吸い付くだけ）と、吸い付いた端点での描き足し・結合・閉じる操作の反映を行うクラス。
 * `main.js`が生成して`InputTracker`へ注入する（`InputTracker`は注入されたものを呼ぶだけ）。
 *
 * 依存の制約:
 *   - importは`../shapes/EndpointSnapRules.js`・`../shapes/PathJoinRules.js`・`../shapes/VertexSnapRules.js`のみ（`edit/`の例外）。
 *     VectorModel・HistoryManagerはimportせず、インスタンスを注入で受け取る。`model`は`getShapes`（変えられなくなった図形の判定だけ）・`getEditableShapes`・`getDraftShape`・`cancelDraft`・`replaceShape`・`replaceDraft`・`commitDraft`のみ使う（`updateDraft`は使わない）。
 *   - InputTrackerには依存しない。DOMに触れない。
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
 *   - 持たないもの: 結合する吸い付き（端点への吸い付き）の対象を広げること、選択（`V`）の本体のドラッグ・外枠のハンドルの拡大縮小・回転・矢印キー・位置の数値入力での吸い付き、
 *     区間の上（線の途中）・図形の中心（円・弧の中心を除く）・外枠の角・グリッドの交点への吸い付き、吸い付く先を示す線（ガイド）の表示、
 *     吸い付きのオン・オフの切り替え・吸い付く距離の設定、分割した直後の重なった端の点を結合させずに動かす特別な扱い、
 *     描き始めが端点のときの、その線の頂点への吸い付くだけ（`findDrawnLinePointSnap`は描き始めの線の点を候補にしない）。
 *   - 描いている間に元の線を含めた結合後の形を見せる仕組みを持たない（結合は終えるときの`#reflectDrawnJoin`で初めてモデルへ反映する）。
 *   - 線を引く手順は、ドラッグによるフリーハンドの線・`Enter`や`Ctrl`＋クリックでの線の終了・線を引いている途中の「やり直し」で点を戻す仕組みを持たない
 *     （点を戻すのは取り消しの`removeDrawnLinePoint`。やり直しは`InputTracker.abortOngoingOperation`が作成途中の線を捨てる）。
 *
 * 前提（呼び出し側の責務）:
 *   - `commitDrawnLine`は作成途中の線があるときに呼ぶ。
 *   - 線を引く手順のメソッド（`findDrawnLineSnap`・`getDrawnLineLastPoint`・`moveDrawnLineTip`・`clickDrawnLine`・`finishDrawnLine`・`removeDrawnLinePoint`）は、
 *     作成途中の線があるとき（`isDrawingLine()`が真のとき）に呼ぶ。
 *   - `joinDraggedEndpoint`は呼び出し側が開いた編集操作の中で、選択モードのときに呼ぶ（記録の確定も呼び出し側）。
 *   - 新しい照会（`findDrawStartSnap`・`findDrawEndSnap`・`findDrawnLinePointSnap`・`findVertexDragSnap`・`isVertexSnap`）は`InputTracker`が呼ぶ。
 *     `findDrawnLinePointSnap`は作成途中の線があるときに呼ぶ（無ければ`null`）。
 *
 * 通知の回数（照会）: 新しい照会・`isVertexSnap`・今の照会（`findDrawSnap`・`findDragSnap`・`findDrawnLineSnap`）はモデル・記録先を変えず、通知しない。
 *
 * 通知の回数: `commitDrawnLine`は`cancelDraft`（1回）と`replaceShape`（1回）。`joinDraggedEndpoint`は`replaceShape`（1回）。
 *   `clickDrawnLine`は点を打つとき`replaceDraft`（1回）、閉じるとき`replaceDraft`と`commitDraft`（各1回）、つながって終えるとき`commitDrawnLine`と同じ。
 *   開いたまま終えるときは`finishDrawnLine(startSnap)`に任せるため、下の`finishDrawnLine`の行と同じ（吸い付きなしなら`replaceDraft`と`commitDraft`、描き始めが端点なら`cancelDraft`と`replaceShape`、打った点が始点だけなら`cancelDraft`のみ）。
 *   `finishDrawnLine`は点が始点だけのとき`cancelDraft`（1回）、吸い付きなしで終えるとき`replaceDraft`と`commitDraft`（各1回）、描き始めが端点のとき`cancelDraft`と`replaceShape`（各1回）。
 *   `removeDrawnLinePoint`は`replaceDraft`（1回）または`cancelDraft`（1回）。
 *   `moveDrawnLineTip`は`replaceDraft`（1回。作成途中の線が続けて引く線の形でなければ何も呼ばない）。
 */
export class EndpointSnapper {
    /**
     * 図形一式と作成途中の図形を保持するモデル。
     * @type {import('../core/VectorModel.js').VectorModel}
     */
    #model;

    /**
     * 編集操作の開始・確定を受け取る記録先（実体はmain.jsが注入するHistoryManager）。
     * @type {import('./ShapeInserter.js').EditRecorder}
     */
    #editRecorder;

    /**
     * 画面上の長さをワールド座標の長さへ換算する注入関数。呼び出しのたびに使う。
     * @type {(length: number) => number}
     */
    #screenLengthToWorld;

    /**
     * @param {Object} deps - 依存オブジェクト
     * @param {import('../core/VectorModel.js').VectorModel} deps.model - 図形一式と作成途中の図形を保持するモデル
     * @param {import('./ShapeInserter.js').EditRecorder} deps.editRecorder - 編集操作の記録先（実体はHistoryManager）
     * @param {(length: number) => number} deps.screenLengthToWorld - 画面上の長さ→ワールド座標の長さの換算関数
     */
    constructor({ model, editRecorder, screenLengthToWorld }) {
        this.#model = model;
        this.#editRecorder = editRecorder;
        this.#screenLengthToWorld = screenLengthToWorld;
    }

    /**
     * 直線・曲線のツールで描き始めるときの吸い付く端点を照会する。
     * `isSnapDrawShapeType(shapeType)`が偽（直線・曲線のツール以外）なら`screenLengthToWorld`も呼ばず`null`。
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
     *   1. `joinSnap = findDrawSnap(shapeType, point)`（直線・曲線のツールだけ結果が出る）。
     *   2. `isVertexSnapDrawStartShapeType(shapeType)`が偽なら`joinSnap`を返す。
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
     * @param {import('../shapes/PathJoinRules.js').EndpointRef|import('../shapes/VertexSnapRules.js').VertexSnap|null} startSnap 描き始めの吸い付き（吸い付くだけなら無いものとして扱う）
     * @param {{x: number, y: number}} point 照会する点（ワールド座標。丸めていないカーソル位置）
     * @returns {import('../shapes/EndpointSnapRules.js').SnapTarget|import('../shapes/EndpointSnapRules.js').DrawnStartSnap|import('../shapes/VertexSnapRules.js').VertexSnap|null} 吸い付き先。無ければnull
     */
    findDrawnLinePointSnap(startSnap, point) {
        const drawn = this.#model.getDraftShape();
        if (drawn === null || drawn === undefined) {
            return null;
        }
        const joinSnap = this.findDrawnLineSnap(startSnap, point);
        const usable = this.#toUsableSnap(startSnap);
        const excluded = usable === null || usable === undefined || isDrawnStartSnap(usable)
            ? []
            : [usable.shapeId];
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
     * 吸い付きの結果が吸い付くだけ（表示を中が白の正方形にするもの）かを返す。`VertexSnapRules.isVertexSnap`の結果。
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
     *   2. `#reflectDrawnJoin(作成途中の図形, startSnap, endSnap, 作成途中の図形, tool)`で次の3.〜6.を行う（`finishDrawnLine`と共有）。
     *   3. `planDrawnLineJoin`で計画を作る（許容距離は`screenLengthToWorld(JOIN_TOLERANCE_SCREEN_PX)`）。作成途中の図形が無ければ計画なし。
     *   4. `model.cancelDraft()`で作成途中の線（直線・曲線のツールの線）を捨てる。
     *   5. 計画が`null`なら何も起きない（`beginEdit`/`commitEdit`を呼ばない）。
     *   6. `editRecorder.beginEdit()` → `model.replaceShape(..., { keepId, removeIds, select: false })` → `editRecorder.commitEdit()`。
     *   7. `true`を返す。
     *
     * @param {import('../shapes/PathJoinRules.js').EndpointRef|import('../shapes/VertexSnapRules.js').VertexSnap|null} startSnap 描き始めの点が吸い付いた端点（吸い付くだけ・変えられなくなった図形の端点は`null`と同じ扱い）
     * @param {import('../shapes/PathJoinRules.js').EndpointRef|import('../shapes/VertexSnapRules.js').VertexSnap|null} endSnap 描き終えの点が吸い付いた端点（吸い付くだけ・変えられなくなった図形の端点は`null`と同じ扱い。`DrawnStartSnap`は渡さない）
     * @param {string} [tool] ツールの種類（`InputTracker`の図形種別。解釈せず`PathJoinRules`へ渡す）。省くと作成途中の線の区間の種類から読む
     * @returns {boolean} 反映（または何も起きない扱い）にしたか。両方nullのときだけfalse
     */
    commitDrawnLine(startSnap, endSnap, tool) {
        startSnap = this.#toUsableSnap(startSnap);
        endSnap = this.#toUsableSnap(endSnap);
        if (startSnap === null && endSnap === null) {
            return false;
        }
        const drawn = this.#model.getDraftShape();
        this.#reflectDrawnJoin(drawn, startSnap, endSnap, drawn, tool);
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
     * @param {import('../shapes/PathJoinRules.js').EndpointRef|import('../shapes/VertexSnapRules.js').VertexSnap|null} snap 吸い付いた端点（吸い付くだけなら結合しない）
     * @returns {boolean} 反映したか（計画がnullのときfalse）
     */
    joinDraggedEndpoint(dragged, snap) {
        snap = this.#toUsableSnap(snap);
        const plan = planEndpointDragJoin(
            this.#model.getEditableShapes(),
            dragged,
            snap,
            this.#screenLengthToWorld(JOIN_TOLERANCE_SCREEN_PX)
        );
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
     * 直線のツールの作成途中の線は直線か直線の区間だけの開いたパス、曲線のツールの作成途中の線は`'bezier'`の区間の開いたパス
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
     * @param {import('../shapes/PathJoinRules.js').EndpointRef|import('../shapes/VertexSnapRules.js').VertexSnap|null} startSnap 描き始めの点が吸い付いた端点（吸い付くだけ・変えられなくなった図形の端点は`null`と同じ扱い）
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
     * @param {string} [tool] ツールの種類（解釈せず`PathJoinRules`へ渡す）。省くと作成途中の線の区間の種類から読む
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
     *   2. `endSnap`が始点への吸い付きで作成途中の線が閉じられるなら、`#commitDrawnShape(buildFinishedDrawnLine(作成途中の図形, true, tool))`（閉じて終える）で`false`。
     *   3. 付いてくる線の先が最後の点と重なる（許容距離は`screenLengthToWorld(JOIN_TOLERANCE_SCREEN_PX)`）なら、`finishDrawnLine(startSnap, tool)`（開いたまま終える）で`false`。
     *   4. `endSnap`が`null`でなく始点への吸い付きでもなければ、`commitDrawnLine(startSnap, endSnap, tool)`（つながって終える）で`false`。
     *   5. それ以外（始点への吸い付きでも閉じられないときを含む）は`model.replaceDraft(addDrawnPoint(作成途中の図形, tool))`（点を打つ。記録先に触れない）で`true`。
     *
     * 吸い付くだけ（□）の`endSnap`は`#toUsableSnap`で`null`と同じになるため、2.（始点で閉じる）・4.（端点につながる）に当たらず、3.（最後の点と重なる）を先に見て、5.で点を打つ
     * （付いてくる線の先は直前の`mousemove`で吸い付いた頂点の座標へ動かしてあるため、その位置に点が打たれる）。
     * □の位置で終えるには、同じ位置でもう一度クリックする（3.）・`Esc`・ツールの切り替え（`finishDrawnLine`で開いたまま終える）。
     * 注意:
     *   - 3.が4.より先のため、`Ctrl`で吸い付きを止めて端点の上に点を打った直後に、`Ctrl`を離して少し動かしその点でクリックすると、つながらず開いたまま終わる。
     *   - 終えて`false`を返した後は入力が待機状態へ戻るため、閉じる・つながるの1回目で終わった後のダブルクリックの2回目は、新しい線の描き始めになる。
     *
     * @param {import('../shapes/PathJoinRules.js').EndpointRef|import('../shapes/VertexSnapRules.js').VertexSnap|null} startSnap 描き始めの点が吸い付いた端点（吸い付くだけ・変えられなくなった図形の端点は`null`と同じ扱い）
     * @param {import('../shapes/EndpointSnapRules.js').SnapTarget|import('../shapes/EndpointSnapRules.js').DrawnStartSnap|import('../shapes/VertexSnapRules.js').VertexSnap|null} endSnap 直前の照会結果（吸い付くだけ・変えられなくなった図形の端点は`null`と同じ扱い。`DrawnStartSnap`は始点への吸い付き）
     * @param {string} [tool] ツールの種類（解釈せず`PathJoinRules`へ渡す）。省くと作成途中の線の区間の種類から読む
     * @returns {boolean} 点を打って引き続けるならtrue、終えた（または何もしなかった）ならfalse
     */
    clickDrawnLine(startSnap, endSnap, tool) {
        startSnap = this.#toUsableSnap(startSnap);
        endSnap = this.#toUsableSnap(endSnap);
        const drawn = this.#model.getDraftShape();
        if (drawn === null || drawn === undefined) {
            return false;
        }
        if (isDrawnStartSnap(endSnap) && canCloseDrawnLine(drawn)) {
            this.#commitDrawnShape(buildFinishedDrawnLine(drawn, true, tool));
            return false;
        }
        if (isOnLastDrawnPoint(drawn, this.#screenLengthToWorld(JOIN_TOLERANCE_SCREEN_PX))) {
            this.finishDrawnLine(startSnap, tool);
            return false;
        }
        if (endSnap !== null && endSnap !== undefined && !isDrawnStartSnap(endSnap)) {
            this.commitDrawnLine(startSnap, endSnap, tool);
            return false;
        }
        this.#model.replaceDraft(addDrawnPoint(drawn, tool));
        return true;
    }

    /**
     * 線を引いている途中の線を、打った点だけで開いたまま終える（`Esc`・ツールの切り替え・最後の点のクリック）。戻り値なし。
     *
     * 処理順:
     *   1. 作成途中の図形が無ければ何もしない。
     *   2. `buildFinishedDrawnLine(作成途中の図形, false, tool)`が`null`（打った点が始点だけ）なら`model.cancelDraft()`だけ（何も残さない。記録しない）。
     *   3. `startSnap`が`null`なら`#commitDrawnShape(終えた線)`。
     *   4. それ以外は`#reflectDrawnJoin(終えた線, startSnap, null, 作成途中の図形, tool)`（描き始めの線の続きとして描き足す。計画が`null`なら作成途中の線を捨てるだけ）。
     *      ツールの種類を省いたときは、描いた区間の種類を作成途中の線から読む（点2つの終えた線は`Line`で区間の種類を持たないため）。
     *
     * @param {import('../shapes/PathJoinRules.js').EndpointRef|import('../shapes/VertexSnapRules.js').VertexSnap|null} startSnap 描き始めの点が吸い付いた端点（吸い付くだけ・変えられなくなった図形の端点は`null`と同じ扱い）
     * @param {string} [tool] ツールの種類（解釈せず`PathJoinRules`へ渡す）。省くと作成途中の線の区間の種類から読む
     */
    finishDrawnLine(startSnap, tool) {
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
        this.#reflectDrawnJoin(finished, startSnap, null, drawn, tool);
    }

    /**
     * 線を引いている途中の最後の点を消す。記録先に触れない。
     *
     * 処理順:
     *   1. 作成途中の図形が無ければ`false`。
     *   2. `removeLastDrawnPoint(作成途中の図形)`が`null`（打った点が始点だけ）なら`model.cancelDraft()`で`false`（引くのをやめる）。
     *   3. それ以外は`model.replaceDraft(消した線)`で`true`。
     *
     * @param {string} [tool] ツールの種類（解釈せず`PathJoinRules`へ渡す）。省くと作成途中の線の区間の種類から読む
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
     * 結合に使えない吸い付きを外す。吸い付くだけ（`VertexSnap`）は`null`にする（結合として扱わない唯一の関門）。
     * 引き始めた後で変えられなくなった図形の端点への吸い付きも外す（線を引いている途中に、一覧の行のドラッグでロックしたフォルダの中へ動かされた場合など）。
     * 吸い付くだけ以外では、`null`・`undefined`・始点への吸い付きはそのまま。`model.getShapes()`にあるのに`model.getEditableShapes()`に無い図形の端点なら`null`。
     * それ以外（今ある変えられる図形・もう無い図形）はそのまま。モデル・記録先を変えない。
     * @param {import('../shapes/PathJoinRules.js').EndpointRef|import('../shapes/EndpointSnapRules.js').DrawnStartSnap|import('../shapes/VertexSnapRules.js').VertexSnap|null|undefined} snap 吸い付き
     * @returns {import('../shapes/PathJoinRules.js').EndpointRef|import('../shapes/EndpointSnapRules.js').DrawnStartSnap|null|undefined} 結合に使える吸い付き。外すときはnull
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
     * `model.replaceDraft(shape)` → `editRecorder.beginEdit()` → `model.commitDraft({ atInsertTarget: true })`（描き込む先（行の上・フォルダの中・一番下）へ入る。描き込む先が無ければ最前面）→ `editRecorder.commitEdit()`。
     * @param {Object} shape 終えた線（`buildFinishedDrawnLine`の結果）
     */
    #commitDrawnShape(shape) {
        this.#model.replaceDraft(shape);
        this.#editRecorder.beginEdit();
        this.#model.commitDraft({ atInsertTarget: true });
        this.#editRecorder.commitEdit();
    }

    /**
     * 線を、吸い付いた端点での描き足し・結合・閉じる操作として反映する（`commitDrawnLine`と`finishDrawnLine`が共有）。
     *
     * 処理順:
     *   1. `drawn`が無ければ計画なし。あれば`planDrawnLineJoin`で計画を作る（許容距離は`screenLengthToWorld(JOIN_TOLERANCE_SCREEN_PX)`）。
     *   2. `model.cancelDraft()`で作成途中の線を捨てる。
     *   3. 計画が`null`なら終わる（`beginEdit`/`commitEdit`を呼ばない）。
     *   4. `editRecorder.beginEdit()` → `model.replaceShape(..., { keepId, removeIds, select: false })` → `editRecorder.commitEdit()`。
     *
     * `replaceShape`の戻り値は見ない（計画が有効なら`null`にならないため）。
     *
     * @param {Object|null|undefined} drawn 結合できる線（作成途中の図形、または`finishDrawnLine`が組み立てた終えた線）
     * @param {import('../shapes/PathJoinRules.js').EndpointRef|null} startSnap 描き始めの点が吸い付いた端点
     * @param {import('../shapes/PathJoinRules.js').EndpointRef|null} endSnap 描き終えの点が吸い付いた端点
     * @param {Object} [drawnKindSource] `tool`を省いたときだけ描いた区間の種類を読む作成途中の線（省くと`drawn`）
     * @param {string} [tool] ツールの種類（解釈せず`planDrawnLineJoin`へ渡す）
     */
    #reflectDrawnJoin(drawn, startSnap, endSnap, drawnKindSource, tool) {
        const plan = drawn === null || drawn === undefined
            ? null
            : planDrawnLineJoin(
                this.#model.getEditableShapes(),
                drawn,
                startSnap,
                endSnap,
                this.#screenLengthToWorld(JOIN_TOLERANCE_SCREEN_PX),
                drawnKindSource,
                tool
            );
        this.#model.cancelDraft();
        if (plan === null) {
            return;
        }

        this.#editRecorder.beginEdit();
        this.#model.replaceShape(plan.targetId, plan.path, {
            keepId: plan.keepId,
            removeIds: plan.removeIds,
            select: false
        });
        this.#editRecorder.commitEdit();
    }
}
