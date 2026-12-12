/**
 * 責務: 点の追加・削除・切り替え（ヒゲをしまう・引き出す）を、規則（`shapes/PathVertexRules`・`shapes/AnchorConvertRules`）でそれぞれ1件の編集操作として行う手順と、削除・切り替えができるかの照会を担う。
 * DOM・操作モードの解釈・図形種別の判定（パスかの判定は規則に任せる）・ハンドル名の形式を持たない。
 */
// 依存の向き: `edit/`から`core/`（状態を持たない規則の関数）・`shapes/`（図形をまたぐ規則の関数）への下向きの依存のみ（`main.js → edit → io → core → shapes`の一方向に沿い、どちらも`edit/`を読まないため循環しない）。
import { collectVertexTargets } from '../core/VertexTargetRules.js';
import { planVertexInsertion, planVertexRemoval, isAnchorToolShape } from '../shapes/PathVertexRules.js';
import { canConvertAnchor, planAnchorRetraction, planAnchorPull } from '../shapes/AnchorConvertRules.js';

/**
 * 点の追加・削除・切り替えの編集操作クラス。main.jsが1つだけ生成する。
 *
 * - 点のツール（`insertAnchorAt`・`removeAnchorAt`・`retractAnchorAt`）：押した図形・点を指定して、追加・削除・ヒゲをしまうを行う。点のツールが効く図形は`isAnchorToolShape`（直線の図形・パス）。切り替えはパスだけ（`canConvertAnchor`）。
 * - 切り替えの引き出し（`beginAnchorPull`→`previewAnchorPull`の繰り返し→`endAnchorPull`）：元の図形・点・`selects`を控え、控えの元の図形から毎回計算し直して差し替える。記録（`beginEdit`・`commitEdit`）は呼び出し側（`InputTracker`）が挟む。
 * - 照会（`canConvertAnchorAt`）：その点が切り替えられる点か（純粋な照会。ペンの`Alt`の入口に使う）。
 * - 追加（`insertAt`）：ダブルクリックした位置に最も近い区間の上へ点を足す。足した点だけが選ばれた状態になる。
 * - 削除（`removeSelectedVertices`）：頂点の選択で選んでいる点を消す。図形ごと消える組は`deleteShapes`で図形のアイテムだけを除く（入っていたフォルダは空になっても残る）。
 * - 照会（`canRemoveSelectedVertices`）：消せる点があるか（純粋な照会）。
 * - 足す・消すの計算（形・区間の種類・角・図形ごと消えるか）は`shapes/PathVertexRules`に任せる。
 * - それぞれ`beginEdit`と`commitEdit`で1回だけ挟み、取り消し1件にする（まとめの鍵なし。複数の図形の点を消しても1件）。何も変わらないときは記録先・モデルに触れない。
 * - 置き換えは`keepId: true`なので、図形の`id`・名前・表示・ロック・一覧での位置・フォルダの所属は変わらない。
 *
 * 追加の手順（`insertAt`）:
 *   1. `getEditableShapes()`から図形を探す（無ければ`false`）。
 *   2. `planVertexInsertion`が`null`なら記録先・モデルに触れず`false`。
 *   3. 足した点のハンドル名を、新しい図形の`getVertexHandleNames()`のうち`getVertexIndexForHandle(名前) === insertedIndex`のものとして求める（ハンドル名の形式は解釈しない）。
 *   4. `beginEdit` → `replaceShape(…, { keepId: true, select: true })`（その図形だけが選ばれる） → `setSelectedVertices`（足した点だけ） → `commitEdit`。
 *   `select: true`は頂点の選択から呼ぶ。選択集合が空でないのは選択モード・頂点の選択モード・グラデーションのモードと、作成モードのペン・曲線ツール・フリーハンドで描いたパスを選んでいる間だけ。`insertAt`は頂点の選択のモードから呼ぶので、この形を崩さない。
 *
 * 追加の手順（`insertAnchorAt`）: `isAnchorToolShape`が偽なら記録先・モデルに触れず`false`。真なら`insertAt`と同じ非公開の手順`#insertInto`。
 *
 * 削除の手順（`removeSelectedVertices`・`removeAnchorAt`。計画を当てる手順は非公開の`#applyRemovalPlan(plan, select)`の1か所）:
 *   1. 計画（`planVertexRemoval`）が空なら記録先・モデルに触れず`false`。
 *   2. `beginEdit` → `clearSelectedVertices`（先に空にして、途中の通知で古いハンドル名が残らないようにする） → 図形ごとの`replaceShape`（`select`は引数。`removeSelectedVertices`は`false`で選択を保ち、`removeAnchorAt`は`true`で残った図形だけを選ぶ） → 図形ごと消える組を`deleteShapes`（1つ以上のとき） → `commitEdit`。
 *   消した後は頂点の選択が空。`removeSelectedVertices`では残った図形は選ばれたまま、消えた図形は選択から外れる。
 *   `removeAnchorAt`は先頭で`isAnchorToolShape`が偽（四角・円・弧）なら記録先・モデルに触れず`false`（`planVertexRemoval`は四角も受けるため、この段で止める）。
 *
 * 切り替えの手順（`retractAnchorAt`）: `planAnchorRetraction`が`null`なら記録先・モデルに触れず`false`。`beginEdit` → 差し替え → `commitEdit`。
 *   差し替えは、`selects`が真なら`replaceShape(…, { keepId: true, select: true })`の後に`setSelectedVertices`（その点だけ）、偽なら`replaceShapesKeepingIds`（選択・描き込む先に触れない）。
 *
 * 依存の制約:
 *   - importは`core/VertexTargetRules`の`collectVertexTargets`と、`shapes/PathVertexRules`の`planVertexInsertion`・`planVertexRemoval`・`isAnchorToolShape`、`shapes/AnchorConvertRules`の3関数のみ。
 *   - `model`は`getEditableShapes`・`getShapes`・`getSelectedIds`・`getSelectedVertices`・`replaceShape`・`replaceShapesKeepingIds`・`setSelectedVertices`・`clearSelectedVertices`・`deleteShapes`だけを使う。
 *   - `editRecorder`（実体は`HistoryManager`）は`beginEdit`・`commitEdit`だけを使う。
 *   - 操作モードの値は解釈せず（`getMode`の戻り値を規則へ渡すだけ）、DOMを知らない。
 *   - 図形種別の分岐・図形固有のプロパティ名（ハンドル名の形式を含む）を持たない。
 *   - 再描画・カーソル・UI同期を自分で呼ばない。`try/catch`を持たない。
 *
 * 前提（呼び出し側の責務）: ドラッグ中でないこと・頂点の選択であること（`core/InputTracker`が判定する）。
 * 本クラスは進行中の入力操作の中断・モード切り替えを行わない。
 */
