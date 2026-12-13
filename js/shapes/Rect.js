/**
 * 責務: 矩形（4頂点独立構造）のデータ保持・Canvasへの描画処理・当たり判定、
 * 図形データとの相互変換、描画要素（スプライトの書き出し用）への変換、および変形（アフィン変換）を当てた新しい図形の生成を担う。
 */

import { applyAffineTransformToPoint, distanceToSegment, segmentIntersectsRect, isPointInPolygonNonzero, isPointInPolygonEvenOdd } from './ShapeGeometry.js';
import { validateShapeData } from './ShapeDataValidation.js';
import { STROKE_POSITION, resolveStrokePosition, strokePositionEntry, strokeCurrentPath } from './StrokePosition.js';
import { resolveStrokeCap, resolveStrokeJoin, strokeCapJoinEntry, resolveStrokeCapJoinUse } from './StrokeCapJoin.js';
import { resolveFillGradient, fillCurrentPath, fillGradientEntry, fillGradientElementEntry, transformFillGradient, translateFillGradient } from './FillGradient.js';

/**
 * 矩形の図形データ（1図形のJSON表現・現行版）が持つ頂点数。
 * @type {number}
 */
const RECT_POINT_COUNT = 4;

/**
 * 矩形の図形クラス（図形種別`'rect'`）。頂点は`points[0]`＝topLeft、`[1]`＝topRight、`[2]`＝bottomRight、`[3]`＝bottomLeft（4頂点独立）。
 * 共通メソッド契約（24メソッド：draw・drawHover・hitTest・hitTestHandle・setVertex・translate・
 * updateDraftEnd・getVertexIndexForHandle・intersectsRect・toJSON・static fromJSON・toDrawElement・isFillable・hitTestFill・drawOutline・getHandlePosition・getVertexHandleNames・createTransformed・appendOutline・isInsideOutline・getStrokeCapJoinUse・getBezierHandles・createWithBezierHandle・isClosedOutline）を自律実装する。座標はすべてワールド座標。
 * `topLeft`等は論理名で、見た目の位置を保証しない（右下から左上へ作図すると`points[0]`は見た目の右下になる）。
 * スタイルの読み書きのための図形クラスのメソッドは契約に無い（スタイルは共通プロパティ`strokeColor`・`strokeWidth`・`strokePosition`・`strokeCap`・`strokeJoin`・`fillColor`・`fillGradient`として読まれ、書き換えは`VectorModel.updateShapeStyles`が行う）。
 * 契約のメソッドの用途（呼ぶ側の用途）：`getHandlePosition`は頂点のハンドルのドラッグで、押した点とほかの選んだ頂点の押下時の位置（ほかの頂点を押した点と同じ量だけ動かす基準）を得るため、`getVertexHandleNames`は頂点の選択の表示と当たりの絞り込みのため、
 * `createTransformed`は拡大縮小などの変形を当てるため、`appendOutline`は複合パスの描画のため、`isInsideOutline`は複合パスの塗られた所の判定のため、`getStrokeCapJoinUse`は線の設定の小パネルの端・角の欄のため。
 */
