/**
 * 責務: ツール（選択・頂点の選択・キャンバス移動・スポイト・塗りつぶし・グラデーション・下絵・図形の種別）の識別子と、操作モード・図形種別・スポイトの待ち受けから
 * 押し込みの表示にするツールと、`P`で切り替えるツールの仲間の順を求める規則を、状態を持たない関数として提供する。DOMに触れない。
 */
/*
 * 置き場所の理由: 規則は操作モード（`InputModes`の`OperationMode`）と図形種別（`ShapeFactory`の`SHAPE_TYPES`）の知識を要する。
 * `edit/`は操作モードを知らず、`palette/`はimportを持たず、`main.js`は判定を持たず、`InputTracker`へは入れないため、`core/`に状態を持たない関数として置いた。
 * `core/`の他の規則（`PointHitRules`）は`core/`の処理から使われるが、本ファイルは`VectorEditorSetup`・`wiring/ToolSwitchWiring`・`wiring/VectorShortcutActions`と`OptionBarGroupRules`（`EYEDROPPER_TOOL_ID`）から使われる。
 *
 * 新しいツールの足し方: ツールの識別子を`TOOL_IDS`へ足し、`index.html`へ`#tool-<識別子>`のボタンを足し、`wiring/ToolSwitchWiring`の`toolActions`へその操作を足す。
 * カーソルの絵を持たせるときは、`core/CursorSpriteRules.js`の表へツールの絵（`cursor-<識別子>`）と場面の絵の候補を足し、`asset/sprite/CURSORS.md`の表へファイル名を足す。
 * 図形以外のツールは`core/OptionBarGroupRules.js`の`GROUPS_BY_TOOL`へ出すまとまりを足す（図形のツールは`SHAPE_TYPES`から自動でスタイルだけ）。
 * 図形のツールは`SHAPE_TYPES`から自動で`TOOL_IDS`に入り、スポイトの識別子は`EYEDROPPER_TOOL_ID`。
 * `P`で切り替えるツールの仲間を足すときは、`TOOL_IDS`に識別子があることを確かめて`PEN_FAMILY_TOOL_IDS`へ足すだけ（今はペン・フリーハンド・曲線ツール）。
 */
import { OperationMode } from '../../common/core/InputModes.js';
import { SHAPE_TYPES, PEN_SHAPE_TYPE, FREEHAND_SHAPE_TYPE, CURVE_SHAPE_TYPE } from '../../common/core/ShapeFactory.js';

/**
 * スポイトのツールの識別子。操作モードの値でも図形種別の値でもない独自の識別子（識別子の約束）。
 * `TOOL_IDS`に含まれる（キャンバス移動の次。塗りつぶしの前）。ボタンのid`tool-eyedropper`は`index.html`側の約束。
 * `TOOL_IDS`の定義が参照するため、`TOOL_IDS`より前に宣言する。
 * @type {string}
 */
export const EYEDROPPER_TOOL_ID = 'eyedropper';

/**
 * ツールの識別子の一覧（凍結した配列）。並びは識別子の分類の順（図形でないツール → 図形のツール）：
 * 選択・頂点の選択・キャンバス移動・スポイト・塗りつぶし・グラデーション・下絵・`SHAPE_TYPES`の各図形。
 * ボタンの並びは`index.html`に書いた順で決まる（フリーハンドはペンの次・曲線ツールの前）。
 * 識別子の約束：選択・頂点の選択・キャンバス移動・塗りつぶし・グラデーション・下絵のツールは操作モードの値（`OperationMode.SELECT`・`OperationMode.VERTEX`・`OperationMode.PAN`・`OperationMode.FILL`・`OperationMode.GRADIENT`・`OperationMode.UNDERLAY`）と同じ、
 * スポイトは独自の識別子`EYEDROPPER_TOOL_ID`（操作モードの値でも図形種別の値でもない）、
 * 図形のツールは図形種別の値（`SHAPE_TYPES`の各要素）と同じ。
 * ボタンのid`tool-${toolId}`は`index.html`側の約束であり、本ファイルはDOMを知らない。
 * 図形種別に`'select'`・`'vertex'`・`'pan'`・`'eyedropper'`・`'fill'`・`'gradient'`・`'underlay'`という名前を足さない（`TOOL_IDS`の重複はテストで検出する）。
 * `OperationMode`の値を変えると`#tool-select`・`#tool-vertex`・`#tool-pan`・`#tool-fill`・`#tool-gradient`・`#tool-underlay`と食い違う（起動時に`ToolPalette`の警告で分かる）。
 * @type {ReadonlyArray<string>}
 */
