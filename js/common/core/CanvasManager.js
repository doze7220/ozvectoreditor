/**
 * 責務：Canvas要素への純粋な描画処理（背景の塗り・下絵の画像と枠・角のハンドル・グリッド・原点表示・アウトライン表示・選択矩形・吸い付きの表示・頂点のハンドル・点が入る位置の印・曲線のヒゲ・選択全体の外枠とそのハンドル・グラデーションのハンドルと引き直しの線・フリーハンドの跡・複合パス・フォルダの不透明度・切り抜きの描画（描く単位ごとの呼び分け。描く単位1つの描き方は`DrawUnitRenderer`）・選んでいる図形以外を薄く描くこと（どの単位かは`DimUnselectedRules`、まとめて薄く描く描き方は`OpacityLayerRenderer`）を含む）のみを担う。
 * 描画変換は引数で受け取った値から、配色は引数で選ばれた配色の組（モジュール定数。下絵の枠の色・ヒゲの色・頂点のハンドルの色・点が入る位置の印の色は引数の色の値）から毎フレーム設定し、状態は保持しない。
 */
import { computeGridSpacing } from './GridSpacingRules.js';
import { buildDrawUnits } from './CompoundPathRules.js';
import { drawUnit } from './DrawUnitRenderer.js';
import { splitDimRuns } from './DimUnselectedRules.js';
import { drawWithOpacity } from './OpacityLayerRenderer.js';

/**
 * 薄くする図形（選んでいる図形・描いている図形のほか）の不透明度（%）。50%の値の唯一の箇所。
 * `drawWithOpacity`に渡す。表示の状態（`DisplayState`）は薄くするかの真偽値だけを持ち、値はここが持つ。
 * @type {number}
 */
const DIM_UNSELECTED_OPACITY = 50;

/**
 * `render()`の`view`省略時に用いるビュー変換値（倍率1.0・オフセット(0,0)）。
 * オフセットはスクリーン座標（CSSピクセル）。
 * @type {Readonly<{scale: number, offsetX: number, offsetY: number}>}
 */
const DEFAULT_VIEW = Object.freeze({ scale: 1, offsetX: 0, offsetY: 0 });

/**
 * 配色の組（背景の白/黒に対応する2組）。各組は背景・グリッドの細線・太線・軸線・原点マーク・アウトラインの色を持つ。
 * - `light`：白の背景用。
 * - `dark`：黒の背景用（白系は黒の上で薄く見えやすいため透明度を少し上げている）。
 * 軸線（`originAxis`）はグリッドの太線（`gridMajor`）より濃くして区別する。軸線はグリッド線と重なって描かれるため、色を変えるときは見分けやすさを確かめ直す。
 * 背景の色はこの組が唯一の定義箇所で、CSSには置かない（`index.html`の`#editor-canvas`・`#character-canvas`に背景色を付けない）。
 * ホバーの強調・ハンドル・外枠とそのハンドル・グラデーションのハンドルと引き直しの線・範囲選択の矩形の色はこの組に含めず、白黒どちらの組でも同じ固定色で描く。
 * 下絵の枠の色はこの組にも固定色にも含めず、`render`の引数`underlayFrameColor`で受け取る（正本は`index.html`の配色の定義の`--color-underlay-frame`。`VectorEditorSetup`が読み、`wiring/VectorViewWiring`が渡す）。
 * ヒゲの線と先の印の色も同じく、`render`の引数`bezierHandleColor`で受け取る（正本は`--color-bezier-handle`）。
 * 頂点のハンドル・吸い付きの表示・下絵の角のハンドルの青は`vertexHandleColor`（正本は`--color-vertex-handle`）、点が入る位置の印の色は`insertionMarkerColor`（正本は`--color-insertion-marker`）で受け取る。
 * 組は白と黒の2つだけで、それ以外の背景色やダークモードは持たない。
 * @type {Readonly<{light: Readonly<ColorScheme>, dark: Readonly<ColorScheme>}>}
 */
const COLOR_SCHEMES = Object.freeze({
    light: Object.freeze({
        background: '#ffffff',
        gridMinor: 'rgba(0, 0, 0, 0.06)',
        gridMajor: 'rgba(0, 0, 0, 0.14)',
        originAxis: 'rgba(0, 0, 0, 0.32)',
        originMark: 'rgba(0, 0, 0, 0.6)',
        outline: '#000000'
    }),
    dark: Object.freeze({
        background: '#000000',
        gridMinor: 'rgba(255, 255, 255, 0.10)',
        gridMajor: 'rgba(255, 255, 255, 0.22)',
        originAxis: 'rgba(255, 255, 255, 0.45)',
        originMark: 'rgba(255, 255, 255, 0.75)',
        outline: '#ffffff'
    })
});

/**
 * 配色の組の1組分。
 * @typedef {Object} ColorScheme
 * @property {string} background - 背景の塗りの色
 * @property {string} gridMinor - グリッドの細線の色
 * @property {string} gridMajor - グリッドの太線（細線間隔の10倍ごと）の色
 * @property {string} originAxis - 軸線（`x = 0`・`y = 0`の直線）の色
 * @property {string} originMark - 原点マーク（(0, 0)の十字と円）の色
 * @property {string} outline - アウトライン表示の線の色
 */

/**
 * 原点マークの十字の全長（スクリーン座標のCSSピクセル）。描画時に`÷ view.scale`して画面上一定にする。
 * @type {number}
 */
const ORIGIN_MARK_SIZE = 12;

/**
 * 原点マークの円の半径（スクリーン座標のCSSピクセル）。描画時に`÷ view.scale`して画面上一定にする。
 * @type {number}
 */
const ORIGIN_MARK_RADIUS = 3;

/**
 * 選択矩形（範囲選択中の表示）の線の色。
 * @type {string}
 */
const SELECTION_RECT_STROKE_COLOR = '#4a90e2';

/**
 * 選択矩形の塗りの色（薄い半透明）。
 * @type {string}
 */
const SELECTION_RECT_FILL_COLOR = 'rgba(74, 144, 226, 0.08)';

/**
 * 選択矩形の線幅（スクリーン座標のCSSピクセル）。描画時に`÷ view.scale`して画面上一定にする。
 * @type {number}
 */
const SELECTION_RECT_LINE_WIDTH = 1;

/**
 * 選択矩形の破線パターン（スクリーン座標のCSSピクセル）。描画時に各値を`÷ view.scale`して画面上一定にする。
 * @type {ReadonlyArray<number>}
 */
const SELECTION_RECT_DASH = Object.freeze([4, 3]);

/**
 * 吸い付きの表示（正方形）の一辺（スクリーン座標のCSSピクセル）。描画時に`÷ view.scale`して画面上一定にする。
 * @type {number}
 */
const SNAP_INDICATOR_SIZE = 8;

/**
 * 吸い付くだけ（ほかの図形の頂点への吸い付き。結合しない）の表示の中の色。白にする。
 * 枠は結合する吸い付きと同じ色（`render`の引数`vertexHandleColor`）で太く（`SNAP_INDICATOR_VERTEX_LINE_WIDTH`）描くので、中に白い点が残る形になり、選ばれていない頂点のハンドル（白の四角・細い枠）と見分けられる。
 * 結合する吸い付きの塗りと枠の色は定数に持たず、`vertexHandleColor`で受け取る。
 * @type {string}
 */
const SNAP_INDICATOR_VERTEX_FILL_COLOR = '#ffffff';

/**
 * 結合する吸い付きの表示の枠の太さ（スクリーン座標のCSSピクセル）。描画時に`÷ view.scale`して画面上一定にする。
 * @type {number}
 */
const SNAP_INDICATOR_LINE_WIDTH = 1.5;

/**
 * 吸い付くだけの表示の枠の太さ（スクリーン座標のCSSピクセル）。描画時に`÷ view.scale`して画面上一定にする。
 * 目安の値で、テストプレイで見え方を見て変えてよい（変えるのはこの定数だけ）。
 * 枠は正方形の辺の上に描くので、外側は一辺より太さの半分ずつ外へ出て、中の白は一辺から太さを引いた大きさになる。
 * @type {number}
 */
const SNAP_INDICATOR_VERTEX_LINE_WIDTH = 3;

/** 頂点のハンドルの大きさ（画面上のpx。一辺）。 */
const VERTEX_HANDLE_SIZE = 8;

/** 頂点のハンドルの枠の線幅（画面上のpx）。 */
const VERTEX_HANDLE_LINE_WIDTH = 1.5;

/** 選ばれていない頂点のハンドルの塗りの色。 */
const VERTEX_HANDLE_FILL_COLOR = '#ffffff';

