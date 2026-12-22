/**
 * 責務: 直線のデータ保持・Canvasへの描画処理・当たり判定、図形データとの相互変換、描画要素（スプライトの書き出し用）への変換、および変形（アフィン変換）を当てた新しい図形の生成を担う。
 */

import { applyAffineTransformToPoint, distanceToSegment, segmentIntersectsRect } from './ShapeGeometry.js';
import { validateShapeData } from './ShapeDataValidation.js';
import { resolveStrokePosition, STROKE_POSITION, strokeCurrentPath } from './StrokePosition.js';
import { resolveStrokeCap, resolveStrokeJoin, strokeCapJoinEntry, resolveStrokeCapJoinUse } from './StrokeCapJoin.js';
import { resolveFillGradient, fillCurrentPath, fillGradientEntry, fillGradientElementEntry, transformFillGradient, translateFillGradient } from './FillGradient.js';

/**
 * 直線の図形データ（1図形のJSON表現・現行版）が持つ頂点数。
 * @type {number}
 */
const LINE_POINT_COUNT = 2;

/**
 * 直線の図形クラス（図形種別`'line'`）。頂点は`x1, y1`＝始点、`x2, y2`＝終点として保持する。
 * スタイルは共通プロパティ`strokeColor`・`strokeWidth`・`fillColor`・`strokePosition`・`strokeCap`・`strokeJoin`・`fillGradient`として読まれる。直線は開いた線のため`strokePosition`は常に`null`
 * （線の位置を選べず、常に中央に描く。`toJSON`・`toDrawElement`・`createTransformed`は`strokePosition`のキーを扱わない）。
 * 線の端`strokeCap`・線の角`strokeJoin`は全図形が持ち、効かない形（直線・曲線の角）でも値を保つ（`toJSON`・`toDrawElement`は初期値のときキーを書かない。決め方は`StrokeCapJoin`）。
 * 共通メソッド契約（24メソッド：draw・drawHover・hitTest・hitTestHandle・setVertex・translate・
 * updateDraftEnd・getVertexIndexForHandle・intersectsRect・toJSON・static fromJSON・toDrawElement・isFillable・hitTestFill・drawOutline・getHandlePosition・getVertexHandleNames・createTransformed・appendOutline・isInsideOutline・getStrokeCapJoinUse・getBezierHandles・createWithBezierHandle・isClosedOutline。`getStrokeCapJoinUse`は線の設定の小パネルの端・角の欄のため）を自律実装する。座標はすべてワールド座標。
 */
