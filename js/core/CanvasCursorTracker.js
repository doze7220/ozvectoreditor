/**
 * 責務：キャンバス上の最後のカーソル位置（スクリーン座標。キャンバスの外なら「なし」）と、その mousemove で Ctrl が押されていたかの保持と変更通知のみを担う。
 * VectorModel・ViewTransform・図形に依存しない。
 */

/**
 * キャンバス上の最後のカーソル位置と、その mousemove で Ctrl が押されていたかを追跡するクラス。
 * スクリーン座標の求め方・ワールド座標への変換・Ctrl の読み取りは注入された関数に任せ、二重に実装しない。
 * 通知は、位置も Ctrl の状態も前と同じなら行わない。
 * キャンバスの mousemove・mouseleave の購読を含むため、InputTracker へは入れず別の小さな部品にしてある。
 * Ctrl は mousemove のイベントでだけ読み、キーの購読はしない。そのためマウスを動かさずに Ctrl を押した・離しただけでは
 * 通知されず、座標の表示は次の mousemove で切り替わる。
 * 記録した Ctrl の状態は「押されていたか」だけで、座標の表示を丸めるかは使う側が決める（持ち替えに使った Ctrl は丸めを止めない。ModeSwapRules.isReadoutSnapSuppressed を DisplayWiring が注入の関数で、CharacterViewWiring が直接呼ぶ）。
 *
 * 実コードで確かめた動き：
 * - ドラッグ中：キャンバス要素のmousemove自体は発火するため、カーソルがキャンバスの上にある間は追跡が続く。
 *   ドラッグのままツールバー・定規・ステータスバー・フロートウィンドウの上へ出るとmouseleaveで「なし」になる。
 * - パン中：DragTrackerのwindow captureのmousemove（パン→ビュー変換の通知）が先、続いてキャンバスのmousemove
 *   （位置の更新→通知）が来るため、1回の移動の後の表示は正しい値になる。
 * - フロートウィンドウの上：キャンバスの祖先ではない兄弟要素のため、キャンバスからウィンドウへ移るとmouseleaveで「なし」になる。
 * - 読み込み中：覆い要素がキャンバスの上にありmousemoveが来ないため「なし」のまま。
 * - ページを開いた直後（まだmousemoveが無い）も「なし」。
 */
export class CanvasCursorTracker {
    /**
     * @param {HTMLCanvasElement} canvas カーソルを追跡するキャンバス要素
     * @param {Object} deps 注入する関数
     * @param {(event: MouseEvent) => {x: number, y: number}} deps.getScreenPoint マウスイベントからスクリーン座標を求める関数
     * @param {(x: number, y: number) => {x: number, y: number}} deps.screenToWorld スクリーン座標をワールド座標へ変換する関数
     * @param {(event: MouseEvent) => boolean} [deps.readCtrlModifier] マウスイベントで Ctrl（macOS の ⌘ を含む）が押されているかを読み取る関数。省略時は常に偽
     * @throws {Error} getScreenPoint・screenToWorld が関数でないとき、または readCtrlModifier が指定されていて関数でないとき
     */
    constructor(canvas, { getScreenPoint, screenToWorld, readCtrlModifier } = {}) {
        if (typeof getScreenPoint !== 'function' || typeof screenToWorld !== 'function') {
            throw new Error('CanvasCursorTracker: getScreenPoint・screenToWorld は関数で指定してください');
        }
        if (readCtrlModifier !== undefined && typeof readCtrlModifier !== 'function') {
            throw new Error('CanvasCursorTracker: readCtrlModifier は関数で指定してください');
        }
        /** @type {(event: MouseEvent) => {x: number, y: number}} */
        this._getScreenPoint = getScreenPoint;
        /** @type {(x: number, y: number) => {x: number, y: number}} */
        this._screenToWorld = screenToWorld;
        /** @type {(event: MouseEvent) => boolean} */
        this._readCtrlModifier = readCtrlModifier ?? (() => false);
        /** 最後のカーソル位置（スクリーン座標）。キャンバスの外・未取得なら null
         * @type {{x: number, y: number}|null} */
        this._screenPosition = null;
        /** 最後の mousemove で Ctrl が押されていたか。位置が「なし」なら false
         * @type {boolean} */
        this._ctrlPressed = false;
        /** @type {Array<() => void>} */
        this._listeners = [];

        canvas.addEventListener('mousemove', (event) => this._handleMouseMove(event));
        canvas.addEventListener('mouseleave', () => this._handleMouseLeave());
    }

    /**
     * 最後のカーソル位置（スクリーン座標）のコピーを返す。
     * @returns {{x: number, y: number}|null} 位置。キャンバスの外・未取得なら null
     */
    getScreenPosition() {
        return this._screenPosition ? { x: this._screenPosition.x, y: this._screenPosition.y } : null;
    }

    /**
     * 最後のカーソル位置を、呼んだ時点のビュー変換でワールド座標へ変換して返す。
     * @returns {{x: number, y: number}|null} ワールド座標。カーソル位置が無ければ null
     */
    getWorldPosition() {
        if (!this._screenPosition) return null;
        return this._screenToWorld(this._screenPosition.x, this._screenPosition.y);
    }

    /**
     * 最後の mousemove で Ctrl が押されていたかを返す。
     * @returns {boolean} 押されていたら true。カーソル位置が「なし」なら false
     */
    isCtrlPressed() {
        return this._ctrlPressed;
    }

    /**
     * カーソル位置の変更通知のコールバックを登録する。
     * @param {() => void} callback 位置または Ctrl の状態が変わったとき（「なし」への変化を含む）に呼ばれる。関数以外は無視する
     * @returns {void}
     */
    onChange(callback) {
        if (typeof callback === 'function') this._listeners.push(callback);
    }

    /**
     * mousemoveで位置と Ctrl の状態を記録し、どちらかが前と違うときだけ通知する。
     * @param {MouseEvent} event
     * @returns {void}
     */
    _handleMouseMove(event) {
        const point = this._getScreenPoint(event);
        const ctrlPressed = Boolean(this._readCtrlModifier(event));
        const prev = this._screenPosition;
        if (prev && prev.x === point.x && prev.y === point.y && this._ctrlPressed === ctrlPressed) return;
        this._screenPosition = { x: point.x, y: point.y };
        this._ctrlPressed = ctrlPressed;
        this._notify();
    }

    /**
     * mouseleaveで位置を「なし」にし（Ctrl の状態も偽に戻す）、前が「なし」でなければ通知する。
     * @returns {void}
     */
    _handleMouseLeave() {
        if (this._screenPosition === null) return;
        this._screenPosition = null;
        this._ctrlPressed = false;
        this._notify();
    }

    /**
     * 登録済みのコールバックをすべて呼ぶ。
     * @returns {void}
     */
    _notify() {
        for (const listener of this._listeners) listener();
    }
}