export class Rect {
    /**
     * @param {number} x1 - 対角座標1のX座標
     * @param {number} y1 - 対角座標1のY座標
     * @param {number} x2 - 対角座標2のX座標
     * @param {number} y2 - 対角座標2のY座標
     * @param {string|null} [strokeColor='#000000'] - 線の色。`null`は線なし
     * @param {number} [strokeWidth=2] - 線の太さ
     * @param {string|null} [fillColor=null] - 塗りの色。`null`は塗りなし
     * @param {string} [strokePosition='center'] - 線の位置（`'inside'`・`'center'`・`'outside'`。それ以外は`'center'`）
     * @param {{strokeCap?: *, strokeJoin?: *}} [strokeCapJoin={}] - 線の端・角。読むのはこの2つのキーだけで、オブジェクトは保持しない。受理しない値・未指定は初期値（`'butt'`・`'miter'`）
     * @param {import('./FillGradient.js').FillGradient|null} [fillGradient=null] - 塗りのグラデーション。`null`・受理しない値は単色。受理できる値は写しを持つ（`FillGradient.resolveFillGradient`）
     */
    constructor(x1, y1, x2, y2, strokeColor = '#000000', strokeWidth = 2, fillColor = null, strokePosition = STROKE_POSITION.CENTER, strokeCapJoin = {}, fillGradient = null) {
        /** @type {string} 図形種別（`ShapeFactory`が受理する文字列と一致） */
        this.type = 'rect';
        /** @type {*} 図形の一意なID。作成中は`null`。`VectorModel`の採番・正規化の後は文字列。`fromJSON`直後は`data.id`のまま（欠落なら`undefined`、任意の型を取り得る）。 */
        this.id = null;
        /** @type {{x: number, y: number}[]} 頂点配列（長さ4固定）。points[0]=topLeft, points[1]=topRight, points[2]=bottomRight, points[3]=bottomLeft */
        this.points = [
            { x: x1, y: y1 },
            { x: x2, y: y1 },
            { x: x2, y: y2 },
            { x: x1, y: y2 },
        ];
        /** @type {string|null} 線の色。`null`は線なし */
        this.strokeColor = strokeColor;
        this.strokeWidth = strokeWidth;
        /** @type {string|null} 塗りの色。nullは塗りなし。塗れない形でも保持する（描かないだけ） */
        this.fillColor = fillColor;
        /** @type {'inside'|'center'|'outside'|null} 線の位置。選べない形は`null`。決め方は`StrokePosition.resolveStrokePosition` */
        this.strokePosition = resolveStrokePosition(this.isClosedOutline(), strokePosition);
        /** @type {'butt'|'round'|'square'} 線の端。効かない形でも値を保つ。決め方は`StrokeCapJoin.resolveStrokeCap` */
        this.strokeCap = resolveStrokeCap(strokeCapJoin.strokeCap);
        /** @type {'miter'|'round'|'bevel'} 線の角。効かない形でも値を保つ。決め方は`StrokeCapJoin.resolveStrokeJoin` */
        this.strokeJoin = resolveStrokeJoin(strokeCapJoin.strokeJoin);
        /** @type {import('./FillGradient.js').FillGradient|null} 塗りのグラデーション。`null`は単色。塗れない形・塗りなしでも保持する。値は書き換えず、変えるときは新しいオブジェクトに置き換える */
        this.fillGradient = resolveFillGradient(fillGradient);
    }

    /**
     * 塗れる形かを返す（共通メソッド契約の第13メソッド）。矩形は常に塗れる。データには保存しない。
     * @returns {boolean} 常に`true`
     */
    isFillable() {
        return true;
    }

    /**
     * 閉じた輪郭か（共通メソッド契約の第24メソッド）。矩形は常に閉じた輪郭。データには保存しない。
     * 線の位置を選べるか（`StrokePosition.resolveStrokePosition`）・線の端が効くか（`StrokeCapJoin.resolveStrokeCapJoinUse`）・
     * 切り抜きの形を貸せるか（`core/ClipGroupRules`）・新しく描く図形の塗り（`core/VectorModel`）が読む。
     * @returns {boolean} 常に`true`
     */
    isClosedOutline() {
        return true;
    }

    /**
     * Canvasに矩形を描画する。points[0]→[1]→[2]→[3]の順に結び閉じたパスを組み立てる。
     * 塗るのは`isFillable()`が真で`fillColor`が文字列のときだけ、線を描くのは`strokeColor`が文字列のときだけ。
     * どちらも偽なら何も呼ばない。順序は`io/CodeExporter.js`の`DRAW_SOURCE`と同じ（パス → 塗り → 線）。
     * 線は`StrokePosition.strokeCurrentPath`で`strokePosition`に従って描く（中央は`strokeStyle`・`lineWidth`・`stroke`、
     * 内側は`clip`して倍の太さ、外側は外側だけに`clip`して倍の太さ。外側の輪郭の組み立て直しは`appendOutline`）。
     * 線の端・角は`strokeCurrentPath`で設定して描き、描いた後は`ctx`の`lineCap`・`lineJoin`を既定値（`'butt'`・`'miter'`）に戻して残さない。
     * 塗りは`FillGradient.fillCurrentPath`で描き、グラデーションのときは描いた後に`ctx`の変換・`fillStyle`を残さない。
     * @param {CanvasRenderingContext2D} ctx - 描画対象の2Dコンテキスト
     * @param {number} [t=0] - 使わない引数（契約の形を揃えるために受け取る。呼び出し側は渡さない）
     */
    draw(ctx, t = 0) {
        const shouldFill = this.isFillable() && typeof this.fillColor === 'string';
        const shouldStroke = typeof this.strokeColor === 'string';
        if (!shouldFill && !shouldStroke) {
            return;
        }

        ctx.beginPath();
        ctx.moveTo(this.points[0].x, this.points[0].y);
        ctx.lineTo(this.points[1].x, this.points[1].y);
        ctx.lineTo(this.points[2].x, this.points[2].y);
        ctx.lineTo(this.points[3].x, this.points[3].y);
        ctx.closePath();

        if (shouldFill) {
            fillCurrentPath(ctx, this.fillColor, this.fillGradient);
        }
        if (shouldStroke) {
            strokeCurrentPath(ctx, this.strokeColor, this.strokeWidth, this.strokePosition, this.strokeCap, this.strokeJoin, () => this.appendOutline(ctx));
        }
    }