export class Line {
    /**
     * @param {number} x1 - 始点のX座標
     * @param {number} y1 - 始点のY座標
     * @param {number} x2 - 終点のX座標
     * @param {number} y2 - 終点のY座標
     * @param {string|null} [strokeColor='#000000'] - 線の色。`null`は線なし
     * @param {number} [strokeWidth=2] - 線の太さ
     * @param {string|null} [fillColor=null] - 塗りの色。`null`は塗りなし（文字列なら塗る扱い。直線は面積0なので塗っても見えない）
     * @param {{strokeCap?: *, strokeJoin?: *}} [strokeCapJoin={}] - 線の端・角（読むのはこの2つのキーだけで保持しない。受理しない値・未指定は初期値。決め方は`StrokeCapJoin`）
     * @param {import('./FillGradient.js').FillGradient|null} [fillGradient=null] - 塗りのグラデーション。`null`・受理しない値は単色。受理できる値は写しを持つ（`FillGradient.resolveFillGradient`）。塗りなしでも保持する
     */
    constructor(x1, y1, x2, y2, strokeColor = '#000000', strokeWidth = 2, fillColor = null, strokeCapJoin = {}, fillGradient = null) {
        /** @type {string} 図形種別（`ShapeFactory`が受理する文字列と一致） */
        this.type = 'line';
        /** @type {*} 図形の一意なID。作成中は`null`。`VectorModel`の採番・正規化の後は文字列。`fromJSON`直後は`data.id`のまま（欠落なら`undefined`、任意の型を取り得る）。 */
        this.id = null;
        this.x1 = x1;
        this.y1 = y1;
        this.x2 = x2;
        this.y2 = y2;
        /** @type {string|null} 線の色。`null`は線なし */
        this.strokeColor = strokeColor;
        this.strokeWidth = strokeWidth;
        /** @type {string|null} 塗りの色。nullは塗りなし。直線も塗る扱い（始点と終点を結んだ形は面積0なので見えない）。塗るかは`fillColor`が文字列かだけで決まる */
        this.fillColor = fillColor;
        /** @type {import('./FillGradient.js').FillGradient|null} 塗りのグラデーション。`null`は単色。塗りなしでも保持する。値は書き換えず、変えるときは新しいオブジェクトに置き換える */
        this.fillGradient = resolveFillGradient(fillGradient);
        /** @type {null} 線の位置。開いた線は線の位置を選べず常に`null`（常に中央に描く）。決め方は`StrokePosition.resolveStrokePosition` */
        this.strokePosition = resolveStrokePosition(this.isClosedOutline(), STROKE_POSITION.CENTER);
        /** @type {'butt'|'round'|'square'} 線の端。効かない形でも値を保つ。決め方は`StrokeCapJoin.resolveStrokeCap` */
        this.strokeCap = resolveStrokeCap(strokeCapJoin.strokeCap);
        /** @type {'miter'|'round'|'bevel'} 線の角。効かない形（直線）でも値を保つ。決め方は`StrokeCapJoin.resolveStrokeJoin` */
        this.strokeJoin = resolveStrokeJoin(strokeCapJoin.strokeJoin);
    }

    /**
     * 塗りの欄（塗りの付け外し・塗りの設定・スポイトの塗り・グラデーションのツール・`D`）の対象になる形か（共通メソッド契約の第13メソッド）。
     * 今はすべての図形で真。塗りを描くか（`fillColor`が文字列か）・閉じているか（`isClosedOutline`）とは別。データには保存しない。
     * @returns {boolean} 常に`true`
     */
    isFillable() {
        return true;
    }

    /**
     * 閉じた輪郭か（共通メソッド契約の第24メソッド）。直線は常に開いた線。データには保存しない。
     * 線の位置を選べるか（`StrokePosition.resolveStrokePosition`）・線の端が効くか（`StrokeCapJoin.resolveStrokeCapJoinUse`）・
     * 切り抜きの形を貸せるか（`core/ClipGroupRules`）・新しく描く図形の塗り（`core/VectorModel`）が読む。
     * @returns {boolean} 常に`false`
     */
    isClosedOutline() {
        return false;
    }

    /**
     * 点(x, y)が線分本体の許容誤差(tolerance)以内にあるかを判定する当たり判定。
     * @param {number} x - 判定対象点のX座標（ワールド座標）
     * @param {number} y - 判定対象点のY座標（ワールド座標）
     * @param {number} tolerance - 許容誤差（ワールド座標の長さ。呼び出し側が画面上の許容誤差をワールド換算して渡す）
     * @returns {boolean} 線分との距離がtolerance以内であればtrue
     */
    hitTest(x, y, tolerance) {
        return distanceToSegment(x, y, this.x1, this.y1, this.x2, this.y2) <= tolerance;
    }

    /**
     * 点(x, y)が塗られた内側にあるかを判定する内側の当たり判定（共通メソッド契約の第14メソッド）。
     * 塗られている条件は`draw`と同じ（`fillColor`が文字列）。塗られていなければ`false`、塗られていれば
     * `isInsideOutline(x, y)`を返す（直線は面積を持たないため内側の点は無く、結果は常に`false`）。許容誤差は使わない。
     * @param {number} x - 判定対象点のX座標（ワールド座標）
     * @param {number} y - 判定対象点のY座標（ワールド座標）
     * @returns {boolean} 常に`false`
     */
    hitTestFill(x, y) {
        if (typeof this.fillColor !== 'string') {
            return false;
        }
        return this.isInsideOutline(x, y);
    }

