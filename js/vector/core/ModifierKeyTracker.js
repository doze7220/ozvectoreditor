/**
 * 責務：Shift・Alt・Ctrl が今押されているかの保持と、変わったときの変更通知のみを担う。
 * 何に使うかを知らず、イベントの標準動作も止めない。何も import しない。
 */

/**
 * 修飾キーの今の状態。
 * @typedef {Object} ModifierKeyState
 * @property {boolean} shift Shift が押されているか
 * @property {boolean} alt Alt が押されているか
 * @property {boolean} ctrl Ctrl（macOS の ⌘ を含む。読み取りは注入された関数が決める）が押されているか
 */

/**
 * 修飾キーの今の状態を追跡するクラス。
 * target（VectorEditorSetup は window）へ capture で keydown・keyup・mousemove・mousedown・mouseup を購読し、
 * イベントの shiftKey・altKey と、注入された readCtrlModifier の結果を読む。変わったときだけ通知する。
 * window の capture なので、入力欄のフォーカスや、途中で伝わりを止める部品（フロートウィンドウなど）によらず届く。
 * preventDefault せず、伝わりも止めない。blur では全部偽に戻す（blur は window 自身のものだけ受ける）。
 *
 * wheel は読まない：トラックパッドのピンチは ctrlKey が真の wheel として届くため、Ctrl が押されたと誤認する。
 * CanvasCursorTracker の Ctrl（ステータスバーの座標の丸め用。mousemove でだけ変わる決まり）とは役目が違うので分けてある。
 */
export class ModifierKeyTracker {
    /**
     * @param {{addEventListener: (type: string, listener: (event: any) => void, options?: any) => void}} target イベントの購読先（window）
     * @param {Object} deps 注入する関数
     * @param {(event: any) => boolean} deps.readCtrlModifier イベントで Ctrl（⌘ を含む）が押されているかを読み取る関数
     * @throws {Error} readCtrlModifier が関数でないとき
     */
    constructor(target, { readCtrlModifier } = {}) {
        if (typeof readCtrlModifier !== 'function') {
            throw new Error('ModifierKeyTracker: readCtrlModifier は関数で指定してください');
        }
        /** @type {(event: any) => boolean} */
        this._readCtrlModifier = readCtrlModifier;
        /** @type {ModifierKeyState} */
        this._state = { shift: false, alt: false, ctrl: false };
        /** @type {Array<() => void>} */
        this._listeners = [];

        const read = (event) => this._handleEvent(event);
        for (const type of ['keydown', 'keyup', 'mousemove', 'mousedown', 'mouseup']) {
            target.addEventListener(type, read, { capture: true });
        }
        target.addEventListener('blur', () => this._reset());
    }

    /**
     * 今の修飾キーの状態の新しいオブジェクトを返す。
     * @returns {ModifierKeyState}
     */
    getState() {
        return { shift: this._state.shift, alt: this._state.alt, ctrl: this._state.ctrl };
    }

    /**
     * 修飾キーの状態が変わったときのコールバックを登録する。
     * @param {() => void} callback 関数以外は無視する
     * @returns {void}
     */
    onChange(callback) {
        if (typeof callback === 'function') this._listeners.push(callback);
    }

    /**
     * イベントから状態を読み、前と違うときだけ通知する。
     * @param {any} event
     * @returns {void}
     */
    _handleEvent(event) {
        this._update({
            shift: Boolean(event.shiftKey),
            alt: Boolean(event.altKey),
            ctrl: Boolean(this._readCtrlModifier(event))
        });
    }

    /**
     * 全部偽に戻す（blur 用）。
     * @returns {void}
     */
    _reset() {
        this._update({ shift: false, alt: false, ctrl: false });
    }

    /**
     * 状態を置き換え、変わったときだけ通知する。
     * @param {ModifierKeyState} next
     * @returns {void}
     */
    _update(next) {
        const prev = this._state;
        if (prev.shift === next.shift && prev.alt === next.alt && prev.ctrl === next.ctrl) return;
        this._state = next;
        for (const listener of this._listeners) listener();
    }
}