    /**
     * 点(x, y)が矩形本体の許容誤差(tolerance)以内にあるかを判定する当たり判定。
     * 4辺（[0,1],[1,2],[2,3],[3,0]）それぞれについて点-線分距離を求め、
     * いずれか1辺でもtolerance以内であればtrueを返す。
     * @param {number} x - 判定対象点のX座標（ワールド座標）
     * @param {number} y - 判定対象点のY座標（ワールド座標）
     * @param {number} tolerance - 許容誤差（ワールド座標の長さ。呼び出し側が画面上の許容誤差をワールド換算して渡す）
     * @returns {boolean} 矩形との距離がtolerance以内であればtrue
     */
    hitTest(x, y, tolerance) {
        const edges = [[0, 1], [1, 2], [2, 3], [3, 0]];
        return edges.some(([a, b]) => {
            const pa = this.points[a];
            const pb = this.points[b];
            return distanceToSegment(x, y, pa.x, pa.y, pb.x, pb.y) <= tolerance;
        });
    }

    /**
     * 点(x, y)が塗られた矩形の内側にあるかを判定する内側の当たり判定（共通メソッド契約の第14メソッド）。
     * 塗られている（`draw`が塗りを描く条件と同じ`isFillable()`が真で`fillColor`が文字列）ときだけ判定し、塗られていなければ常に`false`。
     * 許容誤差は使わない。境界（辺の上・頂点の上）は内側に含めない（輪郭の`hitTest`が受け持つ）。
     * `points[0]`→`[1]`→`[2]`→`[3]`（閉じる辺`[3]`→`[0]`を含む）の4頂点の多角形としてnonzeroで判定し、
     * `setVertex`で頂点を動かせるため軸に平行・凸・自己交差なしを前提にしない。
     * `hitTest`と分けてあるのは、`core/PointHitRules`が選択集合の図形の輪郭（`hitTest`）を先に判定し、塗った内側は手前から順の判定の中で別に扱う（`includeFill`で当たりから外せる）ため。
     * 同じ契約の`hitTestFill`は`Line`が常に偽、`Ellipse`・`Path`は各クラスの式で、この理由は共通。
     * @param {number} x - 判定対象点のX座標（ワールド座標）
     * @param {number} y - 判定対象点のY座標（ワールド座標）
     * @returns {boolean} 塗られた矩形の内側（境界を除く）であれば`true`
     */
    hitTestFill(x, y) {
        if (!this.isFillable() || typeof this.fillColor !== 'string') {
            return false;
        }
        return isPointInPolygonNonzero(x, y, this.points);
    }

    /**
     * 自分の輪郭を、呼び出し側が`beginPath`した今のパスへ新しいサブパスとして足す（共通メソッド契約の第19メソッド）。
     * `beginPath`は呼ばない。命令は`draw`のパスの部分と同じ（`moveTo(points[0])`→`lineTo(points[1])`・`[2]`・`[3]`→`closePath`）。
     * 塗り・線・スタイルは呼ばない・読まない。
     * @param {CanvasRenderingContext2D} ctx - 輪郭を足す先の2Dコンテキスト
     */
    appendOutline(ctx) {
        ctx.moveTo(this.points[0].x, this.points[0].y);
        ctx.lineTo(this.points[1].x, this.points[1].y);
        ctx.lineTo(this.points[2].x, this.points[2].y);
        ctx.lineTo(this.points[3].x, this.points[3].y);
        ctx.closePath();
    }