    /**
     * 自分の輪郭を、呼び出し側が`beginPath`した今のパスへ新しいサブパスとして足す（共通メソッド契約の第19メソッド）。
     * `beginPath`は呼ばない。命令は`draw`のパスの部分と同じ（`moveTo(始点)`→`lineTo(終点)`。開いた形のため`closePath`しない）。
     * 塗り・線・スタイルは呼ばない・読まない。
     * @param {CanvasRenderingContext2D} ctx - 輪郭を足す先の2Dコンテキスト
     */
    appendOutline(ctx) {
        ctx.moveTo(this.x1, this.y1);
        ctx.lineTo(this.x2, this.y2);
    }

    /**
     * 点(x, y)が自分の輪郭（開いた形は始点と終点を結んで閉じたもの）の内側にあるかを`evenodd`で判定する（共通メソッド契約の第20メソッド）。
     * スタイル（`strokeColor`・`strokeWidth`・`fillColor`）・`isFillable()`は読まない。直線は面積0のため常に`false`。
     * @param {number} x - 判定対象点のX座標（ワールド座標。使わない）
     * @param {number} y - 判定対象点のY座標（ワールド座標。使わない）
     * @returns {boolean} 常に`false`
     */
    isInsideOutline(x, y) {
        return false;
    }

    /**
     * 点(x, y)が始点・終点のいずれかのハンドルの許容誤差(tolerance)以内にあるかを判定する。中点には頂点でないハンドルを持たない。
     * 複数のハンドルが同時にtolerance以内となる場合は、start → end の優先順位で先着1件を返す。
     * 返すハンドル名は`getVertexIndexForHandle`で有効な番号に解決できなければならない（解決できないと`null`のまま`setVertex`へ渡り、エラーなしでドラッグが無反応になる）。
     * @param {number} x - 判定対象点のX座標（ワールド座標）
     * @param {number} y - 判定対象点のY座標（ワールド座標）
     * @param {number} tolerance - 許容誤差（ワールド座標の長さ。呼び出し側が画面上の許容誤差をワールド換算して渡す）
     * @returns {'start'|'end'|null} 該当したハンドルの種別。いずれにも該当しなければnull
     */
    hitTestHandle(x, y, tolerance) {
        const distTo = (hx, hy) => Math.hypot(x - hx, y - hy);

        if (distTo(this.x1, this.y1) <= tolerance) return 'start';
        if (distTo(this.x2, this.y2) <= tolerance) return 'end';

        return null;
    }

    /**
     * ハンドル名（`hitTestHandle`の戻り値）から、そのハンドルの位置を返す（共通メソッド契約の第16メソッド）。
     * 位置は`hitTestHandle`と同じ式（`'start'`＝始点、`'end'`＝終点）で求める。中点（`'move'`）のハンドルは無く、`null`。
     * ハンドル名でない値（`null`・`undefined`・未知の文字列・文字列以外・`'constructor'`等の`Object.prototype`のキー名）は`null`。
     * 戻り値は新しいオブジェクトで、書き換えても自身は変わらない。
     * 呼び出し元の`InputTracker`は、頂点のハンドルのドラッグで、押した時点の押した点とほかの選んだ頂点の位置を本メソッドで求める（押した点の位置は、ほかの選んだ頂点を同じ量だけ動かす基準）。
     * `hitTestHandle`が返し得るすべての名前は、本メソッドで位置に解決できなければならない（解決できないとほかの選んだ頂点を動かす基準を得られず、ほかの頂点が動かない）。
     * @param {*} handleName - ハンドル名（'start'|'end'）。任意の値を受け、これ以外は`null`を返す
     * @returns {{x: number, y: number}|null} ハンドルの位置（ワールド座標）。該当なしはnull
     */
    getHandlePosition(handleName) {
        if (handleName === 'start') return { x: this.x1, y: this.y1 };
        if (handleName === 'end') return { x: this.x2, y: this.y2 };
        return null;
    }

