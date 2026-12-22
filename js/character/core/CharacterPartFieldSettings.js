/**
 * 責務：キャラクターエディタのパーツの欄の設定（比率の鍵）の保持・切り替え・変更通知のみを担う。
 * import・DOM・パーツ・履歴に依存しない。
 */

/*
 * `core/` に置く理由：層の地図で「状態を持つ設定と表示専用の状態のクラス」は `core/` の役目で、ベクターエディタの比率の鍵も `core/TransformInputSettings` にある（`wiring/` は配線だけで状態を持たせない）。
 * `TransformInputSettings` を使い回さない理由：あちらはベクターエディタの基準点と鍵（初めは外れている）で、ベクターエディタは変えない。パーツの鍵は初めは掛かっていて意味も別。
 */

/**
 * パーツの欄の比率の鍵を保持するクラス。保存・履歴・取り消しに入れず、アプリ全体で1つ（`CharacterEditorSetup` だけが生成する）。
 * ページを開き直すと初期値（掛かっている）に戻る。
 */
export class CharacterPartFieldSettings {
    /**
     * @type {boolean} 比率の鍵が掛かっているか（初めは掛かっている）
     * @private
     */
    #aspectLocked = true;

    /**
     * @type {Array<Function>} 変更を通知するコールバック関数の配列
     * @private
     */
    #listeners = [];

    /**
     * 比率の鍵が掛かっているかを返す。
     * @returns {boolean}
     */
    isAspectLocked() {
        return this.#aspectLocked;
    }

    /**
     * 比率の鍵を反転する（通知1回）。
     * @returns {void}
     */
    toggleAspectLock() {
        this.#aspectLocked = !this.#aspectLocked;
        for (const listener of this.#listeners) {
            listener();
        }
    }

    /**
     * 変更通知のコールバックを登録する。関数以外は無視する。
     * @param {Function} callback 変更のたびに引数なしで呼ばれる関数
     * @returns {void}
     */
    onChange(callback) {
        if (typeof callback !== 'function') return;
        this.#listeners.push(callback);
    }
}