    /**
     * 点(x, y)が自分の輪郭の内側にあるかを`evenodd`で判定する（共通メソッド契約の第20メソッド）。
     * `points[0]`→`[1]`→`[2]`→`[3]`（閉じる辺を含む）の4頂点の多角形の交差の数の偶奇で判定する。
     * スタイル・`isFillable()`は読まない。境界（辺の上・頂点の上）は`false`。
     * @param {number} x - 判定対象点のX座標（ワールド座標）
     * @param {number} y - 判定対象点のY座標（ワールド座標）
     * @returns {boolean} 輪郭の内側（境界を除く）なら`true`
     */
    isInsideOutline(x, y) {
        return isPointInPolygonEvenOdd(x, y, this.points);
    }

    /**
     * 選択矩形に輪郭線（中心線。`strokeWidth`は含めない）の一部でも掛かるかを判定する範囲選択用の共通メソッド
     * （共通メソッド契約の第9メソッド）。塗り内部は判定しない（選択矩形が矩形の内側に収まり辺と交差しない場合はfalse）。
     * 4辺（[0,1],[1,2],[2,3],[3,0]。hitTestと同じ辺の組）のいずれかが交差すればtrueを返す。矩形の境界上も交差とみなす。
     * @param {number} minX - 判定矩形の左端X座標（ワールド座標。呼び出し側で正規化済み（minX ≤ maxX））
     * @param {number} minY - 判定矩形の上端Y座標（ワールド座標。呼び出し側で正規化済み（minY ≤ maxY））
     * @param {number} maxX - 判定矩形の右端X座標（ワールド座標。呼び出し側で正規化済み（minX ≤ maxX））
     * @param {number} maxY - 判定矩形の下端Y座標（ワールド座標。呼び出し側で正規化済み（minY ≤ maxY））
     * @returns {boolean} 輪郭線の一部でも矩形に掛かればtrue
     */
    intersectsRect(minX, minY, maxX, maxY) {
        const edges = [[0, 1], [1, 2], [2, 3], [3, 0]];
        return edges.some(([a, b]) => {
            const pa = this.points[a];
            const pb = this.points[b];
            return segmentIntersectsRect(pa.x, pa.y, pb.x, pb.y, minX, minY, maxX, maxY);
        });
    }

    /**
     * 点(x, y)が4隅のハンドルいずれかの許容誤差(tolerance)以内にあるかを判定する。
     * 複数のハンドルが同時にtolerance以内となる場合は、topLeft → topRight → bottomRight → bottomLeftの優先順位で先着1件を返す。
     * @param {number} x - 判定対象点のX座標（ワールド座標）
     * @param {number} y - 判定対象点のY座標（ワールド座標）
     * @param {number} tolerance - 許容誤差（ワールド座標の長さ。呼び出し側が画面上の許容誤差をワールド換算して渡す）
     * @returns {'topLeft'|'topRight'|'bottomRight'|'bottomLeft'|null} 該当したハンドルの種別。いずれにも該当しなければnull
     */
    hitTestHandle(x, y, tolerance) {
        const names = ['topLeft', 'topRight', 'bottomRight', 'bottomLeft'];
        const distTo = (hx, hy) => Math.hypot(x - hx, y - hy);

        for (let i = 0; i < this.points.length; i++) {
            if (distTo(this.points[i].x, this.points[i].y) <= tolerance) {
                return names[i];
            }
        }
        return null;
    }

    /**
     * 指定した頂点インデックスの座標を絶対座標で更新する。グラデーション（`fillGradient`）は動かさない（絵の上の位置に残る）。
     * vertexIndexが0〜3の整数であれば対応するpoints要素を直接上書きする（矩形維持のための連動再計算は行わない）。
     * 0〜3の整数以外（null・文字列・小数・範囲外）は何もしない。
     * @param {number} vertexIndex - 更新する頂点のインデックス（0: topLeft, 1: topRight, 2: bottomRight, 3: bottomLeft）
     * @param {number} x - 更新後のX座標（ワールド座標）
     * @param {number} y - 更新後のY座標（ワールド座標）
     */
    setVertex(vertexIndex, x, y) {
        if (Number.isInteger(vertexIndex) && vertexIndex >= 0 && vertexIndex <= 3) {
            this.points[vertexIndex] = { x, y };
        }
    }

