/**
 * 責務：表示の状態（アウトライン表示・背景の白/黒・グリッドの表示・下絵の表示・選んでいる図形以外の半透明・左右のパネル（左のツールバー・右のパネルの列）と?devの確認用ウィンドウの表示。この表示の名前は`floatWindows…`・キャラクターエディタのアンカーの親のリンクの表示）の保持・切り替え・変更通知のみを担う。
 * DOM・VectorModel・CanvasManager・図形に依存しない（表示専用の状態。ViewTransformと同じ位置づけ）。
 */

/**
 * ステータスバーの表示の切り替えのボタンを持つ項目を足すときは、`palette/ViewToggleGroup.js` の typedef `ViewToggleView`（このスナップショットの一部の写し）も揃えること。
 * ボタンの無い項目（`floatWindowsVisible`・`dimUnselected`・`characterAnchorLinksVisible`）は、ステータスバーが読まないので写さない。
 * @typedef {Object} DisplayStateSnapshot
 * @property {boolean} outline - アウトライン表示がONか
 * @property {boolean} darkBackground - 背景が黒か
 * @property {boolean} gridVisible - グリッドを表示しているか
 * @property {boolean} underlayVisible - 下絵を表示しているか
 * @property {boolean} dimUnselected - 選んでいる図形・描いている図形のほかを薄く表示するか（表示メニューの「選択パス以外を半透明にする」）
 * @property {boolean} floatWindowsVisible - 左右のパネル（左のツールバー・右のパネルの列）と?devの確認用ウィンドウを表示しているか
 * @property {boolean} characterAnchorLinksVisible - キャラクターエディタで、アンカーから親（パーツの置いた点・原点）への点線を表示しているか
 */

/**
 * 表示の状態を保持するクラス。作業データ・履歴・保存先には含まれない（ページを開き直すと初期値に戻る）。
 * `main.js` だけが1つ生成して持ち、キャンバスの切り替え（開く・新規作成・開く（ファイル）・削除後・取り消し/やり直し・?dev の復元）では触れないため、表示の状態は切り替えの前後で保たれる。
 * `VectorModel`・`InputTracker`・`CanvasManager`・`CanvasLibrary`・`SnapshotAdapter`・`HistoryManager`・`DocumentSerializer` は表示の状態を知らない。
 * 下絵の表示は、新しく下絵を読み込んだとき・「下絵」ツールを選んだときに`setUnderlayVisible(true)`で表示にされる（呼ぶのは`wiring/ToolSwitchWiring`と下絵の状態の持ち主への注入）。
 * 白・黒以外の背景・図形の色を背景に合わせて変えること・ダークモード（定規・バー・ウィンドウの配色の切り替え）は持たない。
 * 隠す対象は左右のパネルと?devの確認用ウィンドウで、`floatWindowsVisible`・`isFloatWindowsVisible`・`setFloatWindowsVisible`・`toggleFloatWindows` の名前は
 * `KeyboardShortcuts` のアクション名・`DisplayWiring` の `#syncFloatWindowVisibility`・CSS のクラス `float-windows-hidden` と対になっている。
 * これらの名前とスナップショットのキーは `test/common/core/DisplayState.test.js` が確かめているので、名前を変えるときはそのテストの確かめる名前も一緒に変える。
 */
export class DisplayState {
    /**
     * @type {boolean} アウトライン表示がONか
     * @private
     */
    #outline = false;

    /**
     * @type {boolean} 背景が黒か
     * @private
     */
    #darkBackground = false;

    /**
     * @type {boolean} グリッドを表示しているか
     * @private
     */
    #gridVisible = true;

    /**
     * @type {boolean} 下絵を表示しているか
     * @private
     */
    #underlayVisible = true;

    /**
     * @type {boolean} 選んでいる図形・描いている図形のほかを薄く表示するか（表示メニューの「選択パス以外を半透明にする」）
     * @private
     */
    #dimUnselected = true;

    /**
     * @type {boolean} 左右のパネル（左のツールバー・右のパネルの列）と?devの確認用ウィンドウを表示しているか
     * @private
     */
    #floatWindowsVisible = true;

