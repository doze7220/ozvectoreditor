/**
 * OZ Vector Editor が出力したスプライト（ESモジュール）。他のファイルに依存しない。
 * 既定のexportは、スプライトデータ（format・formatVersion・bounds・elements・source）と、
 * それを描く draw(ctx) を持つ1つのオブジェクト。座標の単位はpx、基準点は原点(0, 0)、y軸は下向き。
 */
const spriteData = {
  "format": "oz-vector-editor-sprite",
  "formatVersion": 8,
  "bounds": {
    "minX": 4.75,
    "minY": 0.007710657903124085,
    "maxX": 17.972241365850802,
    "maxY": 19.451831172055098
  },
  "elements": [
    {
      "kind": "polyline",
      "points": [
        {
          "x": 5.25,
          "y": 1.1999999999999993
        },
        {
          "x": 5.25,
          "y": 17.2
        },
        {
          "x": 9.45,
          "y": 13.399999999999999
        },
        {
          "x": 11.85,
          "y": 18.8
        },
        {
          "x": 14.45,
          "y": 17.7
        },
        {
          "x": 12.15,
          "y": 12.5
        },
        {
          "x": 16.75,
          "y": 12.5
        }
      ],
      "closed": true,
      "strokeColor": "#ffffff",
      "strokeWidth": 1,
      "fillColor": "#000000"
    }
  ],
  "source": {
    "format": "oz-vector-editor",
    "version": 9,
    "shapes": [
      {
        "type": "path",
        "id": "shape-1",
        "points": [
          {
            "x": 5.25,
            "y": 1.1999999999999993
          },
          {
            "x": 5.25,
            "y": 17.2
          },
          {
            "x": 9.45,
            "y": 13.399999999999999
          },
          {
            "x": 11.85,
            "y": 18.8
          },
          {
            "x": 14.45,
            "y": 17.7
          },
          {
            "x": 12.15,
            "y": 12.5
          },
          {
            "x": 16.75,
            "y": 12.5
          }
        ],
        "closed": true,
        "segments": [
          {
            "kind": "line"
          },
          {
            "kind": "line"
          },
          {
            "kind": "line"
          },
          {
            "kind": "line"
          },
          {
            "kind": "line"
          },
          {
            "kind": "line"
          },
          {
            "kind": "line"
          }
        ],
        "strokeColor": "#ffffff",
        "strokeWidth": 1,
        "fillColor": "#000000",
        "name": "パス 1",
        "visible": true,
        "locked": false
      }
    ]
  }
};

const DEFAULT_STROKE_WIDTH = 2;
const STROKE_CLIP_EXTENT = 1000000;
const LAYER_MARGIN = 4;

/**
 * スプライトを ctx へ描く。ctx の現在の変換の上に、原点(0, 0)を基準に描く。呼び出し前後で ctx の状態は変わらない。
 * @param {CanvasRenderingContext2D} ctx - 描画先の2Dコンテキスト
 */
function draw(ctx) {
    ctx.save();
    try {
        ctx.lineCap = 'butt';
        ctx.lineJoin = 'miter';
        ctx.miterLimit = 10;
        ctx.setLineDash([]);
        drawElements(ctx, spriteData.elements);
    } finally {
        ctx.restore();
    }
}

/**
 * 描画要素の並びを順に描く。要素ごとに不透明度（resolveOpacity）をかけて drawElement で描く。
 * group 要素の中の elements も同じ関数で描く（入れ子）。elements が配列でなければ何もしない。
 * @param {CanvasRenderingContext2D} ctx - 描画先の2Dコンテキスト
 * @param {Array<Object>} elements - 描画要素の並び
 */
function drawElements(ctx, elements) {
    if (!Array.isArray(elements)) {
        return;
    }
    for (const element of elements) {
        drawWithOpacity(ctx, resolveOpacity(element), () => readLayerBounds(element.layerBounds), (target) => drawElement(target, element));
    }
}

/**
 * 描画要素1つの形の項目が足りているか（パスを組み立てられるか）を返す。kind ごとの条件は次のとおり。
 * polyline は points が2点以上の配列、quadratic は points が3点以上の配列、
 * bezierPath は points が2点以上の配列で segments の数が一致し（閉じていれば points の数、開いていれば points の数 - 1）、各区間が line、または control1・control2 を持つ cubic、
 * ellipse は radiusX・radiusY が0以上の数値。未知の kind は false。fillColor・strokeColor・closed の値は見ない。
 * @param {Object} element - 描画要素
 * @returns {boolean} 形の項目が足りていれば true
 */
