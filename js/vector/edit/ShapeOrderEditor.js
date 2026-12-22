/**
 * 責務: 選んでいるまとまり（図形・フォルダ）の重なり順の変更（規則`../../common/edit/ShapeOrderRules.js`で求めた、兄弟の並びごとの並び）と、
 * 行のドラッグでの出し入れ・並べ替え（`moveTo`）を、モデルへ反映する1件の編集操作を担う。DOMに触れない。
 */
import { canReorderSelected, reorderSelected } from '../../common/edit/ShapeOrderRules.js';
import { isSameTree, itemIdOf, listSiblingLists, mapSiblingLists } from '../../common/core/GroupTreeRules.js';
import { resolveSelectedUnitIds } from '../../common/core/GroupSelectionRules.js';
import { moveItems } from '../../common/core/ItemPlaceRules.js';

/**
 * 選んでいるまとまりの重なり順を変える1件の編集操作と、動かすまとまりを場所へ動かす1件の編集操作（`moveTo`）を行うクラス。
 * `apply`はキー（`wiring/VectorShortcutActions`の`performShapeOrder`）の手順、`moveTo`は一覧の行のドラッグの手順である。
 * 用途は、機体の絵で円を多角形より手前に描くための重なり順の変更である。
 * 入口はこの2つ（メニューの4項目はキーと同じ`performShapeOrder`を呼ぶ）だけで、重なり順を変えるボタンは持たない。
 *
 * 表示・ロックの影響を受けない：隠れている・ロックされているまとまりも、キー・行のドラッグで並べ替え・出し入れできる。
 * 選んでいるまとまりは`isSelected`・`getSelectedGroupIds()`＝全部の選択から求める。
 * 隠れている・ロックされているものにも働くのは、`GroupEditor`のまとめる・解除と`ItemRenameEditor`も同じである。
 *
 * 依存の制約:
 *   - importは`../../common/edit/ShapeOrderRules.js`（`common/edit/`内）と、`core/GroupTreeRules.js`・`core/GroupSelectionRules.js`・`core/ItemPlaceRules.js`（状態を持たない規則の関数。
 *     `edit/ → core/`の例外）のみ。VectorModel・HistoryManagerはimportせず、インスタンスを注入で受け取る。
 *   - `model`は`getItems`・`isSelected`・`getSelectedGroupIds`・`rearrangeItems`だけを使う。
 *   - InputTrackerには依存しない。DOMに触れない。
 *   - 図形種別の分岐・図形固有のプロパティ名・idの形式・操作モードの知識を持たない（読むのは共通プロパティ`id`のみ）。
 *   - `try/catch`を持たない。
 *
 * 前提（呼び出し側の責務）:
 *   - ドラッグ中でないこと（`apply`は`wiring/VectorShortcutActions`の`performShapeOrder()`が判定する。`moveTo`は一覧の行のドラッグの配線が、
 *     ドラッグの終わりにだけ呼ぶことで守る）。
 *   - `apply`は選択集合が空なら何もしない（操作モードは知らない。ペン・曲線ツール・フリーハンドで描いたパスを選んでいるときも選択集合は空でなく働く。持ち替えで選択を保つ場合がある）。
 *     `moveTo`は選択が空でも働く。
 *   本クラスは進行中の入力操作の中断・モード切り替えを行わない
 *   （選択集合が空でない状態では作成途中の図形が無い。描き始めで選択を外すため）。
 */
export class ShapeOrderEditor {
    /**
     * 図形一式と選択集合を保持するモデル（`getItems`・`isSelected`・`getSelectedGroupIds`・`rearrangeItems`だけを使う）。
     * @type {import('../../common/core/VectorModel.js').VectorModel}
     */
    #model;

    /**
     * 編集操作の開始・確定を受け取る記録先（実体はVectorEditorSetupが注入するHistoryManager）。
     * @type {import('./ShapeInserter.js').EditRecorder}
     */
    #editRecorder;

    /**
     * @param {Object} deps - 依存オブジェクト
     * @param {import('../../common/core/VectorModel.js').VectorModel} deps.model - 図形一式と選択集合を保持するモデル
     * @param {import('./ShapeInserter.js').EditRecorder} deps.editRecorder - 編集操作の記録先（実体はHistoryManager）
     */
    constructor({ model, editRecorder }) {
        this.#model = model;
        this.#editRecorder = editRecorder;
    }

