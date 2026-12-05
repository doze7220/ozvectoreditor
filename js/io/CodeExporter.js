/**
 * 責務: スプライトJS（ESモジュール）のテキストの形を担う：組み立て（スプライトデータと共通の描画処理の埋め込み）と、
 * 実行せずにテキストから埋め込んだスプライトデータ（JSONのテキスト）を取り出すこと。DOMに依存しない。
 * 書き出したJSは、ゲームが`import`して既定のexportの`draw(ctx)`で描けるもの。生成の経路は図形の`toDrawElement`→`SpriteSerializer.serialize`→`toModuleText`。
 */
import { SpriteSerializer, DEFAULT_STROKE_WIDTH } from './SpriteSerializer.js';
import { OUTSIDE_STROKE_CLIP_EXTENT } from '../core/CompoundPathRenderer.js';

/**
 * スプライトデータの宣言の開始（行頭から、JSONのテキストの直前まで）。
 * 組み立て（`toModuleText`）と取り出し（`extractSpriteDataText`）の両方が使う。
 * @type {string}
 */
const SPRITE_DATA_DECLARATION_START = 'const spriteData = ';

/**
 * スプライトデータの宣言の終わり（JSONのテキストの直後）。取り出しでは、これに改行が続く位置を終わりとする。
 * 組み立て（`toModuleText`）と取り出し（`extractSpriteDataText`）の両方が使う。
 * @type {string}
 */
const SPRITE_DATA_DECLARATION_END = ';';

/**
 * 書き出すJSの先頭に置く固定の説明コメント（キャンバス名等の利用者の入力は含めない）。
 * 注意: `const spriteData = `で始まる行を置かないこと（`extractSpriteDataText`が宣言の開始を探す目印のため）。
 * @type {string}
 */
const HEADER_COMMENT = [
    '/**',
    ' * OZ Vector Editor が出力したスプライト（ESモジュール）。他のファイルに依存しない。',
    ' * 既定のexportは、スプライトデータ（format・formatVersion・bounds・elements・source）と、',
    ' * それを描く draw(ctx) を持つ1つのオブジェクト。座標の単位はpx、基準点は原点(0, 0)、y軸は下向き。',
    ' */',
].join('\n');

/**
 * 書き出すJSへそのまま埋め込む共通の描画処理（`draw`・`drawElement`・`export default`の行）のテキスト。
 * スプライトデータ（`spriteData`）と`DEFAULT_STROKE_WIDTH`・`STROKE_CLIP_EXTENT`（外側の線の`clip`に足す四角の半分の幅。`core/CompoundPathRenderer.js`の`OUTSIDE_STROKE_CLIP_EXTENT`の値）は、このテキストの前に別途埋め込まれる。
 * 線の位置（`element.strokePosition`が`'inside'`・`'outside'`以外は中央）の描き分けは`strokeOutline`にあり、`shapes/StrokePosition.js`の`strokeCurrentPath`・`core/CompoundPathRenderer.js`の`drawCompoundPath`と命令をそろえる。
 * 保守上の注意: 内容は、描画要素の表（`SpriteSerializer.js`の`DrawElement`）の`kind`ごとの形・描き方（塗りの規則を含む）と、
 * `shapes/`の各図形の`draw`（描画命令・引数・順序）に揃えること。図形の`toDrawElement`・`draw`・このテキストのどれかを変えたら、残りとテストを揃える。
 * 変更したら`test/io/CodeExporter.test.js`の見た目の一致のテストを確認する。
 * このテキストの中で`import`・テンプレート文字列・外部の名前（`window`等）を使わない。
 * 要素ごとの端・角は`strokeOutline`が設定し、中央の線の後は`butt`・`miter`へ戻す（`strokeCurrentPath`・`drawCompoundPath`と命令をそろえる）。
 * `draw(ctx)`の最初に明示して設定するのは線の設定（`lineCap`・`lineJoin`・`miterLimit`・`setLineDash`）だけである。
 * エディタの図形の線が既定値で描かれているため、ゲーム側の`ctx`の値に左右されないよう明示する。
 * 塗りの分（`fillStyle`等）は明示設定に足さない（塗る要素は描くたびに`fillStyle`を設定するため、ゲーム側の`ctx`の値に左右されない）。
 * 塗りは`fillOutline`が描く（`shapes/FillGradient.js`の`fillCurrentPath`・`core/CompoundPathRenderer.js`の`drawCompoundPath`と命令の並びをそろえる。
 * 並び：単色は`fillStyle`→`fill`、潰れたグラデーションは始まりの色の単色、グラデーションは`save`→`transform`→グラデーション作成→`addColorStop`（1つずつ`try`）→`fillStyle`→`fill`→`restore`）。
 * `globalAlpha`・`globalCompositeOperation`・影・`filter`・変換は明示しない
 * （ゲーム側が意図して使う合成・効果と配置であり、`ctx`の現在の変換の上に描く要件のため。配置は`ctx`の変換で行う。
 * 変換はグラデーションの塗りの間だけ`save`→`transform`→`restore`で掛け、描いた後に残さない）。
 * @type {string}
 */