function canTrace(element) {
    switch (element.kind) {
        case 'polyline':
            return Array.isArray(element.points) && element.points.length >= 2;
        case 'quadratic':
            return Array.isArray(element.points) && element.points.length >= 3;
        case 'bezierPath': {
            const points = element.points;
            const segments = element.segments;
            if (!Array.isArray(points) || points.length < 2 || !Array.isArray(segments)
                || segments.length !== (element.closed === true ? points.length : points.length - 1)) {
                return false;
            }
            for (const segment of segments) {
                if (typeof segment !== 'object' || segment === null) {
                    return false;
                }
                if (segment.kind === 'cubic') {
                    if (typeof segment.control1 !== 'object' || segment.control1 === null
                        || typeof segment.control2 !== 'object' || segment.control2 === null) {
                        return false;
                    }
                } else if (segment.kind !== 'line') {
                    return false;
                }
            }
            return true;
        }
        case 'ellipse':
            return typeof element.radiusX === 'number' && element.radiusX >= 0
                && typeof element.radiusY === 'number' && element.radiusY >= 0;
        default:
            return false;
    }
}

/**
 * 描画要素1つの形のパスを ctx へ足す（beginPath は呼ばない。canTrace が true の要素だけに使う）。
 * 始点への moveTo から、線・曲線・楕円の命令、閉じた要素の closePath まで。
 * ellipse の rotation（ラジアン）が有限の数値でなければ0として描く（rotation の無い版3以前の要素も描ける）。
 * @param {CanvasRenderingContext2D} ctx - 描画先の2Dコンテキスト
 * @param {Object} element - 描画要素（canTrace が true）
 */
function traceElement(ctx, element) {
    switch (element.kind) {
        case 'polyline': {
            const points = element.points;
            ctx.moveTo(points[0].x, points[0].y);
            for (let i = 1; i < points.length; i++) {
                ctx.lineTo(points[i].x, points[i].y);
            }
            if (element.closed === true) {
                ctx.closePath();
            }
            break;
        }
        case 'quadratic': {
            const points = element.points;
            ctx.moveTo(points[0].x, points[0].y);
            ctx.quadraticCurveTo(points[1].x, points[1].y, points[2].x, points[2].y);
            break;
        }
        case 'bezierPath': {
            const points = element.points;
            const segments = element.segments;
            ctx.moveTo(points[0].x, points[0].y);
            for (let i = 0; i < segments.length; i++) {
                const end = points[(i + 1) % points.length];
                if (segments[i].kind === 'cubic') {
                    ctx.bezierCurveTo(segments[i].control1.x, segments[i].control1.y, segments[i].control2.x, segments[i].control2.y, end.x, end.y);
                } else if (!(element.closed === true && i === points.length - 1)) {
                    ctx.lineTo(end.x, end.y);
                }
            }
            if (element.closed === true) {
                ctx.closePath();
            }
            break;
        }
        case 'ellipse': {
            ctx.ellipse(element.x, element.y, element.radiusX, element.radiusY, Number.isFinite(element.rotation) ? element.rotation : 0, element.startAngle, element.endAngle);
            if (element.closed === true) {
                ctx.closePath();
            }
            break;
        }
        default:
            break;
    }
}

/**
 * compoundPath の輪郭を順に ctx へ足す（beginPath は呼ばない。全輪郭の canTrace が true のときだけ使う）。
 * ellipse の輪郭は、前の輪郭の終点とつながる直線ができないよう、先に始点へ moveTo してから楕円を足す。
 * @param {CanvasRenderingContext2D} ctx - 描画先の2Dコンテキスト
 * @param {Object[]} outlines - compoundPath の輪郭（描画要素の配列）
 */
