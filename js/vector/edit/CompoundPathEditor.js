/**
 * 責務: フォルダの役割（ふつう・複合パス・切り抜き）の切り替え（複合パス⇔ふつう・切り抜き⇔ふつう、複合パス⇔切り抜きの入れ替え）を1件の編集操作として行う手順を担う。
 * 判定・計算は`core/`の規則に従う。DOMに触れない。
 */
import { FOLDER_ROLE, resolveFolderRoleToggle } from '../../common/core/FolderRoleRules.js';

/**
 * フォルダの役割の切り替え操作を行うクラス。
 *
 * 依存の制約:
 *   - importは`core/`の`FolderRoleRules`のみ（`edit/`内の例外。状態を持たない規則の関数）。
 *   - `model`は`getItems`・`setGroupRole`だけを使う。操作モード・選択・ドラッグ中は見ない（受理の判定は呼び出し側が行う）。
 *   - ロック中を知らない（ロック中かの判定は呼び出し側）。
 *   - `try/catch`を持たない。
 *
 * 受理の判定（選んでいるフォルダが1つで変えられるか・ロック中・ドラッグ中・行のドラッグ中でないか）は、
 * 呼び出し側の`ItemListWiring`が`core/GroupCommandRules`の`canToggleCompound`で行う。
 * 使う側は`wiring/ItemListWiring`だけで、複合パスのボタンと、`VectorEditorSetup`が注入するメニュー項目が`toggleCompound`を通して`toggle`を呼び、切り抜きのボタンが`toggleClip`を呼ぶ。
 * `VectorEditorSetup`が`new CompoundPathEditor({ model, editRecorder })`で、`ItemStateEditor`の次に生成して注入する。
 *
 * `GroupEditor`に置かない理由：`GroupEditor`の責務は入れ子を変える操作で、属性（役割）の切り替えは別の責務のため
 * （値の切り替えを1件の編集操作にする`ItemStateEditor`と同じ形の別のクラス）。
 *
 * 図形を選んだ状態から1回の操作で複合パスを作る入口・`Ctrl`+`8`などのキーの割り当て・右クリックのメニューは持たない
 * （入口は、選んだフォルダを切り替える`toggle`・`toggleClip`だけ）。
 */
export class CompoundPathEditor {
    /**
     * アイテムの入れ子を保持するモデル。
     * @type {import('../../common/core/VectorModel.js').VectorModel}
     */
    #model;

    /**
     * 編集操作の開始・確定を受け取る記録先（実体はHistoryManager）。
     * @type {import('./ShapeInserter.js').EditRecorder}
     */
    #editRecorder;

    /**
     * @param {Object} deps - 依存オブジェクト
     * @param {import('../../common/core/VectorModel.js').VectorModel} deps.model - アイテムの入れ子を保持するモデル
     * @param {import('./ShapeInserter.js').EditRecorder} deps.editRecorder - 編集操作の記録先（実体はHistoryManager）
     */
    constructor({ model, editRecorder }) {
        this.#model = model;
        this.#editRecorder = editRecorder;
    }

    /**
     * フォルダの複合パスの切り替え（ふつう⇔複合パス、切り抜き→複合パスの入れ替え）を行う（1件の編集操作）。
     * 無いid・フォルダでないidなら`beginEdit`も呼ばずに`false`。
     * 1件の記録になり、取り消し1回で戻る（`SnapshotAdapter.capture`の`document`がフォルダの`compound`・`clip`を含むため）。
     * 中の図形のスタイルは書き換えず、フォルダへの出し入れ（入れ子の変更）もしない。
     * @param {string} groupId - フォルダのid
     * @returns {boolean} 変更したか
     */
    toggle(groupId) {
        return this.#toggleRole(groupId, FOLDER_ROLE.COMPOUND);
    }

    /**
     * フォルダの切り抜きの切り替え（ふつう⇔切り抜き、複合パス→切り抜きの入れ替え）を行う（1件の編集操作）。
     * 戻り値・記録・取り消しは`toggle`と同じ。
     * @param {string} groupId - フォルダのid
     * @returns {boolean} 変更したか
     */
    toggleClip(groupId) {
        return this.#toggleRole(groupId, FOLDER_ROLE.CLIP);
    }

    /**
     * 役割`role`のボタンを押したときの変更を求め、1件の編集操作として反映する。
     * @param {string} groupId - フォルダのid
     * @param {'compound'|'clip'} role - 押されたボタンの役割
     * @returns {boolean} 変更したか
     */
    #toggleRole(groupId, role) {
        const change = resolveFolderRoleToggle(this.#model.getItems(), groupId, role);
        if (change === null) {
            return false;
        }
        this.#editRecorder.beginEdit();
        const changed = this.#model.setGroupRole(change.id, change.role);
        this.#editRecorder.commitEdit();
        return changed;
    }
}