const DRAW_SOURCE = [
    '/**',
    ' * スプライトを ctx へ描く。ctx の現在の変換の上に、原点(0, 0)を基準に描く。呼び出し前後で ctx の状態は変わらない。',
    ' * @param {CanvasRenderingContext2D} ctx - 描画先の2Dコンテキスト',
    ' */',
    'function draw(ctx) {',
    '    ctx.save();',
    '    try {',
    "        ctx.lineCap = 'butt';",
    "        ctx.lineJoin = 'miter';",
    '        ctx.miterLimit = 10;',
    '        ctx.setLineDash([]);',
    '        for (const element of spriteData.elements) {',
    '            drawElement(ctx, element);',
    '        }',
    '    } finally {',
    '        ctx.restore();',
    '    }',
    '}',
    '',
    '/**',
    ' * 描画要素1つの形の項目が足りているか（パスを組み立てられるか）を返す。kind ごとの条件は次のとおり。',
    ' * polyline は points が2点以上の配列、quadratic は points が3点以上の配列、',
    ' * bezierPath は points が2点以上の配列で segments の数が一致し（閉じていれば points の数、開いていれば points の数 - 1）、各区間が line、または control1・control2 を持つ cubic、',
    ' * ellipse は radiusX・radiusY が0以上の数値。未知の kind は false。fillColor・strokeColor・closed の値は見ない。',
    ' * @param {Object} element - 描画要素',
    ' * @returns {boolean} 形の項目が足りていれば true',
    ' */',
    'function canTrace(element) {',
    '    switch (element.kind) {',
    "        case 'polyline':",
    '            return Array.isArray(element.points) && element.points.length >= 2;',
    "        case 'quadratic':",
    '            return Array.isArray(element.points) && element.points.length >= 3;',
    "        case 'bezierPath': {",
    '            const points = element.points;',
    '            const segments = element.segments;',
    '            if (!Array.isArray(points) || points.length < 2 || !Array.isArray(segments)',
    '                || segments.length !== (element.closed === true ? points.length : points.length - 1)) {',
    '                return false;',
    '            }',
    '            for (const segment of segments) {',
    "                if (typeof segment !== 'object' || segment === null) {",
    '                    return false;',
    '                }',
    "                if (segment.kind === 'cubic') {",
    "                    if (typeof segment.control1 !== 'object' || segment.control1 === null",
    "                        || typeof segment.control2 !== 'object' || segment.control2 === null) {",
    '                        return false;',
    '                    }',
    "                } else if (segment.kind !== 'line') {",
    '                    return false;',
    '                }',
    '            }',
    '            return true;',
    '        }',
    "        case 'ellipse':",
    "            return typeof element.radiusX === 'number' && element.radiusX >= 0",
    "                && typeof element.radiusY === 'number' && element.radiusY >= 0;",
    '        default:',
    '            return false;',
    '    }',
    '}',
    '',
    '/**',
    ' * 描画要素1つの形のパスを ctx へ足す（beginPath は呼ばない。canTrace が true の要素だけに使う）。',
    ' * 始点への moveTo から、線・曲線・楕円の命令、閉じた要素の closePath まで。',
    ' * ellipse の rotation（ラジアン）が有限の数値でなければ0として描く（rotation の無い版3以前の要素も描ける）。',
    ' * @param {CanvasRenderingContext2D} ctx - 描画先の2Dコンテキスト',
    ' * @param {Object} element - 描画要素（canTrace が true）',
    ' */',
    'function traceElement(ctx, element) {',
    '    switch (element.kind) {',
    "        case 'polyline': {",
    '            const points = element.points;',
    '            ctx.moveTo(points[0].x, points[0].y);',
    '            for (let i = 1; i < points.length; i++) {',
    '                ctx.lineTo(points[i].x, points[i].y);',
    '            }',
    '            if (element.closed === true) {',
    '                ctx.closePath();',
    '            }',
    '            break;',
    '        }',
    "        case 'quadratic': {",
    '            const points = element.points;',
    '            ctx.moveTo(points[0].x, points[0].y);',
    '            ctx.quadraticCurveTo(points[1].x, points[1].y, points[2].x, points[2].y);',
    '            break;',
    '        }',
    "        case 'bezierPath': {",
    '            const points = element.points;',
    '            const segments = element.segments;',
    '            ctx.moveTo(points[0].x, points[0].y);',
    '            for (let i = 0; i < segments.length; i++) {',
    '                const end = points[(i + 1) % points.length];',
    "                if (segments[i].kind === 'cubic') {",
    '                    ctx.bezierCurveTo(segments[i].control1.x, segments[i].control1.y, segments[i].control2.x, segments[i].control2.y, end.x, end.y);',
    '                } else if (!(element.closed === true && i === points.length - 1)) {',
    '                    ctx.lineTo(end.x, end.y);',
    '                }',
    '            }',
    '            if (element.closed === true) {',
    '                ctx.closePath();',
    '            }',
    '            break;',
    '        }',
    "        case 'ellipse': {",
    '            ctx.ellipse(element.x, element.y, element.radiusX, element.radiusY, Number.isFinite(element.rotation) ? element.rotation : 0, element.startAngle, element.endAngle);',
    '            if (element.closed === true) {',
    '                ctx.closePath();',
    '            }',
    '            break;',
    '        }',
    '        default:',
    '            break;',
    '    }',
    '}',
    '',
    '/**',
    ' * compoundPath の輪郭を順に ctx へ足す（beginPath は呼ばない。全輪郭の canTrace が true のときだけ使う）。',
    ' * ellipse の輪郭は、前の輪郭の終点とつながる直線ができないよう、先に始点へ moveTo してから楕円を足す。',
    ' * @param {CanvasRenderingContext2D} ctx - 描画先の2Dコンテキスト',
    ' * @param {Object[]} outlines - compoundPath の輪郭（描画要素の配列）',
    ' */',
    'function traceOutlines(ctx, outlines) {',
    '    for (const outline of outlines) {',
    "        if (outline.kind === 'ellipse') {",
    '            const rotation = Number.isFinite(outline.rotation) ? outline.rotation : 0;',
    '            const ex = outline.radiusX * Math.cos(outline.startAngle);',
    '            const ey = outline.radiusY * Math.sin(outline.startAngle);',
    '            const cosR = Math.cos(rotation);',
    '            const sinR = Math.sin(rotation);',
    '            ctx.moveTo(outline.x + ex * cosR - ey * sinR, outline.y + ex * sinR + ey * cosR);',
    '        }',
    '        traceElement(ctx, outline);',
    '    }',
    '}',
    '',
    '/**',
    ' * 値がグラデーションとして受理できるか判定する（shapes/FillGradient.js の isFillGradient に合わせる写し）。',
    ' * プレーンなオブジェクトで、type が linear・radial、stops が位置0と1の2つ（color は文字列）、origin・unitX・unitY の x・y が有限の数値。',
    ' * @param {*} value - 判定する値',
    ' * @returns {boolean} 受理できるなら true',
    ' */',
    'function isFillGradient(value) {',
    '    const isObject = (v) => typeof v === \'object\' && v !== null && !Array.isArray(v);',
    '    const isPoint = (p) => isObject(p) && Number.isFinite(p.x) && Number.isFinite(p.y);',
    '    if (!isObject(value)) {',
    '        return false;',
    '    }',
    "    if (value.type !== 'linear' && value.type !== 'radial') {",
    '        return false;',
    '    }',
    '    const stops = value.stops;',
    '    if (!Array.isArray(stops) || stops.length !== 2) {',
    '        return false;',
    '    }',
    "    if (!isObject(stops[0]) || stops[0].offset !== 0 || typeof stops[0].color !== 'string') {",
    '        return false;',
    '    }',
    "    if (!isObject(stops[1]) || stops[1].offset !== 1 || typeof stops[1].color !== 'string') {",
    '        return false;',
    '    }',
    '    return isPoint(value.origin) && isPoint(value.unitX) && isPoint(value.unitY);',
    '}',
    '',
    '/**',
    ' * 描画要素1つの塗りを、今のパス（輪郭が組み立て済み）へ描く（呼ぶのは fillColor が文字列のときだけ）。',
    ' * shapes/FillGradient.js の fillCurrentPath・core/CompoundPathRenderer.js の drawCompoundPath と同じ並びに合わせる。',
    ' * - element.fillGradient が受理できない（キーなし・null を含む）: fillStyle = fillColor → fill。',
    ' * - 潰れた向き・範囲（a = unitX.x−origin.x, b = unitX.y−origin.y, c = unitY.x−origin.x, d = unitY.y−origin.y として a·d−b·c が 0 または有限でない）:',
    ' *   fillStyle = stops[0].color → fill（始まりの色の単色）。',
    ' * - グラデーション: save → transform(a, b, c, d, origin.x, origin.y) → 線形は createLinearGradient(0, 0, 1, 0)・円形は createRadialGradient(0, 0, 0, 0, 0, 1)',
    ' *   → stops の順に addColorStop（読めない色で例外が出たらその色を飛ばす）→ fillStyle = 作ったグラデーション → fill → restore。',
    " * fill は evenOdd が true なら fill('evenodd')、false なら fill()。要素ごとに作るので、ゲーム側の ctx の変換・fillStyle に左右されない。",
    ' * @param {CanvasRenderingContext2D} ctx - 描画先の2Dコンテキスト',
    ' * @param {Object} element - 描画要素（fillColor が文字列）',
    ' * @param {boolean} evenOdd - evenodd で塗るか（compoundPath は true）',
    ' */',
    'function fillOutline(ctx, element, evenOdd) {',
    '    const gradient = element.fillGradient;',
    '    let determinant = 0;',
    '    const gradientAccepted = isFillGradient(gradient);',
    '    if (gradientAccepted) {',
    '        const a = gradient.unitX.x - gradient.origin.x;',
    '        const b = gradient.unitX.y - gradient.origin.y;',
    '        const c = gradient.unitY.x - gradient.origin.x;',
    '        const d = gradient.unitY.y - gradient.origin.y;',
    '        determinant = a * d - b * c;',
    '    }',
    '    if (!gradientAccepted || !Number.isFinite(determinant) || determinant === 0) {',
    '        ctx.fillStyle = gradientAccepted ? gradient.stops[0].color : element.fillColor;',
    "        if (evenOdd) {",
    "            ctx.fill('evenodd');",
    '        } else {',
    '            ctx.fill();',
    '        }',
    '        return;',
    '    }',
    '    const origin = gradient.origin;',
    '    ctx.save();',
    '    ctx.transform(gradient.unitX.x - origin.x, gradient.unitX.y - origin.y, gradient.unitY.x - origin.x, gradient.unitY.y - origin.y, origin.x, origin.y);',
    "    const fillStyle = gradient.type === 'radial'",
    '        ? ctx.createRadialGradient(0, 0, 0, 0, 0, 1)',
    '        : ctx.createLinearGradient(0, 0, 1, 0);',
    '    for (const stop of gradient.stops) {',
    '        try {',
    '            fillStyle.addColorStop(stop.offset, stop.color);',
    '        } catch (error) {',
    '            // 読めない色は飛ばす',
    '        }',
    '    }',
    '    ctx.fillStyle = fillStyle;',
    "    if (evenOdd) {",
    "        ctx.fill('evenodd');",
    '    } else {',
    '        ctx.fill();',
    '    }',
    '    ctx.restore();',
    '}',
    '',
    '/**',
    ' * 描画要素1つの線を、今のパス（輪郭が組み立て済みで、塗りも済んだ状態）へ線の位置に従って描く。',
    ' * element.strokePosition が \'inside\' なら clip して太さの2倍の線（内側だけが残る）、\'outside\' なら大きな四角と輪郭の evenodd で clip して',
    ' * 太さの2倍の線（外側だけが残る）、それ以外（\'center\'・未知の値・キーなし）は輪郭の中央に太さの線を描く。',
    ' * 内側の clip は塗りと同じ規則（evenOdd が true なら \'evenodd\'、false なら引数なし）。外側は輪郭をもう一度組み立てる retrace を1回呼ぶ。',
    ' * 太さは、正の有限の数値ならその値、そうでなければ DEFAULT_STROKE_WIDTH。',
    ' * 線の端・角は要素ごとに設定する（SpriteSerializer の resolveElementStrokeCap・resolveElementStrokeJoin と同じ読み方。',
    ' * strokeCap が round・square 以外（未知の値・キーなし）は butt、strokeJoin が round・bevel 以外は miter。値は shapes/StrokeCapJoin.js に合わせる）。',
    ' * 要素ごとに設定するので、ゲーム側の ctx の値に左右されない。lineCap・lineJoin は各並びの strokeStyle の前に設定し、',
    ' * 中央の線の後は butt・miter へ戻す（内側・外側は restore で戻る。miterLimit は draw の先頭の10のまま）。並びは strokeCurrentPath・drawCompoundPath とそろえる。',
    ' * 線は stroke() 1回で、clip は save・restore で元に戻す。',
    ' * @param {CanvasRenderingContext2D} ctx - 描画先の2Dコンテキスト',
    ' * @param {Object} element - 描画要素（strokeColor が文字列）',
    ' * @param {boolean} evenOdd - 内側の clip を evenodd にするか（compoundPath は true）',
    ' * @param {function(): void} retrace - 輪郭を beginPath なしで今のパスへ足し直す関数（外側のときだけ呼ぶ）',
    ' */',
    'function strokeOutline(ctx, element, evenOdd, retrace) {',
    "    const width = typeof element.strokeWidth === 'number' && Number.isFinite(element.strokeWidth) && element.strokeWidth > 0",
    '        ? element.strokeWidth',
    '        : DEFAULT_STROKE_WIDTH;',
    "    const cap = element.strokeCap === 'round' || element.strokeCap === 'square' ? element.strokeCap : 'butt';",
    "    const join = element.strokeJoin === 'round' || element.strokeJoin === 'bevel' ? element.strokeJoin : 'miter';",
    "    if (element.strokePosition === 'inside') {",
    '        ctx.save();',
    "        if (evenOdd) {",
    "            ctx.clip('evenodd');",
    '        } else {',
    '            ctx.clip();',
    '        }',
    '        ctx.lineCap = cap;',
    '        ctx.lineJoin = join;',
    '        ctx.strokeStyle = element.strokeColor;',
    '        ctx.lineWidth = width * 2;',
    '        ctx.stroke();',
    '        ctx.restore();',
    "    } else if (element.strokePosition === 'outside') {",
    '        ctx.save();',
    '        ctx.rect(-STROKE_CLIP_EXTENT, -STROKE_CLIP_EXTENT, STROKE_CLIP_EXTENT * 2, STROKE_CLIP_EXTENT * 2);',
    "        ctx.clip('evenodd');",
    '        ctx.beginPath();',
    '        retrace();',
    '        ctx.lineCap = cap;',
    '        ctx.lineJoin = join;',
    '        ctx.strokeStyle = element.strokeColor;',
    '        ctx.lineWidth = width * 2;',
    '        ctx.stroke();',
    '        ctx.restore();',
    '    } else {',
    '        ctx.lineCap = cap;',
    '        ctx.lineJoin = join;',
    '        ctx.strokeStyle = element.strokeColor;',
    '        ctx.lineWidth = width;',
    '        ctx.stroke();',
    "        ctx.lineCap = 'butt';",
    "        ctx.lineJoin = 'miter';",
    '    }',
    '}',
    '',
    '/**',
    ' * 描画要素 compoundPath（複数の輪郭を持つ1つの要素）を描く（beginPath → 輪郭ごとのパス → 塗り → 線の順）。',
    " * 塗るのは fillColor が文字列のとき（輪郭の種類・closed を問わない。開いた輪郭も塗りでは始点と終点を結んだ形として数える）、fillOutline（evenOdd は true）で塗る（単色・グラデーションとも fill('evenodd')）。",
    ' * 線を描くのは strokeColor が文字列のときだけ。どちらも描かない要素はパスも組み立てない。',
    ' * outlines が配列でない・空、または canTrace が false の輪郭（形の項目が足りない・未知の kind・入れ子の compoundPath）が1つでもあれば何も描かない',
    ' * （一部だけ描くと穴が塗られた形になり、何も描かないより見た目を誤らせるため）。',
    ' * 輪郭のパスは traceOutlines で組み立てる（ellipse の輪郭の moveTo もそちら）。',
    ' * 線の位置（element.strokePosition）は strokeOutline で描き分ける（内側・外側の clip は evenodd。塗りと同じ規則）。',
    ' * @param {CanvasRenderingContext2D} ctx - 描画先の2Dコンテキスト',
    ' * @param {Object} element - compoundPath の描画要素',
    ' */',
    'function drawCompoundPath(ctx, element) {',
    "    const shouldStroke = typeof element.strokeColor === 'string';",
    "    const shouldFill = typeof element.fillColor === 'string';",
    '    if (!shouldStroke && !shouldFill) {',
    '        return;',
    '    }',
    '    const outlines = element.outlines;',
    '    if (!Array.isArray(outlines) || outlines.length === 0) {',
    '        return;',
    '    }',
    '    for (const outline of outlines) {',
    "        if (typeof outline !== 'object' || outline === null || !canTrace(outline)) {",
    '            return;',
    '        }',
    '    }',
    '    ctx.beginPath();',
    '    traceOutlines(ctx, outlines);',
    '    if (shouldFill) {',
    '        fillOutline(ctx, element, true);',
    '    }',
    '    if (shouldStroke) {',
    '        strokeOutline(ctx, element, true, () => traceOutlines(ctx, outlines));',
    '    }',
    '}',
    '',
    '/**',
    ' * 描画要素1つの塗りと線を描く（パス → 塗り → 線の順）。',
    ' * kind が compoundPath の要素は drawCompoundPath で描く（塗りの規則はそちらに書く）。',
    ' * ほかの要素で塗るのは、fillColor が文字列で、かつ kind が polyline・ellipse・bezierPath のいずれかで closed が true の要素だけ（fillOutline の evenOdd は false。fill() は引数なし）。',
    ' * 線を描くのは strokeColor が文字列の要素だけ。どちらも描かない要素はパスも組み立てない。',
    ' * 線は strokeOutline で線の位置（element.strokePosition）に従って描き分ける（内側の clip は塗りと同じ引数なしの nonzero）。',
    ' * 形の項目が足りない要素・未知の kind の要素は塗りも線も描かない。',
    ' * @param {CanvasRenderingContext2D} ctx - 描画先の2Dコンテキスト',
    ' * @param {Object} element - 描画要素',
    ' */',
    'function drawElement(ctx, element) {',
    "    if (element.kind === 'compoundPath') {",
    '        drawCompoundPath(ctx, element);',
    '        return;',
    '    }',
    "    const shouldStroke = typeof element.strokeColor === 'string';",
    "    const shouldFill = typeof element.fillColor === 'string' && element.closed === true",
    "        && (element.kind === 'polyline' || element.kind === 'ellipse' || element.kind === 'bezierPath');",
    '    if (!shouldStroke && !shouldFill) {',
    '        return;',
    '    }',
    '    if (!canTrace(element)) {',
    '        return;',
    '    }',
    '    ctx.beginPath();',
    '    traceElement(ctx, element);',
    '    if (shouldFill) {',
    '        fillOutline(ctx, element, false);',
    '    }',
    '    if (shouldStroke) {',
    '        strokeOutline(ctx, element, false, () => traceElement(ctx, element));',
    '    }',
    '}',
    '',
    'export default { ...spriteData, draw };',
].join('\n');

