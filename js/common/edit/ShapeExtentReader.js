/**
 * 責務：選択中で変えられる図形・見えている図形全部・選択中で変えられる図形1つずつ・渡された図形（1つ・配列）・渡された描く単位1つ（フォルダの入れ子を含む）の外枠（書き出しの外枠`bounds`と同じ求め方）と、選択中で変えられる図形・見えている図形全部・渡された図形の線を含まない外枠の照会のみを担う。
 * DOMに触れず、図形・選択集合・履歴を変更しない。
 */

import { SpriteSerializer } from '../io/SpriteSerializer.js';

/**
 * 図形1つの外枠の照会結果。`edit/ShapeAlignRules.js`のtypedef`AlignItem`と同じ形の二重定義
 * （形を変えるときは両方をそろえる）。
 * @typedef {Object} ShapeBoundsEntry
 * @property {string} id 図形のid
 * @property {{minX: number, minY: number, maxX: number, maxY: number}} bounds その図形の外枠（線の太さの半分を含む）
 */

/**
 * 図形の外枠（選択中で変えられる図形・見えている図形全部・選択中で変えられる図形1つずつ・渡された図形1つ・見えている図形全部・渡された図形の線を含まない外枠・渡された図形の配列の線を含む外枠）の照会クラス。main.jsとwiring/DisplayWiringの内部の2か所で生成する。
 * 外枠の求め方は`SpriteSerializer.computeShapesBounds`（線を含む）・`computeShapesGeometryBounds`（線を含まない）に任せ、本クラスは対象の図形の絞り込みだけを持つ。
 *
 * 置き場所（`edit/`）の理由: `core/`は`io/`をimportできないため、`SpriteSerializer`の外枠の入口を使う本クラスは`edit/`に置く。
 * 選択の絞り込みの判定を`main.js`に書かないためでもある。
 * 作成途中の図形は、照会元の`getEditableSelectedShapes`・`getVisibleShapes`に含まれないため対象外。
 */
export class ShapeExtentReader {
    /** @type {{ getVisibleShapes: function(): Array<Object>, getEditableSelectedShapes: function(): Array<Object> }} */
    #model;

    /**
     * @param {Object} deps 依存
     * @param {Object} deps.model VectorModel（`getVisibleShapes`・`getEditableSelectedShapes`を使う）
     */
    constructor({ model }) {
        this.#model = model;
    }

    /**
     * 選択中で変えられる図形の外枠を求める（描画順のまま。線も塗りも無い図形は含む。隠れている・ロックされている図形は含まない）。
     * @returns {{minX: number, minY: number, maxX: number, maxY: number}|null} 外枠。変えられる選択なしならnull
     * @throws {Error} `SpriteSerializer.computeShapesBounds`と同じ（未知の`kind`・`toDrawElement`を持たない要素）
     */
    getSelectedBounds() {
        const selectedShapes = this.#model.getEditableSelectedShapes();
        return SpriteSerializer.computeShapesBounds(selectedShapes);
    }

    /**
     * 選択中で変えられる図形の線を含まない外枠を求める（描画順のまま。線も塗りも無い図形は含む。隠れている・ロックされている図形は含まない。線の太さの半分を広げない形の範囲の和）。
     * 外枠のハンドルの位置・位置の欄・幅と高さの欄の元（呼び出し元は`wiring/VectorViewWiring`の`renderCurrentState`・`InputTracker`の注入`getSelectionFrameBounds`・`PositionInputEditor`・`TransformInputEditor`）。
     * 回した結果は図形の座標に入っているため、回した後も外枠のハンドル・位置の欄・幅と高さの欄・整列・分布は、回した形を囲む縦横の外枠で働く。
     * ステータスバーの`W:`・`H:`・整列・分布・書き出しの`bounds`は線を含む外枠を使い、これらにそろえない。そのため`W:`・`H:`と外枠のハンドルの位置は、線を描く図形では線の太さの半分ずれる。
     * 回した図形でも、回した形を囲む縦横の外枠を返す（回した円・弧の範囲は`SpriteSerializer`が回した楕円の極値で求める）。
     * @returns {{minX: number, minY: number, maxX: number, maxY: number}|null} 線を含まない外枠。変えられる選択なしならnull
     * @throws {Error} `SpriteSerializer.computeShapesGeometryBounds`と同じ（未知の`kind`・`toDrawElement`を持たない要素）
     */
    getSelectedGeometryBounds() {
        const selectedShapes = this.#model.getEditableSelectedShapes();
        return SpriteSerializer.computeShapesGeometryBounds(selectedShapes);
    }

    /**
     * 選択中で変えられる図形1つずつの外枠を求める（描画順のまま。線も塗りも無い図形は含む。隠れている・ロックされている図形は含まない。変えられる選択なしなら空配列）。
     * 各要素の外枠の和（要素ごとの最小・最大）は`getSelectedBounds()`と同じ値になる。
     * `computeShapesBounds`が`null`を返すのは要素0個のときだけで、図形1つを渡す本メソッドでは起きない想定だが、
     * 保険として`null`の図形は結果に含めない。
     * @returns {Array<ShapeBoundsEntry>} 選択中の図形のidと外枠の配列（毎回新しい配列・新しいオブジェクト）
     * @throws {Error} `SpriteSerializer.computeShapesBounds`と同じ
     */
    getSelectedBoundsPerShape() {
        const entries = [];
        for (const shape of this.#model.getEditableSelectedShapes()) {
            const bounds = SpriteSerializer.computeShapesBounds([shape]);
            if (bounds === null) continue;
            entries.push({ id: shape.id, bounds });
        }
        return entries;
    }

