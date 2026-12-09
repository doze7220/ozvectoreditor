/**
 * 責務: 選択中で変えられる四角・円・弧・直線を、規則（`shapes/PathConvertRules`）で同じ見た目のパスへ置き換える1件の編集操作と、変えられるかの照会を担う。
 * DOM・操作モード・図形種別の判定（変えられる図形かの判定は規則に任せる）・ハンドル名の形式を持たない。
 */
// 依存の向き: `edit/`から`shapes/`（図形をまたぐ規則の関数）への下向きの依存のみ（`main.js → edit → io → core → shapes`の一方向に沿い、`shapes/`は`edit/`を読まないため循環しない）。
// check-rules-ignore import: edit/ → shapes/ の「出元だけ」への PathConvertEditor の追加は開発資料の反映（タスク5）で行う
import { isPathConvertibleShape, planPathConversion } from '../shapes/PathConvertRules.js';

/**
 * 選択中の四角・円・弧・直線をパスへ変換する1件の編集操作クラス。main.jsが1つだけ生成する。
 * メニューの「パスに変換」の押せる/押せないの同期（`canConvert`）と、押したときの処理（`convertSelected`）の共通の入口。
 *
 * `convertSelected()`の手順:
 *   1. `model.getEditableSelectedShapes()`から`planPathConversion`で変換の計画を作る。空なら記録先・モデルに触れず`false`。
 *   2. 頂点の選択の読み替えを、モデルに触れる前に求める。変える図形の組は、元の図形の`getVertexIndexForHandle(handle)`の番号を、
 *      新しいパスの`getVertexHandleNames()`のうち`getVertexIndexForHandle(名前)`がその番号になる名前へ読み替える（無ければ落とす）。
 *      ほかの図形の組はそのまま（元の並びの順を保つ）。ハンドル名の形式は解釈しない。変える図形の組が1つ以上あったかを控える（読み替えが要るか）。
 *   3. `editRecorder.beginEdit()` → 読み替えが要るときだけ`model.clearSelectedVertices()`
 *      （先に空にして、置き換えの途中の通知で、パスに四角・直線の古いハンドル名の頂点の選択が残ったまま描かれないようにする）
 *      → `model.replaceShapesKeepingIds(...)` → 読み替えが要るときだけ`model.setSelectedVertices(読み替えた組)` → `editRecorder.commitEdit()`。`true`を返す。
 *   読み替えが要らない（変える図形の頂点を選んでいない）ときは、頂点の選択に触れない。
 *
 * 図形が複数でも`beginEdit`・`commitEdit`の1対（取り消し1件）。
 * 行の値（名前・表示・ロック・不透明度・並び・フォルダ・複合パス／切り抜きの中の位置）と図形のid・図形の選択は、
 * `replaceShapesKeepingIds`が同じidのまま図形だけを差し替えるので保たれる。
 *
 * 依存の制約:
 *   - importは`../shapes/PathConvertRules.js`の`isPathConvertibleShape`・`planPathConversion`だけ。VectorModel・HistoryManagerはimportせず、インスタンスを注入で受け取る。
 *   - `model`で使うメソッドは`getEditableSelectedShapes`・`getSelectedVertices`・`clearSelectedVertices`・`replaceShapesKeepingIds`・`setSelectedVertices`だけ。
 *   - `editRecorder`は`beginEdit`・`commitEdit`だけ。再描画を呼ばない（通知は`model`が出す）。
 *   - InputTrackerには依存しない。DOMに触れない。図形種別の分岐・図形固有のプロパティ名・idの形式・操作モードの知識を持たない。
 *   - `try/catch`を持たない。
 *
 * 前提（呼び出し側の責務）:
 *   - ドラッグ中でないこと（`main.js`の`performPathConvert()`が判定する）。
 *   - 変換の対象は選択中の「変えられる図形」（隠れてもロックされてもいない図形）だけ。変えられない図形が選択に混ざっていても無視する。
 */
