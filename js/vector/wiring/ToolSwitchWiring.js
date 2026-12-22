/**
 * 責務: ベクターエディタのツールの切り替えの経路（`applyMode`など）と、左のツールバーの押し込みの同期のつなぎ。
 * ツールごとに呼ぶ順と、今の操作モードに応じて先に切り替える条件を持つ。今のツールを求める規則と中断・破棄の判定は持たない。
 */
/**
 * 持たないもの: 今のツールの規則（`core/ToolRules`）、線を引いている途中かの判定と作成途中の図形の破棄（`InputTracker`）、
 * `ToolPalette`の生成（受け取って使うだけ）、オプションバーのまとまりの出す・隠す（関数で受け取る）。
 * 守る順: 呼び出し元は、オプションバーの全部のまとまりを作る前に、戻り値の`applyMode`（`ensureSelectMode`など、これを通る関数を含む）・
 * 内部の`applyShapeType`・`syncToolPalette`を呼ばない（受け取る`syncOptionBarGroupVisibility`が各まとまりを参照するため、
 * 未生成のまま参照してエラーになる）。
 */
import { OperationMode } from '../../common/core/InputModes.js';
import { SHAPE_TYPES } from '../../common/core/ShapeFactory.js';
import { EYEDROPPER_TOOL_ID, resolveActiveTool } from '../core/ToolRules.js';

/**
 * @typedef {Object} ToolSwitchDeps
 * @property {{setActiveTool: (toolId: string|null) => void}} toolPalette 左のツールバー
 * @property {import('../core/InputTracker.js').InputTracker} inputTracker
 * @property {import('../edit/StyleEyedropper.js').StyleEyedropper} styleEyedropper
 * @property {import('../../common/core/DisplayState.js').DisplayState} displayState
 * @property {(activeTool: string|null) => void} syncOptionBarGroupVisibility オプションバーの出すまとまりを今のツールに同期する
 */

/**
 * @typedef {Object} ToolSwitchWired
 * @property {() => (string|null)} resolveCurrentTool 今のツールの照会
 * @property {(mode: string) => void} applyMode 操作モードを切り替える
 * @property {() => void} ensureSelectMode 選択モード以外なら選択モードへ切り替える
 * @property {(mode: string) => void} selectModeTool モードを選ぶ
 * @property {(type: string) => void} selectShapeTool 図形のツールを選ぶ
 * @property {() => void} startEyedropper スポイトの待ち受けを始める
 * @property {() => void} startUnderlayTool 「下絵」ツールを選ぶ
 * @property {(toolId: string) => void} selectTool 左のツールバーのボタンと同じ経路でツールを選ぶ
 */

/**
 * ツールの切り替えの経路を作り、`styleEyedropper.onChange`へ押し込みの同期を登録する。
 * @param {ToolSwitchDeps} deps
 * @returns {ToolSwitchWired}
 */
