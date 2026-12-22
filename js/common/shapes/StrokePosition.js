/**
 * 責務: 線の位置（内側・中央・外側）の値と、図形が線の位置を選べるか（閉じた図形か）による値の決め方（選べない形は`null`）、
 * 図形データ・描画要素での持ち方（中央は書かない）、線の位置と線の端・角（値の決まりは`StrokeCapJoin.js`）に従って今のパスに線を描く命令を、
 * 図形クラスが共通に使う状態を持たない関数と定数として提供する。
 */

import { STROKE_CAP, STROKE_JOIN } from './StrokeCapJoin.js';

/**
 * 線の位置の決まり。
 *
 * 値：
 * - `'inside'`: 輪郭の内側だけに線の太さの分を描く。
 * - `'center'`: 輪郭の中央に描く（今までの描き方）。
 * - `'outside'`: 輪郭の外側だけに線の太さの分を描く。
 *
 * 選べる図形：閉じた図形（`isClosedOutline()`が真＝四角・円・閉じたパス）だけ。開いた線（直線・曲線・弧・開いたパス）は
 * `null`で、常に中央に描く。「線の位置を選べるか」を値に表すのは`resolveStrokePosition`だけで、
 * `shapes/`の外は図形の`strokePosition`が文字列かを読み、`isClosedOutline()`・種別から決め直さない。
 * 全図形クラスのコンストラクタがこれで`strokePosition`を決める（図形種別を足すときも同じ）。
 *
 * 作り直しでの扱い：閉じたまま作り直す所（変形・頂点の追加と削除・角や区間の種類の切り替え）は元の値を
 * コンストラクタへ渡す。開いた線を作る所（分割・区間の削除・結合）と、開いた線から閉じた図形を作る所
 * （結合・閉じる・描き足し・既存の線を閉じること）は渡さない（中央）。新しく描く図形と作成途中の置き換えは
 * `VectorModel`が直前に使った値を当てる。
 *
 * データの持ち方は`io/DocumentSerializer.js`・`io/SpriteSerializer.js`（キーは`strokePosition`、
 * `'inside'`・`'outside'`のときだけ書く）、線を含む外枠の広げ方は`SpriteSerializer`の外枠の計算、
 * 複合パスの描き方は`core/CompoundPathRenderer.js`、書き出したJSの描き方は`io/CodeExporter.js`の
 * `DRAW_SOURCE`（`strokeCurrentPath`と命令をそろえる）に書く。線の端・角を設定する位置と戻しの決まりは
 * `strokeCurrentPath`のJSDocが正本。
 */

/**
 * 線の位置の値。
 * @type {Readonly<{INSIDE: string, CENTER: string, OUTSIDE: string}>}
 */
export const STROKE_POSITION = Object.freeze({
    INSIDE: 'inside',
    CENTER: 'center',
    OUTSIDE: 'outside'
});

/**
 * 受理する線の位置の値の一覧。
 * @type {ReadonlyArray<string>}
 */
const STROKE_POSITION_VALUES = Object.freeze([
    STROKE_POSITION.INSIDE,
    STROKE_POSITION.CENTER,
    STROKE_POSITION.OUTSIDE
]);

/**
 * 外側の線の`clip`に足す四角の半分の幅（ワールド座標）。
 * 四角は線で描かないので見えない。図形と線がこの範囲の外へ出ると外側の線が欠ける。
 * `core/CompoundPathRenderer.js`の`OUTSIDE_STROKE_CLIP_EXTENT`（書き出したJSへ埋め込む値）と同じ値であるべき
 * 別の定義（`shapes/`と`core/`は互いをimportできない）。ずれると`test/common/io/CodeExporter.test.js`の一致テストが落ちる。
 * @type {number}
 */
const OUTSIDE_STROKE_CLIP_EXTENT = 1e6;

/**
 * 線の位置として受理できる値（`'inside'`・`'center'`・`'outside'`のどれか）か。
 * @param {*} value - 調べる値
 * @returns {boolean} 3つの文字列のどれかなら真
 */
export function isStrokePosition(value) {
    return STROKE_POSITION_VALUES.includes(value);
}

/**
 * 図形の`strokePosition`の値を決める（線の位置を選べるかを値に表す唯一の箇所）。
 * @param {boolean} closed - 図形が閉じた輪郭（閉じた図形）か。`isClosedOutline()`の結果
 * @param {*} strokePosition - 渡された線の位置
 * @returns {string|null} 閉じた輪郭でない形は`null`、受理する値ならそのまま、それ以外は`'center'`
 */
export function resolveStrokePosition(closed, strokePosition) {
    if (closed !== true) {
        return null;
    }
    return isStrokePosition(strokePosition) ? strokePosition : STROKE_POSITION.CENTER;
}

/**
 * 図形データ・描画要素へ展開して書くキーを返す。内側・外側のときだけ`strokePosition`を持つ
 * （中央・開いた線は書かない。今までの絵のデータがそのまま保たれる）。
 * @param {string|null} strokePosition - 図形の線の位置
 * @returns {Object} `{ strokePosition }`または`{}`（呼ぶたびに新しいオブジェクト）
 */
export function strokePositionEntry(strokePosition) {
    if (strokePosition === STROKE_POSITION.INSIDE || strokePosition === STROKE_POSITION.OUTSIDE) {
        return { strokePosition };
    }
    return {};
}

