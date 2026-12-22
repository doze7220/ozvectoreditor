/**
 * 責務: 線の端（切り落とし・丸・四角）と線の角（とがった角・丸い角・面取り）の値と受理・既定値の解決、
 * 図形データ・描画要素での持ち方（初期値は書かない）、端・角が効く図形かの判定を、
 * 図形クラスなどが共通に使う状態を持たない関数と定数として提供する。
 */

/**
 * 線の端・角の決まり。
 *
 * 値：
 * - 端`'butt'`（切り落とし。線の端で切る）・`'round'`（丸）・`'square'`（四角。端から太さの半分だけ伸ばす）。
 * - 角`'miter'`（とがった角。`miterLimit`は10で固定）・`'round'`（丸い角）・`'bevel'`（面取り）。
 * Canvasの`lineCap`・`lineJoin`と同じ文字列。初期値は`'butt'`・`'miter'`（今までの描き方と同じ）。
 *
 * 持つ図形：すべての図形が持つ（効かない形でも値を保つ。塗りの色と同じ扱い）。`null`にしない。
 *
 * 効く図形：端は開いた線（`isClosedOutline()`が偽）、角は区間と区間のつなぎ目がある図形（描画要素が`polyline`・
 * `bezierPath`で閉じているか頂点3つ以上＝四角・パス）。判定は`resolveStrokeCapJoinUse`だけで、
 * `shapes/`の外は図形の共通メソッド`getStrokeCapJoinUse()`を読み、種別・`isClosedOutline()`から決め直さない。
 * 線を含む外枠（`io/StrokeTipGeometry.js`）は描画要素の形から端・角の付く所を同じ規則で数える（効く図形かは判定しない）。
 *
 * 作り直しでの扱い：図形を作り直す所（変形・結合・閉じる・分割・区間の削除・頂点の追加と削除・角や区間の種類の
 * 切り替え・四角からパスへの作り直し・描き足し）は、すべて元の図形の値をコンストラクタの最後の引数
 * （`strokeCapJoin`）へ`strokeCapJoinEntry(元)`で渡す（漏れると初期値に戻る）。新しく描く図形と作成途中の置き換えは
 * `VectorModel`が直前に使った値を当てる。
 *
 * データの持ち方は`io/DocumentSerializer.js`・`io/SpriteSerializer.js`（キーは`strokeCap`・`strokeJoin`。
 * 初期値のときは書かない。並びは`strokePosition`の後・`fillColor`の前）。線を含む外枠は`SpriteSerializer`の
 * 外枠の計算（とがった先・四角の端の点は`io/StrokeTipGeometry.js`）。描き方は`StrokePosition.strokeCurrentPath`・
 * `core/CompoundPathRenderer.js`・`io/CodeExporter.js`の`DRAW_SOURCE`（命令をそろえる）。
 *
 * 受理する値の一覧の正本はこのファイル。`shapes/`をimportできないため別に持つのは
 * `io/SpriteSerializer.js`の`resolveElementStrokeCap`・`resolveElementStrokeJoin`、
 * `io/CodeExporter.js`の`DRAW_SOURCE`の`strokeOutline`、`edit/StylePanelRules.js`の値の一覧
 * （どれもこのファイルの値に合わせる側）。一致は`test/common/shapes/StrokeCapJoin.agreement.test.js`で確かめる。
 */

/**
 * 線の端の値。
 * @type {Readonly<{BUTT: string, ROUND: string, SQUARE: string}>}
 */
export const STROKE_CAP = Object.freeze({
    BUTT: 'butt',
    ROUND: 'round',
    SQUARE: 'square'
});

/**
 * 線の角の値。
 * @type {Readonly<{MITER: string, ROUND: string, BEVEL: string}>}
 */
export const STROKE_JOIN = Object.freeze({
    MITER: 'miter',
    ROUND: 'round',
    BEVEL: 'bevel'
});

/**
 * 受理する線の端の値の一覧。
 * @type {ReadonlyArray<string>}
 */
const STROKE_CAP_VALUES = Object.freeze([
    STROKE_CAP.BUTT,
    STROKE_CAP.ROUND,
    STROKE_CAP.SQUARE
]);

/**
 * 受理する線の角の値の一覧。
 * @type {ReadonlyArray<string>}
 */