    /**
     * 作図中にカーソル位置へ追従させる。points[0]（1回目クリック地点）は固定したまま、
     * points[2]をカーソル座標へ、points[1]/[3]を対角線上の交点として動的に再計算する。
     * @param {number} x - 追従先のX座標（ワールド座標）
     * @param {number} y - 追従先のY座標（ワールド座標）
     */
    updateDraftEnd(x, y) {
        this.points[2] = { x, y };
        this.points[1] = { x, y: this.points[0].y };
        this.points[3] = { x: this.points[0].x, y };
    }

    /**
     * ハンドル名（hitTestHandleの戻り値）から対応する頂点インデックスを自己申告する。
     * @param {string} handleName - ハンドル名（'topLeft'|'topRight'|'bottomRight'|'bottomLeft'）
     * @returns {number|null} 対応する頂点インデックス。該当なしはnull
     */
    getVertexIndexForHandle(handleName) {
        return { topLeft: 0, topRight: 1, bottomRight: 2, bottomLeft: 3 }[handleName] ?? null;
    }

    /**
     * ハンドル名（`hitTestHandle`の戻り値）から、そのハンドルの位置を返す（共通メソッド契約の第16メソッド）。
     * 位置は`hitTestHandle`と同じ頂点の写し（`getVertexIndexForHandle`で得た番号の`points[番号]`）。
     * `getVertexIndexForHandle`は対応表を引くため、添字が文字列へ変換され、`['topLeft']`のような文字列以外の値でも番号が返り得る。そのため先に文字列であることを確かめる。
     * また`'constructor'`等では関数などを返し得るため、番号が0〜3の整数であることを確かめてから写し、
     * ハンドル名でない値（`null`・`undefined`・未知の文字列・文字列以外・`Object.prototype`のキー名）は例外にせず`null`を返す。
     * 戻り値は新しいオブジェクトで、書き換えても自身は変わらない。
     * @param {*} handleName - ハンドル名（'topLeft'|'topRight'|'bottomRight'|'bottomLeft'）。任意の値を受け、これ以外は`null`を返す
     * @returns {{x: number, y: number}|null} ハンドルの位置（ワールド座標）。該当なしはnull
     */
    getHandlePosition(handleName) {
        if (typeof handleName !== 'string') {
            return null;
        }
        const index = this.getVertexIndexForHandle(handleName);
        if (!Number.isInteger(index) || index < 0 || index >= this.points.length) {
            return null;
        }
        return { x: this.points[index].x, y: this.points[index].y };
    }

    /**
     * 頂点として扱えるハンドル名の一覧を返す（共通メソッド契約の第17メソッド）。
     * 4つの角（`points`の並びと同じ）。
     * 並びは`getVertexIndexForHandle`が返す頂点の番号の昇順。一覧の各名前は`hitTestHandle`が返しうる名前で、
     * `getVertexIndexForHandle`が番号を、`getHandlePosition`が位置を返す。
     * 戻り値は毎回新しい配列で、書き換えても自身は変わらない。
     * @returns {string[]} 頂点のハンドル名の配列
     */
    getVertexHandleNames() {
        return ['topLeft', 'topRight', 'bottomRight', 'bottomLeft'];
    }

    /**
     * 自身の全頂点(points)を相対差分(dx, dy)だけ平行移動する。グラデーションも同じだけ動かす（新しいオブジェクトに置き換える。`FillGradient.translateFillGradient`）。
     * @param {number} dx - X方向の移動差分（ワールド座標）
     * @param {number} dy - Y方向の移動差分（ワールド座標）
     */
    translate(dx, dy) {
        this.points.forEach((point) => {
            point.x += dx;
            point.y += dy;
        });
        this.fillGradient = translateFillGradient(this.fillGradient, dx, dy);
    }

