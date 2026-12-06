/**
 * 責務：描く単位1つ（図形1つ・複合パス1つ・不透明度が100%未満のフォルダ1つ＝中の描く単位の入れ子）をCanvasへ描く。
 * 状態を持たず、ホバーの強調・アウトライン表示・ハンドルは描かない。命令の並びは書き出したJSの`draw`の`drawElements`・`drawElement`とそろえる。
 */
import { DRAW_UNIT_KIND } from './CompoundPathRules.js';
import { drawCompoundPath } from './CompoundPathRenderer.js';
import { drawWithOpacity } from './OpacityLayerRenderer.js';

/**
 * 描く単位1つを描く。
 * - 図形1つ：`drawWithOpacity`で図形の効く不透明度（`shapeOpacities`にない図形は100%）をかけて`shape.draw`を呼ぶ。
 * - 複合パス1つ：`drawCompoundPath`で1つのパスとして描く（図形ごとの`draw`は呼ばない）。
 * - `group`（不透明度が100%未満のフォルダ）：`drawWithOpacity`で、中の描く単位（`unit.units`）を同じ引数で再帰に描く。
 *   入れ子の掛け合わせは、内側から画面外のキャンバスにまとめて描いて重ねる`drawWithOpacity`の入れ子で自然に起きる
 *   （`drawWithOpacity`の決まりはここに書き写さない。描き先は外の画面外のキャンバスの`ctx`になる）。
 * - 知らない`kind`は何もしない。
 * 不透明度が100%のフォルダは描く単位にならない（`CompoundPathRules.buildDrawUnits`）ので、フォルダの無い絵の命令の並びは今と同じ。
 * 命令の並びは`io/CodeExporter.js`の`DRAW_SOURCE`の`drawElements`・`drawElement`とそろえる
 * （変えるときは一致テスト`test/io/CodeExporter.folderOpacity.test.js`を確かめる）。
 * ホバーの強調・アウトライン表示・ハンドルは描かない（`CanvasManager`が描く）。状態・`VectorModel`を持たず、引数だけから描く。
 * @param {CanvasRenderingContext2D} ctx - 描画先の2Dコンテキスト（描画変換は設定済み）
 * @param {Object} unit - 描く単位（`CompoundPathRules`の`DrawUnit`）
 * @param {Object} [options] - 描き方の材料
 * @param {Map<Object, number>} [options.shapeOpacities] - 図形 → 効く不透明度（0〜99）。省略時は空（すべて100%）
 * @param {function(Object): ({minX:number, minY:number, maxX:number, maxY:number}|null)} [options.measureShapeBounds] - 図形 → 線を含む外枠（ワールド座標）。省略時は常に`null`
 * @param {function(Object): ({minX:number, minY:number, maxX:number, maxY:number}|null)} [options.measureGroupBounds] - `group`の単位 → 線を含む外枠（ワールド座標）。省略時は常に`null`
 * @returns {void}
 */
export function drawUnit(ctx, unit, { shapeOpacities = new Map(), measureShapeBounds = () => null, measureGroupBounds = () => null } = {}) {
    const options = { shapeOpacities, measureShapeBounds, measureGroupBounds };
    if (unit.kind === DRAW_UNIT_KIND.SHAPE) {
        const shape = unit.shapes[0];
        drawWithOpacity(ctx, shapeOpacities.get(shape), () => measureShapeBounds(shape), (target) => shape.draw(target));
    } else if (unit.kind === DRAW_UNIT_KIND.COMPOUND) {
        drawCompoundPath(ctx, unit);
    } else if (unit.kind === DRAW_UNIT_KIND.GROUP) {
        drawWithOpacity(ctx, unit.opacity, () => measureGroupBounds(unit), (target) => {
            for (const child of unit.units) {
                drawUnit(target, child, options);
            }
        });
    }
}