/**
 * スプライトJS（ESモジュール）のテキストの組み立てと、テキストからのスプライトデータの取り出し（実行しない）を行う静的メソッド群。
 * インスタンス状態を持たず、DOMにも依存しない。図形・図形種別・キャンバス名を知らない（引数はスプライトデータまたはJSのテキストのみ）。
 */
export class CodeExporter {
    /**
     * スプライトデータからスプライトJS（ESモジュール）のテキストを組み立てる。
     * `import`文を含まず、既定のexportのみを持つ（値はスプライトデータの全キーと`draw`を持つ1つのオブジェクト）。
     * 名前付きexportを持たないのは、`import`する側が名前を付けるため衝突しないからである。`draw`は`this`を使わないので、
     * `const { draw } = body`と取り出しても動く。
     * スプライトデータはJSONのまま式として埋め込む（ES2019以降が前提）。キーは本アプリが組み立てる固定のもので、
     * 利用者の入力（キャンバス名等）を含む値はJSONの文字列としてのみ入り、コードとして解釈されない（埋め込まない）。
     * 宣言の行（`const spriteData = <JSON>;`）の形を変えるときは、`extractSpriteDataText`とテストも同時に直す
     * （組み立てと取り出しが同じ2つの定数に頼るため）。
     *
     * 出力したJSの使い方（利用側は既定のimportで受け取り、位置・回転を`ctx`に設定してから`draw(ctx)`
     * （焼き付けたときは焼き付けの`draw(ctx)`）を呼ぶ。`draw`は原点(0, 0)を基準に描く）。
     * 複数のスプライトを組み立てる別のJSからの例（配置は`ctx`の変換で行う）:
     * ```js
     * // _hero.js
     * import body from './body.js';
     * import head from './head.js';
     * export default {
     *     draw(ctx) {
     *         body.draw(ctx);              // 原点(0, 0)を基準に描く
     *         ctx.save();
     *         ctx.translate(0, -40);
     *         head.draw(ctx);
     *         ctx.restore();
     *     }
     * };
     * ```
     * 呼び出し元: `CanvasFileOperations`のみ。
     * @param {import('./SpriteSerializer.js').SpriteData} spriteData - `SpriteSerializer.serialize`の戻り値
     * @returns {string} JSのテキスト（末尾は改行）
     */
    static toModuleText(spriteData) {
        return [
            HEADER_COMMENT,
            SPRITE_DATA_DECLARATION_START + SpriteSerializer.stringify(spriteData) + SPRITE_DATA_DECLARATION_END,
            '',
            `const DEFAULT_STROKE_WIDTH = ${JSON.stringify(DEFAULT_STROKE_WIDTH)};`,
            `const STROKE_CLIP_EXTENT = ${JSON.stringify(OUTSIDE_STROKE_CLIP_EXTENT)};`,
            '',
            DRAW_SOURCE,
            '',
        ].join('\n');
    }