    /**
     * ホバー時の強調表示を描画する。
     * draw()と同じ4頂点パス（closePath含む）に対し、Lineと同一仕様
     * （半透明の太線）を重ねて強調する。
     * @param {CanvasRenderingContext2D} ctx - 描画対象の2Dコンテキスト
     * @param {number} [viewScale=1] - 現在の表示倍率。強調の上乗せ幅を画面上で一定に保つために用いる（図形本体の`strokeWidth`部分は倍率に比例して表示される）。省略時は倍率1.0として現行と同じ見た目になる
     */
    drawHover(ctx, viewScale = 1) {
        ctx.beginPath();
        ctx.moveTo(this.points[0].x, this.points[0].y);
        ctx.lineTo(this.points[1].x, this.points[1].y);
        ctx.lineTo(this.points[2].x, this.points[2].y);
        ctx.lineTo(this.points[3].x, this.points[3].y);
        ctx.closePath();

        ctx.strokeStyle = 'rgba(74, 144, 226, 0.4)';
        ctx.lineWidth = this.strokeWidth + 6 / viewScale;
        ctx.stroke();
    }

    /**
     * アウトライン表示として、輪郭だけを画面上1pxの細線で描画する（共通メソッド契約の第15メソッド）。
     * 輪郭のパスは`draw`と同じ（`points[0]`→`[1]`→`[2]`→`[3]`を結んで閉じる）。
     * 塗らず（`fill`を呼ばない）、図形のスタイル（`strokeColor`・`strokeWidth`・`fillColor`）は読まないため、線なしの図形でも描く。
     * `draw`の描画命令は`io/CodeExporter.js`の`DRAW_SOURCE`と手で揃えるため、アウトラインは`draw`と別に本メソッドで描く。
     * @param {CanvasRenderingContext2D} ctx - 描画対象の2Dコンテキスト
     * @param {number} [viewScale=1] - 現在の表示倍率。線の太さを画面上1pxに保つために用いる（`lineWidth = 1 / viewScale`）
     * @param {string} color - 輪郭線の色（`strokeStyle`へそのまま渡す）
     */
    drawOutline(ctx, viewScale = 1, color) {
        ctx.beginPath();
        ctx.moveTo(this.points[0].x, this.points[0].y);
        ctx.lineTo(this.points[1].x, this.points[1].y);
        ctx.lineTo(this.points[2].x, this.points[2].y);
        ctx.lineTo(this.points[3].x, this.points[3].y);
        ctx.closePath();

        ctx.strokeStyle = color;
        ctx.lineWidth = 1 / viewScale;
        ctx.stroke();
    }

    /**
     * 自身をスプライトの描画要素へ変換する（共通メソッド契約の第12メソッド。呼び出し元は`SpriteSerializer`のみ）。
     * 形（キー順もこの順）: `{ kind: 'polyline', points: [topLeft, topRight, bottomRight, bottomLeft]（各{x, y}）, closed: true, strokeColor, strokeWidth, (strokePosition), (strokeCap), (strokeJoin), fillColor, (fillGradient) }`。
     * `strokePosition`は`'inside'`・`'outside'`のときだけ`strokeWidth`の直後に書く（中央は書かない）。
     * `strokeCap`・`strokeJoin`は初期値（`'butt'`・`'miter'`）でないときだけ`strokePosition`の後・`fillColor`の前に書く（`StrokeCapJoin.strokeCapJoinEntry`）。
     * `fillGradient`は要素の`fillColor`が文字列（塗る要素）で、グラデーションを持つときだけ`fillColor`の直後に書く（`FillGradient.fillGradientElementEntry`）。
     * `draw`と同じ式（`points[0]`→`[1]`→`[2]`→`[3]`を結んで閉じる）で求め、`strokeColor`・`strokeWidth`は検証・補完せずそのまま入れる（`strokeColor`の`null`も）。
     * `fillColor`は塗れる形のときだけ図形の値（矩形は常に図形の値）、塗れない形は`null`。
     * `points`は並びのまま各頂点を新規オブジェクトとして複製するため、戻り値と自身は配列・頂点を共有しない。
     * @returns {{kind: string, points: {x: number, y: number}[], closed: boolean, strokeColor: string|null, strokeWidth: number, strokePosition?: string, strokeCap?: string, strokeJoin?: string, fillColor: string|null, fillGradient?: import('./FillGradient.js').FillGradient}} 新しい描画要素
     */
    toDrawElement() {
        const fillColor = this.isFillable() ? this.fillColor : null;
        return {
            kind: 'polyline',
            points: this.points.slice(0, 4).map((point) => ({ x: point.x, y: point.y })),
            closed: true,
            strokeColor: this.strokeColor,
            strokeWidth: this.strokeWidth,
            ...strokePositionEntry(this.strokePosition),
            ...strokeCapJoinEntry(this),
            fillColor,
            ...fillGradientElementEntry(fillColor, this),
        };
    }

