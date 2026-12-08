/**
 * 責務: 図形種別一覧の正本（対応表）と、種別に応じたインスタンス生成・図形データからの復元の振り分けを一元的に担うFactory。
 * `core/`層で図形種別の対応づけを許容する唯一の例外。
 */
/*
 * 依存の制約: `shapes/`のみをimportし、`core/`内の他モジュールをimportしない（`shapes/`も本ファイル・`core/`をimportしない）。
 * `InputTracker`・`KeyboardShortcuts`・`ToolRules`・`VectorModel`・`ItemAttributeRules`・`io/DocumentSerializer`・`main.js`が本ファイルをimportしているため、
 * 逆向きのimportは循環importとなり、`KeyboardShortcuts`のモジュール最上位での`SHAPE_TYPES`参照が未初期化で失敗し得る。
 * 本ファイルは`try/catch`を持たない（図形データの不正による例外の捕捉は`DocumentSerializer`）。
 *
 * 図形種別の追加手順:
 *   1. 図形クラスを`shapes/`に追加する。23メソッドの契約（各図形クラスのクラスJSDocが列挙する。`hitTestFill`・`drawOutline`・`createTransformed`・`getVertexHandleNames`などを含む）を満たす。ヒゲが無い図形は`getBezierHandles`で空配列、`createWithBezierHandle`で`null`を返す。
 *      - `hitTestFill`は塗れない形なら常に偽を返す。
 *      - 塗れるかは各図形クラスの`isFillable()`だけが決める。ほかのモジュールは種別から塗れるかを決めず、`isFillable()`を通して読む（`CompoundPathRules`・`PointHitRules`・`StylePanelRules`）。
 *      - `drawOutline`の輪郭のパスは`draw`・`drawHover`と同じにし、塗らず、図形のスタイルを読まない。
 *      - `createTransformed`は変換を当てた新しい図形を返し、自身を変えず、`id`を引き継ぐ。
 *      - `getVertexHandleNames`は、`hitTestHandle`が返しうる名前のうち、`getVertexIndexForHandle`が頂点の番号を返し`getHandlePosition`が位置を返すものだけを返す。
 *      - 幾何の計算（点と線分の距離・線分と矩形の交差・多角形の内側の判定）と`fromJSON`の共通項目の検証は共通モジュールの関数を使い、図形クラスへ複製しない。
 *      - 線の位置：コンストラクタで`StrokePosition.resolveStrokePosition(this.isFillable(), …)`を`strokePosition`へ入れる。塗れる形は`toJSON`・`toDrawElement`で`strokePositionEntry`を展開し、`draw`の線を`strokeCurrentPath`で描き、`fromJSON`・`createTransformed`で値を渡す。
 *      - 線の端・角：コンストラクタの最後の引数`strokeCapJoin`を`StrokeCapJoin.resolveStrokeCap`・`resolveStrokeJoin`で`strokeCap`・`strokeJoin`へ入れる（全図形）。`toJSON`・`toDrawElement`で`strokeCapJoinEntry(this)`を展開し、`fromJSON`（検証済みのスタイル）・`createTransformed`で`strokeCapJoinEntry(…)`を最後の引数に渡す。`draw`の線を`strokeCurrentPath`（端・角を渡す）で描く。共通メソッド`getStrokeCapJoinUse`は`resolveStrokeCapJoinUse(this)`を返す。
 *      - 塗りのグラデーション：コンストラクタの最後の引数`fillGradient`を`FillGradient.resolveFillGradient`で`fillGradient`へ入れる（全図形）。`toJSON`で`fillGradientEntry(this)`、`toDrawElement`で`fillGradientElementEntry(要素のfillColor, this)`を`fillColor`の後に展開し、`fromJSON`（検証済みのスタイル）で`style.fillGradient`、`createTransformed`で`transformFillGradient(this.fillGradient, transform)`を最後の引数に渡す。`translate`で`translateFillGradient`。`draw`の塗りを`fillCurrentPath`で描く。
 *      - メソッドを増減するときは、`Path`を含む4つの図形クラスのクラスJSDocも更新する。
 *      - 契約を満たせば、`VectorModel`・`CanvasManager`・`InputTracker`・`io/`を変えずに、作成・選択・範囲選択・再編集・作業データの変換と復元に組み込める。
 *        スプライトの出力は、`toDrawElement`の戻り値を既存の`kind`で表せない場合に限り、`io/`の`SpriteSerializer`・`CodeExporter`も変える。
 *        あわせて、`source`の無いJSをエディタで開くための`io/DrawElementReader`の変換も要る。
 *   2. `SHAPE_REGISTRY`へ1エントリを追加する（`label`＝種類の呼び名も決める）。
 *   3. `index.html`の左のツールバーに`id="tool-<type>"`のボタンを手で追加する（読み込み専用の種別＝`create: null`は不要）。
 *      忘れると、起動時に`ToolPalette`の警告が出て、その種別は左のツールバーから選べない（数字キーでは選べる）。
 *      `ToolRules`の`TOOL_IDS`は`SHAPE_TYPES`から導出されるため、`ToolRules`は変えない。
 *   4. テストを足す: `test/shapes/<クラス名>.test.js`へ当たり判定（`hitTestFill`を含む）と`fromJSON`のエラー文、`test/io/DocumentSerializer.roundtrip.test.js`へ往復のケース、
 *      `test/io/SpriteSerializer.test.js`・`test/io/CodeExporter.test.js`へスプライトのケース。
 *   5. `guide/OZVE_GUIDE.md`の3章へ種類の節（キー・点の約束・例）を足す。
 */
