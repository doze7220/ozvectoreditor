/**
 * 責務：複合パス（中の図形の輪郭を1つのパスにまとめ、一番下の図形のスタイルで`evenodd`の塗りと線を描く）のCanvas描画のみ。
 * 命令の順は書き出したJSの`compoundPath`の描き方と同じ。状態を持たない。
 * `CanvasManager`から分けてあるのは、`ThumbnailRenderer`と同じく描き方を`node --test`で確かめられるようにするため（`CanvasManager`が呼ぶ向き）。
 */

/**
 * 複合パス1つを描く。`style`の塗りも線も無い（`fillColor`・`strokeColor`が文字列でない）、または`shapes`が空なら何も呼ばない。
 * そうでなければ`beginPath` → 中の図形ごとに`appendOutline` → 塗るなら`fillStyle`・`fill('evenodd')` → 線なら`strokeStyle`・`lineWidth`・`stroke`の順に呼ぶ。
 * 塗りは`isFillable()`を問わず、`fillColor`が文字列なら塗る。図形の`draw`は呼ばず、図形を書き換えない。
 * 図形種別の分岐・固有のプロパティ名を持たず、`compound`の`shapes`と`style`だけを読む。
 * 命令の順を書き出したJSと揃えるのは、エディタで見えるものと書き出したJSで描かれるものを一致させるため。
 * 複合パスの中身の集め方・一番下の図形・スタイルの読み替えは`CompoundPathRules`、ホバーの強調は`CanvasManager`が図形ごとに`drawHover`を呼び、
 * アウトライン表示は`CanvasManager`が図形ごとの`drawOutline`にするので、ここでは扱わない。状態・DOM・ビュー変換も知らない（変換は呼び出し側が`ctx`に設定済み）。
 * `evenodd`なので、自己交差する閉じたパス（五芒星など）は`nonzero`の見た目と違う（中心が抜ける。図形1つの複合パスでも同じ）。
 * `evenodd`の穴・アンチエイリアスの見た目は自動テストで確かめられず、テストプレイで確かめる。
 * @param {CanvasRenderingContext2D} ctx - 描画先の2Dコンテキスト
 * @param {{shapes: Object[], style: {strokeColor: *, strokeWidth: *, fillColor: *}}} compound - 効いている複合パス（`CompoundPathRules`の`CompoundPath`・複合パスの描く単位）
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
        ctx.fillStyle = style.fillColor;
        ctx.fill('evenodd');
    }
    if (hasStroke) {
        ctx.strokeStyle = style.strokeColor;
        ctx.lineWidth = style.strokeWidth;
        ctx.stroke();
    }
}