    /**
     * 自身を図形データ（1図形のJSON表現・現行版）へ変換する（共通メソッド契約の第10メソッド）。
     * 形（キー順もこの順）: `{ type: 'rect', id, points: [topLeft{x, y}, topRight{x, y}, bottomRight{x, y}, bottomLeft{x, y}], strokeColor, strokeWidth, (strokePosition), (strokeCap), (strokeJoin), fillColor, (fillGradient) }`。
     * `strokePosition`は`'inside'`・`'outside'`のときだけ`strokeWidth`の直後に書く（中央は書かない）。
     * `strokeCap`・`strokeJoin`は初期値（`'butt'`・`'miter'`）でないときだけ`strokePosition`の後・`fillColor`の前に書く（`StrokeCapJoin.strokeCapJoinEntry`）。
     * `fillGradient`は値が`null`でないときだけ`fillColor`の後に書く（塗りなしでも書く。`FillGradient.fillGradientEntry`）。
     * `fillColor`は塗れない形でも保持している値をそのまま出力する。
     * 座標はワールド座標。`points`は各頂点を新規オブジェクトとして複製するため、戻り値と自身は内部配列・頂点を共有しない。
     * `id`が`null`（作成中の図形など）の場合もそのまま出力する。
     * `JSON.stringify(rect)`でも本メソッドの戻り値が出力される。
     * @returns {{type: string, id: *, points: {x: number, y: number}[], strokeColor: string|null, strokeWidth: number, strokePosition?: string, strokeCap?: string, strokeJoin?: string, fillColor: string|null, fillGradient?: import('./FillGradient.js').FillGradient}} 新しい図形データ
     */
    toJSON() {
        return {
            type: this.type,
            id: this.id,
            points: this.points.map((point) => ({ x: point.x, y: point.y })),
            strokeColor: this.strokeColor,
            strokeWidth: this.strokeWidth,
            ...strokePositionEntry(this.strokePosition),
            ...strokeCapJoinEntry(this),
            fillColor: this.fillColor,
            ...fillGradientEntry(this),
        };
    }

    /**
     * 図形データ（`toJSON()`の形）から矩形を復元する（共通メソッド契約の第11メソッド）。
     * topLeft・bottomRightでコンストラクタを仮生成した後、4頂点を`data`の座標値から新規オブジェクトとして設定し直す
     * （4頂点は独立して編集され得るため、軸平行な矩形としての再計算は行わない）。
     * 座標・色・太さ・種別を`data`の値どおりに復元するため、`toJSON()`の出力から復元した図形は
     * 描画・当たり判定・頂点操作・`toJSON()`の結果が元の図形と一致する（往復の一致）。
     * `id`は検証せず`data.id`をそのまま保持する（欠落なら`undefined`）。idの正規化・振り直しは
     * 図形一式を管理する`VectorModel`の責務であり、図形クラスはidの規則を知らないため。
     * `data`内の配列・頂点オブジェクトは流用しない。余分なプロパティは無視する。
     * コンストラクタで仮に生成した後に`points`を`data`の値で置き換える。コンストラクタに派生値の初期化を加えるときは、頂点の差し替え後に整合が崩れないか確かめること。
     * 例外の捕捉は行わない（呼び出し側の`DocumentSerializer`が図形単位で捕捉する）。
     * @param {Object} data - 図形データ（プレーンオブジェクト）
     * @returns {Rect} 復元した矩形
     * @throws {Error} `data`がプレーンオブジェクトでない／`type`が`'rect'`でない／`points`が4要素の配列でない／
     *     頂点がオブジェクトでないか`x`・`y`が有限の数値でない／`strokeColor`が文字列でも`null`でもない／
     *     `strokeWidth`が`undefined`以外で有限の数値でないか0以下／`fillColor`が`undefined`・文字列・`null`以外／
     *     `strokePosition`が`undefined`以外で`'inside'`・`'center'`・`'outside'`以外（`null`を含む）／`strokeCap`が`undefined`以外で`'butt'`・`'round'`・`'square'`以外／
     *     `strokeJoin`が`undefined`以外で`'miter'`・`'round'`・`'bevel'`以外（どちらも`null`を含む）／`fillGradient`が`undefined`・`null`以外でグラデーションの形でない場合
     *     （`fillGradient`のキーなし・`null`は単色、`strokeWidth`のキーなしは2px、`fillColor`のキーなしは`null`、`strokePosition`のキーなしは`'center'`、`strokeCap`・`strokeJoin`のキーなしは`'butt'`・`'miter'`として読む）
     */
    static fromJSON(data) {
        const style = validateShapeData(data, 'Rect', ['rect'], RECT_POINT_COUNT);
        const [topLeft, , bottomRight] = data.points;
        const rect = new Rect(topLeft.x, topLeft.y, bottomRight.x, bottomRight.y, style.strokeColor, style.strokeWidth, style.fillColor, style.strokePosition, strokeCapJoinEntry(style), style.fillGradient);
        rect.points = data.points.map((point) => ({ x: point.x, y: point.y }));
        rect.id = data.id;
        return rect;
    }