    /**
     * 頂点として扱えるハンドル名の一覧を返す（共通メソッド契約の第17メソッド）。
     * 始点・終点の2つ（中点のハンドルは無い）。
     * 並びは`getVertexIndexForHandle`が返す頂点の番号の昇順。一覧の各名前は`hitTestHandle`が返しうる名前で、
     * `getVertexIndexForHandle`が番号を、`getHandlePosition`が位置を返す。
     * 戻り値は毎回新しい配列で、書き換えても自身は変わらない。
     * @returns {string[]} 頂点のハンドル名の配列
     */
    getVertexHandleNames() {
        return ['start', 'end'];
    }

    /**
     * 選択矩形に輪郭線（中心線。`strokeWidth`は含めない）の一部でも掛かるかを判定する範囲選択用の共通メソッド
     * （共通メソッド契約の第9メソッド）。塗り内部は判定しない。
     * 直線では線分(x1, y1)-(x2, y2)を1本判定する。矩形の境界上も交差とみなす。
     * @param {number} minX - 判定矩形の左端X座標（ワールド座標。呼び出し側で正規化済み（minX ≤ maxX））
     * @param {number} minY - 判定矩形の上端Y座標（ワールド座標。呼び出し側で正規化済み（minY ≤ maxY））
     * @param {number} maxX - 判定矩形の右端X座標（ワールド座標。呼び出し側で正規化済み（minX ≤ maxX））
     * @param {number} maxY - 判定矩形の下端Y座標（ワールド座標。呼び出し側で正規化済み（minY ≤ maxY））
     * @returns {boolean} 輪郭線の一部でも矩形に掛かればtrue
     */
    intersectsRect(minX, minY, maxX, maxY) {
        return segmentIntersectsRect(this.x1, this.y1, this.x2, this.y2, minX, minY, maxX, maxY);
    }

    /**
     * 指定した頂点インデックスの座標を絶対座標で更新する。グラデーション（`fillGradient`）は動かさない（絵の上の位置に残る）。
     * vertexIndexが0であれば始点(x1, y1)を、1であれば終点(x2, y2)を更新する。
     * それ以外の値が渡された場合は何もしない。
     * @param {number} vertexIndex - 更新する頂点のインデックス（0: 始点, 1: 終点）
     * @param {number} x - 更新後のX座標（ワールド座標）
     * @param {number} y - 更新後のY座標（ワールド座標）
     */
    setVertex(vertexIndex, x, y) {
        if (vertexIndex === 0) {
            this.x1 = x;
            this.y1 = y;
        } else if (vertexIndex === 1) {
            this.x2 = x;
            this.y2 = y;
        }
    }

    /**
     * 作図中に終点をカーソル位置へ追従させる。setVertex(1, x, y)と同義（終点をそのまま更新する）。
     * @param {number} x - 追従先のX座標（ワールド座標）
     * @param {number} y - 追従先のY座標（ワールド座標）
     */
    updateDraftEnd(x, y) {
        this.setVertex(1, x, y);
    }

    /**
     * ハンドル名（hitTestHandleの戻り値）から対応する頂点インデックスを自己申告する。
     * @param {string} handleName - ハンドル名（'start'|'end'）
     * @returns {number|null} 対応する頂点インデックス。該当なしはnull
     */
    getVertexIndexForHandle(handleName) {
        return { start: 0, end: 1 }[handleName] ?? null;
    }

    /**
     * 自身の全頂点(x1,y1,x2,y2)を相対差分(dx, dy)だけ平行移動する。グラデーションも同じだけ動かす（新しいオブジェクトに置き換える。`FillGradient.translateFillGradient`）。
     * @param {number} dx - X方向の移動差分（ワールド座標）
     * @param {number} dy - Y方向の移動差分（ワールド座標）
     */
    translate(dx, dy) {
        this.x1 += dx;
        this.y1 += dy;
        this.x2 += dx;
        this.y2 += dy;
        this.fillGradient = translateFillGradient(this.fillGradient, dx, dy);
    }