export class PathVertexEditor {
    /** @type {import('../core/VectorModel.js').VectorModel} */
    #model;

    /** @type {{ beginEdit: function(): void, commitEdit: function(): void }} */
    #editRecorder;

    /** @type {function(): string} */
    #getMode;

    /** @type {{shapeId: string, handle: string, selects: boolean, original: Object, vertexIndex: number}|null} 点の切り替えの引き出し中の控え */
    #anchorPull = null;

    /**
     * @param {Object} deps 依存
     * @param {import('../core/VectorModel.js').VectorModel} deps.model 図形一式と選択を保持するモデル
     * @param {{ beginEdit: function(): void, commitEdit: function(): void }} deps.editRecorder 履歴の記録先（`HistoryManager`）
     * @param {function(): string} deps.getMode 現在の操作モードを返す関数（値は解釈しない）
     */
    constructor({ model, editRecorder, getMode }) {
        this.#model = model;
        this.#editRecorder = editRecorder;
        this.#getMode = getMode;
    }

    /**
     * 図形の輪郭の上の点に最も近い区間へ、点を1つ足す。
     * 足せないとき（図形が無い・変えられない図形・円・弧・許容幅の外・頂点と同じ位置）は、記録先・モデルに一切触れず`false`。
     * 足せるときは`beginEdit`→`replaceShape`→`setSelectedVertices`→`commitEdit`の順で、取り消し1件になる。
     * カーソルの更新は呼ばない（`InputTracker.handleDoubleClick`側の説明を見る）。
     * @param {string} shapeId 足す相手の図形のid
     * @param {{x: number, y: number}} point ダブルクリックしたワールド座標
     * @param {number} tolerance 輪郭からの許容幅（ワールド座標）
     * @returns {boolean} 足したとき`true`
     */
    insertAt(shapeId, point, tolerance) {
        return this.#insertInto(shapeId, point, tolerance);
    }