/**
 * 点が入る位置の印（区間と直角の短い線）の長さ（画面上のpx）。描画時に`÷ view.scale`して画面上一定にする。色は`render`の引数`insertionMarkerColor`。
 * 目安の値で、テストプレイで見え方を見て変えてよい。
 * @type {number}
 */
const INSERTION_MARKER_LENGTH = 12;

/**
 * 点が入る位置の印の線の太さ（画面上のpx）。描画時に`÷ view.scale`して画面上一定にする。
 * @type {number}
 */
const INSERTION_MARKER_LINE_WIDTH = 1;

/** ヒゲの線（点→先）の太さ（画面上のpx）。描画時に`÷ view.scale`して画面上一定にする。色は`render`の引数`bezierHandleColor`。 */
const BEZIER_HANDLE_LINE_WIDTH = 1;

/** フリーハンドで引いている間の跡の線の太さ（画面上のpx）。描画時に`÷ view.scale`して画面上一定にする。色は`render`の引数`bezierHandleColor`（ヒゲと同じ）。 */
const FREEHAND_TRACE_LINE_WIDTH = 1;

/** ヒゲの先の印（塗りつぶしの円）の直径（画面上のpx）。頂点のハンドル（8pxの四角）より小さくし、形で点と区別する。 */
const BEZIER_HANDLE_TIP_SIZE = 7;

/** 外枠（選択全体の外枠）の線幅（画面上のpx）。 */
const SCALE_FRAME_LINE_WIDTH = 1;

/** 外枠（選択全体の外枠）の線の色。 */
const SCALE_FRAME_STROKE_COLOR = '#4a90e2';

/**
 * 下絵の枠の線幅（画面上のpx）。描画時に`÷ view.scale`して画面上一定にする。色は定数に持たず`render`の引数`underlayFrameColor`で受け取る。
 * @type {number}
 */
const UNDERLAY_FRAME_LINE_WIDTH = 1;

/**
 * グラデーションのハンドルの大きさ（画面上のpx。始点の丸の直径・終点の四角の一辺）。描画時に`÷ view.scale`して画面上一定にする。
 * @type {number}
 */
const GRADIENT_HANDLE_SIZE = 9;

/**
 * グラデーションのハンドルの枠の線幅（画面上のpx）。
 * @type {number}
 */
const GRADIENT_HANDLE_LINE_WIDTH = 1.5;

/**
 * グラデーションの線・輪郭の線幅（画面上のpx）。
 * @type {number}
 */
const GRADIENT_GUIDE_LINE_WIDTH = 1;

/**
 * グラデーションの線・輪郭・引き直しの線の下地の線幅（画面上のpx。図形の色に埋もれないよう白で太く敷く）。
 * @type {number}
 */
const GRADIENT_GUIDE_UNDERLAY_WIDTH = 3;

/**
 * グラデーションの線・輪郭・ハンドルの枠・始点の塗りの色（配色の組に含めず、白黒どちらの背景でも同じ）。
 * @type {string}
 */
const GRADIENT_GUIDE_COLOR = '#4a90e2';

/**
 * グラデーションの線・輪郭・引き直しの線の下地の色、終点の四角の塗りの色。
 * @type {string}
 */
const GRADIENT_GUIDE_UNDERLAY_COLOR = '#ffffff';

/**
 * 引き直しの線の破線パターン（画面上のpx）。描画時に各値を`÷ view.scale`して画面上一定にする。
 * @type {ReadonlyArray<number>}
 */
const GRADIENT_DRAW_LINE_DASH = Object.freeze([4, 3]);

/**
 * グラデーションの輪郭（終わりの色の楕円）を折れ線で描くときの分割数。
 * @type {number}
 */
const GRADIENT_ELLIPSE_SEGMENTS = 64;

/**
 * Canvasへの描画を行うクラス。render()の引数（図形の配列・表示状態・ビュー変換値・アウトライン/背景/グリッドの表示指定）のみから毎回描画し、
 * 図形データ・選択状態などのアプリケーション状態は保持しない（保持するのはCanvas要素・2Dコンテキスト・dprのみ）。
 */
export class CanvasManager {
    /**
     * `resize()`で算出したデバイスピクセル比（dpr）。
     * 描画バッファの設定値（`canvas.width`と同種の情報）であり、図形データ・選択集合・
     * ビュー変換状態は含まない。`render()`がビュー変換と合成して描画変換を設定する際に用いる。
     * @type {number}
     */
    #pixelRatio = 1;

    /**
     * @param {HTMLCanvasElement} canvas
     */
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');

