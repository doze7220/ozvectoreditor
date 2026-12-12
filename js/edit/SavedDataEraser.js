/**
 * 責務：保存データをすべて消去する手順（受理・確認・消す順・失敗の扱い・読み込み直し）。
 * DOMに触れず、何もimportしない（依存はすべて注入）。
 */

/**
 * `SavedDataEraser`のコンストラクタの依存（すべて注入。実体は`main.js`が与える）。
 * @typedef {Object} SavedDataEraserDeps
 * @property {() => {loading: boolean, busy: boolean}} getState ファイル操作の状態（`canvasFileOperations.getState()`。ファイル操作の処理中を含む）
 * @property {{beginErase: () => boolean, failErase: () => void}} canvasLibrary キャンバス一覧の管理（消去の開始と失敗の戻し）
 * @property {{clearAll: () => Promise<void>}} canvasStorage キャンバスの記録・構成などの保存先
 * @property {{clearAll: () => Promise<void>}} underlayStorage 下絵の保存先
 * @property {{clear: () => boolean}} pngSizeStorage PNG出力の幅と高さの保存先（例外を投げず、消せたかを返す）
 * @property {{clear: () => boolean}} freehandToleranceStorage フリーハンドの精度の保存先（例外を投げず、消せたかを返す）
 * @property {() => boolean} confirmErase 2段階の確認（両方OKで`true`。`CanvasPalette.confirmEraseSavedData`）
 * @property {() => void} reloadPage ページの読み込み直し（`window.location.reload`）
 * @property {() => void} reportFailure 消去の失敗の知らせ（`canvasFileOperations.reportSavedDataEraseFailed`）
 */

/**
 * 保存データをすべて消去する手順の持ち主。
 *
 * ■ 消す範囲
 *   キャンバスの記録・構成・開閉・最後に開いていたキャンバス（全体とプロジェクトごと）・下絵の画像と位置・倍率・不透明度・PNG出力の幅と高さ・フリーハンドの精度。
 *
 * ■ 消した後の書き戻しを止める仕組み
 *   - `CanvasLibrary.beginErase()`：消去中は自動保存を予約せず、保留中の保存を破棄し、書き込み中だった保存の結果を状態に反映しない。
 *   - 各保存先（`CanvasStorage`・`UnderlayStorage`）の`clearAll()`：消去のトランザクションを作ると同時に保存先を閉じた状態にし、以後の読み書きを reject する。
 *   - 本クラスは`beginErase()`が真を返した直後、`await`を挟まず同じ同期区間で`canvasStorage.clearAll()`を呼ぶ
 *     （保留を破棄してから消去のトランザクションを作るまでの間に、新しい書き込みを作らせないため）。
 *
 * ■ 成功のとき
 *   ページを読み込み直す（`reloadPage`）。メモリ上の状態をすべて初めに戻し、初めて開いたときと同じ起動の手順で「プロジェクト 1」と「無題 1」を作らせるため。
 *   `reloadPage`が正常に返る限り`failErase`を呼ばない（読み込み直すまで消去中のまま）。
 *   `reloadPage`が例外を投げたときは下の「予期しない例外」と同じ扱い。
 *
 * ■ 消す順と、どれかが失敗しても残りを試す理由
 *   消す順は キャンバスの記録・構成など（`canvasStorage`）→ 下絵（`underlayStorage`）→ PNG出力の幅と高さ（`pngSizeStorage`）→ フリーハンドの精度（`freehandToleranceStorage`）。
 *   各保存先の消去は最後まで試す（呼び出しの同期の例外もその保存先の失敗として扱い、残りは続ける）。
 *   理由：`'unavailable'`でも消去を押せるようにし、消せる物だけ消すため。`'unavailable'`はたいてい起動時に`CanvasStorage`を開けなかったときで、
 *   `canvasStorage.clearAll()`は開けずに reject するが、下絵や`localStorage`の幅と高さ・精度は消せることがある。
 *
 * ■ 失敗の扱い
 *   1つでも失敗（reject・`pngSizeStorage.clear()`・`freehandToleranceStorage.clear()`の偽）なら全体を失敗とし、読み込み直さず`canvasLibrary.failErase()`→`reportFailure()`を1回ずつ呼ぶ。
 *   保存先は閉じたままなので、そのタブでは以後何も保存されない。一部だけ消えた状態のまま`'unavailable'`で続け（出力・インポート・もう一度の消去はできる）、
 *   もう一度の消去で残りを消しにいける。利用者が読み込み直したとき、キャンバスの記録が消えて下絵だけ残った場合は起動時の下絵の掃除で消え、
 *   キャンバスの記録だけ残った場合は下絵の無い・幅と高さが初期値のキャンバスとして開く。精度だけ残った場合も、次の起動で読み直すだけで壊れない（範囲外・壊れた値は初期値）。どの組み合わせでも壊れた状態にはならない。
 *
 * ■ 予期しない例外
 *   `beginErase`以降に想定外の例外（`beginErase`内の通知リスナー・`reloadPage`・失敗時の`failErase`／`reportFailure`が投げた等）が出ても、
 *   `eraseAll`は reject せず`false`を返し、`failErase()`を呼んで消去中のまま固まらないようにする（消去中でなければ何もしない）。
 *   まだ知らせていなければ`reportFailure()`も呼ぶ（二重には呼ばない）。これらの呼び出し自体の例外は`console.warn`に留める。
 *
 * ■ 扱わないこと
 *   同時に開いているほかのタブの保存が消去の後に書き戻すこと。
 */