    /**
     * 点のツール（点の追加）：図形の輪郭の上の点に最も近い区間へ、形を変えずに点を1つ足す。
     * 点のツールが効かない図形（四角・円・弧）・図形が無い・足せないときは、記録先・モデルに一切触れず`false`。
     * 足せるときは`insertAt`と同じ手順（取り消し1件。その図形だけを選び、足した点だけを選ぶ）。
     * @param {string} shapeId 足す相手の図形のid
     * @param {{x: number, y: number}} point 押したワールド座標
     * @param {number} tolerance 輪郭からの許容幅（ワールド座標）
     * @returns {boolean} 足したとき`true`
     */
    insertAnchorAt(shapeId, point, tolerance) {
        const shape = this.#findEditable(shapeId);
        if (!shape || !isAnchorToolShape(shape)) return false;
        return this.#insertInto(shapeId, point, tolerance);
    }

    /**
     * 点のツール（点の削除）：指定した点を消す。
     * 点のツールが効かない図形（四角・円・弧）・図形が無い・番号が得られない・消せないときは、記録先・モデルに一切触れず`false`。
     * 消せるときは、残った図形だけを選び、頂点の選択は空にする（取り消し1件。残りが1点以下なら図形ごと消える）。
     * @param {string} shapeId 図形のid
     * @param {string} handle 点のハンドル名
     * @returns {boolean} 消したとき`true`
     */
    removeAnchorAt(shapeId, handle) {
        const shape = this.#findEditable(shapeId);
        if (!shape || !isAnchorToolShape(shape)) return false;
        const vertexIndex = shape.getVertexIndexForHandle(handle);
        if (!Number.isInteger(vertexIndex) || vertexIndex < 0) return false;
        return this.#applyRemovalPlan(planVertexRemoval([{ shape, vertexIndex }]), true);
    }

    /**
     * 指定した点が、切り替えられる点（変えられるパスの点）かを返す（純粋な照会。図形・選択・履歴を変更しない）。
     * @param {string} shapeId 図形のid
     * @param {string} handle 点のハンドル名
     * @returns {boolean} 切り替えられるとき`true`（図形が無い・番号が得られないときは`false`）
     */
    canConvertAnchorAt(shapeId, handle) {
        const shape = this.#findEditable(shapeId);
        if (!shape) return false;
        return canConvertAnchor(shape, shape.getVertexIndexForHandle(handle));
    }

    /**
     * 点のツール（点の切り替え）：点の両側のヒゲをしまう。しまうものが無い・パスでない・図形が無いときは、記録先・モデルに一切触れず`false`。
     * @param {string} shapeId 図形のid
     * @param {string} handle 点のハンドル名
     * @param {boolean} selects 真なら、その図形だけを選び、その点だけを選ぶ。偽なら選択・描き込む先に触れない
     * @returns {boolean} しまったとき`true`
     */
    retractAnchorAt(shapeId, handle, selects) {
        const shape = this.#findEditable(shapeId);
        if (!shape) return false;
        const next = planAnchorRetraction(shape, shape.getVertexIndexForHandle(handle));
        if (next === null) return false;
        this.#editRecorder.beginEdit();
        this.#replaceForConvert(shapeId, handle, next, selects);
        this.#editRecorder.commitEdit();
        return true;
    }

    /**
     * 点の切り替えの引き出しを始める。元の図形・点の番号・ハンドル名・`selects`を控える。記録先・モデルには触れない。
     * 図形が無い・パスでない・番号が不正なら何も控えずに`false`。
     * @param {string} shapeId 図形のid
     * @param {string} handle 点のハンドル名
     * @param {boolean} selects 真なら、差し替えのたびにその図形だけ・その点だけを選ぶ
     * @returns {boolean} 控えたとき`true`
     */
    beginAnchorPull(shapeId, handle, selects) {
        const shape = this.#findEditable(shapeId);
        if (!shape) return false;
        const vertexIndex = shape.getVertexIndexForHandle(handle);
        if (!canConvertAnchor(shape, vertexIndex)) return false;
        this.#anchorPull = { shapeId, handle, selects, original: shape, vertexIndex };
        return true;
    }

    /**
     * 引き出し中の図形を、控えの元の図形から`point`を出る側のヒゲの先として計算し直して差し替える。記録先には触れない（記録は呼び出し側が挟む）。
     * 控えが無い・計算できないときは何もしない。
     * @param {{x: number, y: number}} point 出る側のヒゲの先（ワールド座標）
     * @returns {void}
     */
    previewAnchorPull(point) {
        const pull = this.#anchorPull;
        if (pull === null) return;
        const next = planAnchorPull(pull.original, pull.vertexIndex, point);
        if (next === null) return;
        this.#replaceForConvert(pull.shapeId, pull.handle, next, pull.selects);
    }