export function wireToolSwitch({ toolPalette, inputTracker, styleEyedropper, displayState, syncOptionBarGroupVisibility }) {
    /**
     * 今のツールを、InputTrackerの現在の操作モード・図形種別・スポイトの待ち受けから求める（判定はToolRulesのresolveActiveTool）。
     * syncToolPaletteと、キー`P`のselectPenFamilyToolが共用する（今のツールを求める所を1か所にするため）。
     * @returns {string|null} 今のツールの識別子（resolveActiveToolの戻り値）
     */
    function resolveCurrentTool() {
        return resolveActiveTool(inputTracker.getMode(), inputTracker.getShapeType(), styleEyedropper.isPicking());
    }

    /**
     * 左のツールバーの押し込みと、オプションバーの出すまとまりを、InputTrackerの現在の操作モード・図形種別・スポイトの待ち受けから求めた今のツールに同期する。
     * 今のツールはここで1回だけ求め（ToolRulesのresolveActiveTool）、押し込み（toolPalette.setActiveTool）と
     * 出すまとまり（syncOptionBarGroupVisibility）の両方へ同じ値を渡す（食い違わないようにするため）。呼ばれる経路は、applyMode・applyShapeTypeの中と、
     * styleEyedropper.onChange（待ち受けの開始・終了（?devの復元でやめる場合を含む）・取り込み。applyMode・applyShapeTypeを通らないため）の2系統だけ。
     */
    function syncToolPalette() {
        const activeTool = resolveCurrentTool();
        toolPalette.setActiveTool(activeTool);
        syncOptionBarGroupVisibility(activeTool);
    }

    // スポイトの待ち受けの変化（I・ボタン・Esc・applyModeでのやめる・?devの復元でのやめる・取り込み）のたびに押し込みを同期する。
    // 同期の経路へ足す1つの通知で、キャンバスの再描画はしない
    styleEyedropper.onChange(syncToolPalette);

    /**
     * 操作モードの切り替えを一元的に行う共通関数。左のツールバーの選択・頂点の選択・キャンバス移動・塗りつぶし・グラデーションのボタン
     * （`selectTool`経由の`toolActions`から`selectModeTool`経由）、図形のツール・数字キー（`selectShapeTool`経由）、
     * キー`V`・`A`・`H`・`F`・`G`（`KeyboardShortcuts`の`setMode`から`selectModeTool`経由）、「下絵」のボタンとキー`U`（`startUnderlayTool`から`selectModeTool`経由）、貼り付け・同じ位置に貼り付け・全選択・選択の反転・スポイトの開始
     * （いずれも`ensureSelectMode`経由）、キャンバスの切り替え（`prepareSwitch`）・インポート（`prepareInsert`）、
     * 起動時の初期化から呼び出される。
     * InputTrackerへのモード切り替え要求の後、切替後に`inputTracker.getMode()`・`getShapeType()`で
     * 実際の内部状態を読み返し、`resolveActiveTool`で求めたツールを押し込みにする（オプションバーの出すまとまりも同じツールに合わせる。未知の値が渡され
     * InputTracker側で無視された場合でも、UI表示と内部状態が乖離しないようにするため）。
     * applyModeを通ったらスポイトの待ち受けは必ずやめる（`styleEyedropper.stop()`）。待ち受け中だったときは
     * stopの通知によるsyncToolPaletteと末尾の呼び出しの2回呼ばれ得るが、同じ結果を設定するだけで害はない。
     * @param {'select'|'vertex'|'create'|'pan'|'fill'|'gradient'|'underlay'} mode - 切り替え先の操作モード（OperationModeの値）
     */
    function applyMode(mode) {
        inputTracker.setMode(mode);
        styleEyedropper.stop();
        syncToolPalette();
    }

    /**
     * 操作モードが選択モード以外なら、先に`applyMode(OperationMode.SELECT)`で選択モードへ切り替える（すでに選択モードなら何もしない）。
     * 全選択・貼り付け・同じ位置に貼り付け・選択の反転・スポイトの開始が共通に使う前処理（同じ前処理を各所に書かないため）。
     * 判定は現在の操作モードの照会だけで、切り替えは`applyMode`の経路（作成途中の図形の破棄・押し込みの同期。選択の扱いは`InputTracker.setMode`が決め、ペン・曲線ツール・フリーハンドで選んでいるときは保ち、それ以外は全解除）に任せる。
     */
    function ensureSelectMode() {
        if (inputTracker.getMode() !== OperationMode.SELECT) {
            applyMode(OperationMode.SELECT);
        }
    }

    /**
     * 図形種別の切り替えを一元的に行う共通関数。操作モードは変更しない。
     * InputTrackerへの図形種別切り替え要求の後、切替後に`inputTracker.getMode()`・`getShapeType()`で
     * 実際の内部状態を読み返し、`resolveActiveTool`で求めたツールを押し込みにする（オプションバーの出すまとまりも同じツールに合わせる）
     * （未知の値が無視された場合でもUIと内部状態を一致させるため）。
     * @param {string} type - 切り替え先の図形種別（`SHAPE_TYPES`のいずれか）
     */
    function applyShapeType(type) {
        inputTracker.setShapeType(type);
        syncToolPalette();
    }

    /**
     * ツールの切り替えでモードを選ぶ（左のツールバーの選択・頂点の選択・キャンバス移動・塗りつぶし・グラデーションのボタンと、キー`V`・`A`・`P`・`H`・`F`・`G`の共通経路）。
     * 線を引いている途中なら描いた分を残して終えてから（`inputTracker.finishLineDrawing()`。判定は`InputTracker`が持つ）
     * `applyMode`で切り替える。貼り付け・全選択・キャンバスの切り替え等の`applyMode`の経路は通らない（作成途中の線は`applyMode`の切り替えで、`InputTracker.setMode`が進行中の操作を打ち切って捨てる）。
     * @param {'select'|'vertex'|'create'|'pan'|'fill'|'gradient'|'underlay'} mode - 切り替え先の操作モード（OperationModeの値）
     */
    function selectModeTool(mode) {
        inputTracker.finishLineDrawing();
        applyMode(mode);
    }

    /**
     * 図形のツールを選ぶ。左のツールバーの図形のボタンと数字キーの共通経路。
     * 先に、線を引いている途中なら描いた分を残して終える（`inputTracker.finishLineDrawing()`。同じペン・曲線のツールを選び直したときも含む）。
     * 図形作成モード以外では先に図形作成モードへ切り替えてから、図形種別を切り替える。
     * @param {string} type - 選ぶ図形種別（`SHAPE_TYPES`のいずれか）
     */
    function selectShapeTool(type) {
        inputTracker.finishLineDrawing();
        if (inputTracker.getMode() !== OperationMode.CREATE) {
            applyMode(OperationMode.CREATE);
        }
        applyShapeType(type);
    }

    /**
     * スポイトの待ち受けを始める（左のツールバーのスポイトのボタンとキー`I`の同一経路。どちらもこの関数を呼ぶ）。
     * 先に、線を引いている途中なら描いた分を残して終える（`inputTracker.finishLineDrawing()`）。
     * 選択モード以外なら先に選択モードへ切り替え（`ensureSelectMode`。待ち受けは切り替えの後に始まる）、
     * 待ち受けを始める。すでに待ち受け中なら何も変わらない。判定は持たない。
     */
    function startEyedropper() {
        inputTracker.finishLineDrawing();
        ensureSelectMode();
        styleEyedropper.start();
    }

    /**
     * 「下絵」ツールを選ぶ（左のツールバーの「下絵」のボタンとキー`U`の同一経路。どちらもこの関数を呼ぶ）。
     * `selectModeTool`で「下絵」ツールへ切り替えた後、下絵を表示にする（ツールを選んだら表示にする決まりはここ1か所）。判定は持たない。
     */
    function startUnderlayTool() {
        selectModeTool(OperationMode.UNDERLAY);
        displayState.setUnderlayVisible(true);
    }

    /**
     * ツールの識別子から操作への対応表。識別子は`TOOL_IDS`と同じ（同じ並び）。
     * 選択・頂点の選択・キャンバス移動・塗りつぶし・グラデーションは`selectModeTool`、スポイトは`startEyedropper`、「下絵」は`startUnderlayTool`、図形は`selectShapeTool`の経路を通る。
     * @type {Object<string, function(): void>}
     */
    const toolActions = {
        [OperationMode.SELECT]: () => selectModeTool(OperationMode.SELECT),
        [OperationMode.VERTEX]: () => selectModeTool(OperationMode.VERTEX),
        [OperationMode.PAN]: () => selectModeTool(OperationMode.PAN),
        [EYEDROPPER_TOOL_ID]: () => startEyedropper(),
        [OperationMode.FILL]: () => selectModeTool(OperationMode.FILL),
        [OperationMode.GRADIENT]: () => selectModeTool(OperationMode.GRADIENT),
        [OperationMode.UNDERLAY]: () => startUnderlayTool(),
        ...Object.fromEntries(SHAPE_TYPES.map((type) => [type, () => selectShapeTool(type)])),
    };

    /**
     * 左のツールバーのボタンが押されたときの処理（ToolPaletteへ`onToolSelected`として渡す）。
     * 対応表に無い識別子は無視する（判定ではなく一覧外の識別子に対する防御のみ）。
     * @param {string} toolId - 選ばれたツールの識別子（`TOOL_IDS`のいずれか）
     */
    function selectTool(toolId) {
        const action = toolActions[toolId];
        if (action) {
            action();
        }
    }

    return {
        resolveCurrentTool, applyMode, ensureSelectMode, selectModeTool, selectShapeTool,
        startEyedropper, startUnderlayTool, selectTool
    };
}