export class SavedDataEraser {
    /** @type {SavedDataEraserDeps['getState']} */
    #getState;
    /** @type {SavedDataEraserDeps['canvasLibrary']} */
    #canvasLibrary;
    /** @type {SavedDataEraserDeps['canvasStorage']} */
    #canvasStorage;
    /** @type {SavedDataEraserDeps['underlayStorage']} */
    #underlayStorage;
    /** @type {SavedDataEraserDeps['pngSizeStorage']} */
    #pngSizeStorage;
    /** @type {SavedDataEraserDeps['freehandToleranceStorage']} */
    #freehandToleranceStorage;
    /** @type {SavedDataEraserDeps['confirmErase']} */
    #confirmErase;
    /** @type {SavedDataEraserDeps['reloadPage']} */
    #reloadPage;
    /** @type {SavedDataEraserDeps['reportFailure']} */
    #reportFailure;

    /**
     * @param {SavedDataEraserDeps} deps 依存（関数でない・オブジェクトでないものがあれば`Error`）
     */
    constructor(deps) {
        const { getState, canvasLibrary, canvasStorage, underlayStorage, pngSizeStorage, freehandToleranceStorage, confirmErase, reloadPage, reportFailure } = deps ?? {};
        for (const [name, value] of Object.entries({ getState, confirmErase, reloadPage, reportFailure })) {
            if (typeof value !== 'function') {
                throw new Error(`SavedDataEraser: ${name} は関数である必要があります`);
            }
        }
        for (const [name, value] of Object.entries({ canvasLibrary, canvasStorage, underlayStorage, pngSizeStorage, freehandToleranceStorage })) {
            if (value === null || typeof value !== 'object') {
                throw new Error(`SavedDataEraser: ${name} はオブジェクトである必要があります`);
            }
        }
        this.#getState = getState;
        this.#canvasLibrary = canvasLibrary;
        this.#canvasStorage = canvasStorage;
        this.#underlayStorage = underlayStorage;
        this.#pngSizeStorage = pngSizeStorage;
        this.#freehandToleranceStorage = freehandToleranceStorage;
        this.#confirmErase = confirmErase;
        this.#reloadPage = reloadPage;
        this.#reportFailure = reportFailure;
    }