export class PathConvertEditor {
    /**
     * 図形一式・選択集合・頂点の選択を保持するモデル。
     * @type {import('../core/VectorModel.js').VectorModel}
     */
    #model;

    /**
     * 編集操作の開始・確定を受け取る記録先（実体はmain.jsが注入するHistoryManager）。
     * @type {import('./ShapeInserter.js').EditRecorder}
     */
    #editRecorder;

    /**
     * @param {Object} deps - 依存オブジェクト
     * @param {import('../core/VectorModel.js').VectorModel} deps.model - 図形一式と選択集合を保持するモデル
     * @param {import('./ShapeInserter.js').EditRecorder} deps.editRecorder - 編集操作の記録先（実体はHistoryManager）
     */
    constructor({ model, editRecorder }) {
        this.#model = model;
        this.#editRecorder = editRecorder;
    }

    /**
     * 選択中で変えられる図形に、パスへ変換できる図形（四角・円・弧・直線）が1つ以上あるか。
     * `convertSelected()`が変換する（計画が空でない）ときと同じ。モデル・履歴を変えない純粋な照会。
     * @returns {boolean} 1つ以上あれば`true`
     */
    canConvert() {
        return this.#model.getEditableSelectedShapes().some(isPathConvertibleShape);
    }

    /**
     * 選択中で変えられる四角・円・弧・直線を、同じ見た目のパスへ置き換える（手順はクラスのJSDoc）。
     * `beginEdit`と`commitEdit`の1対で1件の編集操作になり、取り消し1回・やり直し1回で往復する。
     * 変換できる図形が無いときは記録先・モデルに触れず`false`。
     * @returns {boolean} 変換したか
     */
    convertSelected() {
        const shapes = this.#model.getEditableSelectedShapes();
        const plan = planPathConversion(shapes);
        if (plan.length === 0) {
            return false;
        }

        const { pairs, needsRemap } = this.#remapSelectedVertices(shapes, plan);

        this.#editRecorder.beginEdit();
        if (needsRemap) {
            this.#model.clearSelectedVertices();
        }
        this.#model.replaceShapesKeepingIds(plan.map(({ targetId, shape }) => ({ id: targetId, shape })));
        if (needsRemap) {
            this.#model.setSelectedVertices(pairs);
        }
        this.#editRecorder.commitEdit();
        return true;
    }

    /**
     * 頂点の選択を、変換の後のハンドル名へ読み替えた組の並びを求める（モデルは変えない）。
     * 変える図形の組は、元の図形の`getVertexIndexForHandle(handle)`の番号を、新しいパスの`getVertexHandleNames()`のうち
     * `getVertexIndexForHandle(名前)`がその番号になる名前へ読み替える（番号が無い・対応する名前が無い組は落とす）。ほかの図形の組はそのまま。
     * @param {Array<Object>} shapes 変換の前の図形（選択中で変えられる図形）
     * @param {Array<{targetId: string, shape: Object}>} plan 変換の計画
     * @returns {{pairs: Array<{shapeId: string, handle: string}>, needsRemap: boolean}} 読み替えた組（元の並びの順）と、変える図形の組が1つ以上あったか
     * @private
     */
    #remapSelectedVertices(shapes, plan) {
        const pairs = [];
        let needsRemap = false;
        for (const pair of this.#model.getSelectedVertices()) {
            const planned = plan.find((entry) => entry.targetId === pair.shapeId);
            if (planned === undefined) {
                pairs.push(pair);
                continue;
            }
            needsRemap = true;
            const original = shapes.find((shape) => shape.id === pair.shapeId);
            const index = original === undefined ? null : original.getVertexIndexForHandle(pair.handle);
            if (index === null || index === undefined) {
                continue;
            }
            const handle = planned.shape.getVertexHandleNames()
                .find((name) => planned.shape.getVertexIndexForHandle(name) === index);
            if (handle !== undefined) {
                pairs.push({ shapeId: pair.shapeId, handle });
            }
        }
        return { pairs, needsRemap };
    }
}