    /**
     * アフィン変換を当てた新しいRectを返す（共通メソッド契約の第18メソッド）。自身は変えない。
     * 戻り値は自身と配列・頂点のオブジェクトを共有しない。`type`・`id`（そのまま）・`strokeColor`・`strokeWidth`・`strokePosition`・`strokeCap`・`strokeJoin`・`fillColor`は自身と同じ
     * （線の太さは変えない）。`fillGradient`は形と同じ変換を当てる（`FillGradient.transformFillGradient`）。`transform`の検証はしない（呼び出し側の責任）。
     * @param {import('./ShapeGeometry.js').AffineTransform} transform - 当てる変換（点`(x, y)`→`(a·x + c·y + e, b·x + d·y + f)`）
     * @returns {Rect} 変換を当てた新しい図形
     */
    createTransformed(transform) {
        const transformed = new Rect(this.points[0].x, this.points[0].y, this.points[2].x, this.points[2].y, this.strokeColor, this.strokeWidth, this.fillColor, this.strokePosition, strokeCapJoinEntry(this), transformFillGradient(this.fillGradient, transform));
        transformed.points = this.points.map((point) => applyAffineTransformToPoint(transform, point));
        transformed.id = this.id;
        return transformed;
    }

    /**
     * 線の端・角が効くかを返す（共通メソッド契約の第21メソッド）。線の設定の小パネルの端・角の欄の押せる/押し込みと
     * `ShapeStyleEditor`の反映の可否のため、`edit/StylePanelRules`が読む。
     * 判定の唯一の箇所は`StrokeCapJoin.resolveStrokeCapJoinUse`。
     * @returns {{cap: boolean, join: boolean}} 矩形は`{cap: false, join: true}`
     */
    getStrokeCapJoinUse() {
        return resolveStrokeCapJoinUse(this);
    }

    /**
     * 出すヒゲの一覧を返す（共通メソッド契約の第22メソッド）。四角にはヒゲが無いので常に空配列。
     * @param {number[]} vertexIndexes - 選んだ点の番号
     * @returns {Array<{name: string, anchor: {x: number, y: number}, tip: {x: number, y: number}}>} 空配列
     */
    getBezierHandles(vertexIndexes) {
        return [];
    }

    /**
     * ヒゲの先を動かした新しい図形を返す（共通メソッド契約の第23メソッド）。四角にはヒゲが無いので常に`null`。
     * @param {string} name - ヒゲの名前
     * @param {number} x - ヒゲの先の新しいX
     * @param {number} y - ヒゲの先の新しいY
     * @param {boolean} breakSmooth - 真なら引いた側だけを動かす
     * @returns {null} 常に`null`
     */
    createWithBezierHandle(name, x, y, breakSmooth) {
        return null;
    }
}
