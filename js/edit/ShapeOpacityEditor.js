/**
 * 責務: 不透明度の欄の操作（スライダーの途中の見た目・確定、数字の欄の確定）を、欄の対象の行（図形・フォルダ）へ反映する編集操作（1回の確定を1件として記録）。
 * DOM・図形の種別・操作モードを知らない。
 */
import { buildOpacityFieldView, parseOpacityInput } from './OpacityFieldRules.js';

/**
 * 不透明度の欄の編集操作。
 * - スライダーを引く間（`previewOpacity`）は編集操作を開かず、`model.setItemOpacities`で映すだけ（履歴に積まない）。
 *   初回に対象の元の値を控えたセッションを作る。
 * - 離したとき（`commitPreview`）は対象を元の値へ戻してから、変わる行があれば`beginEdit` → 値 → `commitEdit`の1件で記録する
 *   （戻してから1件にするので、取り消しは引く前の値に戻る）。変わらなければ記録しない。
 *   今の欄の対象が控えた対象と食い違う（数・各位置のid・図形の対象のインスタンスのどれかが違う。図形が消えた・差し替わった・選択が変わった）ときは、セッションが壊れたとして記録せず捨てる。
 *   フォルダと図形を一緒に変えても1回の確定が1件。
 * - 数字の欄の確定（`setOpacity`）は、未確定のセッションがあれば先に確定し、変わる行があるときだけ1件記録する。
 * - 履歴は`editRecorder`の`beginEdit`・`commitEdit`だけで積む。
 * 欄の対象・押せるかの判定は`model.getOpacityTargets()`と`OpacityFieldRules`が決める。
 */
export class ShapeOpacityEditor {
    /** @type {{ getOpacityTargets: function(): Array<{id: string, opacity: number, shape: (Object|null)}>, setItemOpacities: function(Array<{id: string, opacity: number}>): boolean }} */
    #model;
    /** @type {{ beginEdit: function(): void, commitEdit: function(): (boolean|void) }} */
    #editRecorder;
    /** @type {{ targets: Array<{id: string, shape: (Object|null), opacity: number}>, value: number }|null} スライダーの途中のセッション（控えた元の値と最後に映した値） */
    #session = null;

    /**
     * @param {Object} deps - 注入する依存
     * @param {Object} deps.model - `getOpacityTargets`・`setItemOpacities`を持つモデル
     * @param {{ beginEdit: function(): void, commitEdit: function(): (boolean|void) }} deps.editRecorder - 履歴の記録先（`HistoryManager`）
     */
    constructor({ model, editRecorder }) {
        this.#model = model;
        this.#editRecorder = editRecorder;
    }

    /**
     * 欄の表示を返す（照会）。
     * @returns {import('./OpacityFieldRules.js').OpacityFieldView} 欄の表示
     */
    getView() {
        return buildOpacityFieldView({
            targetOpacities: this.#model.getOpacityTargets().map((target) => target.opacity)
        });
    }

    /**
     * スライダーを引く間の値を対象へ映す（履歴に積まない）。初回は対象の元の値を控えてセッションを作る。
     * @param {string} text - スライダーの値の文字
     * @returns {boolean} 映したか（欄が押せない・読めないときはfalse）
     */
    previewOpacity(text) {
        if (!this.getView().enabled) {
            return false;
        }
        const value = parseOpacityInput(text);
        if (value === null) {
            return false;
        }
        if (this.#session === null) {
            const targets = this.#model.getOpacityTargets().map((target) => ({
                id: target.id,
                shape: target.shape,
                opacity: target.opacity
            }));
            this.#session = { targets, value };
        }
        this.#session.value = value;
        this.#model.setItemOpacities(this.#session.targets.map((target) => ({ id: target.id, opacity: value })));
        return true;
    }

    /**
     * スライダーを離したとき、途中の値を1件の編集操作として確定する。
     * 元の値へ戻してから、変わる行があれば`beginEdit` → 値 → `commitEdit`。セッションが無い・壊れている・変わらないときは記録しない。
     * @returns {boolean} 1件記録したか
     */
    commitPreview() {
        const session = this.#session;
        if (session === null) {
            return false;
        }
        this.#session = null;
        const current = this.#model.getOpacityTargets();
        const same = current.length === session.targets.length
            && session.targets.every((target, index) => current[index].id === target.id && current[index].shape === target.shape);
        if (!same) {
            return false;
        }
        this.#model.setItemOpacities(session.targets.map((target) => ({ id: target.id, opacity: target.opacity })));
        const changes = session.targets
            .filter((target) => target.opacity !== session.value)
            .map((target) => ({ id: target.id, opacity: session.value }));
        if (changes.length === 0) {
            return false;
        }
        this.#editRecorder.beginEdit();
        this.#model.setItemOpacities(changes);
        this.#editRecorder.commitEdit();
        return true;
    }

    /**
     * 数字の欄の確定。未確定のスライダーのセッションがあれば先に確定する。
     * @param {string} text - 数字の欄の文字
     * @returns {boolean} 受理したか（押せない・読めないときはfalse。変わる行が無ければ記録せずtrue）
     */
    setOpacity(text) {
        this.commitPreview();
        if (!this.getView().enabled) {
            return false;
        }
        const value = parseOpacityInput(text);
        if (value === null) {
            return false;
        }
        const changes = this.#model.getOpacityTargets()
            .filter((target) => target.opacity !== value)
            .map((target) => ({ id: target.id, opacity: value }));
        if (changes.length === 0) {
            return true;
        }
        this.#editRecorder.beginEdit();
        this.#model.setItemOpacities(changes);
        this.#editRecorder.commitEdit();
        return true;
    }
}
