/**
 * 責務：選んでいる図形・描いている図形のほかを薄く表示するかと、薄くするいちばん外の描く単位・続けて並ぶ単位のまとめ方の規則。
 * 状態を持たず、DOM・Canvasに触れず、何も import しない（描き方は `CanvasManager`・`OpacityLayerRenderer`）。
 */

/*
 * 置き場所の理由：`CanvasManager` は状態の判定を持たず `node --test` でも確かめられず、`main.js` は判定を持たないため、
 * 判定は `core/` の状態を持たないこの規則に置く。描き足す元の線の見分けは、
 * `VertexHandleRules.collectDrawnLineHandles` の結果（`InputTracker.getDrawnLineAnchorView()`）の `shapeId` を読むだけで、別に書かない。
 */

/** @typedef {import('./CompoundPathRules.js').DrawUnit} DrawUnit */

/**
 * 続けて並ぶ描く単位のまとまり。
 * @typedef {Object} DimRun
 * @property {boolean} dimmed - 薄くする並びか
 * @property {DrawUnit[]} units - 描画順のままの描く単位（いちばん外）
 */

/**
 * さわっている図形のid（選んでいる図形・描き足す元の線）の集合を求める。薄くするかの判定の唯一の箇所。
 * ・さわっている図形＝選択集合の図形（フォルダを選んでいるときは中の図形が選択集合に入っている）と、描き足す元の線。
 * ・描き足す元の線のidは、線を引いている途中の点の一覧（`VertexHandleRules.collectDrawnLineHandles` の結果＝`InputTracker.getDrawnLineAnchorView()`）の
 *   `shapeId` から得る。同じ判定を別に書かない。作成途中の線の項目は `shapeId: null` なので入らない。
 * ・作成途中の図形は `CanvasManager` が全図形・ハンドルの後に重ねて描くので集合に入れない（薄くならない）。
 * ・図形の作成を始めるとき選択は外れる（`InputTracker` の描き始めの `clearSelection`）ので、描いている途中の集合は描き足す元の線だけになる
 *   （描き足していない描いている途中は空の集合＝見えている図形をすべて薄くする）。
 * ・引数を書き換えない。毎回新しい `Set` を返す。
 * 使う側：`wiring/VectorViewWiring` の `renderCurrentState` → `CanvasManager.render` の `focusShapeIds`。
 * @param {Object} params
 * @param {boolean} params.enabled - 薄くする切り替えがONか（`true` 以外はOFFの扱い）
 * @param {string[]} [params.selectedIds] - 選択集合の図形のid
 * @param {*} [params.draftShape] - 作成途中の図形（`null`・`undefined` なら描いていない）
 * @param {Array<{shapeId: (string|null)}>} [params.drawnLineHandles] - 線を引いている途中の点の一覧
 * @returns {Set<string>|null} さわっている図形のidの集合。薄くしないときは `null`
 */
export function resolveFocusShapeIds({ enabled, selectedIds = [], draftShape = null, drawnLineHandles = [] }) {
    if (enabled !== true) return null;
    const focus = new Set(selectedIds);
    for (const handle of drawnLineHandles) {
        if (handle && typeof handle.shapeId === 'string') focus.add(handle.shapeId);
    }
    if (focus.size === 0 && (draftShape === null || draftShape === undefined)) return null;
    return focus;
}

/**
 * いちばん外の描く単位を、薄くする並びと薄くしない並びに分ける。どの単位を薄くするか・続けて並ぶ単位のまとめ方の唯一の箇所。
 * ・単位の `shapes`（中の葉の図形すべて）のどれかの `id` が `focusShapeIds` にあれば薄くしない、無ければ薄くする。
 * ・複合パス・不透明度が100%未満のフォルダ・切り抜きのフォルダは1つの単位なので、中の図形を1つ選べばまとまり全体がふつうに描かれる。
 *   不透明度が100%のフォルダは描く単位にならないので、中の図形ごとに決まる（`CompoundPathRules.buildDrawUnits`）。
 * ・描画順を変えず、同じ値が続く単位を1つの並びにまとめる。単位の `kind` は見ない。
 * ・`focusShapeIds` が `Set` でない（`null` を含む）ときは、薄くしない並び1つ（単位が空なら `[]`）。
 * ・引数を書き換えない（返す配列・並びの `units` は新しい配列。中の単位のオブジェクトは渡されたものをそのまま入れる）。
 * 使う側：`CanvasManager.render`。
 * @param {DrawUnit[]} units - 描く単位（描画順）
 * @param {Set<string>|null} focusShapeIds - さわっている図形のidの集合（`resolveFocusShapeIds` の結果）
 * @returns {DimRun[]} 続けて並ぶ単位の並び（描画順）
 */
export function splitDimRuns(units, focusShapeIds) {
    if (!(focusShapeIds instanceof Set)) {
        return units.length > 0 ? [{ dimmed: false, units: [...units] }] : [];
    }
    /** @type {DimRun[]} */
    const runs = [];
    for (const unit of units) {
        const dimmed = !unit.shapes.some((shape) => focusShapeIds.has(shape.id));
        const last = runs[runs.length - 1];
        if (last && last.dimmed === dimmed) {
            last.units.push(unit);
        } else {
            runs.push({ dimmed, units: [unit] });
        }
    }
    return runs;
}