    /**
     * 点の切り替えの引き出しの控えを消す。
     * @returns {void}
     */
    endAnchorPull() {
        this.#anchorPull = null;
    }

    /**
     * 選んでいる点を消せるかを返す（純粋な照会。図形・選択・履歴を変更しない）。
     * @returns {boolean} 消せる点があるとき`true`（頂点の選択以外のモード・点なしでは`false`）
     */
    canRemoveSelectedVertices() {
        return planVertexRemoval(this.#collectTargets()).length > 0;
    }

    /**
     * 選んでいる点を消す。
     * 消せる点が無いときは、記録先・モデルに一切触れず`false`。
     * 消せるときは`beginEdit`→`clearSelectedVertices`→図形ごとの`replaceShape`→（図形ごと消える組があれば）`deleteShapes`→`commitEdit`の順で、取り消し1件になる。
     * @returns {boolean} 消したとき`true`
     */
    removeSelectedVertices() {
        return this.#applyRemovalPlan(planVertexRemoval(this.#collectTargets()), false);
    }

    /**
     * 削除の計画を当てる（`removeSelectedVertices`・`removeAnchorAt`の共通の手順。2か所に書かない）。
     * 計画が空なら記録先・モデルに触れず`false`。
     * @param {Array<{ targetId: string, shape: Object|null }>} plan `planVertexRemoval`の結果
     * @param {boolean} select 真なら、残った図形だけを選ぶ。偽なら選択を保つ
     * @returns {boolean} 当てたとき`true`
     */
    #applyRemovalPlan(plan, select) {
        if (plan.length === 0) return false;
        this.#editRecorder.beginEdit();
        this.#model.clearSelectedVertices();
        const removedIds = [];
        for (const { targetId, shape } of plan) {
            if (shape === null) {
                removedIds.push(targetId);
                continue;
            }
            this.#model.replaceShape(targetId, shape, { keepId: true, select });
        }
        if (removedIds.length > 0) this.#model.deleteShapes(removedIds);
        this.#editRecorder.commitEdit();
        return true;
    }

    /**
     * 点を足す共通の手順（`insertAt`・`insertAnchorAt`。2か所に書かない）。
     * @param {string} shapeId 図形のid
     * @param {{x: number, y: number}} point 位置
     * @param {number} tolerance 許容幅
     * @returns {boolean} 足したとき`true`
     */
    #insertInto(shapeId, point, tolerance) {
        const shape = this.#findEditable(shapeId);
        if (!shape) return false;
        const plan = planVertexInsertion(shape, point, tolerance);
        if (plan === null) return false;
        const handle = plan.shape.getVertexHandleNames().find((name) => plan.shape.getVertexIndexForHandle(name) === plan.insertedIndex);
        this.#editRecorder.beginEdit();
        this.#model.replaceShape(shapeId, plan.shape, { keepId: true, select: true });
        this.#model.setSelectedVertices(handle === undefined ? [] : [{ shapeId, handle }]);
        this.#editRecorder.commitEdit();
        return true;
    }

    /**
     * 変えられる図形（隠れていない・ロックされていない）からidで探す。
     * @param {string} shapeId 図形のid
     * @returns {Object|undefined} 図形。無ければ`undefined`
     */
    #findEditable(shapeId) {
        return this.#model.getEditableShapes().find((s) => s.id === shapeId);
    }

    /**
     * 切り替えで作った図形を差し替える（`retractAnchorAt`・`previewAnchorPull`の共通の手順）。
     * @param {string} shapeId 図形のid
     * @param {string} handle 点のハンドル名
     * @param {Object} shape 新しい図形
     * @param {boolean} selects 真なら、その図形だけ・その点だけを選ぶ。偽なら選択・描き込む先に触れない
     * @returns {void}
     */
    #replaceForConvert(shapeId, handle, shape, selects) {
        if (selects) {
            this.#model.replaceShape(shapeId, shape, { keepId: true, select: true });
            this.#model.setSelectedVertices([{ shapeId, handle }]);
        } else {
            this.#model.replaceShapesKeepingIds([{ id: shapeId, shape }]);
        }
    }

    /**
     * 頂点の選択から、規則へ渡す対象（図形と頂点の番号の組）を集める。
     * 頂点の選択以外のモード・点なしなら空配列。図形が見つからない組・番号が得られない組は飛ばす。
     * @returns {Array<{ shape: Object, vertexIndex: number }>} 対象
     */
    #collectTargets() {
        return collectVertexTargets(this.#getMode(), this.#model.getSelectedIds(), this.#model.getSelectedVertices(), this.#model.getShapes());
    }
}
