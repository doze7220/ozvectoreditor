/**
 * 責務：複合パス（中の図形の輪郭を1つのパスにまとめ、一番下の図形のスタイルで`evenodd`の塗り（単色・グラデーション）と線を描く）のCanvas描画のみ。
 * 命令の順は書き出したJSの`compoundPath`の描き方と同じ。線の位置（内側・中央・外側）と線の端・角（`style.strokeCap`・`strokeJoin`の設定と中央の後の戻し）の描き分けを含む。状態を持たない。
 * `CanvasManager`・`DrawUnitRenderer`から分けてあるのは、`ThumbnailRenderer`と同じく描き方を`node --test`で確かめられるようにするため（`DrawUnitRenderer`が呼ぶ向き）。
 */

/**
 * 外側の線の`clip`に足す四角の半分の幅（ワールド座標）。四角は線で描かないので見えない。
 * `shapes/StrokePosition.js`の同名の非公開の定数と同じ値であるべき別の定義（`shapes/`と`core/`は互いをimportできない）。
 * `io/CodeExporter.js`が書き出すJSへ埋め込む。ずれると一致テスト（図形の`draw`・`drawCompoundPath`と書き出した`draw`の`rect`の引数）が落ちる。
 * @type {number}
 */
export const OUTSIDE_STROKE_CLIP_EXTENT = 1e6;

/**
 * 複合パスの今のパスを塗る（`drawCompoundPath`が`fillColor`が文字列のときだけ呼ぶ）。`shapes/FillGradient.js`の`fillCurrentPath`に合わせた並びで、`fill()`の代わりに`fill('evenodd')`。
 * 並びを変えるときは`fillCurrentPath`・`io/CodeExporter.js`の`DRAW_SOURCE`の`fillOutline`と同時に直す（`core/`は`shapes/`をimportできないので命令を別に書く）。
 * - `style.fillGradient`が`null`・`undefined`: `fillStyle`＝`style.fillColor` → `fill('evenodd')`。
 * - 潰れた向き・範囲（`a = unitX.x−origin.x`・`b = unitX.y−origin.y`・`c = unitY.x−origin.x`・`d = unitY.y−origin.y`として`a·d−b·c`が0または有限でない）: `fillStyle`＝`stops[0].color` → `fill('evenodd')`。
 * - グラデーション: `save` → `transform(a, b, c, d, origin.x, origin.y)` → 線形は`createLinearGradient(0, 0, 1, 0)`・円形は`createRadialGradient(0, 0, 0, 0, 0, 1)`
 *   → `stops`の順に`addColorStop`（1つずつ`try`で囲み、読めない色で例外が出たらその色を飛ばす） → `fillStyle`＝作ったグラデーション → `fill('evenodd')` → `restore`。
 * `style.fillGradient`の値は検証しない（一番下の図形が受理した値）。
 * @param {CanvasRenderingContext2D} ctx - 描画先の2Dコンテキスト（今のパスは組み立て済み）
 * @param {{fillColor: string, fillGradient: *}} style - 複合パスのスタイル
 * @returns {void}
 */
function fillCompoundPath(ctx, style) {
    const gradient = style.fillGradient;
    if (gradient === null || gradient === undefined) {
        ctx.fillStyle = style.fillColor;
        ctx.fill('evenodd');
        return;
    }
    const { origin, unitX, unitY, stops } = gradient;
    const a = unitX.x - origin.x;
    const b = unitX.y - origin.y;
    const c = unitY.x - origin.x;
    const d = unitY.y - origin.y;
    const determinant = a * d - b * c;
    if (!Number.isFinite(determinant) || determinant === 0) {
        ctx.fillStyle = stops[0].color;
        ctx.fill('evenodd');
        return;
    }
    ctx.save();
    ctx.transform(a, b, c, d, origin.x, origin.y);
    const fillStyle = gradient.type === 'radial'
        ? ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
        : ctx.createLinearGradient(0, 0, 1, 0);
    for (const stop of stops) {
        try {
            fillStyle.addColorStop(stop.offset, stop.color);
        } catch (error) {
            // 読めない色は飛ばす
        }
    }
    ctx.fillStyle = fillStyle;
    ctx.fill('evenodd');
    ctx.restore();
}