        this.resize();
    }

    /**
     * 高DPIディスプレイ対応のため、dprの算出とキャンバスの内部バッファサイズの同期のみを行う。
     * 描画変換（dpr × ビュー変換）の適用は`render()`が毎フレーム行う。
     * 表示サイズはCSSに任せて固定せず、呼ばれた時点の`clientWidth/Height`へ内部バッファを同期する。
     * コンストラクタからの初期化と、ウィンドウリサイズ時の再同期（呼び出し元はベクターエディタの側が`wiring/VectorViewWiring`、キャラクターエディタの側が`CharacterViewWiring`）の
     * 両方から呼ばれる公開メソッドである。
     * shapes/Modelへの参照は持たず、render()の呼び出しも行わない（純粋なレンダラーの責務維持）。
     */
    resize() {
        const dpr = window.devicePixelRatio || 1;

        // 変換を恒等へ戻す（変換の設定自体はrender()が毎フレーム明示的に行う）
        this.ctx.setTransform(1, 0, 0, 1, 0, 0);

        // 現在のレイアウト上の表示サイズ（スクリーン座標のCSSピクセル）を取得
        const cssWidth = this.canvas.clientWidth;
        const cssHeight = this.canvas.clientHeight;

        // 内部バッファのサイズをdpr倍にして鮮明化する
        this.canvas.width = cssWidth * dpr;
        this.canvas.height = cssHeight * dpr;

        this.#pixelRatio = dpr;
    }

    /**
     * 背景を配色の組の背景色で塗り、背景グリッド・原点表示と指定された図形リストを全て描画する。
     * 状態の判定は一切行わず、渡された引数（hoveredId / draftShape / selectionRect / view / focusShapeIds /
     * outline / darkBackground / showGrid）をそのまま描画に反映するだけの純粋なレンダラーとして振る舞う。
     * 描画変換は毎フレーム`setTransform`で「dpr × ビュー変換」を明示設定する（累積させない）。
     * 図形・選択矩形はワールド座標で描画される。
     * outline・darkBackground・showGridの省略時は、白の背景・グリッドあり・通常描画になる。
     * 図形の色は配色の組で変えない（黒い線の図形は黒の背景では見えない。仕様）。ハンドル・ホバーの強調・範囲選択の矩形・吸い付きの表示・点が入る位置の印の色も配色の組で変えない。
     * 軸線・原点マークは、グリッドを隠していても描く（原点はスプライトの基準点のため）。
     * 描画の既知の制約：線なしの塗りどうしが辺を共有すると、座標をぴったり合わせてもアンチエイリアスで境目にごく薄い線が見える
     * （ズームしても幅は画面上1px程度。座標がずれていた場合のすき間はズームするほど広がる）。
     * 描画順：背景の塗り → 下絵（`underlay`があれば。不透明度を掛けて画像を描く。アウトライン表示・背景の黒でもそのまま描く）→ 背景グリッド（showGridが偽なら省略） → 軸線・原点マーク
     * → (0)呼び出し側が渡す描く物（`drawContent`があれば。`save`→`drawContent(ctx)`→`restore`。軸線・原点マークの後・描く単位の前）
     * → (1)描く単位ごとの描画（`buildDrawUnits(shapes, compoundPaths, groupLayers, clipLayers)`のいちばん外の単位ごと）。
     *   `focusShapeIds`が`null`でなければ、`splitDimRuns`が薄くするとした続けて並ぶ単位を`drawWithOpacity`で`DIM_UNSELECTED_OPACITY`%をかけてまとめて描き
     *   （範囲は見えている範囲。アウトライン表示でも同じ）、その後にその単位のホバーの強調を描く。薄くしない単位は今のまま。描画順（重なり順）は変わらない。
     *   outlineが偽なら`drawUnit`で単位1つを描き（図形1つ・複合パス1つ・不透明度が100%未満のフォルダの入れ子・切り抜きのフォルダの`clip`の単位。描き方は`DrawUnitRenderer`）、
     *   その後に`unit.shapes`のうちホバー中の図形の drawHover を呼ぶ（`group`の単位では中の図形のホバーの強調をまとめて重ねた後に描くので、薄くならない。
     *   `clip`の単位でも`drawUnit`の`restore`の後に描くので、ホバーの強調は切り抜かれない）。
     *   一番下が形を持たない（隠した）切り抜きの上の図形は描く単位から外れる（どの単位の`shapes`にも入らない）ので、アウトライン表示・一覧の行からのホバーの強調にも出ない
     *   （隠した図形と同じく出さない。`unit.shapes`をなぞって`drawOutline`・`drawHover`を呼ぶ今の流れのままでそうなるので、外れた図形を別に描き足さない）。
     *   outlineが真なら不透明度をかけず、`unit.shapes`の図形ごとに drawOutline（＋ホバー中図形の drawHover）。
     *   複合パス・フォルダが無ければ図形ごとの描画だけが並ぶ）
     * → 下絵の枠と角のハンドル（`underlay.frame`が真で`underlayFrameColor`が空でないとき。描く単位の後・頂点のハンドルの前。角のハンドルの枠は`vertexHandleColor`で、空ならハンドルだけ描かない）
     * → (1-2)点が入る位置の印（insertionMarker。下絵の枠の後・ヒゲの線の前。線の色は`insertionMarkerColor`で、空なら描かない。省略・nullなら描かない）
     * → (1-3)ヒゲの線（bezierHandles。点→先。頂点のハンドルの前。`bezierHandleColor`が空なら描かない）
     * → (2)頂点のハンドル（vertexHandles。全図形の描画後・作成中の図形の前。枠と選んだ点の塗りは`vertexHandleColor`で、空なら描かない）
     *   → (2-1)ヒゲの先の印（bezierHandles。頂点のハンドルの後。先が点に重なっても見えるように後に描く。`bezierHandleColor`が空なら描かない）
     *   → (2-2)外枠とそのハンドル（scaleFrame。頂点のハンドルの後・作成中の図形の前。省略・nullなら描かない）
     *   → (2-3)グラデーションのハンドル（gradientHandles。外枠の後。省略・nullなら描かない）
     *   → (2-4)引き直しの線（gradientDrawLine。グラデーションのハンドルの後・作成中の図形の前。省略・nullなら描かない）
     *   → (2-5)フリーハンドの跡（freehandTrace。引き直しの線の後・作成中の図形の前。1pxの実線。`bezierHandleColor`が空なら描かない。省略・nullなら描かない）
     * → (3)作成中の図形 → (3-1)線を引いている途中の点（draftVertexHandles。作成中の図形の後・吸い付きの表示の前。色は`vertexHandleColor`）→ (3-2)吸い付きの表示（枠と結合する吸い付きの塗りは`vertexHandleColor`で、空なら描かない）→ (4)選択矩形。
     * 状態・図形種別・グラデーションの値の決まりを判定せず、渡された位置を描くだけ。
     * 頂点のハンドルを全図形の描画後にまとめて描くのは、複数選択時に前面の図形が背面図形のハンドルを覆い隠さないためである。
     * @param {Array<Object>} shapes - draw(ctx) / drawOutline(ctx, viewScale, color) / drawHover(ctx, viewScale) メソッドを持つ図形オブジェクトの配列
     * @param {Object} [state] - 描画状態
     * @param {function(CanvasRenderingContext2D): void} [state.drawContent] - 呼び出し側が描く物（何を描くかは知らない）。
     *     軸線・原点マークの後・描く単位の前に、`save`と`restore`で挟んで呼ぶ。呼ぶときの描画変換は「dpr × ビュー変換」（ワールド座標）。省略時は何もしない
     * @param {Array<Object>} [state.compoundPaths] - 効いている複合パス（`CompoundPathRules`の`CompoundPath`の配列）。中の図形は`shapes`の中のインスタンスで引く。省略時は空（複合パスの単位は作らない）
     * @param {string|null} [state.hoveredId] - ホバー中の図形id（単一）。一致する図形の drawHover(ctx, viewScale) を追加で呼び出す
     * @param {Array<{shapeId: string, handles: Array<{x: number, y: number, selected: boolean}>}>} [state.vertexHandles] -
     *     描く頂点のハンドル（ワールド座標の位置と、選ばれているか）。全図形の描画後・作成中の図形の前に描く。省略時は空配列
     * @param {Array<{shapeId?: string, name?: string, anchor: {x: number, y: number}, tip: {x: number, y: number}}>} [state.bezierHandles] -
     *     描くヒゲ（ワールド座標。`collectBezierHandles`の結果と、ペンで押したまま引いている間のヒゲ（`shapeId`・`name`なし）を続けたもの。`anchor`・`tip`だけを読み、同じ色・描き方で描く）。線は頂点のハンドルの前、先の印は後に描く。省略時は空配列
     * @param {string} [state.bezierHandleColor] - ヒゲの線と先の印、およびフリーハンドの跡の線の色（CSSの色の文字列）。呼び出し側が配色の定義から読んで渡す。省略時・空文字はヒゲも跡も描かない
     * @param {string} [state.vertexHandleColor] - 頂点のハンドルの枠と選んだ点の塗り・吸い付きの表示の青・下絵の角のハンドルの枠の色（CSSの色の文字列。正本は`--color-vertex-handle`）。呼び出し側が配色の定義から読んで渡す。省略時・空文字は頂点のハンドルと吸い付きの表示を描かず、下絵の角のハンドルも描かない
     * @param {{point: {x: number, y: number}, tangent: {x: number, y: number}}|null} [state.insertionMarker] -
     *     点が入る位置の印（ワールド座標の位置と、その位置の区間の接線の向き（長さ1）。印は接線に直角の短い線）。下絵の枠の後・ヒゲの線の前に描く。省略時・nullは描かない
     * @param {string} [state.insertionMarkerColor] - 点が入る位置の印の線の色（CSSの色の文字列。正本は`--color-insertion-marker`）。呼び出し側が配色の定義から読んで渡す。省略時・空文字は印を描かない
     * @param {Array<{x: number, y: number}>|null} [state.freehandTrace] -
     *     フリーハンドで引いている間のマウスの跡（ワールド座標の点の並び。図形ではない）。引き直しの線の後・作成中の図形の前に1pxの実線で描く。省略時・nullは描かない
     * @param {{bounds: {minX: number, minY: number, maxX: number, maxY: number}, handles: Array<{name: string, x: number, y: number}>, corners?: Array<{x: number, y: number}>}|null} [state.scaleFrame] -
     *     描く外枠（`corners`（nw・ne・se・swの4点）があればその傾いた四角形、無ければ`bounds`の矩形）とそのハンドル
     *     （ワールド座標の位置。`handles`の並びの順に描くため後ろほど前面。四角は傾けない）。
     *     頂点のハンドルの後・作成中の図形の前に描く。省略時・nullは描かない
     * @param {{start: {x: number, y: number}, end: {x: number, y: number}, line?: boolean, ellipse?: {center: {x: number, y: number}, axisU: {x: number, y: number}, axisV: {x: number, y: number}}}|null} [state.gradientHandles] -
     *     描くグラデーションのハンドル（ワールド座標。`startMovesAll`など描かない値は読まない）。始点＝青の丸、終点＝白の四角。
     *     `line`が真なら始点→終点の線、`ellipse`があれば`center + cosθ·axisU + sinθ·axisV`の輪郭の閉じた線も描く。外枠の後・作成中の図形の前に描く。省略時・nullは描かない
     * @param {{start: {x: number, y: number}, end: {x: number, y: number}}|null} [state.gradientDrawLine] -
     *     引き直しの途中の線（ワールド座標。破線）。グラデーションのハンドルの後・作成中の図形の前に描く。省略時・nullは描かない
     * @param {Array<Object>} [state.groupLayers] - 不透明度が100%未満で効いているフォルダ（`CompoundPathRules`の`GroupLayer`の配列。`buildDrawUnits`の第3引数）。省略時は空（`group`の単位は作らない）
     * @param {function(Object): ({minX:number, minY:number, maxX:number, maxY:number}|null)} [state.measureGroupBounds] -
     *     `group`の描く単位 → 線を含む外枠（ワールド座標。まとめて薄く描く画面外のキャンバスの範囲に使う）。省略時は常に`null`（落とし方で描く）
     * @param {Array<Object>} [state.clipLayers] - 効いている切り抜き（`CompoundPathRules`の`ClipLayer`の配列。`buildDrawUnits`の第4引数）。省略時は空（`clip`の単位は作らない）。
     *     値は引数で受け取り、モデルを持たない。ホバーの強調・アウトライン表示・ハンドル・外枠・作成中の図形は切り抜かない
     * @param {Map<Object, number>} [state.shapeOpacities] - 図形 → 効く不透明度（0〜99の整数。100%の図形は入らない）。省略時は空（すべて100%）。
     *     図形1つの描く単位（`group`の中の図形を含む。アウトライン表示でないとき）だけに`drawWithOpacity`でかける。複合パス・ホバーの強調・ハンドル・外枠・作成中の図形・アウトライン表示はかけない。値は引数で受け取り、モデルを持たない
     * @param {function(Object): ({minX:number, minY:number, maxX:number, maxY:number}|null)} [state.measureShapeBounds] -
     *     図形 → 線を含む外枠（ワールド座標。まとめて薄く描く画面外のキャンバスの範囲に使う）。省略時は常に`null`（落とし方で描く）
     * @param {Array<{shapeId: (string|null), handles: Array<{x: number, y: number, selected: boolean}>}>} [state.draftVertexHandles] -
     *     線を引いている途中の点（ワールド座標の位置。形は`vertexHandles`と同じで、`shapeId`は読まない（`null`でもよい）。`selected`を読み、選ばれていない頂点のハンドルと同じ見た目で描く）。
     *     作成中の図形の後・吸い付きの表示の前に描く（作成途中の線の線が四角に重ならず、描き足す元の線の端点の四角が作成途中の線の下に隠れないため）。省略時は空配列
     * @param {Object|null} [state.draftShape] - 作成中の未確定図形。draw(ctx) メソッドを持つ場合、全図形・ハンドルの後に重ねて描画する
     * @param {{x1: number, y1: number, x2: number, y2: number}|null} [state.selectionRect] - 範囲選択中の選択矩形。
     *     ワールド座標の対角2点（正規化不要。幅・高さが負でもよい）。非nullの場合、最前面に描画する
     * @param {{scale: number, offsetX: number, offsetY: number}} [state.view] - ビュー変換値
     *     （`スクリーン = ワールド × scale ＋ offset`。offsetX/offsetYはスクリーン座標のCSSピクセル）。
     *     省略時は倍率1.0・オフセット(0,0)
     * @param {{x: number, y: number}|null} [state.snapPoint] - 吸い付きの表示の点（ワールド座標）。
     *     非nullの場合、作成中の図形の後・選択矩形の前に、画面上一定の大きさの正方形で描画する
     * @param {boolean} [state.snapPointVertex] - 真なら吸い付くだけ（青の太い枠で中に白い点が残る正方形）、偽なら結合する吸い付き（青で塗った正方形・同じ青の枠）の表示。省略時は偽
     * @param {boolean} [state.outline] - 真ならアウトライン表示（図形・作成中の図形を drawOutline で描く）。省略時は偽（通常描画）
     * @param {boolean} [state.darkBackground] - 真なら黒の背景用の配色の組、偽なら白の背景用の配色の組を使う。省略時は偽
     * @param {boolean} [state.showGrid] - 偽なら背景グリッド（細線・太線）のみ描かない（軸線・原点マークは常に描く）。省略時は真
     * @param {{image: CanvasImageSource, x: number, y: number, width: number, height: number, opacity: number, frame: boolean, handles?: Array<{name: string, x: number, y: number}>}|null} [state.underlay] -
     *     描く下絵（ワールド座標の左上・描く幅と高さ・不透明度の%（0〜100）・枠を描くか・角のハンドルの位置）。値は引数で受け取り、下絵の状態を持たない。省略時・nullは描かない
     * @param {string} [state.underlayFrameColor] - 下絵の枠の線の色（CSSの色の文字列）。呼び出し側が配色の定義から読んで渡す。省略時・空文字は枠を描かない
     * @param {Set<string>|null} [state.focusShapeIds] - さわっている図形（選んでいる図形・描いている図形）のidの集合。`null`（省略時）なら薄くしない。
     *     作るのは`DimUnselectedRules.resolveFocusShapeIds`で、値は引数で受け取りモデル・表示の状態を持たない。
     *     背景・下絵・グリッド・原点・点が入る位置の印・ヒゲ・頂点のハンドル・外枠・グラデーションのハンドル・フリーハンドの跡・作成中の図形・線を引いている途中の点・吸い付きの表示・選択矩形・ホバーの強調は薄くしない
     */
    render(shapes, { hoveredId = null, draftShape = null, selectionRect = null, view = DEFAULT_VIEW, snapPoint = null, snapPointVertex = false, outline = false, darkBackground = false, showGrid = true, vertexHandles = [], draftVertexHandles = [], scaleFrame = null, compoundPaths = [], gradientHandles = null, gradientDrawLine = null, shapeOpacities = new Map(), measureShapeBounds = () => null, groupLayers = [], measureGroupBounds = () => null, clipLayers = [], underlay = null, underlayFrameColor = '', bezierHandles = [], bezierHandleColor = '', vertexHandleColor = '', insertionMarker = null, insertionMarkerColor = '', focusShapeIds = null, freehandTrace = null, drawContent = null } = {}) {
        const dpr = this.#pixelRatio;
        const scheme = darkBackground ? COLOR_SCHEMES.dark : COLOR_SCHEMES.light;

        // 1. 変換の影響を受けずに内部バッファ全体を背景色で塗る（fillStyleを後続へ残さない）
        this.ctx.save();
        this.ctx.setTransform(1, 0, 0, 1, 0, 0);
        this.ctx.fillStyle = scheme.background;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        this.ctx.restore();

        // 2. dprとビュー変換を合成した描画変換を明示設定する（以降の描画はワールド座標）
        this.ctx.setTransform(
            dpr * view.scale, 0,
            0, dpr * view.scale,
            dpr * view.offsetX, dpr * view.offsetY
        );

        // 2-2. 下絵（背景の塗りの上・グリッドの下。渡されたときだけ）
        if (underlay) {
            this.#drawUnderlayImage(underlay);
        }

        // 3. 背景グリッド（図形の背面）
        if (showGrid) {
            this.#drawGrid(view, scheme);
        }

        // 3-2. 軸線・原点マーク（グリッドの前面・図形の背面。グリッドを隠していても描く）
        this.#drawOrigin(view, scheme);

        // 3-3. 呼び出し側が渡す描く物（軸線・原点マークの後・描く単位の前。何を描くかは知らない）
        if (typeof drawContent === 'function') {
            this.ctx.save();
            drawContent(this.ctx);
            this.ctx.restore();
        }

        // 4. 描く単位ごとに、`splitDimRuns`が分けた続けて並ぶ単位の並びごとに描画する（図形1つ＝各Shapeの通常描画（アウトライン表示ならアウトライン描画）、複合パス＝1つのパス、不透明度が100%未満のフォルダの入れ子＝`group`の単位、切り抜きのフォルダの入れ子＝`clip`の単位）。
        //    薄くしない並び（`focusShapeIds`が`null`のときはすべて）は今のまま、薄くする並びは`#drawDimmedRun`でまとめて薄く描く。
        //    ホバー中の強調描画をポリモーフィックに呼び出す
        for (const run of splitDimRuns(buildDrawUnits(shapes, compoundPaths, groupLayers, clipLayers), focusShapeIds)) {
            if (run.dimmed) {
                this.#drawDimmedRun(run, { view, scheme, outline, hoveredId, shapeOpacities, measureShapeBounds, measureGroupBounds });
                continue;
            }
            for (const unit of run.units) {
                if (outline) {
                    for (const shape of unit.shapes) {
                        shape.drawOutline(this.ctx, view.scale, scheme.outline);
                        if (shape.id === hoveredId) {
                            shape.drawHover(this.ctx, view.scale);
                        }
                    }
                } else {
                    drawUnit(this.ctx, unit, { shapeOpacities, measureShapeBounds, measureGroupBounds });
                    for (const shape of unit.shapes) {
                        if (shape.id === hoveredId) {
                            shape.drawHover(this.ctx, view.scale);
                        }
                    }
                }
            }
        }

        // 4-2. 下絵の枠（描く単位の後・頂点のハンドルの前。枠を描く指定で、色が空でない文字列のときだけ）
        if (underlay && underlay.frame && typeof underlayFrameColor === 'string' && underlayFrameColor !== '') {
            this.#drawUnderlayFrame(underlay, view.scale, underlayFrameColor, vertexHandleColor);
        }

        // 4-2-1. 点が入る位置の印（下絵の枠の後・ヒゲの線の前。渡されたときだけ。色が空なら描かない）
        if (insertionMarker) {
            this.#drawInsertionMarker(insertionMarker, view.scale, insertionMarkerColor);
        }

        // 4-3. ヒゲの線（頂点のハンドルの前。色が空なら描かない）
        this.#drawBezierHandleLines(bezierHandles, view.scale, bezierHandleColor);

        // 5. 頂点のハンドルを、全図形の描画後・作成中の図形の前に描画する
        this.#drawVertexHandles(vertexHandles, view.scale, vertexHandleColor);

        // 5-1. ヒゲの先の印（頂点のハンドルの後。先が点に重なっても見える。色が空なら描かない）
        this.#drawBezierHandleTips(bezierHandles, view.scale, bezierHandleColor);

        // 5-2. 外枠とそのハンドルを、頂点のハンドルの後・作成中の図形の前に描画する（渡されたときだけ）
        if (scaleFrame) {
            this.#drawScaleFrame(scaleFrame, view.scale);
        }

        // 5-3. グラデーションのハンドルを、外枠の後・作成中の図形の前に描画する（渡されたときだけ）
        if (gradientHandles) {
            this.#drawGradientHandles(gradientHandles, view.scale);
        }

        // 5-4. 引き直しの線を、グラデーションのハンドルの後・作成中の図形の前に描画する（渡されたときだけ）
        if (gradientDrawLine) {
            this.#drawGradientDrawLine(gradientDrawLine, view.scale);
        }

        // 5-5. フリーハンドの跡を、引き直しの線の後・作成中の図形の前に描画する（渡されたときだけ。色が空なら描かない）
        if (freehandTrace) {
            this.#drawFreehandTrace(freehandTrace, view.scale, bezierHandleColor);
        }

        // 6. 作成中のドラフト図形があれば、図形・ハンドルの上に重ねて描画する
        if (draftShape) {
            if (outline) {
                draftShape.drawOutline(this.ctx, view.scale, scheme.outline);
            } else {
                draftShape.draw(this.ctx);
            }
        }

        // 6-1. 線を引いている途中の点を、作成中の図形の後・吸い付きの表示の前に描画する
        this.#drawVertexHandles(draftVertexHandles, view.scale, vertexHandleColor);

        // 6-2. 吸い付きの表示があれば、作成中の図形の上・選択矩形の下に描画する
        if (snapPoint) {
            this.#drawSnapIndicator(snapPoint, view.scale, snapPointVertex, vertexHandleColor);
        }

        // 7. 範囲選択中の選択矩形があれば、最前面に描画する
        if (selectionRect) {
            this.#drawSelectionRect(selectionRect, view.scale);
        }
    }

    /**
     * 下絵の画像を、不透明度を掛けてワールド座標の矩形へ描画する。
     * 呼び出し時点でワールド座標の描画変換が設定済みであることを前提とする。
     * - 補間は既定のまま（`imageSmoothingEnabled`には触れない）。
     * - スタイル（`globalAlpha`）は`save()`/`restore()`で後続の描画へ残さない。
     * - 状態は判定せず、渡された値を描くだけ（`OpacityLayerRenderer`は使わない）。
     * @param {{image: CanvasImageSource, x: number, y: number, width: number, height: number, opacity: number}} underlay - 描く下絵（opacityは0〜100の%）
     */
    #drawUnderlayImage(underlay) {
        this.ctx.save();
        this.ctx.globalAlpha = underlay.opacity / 100;
        this.ctx.drawImage(underlay.image, underlay.x, underlay.y, underlay.width, underlay.height);
        this.ctx.restore();
    }

    /**
     * 下絵の外周の枠（画面上1pxの実線）と、角のハンドル（白い四角・頂点のハンドルと同じ色の枠。位置は渡された`handles`をそのまま使い、判定しない）を描画する。
     * 呼び出し時点でワールド座標の描画変換が設定済みであることを前提とする。
     * - 線幅は`÷ viewScale`し、画面上で一定にする。倍率が正の有限値でなければ描かない。
     * - 色は呼び出し側から渡された値を使い、このクラスは色を持たない。角のハンドルの色が空文字（文字列でない）ならハンドルだけ描かない。
     * - スタイルは`save()`/`restore()`で後続の描画へ残さない。
     * @param {{x: number, y: number, width: number, height: number, handles?: Array<{name: string, x: number, y: number}>}} underlay - 描く下絵（ワールド座標の左上・幅・高さ・角のハンドルの位置）
     * @param {number} viewScale - ビュー変換の倍率（ワールド長 → スクリーン長の係数）
     * @param {string} strokeColor - 枠の線の色（CSSの色の文字列）
     * @param {string} handleColor - 角のハンドルの枠の色（CSSの色の文字列。`render`の引数`vertexHandleColor`）
     */
    #drawUnderlayFrame(underlay, viewScale, strokeColor, handleColor) {
        if (!(viewScale > 0) || !Number.isFinite(viewScale)) {
            return;
        }
        this.ctx.save();
        this.ctx.strokeStyle = strokeColor;
        this.ctx.lineWidth = UNDERLAY_FRAME_LINE_WIDTH / viewScale;
        this.ctx.setLineDash([]);
        this.ctx.strokeRect(underlay.x, underlay.y, underlay.width, underlay.height);
        if (Array.isArray(underlay.handles) && typeof handleColor === 'string' && handleColor !== '') {
            const size = VERTEX_HANDLE_SIZE / viewScale;
            this.ctx.lineWidth = VERTEX_HANDLE_LINE_WIDTH / viewScale;
            this.ctx.strokeStyle = handleColor;
            this.ctx.fillStyle = VERTEX_HANDLE_FILL_COLOR;
            for (const handle of underlay.handles) {
                this.ctx.beginPath();
                this.ctx.rect(handle.x - size / 2, handle.y - size / 2, size, size);
                this.ctx.fill();
                this.ctx.stroke();
            }
        }
        this.ctx.restore();
    }

    /**
     * ヒゲの線（点→先）を描画する。呼び出し時点でワールド座標の描画変換が設定済みであることを前提とする。
     * 線の太さは`÷ scale`して画面上で一定にする。倍率が正の有限値でない・色が空文字（文字列でない）・ヒゲが無いときは描かない。スタイルは`save()`/`restore()`で残さない。
     * @param {Array<{anchor: {x: number, y: number}, tip: {x: number, y: number}}>} bezierHandles - 描くヒゲ
     * @param {number} scale - ビュー変換の倍率
     * @param {string} color - 線の色（CSSの色の文字列）
     */
    #drawBezierHandleLines(bezierHandles, scale, color) {
        if (!(scale > 0) || !Number.isFinite(scale) || typeof color !== 'string' || color === '' || bezierHandles.length === 0) {
            return;
        }
        this.ctx.save();
        this.ctx.lineWidth = BEZIER_HANDLE_LINE_WIDTH / scale;
        this.ctx.strokeStyle = color;
        for (const handle of bezierHandles) {
            this.ctx.beginPath();
            this.ctx.moveTo(handle.anchor.x, handle.anchor.y);
            this.ctx.lineTo(handle.tip.x, handle.tip.y);
            this.ctx.stroke();
        }
        this.ctx.restore();
    }

    /**
     * ヒゲの先の印（画面上一定の直径の塗りつぶしの円）を描画する。呼び出し時点でワールド座標の描画変換が設定済みであることを前提とする。
     * 直径は`÷ scale`して画面上で一定にする。倍率が正の有限値でない・色が空文字（文字列でない）・ヒゲが無いときは描かない。スタイルは`save()`/`restore()`で残さない。
     * @param {Array<{anchor: {x: number, y: number}, tip: {x: number, y: number}}>} bezierHandles - 描くヒゲ
     * @param {number} scale - ビュー変換の倍率
     * @param {string} color - 塗りの色（CSSの色の文字列）
     */
    #drawBezierHandleTips(bezierHandles, scale, color) {
        if (!(scale > 0) || !Number.isFinite(scale) || typeof color !== 'string' || color === '' || bezierHandles.length === 0) {
            return;
        }
        const radius = BEZIER_HANDLE_TIP_SIZE / scale / 2;
        this.ctx.save();
        this.ctx.fillStyle = color;
        for (const handle of bezierHandles) {
            this.ctx.beginPath();
            this.ctx.arc(handle.tip.x, handle.tip.y, radius, 0, Math.PI * 2);
            this.ctx.fill();
        }
        this.ctx.restore();
    }

    /**
     * 点が入る位置の印（渡された点を真ん中に、接線の向きに直角な短い線。画面上一定の長さ・太さ）を描画する。
     * 呼び出し時点でワールド座標の描画変換が設定済みであることを前提とする。
     * - 長さ・太さは`INSERTION_MARKER_LENGTH`・`INSERTION_MARKER_LINE_WIDTH`を`÷ scale`して画面上で一定にする。
     * - 倍率が正の有限値でない・色が空文字（文字列でない）・印か接線が無いときは描かない。状態・図形種別は判定しない。
     * - スタイルは`save()`/`restore()`で後続の描画へ残さない。
     * @param {{point: {x: number, y: number}, tangent: {x: number, y: number}}|null} marker - 描く印（ワールド座標の位置と、その位置の区間の接線の向き（長さ1））
     * @param {number} scale - ビュー変換の倍率（ワールド長 → スクリーン長の係数）
     * @param {string} color - 線の色（CSSの色の文字列。`render`の引数`insertionMarkerColor`）
     */
    #drawInsertionMarker(marker, scale, color) {
        if (!(scale > 0) || !Number.isFinite(scale) || typeof color !== 'string' || color === '' || !marker || !marker.point || !marker.tangent) {
            return;
        }
        const half = INSERTION_MARKER_LENGTH / scale / 2;
        const normalX = -marker.tangent.y;
        const normalY = marker.tangent.x;
        this.ctx.save();
        this.ctx.lineWidth = INSERTION_MARKER_LINE_WIDTH / scale;
        this.ctx.strokeStyle = color;
        this.ctx.beginPath();
        this.ctx.moveTo(marker.point.x - normalX * half, marker.point.y - normalY * half);
        this.ctx.lineTo(marker.point.x + normalX * half, marker.point.y + normalY * half);
        this.ctx.stroke();
        this.ctx.restore();
    }

    /**
     * 頂点のハンドル（画面上一定の大きさの白い四角・渡された色の枠。選ばれている頂点は同じ色の塗り）を描画する。
     * 呼び出し時点でワールド座標の描画変換が設定済みであることを前提とする。
     * - 大きさ・線幅は`÷ scale`し、画面上で一定にする。
     * - 倍率が正の有限値でない・色が空文字（文字列でない）のときは描かない。
     * - スタイルは`save()`/`restore()`で後続の描画へ残さない。
     * @param {Array<{shapeId: (string|null), handles: Array<{x: number, y: number, selected: boolean}>}>} vertexHandles - 描くハンドル（`shapeId`は読まない。`null`でもよい）
     * @param {number} scale - ビュー変換の倍率（ワールド長 → スクリーン長の係数）
     * @param {string} color - 枠の色と、選ばれている頂点の塗りの色（CSSの色の文字列。`render`の引数`vertexHandleColor`）
     */
    #drawVertexHandles(vertexHandles, scale, color) {
        if (!(scale > 0) || !Number.isFinite(scale) || typeof color !== 'string' || color === '') {
            return;
        }
        const size = VERTEX_HANDLE_SIZE / scale;

        this.ctx.save();
        this.ctx.lineWidth = VERTEX_HANDLE_LINE_WIDTH / scale;
        this.ctx.strokeStyle = color;
        for (const entry of vertexHandles) {
            for (const handle of entry.handles) {
                this.ctx.fillStyle = handle.selected ? color : VERTEX_HANDLE_FILL_COLOR;
                this.ctx.beginPath();
                this.ctx.rect(handle.x - size / 2, handle.y - size / 2, size, size);
                this.ctx.fill();
                this.ctx.stroke();
            }
        }
        this.ctx.restore();
    }

    /**
     * 外枠（画面上1pxの線）とそのハンドル（選ばれていない頂点のハンドルと同じ見た目）を描画する。
     * 外枠の線は、`corners`（4点）があればその4点を結ぶ閉じた四角形（傾いた外枠）、無ければ`bounds`の矩形（縦横の外枠）。
     * ハンドルの四角は外枠が傾いていても傾けず、位置だけを使う。
     * 呼び出し時点でワールド座標の描画変換が設定済みであることを前提とする。
     * - 線幅・ハンドルの大きさ・枠の線幅は`÷ scale`し、画面上で一定にする。
     * - 外枠の位置は渡された`bounds`・`corners`をそのまま使い、図形の線の太さを足し引きしない（線を含むかどうかは渡す側が決める。`wiring/VectorViewWiring`の`renderCurrentState`は線を含まない外枠を渡す）。
     * - ハンドルは`handles`の並びの順に描く（後ろほど前面）。
     * - 倍率が正の有限値でなければ描かない。
     * - スタイルは`save()`/`restore()`で後続の描画へ残さない。
     * - 状態・図形種別・選択・操作モードは判定せず、渡された位置を描くだけ。
     * @param {{bounds: {minX: number, minY: number, maxX: number, maxY: number}, handles: Array<{name: string, x: number, y: number}>, corners?: Array<{x: number, y: number}>}} frame -
     *     描く外枠とハンドル。`corners`はnw・ne・se・swの順の4点（省略時は`bounds`の縦横の矩形を描く）
     * @param {number} scale - ビュー変換の倍率（ワールド長 → スクリーン長の係数）
     */
    #drawScaleFrame(frame, scale) {
        if (!(scale > 0) || !Number.isFinite(scale)) {
            return;
        }
        const { minX, minY, maxX, maxY } = frame.bounds;
        const size = VERTEX_HANDLE_SIZE / scale;

        this.ctx.save();
        this.ctx.lineWidth = SCALE_FRAME_LINE_WIDTH / scale;
        this.ctx.strokeStyle = SCALE_FRAME_STROKE_COLOR;
        if (Array.isArray(frame.corners) && frame.corners.length === 4) {
            this.ctx.beginPath();
            this.ctx.moveTo(frame.corners[0].x, frame.corners[0].y);
            for (let i = 1; i < 4; i++) {
                this.ctx.lineTo(frame.corners[i].x, frame.corners[i].y);
            }
            this.ctx.closePath();
            this.ctx.stroke();
        } else {
            this.ctx.strokeRect(minX, minY, maxX - minX, maxY - minY);
        }

        this.ctx.lineWidth = VERTEX_HANDLE_LINE_WIDTH / scale;
        this.ctx.strokeStyle = SCALE_FRAME_STROKE_COLOR;
        this.ctx.fillStyle = VERTEX_HANDLE_FILL_COLOR;
        for (const handle of frame.handles) {
            this.ctx.beginPath();
            this.ctx.rect(handle.x - size / 2, handle.y - size / 2, size, size);
            this.ctx.fill();
            this.ctx.stroke();
        }
        this.ctx.restore();
    }

    /**
     * グラデーションのハンドルを描画する。(1)線（`line`が真。始点→終点）・輪郭（`ellipse`。`center + cosθ·axisU + sinθ·axisV`の閉じた折れ線）を
     * 白の下地→青の順に描く、(2)始点＝青で塗った丸（白の枠）、(3)終点＝白で塗った四角（青の枠。傾けない）。終点を後に描く（重なると終点が前面＝当たりの優先と同じ）。
     * 呼び出し時点でワールド座標の描画変換が設定済みであることを前提とする。
     * - 大きさ・線幅は`÷ scale`し、画面上で一定にする。倍率が正の有限値でなければ描かない。
     * - スタイルは`save()`/`restore()`で後続の描画へ残さない。
     * - 状態・図形種別・グラデーションの値の決まりは判定せず、渡された位置を描くだけ。
     * @param {{start: {x: number, y: number}, end: {x: number, y: number}, line?: boolean, ellipse?: {center: {x: number, y: number}, axisU: {x: number, y: number}, axisV: {x: number, y: number}}}} view - 描く位置
     * @param {number} scale - ビュー変換の倍率（ワールド長 → スクリーン長の係数）
     */
    #drawGradientHandles(view, scale) {
        if (!(scale > 0) || !Number.isFinite(scale)) {
            return;
        }
        const ctx = this.ctx;
        ctx.save();
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';

        // (1) 線・輪郭：下地（白）→青の順に2回描く
        const tracePaths = () => {
            ctx.beginPath();
            if (view.line) {
                ctx.moveTo(view.start.x, view.start.y);
                ctx.lineTo(view.end.x, view.end.y);
            }
            if (view.ellipse) {
                const { center, axisU, axisV } = view.ellipse;
                for (let i = 0; i <= GRADIENT_ELLIPSE_SEGMENTS; i++) {
                    const theta = (i / GRADIENT_ELLIPSE_SEGMENTS) * Math.PI * 2;
                    const x = center.x + Math.cos(theta) * axisU.x + Math.sin(theta) * axisV.x;
                    const y = center.y + Math.cos(theta) * axisU.y + Math.sin(theta) * axisV.y;
                    if (i === 0) {
                        ctx.moveTo(x, y);
                    } else {
                        ctx.lineTo(x, y);
                    }
                }
                ctx.closePath();
            }
        };
        if (view.line || view.ellipse) {
            ctx.strokeStyle = GRADIENT_GUIDE_UNDERLAY_COLOR;
            ctx.lineWidth = GRADIENT_GUIDE_UNDERLAY_WIDTH / scale;
            tracePaths();
            ctx.stroke();
            ctx.strokeStyle = GRADIENT_GUIDE_COLOR;
            ctx.lineWidth = GRADIENT_GUIDE_LINE_WIDTH / scale;
            tracePaths();
            ctx.stroke();
        }

        // (2) 始点：青で塗った丸（白の枠）
        const size = GRADIENT_HANDLE_SIZE / scale;
        ctx.lineWidth = GRADIENT_HANDLE_LINE_WIDTH / scale;
        ctx.fillStyle = GRADIENT_GUIDE_COLOR;
        ctx.strokeStyle = GRADIENT_GUIDE_UNDERLAY_COLOR;
        ctx.beginPath();
        ctx.arc(view.start.x, view.start.y, size / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // (3) 終点：白で塗った四角（青の枠。傾けない）
        ctx.fillStyle = GRADIENT_GUIDE_UNDERLAY_COLOR;
        ctx.strokeStyle = GRADIENT_GUIDE_COLOR;
        ctx.beginPath();
        ctx.rect(view.end.x - size / 2, view.end.y - size / 2, size, size);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
    }

    /**
     * 引き直しの途中の線（始点→終点。白の下地の実線の上に青の破線）を描画する。
     * 呼び出し時点でワールド座標の描画変換が設定済みであることを前提とする。
     * - 線幅・破線パターンは`÷ scale`し、画面上で一定にする。倍率が正の有限値でなければ描かない。
     * - スタイル（線幅・破線・色）は`save()`/`restore()`で後続の描画へ残さない。
     * @param {{start: {x: number, y: number}, end: {x: number, y: number}}} line - 線の両端（ワールド座標）
     * @param {number} scale - ビュー変換の倍率（ワールド長 → スクリーン長の係数）
     */
    #drawGradientDrawLine(line, scale) {
        if (!(scale > 0) || !Number.isFinite(scale)) {
            return;
        }
        const ctx = this.ctx;
        ctx.save();
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(line.start.x, line.start.y);
        ctx.lineTo(line.end.x, line.end.y);
        ctx.strokeStyle = GRADIENT_GUIDE_UNDERLAY_COLOR;
        ctx.lineWidth = GRADIENT_GUIDE_UNDERLAY_WIDTH / scale;
        ctx.stroke();
        ctx.strokeStyle = GRADIENT_GUIDE_COLOR;
        ctx.lineWidth = GRADIENT_GUIDE_LINE_WIDTH / scale;
        ctx.setLineDash(GRADIENT_DRAW_LINE_DASH.map((value) => value / scale));
        ctx.stroke();
        ctx.restore();
    }

    /**
     * フリーハンドで引いている間のマウスの跡（点を順に結んだ1pxの実線。図形ではない）を描画する。
     * 呼び出し時点でワールド座標の描画変換が設定済みであることを前提とする。
     * - 線幅は`FREEHAND_TRACE_LINE_WIDTH ÷ scale`で画面上一定にする。破線なし・`lineJoin`/`lineCap`は`'round'`。
     * - 倍率が正の有限値でない・色が空文字（または文字列でない）・点が2つ未満のときは描かない。
     * - スタイルは`save()`/`restore()`で後続の描画へ残さない。
     * @param {Array<{x: number, y: number}>} trace - 跡の点の並び（ワールド座標）
     * @param {number} scale - ビュー変換の倍率（ワールド長 → スクリーン長の係数）
     * @param {string} color - 線の色（CSSの色の文字列。`render`の引数`bezierHandleColor`）
     */
    #drawFreehandTrace(trace, scale, color) {
        if (!(scale > 0) || !Number.isFinite(scale) || typeof color !== 'string' || color === '' || trace.length < 2) {
            return;
        }
        const ctx = this.ctx;
        ctx.save();
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.strokeStyle = color;
        ctx.lineWidth = FREEHAND_TRACE_LINE_WIDTH / scale;
        ctx.beginPath();
        ctx.moveTo(trace[0].x, trace[0].y);
        for (let i = 1; i < trace.length; i++) {
            ctx.lineTo(trace[i].x, trace[i].y);
        }
        ctx.stroke();
        ctx.restore();
    }

    /**
     * 吸い付きの表示（結合する吸い付き＝青で塗った正方形・同じ青の枠、吸い付くだけ＝同じ青の太い枠で中に白い点が残る正方形。画面上一定の大きさ。中心が渡された点）を描画する。
     * 呼び出し時点でワールド座標の描画変換が設定済みであることを前提とする。
     * - 大きさ・線幅は`÷ scale`し、画面上で一定（大きさ`SNAP_INDICATOR_SIZE`px、線幅は結合する吸い付きが`SNAP_INDICATOR_LINE_WIDTH`px・吸い付くだけが`SNAP_INDICATOR_VERTEX_LINE_WIDTH`px）にする。
     * - 枠は正方形の辺の上に描くので、太い枠の外側は一辺より枠の太さの半分ずつ外へ出る。
     * - 倍率が正の有限値でなければ描かない。
     * - スタイルは`save()`/`restore()`で後続の描画へ残さない。
     * @param {{x: number, y: number}} point - 表示する点（ワールド座標。正方形の中心）
     * @param {number} scale - ビュー変換の倍率（ワールド長 → スクリーン長の係数）
     * @param {boolean} vertex - 真なら吸い付くだけの表示（中の色が`SNAP_INDICATOR_VERTEX_FILL_COLOR`、線幅が`SNAP_INDICATOR_VERTEX_LINE_WIDTH`）、偽なら結合する吸い付きの表示（塗りが`color`、線幅が`SNAP_INDICATOR_LINE_WIDTH`）
     * @param {string} color - 枠の色と、結合する吸い付きの塗りの色（CSSの色の文字列。`render`の引数`vertexHandleColor`）。空文字（文字列でない）なら描かない
     */
    #drawSnapIndicator(point, scale, vertex, color) {
        if (!(scale > 0) || !Number.isFinite(scale) || typeof color !== 'string' || color === '') {
            return;
        }
        const size = SNAP_INDICATOR_SIZE / scale;

        this.ctx.save();
        this.ctx.lineWidth = (vertex ? SNAP_INDICATOR_VERTEX_LINE_WIDTH : SNAP_INDICATOR_LINE_WIDTH) / scale;
        this.ctx.fillStyle = vertex ? SNAP_INDICATOR_VERTEX_FILL_COLOR : color;
        this.ctx.strokeStyle = color;
        this.ctx.beginPath();
        this.ctx.rect(point.x - size / 2, point.y - size / 2, size, size);
        this.ctx.fill();
        this.ctx.stroke();
        this.ctx.restore();
    }

    /**
     * 範囲選択中の選択矩形（画面上1pxの破線＋薄い半透明塗り）を描画する。
     * 呼び出し時点でワールド座標の描画変換が設定済みであることを前提とする。
     * - 線幅・破線パターンは`÷ scale`し、画面上で一定（`SELECTION_RECT_LINE_WIDTH`px・`SELECTION_RECT_DASH`px）にする。
     * - 対角2点は正規化しない（幅・高さが負でもCanvasは正しく描画する）。
     * - スタイル（線幅・破線・色）は`save()`/`restore()`で後続の描画へ残さない。
     * @param {{x1: number, y1: number, x2: number, y2: number}} rect - 選択矩形（ワールド座標の対角2点。正規化不要）
     * @param {number} scale - ビュー変換の倍率（ワールド長 → スクリーン長の係数）
     */
    #drawSelectionRect(rect, scale) {
        if (!(scale > 0) || !Number.isFinite(scale)) {
            return;
        }
        const { x1, y1, x2, y2 } = rect;

        this.ctx.save();
        this.ctx.lineWidth = SELECTION_RECT_LINE_WIDTH / scale;
        this.ctx.setLineDash(SELECTION_RECT_DASH.map(v => v / scale));
        this.ctx.strokeStyle = SELECTION_RECT_STROKE_COLOR;
        this.ctx.fillStyle = SELECTION_RECT_FILL_COLOR;
        this.ctx.beginPath();
        this.ctx.rect(x1, y1, x2 - x1, y2 - y1);
        this.ctx.fill();
        this.ctx.stroke();
        this.ctx.restore();
    }

    /**
     * ワールド座標上の背景グリッド（細線・太線）を、画面に見えている範囲のみ描画する。
     * 呼び出し時点でワールド座標の描画変換が設定済みであることを前提とする。
     * - 線幅は`1 / view.scale`（ワールド長）とし、画面上で常に1px相当にする。
     * - 間隔は`GridSpacingRules.computeGridSpacing`で求める（定規・ステータスバーと共有）。
     * - 可視範囲は`#getVisibleWorldBounds()`で求める（原点表示と共用）。
     * - スタイル（線幅・色）は`save()`/`restore()`で後続の描画へ残さない。
     * - 色は配色の組（`scheme.gridMinor`・`scheme.gridMajor`）を使う。
     * @param {{scale: number, offsetX: number, offsetY: number}} view - ビュー変換値（offsetはスクリーン座標）
     * @param {ColorScheme} scheme - 使う配色の組
     */
    #drawGrid(view, scheme) {
        const scale = view.scale;
        if (!(scale > 0) || !Number.isFinite(scale)) {
            return;
        }

        const { minor, major } = computeGridSpacing(scale);

        const bounds = this.#getVisibleWorldBounds();

        this.ctx.save();
        this.ctx.lineWidth = 1 / scale;
        this.#strokeGridLines(minor, bounds, scheme.gridMinor);
        this.#strokeGridLines(major, bounds, scheme.gridMajor);
        this.ctx.restore();
    }

    /**
     * ワールド座標の軸線（`x = 0`・`y = 0`）と原点マーク（(0, 0)の十字＋円）を描画する。
     * 呼び出し時点でワールド座標の描画変換が設定済みであることを前提とする。
     * - 軸線：`x = 0`が可視範囲内ならY軸、`y = 0`が可視範囲内ならX軸を、可視範囲の端から端まで描く。
     * - 原点マーク：十字（全長`ORIGIN_MARK_SIZE`px）と円（半径`ORIGIN_MARK_RADIUS`px）。
     *   可視範囲外でも描画命令は発行する（数本のパスのみで、はみ出し分はCanvasが切り捨てる）。
     * - 線幅・十字の長さ・円の半径は`÷ view.scale`し、画面上で一定（線幅1px）にする。
     * - スタイル（線幅・色）は`save()`/`restore()`で後続の描画へ残さない。
     * - 色は配色の組（`scheme.originAxis`・`scheme.originMark`）を使う。
     * @param {{scale: number, offsetX: number, offsetY: number}} view - ビュー変換値（offsetはスクリーン座標）
     * @param {ColorScheme} scheme - 使う配色の組
     */
    #drawOrigin(view, scheme) {
        const scale = view.scale;
        if (!(scale > 0) || !Number.isFinite(scale)) {
            return;
        }
        const { minX, maxX, minY, maxY } = this.#getVisibleWorldBounds();

        this.ctx.save();
        this.ctx.lineWidth = 1 / scale;

        // 軸線（可視範囲に入っている軸のみ）
        this.ctx.beginPath();
        if (minX <= 0 && 0 <= maxX) {
            this.ctx.moveTo(0, minY);
            this.ctx.lineTo(0, maxY);
        }
        if (minY <= 0 && 0 <= maxY) {
            this.ctx.moveTo(minX, 0);
            this.ctx.lineTo(maxX, 0);
        }
        this.ctx.strokeStyle = scheme.originAxis;
        this.ctx.stroke();

        // 原点マーク（十字＋円。サイズは画面上一定）
        const half = ORIGIN_MARK_SIZE / 2 / scale;
        const radius = ORIGIN_MARK_RADIUS / scale;
        this.ctx.beginPath();
        this.ctx.moveTo(-half, 0);
        this.ctx.lineTo(half, 0);
        this.ctx.moveTo(0, -half);
        this.ctx.lineTo(0, half);
        this.ctx.moveTo(radius, 0);
        this.ctx.arc(0, 0, radius, 0, Math.PI * 2);
        this.ctx.strokeStyle = scheme.originMark;
        this.ctx.stroke();

        this.ctx.restore();
    }

    /**
     * 薄くする並び（`splitDimRuns`の`dimmed`が真の並び）の単位を、`drawWithOpacity`で`DIM_UNSELECTED_OPACITY`%をかけて1枚にまとめて描き、その後に並びの単位のホバー中の図形の強調を描く。
     * 呼び出し時点でワールド座標の描画変換が設定済みであることを前提とする（層の範囲は`#getVisibleWorldBounds()`で今の変換から求める）。
     * `globalAlpha`の層の描き方（画面外のキャンバス・落とし方）は`drawWithOpacity`だけが持ち、ここには書かない。
     * 層の中は100%で描く（アウトライン表示なら`drawOutline`、そうでなければ`drawUnit`。図形・フォルダ自身の不透明度は`drawUnit`の中でかかり、層の値と掛け合わさる）。
     * ホバーの強調は薄くしないので、層の後に`this.ctx`へ描く。
     * @param {{units: Array<Object>}} run - 薄くする並び（`DimRun`。`units`は描く単位の配列）
     * @param {{view: {scale: number}, scheme: ColorScheme, outline: boolean, hoveredId: (string|null), shapeOpacities: Map<Object, number>, measureShapeBounds: Function, measureGroupBounds: Function}} options - `render`の引数・配色の組から渡す値
     * @returns {void}
     */
    #drawDimmedRun(run, { view, scheme, outline, hoveredId, shapeOpacities, measureShapeBounds, measureGroupBounds }) {
        drawWithOpacity(this.ctx, DIM_UNSELECTED_OPACITY, () => this.#getVisibleWorldBounds(), (target) => {
            for (const unit of run.units) {
                if (outline) {
                    for (const shape of unit.shapes) {
                        shape.drawOutline(target, view.scale, scheme.outline);
                    }
                } else {
                    drawUnit(target, unit, { shapeOpacities, measureShapeBounds, measureGroupBounds });
                }
            }
        });
        for (const unit of run.units) {
            for (const shape of unit.shapes) {
                if (shape.id === hoveredId) {
                    shape.drawHover(this.ctx, view.scale);
                }
            }
        }
    }

    /**
     * 画面に見えている範囲（描画バッファ全体）をワールド座標の軸平行矩形として返す。
     * 現在の描画変換の逆行列でバッファの対角2隅をワールド座標へ写して求める
     * （スクリーン⇔ワールドの変換式を重複させないため。描画変換は拡大縮小＋平行移動のみのため対角2隅で足りる）。
     * 呼び出し時点でワールド座標の描画変換が設定済みであることを前提とする。状態は持たない。
     * 回転・せん断を含む描画変換は扱えない。ビューに回転を加えるなら四隅を写す実装へ変える必要があり、グリッド（`#drawGrid`）・原点表示（`#drawOrigin`）・薄くする層の範囲（`#drawDimmedRun`）のすべてに影響する。
     * @returns {{minX: number, maxX: number, minY: number, maxY: number}} 可視範囲（ワールド座標）
     */
    #getVisibleWorldBounds() {
        const inverse = this.ctx.getTransform().inverse();
        const p0 = inverse.transformPoint(new DOMPoint(0, 0));
        const p1 = inverse.transformPoint(new DOMPoint(this.canvas.width, this.canvas.height));
        return {
            minX: Math.min(p0.x, p1.x),
            maxX: Math.max(p0.x, p1.x),
            minY: Math.min(p0.y, p1.y),
            maxY: Math.max(p0.y, p1.y)
        };
    }

    /**
     * 指定間隔の縦横の格子線を、可視範囲内について1本のパスにまとめて描画する。
     * 線位置は整数インデックス × 間隔で求め、加算による浮動小数誤差の累積を避ける。
     * @param {number} spacing - 格子線の間隔（ワールド長）
     * @param {{minX: number, maxX: number, minY: number, maxY: number}} bounds - 可視範囲（ワールド座標）
     * @param {string} color - 線の色
     */
    #strokeGridLines(spacing, bounds, color) {
        const { minX, maxX, minY, maxY } = bounds;
        this.ctx.beginPath();
        for (let i = Math.floor(minX / spacing); i * spacing <= maxX; i++) {
            const x = i * spacing;
            this.ctx.moveTo(x, minY);
            this.ctx.lineTo(x, maxY);
        }
        for (let i = Math.floor(minY / spacing); i * spacing <= maxY; i++) {
            const y = i * spacing;
            this.ctx.moveTo(minX, y);
            this.ctx.lineTo(maxX, y);
        }
        this.ctx.strokeStyle = color;
        this.ctx.stroke();
    }
}