    /**
     * Canvasに直線を描画する。塗るのは`fillColor`が文字列のときだけ（直線は面積0なので塗っても見えない）、
     * 線を描くのは`strokeColor`が文字列のときだけ。どちらも偽なら何も呼ばない。
     * 順序は`io/CodeExporter.js`の`DRAW_SOURCE`と同じ（パス → 塗り → 線）。
     * 線は`StrokePosition.strokeCurrentPath`（`strokePosition`は`null`なので中央）で描く。
     * 線の端・角は`strokeCurrentPath`で設定して描き、描いた後は`ctx`の`lineCap`・`lineJoin`を既定値（`'butt'`・`'miter'`）に戻して残さない。
     * 塗りは`FillGradient.fillCurrentPath`で描き、グラデーションのときは描いた後に`ctx`の変換・`fillStyle`を残さない。
     * @param {CanvasRenderingContext2D} ctx - 描画対象の2Dコンテキスト
     */
    draw(ctx) {
        const shouldFill = typeof this.fillColor === 'string';
        const shouldStroke = typeof this.strokeColor === 'string';
        if (!shouldFill && !shouldStroke) {
            return;
        }

        ctx.beginPath();
        ctx.moveTo(this.x1, this.y1);
        ctx.lineTo(this.x2, this.y2);

        if (shouldFill) {
            fillCurrentPath(ctx, this.fillColor, this.fillGradient);
        }
        // 自身のプロパティとして保持するスタイルを適用
        if (shouldStroke) {
            strokeCurrentPath(ctx, this.strokeColor, this.strokeWidth, this.strokePosition, this.strokeCap, this.strokeJoin, () => this.appendOutline(ctx));
        }
    }

    /**
     * ホバー時の強調表示を描画する。
     * 本体の線より太い半透明の線を重ねて強調する。
     * @param {CanvasRenderingContext2D} ctx - 描画対象の2Dコンテキスト
     * @param {number} [viewScale=1] - 現在の表示倍率。強調の上乗せ幅を画面上で一定に保つために用いる（図形本体の`strokeWidth`部分は倍率に比例して表示される）。省略時は倍率1.0として現行と同じ見た目になる
     */
    drawHover(ctx, viewScale = 1) {
        ctx.beginPath();
        ctx.moveTo(this.x1, this.y1);
        ctx.lineTo(this.x2, this.y2);

        ctx.strokeStyle = 'rgba(74, 144, 226, 0.4)';
        ctx.lineWidth = this.strokeWidth + 6 / viewScale;
        ctx.stroke();
    }

    /**
     * アウトライン表示として、輪郭だけを画面上1pxの細線で描画する（共通メソッド契約の第15メソッド）。
     * 輪郭のパスは`draw`と同じ（始点→終点の線分）。塗らず（`fill`を呼ばない）、図形のスタイル
     * （`strokeColor`・`strokeWidth`・`fillColor`）は読まないため、線なし・塗りなしの図形でも描く。
     * `draw`の描画命令は`io/CodeExporter.js`の`DRAW_SOURCE`と手で揃えるため、アウトラインは`draw`と別に本メソッドで描く。
     * @param {CanvasRenderingContext2D} ctx - 描画対象の2Dコンテキスト
     * @param {number} [viewScale=1] - 現在の表示倍率。線の太さを画面上1pxに保つために用いる（`lineWidth = 1 / viewScale`）
     * @param {string} color - 輪郭線の色（`strokeStyle`へそのまま渡す）
     */
    drawOutline(ctx, viewScale = 1, color) {
        ctx.beginPath();
        ctx.moveTo(this.x1, this.y1);
        ctx.lineTo(this.x2, this.y2);

        ctx.strokeStyle = color;
        ctx.lineWidth = 1 / viewScale;
        ctx.stroke();
    }