function traceOutlines(ctx, outlines) {
    for (const outline of outlines) {
        if (outline.kind === 'ellipse') {
            const rotation = Number.isFinite(outline.rotation) ? outline.rotation : 0;
            const ex = outline.radiusX * Math.cos(outline.startAngle);
            const ey = outline.radiusY * Math.sin(outline.startAngle);
            const cosR = Math.cos(rotation);
            const sinR = Math.sin(rotation);
            ctx.moveTo(outline.x + ex * cosR - ey * sinR, outline.y + ex * sinR + ey * cosR);
        }
        traceElement(ctx, outline);
    }
}

/**
 * 値がグラデーションとして受理できるか判定する（shapes/FillGradient.js の isFillGradient に合わせる写し）。
 * プレーンなオブジェクトで、type が linear・radial、stops が位置0と1の2つ（color は文字列）、origin・unitX・unitY の x・y が有限の数値。
 * @param {*} value - 判定する値
 * @returns {boolean} 受理できるなら true
 */
function isFillGradient(value) {
    const isObject = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
    const isPoint = (p) => isObject(p) && Number.isFinite(p.x) && Number.isFinite(p.y);
    if (!isObject(value)) {
        return false;
    }
    if (value.type !== 'linear' && value.type !== 'radial') {
        return false;
    }
    const stops = value.stops;
    if (!Array.isArray(stops) || stops.length !== 2) {
        return false;
    }
    if (!isObject(stops[0]) || stops[0].offset !== 0 || typeof stops[0].color !== 'string') {
        return false;
    }
    if (!isObject(stops[1]) || stops[1].offset !== 1 || typeof stops[1].color !== 'string') {
        return false;
    }
    return isPoint(value.origin) && isPoint(value.unitX) && isPoint(value.unitY);
}

/**
 * 描画要素1つの塗りを、今のパス（輪郭が組み立て済み）へ描く（呼ぶのは fillColor が文字列のときだけ）。
 * shapes/FillGradient.js の fillCurrentPath・core/CompoundPathRenderer.js の drawCompoundPath と同じ並びに合わせる。
 * - element.fillGradient が受理できない（キーなし・null を含む）: fillStyle = fillColor → fill。
 * - 潰れた向き・範囲（a = unitX.x−origin.x, b = unitX.y−origin.y, c = unitY.x−origin.x, d = unitY.y−origin.y として a·d−b·c が 0 または有限でない）:
 *   fillStyle = stops[0].color → fill（始まりの色の単色）。
 * - グラデーション: save → transform(a, b, c, d, origin.x, origin.y) → 線形は createLinearGradient(0, 0, 1, 0)・円形は createRadialGradient(0, 0, 0, 0, 0, 1)
 *   → stops の順に addColorStop（読めない色で例外が出たらその色を飛ばす）→ fillStyle = 作ったグラデーション → fill → restore。
 * fill は evenOdd が true なら fill('evenodd')、false なら fill()。要素ごとに作るので、ゲーム側の ctx の変換・fillStyle に左右されない。
 * @param {CanvasRenderingContext2D} ctx - 描画先の2Dコンテキスト
 * @param {Object} element - 描画要素（fillColor が文字列）
 * @param {boolean} evenOdd - evenodd で塗るか（compoundPath は true）
 */
function fillOutline(ctx, element, evenOdd) {
    const gradient = element.fillGradient;
    let determinant = 0;
    const gradientAccepted = isFillGradient(gradient);
    if (gradientAccepted) {
        const a = gradient.unitX.x - gradient.origin.x;
        const b = gradient.unitX.y - gradient.origin.y;
        const c = gradient.unitY.x - gradient.origin.x;
        const d = gradient.unitY.y - gradient.origin.y;
        determinant = a * d - b * c;
    }
    if (!gradientAccepted || !Number.isFinite(determinant) || determinant === 0) {
        ctx.fillStyle = gradientAccepted ? gradient.stops[0].color : element.fillColor;
        if (evenOdd) {
            ctx.fill('evenodd');
        } else {
            ctx.fill();
        }
        return;
    }
    const origin = gradient.origin;
    ctx.save();
    ctx.transform(gradient.unitX.x - origin.x, gradient.unitX.y - origin.y, gradient.unitY.x - origin.x, gradient.unitY.y - origin.y, origin.x, origin.y);
    const fillStyle = gradient.type === 'radial'
        ? ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
        : ctx.createLinearGradient(0, 0, 1, 0);
    for (const stop of gradient.stops) {
        try {
            fillStyle.addColorStop(stop.offset, stop.color);
        } catch (error) {
            // 読めない色は飛ばす
        }
    }
    ctx.fillStyle = fillStyle;
    if (evenOdd) {
        ctx.fill('evenodd');
    } else {
        ctx.fill();
    }
    ctx.restore();
}