    /**
     * `toModuleText`が書き出したJSのテキストから、埋め込まれたスプライトデータのJSONのテキストを取り出す。
     * JSを実行せず（`import`・`eval`・`Function`を使わない）、`JSON.parse`もしない（呼び出し側が行う）。例外を投げない。
     *
     * 手順: 文字列でなければ`null` → 改行コードを`\n`へそろえる（`CRLF`・`CR`のJSも可）
     * → 行頭の`const spriteData = `（テキストの先頭、または`\n`の直後の最初の出現）を探す。無ければ`null`
     * → その直後から、最初の`;`＋改行までをJSONのテキストとして返す。見つからなければ`null`。
     *
     * この手順が正しい理由: `SpriteSerializer.stringify`（`JSON.stringify`）の出力は、文字列の値の中に改行を生のまま含まず
     * （`\n`等へエスケープされる）、`;`は文字列の値の中にしか現れない。そのため宣言の開始の後の最初の「`;`＋改行」が宣言の終わりである。
     * 先頭の説明コメント（`HEADER_COMMENT`）には`const spriteData = `で始まる行を置かないこと。
     *
     * 本アプリが書き出した形から外れたJS（手で整形し直したもの等）は`null`になり得る。
     * 呼び出し元: `FileContentReader`（エディタの「開く」「インポート」）。
     * @param {*} moduleText - JSのテキスト（文字列以外は`null`を返す）
     * @returns {string|null} スプライトデータのJSONのテキスト。取り出せなければ`null`
     */
    static extractSpriteDataText(moduleText) {
        if (typeof moduleText !== 'string') {
            return null;
        }
        const text = moduleText.replace(/\r\n?/g, '\n');
        let start;
        if (text.startsWith(SPRITE_DATA_DECLARATION_START)) {
            start = SPRITE_DATA_DECLARATION_START.length;
        } else {
            const found = text.indexOf('\n' + SPRITE_DATA_DECLARATION_START);
            if (found === -1) {
                return null;
            }
            start = found + 1 + SPRITE_DATA_DECLARATION_START.length;
        }
        const end = text.indexOf(SPRITE_DATA_DECLARATION_END + '\n', start);
        if (end === -1) {
            return null;
        }
        return text.slice(start, end);
    }
}