    /**
     * 自身をスプライトの描画要素へ変換する（共通メソッド契約の第12メソッド。呼び出し元は`SpriteSerializer`のみ）。
     * 形（キー順もこの順）: `{ kind: 'polyline', points: [始点{x, y}, 終点{x, y}], closed: false, strokeColor, strokeWidth, (strokeCap), (strokeJoin), fillColor, (fillGradient) }`（`strokeCap`・`strokeJoin`は初期値でないときだけ）。
     * `draw`と同じ式（始点→終点の線分）で求め、`strokeColor`・`strokeWidth`は検証・補完せずそのまま入れる（`strokeColor`の`null`も）。
     * `fillColor`は図形の値そのもの。`fillGradient`は要素の`fillColor`が文字列のときだけ書く（`FillGradient.fillGradientElementEntry`）。
     * `points`は新規に組み立てるため、戻り値と自身は配列・頂点を共有しない。
     * @returns {{kind: string, points: {x: number, y: number}[], closed: boolean, strokeColor: string|null, strokeWidth: number, strokeCap?: string, strokeJoin?: string, fillColor: string|null, fillGradient?: import('./FillGradient.js').FillGradient}} 新しい描画要素
     */
    toDrawElement() {
        const fillColor = this.fillColor;
        return {
            kind: 'polyline',
            points: [
                { x: this.x1, y: this.y1 },
                { x: this.x2, y: this.y2 },
            ],
            closed: false,
            strokeColor: this.strokeColor,
            strokeWidth: this.strokeWidth,
            ...strokeCapJoinEntry(this),
            fillColor,
            ...fillGradientElementEntry(fillColor, this),
        };
    }

    /**
     * 自身を図形データ（1図形のJSON表現・現行版）へ変換する（共通メソッド契約の第10メソッド）。
     * 形（キー順もこの順）: `{ type: 'line', id, points: [始点{x, y}, 終点{x, y}], strokeColor, strokeWidth, (strokeCap), (strokeJoin), fillColor, (fillGradient) }`（`strokeCap`・`strokeJoin`は初期値でないときだけ）。
     * `fillColor`・`fillGradient`（`null`でないときだけ書く。`FillGradient.fillGradientEntry`）は直線でも保持している値をそのまま出力する。
     * 座標はワールド座標。`points`は内部表現（x1, y1, x2, y2）から新規に組み立てるため、戻り値と自身は状態を共有しない。
     * `id`が`null`（作成中の図形など）の場合もそのまま出力する。
     * `JSON.stringify(line)`でも本メソッドの戻り値が出力される。
     * @returns {{type: string, id: *, points: {x: number, y: number}[], strokeColor: string|null, strokeWidth: number, strokeCap?: string, strokeJoin?: string, fillColor: string|null, fillGradient?: import('./FillGradient.js').FillGradient}} 新しい図形データ
     */
    toJSON() {
        return {
            type: this.type,
            id: this.id,
            points: [
                { x: this.x1, y: this.y1 },
                { x: this.x2, y: this.y2 },
            ],
            strokeColor: this.strokeColor,
            strokeWidth: this.strokeWidth,
            ...strokeCapJoinEntry(this),
            fillColor: this.fillColor,
            ...fillGradientEntry(this),
        };
    }