    /**
     * @type {boolean} キャラクターエディタで、アンカーから親への点線を表示しているか
     * @private
     */
    #characterAnchorLinksVisible = true;

    /**
     * @type {Array<Function>} 変更を通知するコールバック関数の配列
     * @private
     */
    #listeners = [];

    /**
     * 表示の状態のスナップショットを取得する（呼び出しごとに新しいプレーンオブジェクトを返す）。
     * @returns {DisplayStateSnapshot}
     */
    getState() {
        return {
            outline: this.#outline,
            darkBackground: this.#darkBackground,
            gridVisible: this.#gridVisible,
            underlayVisible: this.#underlayVisible,
            dimUnselected: this.#dimUnselected,
            floatWindowsVisible: this.#floatWindowsVisible,
            characterAnchorLinksVisible: this.#characterAnchorLinksVisible,
        };
    }

    /**
     * キャラクターエディタで、アンカーから親への点線を表示しているかを返す（`CharacterViewWiring`が描くときに読む）。
     * @returns {boolean}
     */
    isCharacterAnchorLinksVisible() {
        return this.#characterAnchorLinksVisible;
    }

    /**
     * アウトライン表示がONかを返す。
     * `InputTracker` へ注入する照会（`VectorEditorSetup` が `() => displayState.isOutline()` を渡す）に使い、`VectorEditorSetup` で否定（`!getState().outline` など）を書かないために持つ。
     * @returns {boolean}
     */
    isOutline() {
        return this.#outline;
    }

    /**
     * 左右のパネル（左のツールバー・右のパネルの列）と?devの確認用ウィンドウを表示しているかを返す。
     * 使い手は、パネルの表示を切り替える`DisplayWiring`と、非表示になったとき一覧のホバー・行のドラッグを解除する`ItemListWiring`。
     * @returns {boolean}
     */
    isFloatWindowsVisible() {
        return this.#floatWindowsVisible;
    }