import { Line } from '../shapes/Line.js';
import { Rect } from '../shapes/Rect.js';
import { Ellipse } from '../shapes/Ellipse.js';
import { Path } from '../shapes/Path.js';
import { createDrawnCurve } from '../shapes/PathJoinRules.js';

/**
 * 図形種別の対応表の1エントリ。
 * @typedef {Object} ShapeRegistryEntry
 * @property {string} type 図形種別（各図形クラスのtypeプロパティ・図形データのtypeと一致）
 * @property {string} label 種類の呼び名（自動の名前に使う。例: 直線）
 * @property {((x1: number, y1: number, x2: number, y2: number) => Object) | null} create
 *     ツールで描き始めたときの作成途中の図形を、始点・終点（ワールド座標）から新規生成する。
 *     curveのツールは頂点2つ・`'bezier'`の区間1つの開いたパス（typeは'path'。`PathJoinRules.createDrawnCurve`が作る）を作り、曲線の図形クラスは無い（版7以前の`'curve'`は`DocumentSerializer`の移行がパスにする）。
 *     nullは「作れない種別」（読み込み専用。ツールパレット・数字キーに出さず、createもできない。fromJSONでのみ復元される）
 * @property {((data: Object) => Object) | null} fromJSON
 *     図形データから図形インスタンスを復元する（各図形クラスのstatic fromJSONへ委譲。不正なデータではErrorをthrowする）。
 *     nullは「作業データでは読めない種別（ツールとしてだけある。curve）」で、`ShapeFactory.fromJSON`はErrorにする
 */

/**
 * 図形種別の対応表（図形種別一覧の正本）。
 * 並び順＝ツールパレットの図形のボタン順＝数字キー（1〜）の割り当て順（KeyboardShortcutsがこの並びを前提とする）。
 * curveのcreateは曲線のパス（Path）を作るため、createの戻り値のtypeはcurveでは種別と一致しない。
 * curveのcreateをPathにした置き場所の理由：`ShapeFactory.create`の`js/`内の呼び出し元は`VectorModel.startDraft`だけで、ツールと作成途中の図形の対応づけをこの対応表（`core/`で唯一許された対応づけ）に閉じれば、`VectorModel`・`InputTracker`に図形種別の比較や配線を足さずに済む。
 * 直線・曲線のツールのどちらかは作成途中のパスの区間（直線の区間か`'bezier'`の区間）が持つ。引っ張る点は`PathJoinRules`が点の並びから求め直す。
 * この並びの意味はcreateがnullでないエントリについてのもの。createがnullの読み込み専用のエントリ（path）は末尾に置き、ツールパレットのボタンは不要。
 * 並びを変えるときは、`index.html`の左のツールバーのボタン順と各ボタンの`title`（ショートカット併記）も手動で揃える。
 * 図形種別を追加する手順は、ファイル先頭の「図形種別の追加手順」を参照。
 * @type {ReadonlyArray<Readonly<ShapeRegistryEntry>>}
 */
const SHAPE_REGISTRY = Object.freeze([
    Object.freeze({ type: 'line', label: '直線',   create: (x1, y1, x2, y2) => new Line(x1, y1, x2, y2),              fromJSON: (data) => Line.fromJSON(data) }),
    Object.freeze({ type: 'curve', label: '曲線',  create: (x1, y1, x2, y2) => createDrawnCurve(x1, y1, x2, y2), fromJSON: null }),
    Object.freeze({ type: 'arc', label: '弧',    create: (x1, y1, x2, y2) => new Ellipse(x1, y1, x2, y2, 'arc'),    fromJSON: (data) => Ellipse.fromJSON(data) }),
    Object.freeze({ type: 'rect', label: '矩形',   create: (x1, y1, x2, y2) => new Rect(x1, y1, x2, y2),              fromJSON: (data) => Rect.fromJSON(data) }),
    Object.freeze({ type: 'circle', label: '円', create: (x1, y1, x2, y2) => new Ellipse(x1, y1, x2, y2, 'circle'), fromJSON: (data) => Ellipse.fromJSON(data) }),
    Object.freeze({ type: 'path', label: 'パス',   create: null,                                                      fromJSON: (data) => Path.fromJSON(data) }),
]);

