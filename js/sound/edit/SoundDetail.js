/**
 * 責務：選んでいる音の覚え書きを持つ。選んでいる音か版が変わったら、`chip` だけ中身を読んで求め直す。
 * 取り出し方は `SoundMemoRules`。DOM・保存先を知らない（中身を読む口は注入で受ける）。
 */
import { extractSoundMemo } from './SoundMemoRules.js';

/**
 * 選んでいる音の覚え書きの持ち主。`SoundEditorSetup` が1つだけ生成し、`soundLibrary` の変化のたびに `handleLibraryChange` を呼ぶ。
 * 中身はメモリに残さず、覚え書きの文字列だけを持つ。
 */
export class SoundDetail {
    /** @type {(id: string) => Promise<({content: (string|Blob)}|null)>} 中身を読む口 */
    #readContent;

    /** @type {string|null} 控え：選んでいる音の識別子 */
    #id = null;

    /** @type {number|null} 控え：選んでいる音の版 */
    #revision = null;

    /** @type {number} 選択か版が変わるたびに増える番号（遅れて届いた中身を捨てるため） */
    #generation = 0;

    /** @type {string|null} 覚え書き */
    #memo = null;

    /** @type {Function[]} 変更通知のリスナー */
    #listeners = [];

    /**
     * @param {Object} deps - 注入する依存
     * @param {(id: string) => Promise<({content: (string|Blob)}|null)>} deps.readContent - 音の中身を読む口（`soundLibrary.readContent`。reject しない）
     */
    constructor({ readContent }) {
        this.#readContent = readContent;
    }

    /**
     * 音の一覧の状態の変化を受け取る。選んでいる音の識別子と版が同じなら何もしない。
     * 変わったら、覚え書きをすぐに `null` にし（通知はしない）、`chip` なら中身を読み始める。
     * @param {{ selectedSound: ({id: string, kind: string, revision: number}|null) }} state - `soundLibrary.getState()`
     * @returns {void}
     */
    handleLibraryChange({ selectedSound }) {
        const id = selectedSound ? selectedSound.id : null;
        const revision = selectedSound ? selectedSound.revision : null;
        if (id === this.#id && revision === this.#revision) {
            return;
        }
        this.#id = id;
        this.#revision = revision;
        this.#generation += 1;
        this.#memo = null;
        if (selectedSound && selectedSound.kind === 'chip') {
            this.#loadMemo(id, this.#generation);
        }
    }

    /**
     * 選んでいる音の覚え書き。
     * @returns {string|null} 無い・読んでいる途中・`chip` でないときは `null`
     */
    getMemo() {
        return this.#memo;
    }

    /**
     * 中身を読み終えて覚え書きが得られたときに呼び出されるリスナーを登録する。
     * @param {Function} listener - 登録するリスナー（関数以外は無視する）
     * @returns {void}
     */
    onChange(listener) {
        if (typeof listener === 'function') {
            this.#listeners.push(listener);
        }
    }

    /**
     * 中身を読んで覚え書きを求める。読み終えたときに選択か版が変わっていれば捨てる。reject しない。
     * @param {string} id - 音の識別子
     * @param {number} generation - 読み始めたときの番号
     * @returns {Promise<void>}
     */
    async #loadMemo(id, generation) {
        try {
            const found = await this.#readContent(id);
            if (generation !== this.#generation || !found) {
                return;
            }
            const memo = extractSoundMemo(found.content);
            if (memo === null) {
                return;
            }
            this.#memo = memo;
            this.#notifyChange();
        } catch (error) {
            console.warn('SoundDetail: 覚え書きを読めませんでした。', error);
        }
    }

    /**
     * リスナーへ知らせる。1つの例外で残りを止めない。
     * @returns {void}
     */
    #notifyChange() {
        for (const listener of this.#listeners) {
            try {
                listener();
            } catch (error) {
                console.warn('SoundDetail: 変更通知のリスナーで例外が起きました。', error);
            }
        }
    }
}