/**
 * 描画要素1つの線を、今のパス（輪郭が組み立て済みで、塗りも済んだ状態）へ線の位置に従って描く。
 * element.strokePosition が 'inside' なら clip して太さの2倍の線（内側だけが残る）、'outside' なら大きな四角と輪郭の evenodd で clip して
 * 太さの2倍の線（外側だけが残る）、それ以外（'center'・未知の値・キーなし）は輪郭の中央に太さの線を描く。
 * 内側の clip は塗りと同じ規則（evenOdd が true なら 'evenodd'、false なら引数なし）。外側は輪郭をもう一度組み立てる retrace を1回呼ぶ。
 * 太さは、正の有限の数値ならその値、そうでなければ DEFAULT_STROKE_WIDTH。
 * 線の端・角は要素ごとに設定する（SpriteSerializer の resolveElementStrokeCap・resolveElementStrokeJoin と同じ読み方。
 * strokeCap が round・square 以外（未知の値・キーなし）は butt、strokeJoin が round・bevel 以外は miter。値は shapes/StrokeCapJoin.js に合わせる）。
 * 要素ごとに設定するので、ゲーム側の ctx の値に左右されない。lineCap・lineJoin は各並びの strokeStyle の前に設定し、
 * 中央の線の後は butt・miter へ戻す（内側・外側は restore で戻る。miterLimit は draw の先頭の10のまま）。並びは strokeCurrentPath・drawCompoundPath とそろえる。
 * 線は stroke() 1回で、clip は save・restore で元に戻す。
 * @param {CanvasRenderingContext2D} ctx - 描画先の2Dコンテキスト
 * @param {Object} element - 描画要素（strokeColor が文字列）
 * @param {boolean} evenOdd - 内側の clip を evenodd にするか（compoundPath は true）
 * @param {function(): void} retrace - 輪郭を beginPath なしで今のパスへ足し直す関数（外側のときだけ呼ぶ）
 */
function strokeOutline(ctx, element, evenOdd, retrace) {
    const width = typeof element.strokeWidth === 'number' && Number.isFinite(element.strokeWidth) && element.strokeWidth > 0
        ? element.strokeWidth
        : DEFAULT_STROKE_WIDTH;
    const cap = element.strokeCap === 'round' || element.strokeCap === 'square' ? element.strokeCap : 'butt';
    const join = element.strokeJoin === 'round' || element.strokeJoin === 'bevel' ? element.strokeJoin : 'miter';
    if (element.strokePosition === 'inside') {
        ctx.save();
        if (evenOdd) {
            ctx.clip('evenodd');
        } else {
            ctx.clip();
        }
        ctx.lineCap = cap;
        ctx.lineJoin = join;
        ctx.strokeStyle = element.strokeColor;
        ctx.lineWidth = width * 2;
        ctx.stroke();
        ctx.restore();
    } else if (element.strokePosition === 'outside') {
        ctx.save();
        ctx.rect(-STROKE_CLIP_EXTENT, -STROKE_CLIP_EXTENT, STROKE_CLIP_EXTENT * 2, STROKE_CLIP_EXTENT * 2);
        ctx.clip('evenodd');
        ctx.beginPath();
        retrace();
        ctx.lineCap = cap;
        ctx.lineJoin = join;
        ctx.strokeStyle = element.strokeColor;
        ctx.lineWidth = width * 2;
        ctx.stroke();
        ctx.restore();
    } else {
        ctx.lineCap = cap;
        ctx.lineJoin = join;
        ctx.strokeStyle = element.strokeColor;
        ctx.lineWidth = width;
        ctx.stroke();
        ctx.lineCap = 'butt';
        ctx.lineJoin = 'miter';
    }
}

