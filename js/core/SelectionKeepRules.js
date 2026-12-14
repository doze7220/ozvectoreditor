/**
 * 責務: ツールの持ち替え（操作モード・図形種別の切り替え）で選択集合を保つかを、状態を持たない関数として提供する。
 * ペン・曲線ツールか・フリーハンドかは真偽値で受け取り、図形種別・VectorModel・DOMを知らない。importは`InputModes`のみ。
 */
/*
 * 置き場所の理由: `InputTracker`は判定を持たず（`node --test`で確かめられない）、`main.js`は判定を持たず、`edit/`は操作モードを知らないため、
 * `core/`に状態を持たない規則として置いた。ペン・曲線ツールかの見分けは`shapes/PathJoinRules`、フリーハンドかの見分けは`shapes/FreehandRules`が持ち主で、ここは真偽値を受け取るだけ。
 * 呼ぶ側は`InputTracker.setMode`（`keepsSelectionOnModeChange`）と`InputTracker.setShapeType`（`keepsSelectionOnShapeTypeChange`）。
 */
import { OperationMode } from './InputModes.js';

/**
 * 操作モードを切り替えるとき、選択集合を保つかを返す。呼ぶ側：`InputTracker.setMode`（結果が真なら保ち、偽なら今どおり選択を外す）。引数を書き換えない。
 * フリーハンドで描き終えたパスもペン・曲線ツールと同じく選んだまま持ち替える。
 * 判定は上から順に：
 *  1. `toMode`が塗りつぶしツールのモード → `true`（どのモードからも。作成モードのペン・曲線ツール・フリーハンド・ほかの図形種別からも保つ）
 *  2. `fromMode`が塗りつぶしツールのモード → `toMode`が選択・頂点の選択のどちらかなら`true`、それ以外（パン・グラデーション・下絵・作成）は`false`
 *  3. `fromMode`が作成モード かつ （`fromDrawnLineTool`が`true`（ペン・曲線ツール）または`fromFreehandTool`が`true`（フリーハンド））かつ `toMode`が選択・頂点の選択・作成のどれか → `true`
 *     （選択ツール・スポイト（選択モード）・頂点の選択・点のツール（頂点の選択のモード）・作成モードへ。作成モードの中の種類は続く`setShapeType`が
 *     `keepsSelectionOnShapeTypeChange`で決める）
 *  4. それ以外 → `false`（今のまま外す。パン・グラデーション・下絵へ、選択モード・頂点の選択のモード・グラデーションのモードからの切り替えなど）
 * 頂点の選択のモード（頂点の選択・点のツール）から作成モードへは行4で`false`（今のまま外す。発注者の決定）。
 * このため`P`の仲間の順では、点のツールから一回りしてペンへ戻るときに選択が外れる。
 * @param {{fromMode: string, fromDrawnLineTool: boolean, fromFreehandTool?: boolean, toMode: string}} params 切り替える前の操作モード・切り替える前の図形種別がペン・曲線ツールか（`true`のときだけ真として扱う）・切り替える前の図形種別がフリーハンドか（省略可・既定は偽。`true`のときだけ真として扱う）・切り替え先の操作モード。
 * @returns {boolean} 選択集合を保つなら`true`。
 */
export function keepsSelectionOnModeChange({ fromMode, fromDrawnLineTool, fromFreehandTool = false, toMode }) {
    if (toMode === OperationMode.FILL) return true;
    if (fromMode === OperationMode.FILL) return toMode === OperationMode.SELECT || toMode === OperationMode.VERTEX;
    if (fromMode !== OperationMode.CREATE) return false;
    if (fromDrawnLineTool !== true && fromFreehandTool !== true) return false;
    return toMode === OperationMode.SELECT || toMode === OperationMode.VERTEX || toMode === OperationMode.CREATE;
}

/**
 * 作成モードの中で図形種別を切り替えるとき、選択集合を保つかを返す。呼ぶ側：`InputTracker.setShapeType`（偽で選択があれば外す）。引数を書き換えない。
 * 切り替え先がペン・曲線ツール・フリーハンドのときだけ保つ（この3つの間は保ち、四角・円・弧などへは外す）。
 * @param {boolean} toDrawnLineTool 切り替え先の図形種別がペン・曲線ツールか（`true`のときだけ真として扱う）。
 * @param {boolean} [toFreehandTool=false] 切り替え先の図形種別がフリーハンドか（省略可・既定は偽。`true`のときだけ真として扱う）。
 * @returns {boolean} 選択集合を保つなら`true`。
 */
export function keepsSelectionOnShapeTypeChange(toDrawnLineTool, toFreehandTool = false) {
    return toDrawnLineTool === true || toFreehandTool === true;
}