    /**
     * 図形データ（`toJSON()`の形）から直線を復元する（共通メソッド契約の第11メソッド）。
     * 座標・色・太さ・種別を`data`の値どおりに復元するため、`toJSON()`の出力から復元した図形は
     * 描画・当たり判定・頂点操作・`toJSON()`の結果が元の図形と一致する（往復の一致）。
     * `id`は検証せず`data.id`をそのまま保持する（欠落なら`undefined`）。idの正規化・振り直しは
     * 図形一式を管理する`VectorModel`の責務であり、図形クラスはidの規則を知らないため。
     * `data`内の配列・頂点オブジェクトは流用せず、座標値をコピーした新しい状態を持つ。余分なプロパティは無視する。
     * 検証が受理した`strokePosition`（`'inside'`・`'center'`・`'outside'`）は読まずに捨てる（開いた線は常に`null`。3つ以外は共通の検証がエラーにする）。
     * 検証が受理した`strokeCap`・`strokeJoin`（キーなしは初期値）はそのまま持つ（`'butt'`・`'miter'`も受ける）。
     * 例外の捕捉は行わない（呼び出し側の`DocumentSerializer`が図形単位で捕捉する）。
     * @param {Object} data - 図形データ（プレーンオブジェクト）
     * @returns {Line} 復元した直線
     * @throws {Error} `data`がプレーンオブジェクトでない／`type`が`'line'`でない／`points`が2要素の配列でない／
     *     頂点がオブジェクトでないか`x`・`y`が有限の数値でない／`strokeColor`が文字列でも`null`でもない／
     *     `strokeWidth`が`undefined`以外で有限の数値でないか0以下／`fillColor`が`undefined`・文字列・`null`以外／
     *     `strokeCap`が`undefined`以外で`'butt'`・`'round'`・`'square'`でない／`strokeJoin`が`undefined`以外で`'miter'`・`'round'`・`'bevel'`でない／`fillGradient`が`undefined`・`null`以外でグラデーションの形でない場合
     *     （`fillGradient`のキーなし・`null`は単色、`strokeWidth`のキーなしは2px、`fillColor`のキーなしは`null`、`strokeCap`・`strokeJoin`のキーなしは`'butt'`・`'miter'`として読む）
     */
    static fromJSON(data) {
        const style = validateShapeData(data, 'Line', ['line'], LINE_POINT_COUNT);
        const [start, end] = data.points;
        const line = new Line(start.x, start.y, end.x, end.y, style.strokeColor, style.strokeWidth, style.fillColor, strokeCapJoinEntry(style), style.fillGradient);
        line.id = data.id;
        return line;
    }

    /**
     * アフィン変換を当てた新しいLineを返す（共通メソッド契約の第18メソッド）。自身は変えない。
     * 戻り値は自身と配列・頂点のオブジェクトを共有しない。`type`・`id`（そのまま）・`strokeColor`・`strokeWidth`・`fillColor`・`strokeCap`・`strokeJoin`は自身と同じ
     * （線の太さは変えない）。`fillGradient`は形と同じ変換を当てる（`FillGradient.transformFillGradient`）。`transform`の検証はしない（呼び出し側の責任）。
     * @param {import('./ShapeGeometry.js').AffineTransform} transform - 当てる変換（点`(x, y)`→`(a·x + c·y + e, b·x + d·y + f)`）
     * @returns {Line} 変換を当てた新しい図形
     */
    createTransformed(transform) {
        const start = applyAffineTransformToPoint(transform, { x: this.x1, y: this.y1 });
        const end = applyAffineTransformToPoint(transform, { x: this.x2, y: this.y2 });
        const line = new Line(start.x, start.y, end.x, end.y, this.strokeColor, this.strokeWidth, this.fillColor, strokeCapJoinEntry(this), transformFillGradient(this.fillGradient, transform));
        line.id = this.id;
        return line;
    }

    /**
     * 線の端・角が効くかを返す（共通メソッド契約の第21メソッド）。判定の唯一の箇所は`StrokeCapJoin.resolveStrokeCapJoinUse`。
     * 呼ぶ側は`edit/StylePanelRules`（線の設定の小パネルの欄の押せる/押し込みと`ShapeStyleEditor`の反映の可否）。
     * @returns {{cap: boolean, join: boolean}} 端が効くか・角が効くか
     */
    getStrokeCapJoinUse() {
        return resolveStrokeCapJoinUse(this);
    }

    /**
     * 出すヒゲの一覧を返す（共通メソッド契約の第22メソッド）。直線にはヒゲが無いので常に空配列。
     * @param {number[]} vertexIndexes - 選んだ点の番号
     * @returns {Array<{name: string, anchor: {x: number, y: number}, tip: {x: number, y: number}}>} 空配列
     */
    getBezierHandles(vertexIndexes) {
        return [];
    }

    /**
     * ヒゲの先を動かした新しい図形を返す（共通メソッド契約の第23メソッド）。直線にはヒゲが無いので常に`null`。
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