    /**
     * 保存データをすべて消去する（reject しない）。
     * 手順：(1)受理（読み込み中・処理中でなければ）→(2)確認→(3)`beginErase()`→(4)`await`を挟まず各保存先の消去を呼ぶ→(5)結果をすべて待つ→
     * (6)失敗なら`failErase()`＋`reportFailure()`、成功なら`reloadPage()`。
     * (3)以降に予期しない例外が出たら`failErase()`（と未通知なら`reportFailure()`）を呼んで`false`。
     * (3)の`beginErase()`と(4)の`canvasStorage.clearAll()`の呼び出しの間に`await`を挟まない（消去を始めた後に作られる書き込みを残さないため。クラスJSDoc参照）。
     * @returns {Promise<boolean>} 消去して読み込み直しを呼んだら`true`。受理されない・確認でやめた・失敗なら`false`
     */
    async eraseAll() {
        let reported = false;
        try {
            const state = this.#getState();
            if (state.loading || state.busy) {
                return false;
            }
            let confirmed = false;
            try {
                confirmed = this.#confirmErase() === true;
            } catch (error) {
                console.warn('SavedDataEraser: 確認の小窓で例外が発生したため、消去を取りやめました', error);
                return false;
            }
            if (!confirmed) {
                return false;
            }
            if (!this.#canvasLibrary.beginErase()) {
                return false;
            }
            // ここから最初の clearAll までに await を挟まない（同じ同期区間で消去のトランザクションを作る）。
            const results = [
                this.#attempt('canvasStorage', () => this.#canvasStorage.clearAll()),
                this.#attempt('underlayStorage', () => this.#underlayStorage.clearAll()),
                this.#attempt('pngSizeStorage', () => {
                    if (this.#pngSizeStorage.clear() !== true) {
                        throw new Error('clear() が失敗しました');
                    }
                }),
                this.#attempt('freehandToleranceStorage', () => {
                    if (this.#freehandToleranceStorage.clear() !== true) {
                        throw new Error('clear() が失敗しました');
                    }
                })
            ];
            const settled = await Promise.all(results);
            if (settled.every((ok) => ok)) {
                this.#reloadPage();
                return true;
            }
            this.#canvasLibrary.failErase();
            reported = true;
            this.#reportFailure();
            return false;
        } catch (error) {
            console.warn('SavedDataEraser: 消去の手順で予期しない例外が発生しました', error);
            this.#recoverFromUnexpected(reported);
            return false;
        }
    }

    /**
     * 予期しない例外の後始末。消去中のまま固まらないよう`failErase()`を呼び（消去中でなければ何もしない）、
     * まだ知らせていなければ`reportFailure()`も呼ぶ。ここでの例外は外へ漏らさず`console.warn`に留める。
     * @param {boolean} reported すでに`reportFailure()`を呼んだか（二重に呼ばないため）
     */
    #recoverFromUnexpected(reported) {
        try {
            this.#canvasLibrary.failErase();
        } catch (error) {
            console.warn('SavedDataEraser: failErase の呼び出しで例外が発生しました', error);
        }
        if (reported) {
            return;
        }
        try {
            this.#reportFailure();
        } catch (error) {
            console.warn('SavedDataEraser: reportFailure の呼び出しで例外が発生しました', error);
        }
    }

    /**
     * 1つの保存先の消去を呼び、成否に畳む（同期の例外・reject はどちらも失敗として`console.warn`し、reject しない）。
     * @param {string} label 警告に出す保存先の名前
     * @param {() => (Promise<void>|void)} operation 消去の呼び出し
     * @returns {Promise<boolean>} 成功なら`true`
     */
    async #attempt(label, operation) {
        try {
            await operation();
            return true;
        } catch (error) {
            console.warn(`SavedDataEraser: ${label} の消去に失敗しました`, error);
            return false;
        }
    }
}