    /**
     * `apply(operation)`が並びを変えうるか（どれかの兄弟の並びで`canReorderSelected`が真か）を、何も変えずに返す照会。
     * キーの経路（`apply`）と同じ`#resolveOrderPlan`で決めるため、結果は`apply(operation)`が何かするかと一致する。記録先を呼ばない。
     * @param {import('../../common/edit/ShapeOrderRules.js').ShapeOrderOperation} operation 操作
     * @returns {boolean} 並びを変えうるなら true
     * @throws {Error} 未知の操作のとき
     */
    canApply(operation) {
        return this.#resolveOrderPlan(operation).canApply;
    }

    /**
     * 選んでいるまとまり（選んでいるフォルダと、選んでいるフォルダの中に無い選ばれている図形）の重なり順を変える。
     * 動くのは兄弟の並び（いちばん外側と各フォルダの`children`）ごとで、隣のフォルダの中へは入らない。
     * フォルダは並びの1要素として動き、選んでいるフォルダの中の並びには「選択中」が無いため動かない。
     *
     * 処理順:
     *   1. `model.getItems()`から兄弟の並びを作り、選んでいるまとまりのidを求める。
     *   2. どの並びでも`canReorderSelected`が偽なら、何も呼ばずに`false`（`beginEdit`も呼ばないため履歴は増えない）。
     *      未知の操作はここで規則が`Error`をthrowする（`beginEdit`より前のため対が崩れない）。
     *   3. `editRecorder.beginEdit()` → `model.rearrangeItems(各並びを`reorderSelected`で並べ替えた入れ子)` → `editRecorder.commitEdit()`。
     *   4. `rearrangeItems`の戻り値を返す。
     *
     * @param {import('../../common/edit/ShapeOrderRules.js').ShapeOrderOperation} operation 操作
     * @returns {boolean} 並びを変えたか
     * @throws {Error} 未知の操作のとき
     */
    apply(operation) {
        const { items, isUnit, canApply } = this.#resolveOrderPlan(operation);
        if (!canApply) {
            return false;
        }
        const nextItems = mapSiblingLists(items, (list) => reorderSelected(list, isUnit, operation));
        this.#editRecorder.beginEdit();
        const changed = this.#model.rearrangeItems(nextItems);
        this.#editRecorder.commitEdit();
        return changed;
    }

    /**
     * 動かすまとまり（アイテムのid）を`place`の場所へ動かす（一覧の行のドラッグの結果）1件の編集操作。
     * 選択・選んでいるフォルダ・折りたたみは変えない（選択・選んでいるフォルダは`rearrangeItems`の既定で、不変条件に絞られる）。
     * 行のドラッグで動かして空になったフォルダは残る。作成途中の図形は`getItems()`の入れ子に無いため、線を引いている途中のドラッグでも残る。
     *
     * 処理順:
     *   1. `moveItems(model.getItems(), new Set(ids), place)`で新しい入れ子を求める。
     *   2. `null`（入れられない場所・動かすものが無い）か、今と同じ構造（`isSameTree`）なら、何も呼ばずに`false`（`beginEdit`も呼ばないため履歴は増えない）。
     *   3. `editRecorder.beginEdit()` → `model.rearrangeItems(nextItems)` → `editRecorder.commitEdit()`。
     *   4. `rearrangeItems`の戻り値を返す。
     *
     * @param {Array<string>} ids 動かすアイテムのid（図形のid・フォルダのid）
     * @param {import('../../common/core/ItemPlaceRules.js').ItemPlace|null} place 入れる場所
     * @returns {boolean} 入れ子を変えたか
     */
    moveTo(ids, place) {
        const items = this.#model.getItems();
        const nextItems = moveItems(items, new Set(ids), place);
        if (nextItems === null || isSameTree(items, nextItems)) {
            return false;
        }
        this.#editRecorder.beginEdit();
        const changed = this.#model.rearrangeItems(nextItems);
        this.#editRecorder.commitEdit();
        return changed;
    }

    /**
     * 選んでいるまとまりの`isUnit`・兄弟の並びごとの判定を求める（`apply`と`canApply`の共通の判定）。
     * @param {import('../../common/edit/ShapeOrderRules.js').ShapeOrderOperation} operation 操作
     * @returns {{ items: Array<Object>, isUnit: (item: Object) => boolean, canApply: boolean }} 入れ子・まとまりの判定・どれかの並びで並びが変わるか
     * @throws {Error} 未知の操作のとき
     */
    #resolveOrderPlan(operation) {
        const items = this.#model.getItems();
        const unitIds = new Set(resolveSelectedUnitIds({
            items,
            isSelected: (id) => this.#model.isSelected(id),
            selectedGroupIds: new Set(this.#model.getSelectedGroupIds())
        }));
        const isUnit = (item) => unitIds.has(itemIdOf(item));
        const canApply = listSiblingLists(items).some((list) => canReorderSelected(list, isUnit, operation));
        return { items, isUnit, canApply };
    }
}