    /**
     * 図形1つの外枠を求める（線の太さの半分を含む。選択に依らない。図形の一覧のサムネイルの収め方に使う）。
     * 呼び出し元は`wiring/ItemListWiring`で、求めた外枠をサムネイルの描画（`core/ThumbnailRenderer`の`drawThumbnail`）へ渡す。
     * `core/`は`io/`をimportできないため、サムネイルの外枠は本メソッドで求めて渡す。
     * @param {Object} shape 図形
     * @returns {{minX: number, minY: number, maxX: number, maxY: number}|null} 外枠
     * @throws {Error} `SpriteSerializer.computeShapesBounds`と同じ
     */
    getShapeBounds(shape) {
        return SpriteSerializer.computeShapesBounds([shape]);
    }

    /**
     * 渡された描く単位1つ（フォルダの入れ子を含む）の外枠を求める（線の太さの半分を含む。選択に依らない）。
     * 呼び出し元は`wiring/VectorViewWiring`の`renderCurrentState`の`measureGroupBounds`（`CanvasManager`が`group`の単位をまとめて薄く描く画面外のキャンバスの範囲）。
     * `core/`は`io/`をimportできないため、ここで求めて渡す。書き出しの`group`要素の`layerBounds`と同じ値。
     * @param {Object} unit 描く単位（`CompoundPathRules`の`DrawUnit`。図形1つ・複合パス1つ・`group`のどれか）
     * @returns {{minX: number, minY: number, maxX: number, maxY: number}|null} 外枠
     * @throws {Error} `SpriteSerializer.computeDrawUnitBounds`と同じ
     */
    getDrawUnitBounds(unit) {
        return SpriteSerializer.computeDrawUnitBounds(unit);
    }

    /**
     * 見えている図形全部の外枠を求める（線も塗りも無い図形は含む。隠れている図形は含まず、ロックされている図形は含む。選択に依らない）。
     * @returns {{minX: number, minY: number, maxX: number, maxY: number}|null} 外枠。見えている図形が0個ならnull
     * @throws {Error} `SpriteSerializer.computeShapesBounds`と同じ
     */
    getAllBounds() {
        return SpriteSerializer.computeShapesBounds(this.#model.getVisibleShapes());
    }

    /**
     * 見えている図形全部の線を含まない外枠を求める（線も塗りも無い図形は含む。隠れている図形は含まず、ロックされている図形は含む。選択に依らない）。
     * 出力（PNG）の範囲の元（呼び出し元は`CanvasFileOperations.exportPng`）。書き出しの`bounds`（線を含む）にはそろえない。
     * @returns {{minX: number, minY: number, maxX: number, maxY: number}|null} 線を含まない外枠。見えている図形が0個ならnull
     * @throws {Error} `SpriteSerializer.computeShapesGeometryBounds`と同じ（未知の`kind`・`toDrawElement`を持たない要素）
     */
    getAllGeometryBounds() {
        return SpriteSerializer.computeShapesGeometryBounds(this.#model.getVisibleShapes());
    }

    /**
     * 渡された図形の線を含まない外枠を求める（選択・表示・ロックに依らない。線も塗りも無い図形は含む。回した図形でも縦横に沿った外枠）。
     * グラデーションの初めの向き・範囲の元（呼び出し元は`VectorEditorSetup`が`ShapeStyleEditor`へ注入する`measureGeometryBounds`と、`CharacterEditorSetup`が`CanvasArtCache`へ注入する`measureShapesGeometryBounds`（パーツの選択の枠の元））。
     * @param {Array<Object>} shapes 図形の配列
     * @returns {{minX: number, minY: number, maxX: number, maxY: number}|null} 線を含まない外枠。空の配列ならnull
     * @throws {Error} `SpriteSerializer.computeShapesGeometryBounds`と同じ（未知の`kind`・`toDrawElement`を持たない要素）
     */
    getShapesGeometryBounds(shapes) {
        return SpriteSerializer.computeShapesGeometryBounds(shapes);
    }

    /**
     * 渡された図形の線を含む外枠を求める（選択・表示・ロックに依らない。書き出しの`bounds`と同じ求め方）。
     * キャラクターエディタのパーツの絵の控えの外枠の元（呼び出し元は`CharacterEditorSetup`が`CanvasArtCache`へ注入する`measureShapesBounds`）。
     * @param {Array<Object>} shapes 図形の配列
     * @returns {{minX: number, minY: number, maxX: number, maxY: number}|null} 線を含む外枠。空の配列ならnull
     * @throws {Error} `SpriteSerializer.computeShapesBounds`と同じ（未知の`kind`・`toDrawElement`を持たない要素）
     */
    getShapesBounds(shapes) {
        return SpriteSerializer.computeShapesBounds(shapes);
    }
}