/**
 * 図形種別 → 対応表エントリの検索用Map（非公開。SHAPE_REGISTRYから導出する）。
 * @type {Map<string, Readonly<ShapeRegistryEntry>>}
 */
const REGISTRY_BY_TYPE = new Map(SHAPE_REGISTRY.map((entry) => [entry.type, entry]));

/**
 * 作成できる図形種別一覧（SHAPE_REGISTRYのうちcreateがnullでないエントリから導出。並び順も対応表と同一）。
 * createがnullの読み込み専用の種別（path）は含まない。
 * ほかのモジュールは作成できる図形種別の一覧を自前で列挙せず、この値を使う。
 * 図形種別の受理判定・ツールパレットの配線（`ToolRules`の`TOOL_IDS`経由）・数字キーの割り当てはすべてこの値を用いる。
 * @type {ReadonlyArray<string>}
 */
export const SHAPE_TYPES = Object.freeze(
    SHAPE_REGISTRY.filter((entry) => entry.create !== null).map((entry) => entry.type)
);

/**
 * 図形種別に応じた図形インスタンスの生成（create）と、図形データからの復元の振り分け（fromJSON）を行う静的メソッド群。
 * 種別の対応づけはSHAPE_REGISTRYの表引きのみで行い、インスタンス状態を持たない。
 */
export class ShapeFactory {
    /**
     * typeに応じた図形インスタンスを生成する。
     * @param {string} type - 生成する図形の種別（SHAPE_TYPESのいずれか。'path'は作れない）
     * @param {number} x1 - 始点のX座標
     * @param {number} y1 - 始点のY座標
     * @param {number} x2 - 終点のX座標
     * @param {number} y2 - 終点のY座標
     * @returns {Line|Path|Rect|Ellipse} 生成された図形インスタンス（curveは頂点2つ・`'bezier'`の区間1つの開いたパス）
     * @throws {Error} SHAPE_TYPESに含まれない未知のtype、またはcreateがnullの種別（'path'）が渡された場合
     */
    static create(type, x1, y1, x2, y2) {
        const entry = REGISTRY_BY_TYPE.get(type);
        if (!entry || entry.create === null) {
            throw new Error(`ShapeFactory: unknown shape type "${type}"`);
        }
        return entry.create(x1, y1, x2, y2);
    }

    /**
     * 図形データ（1図形のJSON表現）のtypeに応じて、対応する図形クラスのstatic fromJSONへ復元を振り分ける。
     * 本メソッドは例外を捕捉しない（図形単位の捕捉はDocumentSerializer.deserializeの1箇所で行う）。
     * @param {Object} data - 図形データ（{ type, id, points, strokeColor, strokeWidth, strokePosition, strokeCap, strokeJoin, fillColor }。strokeColorはnull＝線なし、fillColorはnull＝塗りなし、strokePositionは閉じた図形で内側・外側のときだけ、strokeCap・strokeJoinは初期値（'butt'・'miter'）でないときだけ。pathは closed・segments も持つ）
     * @returns {Line|Rect|Ellipse|Path} 復元された図形インスタンス
     * @throws {Error} dataがプレーンオブジェクト（null・配列以外のobject）でない場合、
     *     data.typeが対応表に無い（未知の図形種別）場合、
     *     対応表のfromJSONがnullの種別（作業データでは読めない種別。curve）の場合、
     *     または委譲先の図形クラスのfromJSONが図形データを不正と判定した場合
     */
    static fromJSON(data) {
        if (typeof data !== 'object' || data === null || Array.isArray(data)) {
            throw new Error('ShapeFactory.fromJSON: 図形データがオブジェクトではありません');
        }
        const entry = REGISTRY_BY_TYPE.get(data.type);
        if (!entry) {
            throw new Error(`ShapeFactory.fromJSON: 未知の図形種別です: ${String(data.type)}`);
        }
        if (entry.fromJSON === null) {
            throw new Error(`ShapeFactory.fromJSON: 作業データでは読めない図形種別です: ${String(data.type)}`);
        }
        return entry.fromJSON(data);
    }

    /**
     * 図形種別の呼び名（自動の名前に使う）を返す。未知の種別は例外にせず'図形'を返す（防御）。
     * @param {string} type - 図形種別
     * @returns {string} 種類の呼び名（未知なら'図形'）
     */
    static getTypeLabel(type) {
        const entry = REGISTRY_BY_TYPE.get(type);
        return entry ? entry.label : '図形';
    }
}
