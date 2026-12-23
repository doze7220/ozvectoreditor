/**
 * 責務: 音のエンジンの1つの名前に今どの音が入っているかを持ち、必要なときだけ中身を読んでロードする。
 * エンジン・中身の読み取り・描画の待ち・`blob:` の URL は注入で受け、DOM を知らない。
 */

/**
 * ■ この決まりを守る側は本ファイル
 *   - エンジンに渡す名前は `SOUND_NAME` の1つだけを使い回す。別の音は同じ名前をロードし直して置き換えるので、
 *     前に鳴らした音の分のメモリが増え続けない（`oz/ENGINE_API.md` 20章「`Assets.load`」）。
 *   - 今どの音が入っているかは、`id` と `revision` の組で見分ける。別のプロジェクトの同じ名前の音は `id` が違い、
 *     差し替えた音は `revision` が違うので、どちらもロードし直す。
 *   - `load` を始める直前に、要求がまだ要るかを確かめる。同じ名前は後に始めたロードの結果に置き換わる
 *     （20章「`Assets.load`」）ので、古い要求のロードを後から始めると、新しい音が置き換えられてしまう。
 *   - `blob:` の URL は、`load` の Promise が解決した後に解放する。解決の前に解放すると読み込めず、
 *     解決の後は解放してもロードした音は鳴る（20章「手元の音声ファイルを渡す（`blob:` の URL）」）。
 */

import { isSameSoundKey } from './SoundPlayRules.js';

/** @typedef {import('./SoundPlayRules.js').SoundKey} SoundKey */

/** エンジンに渡す、ただ1つの名前。 */
export const SOUND_NAME = 'sound';

/** エンジンに入っている音の持ち主。 */
export class SoundLoader {
    /** @type {{load: (name: string, source: (string|Object)) => Promise<void>}} 音のエンジンの口 */
    #engine;

    /** @type {(id: string) => Promise<({revision: number, kind: string, content: (string|Blob)}|null)>} 中身を読む口（rejectしない） */
    #readContent;

    /** @type {() => Promise<void>} 画面が描かれるまで待つ関数 */
    #waitForPaint;

    /** @type {(blob: Blob) => string} `blob:` の URL を作る関数 */
    #createObjectUrl;

    /** @type {(url: string) => void} `blob:` の URL を解放する関数 */
    #revokeObjectUrl;

    /** @type {SoundKey|null} 入っている音の組。分からない間は `null` */
    #loadedKey = null;

    /** @type {{key: SoundKey, result: (Promise<'ready'|'dropped'>|null)}|null} 最後に始めた、終わっていないロード */
    #pending = null;

    /**
     * @param {Object} deps - 注入する依存
     * @param {{load: (name: string, source: (string|Object)) => Promise<void>}} deps.engine - 音のエンジンの口（`load` だけを使う）
     * @param {(id: string) => Promise<({revision: number, kind: string, content: (string|Blob)}|null)>} deps.readContent - 中身を読む口（`soundLibrary.readContent`）
     * @param {() => Promise<void>} deps.waitForPaint - 画面が描かれるまで待つ関数
     * @param {(blob: Blob) => string} deps.createObjectUrl - `blob:` の URL を作る関数
     * @param {(url: string) => void} deps.revokeObjectUrl - `blob:` の URL を解放する関数
     */
    constructor({ engine, readContent, waitForPaint, createObjectUrl, revokeObjectUrl }) {
        this.#engine = engine;
        this.#readContent = readContent;
        this.#waitForPaint = waitForPaint;
        this.#createObjectUrl = createObjectUrl;
        this.#revokeObjectUrl = revokeObjectUrl;
    }

    /**
     * その音がロードしてあり、すぐ鳴らせるか。
     * @param {SoundKey} key - 音の組
     * @returns {boolean}
     */
    isLoaded(key) {
        return isSameSoundKey(this.#loadedKey, key);
    }

    /**
     * その音を `SOUND_NAME` の名前にロードする。
     * エンジンの `load` の reject と、値を作るときの例外は、そのまま呼び出し元へ渡す。
     * @param {SoundKey} sound - 一覧の音
     * @param {() => boolean} isStillNeeded - この要求がまだ要るか
     * @returns {Promise<'ready'|'unreadable'|'dropped'>} `'ready'` はロード済み。`'unreadable'` は中身を取り出せない。
     *   `'dropped'` は、要求が要らなくなった（後に始めたロードに置き換わったときを含む）か、
     *   中身の `revision` が一覧と違う
     */
    async load(sound, isStillNeeded) {
        const key = { id: sound.id, revision: sound.revision };
        if (this.isLoaded(key)) {
            return 'ready';
        }
        if (this.#pending && isSameSoundKey(this.#pending.key, key)) {
            return this.#pending.result;
        }
        const found = await this.#readContent(key.id);
        if (!isStillNeeded()) {
            return 'dropped';
        }
        if (!found) {
            return 'unreadable';
        }
        if (found.revision !== key.revision) {
            return 'dropped';
        }
        await this.#waitForPaint();
        if (!isStillNeeded()) {
            return 'dropped';
        }
        return this.#startLoad(key, found);
    }

    /**
     * エンジンに渡す値を作り、ロードを始めて、最後に始めたロードとして控える。
     * @param {SoundKey} key - 音の組
     * @param {{kind: string, content: (string|Blob)}} found - 読んだ中身
     * @returns {Promise<'ready'|'dropped'>}
     */
    #startLoad(key, { kind, content }) {
        const url = kind === 'chip' ? null : this.#createObjectUrl(content);
        // `.chip.json` は URL では渡せないので、オブジェクトにする（20章「手元の音声ファイルを渡す（`blob:` の URL）」）。
        const source = url ?? JSON.parse(content);
        this.#loadedKey = null;
        const pending = { key, result: null };
        this.#pending = pending;
        pending.result = this.#finishLoad(pending, source, url);
        return pending.result;
    }

    /**
     * ロードの終わりを待って URL を解放し、最後に始めたロードなら入っている音として控える。
     * @param {{key: SoundKey}} pending - このロードの控え
     * @param {string|Object} source - エンジンに渡す値
     * @param {string|null} url - 解放する `blob:` の URL
     * @returns {Promise<'ready'|'dropped'>} 後に始めたロードがあれば `'dropped'`
     */
    async #finishLoad(pending, source, url) {
        try {
            await this.#engine.load(SOUND_NAME, source);
        } catch (error) {
            if (this.#pending === pending) {
                this.#pending = null;
            }
            throw error;
        } finally {
            if (url !== null) {
                this.#revokeObjectUrl(url);
            }
        }
        if (this.#pending !== pending) {
            return 'dropped';
        }
        this.#pending = null;
        this.#loadedKey = pending.key;
        return 'ready';
    }
}