export const TOOL_IDS = Object.freeze([OperationMode.SELECT, OperationMode.VERTEX, OperationMode.PAN, EYEDROPPER_TOOL_ID, OperationMode.FILL, OperationMode.GRADIENT, OperationMode.UNDERLAY, ...SHAPE_TYPES]);

/**
 * 操作モード・図形種別・スポイトの待ち受けから、押し込みの表示にするツールの識別子を求める。
 * `picking`が`true`なら操作モードによらず`EYEDROPPER_TOOL_ID`。そうでなければ、`mode`が選択なら`'select'`、
 * 頂点の選択なら`'vertex'`、キャンバス移動なら`'pan'`、塗りつぶしなら`'fill'`、グラデーションなら`'gradient'`、下絵なら`'underlay'`（どちらも`shapeType`は見ない）、図形作成なら`shapeType`（`SHAPE_TYPES`に含まれるときのみ）を返す。
 * 引数を書き換えない。
 * @param {string} mode - 操作モード（`OperationMode`の値）
 * @param {string} shapeType - 図形種別（`SHAPE_TYPES`の要素）
 * @param {boolean} [picking=false] - スポイトの待ち受け中か。`true`のときだけスポイトを優先する（省略・偽なら`mode`・`shapeType`だけで決める）
 * @returns {string|null} `TOOL_IDS`の要素のいずれか（スポイトも含む）。未知の`mode`、または図形作成モードで`SHAPE_TYPES`外の
 *     `shapeType`のときは`null`（どのボタンも押し込みにしない。`InputTracker`は不正値を受け付けないため実際には起きない）。`picking`が`true`のときは常に`EYEDROPPER_TOOL_ID`
 */
export function resolveActiveTool(mode, shapeType, picking = false) {
    if (picking === true) {
        return EYEDROPPER_TOOL_ID;
    }
    if (mode === OperationMode.SELECT) {
        return OperationMode.SELECT;
    }
    if (mode === OperationMode.VERTEX) {
        return OperationMode.VERTEX;
    }
    if (mode === OperationMode.PAN) {
        return OperationMode.PAN;
    }
    if (mode === OperationMode.FILL) {
        return OperationMode.FILL;
    }
    if (mode === OperationMode.GRADIENT) {
        return OperationMode.GRADIENT;
    }
    if (mode === OperationMode.UNDERLAY) {
        return OperationMode.UNDERLAY;
    }
    if (mode === OperationMode.CREATE) {
        return SHAPE_TYPES.includes(shapeType) ? shapeType : null;
    }
    return null;
}

/**
 * `P`で切り替えるツールの仲間の順の表（唯一の置き場。凍結した配列。非公開）。今はペン → フリーハンド → 曲線ツールの順。
 * 仲間を足すときは、`TOOL_IDS`に識別子があることを確かめてここへ足すだけ（`resolvePenFamilyTool`は変えない）。
 * 表の外のツールは`resolvePenFamilyTool`を変えない。
 * @type {ReadonlyArray<string>}
 */
const PEN_FAMILY_TOOL_IDS = Object.freeze([PEN_SHAPE_TYPE, FREEHAND_SHAPE_TYPE, CURVE_SHAPE_TYPE]);

/**
 * `P`を押したときに選ぶツールを求める。今のツールが仲間の順の表にあれば表の次（末尾なら先頭）、無ければ表の先頭を返す。
 * ペン → フリーハンド → 曲線ツール → ペンの順に切り替わり、表の外のツール・`null`ならペンの識別子を返す。引数を書き換えない。
 * @param {string|null} activeTool - 今のツールの識別子（`resolveActiveTool`の戻り値。`null`・表の外の値でもよい）
 * @returns {string} 次に選ぶツールの識別子（`PEN_FAMILY_TOOL_IDS`の要素）
 */
export function resolvePenFamilyTool(activeTool) {
    const index = PEN_FAMILY_TOOL_IDS.indexOf(activeTool);
    if (index < 0) {
        return PEN_FAMILY_TOOL_IDS[0];
    }
    return PEN_FAMILY_TOOL_IDS[(index + 1) % PEN_FAMILY_TOOL_IDS.length];
}