/**
 * 描画要素 compoundPath（複数の輪郭を持つ1つの要素）を描く（beginPath → 輪郭ごとのパス → 塗り → 線の順）。
 * 塗るのは fillColor が文字列のとき（輪郭の種類・closed を問わない。開いた輪郭も塗りでは始点と終点を結んだ形として数える）、fillOutline（evenOdd は true）で塗る（単色・グラデーションとも fill('evenodd')）。
 * 線を描くのは strokeColor が文字列のときだけ。どちらも描かない要素はパスも組み立てない。
 * outlines が配列でない・空、または canTrace が false の輪郭（形の項目が足りない・未知の kind・入れ子の compoundPath）が1つでもあれば何も描かない
 * （一部だけ描くと穴が塗られた形になり、何も描かないより見た目を誤らせるため）。
 * 輪郭のパスは traceOutlines で組み立てる（ellipse の輪郭の moveTo もそちら）。
 * 線の位置（element.strokePosition）は strokeOutline で描き分ける（内側・外側の clip は evenodd。塗りと同じ規則）。
 * @param {CanvasRenderingContext2D} ctx - 描画先の2Dコンテキスト
 * @param {Object} element - compoundPath の描画要素
 */
function drawCompoundPath(ctx, element) {
    const shouldStroke = typeof element.strokeColor === 'string';
    const shouldFill = typeof element.fillColor === 'string';
    if (!shouldStroke && !shouldFill) {
        return;
    }
    const outlines = element.outlines;
    if (!Array.isArray(outlines) || outlines.length === 0) {
        return;
    }
    for (const outline of outlines) {
        if (typeof outline !== 'object' || outline === null || !canTrace(outline)) {
            return;
        }
    }
    ctx.beginPath();
    traceOutlines(ctx, outlines);
    if (shouldFill) {
        fillOutline(ctx, element, true);
    }
    if (shouldStroke) {
        strokeOutline(ctx, element, true, () => traceOutlines(ctx, outlines));
    }
}

/**
 * 描画要素 clip（効いている切り抜きのフォルダ1つ）を描く。base（一番下の要素1つ）を切り抜かずに drawElements でそのまま描き（不透明度・group は今の読み方）、
 * outlines が空でない配列で全輪郭がオブジェクトかつ canTrace が true のときだけ、ctx.save() → ctx.beginPath() → traceOutlines → ctx.clip('evenodd') → drawElements(elements) → ctx.restore() の順で
 * 輪郭の内側（evenodd）だけに elements を描く。輪郭が読めなければ base だけ描く。elements が配列でなければ drawElements は何もしない（save〜restore だけ行う）。
 * clip は save〜restore の間だけ掛け、描いた後に残さない。opacity は持たず無視する（resolveOpacity は100）。
 * 命令の並びはエディタの core/DrawUnitRenderer.js の drawUnit の clip の単位とそろえる（一致テストは test/io/CodeExporter.clip.test.js）。
 * @param {CanvasRenderingContext2D} ctx - 描画先の2Dコンテキスト
 * @param {Object} element - clip の描画要素
 */
function drawClip(ctx, element) {
    if (typeof element.base === 'object' && element.base !== null) {
        drawElements(ctx, [element.base]);
    }
    const outlines = element.outlines;
    if (!Array.isArray(outlines) || outlines.length === 0) {
        return;
    }
    for (const outline of outlines) {
        if (typeof outline !== 'object' || outline === null || !canTrace(outline)) {
            return;
        }
    }
    ctx.save();
    ctx.beginPath();
    traceOutlines(ctx, outlines);
    ctx.clip('evenodd');
    drawElements(ctx, element.elements);
    ctx.restore();
}

/**
 * 描画要素1つの塗りと線を描く（パス → 塗り → 線の順）。
 * kind が clip の要素は drawClip で描く（切り抜きの描き方はそちらに書く）。
 * kind が group の要素は中の elements を drawElements で描く（elements が配列でなければ何も描かない。不透明度は呼び出し側の drawWithOpacity がかける）。
 * kind が compoundPath の要素は drawCompoundPath で描く（塗りの規則はそちらに書く）。
 * ほかの要素で塗るのは、fillColor が文字列で、かつ kind が polyline・ellipse・bezierPath のいずれかの要素（closed を問わない。開いた輪郭は始点と終点を結んだ形として塗り、線は開いたまま描く。fillOutline の evenOdd は false。fill() は引数なし）。
 * 線を描くのは strokeColor が文字列の要素だけ。どちらも描かない要素はパスも組み立てない。
 * 線は strokeOutline で線の位置（element.strokePosition）に従って描き分ける（内側の clip は塗りと同じ引数なしの nonzero）。
 * 形の項目が足りない要素・未知の kind の要素は塗りも線も描かない。
 * @param {CanvasRenderingContext2D} ctx - 描画先の2Dコンテキスト
 * @param {Object} element - 描画要素
 */