/**
 * 今のパス（輪郭）に、線の位置に従って線を描く。図形の`draw`の線の部分で呼ぶ。
 *
 * 呼ぶ前提：`beginPath`と輪郭の組み立てと塗りが済み、今のパスが輪郭になっていること。
 *
 * 命令の並び（`core/CompoundPathRenderer.js`の`drawCompoundPath`・`io/CodeExporter.js`の`DRAW_SOURCE`と
 * そろえる。ずれると一致テストが落ちる）：
 * - 中央（`'center'`・`null`・それ以外）: `lineCap`＝端 → `lineJoin`＝角 → `strokeStyle`＝色 → `lineWidth`＝太さ → `stroke()` →
 *   `lineCap`＝`'butt'` → `lineJoin`＝`'miter'`（戻し）。
 * - 内側: `save()` → `clip()`（引数なし＝nonzero。塗りと同じ規則） → `lineCap`＝端 → `lineJoin`＝角 → `strokeStyle` → `lineWidth`＝太さ×2 → `stroke()` → `restore()`。
 * - 外側: `save()` → `rect(-E, -E, E*2, E*2)`（今のパスに大きな四角を足す） → `clip('evenodd')`（四角の中で輪郭の外側。
 *   輪郭の外側を表す指定は`evenodd`でしか作れない） → `beginPath()` → `retrace()`（輪郭をもう一度組み立てる） →
 *   `lineCap`＝端 → `lineJoin`＝角 → `strokeStyle` → `lineWidth`＝太さ×2 → `stroke()` → `restore()`。
 *
 * 外側の`evenodd`のため、自己交差する閉じた図形（五芒星の閉じたパスなど）では、塗り（nonzero）で内側になる所のうち
 * 巻き数が偶数（2・−2など。五芒星の中央の五角形）の所が「外側」とみなされ、そこを通る輪郭に沿って
 * 外側の線が塗りの上に見える。巻き数が奇数の所と、自己交差しない図形（四角・円・ふつうの閉じたパス）はずれない。
 * 内側は塗りと同じnonzeroなので塗りの外へははみ出さないが、塗りの内側を通る輪郭の部分は両側に太さずつの線になる。
 *
 * 中央の後に`'butt'`・`'miter'`へ戻すのは、エディタのほかの描画（ハンドル・ホバーの強調・選択の枠・アウトラインなど）が
 * `lineCap`・`lineJoin`を設定せずCanvasの既定値を前提にしているため。内側・外側は`restore`で戻る。中央を`save`・`restore`で
 * 囲まないのは、命令を増やさないため・`save`を持たない偽のctxの既存テストを壊さないため。`miterLimit`は設定しない
 * （エディタのctxは既定の10のまま）。端・角の値は検証せずそのまま当てる（図形の値はコンストラクタが受理した値）。
 * 命令の並びは`core/CompoundPathRenderer.js`の`drawCompoundPath`・`io/CodeExporter.js`の`DRAW_SOURCE`の`strokeOutline`とそろえる。
 *
 * 線は`stroke()`1回なので、半透明の線でも重なって濃くならない。`save`・`restore`は`clip`を残さないため
 * （`draw`の後のctxの`clip`は元に戻る）。
 *
 * @param {CanvasRenderingContext2D} ctx - 描画先
 * @param {string} strokeColor - 線の色
 * @param {number} strokeWidth - 線の太さ（ワールド座標）
 * @param {string|null} strokePosition - 線の位置。`'inside'`・`'outside'`以外は中央に描く
 * @param {string} strokeCap - 線の端（`'butt'`・`'round'`・`'square'`。`lineCap`へそのまま当てる）
 * @param {string} strokeJoin - 線の角（`'miter'`・`'round'`・`'bevel'`。`lineJoin`へそのまま当てる）
 * @param {function(): void} retrace - 輪郭を`beginPath`なしで今のパスへ足し直す関数。外側のときだけ1回呼ぶ
 * @returns {void}
 */
export function strokeCurrentPath(ctx, strokeColor, strokeWidth, strokePosition, strokeCap, strokeJoin, retrace) {
    if (strokePosition === STROKE_POSITION.INSIDE) {
        ctx.save();
        ctx.clip();
        ctx.lineCap = strokeCap;
        ctx.lineJoin = strokeJoin;
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = strokeWidth * 2;
        ctx.stroke();
        ctx.restore();
        return;
    }
    if (strokePosition === STROKE_POSITION.OUTSIDE) {
        ctx.save();
        ctx.rect(-OUTSIDE_STROKE_CLIP_EXTENT, -OUTSIDE_STROKE_CLIP_EXTENT,
            OUTSIDE_STROKE_CLIP_EXTENT * 2, OUTSIDE_STROKE_CLIP_EXTENT * 2);
        ctx.clip('evenodd');
        ctx.beginPath();
        retrace();
        ctx.lineCap = strokeCap;
        ctx.lineJoin = strokeJoin;
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = strokeWidth * 2;
        ctx.stroke();
        ctx.restore();
        return;
    }
    ctx.lineCap = strokeCap;
    ctx.lineJoin = strokeJoin;
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = strokeWidth;
    ctx.stroke();
    ctx.lineCap = STROKE_CAP.BUTT;
    ctx.lineJoin = STROKE_JOIN.MITER;
}