    /**
     * アウトライン表示を設定する。真偽値でなければ警告して何もしない。値が変わらなければ通知しない。
     * @param {boolean} value - ONならtrue
     * @returns {void}
     */
    setOutline(value) {
        if (typeof value !== 'boolean') {
            console.warn(`DisplayState.setOutline: 真偽値ではない値が指定されました: ${value}`);
            return;
        }
        if (value === this.#outline) return;
        this.#outline = value;
        this.#notifyChange();
    }

    /**
     * 背景の白/黒を設定する。真偽値でなければ警告して何もしない。値が変わらなければ通知しない。
     * @param {boolean} value - 黒ならtrue
     * @returns {void}
     */
    setDarkBackground(value) {
        if (typeof value !== 'boolean') {
            console.warn(`DisplayState.setDarkBackground: 真偽値ではない値が指定されました: ${value}`);
            return;
        }
        if (value === this.#darkBackground) return;
        this.#darkBackground = value;
        this.#notifyChange();
    }

    /**
     * グリッドの表示を設定する。真偽値でなければ警告して何もしない。値が変わらなければ通知しない。
     * @param {boolean} value - 表示ならtrue
     * @returns {void}
     */
    setGridVisible(value) {
        if (typeof value !== 'boolean') {
            console.warn(`DisplayState.setGridVisible: 真偽値ではない値が指定されました: ${value}`);
            return;
        }
        if (value === this.#gridVisible) return;
        this.#gridVisible = value;
        this.#notifyChange();
    }

    /**
     * 下絵の表示を設定する。真偽値でなければ警告して何もしない。値が変わらなければ通知しない。
     * @param {boolean} value - 表示ならtrue
     * @returns {void}
     */
    setUnderlayVisible(value) {
        if (typeof value !== 'boolean') {
            console.warn(`DisplayState.setUnderlayVisible: 真偽値ではない値が指定されました: ${value}`);
            return;
        }
        if (value === this.#underlayVisible) return;
        this.#underlayVisible = value;
        this.#notifyChange();
    }

    /**
     * 選んでいる図形・描いている図形のほかを薄く表示するかを設定する。真偽値でなければ警告して何もしない。値が変わらなければ通知しない。
     * @param {boolean} value - 薄く表示するならtrue
     * @returns {void}
     */
    setDimUnselected(value) {
        if (typeof value !== 'boolean') {
            console.warn(`DisplayState.setDimUnselected: 真偽値ではない値が指定されました: ${value}`);
            return;
        }
        if (value === this.#dimUnselected) return;
        this.#dimUnselected = value;
        this.#notifyChange();
    }

    /**
     * 左右のパネル（左のツールバー・右のパネルの列）と?devの確認用ウィンドウの表示を設定する。真偽値でなければ警告して何もしない。値が変わらなければ通知しない。
     * 製品コードの呼び出し元は無い（キー（`Tab`）とメニューの「パネルを隠す」は `toggleFloatWindows` を呼ぶ）。`set…`/`toggle…` の対の形とテストのために持つ。
     * @param {boolean} value - 表示ならtrue
     * @returns {void}
     */
    setFloatWindowsVisible(value) {
        if (typeof value !== 'boolean') {
            console.warn(`DisplayState.setFloatWindowsVisible: 真偽値ではない値が指定されました: ${value}`);
            return;
        }
        if (value === this.#floatWindowsVisible) return;
        this.#floatWindowsVisible = value;
        this.#notifyChange();
    }

    /**
     * キャラクターエディタで、アンカーから親への点線の表示を設定する。真偽値でなければ警告して何もしない。値が変わらなければ通知しない。
     * @param {boolean} value - 表示ならtrue
     * @returns {void}
     */
    setCharacterAnchorLinksVisible(value) {
        if (typeof value !== 'boolean') {
            console.warn(`DisplayState.setCharacterAnchorLinksVisible: 真偽値ではない値が指定されました: ${value}`);
            return;
        }
        if (value === this.#characterAnchorLinksVisible) return;
        this.#characterAnchorLinksVisible = value;
        this.#notifyChange();
    }

    /**
     * アウトライン表示を反転する（通知1回）。
     * @returns {void}
     */
    toggleOutline() {
        this.setOutline(!this.#outline);
    }

    /**
     * 背景の白/黒を反転する（通知1回）。
     * @returns {void}
     */
    toggleBackground() {
        this.setDarkBackground(!this.#darkBackground);
    }

    /**
     * グリッドの表示を反転する（通知1回）。
     * @returns {void}
     */
    toggleGrid() {
        this.setGridVisible(!this.#gridVisible);
    }

    /**
     * 下絵の表示を反転する（通知1回）。
     * @returns {void}
     */
    toggleUnderlay() {
        this.setUnderlayVisible(!this.#underlayVisible);
    }

    /**
     * 選んでいる図形・描いている図形のほかを薄く表示するかを反転する（通知1回）。
     * @returns {void}
     */
    toggleDimUnselected() {
        this.setDimUnselected(!this.#dimUnselected);
    }

    /**
     * 左右のパネル（左のツールバー・右のパネルの列）と?devの確認用ウィンドウの表示を反転する（通知1回）。
     * @returns {void}
     */
    toggleFloatWindows() {
        this.setFloatWindowsVisible(!this.#floatWindowsVisible);
    }

    /**
     * キャラクターエディタで、アンカーから親への点線の表示を反転する（通知1回）。
     * @returns {void}
     */
    toggleCharacterAnchorLinks() {
        this.setCharacterAnchorLinksVisible(!this.#characterAnchorLinksVisible);
    }

    /**
     * 変更通知のコールバックを登録する。関数以外は無視する。
     * @param {Function} callback - 変更のたびに引数なしで呼ばれる関数
     * @returns {void}
     */
    onChange(callback) {
        if (typeof callback !== 'function') return;
        this.#listeners.push(callback);
    }

    /**
     * 登録済みのコールバックをすべて呼ぶ。
     * @returns {void}
     * @private
     */
    #notifyChange() {
        for (const listener of this.#listeners) {
            listener();
        }
    }
}