function drawElement(ctx, element) {
    if (element.kind === 'clip') {
        drawClip(ctx, element);
        return;
    }
    if (element.kind === 'group') {
        drawElements(ctx, element.elements);
        return;
    }
    if (element.kind === 'compoundPath') {
        drawCompoundPath(ctx, element);
        return;
    }
    const shouldStroke = typeof element.strokeColor === 'string';
    const shouldFill = typeof element.fillColor === 'string'
        && (element.kind === 'polyline' || element.kind === 'ellipse' || element.kind === 'bezierPath');
    if (!shouldStroke && !shouldFill) {
        return;
    }
    if (!canTrace(element)) {
        return;
    }
    ctx.beginPath();
    traceElement(ctx, element);
    if (shouldFill) {
        fillOutline(ctx, element, false);
    }
    if (shouldStroke) {
        strokeOutline(ctx, element, false, () => traceElement(ctx, element));
    }
}

/**
 * 描画要素1つの不透明度（%）を返す（SpriteSerializer の resolveElementOpacity と同じ受理）。
 * kind が compoundPath・clip の要素は持たないので100（clip の opacity は無視する。切り抜きのフォルダの不透明度は外の group で表す）。
 * 0〜100の整数以外（キーなし・受理しない値）も100。group 要素も図形の要素と同じ読み方。
 * @param {Object} element - 描画要素
 * @returns {number} 不透明度（0〜100の整数）
 */
function resolveOpacity(element) {
    if (element.kind === 'compoundPath' || element.kind === 'clip') {
        return 100;
    }
    const value = element.opacity;
    return Number.isInteger(value) && value >= 0 && value <= 100 ? value : 100;
}

/**
 * 描画要素の layerBounds（その要素の線を含む外枠）が読めるときだけそのまま返す。
 * 四つの有限の数（minX・minY・maxX・maxY）で min <= max でなければ null（落とし方で描く）。
 * @param {*} value - 描画要素の layerBounds
 * @returns {{minX: number, minY: number, maxX: number, maxY: number}|null} 読めた外枠。読めなければ null
 */
function readLayerBounds(value) {
    if (value === null || typeof value !== 'object') {
        return null;
    }
    const { minX, minY, maxX, maxY } = value;
    if (!Number.isFinite(minX) || !Number.isFinite(minY) || !Number.isFinite(maxX) || !Number.isFinite(maxY)) {
        return null;
    }
    if (minX > maxX || minY > maxY) {
        return null;
    }
    return { minX, minY, maxX, maxY };
}

/**
 * 画面外のキャンバスを新しく作る。作れなければ null。
 * ctx.canvas.ownerDocument.createElement('canvas') があればそれ、無ければ OffscreenCanvas。
 * OffscreenCanvas は実行環境に無いことがあるので、typeof で有無を確かめてから参照する（無い環境で参照しても ReferenceError にならないようにするため）。
 * グローバルの document は使わない。
 * @param {CanvasRenderingContext2D} ctx - 描き先の2Dコンテキスト
 * @param {number} width - 幅（画素）
 * @param {number} height - 高さ（画素）
 * @returns {*} 作ったキャンバス。作れなければ null
 */
function createLayerCanvas(ctx, width, height) {
    try {
        const doc = ctx.canvas && ctx.canvas.ownerDocument;
        if (doc && typeof doc.createElement === 'function') {
            const element = doc.createElement('canvas');
            element.width = width;
            element.height = height;
            return element;
        }
        if (typeof OffscreenCanvas === 'function') {
            return new OffscreenCanvas(width, height);
        }
    } catch (error) {
        return null;
    }
    return null;
}

