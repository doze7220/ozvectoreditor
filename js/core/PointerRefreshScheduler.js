/**
 * 責務：判定し直しの要求を、次の描画フレームの1回にまとめて実行することのみを担う。
 * 何を判定し直すかを知らない。何も import しない。
 */

/**
 * 判定し直しの要求をまとめるクラス。
 * request() は、予約済みでも実行中でもなければ、次の描画フレームに refresh を1回だけ呼ぶ予約をする。
 *
 * requestFrame の既定は `(callback) => requestAnimationFrame(callback)`。requestAnimationFrame そのものを既定にしない：
 * 非公開フィールドへ入れて `this.#requestFrame(…)` と呼ぶと this が window でなくなり、ブラウザで Illegal invocation になる
 * （偽の requestFrame を渡すテストでは見つからない）。
 *
 * マイクロタスクにしない理由：マイクロタスクは、同じイベントの購読と購読の間でも走る。キャンバスの mousemove は
 * InputTracker の購読が先、CanvasCursorTracker の購読が後なので、ホバーの通知で予約したものが位置の記録より前に走り、
 * 1つ前の位置で判定してしまう。描画フレームなら、すべての購読が終わってから、画面が描かれる前に走る。
 *
 * 実行中の request() を無視してよい理由：判定し直しが変えるのはホバー・印・吸い付きの表示のほか、今働くツール
 * （Ctrl の間だけ選択と頂点の選択を入れ替えたもの）と、それに伴う点の選択の後始末もある。ただしこれらは当たり・場面の判定より
 * 前に変え終えるので、判定の材料は実行の中で先に決まり、無視しても結果は古くならず、終わらない繰り返しにもならない。
 * 実行中の印は try/finally で必ず下ろす。
 */
export class PointerRefreshScheduler {
    /** 予約済みか */
    #scheduled = false;
    /** refresh の実行中か */
    #running = false;
    /** @type {() => void} */
    #refresh;
    /** @type {(callback: () => void) => void} */
    #requestFrame;

    /**
     * @param {() => void} refresh 次の描画フレームに1回だけ呼ぶ関数
     * @param {Object} [deps] 注入する関数
     * @param {(callback: () => void) => void} [deps.requestFrame] 次の描画フレームにコールバックを呼ばせる関数。既定は requestAnimationFrame を関数で包んだもの
     * @throws {Error} refresh が関数でないとき、または requestFrame が指定されていて関数でないとき
     */
    constructor(refresh, { requestFrame } = {}) {
        if (typeof refresh !== 'function') {
            throw new Error('PointerRefreshScheduler: refresh は関数で指定してください');
        }
        if (requestFrame !== undefined && typeof requestFrame !== 'function') {
            throw new Error('PointerRefreshScheduler: requestFrame は関数で指定してください');
        }
        this.#refresh = refresh;
        this.#requestFrame = requestFrame ?? ((callback) => requestAnimationFrame(callback));
    }

    /**
     * 判定し直しを要求する。予約済み・実行中なら何もしない。
     * @returns {void}
     */
    request() {
        if (this.#scheduled || this.#running) return;
        this.#scheduled = true;
        this.#requestFrame(() => this.#run());
    }

    /**
     * 予約を下ろして refresh を呼ぶ。例外が出ても実行中の印は下ろす。
     * @returns {void}
     */
    #run() {
        this.#scheduled = false;
        this.#running = true;
        try {
            this.#refresh();
        } finally {
            this.#running = false;
        }
    }
}