/**
 * 複合パス1つを描く。`style`の塗りも線も無い（`fillColor`・`strokeColor`が文字列でない）、または`shapes`が空なら何も呼ばない。
 * そうでなければ`beginPath` → 中の図形ごとに`appendOutline` → 塗るなら`fillStyle`・`fill('evenodd')` → 線なら`lineCap`・`lineJoin`・`strokeStyle`・`lineWidth`・`stroke`の順に呼ぶ。
 * 線は`style.strokePosition`で描き分ける（`shapes/StrokePosition.js`の`strokeCurrentPath`・`io/CodeExporter.js`の`DRAW_SOURCE`の`drawCompoundPath`と並びをそろえる）：
 * 端・角は`style.strokeCap`・`style.strokeJoin`を、各並びの`strokeStyle`の前に`lineCap`・`lineJoin`として設定する（`strokeCurrentPath`とそろえる。値は検証せずそのまま当てる）。
 * 中央の`stroke`の後は`lineCap`＝`'butt'`・`lineJoin`＝`'miter'`へ戻す（内側・外側は`restore`で戻る）。`miterLimit`は設定しない。
 * - `'inside'`: `save` → `clip('evenodd')`（塗りと同じ規則） → `strokeStyle` → `lineWidth`＝太さ×2 → `stroke` → `restore`。
 * - `'outside'`: `save` → `rect(-E, -E, E*2, E*2)`（`E`は`OUTSIDE_STROKE_CLIP_EXTENT`） → `clip('evenodd')` → `beginPath` →
 *   中の図形ごとに`appendOutline`をもう一度 → `strokeStyle` → `lineWidth`＝太さ×2 → `stroke` → `restore`。
 * - それ以外（`'center'`・`null`・未指定）: 今までどおり`strokeStyle`・`lineWidth`＝太さ・`stroke`。一番下の図形が開いた線の複合パスの`strokePosition`は`null`なので中央に描く。
 * 塗りは`fillCompoundPath`で描く（`shapes/FillGradient.js`の`fillCurrentPath`に合わせた並びで、`fill()`が`fill('evenodd')`になる）。
 * 塗りは`isFillable()`を問わず、`fillColor`が文字列なら塗る。図形の`draw`は呼ばず、図形を書き換えない。
 * 図形種別の分岐・固有のプロパティ名を持たず、`compound`の`shapes`と`style`だけを読む。
 * 命令の順を書き出したJSと揃えるのは、エディタで見えるものと書き出したJSで描かれるものを一致させるため。
 * 複合パスの中身の集め方・一番下の図形・スタイルの読み替えは`CompoundPathRules`、ホバーの強調は`CanvasManager`が図形ごとに`drawHover`を呼び、
 * アウトライン表示は`CanvasManager`が図形ごとの`drawOutline`にするので、ここでは扱わない。状態・DOM・ビュー変換も知らない（変換は呼び出し側が`ctx`に設定済み）。
 * `evenodd`なので、自己交差する閉じたパス（五芒星など）は`nonzero`の見た目と違う（中心が抜ける。図形1つの複合パスでも同じ）。
 * `evenodd`の穴・アンチエイリアスの見た目は自動テストで確かめられず、テストプレイで確かめる。
 * @param {CanvasRenderingContext2D} ctx - 描画先の2Dコンテキスト
 * @param {{shapes: Object[], style: {strokeColor: *, strokeWidth: *, strokePosition: *, strokeCap: *, strokeJoin: *, fillColor: *, fillGradient: *}}} compound - 効いている複合パス（`CompoundPathRules`の`CompoundPath`・複合パスの描く単位）
 * @returns {void}
 */
export function drawCompoundPath(ctx, compound) {
    const { shapes, style } = compound;
    const hasFill = typeof style.fillColor === 'string';
    const hasStroke = typeof style.strokeColor === 'string';
    if ((!hasFill && !hasStroke) || shapes.length === 0) {
        return;
    }
    ctx.beginPath();
    for (const shape of shapes) {
        shape.appendOutline(ctx);
    }
    if (hasFill) {
        fillCompoundPath(ctx, style);
    }
    if (hasStroke) {
        if (style.strokePosition === 'inside') {
            ctx.save();
            ctx.clip('evenodd');
            ctx.lineCap = style.strokeCap;
            ctx.lineJoin = style.strokeJoin;
            ctx.strokeStyle = style.strokeColor;
            ctx.lineWidth = style.strokeWidth * 2;
            ctx.stroke();
            ctx.restore();
        } else if (style.strokePosition === 'outside') {
            ctx.save();
            ctx.rect(-OUTSIDE_STROKE_CLIP_EXTENT, -OUTSIDE_STROKE_CLIP_EXTENT,
                OUTSIDE_STROKE_CLIP_EXTENT * 2, OUTSIDE_STROKE_CLIP_EXTENT * 2);
            ctx.clip('evenodd');
            ctx.beginPath();
            for (const shape of shapes) {
                shape.appendOutline(ctx);
            }
            ctx.lineCap = style.strokeCap;
            ctx.lineJoin = style.strokeJoin;
            ctx.strokeStyle = style.strokeColor;
            ctx.lineWidth = style.strokeWidth * 2;
            ctx.stroke();
            ctx.restore();
        } else {
            ctx.lineCap = style.strokeCap;
            ctx.lineJoin = style.strokeJoin;
            ctx.strokeStyle = style.strokeColor;
            ctx.lineWidth = style.strokeWidth;
            ctx.stroke();
            ctx.lineCap = 'butt';
            ctx.lineJoin = 'miter';
        }
    }
}