/**
 * 描く物を、不透明度（%）をかけてまとめて薄く描く。線と塗りの重なりを含めて1枚の絵として薄くする。
 * js/core/OpacityLayerRenderer.js の drawWithOpacity に合わせる写し（正本はエディタ側。一致テストで確かめる）。
 * 決まりの要約:
 * 1. opacity が数で opacity < 100 でなければ drawContent(ctx) だけ呼ぶ（save・globalAlpha を足さない）。
 * 2. opacity <= 0 なら何も描かない。
 * 3. ctx.getTransform が関数でない、または getBounds() が null なら落とし方（globalAlpha だけで薄く描く。重なりは濃くなる）。
 * 4. 外枠の4隅を ctx.getTransform() で写し、floor・ceil と LAYER_MARGIN の余白で画素の範囲を求める（有限でなければ落とし方）。
 * 5. 範囲を ctx.canvas の width・height（正の有限の数のとき）と重なる部分だけにする。重ならなければ何も描かない。
 * 6. 画面外のキャンバスを毎回新しく作り（createLayerCanvas）、作れない・getContext('2d') が null なら落とし方。
 * 7. layer.setTransform(a, b, c, d, e - x0, f - y0) → drawContent(layer)。
 * 8. save → setTransform(1, 0, 0, 1, 0, 0) → globalAlpha = 呼ばれた時点の globalAlpha × opacity / 100 → drawImage(layer, x0, y0) → restore。
 * @param {CanvasRenderingContext2D} ctx - 描き先の2Dコンテキスト。呼ぶ前後で変換・globalAlpha は変わらない
 * @param {number} opacity - 不透明度（%）
 * @param {function(): ({minX: number, minY: number, maxX: number, maxY: number}|null)} getBounds - 描く物の線を含む外枠を返す関数
 * @param {function(CanvasRenderingContext2D): void} drawContent - 渡された2Dコンテキストへ100%で描く関数
 */
function drawWithOpacity(ctx, opacity, getBounds, drawContent) {
    if (typeof opacity !== 'number' || !(opacity < 100)) {
        drawContent(ctx);
        return;
    }
    if (opacity <= 0) {
        return;
    }
    const base = typeof ctx.globalAlpha === 'number' ? ctx.globalAlpha : 1;
    const fallback = () => {
        ctx.save();
        ctx.globalAlpha = base * opacity / 100;
        drawContent(ctx);
        ctx.restore();
    };
    if (typeof ctx.getTransform !== 'function') {
        fallback();
        return;
    }
    const bounds = getBounds();
    if (bounds === null) {
        fallback();
        return;
    }
    const m = ctx.getTransform();
    const xs = [];
    const ys = [];
    for (const [x, y] of [[bounds.minX, bounds.minY], [bounds.maxX, bounds.minY], [bounds.minX, bounds.maxY], [bounds.maxX, bounds.maxY]]) {
        xs.push(m.a * x + m.c * y + m.e);
        ys.push(m.b * x + m.d * y + m.f);
    }
    let x0 = Math.floor(Math.min(...xs)) - LAYER_MARGIN;
    let y0 = Math.floor(Math.min(...ys)) - LAYER_MARGIN;
    let x1 = Math.ceil(Math.max(...xs)) + LAYER_MARGIN;
    let y1 = Math.ceil(Math.max(...ys)) + LAYER_MARGIN;
    if (!Number.isFinite(x0) || !Number.isFinite(y0) || !Number.isFinite(x1) || !Number.isFinite(y1)) {
        fallback();
        return;
    }
    const canvas = ctx.canvas;
    if (canvas && Number.isFinite(canvas.width) && Number.isFinite(canvas.height)) {
        if (canvas.width <= 0 || canvas.height <= 0) {
            return;
        }
        x0 = Math.max(x0, 0);
        y0 = Math.max(y0, 0);
        x1 = Math.min(x1, canvas.width);
        y1 = Math.min(y1, canvas.height);
    }
    if (x1 <= x0 || y1 <= y0) {
        return;
    }
    const layerCanvas = createLayerCanvas(ctx, x1 - x0, y1 - y0);
    let layer = null;
    if (layerCanvas !== null) {
        try {
            layer = layerCanvas.getContext('2d') || null;
        } catch (error) {
            layer = null;
        }
    }
    if (layer === null) {
        fallback();
        return;
    }
    layer.setTransform(m.a, m.b, m.c, m.d, m.e - x0, m.f - y0);
    drawContent(layer);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = base * opacity / 100;
    ctx.drawImage(layerCanvas, x0, y0);
    ctx.restore();
}

export default { ...spriteData, draw };