const STROKE_JOIN_VALUES = Object.freeze([
    STROKE_JOIN.MITER,
    STROKE_JOIN.ROUND,
    STROKE_JOIN.BEVEL
]);

/**
 * 線の端として受理できる値（`'butt'`・`'round'`・`'square'`のどれか）か。
 * @param {*} value - 調べる値
 * @returns {boolean} 3つの文字列のどれかなら真
 */
export function isStrokeCap(value) {
    return STROKE_CAP_VALUES.includes(value);
}

/**
 * 線の角として受理できる値（`'miter'`・`'round'`・`'bevel'`のどれか）か。
 * @param {*} value - 調べる値
 * @returns {boolean} 3つの文字列のどれかなら真
 */
export function isStrokeJoin(value) {
    return STROKE_JOIN_VALUES.includes(value);
}

/**
 * 図形の`strokeCap`の値を決める。
 * @param {*} value - 渡された値
 * @returns {string} 受理する値ならそのまま、それ以外（`undefined`を含む）は`'butt'`
 */
export function resolveStrokeCap(value) {
    return isStrokeCap(value) ? value : STROKE_CAP.BUTT;
}

/**
 * 図形の`strokeJoin`の値を決める。
 * @param {*} value - 渡された値
 * @returns {string} 受理する値ならそのまま、それ以外（`undefined`を含む）は`'miter'`
 */
export function resolveStrokeJoin(value) {
    return isStrokeJoin(value) ? value : STROKE_JOIN.MITER;
}

/**
 * 端・角のキーを持ちうるもの（図形・図形データ・検証済みのスタイル・輪郭の元など）。
 * @typedef {Object} StrokeCapJoinSource
 * @property {*} [strokeCap] - 線の端
 * @property {*} [strokeJoin] - 線の角
 */

/**
 * 図形データ・描画要素・コンストラクタの引数に展開する端・角のキーを作る。
 * `resolveStrokeCap`が`'butt'`でなければ`strokeCap`、`resolveStrokeJoin`が`'miter'`でなければ`strokeJoin`を、
 * この順で持つ。初期値・受理しない値はキーなし。`toJSON`・`toDrawElement`・輪郭の元が展開し、
 * 作り直しの呼び出しがコンストラクタの最後の引数に渡す。
 * @param {StrokeCapJoinSource} source - 元の図形・図形データなど
 * @returns {{strokeCap?: string, strokeJoin?: string}} 呼ぶたびに新しいオブジェクト
 */
export function strokeCapJoinEntry(source) {
    const entry = {};
    const cap = resolveStrokeCap(source.strokeCap);
    const join = resolveStrokeJoin(source.strokeJoin);
    if (cap !== STROKE_CAP.BUTT) {
        entry.strokeCap = cap;
    }
    if (join !== STROKE_JOIN.MITER) {
        entry.strokeJoin = join;
    }
    return entry;
}

/**
 * 端・角が効くかの判定結果。
 * @typedef {Object} StrokeCapJoinUse
 * @property {boolean} cap - 端が効く（開いた線）
 * @property {boolean} join - 角が効く（区間と区間のつなぎ目がある）
 */

/**
 * 図形に線の端・角が効くかを返す（効くかを決める唯一の箇所）。
 * 端＝`shape.isClosedOutline() !== true`（開いた線）。角＝`shape.toDrawElement()`の`kind`が`'polyline'`・`'bezierPath'`で、
 * `closed === true`か`points`が3つ以上（四角・頂点3つ以上のパス・閉じたパス）。
 * 読むのは`isClosedOutline()`と`toDrawElement()`の`kind`・`closed`・`points`だけで、図形の種別名は読まない。
 * 呼ぶたびに`toDrawElement()`を作る。線を含む外枠（`io/StrokeTipGeometry.js`）が描画要素の形から数える規則と同じ。
 * @param {{isClosedOutline: function(): boolean, toDrawElement: function(): Object}} shape - 図形
 * @returns {StrokeCapJoinUse} 端・角が効くか
 */
export function resolveStrokeCapJoinUse(shape) {
    const cap = shape.isClosedOutline() !== true;
    const element = shape.toDrawElement();
    const hasJoints = element.kind === 'polyline' || element.kind === 'bezierPath';
    const join = hasJoints
        && (element.closed === true || (Array.isArray(element.points) && element.points.length >= 3));
    return { cap, join };
}
